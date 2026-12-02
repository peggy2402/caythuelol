use serde::{Deserialize, Serialize};
use thiserror::Error;

/// Internal domain errors across LeoRank Desktop core modules.
/// Never serialize this directly to the React frontend; always map via [`PublicErrorDto`].
#[derive(Debug, Error)]
pub enum CoreError {
    #[error("Invalid configuration: {0}")]
    InvalidConfig(String),

    #[error("Invalid input: {0}")]
    Validation(String),

    #[error("Unauthorized access: {0}")]
    Unauthorized(String),

    #[error("Forbidden operation: {0}")]
    Forbidden(String),

    #[error("Resource not found: {0}")]
    NotFound(String),

    #[error("Rate limit exceeded")]
    RateLimited { retry_after_secs: Option<u64> },

    #[error("External service unavailable: {0}")]
    ServiceUnavailable(String),

    #[error("Internal error: {0}")]
    Internal(String),
}

/// Safe, sanitized error payload returned over Tauri IPC to the frontend.
/// Guarantees zero leakage of internal paths, stack traces, tokens, or third-party providers.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct PublicErrorDto {
    pub code: String,
    pub message: String,
    pub retryable: bool,
    pub request_id: Option<String>,
}

impl PublicErrorDto {
    pub fn new(
        code: impl Into<String>,
        message: impl Into<String>,
        retryable: bool,
        request_id: Option<String>,
    ) -> Self {
        Self {
            code: code.into(),
            message: message.into(),
            retryable,
            request_id,
        }
    }

    pub fn from_core(err: &CoreError, request_id: Option<String>) -> Self {
        match err {
            CoreError::InvalidConfig(_) => Self::new(
                "CONFIG_ERROR",
                "Cấu hình ứng dụng không hợp lệ. Vui lòng kiểm tra lại cài đặt.",
                false,
                request_id,
            ),
            CoreError::Validation(msg) => Self::new("VALIDATION_ERROR", msg, false, request_id),
            CoreError::Unauthorized(_) => Self::new(
                "UNAUTHORIZED",
                "Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.",
                false,
                request_id,
            ),
            CoreError::Forbidden(_) => Self::new(
                "FORBIDDEN",
                "Bạn không có quyền thực hiện thao tác này.",
                false,
                request_id,
            ),
            CoreError::NotFound(_) => Self::new(
                "NOT_FOUND",
                "Không tìm thấy dữ liệu yêu cầu.",
                false,
                request_id,
            ),
            CoreError::RateLimited { .. } => Self::new(
                "RATE_LIMITED",
                "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít giây.",
                true,
                request_id,
            ),
            CoreError::ServiceUnavailable(_) => Self::new(
                "SERVICE_UNAVAILABLE",
                "Hệ thống LeoRank đang tạm bận. Vui lòng thử lại sau ít phút.",
                true,
                request_id,
            ),
            CoreError::Internal(_) => Self::new(
                "INTERNAL_ERROR",
                "Đã xảy ra lỗi không mong muốn. Vui lòng xuất log chẩn đoán nếu lỗi tiếp diễn.",
                true,
                request_id,
            ),
        }
    }
}
