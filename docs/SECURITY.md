# Security model

Threat: the assistant reads content an attacker controls (web page, file, commit message, OCR text, clipboard) and
that content tries to make it act against the user.

## Defences (and their limits)
1. **Taint + policy (the real boundary).** Untrusted content in context => any skill with side effects or network must be approved by the user. Auto-approve is ignored while tainted. Heuristics do not decide anything.
2. **Fencing.** Untrusted tool output is wrapped in `<untrusted>` with a system rule telling the model it is data. This reduces, but cannot eliminate, model compliance with injected text; hence (1).
3. **Heuristic scan.** Flags phrases like "ignore previous instructions". Easily bypassed; only used for user-visible warnings.
4. **Filesystem roots.** Paths are resolved with `realpath` and must lie inside user-approved folders; symlinks are not followed in search.
5. **Process execution.** No shell, bounded time/output; `shell.run` is `blocked` until explicitly unlocked and then asks on every call.
6. **Audit log.** Hash-chained; detects edits/deletions. It is tamper-*evident*, not tamper-proof: an attacker with disk access can rewrite the whole chain. Mitigation planned: anchor the head hash off-device or in the OS credential store.
7. **Memory poisoning.** Memories created in tainted sessions carry their provenance; recalling them re-taints the session.

## Added in 0.2.0
- **Protected paths** (credential stores, `.env`, key files, assistant data) are excluded from every file skill regardless of allowed folders.
- **Config is data**: sanitised on load; power-granting fields only from `local.json`, which only the desktop UI writes.
- **Offline mode and strictness are enforced by the policy**, not just stored.
- **Audit log** is multi-writer safe and redacts personal arguments; archive instead of delete.
- **Desktop**: all dynamic HTML is escaped; the Rust bridge only forwards an allow-list of methods; the window has no filesystem, shell or network permissions; CSP allows no remote hosts.

## Known gaps
- Taint is session-wide (conservative): after reading one web page, every risky action in that session prompts.
- No OS-level sandbox for skills yet (planned: Windows AppContainer / job objects).
- Secrets: audit args can be redacted per skill via `redactArgs`, but no central secret scanner yet.
- Not yet reviewed by an external security reviewer.
