use serde::{Deserialize, Serialize};
use url::Url;

use crate::error::CoreError;

pub const DEFAULT_API_BASE_URL: &str = "https://apil-lr.leorank.site";
pub const DEFAULT_WEBSITE_URL: &str = "https://www.leorank.site";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub api_base_url: Url,
    pub website_url: Url,
    pub request_timeout_secs: u64,
    pub max_retries: u32,
    pub allow_experimental_spectator_launch: bool,
}

impl AppConfig {
    /// Builds validated production-safe configuration.
    /// Rejects non-HTTPS endpoints except `localhost` / `127.0.0.1` for local development.
    pub fn build(api_base_url: &str, website_url: &str) -> Result<Self, CoreError> {
        let parsed_api = validate_endpoint_url(api_base_url)?;
        let parsed_web = validate_endpoint_url(website_url)?;

        Ok(Self {
            api_base_url: parsed_api,
            website_url: parsed_web,
            request_timeout_secs: 15,
            max_retries: 2,
            allow_experimental_spectator_launch: false,
        })
    }

    pub fn from_env() -> Result<Self, CoreError> {
        let api_url = std::env::var("LEORANK_API_BASE_URL")
            .unwrap_or_else(|_| DEFAULT_API_BASE_URL.to_string());
        let web_url = std::env::var("LEORANK_WEBSITE_URL")
            .unwrap_or_else(|_| DEFAULT_WEBSITE_URL.to_string());
        Self::build(&api_url, &web_url)
    }
}

pub fn validate_endpoint_url(raw: &str) -> Result<Url, CoreError> {
    let parsed = Url::parse(raw.trim())
        .map_err(|e| CoreError::InvalidConfig(format!("Malformed URL: {e}")))?;

    let host = parsed
        .host_str()
        .ok_or_else(|| CoreError::InvalidConfig("URL must include a host".to_string()))?;

    let is_local_dev = matches!(host, "localhost" | "127.0.0.1");
    if parsed.scheme() != "https" && !(parsed.scheme() == "http" && is_local_dev) {
        return Err(CoreError::InvalidConfig(format!(
            "Endpoint URL must use HTTPS (got scheme '{}')",
            parsed.scheme()
        )));
    }

    Ok(parsed)
}
