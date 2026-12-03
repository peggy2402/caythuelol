use serde::{Deserialize, Serialize};

pub const EVENT_DEEP_LINK_SPECTATE: &str = "leorank://deep-link-spectate";
pub const EVENT_DEEP_LINK_AUTH_CALLBACK: &str = "leorank://deep-link-auth-callback";
pub const EVENT_AUTH_STATE_CHANGED: &str = "leorank://auth-state-changed";
pub const EVENT_SPECTATOR_STATE_CHANGED: &str = "leorank://spectator-state-changed";
pub const EVENT_UPDATE_PROGRESS: &str = "leorank://update-progress";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeepLinkSpectatePayload {
    pub session_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeepLinkAuthCallbackPayload {
    pub code: String,
    pub state: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProgressPayload {
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
    pub percent: u8,
}
