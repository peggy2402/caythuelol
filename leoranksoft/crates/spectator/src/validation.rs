use std::str::FromStr;
use std::sync::OnceLock;

use regex::Regex;
use serde::{Deserialize, Serialize};
use thiserror::Error;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum SpectatorValidationError {
    #[error("Invalid spectator session identifier")]
    InvalidSessionId,

    #[error("Unsupported or unknown Riot platform: {0}")]
    UnsupportedPlatform(String),

    #[error("Spectator host does not match authorized Riot allowlist")]
    DisallowedHost,

    #[error("Invalid match game ID")]
    InvalidGameId,

    #[error("Invalid spectator encryption key format")]
    InvalidEncryptionKey,
}

/// Official Riot League of Legends platform routing values.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum RiotPlatform {
    Vn2,
    Sg2,
    Tw2,
    Th2,
    Ph2,
    Oc1,
    Kr,
    Jp1,
    Na1,
    Euw1,
    Eun1,
    Br1,
    La1,
    La2,
    Tr1,
    Ru,
}

impl RiotPlatform {
    pub const fn as_code(self) -> &'static str {
        match self {
            Self::Vn2 => "VN2",
            Self::Sg2 => "SG2",
            Self::Tw2 => "TW2",
            Self::Th2 => "TH2",
            Self::Ph2 => "PH2",
            Self::Oc1 => "OC1",
            Self::Kr => "KR",
            Self::Jp1 => "JP1",
            Self::Na1 => "NA1",
            Self::Euw1 => "EUW1",
            Self::Eun1 => "EUN1",
            Self::Br1 => "BR1",
            Self::La1 => "LA1",
            Self::La2 => "LA2",
            Self::Tr1 => "TR1",
            Self::Ru => "RU",
        }
    }

    /// Official Riot spectator host allowlist per platform.
    pub const fn expected_spectator_host(self) -> &'static str {
        match self {
            Self::Vn2 => "spectator.vn2.lol.pvp.net:8080",
            Self::Sg2 => "spectator.sg2.lol.pvp.net:8080",
            Self::Tw2 => "spectator.tw2.lol.pvp.net:8080",
            Self::Th2 => "spectator.th2.lol.pvp.net:8080",
            Self::Ph2 => "spectator.ph2.lol.pvp.net:8080",
            Self::Oc1 => "spectator.oc1.lol.pvp.net:8080",
            Self::Kr => "spectator.kr.lol.pvp.net:8080",
            Self::Jp1 => "spectator.jp1.lol.pvp.net:8080",
            Self::Na1 => "spectator.na1.lol.pvp.net:8080",
            Self::Euw1 => "spectator.euw1.lol.pvp.net:8080",
            Self::Eun1 => "spectator.eun1.lol.pvp.net:8080",
            Self::Br1 => "spectator.br1.lol.pvp.net:8080",
            Self::La1 => "spectator.la1.lol.pvp.net:8080",
            Self::La2 => "spectator.la2.lol.pvp.net:8080",
            Self::Tr1 => "spectator.tr1.lol.pvp.net:8080",
            Self::Ru => "spectator.ru.lol.pvp.net:8080",
        }
    }
}

impl FromStr for RiotPlatform {
    type Err = SpectatorValidationError;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s.trim().to_ascii_uppercase().as_str() {
            "VN2" => Ok(Self::Vn2),
            "SG2" => Ok(Self::Sg2),
            "TW2" => Ok(Self::Tw2),
            "TH2" => Ok(Self::Th2),
            "PH2" => Ok(Self::Ph2),
            "OC1" => Ok(Self::Oc1),
            "KR" => Ok(Self::Kr),
            "JP1" => Ok(Self::Jp1),
            "NA1" => Ok(Self::Na1),
            "EUW1" => Ok(Self::Euw1),
            "EUN1" => Ok(Self::Eun1),
            "BR1" => Ok(Self::Br1),
            "LA1" => Ok(Self::La1),
            "LA2" => Ok(Self::La2),
            "TR1" => Ok(Self::Tr1),
            "RU" => Ok(Self::Ru),
            other => Err(SpectatorValidationError::UnsupportedPlatform(
                other.to_string(),
            )),
        }
    }
}

/// Strictly validated spectator launch parameters.
/// Contains zero shell metacharacters and is safe to pass as an argv element.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ValidatedSpectatorParams {
    pub platform: RiotPlatform,
    pub spectator_host: String,
    pub game_id: u64,
    encryption_key: String,
}

impl ValidatedSpectatorParams {
    pub fn validate(
        platform_raw: &str,
        spectator_host_raw: &str,
        game_id_raw: &str,
        encryption_key_raw: &str,
    ) -> Result<Self, SpectatorValidationError> {
        let platform = RiotPlatform::from_str(platform_raw)?;

        let normalized_host = spectator_host_raw.trim().to_ascii_lowercase();
        if normalized_host != platform.expected_spectator_host() {
            return Err(SpectatorValidationError::DisallowedHost);
        }

        let game_id = game_id_raw
            .trim()
            .parse::<u64>()
            .map_err(|_| SpectatorValidationError::InvalidGameId)?;
        if game_id == 0 {
            return Err(SpectatorValidationError::InvalidGameId);
        }

        let key = encryption_key_raw.trim();
        validate_encryption_key(key)?;

        Ok(Self {
            platform,
            spectator_host: normalized_host,
            game_id,
            encryption_key: key.to_string(),
        })
    }

    /// Formats the single spectator argument expected by the League client binary.
    /// Never pass this through a shell; pass as an isolated `Command::arg(...)`.
    pub fn to_client_argument(&self) -> String {
        format!(
            "spectator {} {} {} {}",
            self.spectator_host,
            self.encryption_key,
            self.game_id,
            self.platform.as_code()
        )
    }
}

pub fn validate_session_id(raw: &str) -> Result<String, SpectatorValidationError> {
    static SESSION_RE: OnceLock<Regex> = OnceLock::new();
    let trimmed = raw.trim();
    let re = SESSION_RE.get_or_init(|| {
        // Safe opaque session token: 16..=128 URL-safe alphanumeric / hyphen / underscore chars.
        Regex::new(r"^[A-Za-z0-9_-]{16,128}$").unwrap_or_else(|_| unreachable!())
    });

    if !re.is_match(trimmed) {
        return Err(SpectatorValidationError::InvalidSessionId);
    }
    Ok(trimmed.to_string())
}

pub fn validate_encryption_key(raw: &str) -> Result<(), SpectatorValidationError> {
    static KEY_RE: OnceLock<Regex> = OnceLock::new();
    let re = KEY_RE.get_or_init(|| {
        // Standard Base64 characters, 16..=128 length (Riot encryptionKey is 32-char base64).
        Regex::new(r"^[A-Za-z0-9+/=]{16,128}$").unwrap_or_else(|_| unreachable!())
    });

    if !re.is_match(raw) {
        return Err(SpectatorValidationError::InvalidEncryptionKey);
    }
    Ok(())
}
