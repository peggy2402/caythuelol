pub mod config;
pub mod error;
pub mod logging;
pub mod models;

pub use config::{validate_endpoint_url, AppConfig, DEFAULT_API_BASE_URL, DEFAULT_WEBSITE_URL};
pub use error::{CoreError, PublicErrorDto};
pub use logging::{init_tracing, redact_sensitive, DiagnosticReport};
pub use models::{DeviceInfo, OrderSummary, PlatformInfo, UserProfile, UserRole};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn config_rejects_non_https_remote_urls() {
        let err = AppConfig::build("http://apil-lr.leorank.site", DEFAULT_WEBSITE_URL);
        assert!(err.is_err());
    }

    #[test]
    fn config_allows_https_and_localhost_http() {
        assert!(AppConfig::build(DEFAULT_API_BASE_URL, DEFAULT_WEBSITE_URL).is_ok());
        assert!(AppConfig::build("http://localhost:4000", "http://127.0.0.1:3000").is_ok());
    }

    #[test]
    fn redacts_tokens_passwords_and_encryption_keys() {
        let raw = r#"Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjoiMSJ9.sig123 password=mySecret123 encryptionKey="p1l4yHkYASQOU5/u7AVq1Np/m9Gpszl9" RGAPI-1234-abcd"#;
        let cleaned = redact_sensitive(raw);
        assert!(!cleaned.contains("eyJhbGciOiJIUzI1NiJ9"));
        assert!(!cleaned.contains("mySecret123"));
        assert!(!cleaned.contains("p1l4yHkYASQOU5"));
        assert!(!cleaned.contains("RGAPI-1234-abcd"));
        assert!(cleaned.contains("[REDACTED]"));
    }

    #[test]
    fn public_error_never_leaks_internal_message() {
        let err = CoreError::Internal("db connection string mongodb+srv://secret".to_string());
        let dto = PublicErrorDto::from_core(&err, Some("req-1".to_string()));
        assert_eq!(dto.code, "INTERNAL_ERROR");
        assert!(!dto.message.contains("mongodb"));
        assert_eq!(dto.request_id.as_deref(), Some("req-1"));
    }
}
