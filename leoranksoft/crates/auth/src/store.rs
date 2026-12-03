use std::collections::HashMap;
use std::sync::Mutex;

use thiserror::Error;

const SERVICE_NAME: &str = "site.leorank.desktop";

#[derive(Debug, Error)]
pub enum SecretStoreError {
    #[error("OS secure storage error: {0}")]
    Backend(String),
}

pub trait SecretStore: Send + Sync {
    fn set(&self, key: &str, value: &str) -> Result<(), SecretStoreError>;
    fn get(&self, key: &str) -> Result<Option<String>, SecretStoreError>;
    fn delete(&self, key: &str) -> Result<(), SecretStoreError>;
}

/// Uses macOS Keychain / Windows Credential Manager via the `keyring` crate.
#[derive(Debug, Default)]
pub struct KeyringSecretStore;

impl KeyringSecretStore {
    fn entry(&self, key: &str) -> Result<keyring::Entry, SecretStoreError> {
        keyring::Entry::new(SERVICE_NAME, key).map_err(|e| SecretStoreError::Backend(e.to_string()))
    }
}

impl SecretStore for KeyringSecretStore {
    fn set(&self, key: &str, value: &str) -> Result<(), SecretStoreError> {
        let entry = self.entry(key)?;
        match entry.set_password(value) {
            Ok(()) => Ok(()),
            Err(_) => {
                // On macOS, replacing an item created by an older ad-hoc signed binary
                // may fail in-place; delete first then write cleanly.
                let _ = entry.delete_credential();
                entry
                    .set_password(value)
                    .map_err(|e| SecretStoreError::Backend(e.to_string()))
            }
        }
    }

    fn get(&self, key: &str) -> Result<Option<String>, SecretStoreError> {
        match self.entry(key)?.get_password() {
            Ok(val) => Ok(Some(val)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(err) => Err(SecretStoreError::Backend(err.to_string())),
        }
    }

    fn delete(&self, key: &str) -> Result<(), SecretStoreError> {
        match self.entry(key)?.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(err) => Err(SecretStoreError::Backend(err.to_string())),
        }
    }
}

/// Deterministic in-memory store strictly for automated unit and integration tests.
#[derive(Debug, Default)]
pub struct InMemorySecretStore {
    values: Mutex<HashMap<String, String>>,
}

impl SecretStore for InMemorySecretStore {
    fn set(&self, key: &str, value: &str) -> Result<(), SecretStoreError> {
        let mut map = self
            .values
            .lock()
            .map_err(|_| SecretStoreError::Backend("lock poisoned".to_string()))?;
        map.insert(key.to_string(), value.to_string());
        Ok(())
    }

    fn get(&self, key: &str) -> Result<Option<String>, SecretStoreError> {
        let map = self
            .values
            .lock()
            .map_err(|_| SecretStoreError::Backend("lock poisoned".to_string()))?;
        Ok(map.get(key).cloned())
    }

    fn delete(&self, key: &str) -> Result<(), SecretStoreError> {
        let mut map = self
            .values
            .lock()
            .map_err(|_| SecretStoreError::Backend("lock poisoned".to_string()))?;
        map.remove(key);
        Ok(())
    }
}
