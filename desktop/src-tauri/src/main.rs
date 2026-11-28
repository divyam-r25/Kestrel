// Tauri shell: starts the Kestrel core service (Node, JSON-RPC over stdio) and bridges it to the web UI.
//   UI --invoke("rpc_call")--> Core::call --stdin--> service
//   service --stdout notifications--> app.emit("kestrel-event") --> UI
// NOT YET COMPILED IN CI: written against the Tauri v2 API; run `cargo check` first.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    collections::HashMap,
    io::{BufRead, BufReader, Write},
    path::PathBuf,
    process::{Child, ChildStdin, Command, Stdio},
    sync::{mpsc, Arc, Mutex},
    thread,
    time::Duration,
};

use serde_json::{json, Value};
use tauri::{Emitter, Manager};

type Pending = Arc<Mutex<HashMap<u64, mpsc::Sender<Result<Value, String>>>>>;

/// Only these service methods may be called from the web view (defence in depth if the UI is ever compromised).
const ALLOWED: &[&str] = &[
    "status.get", "skills.list", "chat.send", "chat.cancel", "chat.reset", "approval.respond",
    "config.get", "config.update", "config.import", "config.setup",
    "roots.list", "roots.add", "roots.remove",
    "audit.list", "audit.verify", "audit.archive",
    "memory.list", "memory.delete", "memory.export", "memory.clear",
    "ollama.health",
];

struct Core {
    stdin: Mutex<ChildStdin>,
    child: Mutex<Child>,
    pending: Pending,
    next_id: Mutex<u64>,
}

fn locate_service(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    if let Ok(p) = std::env::var("KESTREL_SERVICE") {
        return Ok(PathBuf::from(p));
    }
    if let Ok(dir) = app.path().resource_dir() {
        let p = dir.join("engine/bin/kestrel-service.js");
        if p.exists() {
            return Ok(p);
        }
    }
    let dev = std::env::current_dir().map_err(|e| e.to_string())?.join("../../bin/kestrel-service.js");
    if dev.exists() {
        return Ok(dev);
    }
    Err("could not find kestrel-service.js (set KESTREL_SERVICE)".into())
}

/// A node.exe placed next to the app wins; otherwise KESTREL_NODE; otherwise `node` from PATH.
fn locate_node() -> String {
    if let Ok(n) = std::env::var("KESTREL_NODE") {
        return n;
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            let c = dir.join(if cfg!(windows) { "node.exe" } else { "node" });
            if c.exists() {
                return c.to_string_lossy().into_owned();
            }
        }
    }
    "node".to_string()
}

impl Core {
    fn spawn(app: tauri::AppHandle) -> Result<Core, String> {
        let script = locate_service(&app)?;
        let node = locate_node();
        let mut cmd = Command::new(&node);
        cmd.arg("--no-warnings").arg(&script).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        }
        let mut child = cmd.spawn().map_err(|e| {
            format!("could not start '{} {}': {}. Install Node.js 22.5 or newer, or set KESTREL_NODE.", node, script.display(), e)
        })?;
        let stdin = child.stdin.take().ok_or("service has no stdin")?;
        let stdout = child.stdout.take().ok_or("service has no stdout")?;
        let stderr = child.stderr.take().ok_or("service has no stderr")?;
        let pending: Pending = Arc::new(Mutex::new(HashMap::new()));

        {
            let pending = pending.clone();
            let app = app.clone();
            thread::spawn(move || {
                for line in BufReader::new(stdout).lines().map_while(Result::ok) {
                    let Ok(msg) = serde_json::from_str::<Value>(&line) else { continue };
                    // JSON-RPC response to one of our calls
                    if let Some(id) = msg.get("id").and_then(Value::as_u64) {
                        if msg.get("result").is_some() || msg.get("error").is_some() {
                            let tx = pending.lock().unwrap().remove(&id);
                            if let Some(tx) = tx {
                                let r = match msg.get("error") {
                                    Some(e) => Err(e.get("message").and_then(Value::as_str).unwrap_or("request failed").to_string()),
                                    None => Ok(msg.get("result").cloned().unwrap_or(Value::Null)),
                                };
                                let _ = tx.send(r);
                            }
                            continue;
                        }
                    }
                    // Notification: forward to the UI as { type, ...params }
                    if let Some(method) = msg.get("method").and_then(Value::as_str) {
                        let mut payload = msg.get("params").cloned().unwrap_or_else(|| json!({}));
                        if let Some(obj) = payload.as_object_mut() {
                            obj.insert("type".into(), json!(method.strip_prefix("chat.").unwrap_or(method)));
                        }
                        let _ = app.emit("kestrel-event", payload);
                    }
                }
                // The service ended: fail every waiting call and tell the UI.
                let mut p = pending.lock().unwrap();
                for (_, tx) in p.drain() {
                    let _ = tx.send(Err("the core service stopped".into()));
                }
                let _ = app.emit("kestrel-event", json!({ "type": "core.exited" }));
            });
        }
        thread::spawn(move || {
            for line in BufReader::new(stderr).lines().map_while(Result::ok) {
                eprintln!("{line}");
            }
        });

        Ok(Core { stdin: Mutex::new(stdin), child: Mutex::new(child), pending, next_id: Mutex::new(1) })
    }

    fn call(&self, method: &str, params: Value) -> Result<String, String> {
        if !ALLOWED.contains(&method) {
            return Err(format!("method not allowed: {method}"));
        }
        let id = {
            let mut n = self.next_id.lock().unwrap();
            let v = *n;
            *n += 1;
            v
        };
        let (tx, rx) = mpsc::channel();
        self.pending.lock().unwrap().insert(id, tx);
        let line = json!({ "jsonrpc": "2.0", "id": id, "method": method, "params": params }).to_string();
        {
            let mut w = self.stdin.lock().unwrap();
            if writeln!(w, "{line}").and_then(|_| w.flush()).is_err() {
                self.pending.lock().unwrap().remove(&id);
                return Err("the core service is not running".into());
            }
        }
        let timeout = if method == "chat.send" { Duration::from_secs(900) } else { Duration::from_secs(30) };
        match rx.recv_timeout(timeout) {
            Ok(Ok(v)) => Ok(v.to_string()),
            Ok(Err(e)) => Err(e),
            Err(_) => {
                self.pending.lock().unwrap().remove(&id);
                Err(format!("timed out waiting for {method}"))
            }
        }
    }

    fn kill(&self) {
        if let Ok(mut c) = self.child.lock() {
            let _ = c.kill();
        }
    }
}

#[tauri::command]
async fn rpc_call(method: String, params: String, state: tauri::State<'_, Arc<Core>>) -> Result<String, String> {
    let core = state.inner().clone();
    let params: Value = serde_json::from_str(&params).map_err(|e| format!("bad params: {e}"))?;
    // chat.send can run for minutes: never block the UI thread.
    tauri::async_runtime::spawn_blocking(move || core.call(&method, params))
        .await
        .map_err(|e| e.to_string())?
}

fn main() {
    let app = tauri::Builder::default()
        .setup(|app| {
            let core = Core::spawn(app.handle().clone()).map_err(|e| -> Box<dyn std::error::Error> { e.into() })?;
            app.manage(Arc::new(core));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![rpc_call])
        .build(tauri::generate_context!())
        .expect("error while building Kestrel");

    app.run(|handle, event| {
        if let tauri::RunEvent::Exit = event {
            if let Some(core) = handle.try_state::<Arc<Core>>() {
                core.kill();
            }
        }
    });
}
