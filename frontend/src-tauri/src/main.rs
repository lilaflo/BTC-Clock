// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::HashMap;
use std::sync::Mutex;
use std::time::Duration;
use tauri::Manager;
use tokio::time::sleep;

struct TimerState {
    timers: Mutex<HashMap<u32, tokio::task::JoinHandle<()>>>,
    next_id: Mutex<u32>,
}

#[tauri::command]
async fn schedule_timer(
    window: tauri::Window,
    state: tauri::State<'_, TimerState>,
    delay: u64,
    callback: String,
) -> Result<u32, String> {
    let id = {
        let mut next_id = state.next_id.lock().unwrap();
        let id = *next_id;
        *next_id += 1;
        id
    };

    let window_clone = window.clone();
    let handle = tokio::spawn(async move {
        sleep(Duration::from_millis(delay)).await;
        let _ = window_clone.eval(&callback);
    });

    state.timers.lock().unwrap().insert(id, handle);
    Ok(id)
}

#[tauri::command]
async fn cancel_timer(state: tauri::State<'_, TimerState>, id: u32) -> Result<(), String> {
    if let Some(handle) = state.timers.lock().unwrap().remove(&id) {
        handle.abort();
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .manage(TimerState {
            timers: Mutex::new(HashMap::new()),
            next_id: Mutex::new(0),
        })
        .invoke_handler(tauri::generate_handler![schedule_timer, cancel_timer,])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
