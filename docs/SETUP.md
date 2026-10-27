# Kestrel — Windows Setup Guide

## Requirements

| Requirement | Version | Check |
|-------------|---------|-------|
| Windows | 10 22H2+ or 11 | `winver` |
| Node.js | 22.5 or later | `node --version` |
| npm | 10+ | `npm --version` |
| Ollama | Latest | [ollama.ai](https://ollama.ai) |
| Rust (for desktop build only) | stable | `cargo --version` |

---

## Step 1 — Install Node.js

Download the LTS installer from https://nodejs.org — choose the **22.x LTS** release.

Verify:
```powershell
node --version   # must print v22.x.x
npm --version
```

---

## Step 2 — Install Ollama

Download the Windows installer from https://ollama.ai/download/windows.

After installing, pull a model:
```powershell
# For 8 GB RAM or less:
ollama pull llama3.2:1b

# For 16 GB RAM:
ollama pull llama3.1:8b

# Verify:
ollama list
```

Start the Ollama server (it usually starts automatically, but you can force it):
```powershell
ollama serve
```

Check from Kestrel:
```powershell
cd C:\Users\divya\Desktop\kestrel
node bin/kestrel.js ollama health
```

You should see `{ "ok": true }`. If you see `ok: false`, check that `ollama serve` is running.

---

## Step 3 — Configure Kestrel

Run the hardware profiler:
```powershell
node bin/kestrel.js doctor
```

Generate a config (or write `~/.kestrel/config.json` manually):
```powershell
# Create a minimal config
$cfg = @{
  assistant = @{ name = "Nova"; tone = "concise" }
  privacy   = @{ mode = "offline"; cloudModelAllowed = $false }
  skills    = @{ enabled = $null; autoApprove = @(); unlockedBlocked = @() }
}
New-Item -ItemType Directory -Force "$env:USERPROFILE\.kestrel" | Out-Null
$cfg | ConvertTo-Json -Depth 5 | Set-Content "$env:USERPROFILE\.kestrel\config.json"
```

Or use the website questionnaire at http://localhost:3001/setup (if the website is running).

---

## Step 4 — Use the CLI

```powershell
cd C:\Users\divya\Desktop\kestrel

# List all skills and their tiers
node bin/kestrel.js skills

# Run a safe skill directly
node bin/kestrel.js run system.info '{}'

# Ask the AI a question (requires Ollama)
node bin/kestrel.js chat "What time is sunrise in Delhi tomorrow?"

# Ask with a skill that needs approval
node bin/kestrel.js chat "Open Notepad" --yes   # auto-approves for CLI

# Check the audit log
node bin/kestrel.js audit show
node bin/kestrel.js audit verify
```

---

## Step 5 — Run the test suite

```powershell
cd C:\Users\divya\Desktop\kestrel
npm test
```

Expected output: **72 pass, 0 fail** (unit + integration + RPC client + approval correlation).

Run the service integration test directly:
```powershell
node --no-warnings --test test/service-client.test.js
```

Expected: all 14 RPC service tests pass.

---

## Step 6 — Test the JSON-RPC service manually

```powershell
# Start the service (it speaks JSON-RPC on stdin/stdout)
node --no-warnings bin/kestrel-service.js

# In another terminal, send a request:
# (or paste into the service stdin)
{"jsonrpc":"2.0","id":1,"method":"skills.list","params":{}}
{"jsonrpc":"2.0","id":2,"method":"ollama.health","params":{}}
{"jsonrpc":"2.0","id":3,"method":"chat.send","params":{"message":"say hello"}}
```

---

## Step 7 — Run the desktop app (requires Rust)

Install Rust:
```powershell
# Download and run the Rust installer from https://rustup.rs
# Then restart your terminal and verify:
cargo --version
rustup --version
```

Install required Windows build tools (if not already installed):
```powershell
# Visual Studio Build Tools with MSVC are required
# Download from: https://visualstudio.microsoft.com/visual-cpp-build-tools/
# Select: C++ build tools, Windows SDK
```

Build and run the desktop app:
```powershell
cd C:\Users\divya\Desktop\kestrel\desktop
npm install
npm run tauri dev    # starts Vite + Rust in watch mode
```

Build a distributable installer:
```powershell
npm run tauri build  # produces NSIS installer in src-tauri/target/release/bundle/
```

---

## Troubleshooting

### `ollama.health` says "Cannot reach Ollama"
- Run `ollama serve` in a separate terminal
- Firewall may block 127.0.0.1:11434 — add an exception if needed

### `npm test` fails with "Cannot find module"
- Run `npm install` from the **project root** (not the website or desktop folder)
- Check Node version: `node --version` must be 22+

### `chat.send` times out
- Ollama model may be slow to load on first use. Wait 30 s and retry.
- Try a smaller model: `ollama pull llama3.2:1b` and set `KESTREL_OLLAMA_MODEL=llama3.2:1b`

### Desktop app won't build
- Check: `cargo --version`. If missing, install Rust from https://rustup.rs
- Check: Visual Studio Build Tools are installed (C++ workload)
- Run `cargo check` inside `desktop/src-tauri/` for detailed error messages

### Audit log is corrupt
- This means an entry was edited or deleted.
- To reset: `Remove-Item "$env:USERPROFILE\.kestrel\audit.jsonl"`
- The next run will start a fresh chain.

---

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `KESTREL_HOME` | `~/.kestrel` | Data directory for config, memory DB, audit log |
| `KESTREL_OLLAMA_HOST` | `http://127.0.0.1:11434` | Ollama base URL |
| `KESTREL_OLLAMA_MODEL` | `llama3.1:8b` | Model to use |
| `DEBUG` | _(unset)_ | Set to `1` to print stack traces on CLI errors |

---

## File layout

```
~/.kestrel/
  config.json      ← personalized config (generated by questionnaire)
  memory.db        ← SQLite FTS5 memory store (all your saved facts/notes)
  audit.jsonl      ← hash-chained audit log (every skill call logged here)

C:\Users\divya\Desktop\kestrel\
  bin/
    kestrel.js          ← CLI: skills, run, chat, audit, doctor
    kestrel-service.js  ← JSON-RPC service (started by Tauri or tests)
  src/
    agent/
      loop.js       ← agent loop (prompt → tools → answer)
      providers.js  ← OllamaProvider + ScriptedProvider
    core/
      audit.js      ← hash-chained tamper-evident log
      memory.js     ← SQLite FTS5 memory store
      permissions.js ← fail-closed permission policy
      registry.js   ← skill registry + invocation
      taint.js      ← prompt injection containment
    skills/         ← all skill implementations
    ipc/
      server.js     ← JSON-RPC 2.0 server (stdio)
  test/
    *.test.js       ← 31 unit + integration tests (run with npm test)
    service-client.test.js ← live service test
    live-ollama.test.js    ← opt-in live Ollama smoke test
  desktop/
    src/main.js          ← web UI (vanilla JS)
    src/style.css        ← styles
    src-tauri/
      src/main.rs        ← Rust backend (spawns Node, routes RPC)
      tauri.conf.json    ← Tauri 2 configuration
      Cargo.toml         ← Rust dependencies
```
