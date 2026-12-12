pub mod session;
pub mod store;

pub use session::{AuthError, PublicAuthState, SessionManager, SessionMetadata};
pub use store::{InMemorySecretStore, KeyringSecretStore, SecretStore, SecretStoreError};

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use leorank_core::{UserProfile, UserRole};

    use super::*;

    fn sample_user() -> UserProfile {
        UserProfile {
            id: "user_123".to_string(),
            username: "chien2402".to_string(),
            email: "chien@leorankgg.vn".to_string(),
            role: UserRole::Customer,
            avatar_url: None,
            is_email_verified: true,
        }
    }

    #[test]
    fn saves_restores_and_wipes_session() {
        let store = Arc::new(InMemorySecretStore::default());
        let mgr = SessionManager::new(store, "0.1.0");

        let save_res = mgr.save_session("secret-jwt-token", sample_user(), 24);
        assert!(save_res.is_ok());
        assert_eq!(
            mgr.get_active_token().ok().as_deref(),
            Some("secret-jwt-token")
        );

        let state = mgr.public_state();
        assert!(state.is_ok());
        if let Ok(state) = state {
            assert!(state.authenticated);
            assert_eq!(
                state.user.as_ref().map(|u| u.username.as_str()),
                Some("chien2402")
            );
        }

        assert!(mgr.logout().is_ok());
        assert!(matches!(
            mgr.get_active_token(),
            Err(AuthError::Unauthenticated)
        ));
    }

    #[test]
    fn persists_stable_device_uuid() {
        let store = Arc::new(InMemorySecretStore::default());
        let mgr = SessionManager::new(store, "0.1.0");

        let d1 = mgr.get_or_create_device_info();
        let d2 = mgr.get_or_create_device_info();
        assert!(d1.is_ok() && d2.is_ok());
        if let (Ok(d1), Ok(d2)) = (d1, d2) {
            assert_eq!(d1.device_id, d2.device_id);
        }
    }
}
