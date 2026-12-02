use std::collections::HashSet;

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use thiserror::Error;
use tracing::info;

use crate::validation::{validate_session_id, SpectatorValidationError};

#[derive(Debug, Error, PartialEq, Eq)]
pub enum SpectatorSessionError {
    #[error(transparent)]
    Validation(#[from] SpectatorValidationError),

    #[error("Spectator session was already consumed locally (replay blocked)")]
    ReplayDetected,

    #[error("Spectator session has expired")]
    Expired,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum SpectatorLifecycleState {
    Idle,
    Validating,
    Consuming,
    Launching,
    Active,
    FallbackRequired,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpectatorStateSnapshot {
    pub state: SpectatorLifecycleState,
    pub active_session_id: Option<String>,
    pub order_id: Option<String>,
    pub detail: Option<String>,
    pub updated_at: DateTime<Utc>,
}

impl Default for SpectatorStateSnapshot {
    fn default() -> Self {
        Self {
            state: SpectatorLifecycleState::Idle,
            active_session_id: None,
            order_id: None,
            detail: None,
            updated_at: Utc::now(),
        }
    }
}

/// Client-side replay guard & lifecycle tracker (complements server-side atomic consume).
#[derive(Debug, Default)]
pub struct SpectatorCoordinator {
    consumed_sessions: HashSet<String>,
    snapshot: SpectatorStateSnapshot,
}

impl SpectatorCoordinator {
    pub fn snapshot(&self) -> SpectatorStateSnapshot {
        self.snapshot.clone()
    }

    pub fn begin_session(
        &mut self,
        raw_session_id: &str,
        expires_at: Option<DateTime<Utc>>,
    ) -> Result<String, SpectatorSessionError> {
        let session_id = validate_session_id(raw_session_id)?;

        if self.consumed_sessions.contains(&session_id) {
            self.transition(
                SpectatorLifecycleState::Failed,
                Some(session_id),
                None,
                Some("Phiên xem trận này đã được sử dụng trước đó.".to_string()),
            );
            return Err(SpectatorSessionError::ReplayDetected);
        }

        if let Some(exp) = expires_at {
            if Utc::now() >= exp {
                self.transition(
                    SpectatorLifecycleState::Failed,
                    Some(session_id),
                    None,
                    Some("Phiên xem trận đã hết hạn. Vui lòng tạo liên kết mới.".to_string()),
                );
                return Err(SpectatorSessionError::Expired);
            }
        }

        self.consumed_sessions.insert(session_id.clone());
        self.transition(
            SpectatorLifecycleState::Consuming,
            Some(session_id.clone()),
            None,
            Some("Đang xác thực phiên xem trận với máy chủ LeoRank...".to_string()),
        );
        info!(session_prefix = %&session_id[..6], "Spectator session validated locally");
        Ok(session_id)
    }

    pub fn transition(
        &mut self,
        state: SpectatorLifecycleState,
        session_id: Option<String>,
        order_id: Option<String>,
        detail: Option<String>,
    ) {
        self.snapshot = SpectatorStateSnapshot {
            state,
            active_session_id: session_id.or_else(|| self.snapshot.active_session_id.clone()),
            order_id: order_id.or_else(|| self.snapshot.order_id.clone()),
            detail,
            updated_at: Utc::now(),
        };
    }
}
