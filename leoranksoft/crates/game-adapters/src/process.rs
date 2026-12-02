use sysinfo::{ProcessesToUpdate, System};

/// Inspects currently running OS process names matching any needle (case-insensitive).
/// Never exposes raw OS process handles to the frontend.
pub fn find_running_processes(matchers: &[&str]) -> Vec<String> {
    let mut sys = System::new();
    sys.refresh_processes(ProcessesToUpdate::All, true);

    let mut found = Vec::new();
    for proc_info in sys.processes().values() {
        let name = proc_info.name().to_string_lossy();
        let lower = name.to_ascii_lowercase();
        if matchers
            .iter()
            .any(|needle| lower.contains(&needle.to_ascii_lowercase()))
        {
            let name_owned = name.into_owned();
            if !found.contains(&name_owned) {
                found.push(name_owned);
            }
        }
    }
    found.sort();
    found
}
