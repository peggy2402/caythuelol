use std::path::PathBuf;
#[cfg(feature = "signed-updater")]
use std::sync::atomic::{AtomicU64, Ordering};
#[cfg(feature = "signed-updater")]
use std::sync::Arc;

use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use chrono::{DateTime, Utc};
use leorank_api_client::{
    DesktopDeviceDto, DesktopDeviceRegisterRequest, DesktopGoogleAuthExchangeRequest,
    DesktopGoogleAuthStartRequest, DesktopOrderDto, LiveMatchInfoDto, LoginRequest,
    NetworkTraceEntry, SpectatorSessionConsumeRequest, SpectatorSessionCreateRequest,
    SpectatorSessionStatusRequest,
};
use leorank_auth::PublicAuthState;
use leorank_core::{DiagnosticReport, PlatformInfo, PublicErrorDto, UserProfile};
use leorank_game_adapters::{
    GameInstallation, GameLaunchRequest, GameStatus, LaunchMode, SpectatorLaunchMetadata,
};
use leorank_spectator::{SpectatorLifecycleState, SpectatorStateSnapshot};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
#[cfg(feature = "signed-updater")]
use tauri::Emitter;
use tauri::{AppHandle, State};
use tauri_plugin_opener::OpenerExt;
#[cfg(feature = "signed-updater")]
use tauri_plugin_updater::UpdaterExt;
use tracing::{info, warn};
use uuid::Uuid;

#[cfg(feature = "signed-updater")]
use crate::events::{UpdateProgressPayload, EVENT_UPDATE_PROGRESS};
use crate::security::{
    parse_deep_link, validate_external_url, validate_google_oauth_url, ParsedDeepLink,
};
#[cfg(feature = "signed-updater")]
use crate::state::PendingAppUpdate;
use crate::state::{AppState, PendingGoogleAuth};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfoDto {
    pub app_name: String,
    pub version: String,
    pub platform: PlatformInfo,
    pub connection_secure: bool,
    pub website_url: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginCommandInput {
    pub identifier: String,
    pub password: String,
    #[serde(default = "default_remember")]
    pub remember_me: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StartGoogleLoginInput {
    #[serde(default = "default_remember")]
    pub remember_me: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleLoginStartedDto {
    pub expires_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CompleteGoogleLoginInput {
    pub code: String,
    pub state: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleLoginPollDto {
    pub status: String,
    pub auth_state: Option<PublicAuthState>,
    pub message: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateStatusDto {
    pub status: String,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub release_notes: Option<String>,
    pub published_at: Option<String>,
}

fn default_remember() -> bool {
    true
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManualGamePathInput {
    pub game_id: String,
    pub path: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConsumeSpectatorInput {
    pub session_id: String,
    #[serde(default)]
    pub allow_experimental_launch: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StartOrderSpectatorInput {
    pub order_id: String,
    #[serde(default)]
    pub allow_experimental_launch: bool,
}

/// Sanitized result returned to frontend — NEVER includes raw Riot `encryptionKey`.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpectatorExecutionResultDto {
    pub launched: bool,
    pub used_fallback: bool,
    pub message: String,
    pub fallback_instructions: Option<String>,
    pub platform_id: String,
    pub match_id: String,
    pub live_match: Option<LiveMatchInfoDto>,
    pub snapshot: SpectatorStateSnapshot,
}

#[tauri::command]
pub async fn get_app_info(state: State<'_, AppState>) -> Result<AppInfoDto, PublicErrorDto> {
    let device = state.session.get_or_create_device_info().map_err(|_| {
        PublicErrorDto::new(
            "DEVICE_ERROR",
            "Không thể đọc thông tin thiết bị.",
            false,
            None,
        )
    })?;

    Ok(AppInfoDto {
        app_name: "LeoRank GG".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        platform: device.platform,
        connection_secure: state.config.api_base_url.scheme() == "https",
        website_url: state.config.website_url.to_string(),
    })
}

#[tauri::command]
pub async fn get_auth_state(state: State<'_, AppState>) -> Result<PublicAuthState, PublicErrorDto> {
    state.session.public_state().map_err(|e| {
        warn!(error = %e, "Failed to read auth state");
        PublicErrorDto::new(
            "AUTH_STORAGE_ERROR",
            "Không thể đọc trạng thái đăng nhập từ kho lưu trữ bảo mật.",
            true,
            None,
        )
    })
}

async fn try_refresh_access_token(state: &AppState) -> Option<String> {
    let rt = state.session.get_refresh_token().ok().flatten()?;
    match state.api.refresh_token(&rt).await {
        Ok(resp) => {
            if state
                .session
                .update_tokens(&resp.token, &resp.refresh_token, 24 * 60)
                .is_ok()
            {
                return Some(resp.token);
            }
            None
        }
        Err(err) => {
            warn!(error = %err, "Desktop refresh token failed; clearing local session");
            let _ = state.session.logout();
            None
        }
    }
}

async fn persist_authenticated_session(
    state: &AppState,
    token: String,
    refresh_token: Option<String>,
    user: UserProfile,
    remember_me: bool,
    method_label: &str,
) -> Result<PublicAuthState, PublicErrorDto> {
    let ttl_hours = if remember_me { 24 * 60 } else { 24 * 7 };
    state
        .session
        .save_session(&token, user.clone(), ttl_hours)
        .map_err(|e| {
            warn!(error = %e, "Failed to store desktop session");
            PublicErrorDto::new(
                "AUTH_STORAGE_ERROR",
                "Không thể lưu phiên đăng nhập vào kho bảo mật của hệ điều hành.",
                true,
                None,
            )
        })?;
    if let Some(rt) = refresh_token {
        let _ = state.session.save_refresh_token(&rt);
    }

    info!(username = %user.username, method = %method_label, "Desktop login succeeded");
    state
        .record_event(format!(
            "User {} signed in successfully via {}",
            user.username, method_label
        ))
        .await;

    // Best-effort device registration against LeoRank GG API
    if let Ok(device_info) = state.session.get_or_create_device_info() {
        let reg_req = DesktopDeviceRegisterRequest {
            device_uuid: device_info.device_id,
            display_name: device_info.display_name,
            os: device_info.platform.os,
            os_version: device_info.platform.os_version,
            arch: device_info.platform.arch,
            app_version: device_info.platform.app_version,
        };
        if let Err(err) = state.api.register_device(&token, &reg_req).await {
            warn!(error = %err, "Device registration deferred (API unavailable or pending deploy)");
        } else {
            state
                .record_event("Desktop device registered with LeoRank API")
                .await;
        }
    }

    state.session.public_state().map_err(|_| {
        PublicErrorDto::new(
            "AUTH_STORAGE_ERROR",
            "Không thể đọc trạng thái đăng nhập sau khi lưu.",
            true,
            None,
        )
    })
}

#[tauri::command]
pub async fn login(
    input: LoginCommandInput,
    state: State<'_, AppState>,
) -> Result<PublicAuthState, PublicErrorDto> {
    let identifier = input.identifier.trim();
    if identifier.is_empty() || input.password.is_empty() {
        return Err(PublicErrorDto::new(
            "VALIDATION_ERROR",
            "Vui lòng nhập đầy đủ tên đăng nhập/email và mật khẩu.",
            false,
            None,
        ));
    }

    let device_uuid = state
        .session
        .get_or_create_device_info()
        .ok()
        .map(|d| d.device_id.to_string());

    let req = LoginRequest {
        identifier: identifier.to_string(),
        password: input.password,
        remember_me: input.remember_me,
        client_type: Some("desktop".to_string()),
        device_uuid,
    };

    let response = state
        .api
        .login(&req)
        .await
        .map_err(|e| e.to_public_error())?;

    if response.require_verification {
        return Err(PublicErrorDto::new(
            "EMAIL_VERIFICATION_REQUIRED",
            "Tài khoản chưa xác thực email OTP. Vui lòng hoàn tất xác thực trên website LeoRank.",
            false,
            None,
        ));
    }

    let (Some(token), Some(user_dto)) = (response.token, response.user) else {
        return Err(PublicErrorDto::new(
            "LOGIN_FAILED",
            response.message.unwrap_or_else(|| {
                "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.".to_string()
            }),
            false,
            None,
        ));
    };

    let user: UserProfile = user_dto.into();
    persist_authenticated_session(
        &state,
        token,
        response.refresh_token,
        user,
        input.remember_me,
        "password",
    )
    .await
}

#[tauri::command]
pub async fn start_google_login(
    app: AppHandle,
    input: StartGoogleLoginInput,
    state: State<'_, AppState>,
) -> Result<GoogleLoginStartedDto, PublicErrorDto> {
    let oauth_state = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
    let code_verifier = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
    let code_challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(code_verifier.as_bytes()));

    let device_uuid = state
        .session
        .get_or_create_device_info()
        .ok()
        .map(|d| d.device_id.to_string());

    let start_resp = state
        .api
        .start_google_auth(&DesktopGoogleAuthStartRequest {
            state: oauth_state.clone(),
            code_challenge,
            remember_me: input.remember_me,
            client_type: Some("desktop".to_string()),
            device_uuid,
        })
        .await
        .map_err(|e| e.to_public_error())?;

    let validated_url = validate_google_oauth_url(&start_resp.auth_url)
        .map_err(|msg| PublicErrorDto::new("OAUTH_URL_INVALID", msg, false, None))?;

    state
        .save_pending_google_auth(PendingGoogleAuth {
            state: oauth_state,
            code_verifier,
            remember_me: input.remember_me,
            expires_at: start_resp.expires_at,
        })
        .await;

    app.opener()
        .open_url(validated_url.as_str(), None::<&str>)
        .map_err(|_| {
            PublicErrorDto::new(
                "OPEN_BROWSER_FAILED",
                "Không thể mở trình duyệt hệ thống để đăng nhập Google.",
                true,
                None,
            )
        })?;

    state
        .record_event("Opened system browser for Google OAuth (PKCE S256)")
        .await;

    Ok(GoogleLoginStartedDto {
        expires_at: start_resp.expires_at,
    })
}

#[tauri::command]
pub async fn poll_google_login(
    state: State<'_, AppState>,
) -> Result<GoogleLoginPollDto, PublicErrorDto> {
    // Serialize poll & deep-link completion so they never race or clear pending state prematurely.
    let _auth_guard = state.google_auth_lock.lock().await;

    let Some(pending) = state.load_pending_google_auth().await else {
        if let Ok(current) = state.session.public_state() {
            if current.authenticated {
                return Ok(GoogleLoginPollDto {
                    status: "COMPLETED".to_string(),
                    auth_state: Some(current),
                    message: None,
                });
            }
        }
        return Ok(GoogleLoginPollDto {
            status: "IDLE".to_string(),
            auth_state: None,
            message: None,
        });
    };

    if Utc::now() >= pending.expires_at {
        state.clear_pending_google_auth().await;
        return Ok(GoogleLoginPollDto {
            status: "EXPIRED".to_string(),
            auth_state: None,
            message: Some("Phiên đăng nhập Google đã hết hạn. Vui lòng thử lại.".to_string()),
        });
    }

    let resp = state
        .api
        .exchange_google_auth(&DesktopGoogleAuthExchangeRequest {
            state: pending.state.clone(),
            code_verifier: pending.code_verifier.clone(),
            code: None,
        })
        .await
        .map_err(|e| e.to_public_error())?;

    match resp.status.as_str() {
        "PENDING" => Ok(GoogleLoginPollDto {
            status: "PENDING".to_string(),
            auth_state: None,
            message: None,
        }),
        "FAILED" => {
            state.clear_pending_google_auth().await;
            Ok(GoogleLoginPollDto {
                status: "FAILED".to_string(),
                auth_state: None,
                message: Some(
                    resp.message
                        .unwrap_or_else(|| "Đăng nhập Google không thành công.".to_string()),
                ),
            })
        }
        "COMPLETED" => {
            let (Some(token), Some(user_dto)) = (resp.token, resp.user) else {
                return Err(PublicErrorDto::new(
                    "GOOGLE_AUTH_INCOMPLETE",
                    "Không nhận được thông tin phiên đăng nhập từ máy chủ.",
                    true,
                    None,
                ));
            };
            let auth_state = persist_authenticated_session(
                &state,
                token,
                resp.refresh_token,
                user_dto.into(),
                pending.remember_me,
                "google-oauth",
            )
            .await?;

            state.clear_pending_google_auth().await;

            Ok(GoogleLoginPollDto {
                status: "COMPLETED".to_string(),
                auth_state: Some(auth_state),
                message: None,
            })
        }
        _ => Ok(GoogleLoginPollDto {
            status: "PENDING".to_string(),
            auth_state: None,
            message: None,
        }),
    }
}

#[tauri::command]
pub async fn complete_google_login(
    input: CompleteGoogleLoginInput,
    state: State<'_, AppState>,
) -> Result<PublicAuthState, PublicErrorDto> {
    let _auth_guard = state.google_auth_lock.lock().await;

    let Some(pending) = state.load_pending_google_auth().await else {
        // Already completed by background polling right before deep link arrived.
        let current = state.session.public_state().map_err(|_| {
            PublicErrorDto::new(
                "GOOGLE_AUTH_NO_SESSION",
                "Không có phiên đăng nhập Google nào đang chờ xử lý.",
                false,
                None,
            )
        })?;
        if current.authenticated {
            return Ok(current);
        }
        return Err(PublicErrorDto::new(
            "GOOGLE_AUTH_NO_SESSION",
            "Không có phiên đăng nhập Google nào đang chờ xử lý.",
            false,
            None,
        ));
    };

    if pending.state != input.state {
        return Err(PublicErrorDto::new(
            "GOOGLE_AUTH_STATE_MISMATCH",
            "Mã phiên đăng nhập Google không khớp. Vui lòng thử lại.",
            false,
            None,
        ));
    }

    let resp = state
        .api
        .exchange_google_auth(&DesktopGoogleAuthExchangeRequest {
            state: pending.state.clone(),
            code_verifier: pending.code_verifier.clone(),
            code: Some(input.code),
        })
        .await
        .map_err(|e| e.to_public_error())?;

    let (Some(token), Some(user_dto)) = (resp.token, resp.user) else {
        return Err(PublicErrorDto::new(
            "GOOGLE_AUTH_FAILED",
            resp.message
                .unwrap_or_else(|| "Không thể hoàn tất đăng nhập Google.".to_string()),
            false,
            None,
        ));
    };

    let auth_state = persist_authenticated_session(
        &state,
        token,
        resp.refresh_token,
        user_dto.into(),
        pending.remember_me,
        "google-oauth",
    )
    .await?;

    state.clear_pending_google_auth().await;
    Ok(auth_state)
}

#[tauri::command]
pub async fn cancel_google_login(state: State<'_, AppState>) -> Result<(), PublicErrorDto> {
    let _auth_guard = state.google_auth_lock.lock().await;
    state.clear_pending_google_auth().await;
    Ok(())
}

#[tauri::command]
pub async fn get_network_traces(
    state: State<'_, AppState>,
) -> Result<Vec<NetworkTraceEntry>, PublicErrorDto> {
    Ok(state.api.snapshot_traces())
}

#[tauri::command]
pub async fn clear_network_traces(state: State<'_, AppState>) -> Result<(), PublicErrorDto> {
    state.api.clear_traces();
    Ok(())
}

#[tauri::command]
pub async fn get_debug_events(state: State<'_, AppState>) -> Result<Vec<String>, PublicErrorDto> {
    Ok(state.snapshot_events().await)
}

#[tauri::command]
pub async fn list_devices(
    state: State<'_, AppState>,
) -> Result<Vec<DesktopDeviceDto>, PublicErrorDto> {
    let token = state.session.get_active_token().map_err(|_| {
        PublicErrorDto::new(
            "UNAUTHORIZED",
            "Vui lòng đăng nhập để xem danh sách thiết bị.",
            false,
            None,
        )
    })?;

    match state.api.list_devices(&token).await {
        Ok(devices) => Ok(devices),
        Err(leorank_api_client::ApiClientError::Unauthorized { .. }) => {
            if let Some(next_token) = try_refresh_access_token(&state).await {
                return state
                    .api
                    .list_devices(&next_token)
                    .await
                    .map_err(|e| e.to_public_error());
            }
            Err(PublicErrorDto::new(
                "UNAUTHORIZED",
                "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
                false,
                None,
            ))
        }
        Err(e) => Err(e.to_public_error()),
    }
}

#[tauri::command]
pub async fn revoke_device(
    device_id: String,
    state: State<'_, AppState>,
) -> Result<(), PublicErrorDto> {
    let trimmed = device_id.trim();
    if trimmed.is_empty() {
        return Err(PublicErrorDto::new(
            "VALIDATION_ERROR",
            "Thiếu mã thiết bị cần thu hồi.",
            false,
            None,
        ));
    }

    let token = state.session.get_active_token().map_err(|_| {
        PublicErrorDto::new(
            "UNAUTHORIZED",
            "Vui lòng đăng nhập để thu hồi thiết bị.",
            false,
            None,
        )
    })?;

    state
        .api
        .revoke_device(&token, trimmed)
        .await
        .map_err(|e| e.to_public_error())?;

    // If user revoked the current desktop device, clear local Keychain session too.
    if let Ok(current) = state.session.get_or_create_device_info() {
        if current.device_id.to_string() == trimmed {
            let _ = state.session.logout();
        }
    }

    state
        .record_event(format!("Revoked desktop device {trimmed}"))
        .await;
    Ok(())
}

#[tauri::command]
pub async fn list_orders(
    state: State<'_, AppState>,
) -> Result<Vec<DesktopOrderDto>, PublicErrorDto> {
    let token = state.session.get_active_token().map_err(|_| {
        PublicErrorDto::new(
            "UNAUTHORIZED",
            "Vui lòng đăng nhập để đồng bộ đơn hàng.",
            false,
            None,
        )
    })?;

    match state.api.list_desktop_orders(&token).await {
        Ok(orders) => Ok(orders),
        Err(leorank_api_client::ApiClientError::Unauthorized { .. }) => {
            if let Some(next_token) = try_refresh_access_token(&state).await {
                return state
                    .api
                    .list_desktop_orders(&next_token)
                    .await
                    .map_err(|e| e.to_public_error());
            }
            Err(PublicErrorDto::new(
                "UNAUTHORIZED",
                "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
                false,
                None,
            ))
        }
        Err(e) => Err(e.to_public_error()),
    }
}

#[tauri::command]
pub async fn logout(state: State<'_, AppState>) -> Result<PublicAuthState, PublicErrorDto> {
    if let Ok(Some(rt)) = state.session.get_refresh_token() {
        let _ = state.api.logout_native(&rt).await;
    }
    state.session.logout().map_err(|_| {
        PublicErrorDto::new(
            "LOGOUT_ERROR",
            "Không thể xóa phiên đăng nhập cục bộ.",
            true,
            None,
        )
    })?;
    state.record_event("User signed out").await;
    state.session.public_state().map_err(|_| {
        PublicErrorDto::new(
            "AUTH_STORAGE_ERROR",
            "Không thể đọc trạng thái thiết bị.",
            false,
            None,
        )
    })
}

#[tauri::command]
pub async fn detect_games(
    state: State<'_, AppState>,
) -> Result<Vec<GameInstallation>, PublicErrorDto> {
    let detected = state.games.detect_all().await;
    let installed_count = detected.iter().filter(|g| g.installed).count();
    state
        .record_event(format!(
            "Game detection completed ({installed_count}/{} installed)",
            detected.len()
        ))
        .await;
    Ok(detected)
}

#[tauri::command]
pub async fn get_game_status(
    game_id: String,
    state: State<'_, AppState>,
) -> Result<GameStatus, PublicErrorDto> {
    state
        .games
        .get_status(&game_id)
        .await
        .map_err(|e| PublicErrorDto::new("GAME_STATUS_ERROR", e.to_string(), false, None))
}

#[tauri::command]
pub async fn set_manual_game_path(
    input: ManualGamePathInput,
    state: State<'_, AppState>,
) -> Result<GameInstallation, PublicErrorDto> {
    let path_buf = input
        .path
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .map(PathBuf::from);

    let result = state
        .games
        .set_manual_path(&input.game_id, path_buf)
        .await
        .map_err(|e| PublicErrorDto::new("INVALID_GAME_PATH", e.to_string(), false, None))?;

    state
        .record_event(format!("Updated manual game path for {}", result.game_id))
        .await;
    Ok(result)
}

#[tauri::command]
pub async fn get_spectator_state(
    state: State<'_, AppState>,
) -> Result<SpectatorStateSnapshot, PublicErrorDto> {
    Ok(state.spectator.read().await.snapshot())
}

async fn execute_consume_spectator_session(
    state: &AppState,
    raw_session_id: &str,
    allow_experimental_launch: bool,
) -> Result<SpectatorExecutionResultDto, PublicErrorDto> {
    let token = state.session.get_active_token().map_err(|_| {
        PublicErrorDto::new(
            "UNAUTHORIZED",
            "Vui lòng đăng nhập LeoRank GG trước khi mở phiên Live Spectator.",
            false,
            None,
        )
    })?;

    let device = state.session.get_or_create_device_info().map_err(|_| {
        PublicErrorDto::new(
            "DEVICE_ERROR",
            "Không thể xác định thông tin thiết bị hiện tại.",
            false,
            None,
        )
    })?;

    let session_id = {
        let mut coord = state.spectator.write().await;
        coord.begin_session(raw_session_id, None).map_err(|err| {
            PublicErrorDto::new("SPECTATOR_SESSION_INVALID", err.to_string(), false, None)
        })?
    };

    let consume_res = state
        .api
        .consume_spectator_session(
            &token,
            &SpectatorSessionConsumeRequest {
                session_id: session_id.clone(),
                device_uuid: device.device_id,
            },
        )
        .await;

    let consumed = match consume_res {
        Ok(data) => data,
        Err(err) => {
            let public_err = err.to_public_error();
            let mut coord = state.spectator.write().await;
            coord.transition(
                SpectatorLifecycleState::Failed,
                Some(session_id),
                None,
                Some(public_err.message.clone()),
            );
            return Err(public_err);
        }
    };

    {
        let mut coord = state.spectator.write().await;
        coord.transition(
            SpectatorLifecycleState::Launching,
            Some(consumed.session_id.clone()),
            Some(consumed.order_id.clone()),
            Some("Đang xác thực điều kiện khởi chạy League of Legends Spectator...".to_string()),
        );
    }

    let launch_req = GameLaunchRequest {
        game_id: consumed.game_code.clone(),
        mode: LaunchMode::Spectate {
            metadata: SpectatorLaunchMetadata {
                platform_id: consumed.platform_id.clone(),
                spectator_host: consumed.spectator_host.clone(),
                game_id: consumed.game_id.clone(),
                encryption_key: consumed.encryption_key,
            },
        },
        allow_experimental_direct_launch: allow_experimental_launch,
    };

    let launch_result = state
        .games
        .launch_spectator(launch_req)
        .await
        .map_err(|err| {
            PublicErrorDto::new("SPECTATOR_LAUNCH_ERROR", err.to_string(), false, None)
        })?;

    let (next_state, report_status) = if launch_result.launched {
        (SpectatorLifecycleState::Active, "LAUNCHED")
    } else if launch_result.used_fallback {
        (
            SpectatorLifecycleState::FallbackRequired,
            "FALLBACK_REQUIRED",
        )
    } else {
        (SpectatorLifecycleState::Failed, "FAILED")
    };

    let snapshot = {
        let mut coord = state.spectator.write().await;
        coord.transition(
            next_state,
            Some(consumed.session_id.clone()),
            Some(consumed.order_id.clone()),
            Some(launch_result.message.clone()),
        );
        coord.snapshot()
    };

    let _ = state
        .api
        .report_spectator_status(
            &token,
            &consumed.session_id,
            &SpectatorSessionStatusRequest {
                status: report_status.to_string(),
                detail: Some(launch_result.message.clone()),
            },
        )
        .await;

    state
        .record_event(format!(
            "Spectator session finished with status={report_status} for order={}",
            consumed.order_id
        ))
        .await;

    Ok(SpectatorExecutionResultDto {
        launched: launch_result.launched,
        used_fallback: launch_result.used_fallback,
        message: launch_result.message,
        fallback_instructions: launch_result.fallback_instructions,
        platform_id: consumed.platform_id,
        match_id: consumed.game_id,
        live_match: consumed.live_match,
        snapshot,
    })
}

#[tauri::command]
pub async fn consume_spectator_session(
    input: ConsumeSpectatorInput,
    state: State<'_, AppState>,
) -> Result<SpectatorExecutionResultDto, PublicErrorDto> {
    execute_consume_spectator_session(&state, &input.session_id, input.allow_experimental_launch)
        .await
}

#[tauri::command]
pub async fn start_order_spectator(
    input: StartOrderSpectatorInput,
    state: State<'_, AppState>,
) -> Result<SpectatorExecutionResultDto, PublicErrorDto> {
    let order_id = input.order_id.trim();
    if order_id.is_empty() {
        return Err(PublicErrorDto::new(
            "VALIDATION_ERROR",
            "Thiếu mã đơn hàng để mở Live Spectator.",
            false,
            None,
        ));
    }

    let token = state.session.get_active_token().map_err(|_| {
        PublicErrorDto::new(
            "UNAUTHORIZED",
            "Vui lòng đăng nhập để sử dụng Live Spectator.",
            false,
            None,
        )
    })?;

    let created = state
        .api
        .create_spectator_session(
            &token,
            &SpectatorSessionCreateRequest {
                order_id: order_id.to_string(),
            },
        )
        .await
        .map_err(|e| e.to_public_error())?;

    execute_consume_spectator_session(&state, &created.session_id, input.allow_experimental_launch)
        .await
}

#[tauri::command]
pub async fn validate_deep_link(
    raw_url: String,
    state: State<'_, AppState>,
) -> Result<ParsedDeepLink, PublicErrorDto> {
    let parsed = parse_deep_link(&raw_url)
        .map_err(|msg| PublicErrorDto::new("INVALID_DEEP_LINK", msg, false, None))?;
    state
        .record_event("Validated incoming leorank:// deep link")
        .await;
    Ok(parsed)
}

#[tauri::command]
pub async fn export_diagnostics(
    state: State<'_, AppState>,
) -> Result<DiagnosticReport, PublicErrorDto> {
    let auth_state = state.session.public_state().map_err(|_| {
        PublicErrorDto::new(
            "DIAGNOSTICS_ERROR",
            "Không thể thu thập thông tin thiết bị.",
            false,
            None,
        )
    })?;
    let games = state.games.detect_all().await;
    let detected_games = games
        .into_iter()
        .map(|g| format!("{}: installed={}", g.game_id, g.installed))
        .collect();
    let recent_events = state.snapshot_events().await;

    let report = DiagnosticReport {
        generated_at: Utc::now(),
        platform: auth_state.device.platform,
        connection_mode: if state.config.api_base_url.scheme() == "https" {
            "HTTPS (TLS Verified)".to_string()
        } else {
            "Local Development".to_string()
        },
        authenticated: auth_state.authenticated,
        detected_games,
        recent_events,
    }
    .sanitized();

    Ok(report)
}

#[tauri::command]
pub async fn open_external_url(app: AppHandle, url: String) -> Result<(), PublicErrorDto> {
    let validated = validate_external_url(&url)
        .map_err(|msg| PublicErrorDto::new("URL_NOT_ALLOWED", msg, false, None))?;

    app.opener()
        .open_url(validated.as_str(), None::<&str>)
        .map_err(|_| {
            PublicErrorDto::new(
                "OPEN_URL_FAILED",
                "Không thể mở trình duyệt ngoài cho liên kết này.",
                true,
                None,
            )
        })
}

#[tauri::command]
pub async fn check_for_update(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<UpdateStatusDto, PublicErrorDto> {
    let current_version = env!("CARGO_PKG_VERSION").to_string();

    #[cfg(not(feature = "signed-updater"))]
    {
        let _ = (&app, &state);
        return Ok(UpdateStatusDto {
            status: "UP_TO_DATE".to_string(),
            current_version: current_version.clone(),
            latest_version: Some(current_version),
            release_notes: None,
            published_at: None,
        });
    }

    #[cfg(feature = "signed-updater")]
    {
        // Nếu đã tải sẵn bản cập nhật và đang chờ khởi động lại, giữ nguyên trạng thái READY_TO_RESTART
        {
            let guard = state.pending_update.lock().await;
            if let Some(pending) = guard.as_ref() {
                if pending.downloaded_bytes.is_some() {
                    return Ok(UpdateStatusDto {
                        status: "READY_TO_RESTART".to_string(),
                        current_version,
                        latest_version: Some(pending.update.version.clone()),
                        release_notes: pending.update.body.clone(),
                        published_at: pending.update.date.map(|d| d.to_string()),
                    });
                }
            }
        }

        let updater = app.updater().map_err(|e| {
            warn!(error = %e, "Failed to initialize Tauri updater handle");
            PublicErrorDto::new(
                "UPDATER_INIT_ERROR",
                "Không thể khởi tạo trình kiểm tra cập nhật.",
                true,
                None,
            )
        })?;

        let check_result = updater.check().await.map_err(|e| {
            warn!(error = %e, "Updater check request failed");
            PublicErrorDto::new(
                "UPDATER_CHECK_FAILED",
                "Không thể kiểm tra bản cập nhật lúc này. Vui lòng thử lại sau.",
                true,
                None,
            )
        })?;

        if let Some(update) = check_result {
            let latest_version = update.version.clone();
            let release_notes = update.body.clone();
            let published_at = update.date.map(|d| d.to_string());

            {
                let mut guard = state.pending_update.lock().await;
                *guard = Some(PendingAppUpdate {
                    update,
                    downloaded_bytes: None,
                });
            }

            state
                .record_event(format!("Signed update available: v{latest_version}"))
                .await;

            Ok(UpdateStatusDto {
                status: "AVAILABLE".to_string(),
                current_version,
                latest_version: Some(latest_version),
                release_notes,
                published_at,
            })
        } else {
            {
                let mut guard = state.pending_update.lock().await;
                *guard = None;
            }
            Ok(UpdateStatusDto {
                status: "UP_TO_DATE".to_string(),
                current_version: current_version.clone(),
                latest_version: Some(current_version),
                release_notes: None,
                published_at: None,
            })
        }
    }
}

#[tauri::command]
pub async fn download_update(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<UpdateStatusDto, PublicErrorDto> {
    let current_version = env!("CARGO_PKG_VERSION").to_string();

    #[cfg(not(feature = "signed-updater"))]
    {
        let _ = (&app, &state);
        return Err(PublicErrorDto::new(
            "UPDATER_DISABLED",
            "Trình tự động cập nhật chưa được kích hoạt ở bản dựng này.",
            false,
            None,
        ));
    }

    #[cfg(feature = "signed-updater")]
    {
        let existing = { state.pending_update.lock().await.take() };
        let pending = match existing {
            Some(p) => p,
            None => {
                let updater = app.updater().map_err(|_| {
                    PublicErrorDto::new(
                        "UPDATER_INIT_ERROR",
                        "Không thể khởi tạo trình cập nhật.",
                        true,
                        None,
                    )
                })?;
                let Some(update) = updater.check().await.map_err(|_| {
                    PublicErrorDto::new(
                        "UPDATER_CHECK_FAILED",
                        "Không thể kiểm tra bản cập nhật mới.",
                        true,
                        None,
                    )
                })?
                else {
                    return Ok(UpdateStatusDto {
                        status: "UP_TO_DATE".to_string(),
                        current_version: current_version.clone(),
                        latest_version: Some(current_version),
                        release_notes: None,
                        published_at: None,
                    });
                };
                PendingAppUpdate {
                    update,
                    downloaded_bytes: None,
                }
            }
        };

        let latest_version = pending.update.version.clone();
        let release_notes = pending.update.body.clone();
        let published_at = pending.update.date.map(|d| d.to_string());

        if pending.downloaded_bytes.is_some() {
            let mut guard = state.pending_update.lock().await;
            *guard = Some(pending);
            return Ok(UpdateStatusDto {
                status: "READY_TO_RESTART".to_string(),
                current_version,
                latest_version: Some(latest_version),
                release_notes,
                published_at,
            });
        }

        let downloaded = Arc::new(AtomicU64::new(0));
        let downloaded_clone = Arc::clone(&downloaded);
        let app_for_progress = app.clone();
        let app_for_finish = app.clone();

        let bytes = pending
            .update
            .download(
                move |chunk_len, content_length| {
                    let prev = downloaded_clone.fetch_add(chunk_len as u64, Ordering::Relaxed);
                    let current = prev.saturating_add(chunk_len as u64);
                    let percent = match content_length {
                        Some(total) if total > 0 => {
                            let pct = (current.saturating_mul(100)) / total;
                            u8::try_from(pct.min(99)).unwrap_or(99)
                        }
                        _ => 0,
                    };
                    let _ = app_for_progress.emit(
                        EVENT_UPDATE_PROGRESS,
                        UpdateProgressPayload {
                            downloaded_bytes: current,
                            total_bytes: content_length,
                            percent,
                        },
                    );
                },
                move || {
                    let _ = app_for_finish.emit(
                        EVENT_UPDATE_PROGRESS,
                        UpdateProgressPayload {
                            downloaded_bytes: downloaded.load(Ordering::Relaxed),
                            total_bytes: None,
                            percent: 100,
                        },
                    );
                },
            )
            .await
            .map_err(|e| {
                warn!(error = %e, "Failed to download signed update package");
                PublicErrorDto::new(
                    "UPDATER_DOWNLOAD_FAILED",
                    "Không thể tải hoặc xác minh chữ ký gói cập nhật. Vui lòng thử lại.",
                    true,
                    None,
                )
            })?;

        {
            let mut guard = state.pending_update.lock().await;
            *guard = Some(PendingAppUpdate {
                update: pending.update,
                downloaded_bytes: Some(bytes),
            });
        }

        state
            .record_event(format!(
                "Verified Ed25519 signature & staged update v{latest_version} (ready to restart)"
            ))
            .await;

        Ok(UpdateStatusDto {
            status: "READY_TO_RESTART".to_string(),
            current_version,
            latest_version: Some(latest_version),
            release_notes,
            published_at,
        })
    }
}

#[tauri::command]
pub async fn restart_to_update(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<(), PublicErrorDto> {
    #[cfg(not(feature = "signed-updater"))]
    {
        let _ = (&app, &state);
        return Err(PublicErrorDto::new(
            "UPDATER_DISABLED",
            "Trình tự động cập nhật chưa được kích hoạt ở bản dựng này.",
            false,
            None,
        ));
    }

    #[cfg(feature = "signed-updater")]
    {
        let pending = { state.pending_update.lock().await.take() };
        let Some(PendingAppUpdate {
            update,
            downloaded_bytes: Some(bytes),
        }) = pending
        else {
            return Err(PublicErrorDto::new(
                "UPDATER_NOT_READY",
                "Chưa có bản cập nhật nào sẵn sàng cài đặt. Vui lòng tải bản cập nhật trước.",
                false,
                None,
            ));
        };

        let target_version = update.version.clone();
        update.install(&bytes).map_err(|e| {
            warn!(error = %e, "Failed to install verified update package");
            PublicErrorDto::new(
                "UPDATER_INSTALL_FAILED",
                "Không thể cài đặt bản cập nhật mới. Vui lòng thử lại hoặc tải từ trang chính thức.",
                true,
                None,
            )
        })?;

        info!(version = %target_version, "Update installed successfully — restarting LeoRank GG");
        app.restart();
    }
}
