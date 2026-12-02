use leorank_spectator::validate_session_id;
use serde::{Deserialize, Serialize};
use url::Url;

const ALLOWED_EXTERNAL_HOSTS: &[&str] = &["www.leorank.site", "leorank.site"];

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "action", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ParsedDeepLink {
    Spectate { session_id: String },
}

/// Strictly parses and validates `leorank://` custom protocol URLs.
/// Supported format: `leorank://spectate?session=<ONE_TIME_SESSION_ID>`
pub fn parse_deep_link(raw_url: &str) -> Result<ParsedDeepLink, String> {
    let parsed =
        Url::parse(raw_url.trim()).map_err(|_| "Liên kết không đúng định dạng.".to_string())?;

    if parsed.scheme() != "leorank" {
        return Err("Giao thức liên kết không được hỗ trợ.".to_string());
    }

    let action = parsed.host_str().unwrap_or_default().to_ascii_lowercase();
    if action != "spectate" {
        return Err("Hành động trong liên kết không được hỗ trợ.".to_string());
    }

    // Reject URLs containing credentials, fragments, or unexpected sensitive query keys.
    if !parsed.username().is_empty() || parsed.password().is_some() || parsed.fragment().is_some() {
        return Err("Liên kết chứa thành phần không hợp lệ.".to_string());
    }

    let mut session_value: Option<String> = None;
    for (k, v) in parsed.query_pairs() {
        if k == "session" {
            if session_value.is_some() {
                return Err("Liên kết chứa nhiều tham số session trùng lặp.".to_string());
            }
            session_value = Some(v.into_owned());
        } else {
            return Err("Liên kết chứa tham số không được phép.".to_string());
        }
    }

    let raw_session =
        session_value.ok_or_else(|| "Thiếu mã phiên spectator trong liên kết.".to_string())?;
    let validated = validate_session_id(&raw_session)
        .map_err(|_| "Mã phiên spectator không hợp lệ.".to_string())?;

    Ok(ParsedDeepLink::Spectate {
        session_id: validated,
    })
}

/// Validates that an external URL is HTTPS and points to an allowlisted LeoRank domain.
pub fn validate_external_url(raw_url: &str) -> Result<Url, String> {
    let parsed = Url::parse(raw_url.trim()).map_err(|_| "URL không hợp lệ.".to_string())?;
    if parsed.scheme() != "https" {
        return Err("Chỉ cho phép mở liên kết HTTPS an toàn.".to_string());
    }
    let host = parsed
        .host_str()
        .ok_or_else(|| "URL thiếu tên miền.".to_string())?
        .to_ascii_lowercase();
    if !ALLOWED_EXTERNAL_HOSTS.contains(&host.as_str()) {
        return Err("Tên miền không nằm trong danh sách cho phép của LeoRank.".to_string());
    }
    Ok(parsed)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_valid_spectate_deep_link() {
        let res = parse_deep_link("leorank://spectate?session=sess_0123456789abcdef");
        assert_eq!(
            res,
            Ok(ParsedDeepLink::Spectate {
                session_id: "sess_0123456789abcdef".to_string()
            })
        );
    }

    #[test]
    fn rejects_malicious_or_extra_param_deep_links() {
        assert!(parse_deep_link("leorank://spectate?session=short").is_err());
        assert!(
            parse_deep_link("leorank://spectate?session=sess_0123456789abcdef&token=jwt").is_err()
        );
        assert!(
            parse_deep_link("https://www.leorank.site/spectate?session=sess_0123456789abcdef")
                .is_err()
        );
        assert!(parse_deep_link("leorank://exec?cmd=calc").is_err());
    }

    #[test]
    fn allows_only_https_leorank_external_urls() {
        assert!(validate_external_url("https://www.leorank.site/download").is_ok());
        assert!(validate_external_url("https://leorank.site/orders").is_ok());
        assert!(validate_external_url("http://www.leorank.site/download").is_err());
        assert!(validate_external_url("https://evil.example.com").is_err());
    }
}
