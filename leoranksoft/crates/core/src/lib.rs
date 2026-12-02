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
        let fake_jwt = format!(
            "{}.{}.{}",
            "eyJhbGciOiJIUzI1NiJ9", "eyJ1c2VyIjoiMSJ9", "test_sig_0000"
        );
        let fake_enc_key = "A".repeat(32);
        let fake_riot_key = format!("RGAPI-{}", "0000-test");
        let raw = format!(
            "Authorization: Bearer {fake_jwt} password=unit_test_pw encryptionKey=\"{fake_enc_key}\" {fake_riot_key}"
        );
        let cleaned = redact_sensitive(&raw);
        assert!(!cleaned.contains(&fake_jwt));
        assert!(!cleaned.contains("unit_test_pw"));
        assert!(!cleaned.contains(&fake_enc_key));
        assert!(!cleaned.contains(&fake_riot_key));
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
