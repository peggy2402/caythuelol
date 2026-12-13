use std::collections::VecDeque;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use chrono::{DateTime, Utc};
use leorank_core::{redact_sensitive, AppConfig};
use reqwest::{Client, Method, StatusCode};
use serde::{de::DeserializeOwned, Serialize};
use tracing::{debug, warn};
use url::Url;
use uuid::Uuid;

use crate::dto::{
    ApiErrorBody, DesktopDeviceDto, DesktopDeviceRegisterRequest, DesktopGoogleAuthExchangeRequest,
    DesktopGoogleAuthExchangeResponse, DesktopGoogleAuthStartRequest,
    DesktopGoogleAuthStartResponse, DesktopOrderDto, LoginRequest, LoginResponse,
    NetworkTraceEntry, RefreshTokenRequest, RefreshTokenResponse, SpectatorSessionConsumeRequest,
    SpectatorSessionConsumeResponse, SpectatorSessionCreateRequest, SpectatorSessionCreateResponse,
    SpectatorSessionStatusRequest,
};
use crate::error::ApiClientError;

const USER_AGENT: &str = concat!("LeoRankDesktop/", env!("CARGO_PKG_VERSION"));
const MAX_NETWORK_TRACES: usize = 60;
const MAX_TRACE_BODY_CHARS: usize = 4000;

#[derive(Debug, Clone)]
pub struct LeoRankApiClient {
    http: Client,
    base_url: Url,
    max_retries: u32,
    traces: Arc<Mutex<VecDeque<NetworkTraceEntry>>>,
}

fn truncate_and_redact(raw: &str) -> String {
    let redacted = redact_sensitive(raw);
    if redacted.chars().count() > MAX_TRACE_BODY_CHARS {
        let truncated: String = redacted.chars().take(MAX_TRACE_BODY_CHARS).collect();
        format!("{truncated}… [truncated]")
    } else {
        redacted
    }
}

fn build_safe_curl(
    method: &Method,
    url: &Url,
    has_auth: bool,
    redacted_body: Option<&str>,
) -> String {
    let mut parts = vec![
        format!("curl -X {} '{}'", method.as_str(), url.as_str()),
        "-H 'Accept: application/json'".to_string(),
        "-H 'Content-Type: application/json'".to_string(),
    ];
    if has_auth {
        parts.push("-H 'Authorization: Bearer <YOUR_TOKEN>'".to_string());
    }
    if let Some(body) = redacted_body {
        let escaped = body.replace('\'', "'\\''");
        parts.push(format!("--data-raw '{escaped}'"));
    }
    parts.join(" \\\n  ")
}

impl LeoRankApiClient {
    pub fn new(config: &AppConfig) -> Result<Self, ApiClientError> {
        let http = Client::builder()
            .user_agent(USER_AGENT)
            .timeout(Duration::from_secs(config.request_timeout_secs))
            .connect_timeout(Duration::from_secs(8))
            .https_only(config.api_base_url.scheme() == "https")
            .build()
            .map_err(|e| ApiClientError::Network(e.to_string()))?;

        Ok(Self {
            http,
            base_url: config.api_base_url.clone(),
            max_retries: config.max_retries,
            traces: Arc::new(Mutex::new(VecDeque::with_capacity(MAX_NETWORK_TRACES))),
        })
    }

    pub fn snapshot_traces(&self) -> Vec<NetworkTraceEntry> {
        self.traces
            .lock()
            .map(|guard| guard.iter().cloned().collect())
            .unwrap_or_default()
    }

    pub fn clear_traces(&self) {
        if let Ok(mut guard) = self.traces.lock() {
            guard.clear();
        }
    }

    fn push_trace(&self, entry: NetworkTraceEntry) {
        if let Ok(mut guard) = self.traces.lock() {
            if guard.len() >= MAX_NETWORK_TRACES {
                guard.pop_front();
            }
            guard.push_back(entry);
        }
    }

    pub fn endpoint(&self, path: &str) -> Result<Url, ApiClientError> {
        let normalized = if path.starts_with("/api/") {
            path.to_string()
        } else if path.starts_with('/') {
            format!("/api{path}")
        } else {
            format!("/api/{path}")
        };

        self.base_url
            .join(&normalized)
            .map_err(|e| ApiClientError::InvalidUrl(e.to_string()))
    }

    pub async fn login(&self, req: &LoginRequest) -> Result<LoginResponse, ApiClientError> {
        // Never retry login automatically to avoid duplicate lockout attempts.
        self.send_json(Method::POST, "/auth/login", None, Some(req), false)
            .await
    }

    pub async fn refresh_token(
        &self,
        refresh_token: &str,
    ) -> Result<RefreshTokenResponse, ApiClientError> {
        let req = RefreshTokenRequest {
            refresh_token: refresh_token.to_string(),
        };
        self.send_json(Method::POST, "/auth/token/refresh", None, Some(&req), false)
            .await
    }

    pub async fn logout_native(&self, refresh_token: &str) -> Result<(), ApiClientError> {
        let req = RefreshTokenRequest {
            refresh_token: refresh_token.to_string(),
        };
        let _: serde_json::Value = self
            .send_json(Method::POST, "/auth/token/logout", None, Some(&req), false)
            .await?;
        Ok(())
    }

    pub async fn start_google_auth(
        &self,
        req: &DesktopGoogleAuthStartRequest,
    ) -> Result<DesktopGoogleAuthStartResponse, ApiClientError> {
        self.send_json(
            Method::POST,
            "/desktop/auth/google/start",
            None,
            Some(req),
            false,
        )
        .await
    }

    pub async fn exchange_google_auth(
        &self,
        req: &DesktopGoogleAuthExchangeRequest,
    ) -> Result<DesktopGoogleAuthExchangeResponse, ApiClientError> {
        self.send_json(
            Method::POST,
            "/desktop/auth/google/exchange",
            None,
            Some(req),
            false,
        )
        .await
    }

    pub async fn register_device(
        &self,
        bearer_token: &str,
        req: &DesktopDeviceRegisterRequest,
    ) -> Result<DesktopDeviceDto, ApiClientError> {
        self.send_json(
            Method::POST,
            "/desktop/devices/register",
            Some(bearer_token),
            Some(req),
            true,
        )
        .await
    }

    pub async fn list_devices(
        &self,
        bearer_token: &str,
    ) -> Result<Vec<DesktopDeviceDto>, ApiClientError> {
        self.send_json::<(), _>(
            Method::GET,
            "/desktop/devices",
            Some(bearer_token),
            None,
            true,
        )
        .await
    }

    pub async fn revoke_device(
        &self,
        bearer_token: &str,
        device_id: &str,
    ) -> Result<(), ApiClientError> {
        let path = format!("/desktop/devices/{device_id}");
        let _: serde_json::Value = self
            .send_json::<(), _>(Method::DELETE, &path, Some(bearer_token), None, false)
            .await?;
        Ok(())
    }

    pub async fn list_desktop_orders(
        &self,
        bearer_token: &str,
    ) -> Result<Vec<DesktopOrderDto>, ApiClientError> {
        self.send_json::<(), _>(
            Method::GET,
            "/desktop/orders",
            Some(bearer_token),
            None,
            true,
        )
        .await
    }

    pub async fn create_spectator_session(
        &self,
        bearer_token: &str,
        req: &SpectatorSessionCreateRequest,
    ) -> Result<SpectatorSessionCreateResponse, ApiClientError> {
        self.send_json(
            Method::POST,
            "/spectator/sessions",
            Some(bearer_token),
            Some(req),
            false,
        )
        .await
    }

    pub async fn consume_spectator_session(
        &self,
        bearer_token: &str,
        req: &SpectatorSessionConsumeRequest,
    ) -> Result<SpectatorSessionConsumeResponse, ApiClientError> {
        // Strictly single-use: never retry consume automatically.
        self.send_json(
            Method::POST,
            "/spectator/sessions/consume",
            Some(bearer_token),
            Some(req),
            false,
        )
        .await
    }

    pub async fn report_spectator_status(
        &self,
        bearer_token: &str,
        session_id: &str,
        req: &SpectatorSessionStatusRequest,
    ) -> Result<(), ApiClientError> {
        let path = format!("/spectator/sessions/{session_id}/status");
        let _: serde_json::Value = self
            .send_json(Method::POST, &path, Some(bearer_token), Some(req), true)
            .await?;
        Ok(())
    }

    async fn send_json<B, R>(
        &self,
        method: Method,
        path: &str,
        bearer_token: Option<&str>,
        body: Option<&B>,
        allow_retry: bool,
    ) -> Result<R, ApiClientError>
    where
        B: Serialize + Sync,
        R: DeserializeOwned,
    {
        let url = self.endpoint(path)?;
        let max_attempts = if allow_retry {
            self.max_retries.saturating_add(1)
        } else {
            1
        };

        let serialized_req_body = body
            .and_then(|b| serde_json::to_string(b).ok())
            .map(|s| truncate_and_redact(&s));
        let curl_command = build_safe_curl(
            &method,
            &url,
            bearer_token.is_some(),
            serialized_req_body.as_deref(),
        );

        let mut attempt = 0u32;
        loop {
            attempt += 1;
            let request_id = Uuid::new_v4().to_string();
            let started_at = Instant::now();
            let timestamp: DateTime<Utc> = Utc::now();
            debug!(
                %request_id,
                method = %method,
                path,
                attempt,
                "Sending LeoRank API request"
            );

            let mut req_builder = self
                .http
                .request(method.clone(), url.clone())
                .header("Accept", "application/json")
                .header("X-Request-Id", &request_id);

            if let Some(token) = bearer_token {
                req_builder = req_builder.bearer_auth(token);
            }
            if let Some(payload) = body {
                req_builder = req_builder.json(payload);
            }

            let response = match req_builder.send().await {
                Ok(resp) => resp,
                Err(err) => {
                    let duration_ms = u64::try_from(started_at.elapsed().as_millis()).unwrap_or(0);
                    let api_err = if err.is_timeout() {
                        ApiClientError::Timeout
                    } else {
                        ApiClientError::Network(err.to_string())
                    };
                    self.push_trace(NetworkTraceEntry {
                        id: request_id.clone(),
                        timestamp,
                        method: method.as_str().to_string(),
                        path: url.path().to_string(),
                        status: None,
                        duration_ms,
                        request_body: serialized_req_body.clone(),
                        response_body: None,
                        error: Some(redact_sensitive(&api_err.to_string())),
                        curl_command: curl_command.clone(),
                    });
                    if attempt < max_attempts && api_err.is_retryable() {
                        let backoff_ms = 250u64.saturating_mul(2u64.pow(attempt - 1));
                        warn!(%request_id, attempt, backoff_ms, "Transient network error; retrying");
                        tokio::time::sleep(Duration::from_millis(backoff_ms)).await;
                        continue;
                    }
                    return Err(api_err);
                }
            };

            let status = response.status();
            let retry_after = response
                .headers()
                .get("retry-after")
                .and_then(|v| v.to_str().ok())
                .and_then(|s| s.parse::<u64>().ok());

            let raw_text = response.text().await.unwrap_or_default();
            let duration_ms = u64::try_from(started_at.elapsed().as_millis()).unwrap_or(0);
            let safe_res_body = if raw_text.trim().is_empty() {
                None
            } else {
                Some(truncate_and_redact(&raw_text))
            };

            if status.is_success() {
                let parsed = serde_json::from_str::<R>(&raw_text)
                    .map_err(|e| ApiClientError::Decode(e.to_string()));
                self.push_trace(NetworkTraceEntry {
                    id: request_id.clone(),
                    timestamp,
                    method: method.as_str().to_string(),
                    path: url.path().to_string(),
                    status: Some(status.as_u16()),
                    duration_ms,
                    request_body: serialized_req_body.clone(),
                    response_body: safe_res_body,
                    error: parsed.as_ref().err().map(|e| e.to_string()),
                    curl_command: curl_command.clone(),
                });
                return parsed;
            }

            let err_body = serde_json::from_str::<ApiErrorBody>(&raw_text).ok();
            let message = err_body
                .as_ref()
                .map(ApiErrorBody::extract_message)
                .unwrap_or_default();

            self.push_trace(NetworkTraceEntry {
                id: request_id.clone(),
                timestamp,
                method: method.as_str().to_string(),
                path: url.path().to_string(),
                status: Some(status.as_u16()),
                duration_ms,
                request_body: serialized_req_body.clone(),
                response_body: safe_res_body,
                error: Some(if message.is_empty() {
                    format!("HTTP {}", status.as_u16())
                } else {
                    redact_sensitive(&message)
                }),
                curl_command: curl_command.clone(),
            });

            let api_err = match status {
                StatusCode::UNAUTHORIZED => ApiClientError::Unauthorized {
                    request_id: request_id.clone(),
                },
                StatusCode::FORBIDDEN => ApiClientError::Forbidden {
                    message,
                    request_id: request_id.clone(),
                },
                StatusCode::TOO_MANY_REQUESTS => ApiClientError::RateLimited {
                    retry_after_secs: retry_after,
                    request_id: request_id.clone(),
                },
                s if s.is_client_error() => ApiClientError::ClientError {
                    status: s.as_u16(),
                    message,
                    request_id: request_id.clone(),
                },
                s => ApiClientError::ServerError {
                    status: s.as_u16(),
                    message,
                    request_id: request_id.clone(),
                },
            };

            if attempt < max_attempts && api_err.is_retryable() {
                let backoff_ms = retry_after
                    .map(|s| s.min(5) * 1000)
                    .unwrap_or_else(|| 250u64.saturating_mul(2u64.pow(attempt - 1)));
                warn!(%request_id, status = status.as_u16(), attempt, backoff_ms, "Retryable API status");
                tokio::time::sleep(Duration::from_millis(backoff_ms)).await;
                continue;
            }

            return Err(api_err);
        }
    }
}
