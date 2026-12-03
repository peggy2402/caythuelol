use std::time::Duration;

use leorank_core::AppConfig;
use reqwest::{Client, Method, StatusCode};
use serde::{de::DeserializeOwned, Serialize};
use tracing::{debug, warn};
use url::Url;
use uuid::Uuid;

use crate::dto::{
    ApiErrorBody, DesktopDeviceDto, DesktopDeviceRegisterRequest, DesktopGoogleAuthExchangeRequest,
    DesktopGoogleAuthExchangeResponse, DesktopGoogleAuthStartRequest,
    DesktopGoogleAuthStartResponse, DesktopOrderDto, LoginRequest, LoginResponse,
    SpectatorSessionConsumeRequest, SpectatorSessionConsumeResponse, SpectatorSessionCreateRequest,
    SpectatorSessionCreateResponse, SpectatorSessionStatusRequest,
};
use crate::error::ApiClientError;

const USER_AGENT: &str = concat!("LeoRankDesktop/", env!("CARGO_PKG_VERSION"));

#[derive(Debug, Clone)]
pub struct LeoRankApiClient {
    http: Client,
    base_url: Url,
    max_retries: u32,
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
        })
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

        let mut attempt = 0u32;
        loop {
            attempt += 1;
            let request_id = Uuid::new_v4().to_string();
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
                    let api_err = if err.is_timeout() {
                        ApiClientError::Timeout
                    } else {
                        ApiClientError::Network(err.to_string())
                    };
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

            if status.is_success() {
                return response
                    .json::<R>()
                    .await
                    .map_err(|e| ApiClientError::Decode(e.to_string()));
            }

            let err_body = response.json::<ApiErrorBody>().await.ok();
            let message = err_body
                .as_ref()
                .map(ApiErrorBody::extract_message)
                .unwrap_or_default();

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
