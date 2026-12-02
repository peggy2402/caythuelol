use std::sync::Arc;

use chrono::{DateTime, Duration, Utc};
use leorank_core::{DeviceInfo, PlatformInfo, UserProfile};
use serde::{Deserialize, Serialize};
use sysinfo::System;
use thiserror::Error;
use tracing::{info, warn};
use uuid::Uuid;

use crate::store::{SecretStore, SecretStoreError};

const KEY_ACCESS_TOKEN: &str = "access_token";
const KEY_SESSION_META: &str = "session_meta";
const KEY_DEVICE_UUID: &str = "device_uuid";

#[derive(Debug, Error)]
pub enum AuthError {
    #[error("Secure credential storage failed: {0}")]
    Storage(#[from] SecretStoreError),

    #[error("Failed to parse stored session metadata: {0}")]
    CorruptedSession(String),

    #[error("Not authenticated")]
    Unauthenticated,

    #[error("Session expired")]
    SessionExpired,
}

/// Stored metadata without the raw bearer token.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionMetadata {
    pub user: UserProfile,
    pub issued_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
}

/// Public auth summary safe to expose to the React UI (never contains tokens).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicAuthState {
    pub authenticated: bool,
    pub user: Option<UserProfile>,
    pub expires_at: Option<DateTime<Utc>>,
    pub device: DeviceInfo,
}

pub struct SessionManager {
    store: Arc<dyn SecretStore>,
    app_version: String,
}

impl SessionManager {
    pub fn new(store: Arc<dyn SecretStore>, app_version: impl Into<String>) -> Self {
        Self {
            store,
            app_version: app_version.into(),
        }
    }

    /// Returns a stable per-installation device UUID persisted in OS secure storage.
    pub fn get_or_create_device_info(&self) -> Result<DeviceInfo, AuthError> {
        let device_id = match self.store.get(KEY_DEVICE_UUID)? {
            Some(raw) => match Uuid::parse_str(&raw) {
                Ok(parsed) => parsed,
                Err(_) => {
                    let fresh = Uuid::new_v4();
                    self.store.set(KEY_DEVICE_UUID, &fresh.to_string())?;
                    fresh
                }
            },
            None => {
                let fresh = Uuid::new_v4();
                self.store.set(KEY_DEVICE_UUID, &fresh.to_string())?;
                fresh
            }
        };

        let host_name = System::host_name().unwrap_or_else(|| "LeoRank Desktop".to_string());
        let os_version = System::long_os_version().unwrap_or_else(|| std::env::consts::OS.into());

        let mut platform = PlatformInfo::current(&self.app_version);
        platform.os_version = os_version;

        Ok(DeviceInfo {
            device_id,
            display_name: host_name,
            platform,
            registered_at: None,
            last_seen_at: Some(Utc::now()),
            revoked: false,
        })
    }

    pub fn save_session(
        &self,
        token: &str,
        user: UserProfile,
        ttl_hours: i64,
    ) -> Result<SessionMetadata, AuthError> {
        let now = Utc::now();
        let meta = SessionMetadata {
            user,
            issued_at: now,
            expires_at: now + Duration::hours(ttl_hours.max(1)),
        };

        let serialized =
            serde_json::to_string(&meta).map_err(|e| AuthError::CorruptedSession(e.to_string()))?;

        self.store.set(KEY_ACCESS_TOKEN, token)?;
        self.store.set(KEY_SESSION_META, &serialized)?;
        info!(user_id = %meta.user.id, "Stored desktop session in OS secure storage");
        Ok(meta)
    }

    pub fn get_active_token(&self) -> Result<String, AuthError> {
        let meta = self.get_metadata()?.ok_or(AuthError::Unauthenticated)?;
        if Utc::now() >= meta.expires_at {
            warn!(user_id = %meta.user.id, "Desktop session expired; wiping local token");
            let _ = self.logout();
            return Err(AuthError::SessionExpired);
        }

        self.store
            .get(KEY_ACCESS_TOKEN)?
            .ok_or(AuthError::Unauthenticated)
    }

    pub fn get_metadata(&self) -> Result<Option<SessionMetadata>, AuthError> {
        let Some(raw) = self.store.get(KEY_SESSION_META)? else {
            return Ok(None);
        };
        let meta: SessionMetadata =
            serde_json::from_str(&raw).map_err(|e| AuthError::CorruptedSession(e.to_string()))?;
        Ok(Some(meta))
    }

    pub fn public_state(&self) -> Result<PublicAuthState, AuthError> {
        let device = self.get_or_create_device_info()?;
        match self.get_metadata()? {
            Some(meta)
                if Utc::now() < meta.expires_at && self.store.get(KEY_ACCESS_TOKEN)?.is_some() =>
            {
                Ok(PublicAuthState {
                    authenticated: true,
                    user: Some(meta.user),
                    expires_at: Some(meta.expires_at),
                    device,
                })
            }
            Some(_) => {
                let _ = self.logout();
                Ok(PublicAuthState {
                    authenticated: false,
                    user: None,
                    expires_at: None,
                    device,
                })
            }
            None => Ok(PublicAuthState {
                authenticated: false,
                user: None,
                expires_at: None,
                device,
            }),
        }
    }

    pub fn logout(&self) -> Result<(), AuthError> {
        self.store.delete(KEY_ACCESS_TOKEN)?;
        self.store.delete(KEY_SESSION_META)?;
        info!("Cleared local desktop authentication credentials");
        Ok(())
    }
}
