use chrono::{DateTime, Utc};
use leorank_core::{UserProfile, UserRole};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginRequest {
    pub identifier: String,
    pub password: String,
    pub remember_me: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub client_type: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub device_uuid: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginUserDto {
    #[serde(rename = "_id")]
    pub id: String,
    pub username: String,
    pub email: String,
    pub role: UserRole,
    #[serde(default)]
    pub is_email_verified: bool,
    #[serde(default)]
    pub profile: Option<LoginUserProfileDto>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginUserProfileDto {
    pub avatar: Option<String>,
}

impl From<LoginUserDto> for UserProfile {
    fn from(value: LoginUserDto) -> Self {
        Self {
            id: value.id,
            username: value.username,
            email: value.email,
            role: value.role,
            avatar_url: value.profile.and_then(|p| p.avatar),
            is_email_verified: value.is_email_verified,
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginResponse {
    pub success: bool,
    pub message: Option<String>,
    pub token: Option<String>,
    #[serde(default)]
    pub refresh_token: Option<String>,
    pub user: Option<LoginUserDto>,
    #[serde(default)]
    pub require_verification: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopGoogleAuthStartRequest {
    pub state: String,
    pub code_challenge: String,
    pub remember_me: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub client_type: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub device_uuid: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopGoogleAuthStartResponse {
    pub auth_url: String,
    pub expires_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopGoogleAuthExchangeRequest {
    pub state: String,
    pub code_verifier: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub code: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopGoogleAuthExchangeResponse {
    pub status: String,
    pub message: Option<String>,
    pub token: Option<String>,
    #[serde(default)]
    pub refresh_token: Option<String>,
    pub user: Option<LoginUserDto>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RefreshTokenRequest {
    pub refresh_token: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RefreshTokenResponse {
    pub token: String,
    pub refresh_token: String,
    #[serde(default)]
    pub expires_in: Option<i64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopDeviceRegisterRequest {
    pub device_uuid: Uuid,
    pub display_name: String,
    pub os: String,
    pub os_version: String,
    pub arch: String,
    pub app_version: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopDeviceDto {
    pub device_id: String,
    pub device_uuid: Uuid,
    pub display_name: String,
    pub os: String,
    pub arch: String,
    pub app_version: String,
    pub last_seen_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    #[serde(default)]
    pub revoked: bool,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopOrderDto {
    pub id: String,
    pub order_code: String,
    pub game_code: String,
    pub service_type: String,
    pub status: String,
    pub ingame_name: Option<String>,
    pub server: Option<String>,
    #[serde(default)]
    pub current_rank: Option<String>,
    #[serde(default)]
    pub target_rank: Option<String>,
    #[serde(default)]
    pub total_price: Option<f64>,
    pub spectator_eligible: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LiveMatchInfoDto {
    pub game_mode: Option<String>,
    pub game_type: Option<String>,
    pub map_id: Option<u32>,
    pub game_length_seconds: Option<u64>,
    pub participant_count: Option<u32>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpectatorSessionCreateRequest {
    pub order_id: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpectatorSessionCreateResponse {
    pub session_id: String,
    pub deep_link: String,
    pub expires_at: DateTime<Utc>,
    #[serde(default)]
    pub live_match: Option<LiveMatchInfoDto>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpectatorSessionConsumeRequest {
    pub session_id: String,
    pub device_uuid: Uuid,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpectatorSessionConsumeResponse {
    pub session_id: String,
    pub order_id: String,
    pub game_code: String,
    pub platform_id: String,
    pub game_id: String,
    pub spectator_host: String,
    pub encryption_key: String,
    pub expires_at: DateTime<Utc>,
    #[serde(default)]
    pub live_match: Option<LiveMatchInfoDto>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpectatorSessionStatusRequest {
    pub status: String,
    pub detail: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ApiErrorBody {
    pub message: Option<serde_json::Value>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkTraceEntry {
    pub id: String,
    pub timestamp: DateTime<Utc>,
    pub method: String,
    pub path: String,
    pub status: Option<u16>,
    pub duration_ms: u64,
    pub request_body: Option<String>,
    pub response_body: Option<String>,
    pub error: Option<String>,
    pub curl_command: String,
}

impl ApiErrorBody {
    pub fn extract_message(&self) -> String {
        if let Some(msg) = &self.message {
            if let Some(s) = msg.as_str() {
                return s.to_string();
            }
            if let Some(arr) = msg.as_array() {
                let joined: Vec<String> = arr
                    .iter()
                    .filter_map(|v| v.as_str().map(ToString::to_string))
                    .collect();
                if !joined.is_empty() {
                    return joined.join(", ");
                }
            }
        }
        self.error.clone().unwrap_or_default()
    }
}
