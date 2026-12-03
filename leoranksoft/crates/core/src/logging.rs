use chrono::{DateTime, Utc};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;
use tracing_subscriber::{fmt, layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};

use crate::models::PlatformInfo;

/// Initializes structured tracing once for the desktop application.
pub fn init_tracing(json_logs: bool) {
    let filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| EnvFilter::new("info,leorank=debug,reqwest=warn,hyper=warn"));

    if json_logs {
        let _ = tracing_subscriber::registry()
            .with(filter)
            .with(fmt::layer().json().with_target(true))
            .try_init();
    } else {
        let _ = tracing_subscriber::registry()
            .with(filter)
            .with(fmt::layer().compact().with_target(true))
            .try_init();
    }
}

/// Redacts sensitive credentials (Bearer tokens, JWTs, passwords, encryption keys, API keys)
/// before emitting diagnostics or log exports.
pub fn redact_sensitive(input: &str) -> String {
    static PATTERNS: OnceLock<Vec<(Regex, &'static str)>> = OnceLock::new();
    let patterns = PATTERNS.get_or_init(|| {
        let specs = [
            // Authorization Bearer headers
            (r"(?i)(bearer\s+)[A-Za-z0-9\-_\.=]+", "$1[REDACTED]"),
            // JWT strings (header.payload.signature)
            (
                r"\beyJ[A-Za-z0-9\-_]+\.eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\b",
                "[REDACTED_JWT]",
            ),
            // JSON fields containing secrets
            (
                r#"(?i)("?(?:password|token|access_token|refresh_token|authorization|encryptionKey|encryption_key|riot_api_key|api_key|secret|session|codeVerifier|code_verifier)"?\s*[:=]\s*"?)([^"\s,&}]+)("?)"#,
                "$1[REDACTED]$3",
            ),
            // Riot API keys (RGAPI-...)
            (r"\bRGAPI-[A-Za-z0-9\-]+\b", "[REDACTED_RIOT_KEY]"),
        ];

        specs
            .into_iter()
            .filter_map(|(pat, rep)| Regex::new(pat).ok().map(|re| (re, rep)))
            .collect()
    });

    let mut out = input.to_string();
    for (re, replacement) in patterns {
        out = re.replace_all(&out, *replacement).into_owned();
    }
    out
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiagnosticReport {
    pub generated_at: DateTime<Utc>,
    pub platform: PlatformInfo,
    pub connection_mode: String,
    pub authenticated: bool,
    pub detected_games: Vec<String>,
    pub recent_events: Vec<String>,
}

impl DiagnosticReport {
    pub fn sanitized(mut self) -> Self {
        self.recent_events = self
            .recent_events
            .into_iter()
            .map(|line| redact_sensitive(&line))
            .collect();
        self
    }
}
