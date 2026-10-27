// Kestrel Tauri 2 backend — main.rs
//
// What this does:
//   1. Spawns `node bin/kestrel-service.js` as a child process (no Tauri sidecar
//      mechanism needed; we use tokio::process::Command directly so we can own the
//      stdin/stdout pipes in Rust).
//   2. Exposes two Tauri commands to the frontend:
//        rpc_call(method, params_json)  → JSON string result
//        approval_respond(id, approved) → ()
//   3. Reads stdout of the Node process line-by-line. Each line is one JSON-RPC
//      message. Routes responses (have "id") to pending callers via oneshot channels.
//      Routes notifications and server-initiated requests (approval.request) to the
//      frontend via tauri::Emitter::emit.
//   4. Writes to Node stdin. All access is serialised through a Mutex<ChildStdin>.
//   5. Gracefully kills the child on Tauri exit.
//
// Security:
//   - Node process is spawned directly (no shell=true), so no shell injection.
//   - No TCP port is opened.
//   - The frontend cannot bypass the permission policy: it calls rpc_call which
//     forwards to the Node service; the service enforces the policy. There is no
//     path from the JS frontend to run arbitrary Node code.
//
// Build notes (Windows):
//   - Requires Rust (https://rustup.rs)
//   - `cd desktop && npm run tauri dev` starts Vite + Rust in one command
//   - `npm run tauri build` for the NSIS installer

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::HashMap;
use std::sync::Arc;
use std::process::Stdio;

use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::process::{Child, Command};
use tokio::sync::{oneshot, Mutex};

use tauri::{AppHandle, Emitter, Manager, State};
use serde_json::{json, Value};

// ---------------------------------------------------------------------------
// State shared between Tauri commands and the stdout-reader task
// ---------------------------------------------------------------------------

type PendingMap = Arc<Mutex<HashMap<u64, oneshot::Sender<Result<Value, String>>>>>;

/// Shared mutable state injected into Tauri.
pub struct KestrelState {
    /// Next JSON-RPC request id (monotonic).
    pub next_id: Arc<Mutex<u64>>,
    /// Pending requests: id → reply channel.
    pub pending: PendingMap,
    /// Write half of the Node process stdin.
    pub stdin: Arc<Mutex<Option<tokio::process::ChildStdin>>>,
    /// Child process handle (for graceful shutdown).
    pub child: Arc<Mutex<Option<Child>>>,
}

// ---------------------------------------------------------------------------
// Tauri commands
// ---------------------------------------------------------------------------

/// Send a JSON-RPC request from the frontend to the Node core service and
/// return the result as a JSON string.  Timeout: 60 s.
#[tauri::command]
async fn rpc_call(
    method: String,
    params: String, // already a JSON string from the frontend
    state: State<'_, KestrelState>,
) -> Result<String, String> {
    let id = {
        let mut n = state.next_id.lock().await;
        *n += 1;
        *n
    };

    let params_value: Value = serde_json::from_str(&params).unwrap_or(json!({}));
    let msg = json!({
        "jsonrpc": "2.0",
        "id": id,
        "method": method,
        "params": params_value,
    });
    let mut line = serde_json::to_string(&msg).map_err(|e| e.to_string())?;
    line.push('\n');

    // Register reply channel before writing to avoid a race condition
    let (tx, rx) = oneshot::channel();
    state.pending.lock().await.insert(id, tx);

    // Write to the Node process stdin
    {
        let mut stdin_guard = state.stdin.lock().await;
        match stdin_guard.as_mut() {
            Some(stdin) => {
                stdin.write_all(line.as_bytes()).await.map_err(|e| {
                    format!("Failed to write to core service: {e}\nIs the service running?")
                })?;
            }
            None => {
                state.pending.lock().await.remove(&id);
                return Err(
                    "Core service is not running. Make sure Node.js is installed and kestrel-service.js exists.".into()
                );
            }
        }
    }

    // Wait for the response (60 s timeout for slow Ollama generations)
    match tokio::time::timeout(std::time::Duration::from_secs(60), rx).await {
        Ok(Ok(Ok(result))) => Ok(serde_json::to_string(&result).unwrap_or_default()),
        Ok(Ok(Err(err_msg))) => Err(err_msg),
        Ok(Err(_)) => Err("Core service closed the channel unexpectedly".into()),
        Err(_) => {
            state.pending.lock().await.remove(&id);
            Err(format!("Timeout waiting for {method} response (60 s)"))
        }
    }
}

/// Send an approval response back to the Node core service.
/// The Node service sent us an `approval.request` with a request id; we must
/// reply with a JSON-RPC response (not a new request) so the Node server's
/// pending map resolves.
#[tauri::command]
async fn approval_respond(
    id: u64,       // the id from the approval.request the server sent us
    approved: bool,
    state: State<'_, KestrelState>,
) -> Result<(), String> {
    // JSON-RPC response format: result field present (no "method")
    let msg = json!({
        "jsonrpc": "2.0",
        "id": id,
        "result": { "approved": approved },
    });
    let mut line = serde_json::to_string(&msg).map_err(|e| e.to_string())?;
    line.push('\n');

    let mut stdin_guard = state.stdin.lock().await;
    if let Some(stdin) = stdin_guard.as_mut() {
        stdin.write_all(line.as_bytes()).await.map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// Stdout reader — runs as a background tokio task
// ---------------------------------------------------------------------------

async fn run_stdout_reader(
    stdout: tokio::process::ChildStdout,
    pending: PendingMap,
    app: AppHandle,
) {
    let reader = BufReader::new(stdout);
    let mut lines = reader.lines();

    while let Ok(Some(line)) = lines.next_line().await {
        let line = line.trim().to_string();
        if line.is_empty() {
            continue;
        }

        let msg: Value = match serde_json::from_str(&line) {
            Ok(v) => v,
            Err(e) => {
                eprintln!("[kestrel-rust] malformed JSON from service: {e}\nLine: {line}");
                continue;
            }
        };

        // --- Is this a response to one of our requests? ---
        if let Some(id) = msg.get("id").and_then(|v| v.as_u64()) {
            let sender = pending.lock().await.remove(&id);
            if let Some(tx) = sender {
                if let Some(err) = msg.get("error") {
                    let err_msg = err
                        .get("message")
                        .and_then(|m| m.as_str())
                        .unwrap_or("unknown error")
                        .to_string();
                    let _ = tx.send(Err(err_msg));
                } else {
                    let result = msg.get("result").cloned().unwrap_or(Value::Null);
                    let _ = tx.send(Ok(result));
                }
                continue;
            }
            // If no pending sender: this is a server-initiated request (e.g. approval.request)
            // Fall through to emit it as an event.
        }

        // --- Is this a notification or a server-initiated request? ---
        // Emit to the frontend as "kestrel-event".  The frontend discriminates
        // by the "method" field and handles approval.request specially.
        let _ = app.emit("kestrel-event", &msg);
    }

    eprintln!("[kestrel-rust] Node core service stdout closed");

    // Drain and fail any remaining pending callers so they don't block on 60s timeout
    {
        let mut p = pending.lock().await;
        for (_, tx) in p.drain() {
            let _ = tx.send(Err("Core service process terminated unexpectedly".into()));
        }
    }
    let _ = app.emit("kestrel-event", json!({
        "method": "service.status",
        "params": {
            "running": false,
            "error": "Core service exited unexpectedly"
        }
    }));
}

// ---------------------------------------------------------------------------
// Spawn the Node.js core service
// ---------------------------------------------------------------------------

fn find_node() -> String {
    // Check PATH candidates first
    for candidate in &["node", "node.exe"] {
        if which_node(candidate) {
            return candidate.to_string();
        }
    }
    // Check common Windows installation locations
    let mut paths = vec![
        r"C:\Program Files\nodejs\node.exe".to_string(),
        r"C:\Program Files (x86)\nodejs\node.exe".to_string(),
    ];
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        paths.push(format!(r"{local}\Programs\nodejs\node.exe"));
    }
    if let Ok(app_data) = std::env::var("APPDATA") {
        paths.push(format!(r"{app_data}\nvm\current\node.exe"));
    }
    for p in paths {
        if std::path::Path::new(&p).exists() {
            return p;
        }
    }
    "node".to_string() // last resort; will fail with a clear error
}

fn which_node(name: &str) -> bool {
    std::process::Command::new("where")
        .arg(name)
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

fn find_service_script(app: &tauri::App) -> Option<std::path::PathBuf> {
    // 1. Try current working directory and ancestors
    if let Ok(cwd) = std::env::current_dir() {
        let mut cur = Some(cwd.as_path());
        while let Some(dir) = cur {
            let candidate = dir.join("bin").join("kestrel-service.js");
            if candidate.exists() {
                return Some(candidate);
            }
            cur = dir.parent();
        }
    }

    // 2. Try app resource dir and ancestors
    if let Ok(res) = app.path().resource_dir() {
        let mut cur = Some(res.as_path());
        while let Some(dir) = cur {
            let candidate = dir.join("bin").join("kestrel-service.js");
            if candidate.exists() {
                return Some(candidate);
            }
            cur = dir.parent();
        }
    }

    // 3. Try current executable dir and ancestors
    if let Ok(exe) = std::env::current_exe() {
        let mut cur = exe.parent();
        while let Some(dir) = cur {
            let candidate = dir.join("bin").join("kestrel-service.js");
            if candidate.exists() {
                return Some(candidate);
            }
            cur = dir.parent();
        }
    }

    None
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            let service_script = find_service_script(app)
                .unwrap_or_else(|| std::path::PathBuf::from("bin").join("kestrel-service.js"));

            let node_bin = find_node();
            eprintln!(
                "[kestrel-rust] spawning: {} {}",
                node_bin,
                service_script.display()
            );

            // Spawn Node.js service
            let child_result = Command::new(node_bin)
                .arg("--no-warnings")
                .arg(&service_script)
                .stdin(Stdio::piped())
                .stdout(Stdio::piped())
                .stderr(Stdio::inherit()) // service's stderr → Tauri's stderr (debug console)
                .kill_on_drop(true)
                .spawn();

            let pending: PendingMap = Arc::new(Mutex::new(HashMap::new()));
            let stdin_arc: Arc<Mutex<Option<tokio::process::ChildStdin>>> =
                Arc::new(Mutex::new(None));
            let child_arc: Arc<Mutex<Option<Child>>> = Arc::new(Mutex::new(None));

            match child_result {
                Ok(mut child) => {
                    let stdout = child.stdout.take().expect("stdout must be piped");
                    let stdin = child.stdin.take().expect("stdin must be piped");

                    // Store handles
                    let stdin_arc_clone = stdin_arc.clone();
                    let child_arc_clone = child_arc.clone();
                    let pending_clone = pending.clone();
                    let app_handle = app.handle().clone();

                    // Seed the stdin and child
                    tauri::async_runtime::spawn(async move {
                        *stdin_arc_clone.lock().await = Some(stdin);
                        *child_arc_clone.lock().await = Some(child);
                        // Start the stdout reader
                        run_stdout_reader(stdout, pending_clone, app_handle).await;
                    });
                }
                Err(e) => {
                    eprintln!(
                        "[kestrel-rust] WARN: could not spawn Node service: {e}\n\
                         Install Node.js (v22+) and make sure bin/kestrel-service.js exists.\n\
                         The app will start in mock mode."
                    );
                    // App still opens — mock mode kicks in on the JS side
                }
            }

            // Manage state
            let state = KestrelState {
                next_id: Arc::new(Mutex::new(0)),
                pending,
                stdin: stdin_arc,
                child: child_arc,
            };
            app.manage(state);

            Ok(())
        })
        .on_window_event(|window, event| {
            // Kill child process on window close
            if let tauri::WindowEvent::CloseRequested { .. } = event {
                if let Some(state) = window.try_state::<KestrelState>() {
                    let child_arc = state.child.clone();
                    tauri::async_runtime::block_on(async move {
                        let mut child_guard = child_arc.lock().await;
                        if let Some(child) = child_guard.as_mut() {
                            let _ = child.start_kill();
                        }
                    });
                }
            }
        })
        .invoke_handler(tauri::generate_handler![rpc_call, approval_respond])
        .run(tauri::generate_context!())
        .expect("error running Kestrel");
}
