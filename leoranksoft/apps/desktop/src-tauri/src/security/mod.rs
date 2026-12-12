use leorank_spectator::validate_session_id;
use serde::{Deserialize, Serialize};
use url::Url;

const ALLOWED_EXTERNAL_HOSTS: &[&str] = &[
    "www.leorankgg.vn",
    "leorankgg.vn",
    "www.leorank.site",
    "leorank.site",
];

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "action", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ParsedDeepLink {
    Spectate { session_id: String },
    AuthCallback { code: String, state: String },
}

fn is_valid_url_safe_token(raw: &str, min_len: usize, max_len: usize) -> bool {
    let len = raw.len();
    (min_len..=max_len).contains(&len)
        && raw
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
}

/// Strictly parses and validates `leorank://` custom protocol URLs.
/// Supported formats:
/// - `leorank://spectate?session=<ONE_TIME_SESSION_ID>`
/// - `leorank://auth-callback?code=<ONE_TIME_CODE>&state=<STATE>`
pub fn parse_deep_link(raw_url: &str) -> Result<ParsedDeepLink, String> {
    let parsed =
        Url::parse(raw_url.trim()).map_err(|_| "Liên kết không đúng định dạng.".to_string())?;

    if parsed.scheme() != "leorank" {
        return Err("Giao thức liên kết không được hỗ trợ.".to_string());
    }

    // Reject URLs containing credentials, fragments, or unexpected sensitive query keys.
    if !parsed.username().is_empty() || parsed.password().is_some() || parsed.fragment().is_some() {
        return Err("Liên kết chứa thành phần không hợp lệ.".to_string());
    }

    let action = parsed.host_str().unwrap_or_default().to_ascii_lowercase();
    match action.as_str() {
        "spectate" => {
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

            let raw_session = session_value
                .ok_or_else(|| "Thiếu mã phiên spectator trong liên kết.".to_string())?;
            let validated = validate_session_id(&raw_session)
                .map_err(|_| "Mã phiên spectator không hợp lệ.".to_string())?;

            Ok(ParsedDeepLink::Spectate {
                session_id: validated,
            })
        }
        "auth-callback" => {
            let mut code_value: Option<String> = None;
            let mut state_value: Option<String> = None;

            for (k, v) in parsed.query_pairs() {
                match k.as_ref() {
                    "code" => {
                        if code_value.is_some() {
                            return Err("Liên kết chứa tham số code trùng lặp.".to_string());
                        }
                        code_value = Some(v.into_owned());
                    }
                    "state" => {
                        if state_value.is_some() {
                            return Err("Liên kết chứa tham số state trùng lặp.".to_string());
                        }
                        state_value = Some(v.into_owned());
                    }
                    _ => {
                        return Err("Liên kết xác thực chứa tham số không được phép.".to_string());
                    }
                }
            }

            let code = code_value.ok_or_else(|| "Thiếu mã xác thực trong liên kết.".to_string())?;
            let state =
                state_value.ok_or_else(|| "Thiếu mã trạng thái trong liên kết.".to_string())?;

            if !is_valid_url_safe_token(&code, 16, 128) || !is_valid_url_safe_token(&state, 24, 128)
            {
                return Err("Tham số xác thực trong liên kết không hợp lệ.".to_string());
            }

            Ok(ParsedDeepLink::AuthCallback { code, state })
        }
        _ => Err("Hành động trong liên kết không được hỗ trợ.".to_string()),
    }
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

/// Strictly validates the Google OAuth authorization endpoint before opening the system browser.
pub fn validate_google_oauth_url(raw_url: &str) -> Result<Url, String> {
    let parsed =
        Url::parse(raw_url.trim()).map_err(|_| "URL Google OAuth không hợp lệ.".to_string())?;
    if parsed.scheme() != "https" {
        return Err("URL đăng nhập Google bắt buộc phải dùng HTTPS.".to_string());
    }
    let host = parsed
        .host_str()
        .ok_or_else(|| "URL thiếu tên miền.".to_string())?
        .to_ascii_lowercase();
    if host != "accounts.google.com" || !parsed.path().starts_with("/o/oauth2/") {
        return Err("Đích đăng nhập Google không nằm trong danh sách tin cậy.".to_string());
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
    fn parses_valid_auth_callback_deep_link() {
        let code = "a".repeat(32);
        let state = "b".repeat(32);
        let url = format!("leorank://auth-callback?code={code}&state={state}");
        assert_eq!(
            parse_deep_link(&url),
            Ok(ParsedDeepLink::AuthCallback { code, state })
        );
    }

    #[test]
    fn rejects_malicious_or_extra_param_deep_links() {
        assert!(parse_deep_link("leorank://spectate?session=short").is_err());
        assert!(
            parse_deep_link("leorank://spectate?session=sess_0123456789abcdef&token=jwt").is_err()
        );
        assert!(parse_deep_link(
            "leorank://auth-callback?code=aaaaaaaaaaaaaaaa&state=bbbbbbbbbbbbbbbbbbbbbbbb&token=jwt"
        )
        .is_err());
        assert!(
            parse_deep_link("https://www.leorankgg.vn/spectate?session=sess_0123456789abcdef")
                .is_err()
        );
        assert!(parse_deep_link("leorank://exec?cmd=calc").is_err());
    }

    #[test]
    fn allows_only_https_leorank_external_urls() {
        assert!(validate_external_url("https://www.leorankgg.vn/download").is_ok());
        assert!(validate_external_url("https://leorankgg.vn/orders").is_ok());
        // Dual-domain backwards compatibility with legacy leorank.site links
        assert!(validate_external_url("https://www.leorank.site/download").is_ok());
        assert!(validate_external_url("https://leorank.site/orders").is_ok());
        assert!(validate_external_url("http://www.leorankgg.vn/download").is_err());
        assert!(validate_external_url("http://www.leorank.site/download").is_err());
        assert!(validate_external_url("https://evil.example.com").is_err());
    }

    #[test]
    fn allows_only_official_google_oauth_url() {
        assert!(validate_google_oauth_url(
            "https://accounts.google.com/o/oauth2/v2/auth?client_id=123"
        )
        .is_ok());
        assert!(validate_google_oauth_url("https://evil.com/o/oauth2/v2/auth").is_err());
        assert!(validate_google_oauth_url("http://accounts.google.com/o/oauth2/v2/auth").is_err());
    }
}
