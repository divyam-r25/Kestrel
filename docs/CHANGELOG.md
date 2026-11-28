# Changelog

## 0.2.0: review and hardening
Security
- Audit log no longer forks when the service and CLI write at once (lock + tail re-sync); `audit.archive` replaces the "delete log" button.
- Personal text (memories, notes, reminders, error text) is no longer copied into the audit log.
- Protected paths: credentials and assistant data are unreadable even inside an allowed folder; default allowed folders are now Documents, Downloads, Desktop (not the whole home folder).
- `apps.launch` is a real allow-list (it previously ran any executable); `files.open_move` refuses overwrite, symlink write-through, escapes and self-containment.
- `privacy.mode=offline` now blocks network skills; `strictness` now changes policy.
- Downloaded config can no longer grant power; persona is rebuilt locally; corrupt config no longer crashes the service.
- UI output escaped everywhere (approval dialog, chat, memory, audit); no silent fake backend; no Google Fonts request; stricter CSP; Rust allow-list of RPC methods.
- Child processes no longer inherit secret-looking environment variables.
- `fence()` can no longer be closed with a differently-cased tag.
Correctness
- Approval protocol works (`approval.respond`), expires after 120 s, is denied on cancel.
- `chat.cancel` really cancels (model request and pending tools); one run at a time per chat.
- Conversation history, streaming tokens, per-chat taint, `chat.reset` on New chat.
- Memory list/export return everything; secure delete + WAL checkpoint.
- `files.open_move` can create destination folders; `volume_brightness` verifies by read-back.
- Ollama provider: timeout, cancel, num_ctx from hardware plan, actionable errors, model check.
Website
- Config generation single-sourced from the engine; fabricated release data and false feature claims removed.
Infra
- Real Tauri bridge, build.rs, capabilities, icons; CI workflow; 63 new tests.
