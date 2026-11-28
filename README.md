# Kestrel (working name)

A **local-first, privacy-first personal AI assistant for Windows**: a desktop app plus a core engine that runs on your machine, remembers things in a local database, and acts through permission-tiered skills. Every action is written to a tamper-evident audit log.

> Working name only. Pick an original name before publishing ("JARVIS" is a Marvel trademark).

Version 0.2.0. **Pre-release: there is no installer yet.** See "Status" for exactly what works.

## Status (honest)

| Area | State |
|---|---|
| Engine: skills, permission policy, taint tracking, audit log, memory, config | Built and tested (94 automated tests, Linux) |
| Core service (JSON-RPC over stdio): chat with history, streaming, cancel, approvals, settings | Built and tested against a fake Ollama server and a real process |
| Ollama provider | Tested against a fake HTTP server; **not yet against a real model** |
| Windows-specific code (volume/brightness, app launch, netstat parsing) | Logic unit-tested with fakes; **never run on real Windows** |
| Desktop UI (Vite) | Escaping, event handling and contracts tested; **never launched in a real window** |
| Tauri shell (`desktop/src-tauri`) | Written as a real bridge; **never compiled** (CI job `desktop-check` is the first real check) |
| Website | Config API wired to the engine module and tested at module level; **never built with Next.js here** |
| Voice, installer, auto-update, encryption at rest, vector search | **Not built** |

## Quick start

```bash
npm test                                   # 94 tests, no dependencies needed (Node >= 22.5)
node bin/kestrel.js skills                 # 18 skills with tiers
node bin/kestrel.js config answers.json    # personalised config from questionnaire answers
node bin/kestrel.js run files.search '{"query":"notes"}'
node bin/kestrel.js audit verify

# core service (what the desktop app launches):
node bin/kestrel-service.js                # JSON-RPC 2.0 over stdin/stdout, see header of the file

# website / desktop (need npm install; not built in the authoring environment)
cd website && npm install && npm run dev
cd desktop && npm install && npm run tauri dev     # needs Rust and Node 22.5+ on PATH
```

You also need [Ollama](https://ollama.com) running with a tool-capable model (default `llama3.1:8b`, or `llama3.2:3b` on 8 GB machines). Override with `KESTREL_MODEL`.

`npm run sync:website` copies the engine's config module into `website/lib` (a test fails if it is stale).

## What makes it different

| Problem with typical agents | What Kestrel does |
|---|---|
| A web page or file hijacks the agent (prompt injection) | Each chat tracks **taint**; after untrusted content is read, any skill with side effects or network access must be approved by you. Untrusted text is fenced as data. |
| "Trust me, I did it" | Skills return `{result, evidence, limits}`; volume/brightness are read back and reported as failures if unverified. |
| No record of what the assistant did | Hash-chained **audit log**, safe for several writers; `kestrel audit verify` detects edits and deletions. Archiving never deletes evidence. |
| Credentials reachable through "allowed" folders | Skills can never read `.ssh`, `.aws`, browser profiles, `.env`, key files or the assistant's own data. |
| A downloaded config grants power | `config.json` is sanitised on load; `autoApprove` / `unlockedBlocked` can only come from local settings. |
| Privacy settings that do nothing | `offline` really blocks network skills; `strictness` really changes when you are asked. |

Design patterns (MCP-style tools, evidence and limits, CLI parity, compact schemas) are borrowed from the open-source [REA](https://github.com/morluto/rea) project.

## Layout

```
src/core/      envelope, schema, skill, registry, permissions, taint, audit, sandbox, memory, config, config-store, hardware, exec
src/skills/    core, dev, student, web, apps, system (18 skills)
src/agent/     tool-calling loop (history, cancel, streaming) and providers (Ollama, scripted)
src/ipc/       JSON-RPC server
bin/           kestrel (CLI), kestrel-service (desktop backend)
desktop/       Vite UI + Tauri shell
website/       Next.js site (config API uses website/lib/engine, a synced copy of the engine modules)
scripts/       sync-website, make-release
test/          94 tests incl. review.test.js (proofs of every defect found in the review) and hardening.test.js
docs/          ARCHITECTURE, SECURITY, ROADMAP, CHANGELOG
```

## Known limits

- Taint is per chat (conservative): after reading one web page, risky actions in that chat prompt until you start a new chat.
- No OS-level sandbox for skills yet; `shell.run` is blocked by default and asks on every call when unlocked.
- Windows apps beyond the built-in list need the user to add them locally (`local.json`); a registry-based app lookup is not built.
- `web.search` uses DuckDuckGo's instant-answer API, which returns little for most queries; a real search provider is needed.
- The core still needs Node.js on the machine; bundling a Node runtime next to the app is not done.
