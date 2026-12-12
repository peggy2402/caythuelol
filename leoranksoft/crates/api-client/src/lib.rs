pub mod client;
pub mod dto;
pub mod error;

pub use client::LeoRankApiClient;
pub use dto::{
    DesktopDeviceDto, DesktopDeviceRegisterRequest, DesktopGoogleAuthExchangeRequest,
    DesktopGoogleAuthExchangeResponse, DesktopGoogleAuthStartRequest,
    DesktopGoogleAuthStartResponse, DesktopOrderDto, LiveMatchInfoDto, LoginRequest, LoginResponse,
    NetworkTraceEntry, SpectatorSessionConsumeRequest, SpectatorSessionConsumeResponse,
    SpectatorSessionCreateRequest, SpectatorSessionCreateResponse, SpectatorSessionStatusRequest,
};
pub use error::ApiClientError;

#[cfg(test)]
mod tests {
    use super::*;
    use leorank_core::{AppConfig, DEFAULT_API_BASE_URL, DEFAULT_WEBSITE_URL};

    #[test]
    fn normalizes_api_prefix_on_endpoints() {
        let cfg = AppConfig::build(DEFAULT_API_BASE_URL, DEFAULT_WEBSITE_URL);
        assert!(cfg.is_ok());
        if let Ok(cfg) = cfg {
            let client = LeoRankApiClient::new(&cfg);
            assert!(client.is_ok());
            if let Ok(client) = client {
                let url = client.endpoint("/desktop/orders");
                assert_eq!(
                    url.map(|u| u.to_string()).ok().as_deref(),
                    Some("https://www.leorankgg.vn/api/desktop/orders")
                );
            }
        }
    }

    #[test]
    fn hides_raw_bad_request_and_provider_names_from_public_errors() {
        let err = ApiClientError::ClientError {
            status: 400,
            message: "Bad Request".to_string(),
            request_id: "req-42".to_string(),
        };
        let dto = err.to_public_error();
        assert_ne!(dto.message, "Bad Request");

        let leak = ApiClientError::ClientError {
            status: 400,
            message: "HenrikDev API lỗi".to_string(),
            request_id: "req-43".to_string(),
        };
        assert!(!leak
            .to_public_error()
            .message
            .to_lowercase()
            .contains("henrikdev"));
    }

    #[test]
    fn retryability_classification_is_strict() {
        assert!(ApiClientError::Timeout.is_retryable());
        assert!(ApiClientError::ServerError {
            status: 503,
            message: "Hệ thống tra cứu trận trực tiếp Riot đang tạm bận.".into(),
            request_id: "1".into()
        }
        .is_retryable());
        assert!(!ApiClientError::Unauthorized {
            request_id: "1".into()
        }
        .is_retryable());
        assert!(!ApiClientError::ServerError {
            status: 500,
            message: "Internal Server Error".into(),
            request_id: "1".into()
        }
        .is_retryable());
    }

    #[test]
    fn preserves_safe_503_messages_while_hiding_500_internals() {
        let riot_busy = ApiClientError::ServerError {
            status: 503,
            message: "Khóa kết nối máy chủ Riot tạm thời hết hạn.".into(),
            request_id: "req-503".into(),
        };
        assert_eq!(
            riot_busy.to_public_error().message,
            "Khóa kết nối máy chủ Riot tạm thời hết hạn."
        );

        let internal_500 = ApiClientError::ServerError {
            status: 500,
            message: "MongoServerError: connection reset".into(),
            request_id: "req-500".into(),
        };
        assert!(!internal_500.to_public_error().message.contains("Mongo"));
    }
}
