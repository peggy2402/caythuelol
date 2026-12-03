use leorank_core::{CoreError, PublicErrorDto};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum ApiClientError {
    #[error("Invalid API URL: {0}")]
    InvalidUrl(String),

    #[error("Network request failed: {0}")]
    Network(String),

    #[error("Request timed out")]
    Timeout,

    #[error("Authentication required or token expired")]
    Unauthorized { request_id: String },

    #[error("Access forbidden: {message}")]
    Forbidden { message: String, request_id: String },

    #[error("Rate limited (retry after {retry_after_secs:?}s)")]
    RateLimited {
        retry_after_secs: Option<u64>,
        request_id: String,
    },

    #[error("API rejected request (HTTP {status}): {message}")]
    ClientError {
        status: u16,
        message: String,
        request_id: String,
    },

    #[error("Server error (HTTP {status}): {message}")]
    ServerError {
        status: u16,
        message: String,
        request_id: String,
    },

    #[error("Failed to decode API response: {0}")]
    Decode(String),
}

impl ApiClientError {
    pub fn is_retryable(&self) -> bool {
        matches!(
            self,
            Self::Network(_)
                | Self::Timeout
                | Self::RateLimited { .. }
                | Self::ServerError {
                    status: 502..=504,
                    ..
                }
        )
    }

    pub fn to_public_error(&self) -> PublicErrorDto {
        match self {
            Self::Unauthorized { request_id } => PublicErrorDto::new(
                "UNAUTHORIZED",
                "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.",
                false,
                Some(request_id.clone()),
            ),
            Self::Forbidden {
                message,
                request_id,
            } => PublicErrorDto::new(
                "FORBIDDEN",
                sanitize_api_message(message, "Bạn không có quyền thực hiện thao tác này."),
                false,
                Some(request_id.clone()),
            ),
            Self::RateLimited { request_id, .. } => PublicErrorDto::new(
                "RATE_LIMITED",
                "Hệ thống đang nhận nhiều yêu cầu. Vui lòng thử lại sau vài giây.",
                true,
                Some(request_id.clone()),
            ),
            Self::ClientError {
                message,
                request_id,
                ..
            } => PublicErrorDto::new(
                "REQUEST_REJECTED",
                sanitize_api_message(
                    message,
                    "Yêu cầu không hợp lệ. Vui lòng kiểm tra lại thông tin.",
                ),
                false,
                Some(request_id.clone()),
            ),
            Self::Timeout | Self::Network(_) => PublicErrorDto::new(
                "NETWORK_ERROR",
                "Không thể kết nối tới máy chủ LeoRank. Vui lòng kiểm tra kết nối mạng.",
                true,
                None,
            ),
            Self::ServerError {
                status,
                message,
                request_id,
            } => {
                let fallback = "Máy chủ LeoRank đang tạm bận. Vui lòng thử lại sau ít phút.";
                let public_msg = if *status == 503 {
                    sanitize_api_message(message, fallback)
                } else {
                    fallback.to_string()
                };
                PublicErrorDto::new(
                    "SERVICE_UNAVAILABLE",
                    public_msg,
                    true,
                    Some(request_id.clone()),
                )
            }
            Self::InvalidUrl(_) | Self::Decode(_) => {
                PublicErrorDto::from_core(&CoreError::Internal(self.to_string()), None)
            }
        }
    }
}

fn sanitize_api_message(raw: &str, fallback: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return fallback.to_string();
    }
    let lower = trimmed.to_lowercase();
    if matches!(
        lower.as_str(),
        "bad request"
            | "unauthorized"
            | "forbidden"
            | "not found"
            | "internal server error"
            | "service unavailable"
    ) || lower.contains("henrikdev")
        || lower.contains("riot_api_key")
        || lower.starts_with("<!doctype")
        || lower.starts_with("<html")
    {
        return fallback.to_string();
    }
    trimmed.to_string()
}
