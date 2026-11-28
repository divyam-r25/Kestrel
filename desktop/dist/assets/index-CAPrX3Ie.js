const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/event-D6xIiUZv.js","assets/core-BUhCcD2K.js"])))=>i.map(i=>d[i]);
(function(){const i=document.createElement("link").relList;if(i&&i.supports&&i.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))n(a);new MutationObserver(a=>{for(const l of a)if(l.type==="childList")for(const r of l.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&n(r)}).observe(document,{childList:!0,subtree:!0});function s(a){const l={};return a.integrity&&(l.integrity=a.integrity),a.referrerPolicy&&(l.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?l.credentials="include":a.crossOrigin==="anonymous"?l.credentials="omit":l.credentials="same-origin",l}function n(a){if(a.ep)return;a.ep=!0;const l=s(a);fetch(a.href,l)}})();const W="modulepreload",J=function(e){return"/"+e},D={},j=function(i,s,n){let a=Promise.resolve();if(s&&s.length>0){let r=function(u){return Promise.all(u.map(b=>Promise.resolve(b).then(m=>({status:"fulfilled",value:m}),m=>({status:"rejected",reason:m}))))};document.getElementsByTagName("link");const d=document.querySelector("meta[property=csp-nonce]"),f=(d==null?void 0:d.nonce)||(d==null?void 0:d.getAttribute("nonce"));a=r(s.map(u=>{if(u=J(u),u in D)return;D[u]=!0;const b=u.endsWith(".css"),m=b?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${u}"]${m}`))return;const p=document.createElement("link");if(p.rel=b?"stylesheet":W,b||(p.as="script"),p.crossOrigin="",p.href=u,f&&p.setAttribute("nonce",f),document.head.appendChild(p),b)return new Promise((k,w)=>{p.addEventListener("load",k),p.addEventListener("error",()=>w(new Error(`Unable to preload CSS for ${u}`)))})}))}function l(r){const d=new Event("vite:preloadError",{cancelable:!0});if(d.payload=r,window.dispatchEvent(d),!d.defaultPrevented)throw r}return a.then(r=>{for(const d of r||[])d.status==="rejected"&&l(d.reason);return i().catch(l)})},G={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;","`":"&#96;"},o=e=>String(e??"").replace(/[&<>"'`]/g,i=>G[i]),R=e=>o(e).replace(/\r?\n/g,"<br>"),v={kestrel:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 2L4 7v5c0 5 4 9 8 10 4-1 8-5 8-10V7L12 2z"/>
    <path d="M9 12l2 2 4-4" stroke-width="2.5"/>
  </svg>`,chat:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>`,audit:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
  </svg>`,memory:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
  </svg>`,skills:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
  </svg>`,settings:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>`,mic:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"/>
  </svg>`,send:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>`,stop:`<svg viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="6" width="12" height="12" rx="2"/>
  </svg>`,plus:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>`,trash:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>`,verify:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>`,refresh:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
  </svg>`,export:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>`,search:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>`,lock:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>`,warning:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>`,chevronRight:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>`};function Y(e,i=""){return`<span class="nav-icon${i?" "+i:""}">${v[e]??""}</span>`}let y;const V=new Set,Q=e=>{for(const i of V)i(e)};async function X(){if(typeof window<"u"&&window.__TAURI_INTERNALS__)try{const{invoke:e}=await j(async()=>{const{invoke:s}=await import("./core-BUhCcD2K.js");return{invoke:s}},[]),{listen:i}=await j(async()=>{const{listen:s}=await import("./event-D6xIiUZv.js");return{listen:s}},__vite__mapDeps([0,1]));y=async(s,n)=>{try{return JSON.parse(await e("rpc_call",{method:s,params:JSON.stringify(n??{})}))}catch(a){throw new Error(typeof a=="string"?a:(a==null?void 0:a.message)??"request failed")}},await i("kestrel-event",s=>Q(s.payload));return}catch(e){t.fatal=`Could not start the Tauri bridge: ${(e==null?void 0:e.message)??e}`;return}t.fatal="Kestrel could not connect to its core service. Reinstall the app or check the logs."}const t={view:"chat",messages:[],isThinking:!1,auditEntries:[],auditValid:null,memories:[],skills:[],config:{},status:null,pendingApproval:null,fatal:null,demo:!1,stream:null,sessionTainted:!1,onboardingStep:0,onboardingData:{name:"",tone:"concise",privacy:"offline",roots:[]},_approvalTimer:null,_approvalStart:null},L=12e4;function $(e,i="ok",s=2500){document.querySelectorAll(".toast").forEach(a=>a.remove());const n=document.createElement("div");n.className=`toast ${i}`,n.textContent=e,document.body.appendChild(n),setTimeout(()=>n.remove(),s)}function N(e){t.view=e,e==="audit"&&z(),e==="memory"&&I(),e==="skills"&&K(),e==="settings"&&x(),g()}function g(){const e=document.getElementById("app");if(e){if(t.fatal){e.innerHTML=`<div class="fatal-view"><h2>Kestrel cannot start</h2><p>${o(t.fatal)}</p></div>`;return}if(t.view==="onboarding"){e.innerHTML=ce(),ve();return}e.innerHTML=Z(),pe()}}function Z(){var r,d,f,u,b,m,p,k,w,E;const e=(d=(r=t.status)==null?void 0:r.ollama)==null?void 0:d.running,i=((u=(f=t.status)==null?void 0:f.ollama)==null?void 0:u.modelInstalled)!==!1,s=((m=(b=t.status)==null?void 0:b.ollama)==null?void 0:m.model)??((k=(p=t.config)==null?void 0:p.assistant)==null?void 0:k.name)??"Kestrel",n=((E=(w=t.config)==null?void 0:w.privacy)==null?void 0:E.mode)??"offline";let a="ok",l=`${o(s)} · ${o(n)}`;return t.status&&!e?(a="err",l="Ollama not running"):t.status&&!i&&(a="warn",l="Model not installed"),`
    ${de()}
    <div class="titlebar">
      <div class="titlebar-logo">
        <div class="titlebar-logo-mark">${v.kestrel}</div>
        <span>Kestrel</span>
      </div>
      <div class="titlebar-status">
        <div class="status-pill ${a}">
          <span class="status-dot"></span>
          ${o(l)}
        </div>
      </div>
      <div class="titlebar-actions">
        <button class="icon-btn" id="btn-new-chat" title="New conversation (Ctrl+N)">
          ${v.plus}
        </button>
      </div>
    </div>
    <div class="shell">
      ${ee()}
      <div class="content">
        ${te()}
      </div>
    </div>`}function ee(){var a,l,r,d,f,u;const e=(l=(a=t.status)==null?void 0:a.ollama)==null?void 0:l.running,i=((d=(r=t.status)==null?void 0:r.ollama)==null?void 0:d.modelInstalled)!==!1,s=((u=(f=t.status)==null?void 0:f.ollama)==null?void 0:u.model)??"No model",n=(b,m,p)=>`
    <button class="nav-item${t.view===b?" active":""}" data-view="${b}">
      ${Y(m)}
      <span>${p}</span>
    </button>`;return`
    <div class="sidebar">
      <nav class="sidebar-nav">
        <div class="nav-section">
          <div class="nav-section-label">Assistant</div>
          ${n("chat","chat","Chat")}
        </div>
        <div class="nav-section">
          <div class="nav-section-label">Evidence</div>
          ${n("audit","audit","Audit Log")}
          ${n("memory","memory","Memory")}
        </div>
        <div class="nav-section">
          <div class="nav-section-label">Configure</div>
          ${n("skills","skills","Skills")}
          ${n("settings","settings","Settings")}
        </div>
      </nav>
      <div class="sidebar-footer">
        <div class="sidebar-model-info" title="${e?o(s):"Ollama is not running"}">
          <span class="dot ${e&&i?"ok":"fail"}"></span>
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
            ${e&&i?o(s):e?"Model missing":"Ollama offline"}
          </span>
        </div>
        <button class="voice-btn" disabled title="Voice input is on the roadmap">
          ${v.mic}
          <span>Voice input</span>
        </button>
      </div>
    </div>`}function te(){switch(t.view){case"chat":return _();case"audit":return ae();case"memory":return oe();case"skills":return le();case"settings":return re();default:return _()}}function _(){var d,f,u,b;const e=o(((f=(d=t.config)==null?void 0:d.assistant)==null?void 0:f.name)??"Kestrel"),i=((b=(u=t.config)==null?void 0:u.privacy)==null?void 0:b.mode)??"offline",s=t.sessionTainted?`<div class="taint-session-banner">${v.warning} Untrusted content was read in this session — risky actions will request approval</div>`:"",n=t.messages.length===0?se(e):ie(),a=t.isThinking?`
    <div class="message animate-in">
      <div class="message-avatar">${v.kestrel}</div>
      <div class="message-body">
        <div class="thinking">
          <div class="thinking-dots">
            <div class="thinking-dot"></div>
            <div class="thinking-dot"></div>
            <div class="thinking-dot"></div>
          </div>
          <span>thinking…</span>
        </div>
      </div>
    </div>`:"",l=t.isThinking?"disabled":"",r=t.isThinking?`<button class="send-btn stop" id="btn-cancel" title="Stop">${v.stop}</button>`:`<button class="send-btn" id="btn-send" ${l}>${v.send}</button>`;return`
    <div class="chat-view">
      ${s}
      <div class="messages" id="messages-list">
        ${n}
        ${a}
      </div>
      <div class="composer">
        <div class="composer-row">
          <div class="composer-wrap">
            <textarea class="chat-input" id="chat-input" rows="1"
              placeholder="Message ${e}… (Shift+Enter for new line)"
              ${l}></textarea>
          </div>
          ${r}
        </div>
        <div class="composer-footer">
          <div class="composer-hint">
            <span class="privacy-indicator">
              ${v.lock}
              ${i==="offline"?"Local model · nothing sent to cloud":"Hybrid mode · web skills may contact external servers"}
            </span>
            · <a href="#" id="link-audit" style="color:var(--color-accent)">view audit log</a>
          </div>
          ${t.messages.length>0?'<button class="icon-btn" id="btn-clear-chat" title="Clear conversation">Clear</button>':""}
        </div>
      </div>
    </div>`}function se(e){const i=["Find my DBMS notes","What's on port 3000?","Remind me to submit lab at 5 PM","Summarize recent git commits","Search my project for TODO comments","What processes are using the most CPU?"];return`
    <div class="chat-empty animate-in">
      <div class="chat-empty-logo">${v.kestrel}</div>
      <div class="chat-empty-title">Ask ${e} anything</div>
      <div class="chat-empty-sub">Search files, check reminders, explain errors, recall notes — all on your device.</div>
      <div class="suggestions">
        ${i.map(s=>`<button class="suggest-btn" data-text="${o(s)}">${o(s)}</button>`).join("")}
      </div>
    </div>`}function ie(){return t.messages.map(ne).join("")}function ne(e){var r,d,f;const i=e.role==="user",s=new Date(e.ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),n=e.tainted?' · <span style="color:var(--color-warning)">⚠ tainted session</span>':"";if(e.type==="tool"){const u=e.ok?"ok":"fail",b=e.ok?"✔":"✖";let m=`
      <div class="tool-activity animate-in">
        <div class="tool-pill ${u}">
          <span class="tool-pill-icon">${b}</span>
          ${o(e.name)}
        </div>
        ${e.error?`<div class="tool-error">${o(e.error)}</div>`:""}
        ${(r=e.evidence)!=null&&r.length?`<div class="evidence-chips">${e.evidence.map(p=>`<span class="evidence-chip">📎 ${o(String(p.ref??p.type).split(/[/\\]/).at(-1))}</span>`).join("")}</div>`:""}
        ${(d=e.limits)!=null&&d.length?`<div class="limits-line">⚠ ${o(e.limits.join(" · "))}</div>`:""}
      </div>`;return`
      <div class="message assistant animate-in">
        <div class="message-avatar">${v.kestrel}</div>
        <div class="message-body">${m}<div class="message-meta">${o(s)}${n}</div></div>
      </div>`}const a=R(e.text??""),l=(f=e.evidence)!=null&&f.length?`<div class="evidence-chips">${e.evidence.map(u=>`<span class="evidence-chip">📎 ${o(String(u.ref??u.type).split(/[/\\]/).at(-1))}</span>`).join("")}</div>`:"";return`
    <div class="message ${i?"user":"assistant"} animate-in">
      <div class="message-avatar">${i?"👤":v.kestrel}</div>
      <div class="message-body">
        <div class="message-bubble">${a}</div>
        ${l}
        <div class="message-meta">${o(s)}${n}</div>
      </div>
    </div>`}function ae(){const e=t.auditValid===null?"":`<div class="verify-banner ${t.auditValid?"verify-ok":"verify-fail"}">
      ${t.auditValid?`${v.verify} Chain intact — audit log has not been tampered with`:`${v.warning} TAMPERED — the audit chain is broken!`}
    </div>`,i=t.auditEntries.map(s=>{var u,b,m;const n=new Date(s.ts).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}),a=(u=s.decision)==null?void 0:u.allow,l=(b=s.decision)==null?void 0:b.prompted,r=a?l?"ask":"safe":"blocked",d=a?l?"approved":"auto":"denied",f=JSON.stringify({seq:s.seq,skill:s.skill,args:s.args,decision:s.decision,outcome:s.outcome,tainted:s.tainted,durationMs:s.durationMs},null,2);return`
      <div class="audit-entry expandable" data-seq="${o(String(s.seq))}">
        <div class="audit-seq">#${o(String(s.seq))}</div>
        <div>
          <div class="audit-skill">${o(s.skill??s.attempted??s.type??"—")}</div>
          <div class="audit-meta">${o(n)}${(m=s.decision)!=null&&m.reason?` · ${o(s.decision.reason)}`:""}</div>
        </div>
        <div class="audit-outcome">
          <span class="badge badge-${r}">${o(d)}</span>
          <div style="font-size:var(--text-xs);color:var(--color-text-disabled);margin-top:3px">${o(String(s.durationMs??0))}ms</div>
        </div>
      </div>
      <div class="audit-entry-expanded"><pre>${o(f)}</pre></div>`}).join("");return`
    <div class="audit-view">
      <div class="view-header">
        <div class="view-title">
          <span class="view-title-icon">${v.audit}</span>
          Audit Log
          <span class="view-title-count">${o(String(t.auditEntries.length))}</span>
        </div>
        <div class="view-actions">
          <button class="icon-btn" id="btn-verify-audit" title="Verify chain integrity">${v.verify} Verify</button>
          <button class="icon-btn" id="btn-refresh-audit" title="Refresh">${v.refresh}</button>
        </div>
      </div>
      ${e}
      <div class="audit-list">
        ${i||'<div class="empty-state">No audit entries yet.</div>'}
      </div>
    </div>`}function oe(){const e={fact:"💡",preference:"♥",note:"📝"},i=t.memories.map(s=>{const n=typeof s.source=="string"&&s.source.startsWith("session-tainted");return`
      <div class="memory-card${n?" tainted":""} animate-in" data-id="${o(String(s.id))}">
        <div class="memory-kind-icon">${e[s.kind]??"🧠"}</div>
        <div class="memory-body">
          <div class="memory-text">${o(s.text)}</div>
          <div class="memory-meta">
            <span class="badge badge-muted">${o(s.kind)}</span>
            <span class="${n?"memory-source-tainted":""}">${o(s.source)}</span>
            <span>${new Date(s.created).toLocaleDateString()}</span>
          </div>
        </div>
        <button class="memory-del-btn" data-del-id="${o(String(s.id))}" title="Forget this memory">${v.trash}</button>
      </div>`}).join("");return`
    <div class="memory-view">
      <div class="view-header">
        <div class="view-title">
          <span class="view-title-icon">${v.memory}</span>
          Memory
          <span class="view-title-count">${o(String(t.memories.length))}</span>
        </div>
        <div class="view-actions">
          <button class="icon-btn" id="btn-export-memory" title="Export all memories">${v.export} Export</button>
          <button class="icon-btn" id="btn-refresh-memory" title="Refresh">${v.refresh}</button>
        </div>
      </div>
      <div class="memory-search-bar">
        <input id="memory-search" type="text" class="memory-search-input"
          placeholder="Search memories…" autocomplete="off" />
      </div>
      <div class="memory-grid" id="memory-grid">
        ${i||'<div class="empty-state">No memories stored yet.</div>'}
      </div>
    </div>`}function le(){const i=[...new Set(t.skills.map(s=>s.pack))].map(s=>{const n=t.skills.filter(a=>a.pack===s).map(a=>{const l={safe:"badge-safe",ask:"badge-ask",blocked:"badge-blocked"};return`
        <div class="skill-entry">
          <div>
            <div class="skill-name">${o(a.name)}</div>
            <div class="skill-desc">${o(a.description)}</div>
          </div>
          <span class="badge ${l[a.tier]??"badge-muted"}">${o(a.tier)}</span>
        </div>`}).join("");return`<div class="skills-pack-header">${o(s)}</div>${n}`}).join("");return`
    <div class="skills-view">
      <div class="view-header">
        <div class="view-title">
          <span class="view-title-icon">${v.skills}</span>
          Skills
          <span class="view-title-count">${o(String(t.skills.length))}</span>
        </div>
      </div>
      <div class="skills-list">${i||'<div class="empty-state">No skills loaded.</div>'}</div>
      <div class="skills-legend">
        <span class="skills-legend-label">Tier:</span>
        <span class="badge badge-safe">safe — runs automatically</span>
        <span class="badge badge-ask">ask — requires your approval</span>
        <span class="badge badge-blocked">blocked — disabled</span>
      </div>
    </div>`}function re(){var s,n,a,l,r,d,f,u,b;const e=t.config,i=((s=e==null?void 0:e.local)==null?void 0:s.roots)??[];return`
    <div class="settings-view">
      <div class="view-header">
        <div class="view-title">
          <span class="view-title-icon">${v.settings}</span>
          Settings
        </div>
        <div class="view-actions">
          <button class="btn btn-primary" id="btn-save-settings" style="flex:0">Save changes</button>
        </div>
      </div>
      <div class="settings-body">

        <div class="setting-group">
          <div class="setting-group-title">Assistant</div>
          <div class="setting-row">
            <div><div class="setting-label">Name</div><div class="setting-desc">Your assistant's display name</div></div>
            <div class="setting-control">
              <input id="set-name" type="text" class="ctrl-input" value="${o(((n=e==null?void 0:e.assistant)==null?void 0:n.name)??"")}" maxlength="24" placeholder="e.g. Nova" />
            </div>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Tone</div><div class="setting-desc">Communication style</div></div>
            <div class="setting-control">
              <select id="set-tone" class="ctrl-select">
                ${["concise","friendly","formal"].map(m=>{var p;return`<option value="${m}"${((p=e==null?void 0:e.assistant)==null?void 0:p.tone)===m?" selected":""}>${m}</option>`}).join("")}
              </select>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-group-title">Privacy</div>
          <div class="setting-row">
            <div>
              <div class="setting-label">Mode</div>
              <div class="setting-desc">offline: blocks network skills (web search). hybrid: allows them. Local model is used in both modes.</div>
            </div>
            <div class="setting-control">
              <select id="set-privacy" class="ctrl-select">
                ${["offline","hybrid"].map(m=>{var p;return`<option value="${m}"${((p=e==null?void 0:e.privacy)==null?void 0:p.mode)===m?" selected":""}>${m}</option>`}).join("")}
              </select>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-group-title">Approvals</div>
          <div class="setting-row">
            <div>
              <div class="setting-label">Strictness</div>
              <div class="setting-desc">cautious: ask for anything with side effects. balanced: default. relaxed: allow low-risk actions in a clean session. File changes always ask.</div>
            </div>
            <div class="setting-control">
              <select id="set-strictness" class="ctrl-select">
                ${["cautious","balanced","relaxed"].map(m=>{var p;return`<option value="${m}"${((p=e==null?void 0:e.policy)==null?void 0:p.strictness)===m?" selected":""}>${m}</option>`}).join("")}
              </select>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-group-title">Allowed folders</div>
          ${i.map(m=>`
            <div class="path-row">
              <span class="path-text">${o(m)}</span>
              <button class="icon-btn danger" data-remove-root="${o(m)}">Remove</button>
            </div>`).join("")||'<div class="setting-row"><div class="setting-desc">No folders allowed yet. The assistant can only access files in folders you add here.</div></div>'}
          <div class="setting-row">
            <div class="setting-desc">The assistant can only read or write files inside these folders. Credentials and its own data are always excluded.</div>
            <div class="setting-control">
              <button class="btn btn-secondary" id="btn-add-root">${v.plus} Add folder</button>
            </div>
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-group-title">Model &amp; runtime</div>
          <div class="setting-row">
            <div><div class="setting-label">Ollama</div><div class="setting-desc">Local model runtime</div></div>
            <span class="badge ${(l=(a=t.status)==null?void 0:a.ollama)!=null&&l.running?"badge-safe":"badge-blocked"}">
              ${(d=(r=t.status)==null?void 0:r.ollama)!=null&&d.running?"running":"not running"}
            </span>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Model</div><div class="setting-desc">Currently loaded model</div></div>
            <span class="badge badge-info">${o(((u=(f=t.status)==null?void 0:f.ollama)==null?void 0:u.model)??"unknown")}</span>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Hardware tier</div><div class="setting-desc">Auto-detected from RAM/GPU</div></div>
            <span class="badge badge-muted">${o(((b=e==null?void 0:e.hardware)==null?void 0:b.tier)??"standard")}</span>
          </div>
        </div>

        <div class="setting-group danger">
          <div class="setting-group-title">Danger zone</div>
          <div class="setting-row">
            <div><div class="setting-label">Clear all memory</div><div class="setting-desc">Permanently delete all stored facts and notes</div></div>
            <button class="icon-btn danger" id="btn-clear-memory">${v.trash} Delete</button>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Archive audit log</div><div class="setting-desc">Move the current log aside (kept on disk) and start a new chain</div></div>
            <button class="icon-btn danger" id="btn-reset-audit">Archive</button>
          </div>
        </div>

      </div>
    </div>`}function de(){if(!t.pendingApproval)return"";const{skill:e,args:i,reason:s,tainted:n,tier:a}=t.pendingApproval,l=(()=>{try{return JSON.stringify(i,null,2)}catch{return String(i)}})(),r={safe:"badge-safe",ask:"badge-ask",blocked:"badge-blocked"},d=t._approvalStart?Date.now()-t._approvalStart:0,f=Math.max(0,Math.min(100,100-d/L*100));return`
    <div class="overlay" id="approval-overlay">
      <div class="approval-dialog slide-up">
        <div class="approval-header">
          <div class="approval-icon-wrap${n?" tainted":""}">
            ${n?v.warning:v.lock}
          </div>
          <div>
            <div class="approval-title">Approval required</div>
            <div class="approval-reason">${o(s)}</div>
          </div>
        </div>

        ${n?`
          <div class="approval-taint-banner">
            ${v.warning}
            <span>Untrusted content was read in this session. Review the arguments carefully before approving.</span>
          </div>`:""}

        <div class="approval-detail">
          <div class="approval-detail-row">
            <div class="approval-detail-key">Skill</div>
            <div class="approval-detail-val">
              ${o(e)}
              ${a?`<div class="approval-tier-badge badge ${r[a]??"badge-muted"}">${o(a)}</div>`:""}
            </div>
          </div>
          <div class="approval-detail-row">
            <div class="approval-detail-key">Arguments</div>
            <div class="approval-detail-val"><pre>${o(l)}</pre></div>
          </div>
        </div>

        <div class="approval-timeout">
          <span>Auto-denies in ${Math.ceil((L-d)/1e3)}s</span>
          <div class="approval-timeout-bar">
            <div class="approval-timeout-fill" id="approval-timeout-fill" style="width:${f}%"></div>
          </div>
        </div>

        <div class="approval-actions">
          <button class="btn-approve" id="btn-approve">${v.chevronRight} Allow</button>
          <button class="btn-deny"    id="btn-deny" autofocus>${v.stop} Deny</button>
        </div>
      </div>
    </div>`}const B=["Welcome","Privacy","Assistant","Folders","Check"];function ce(){const e=t.onboardingStep,i=t.onboardingData,s=B.map((r,d)=>`<div class="onboarding-step-dot${d===e?" active":d<e?" done":""}"></div>`).join("");let n="";switch(e){case 0:n=`
      <div class="onboarding-logo"><div class="onboarding-logo-mark">${v.kestrel}</div></div>
      <div class="onboarding-title">Welcome to Kestrel</div>
      <div class="onboarding-sub">An intelligent personal assistant that works on your computer, remembers what matters, and asks before it acts.</div>
      <div class="onboarding-form">
        <div style="display:flex;flex-direction:column;gap:var(--space-2);padding:var(--space-4);background:var(--color-bg-elevated);border:1px solid var(--color-border);border-radius:var(--radius-sm)">
          <div style="display:flex;gap:var(--space-2);font-size:var(--text-sm)"><span>🔒</span> Local language model — nothing leaves your computer by default</div>
          <div style="display:flex;gap:var(--space-2);font-size:var(--text-sm)"><span>🧠</span> Remembers facts, notes, and preferences between sessions</div>
          <div style="display:flex;gap:var(--space-2);font-size:var(--text-sm)"><span>🛡️</span> Asks before performing any action with side effects</div>
          <div style="display:flex;gap:var(--space-2);font-size:var(--text-sm)"><span>📋</span> Every action recorded in a tamper-evident audit log</div>
        </div>
      </div>`;break;case 1:n=`
      <div class="onboarding-title">Privacy mode</div>
      <div class="onboarding-sub">Choose how Kestrel connects to the internet.</div>
      <div class="onboarding-form">
        <div class="form-field">
          <label class="form-label">Mode</label>
          <select id="onb-privacy" class="form-select">
            <option value="offline"${i.privacy==="offline"?" selected":""}>Offline — nothing leaves your device (recommended)</option>
            <option value="hybrid"${i.privacy==="hybrid"?" selected":""}>Hybrid — web search and other network skills enabled</option>
          </select>
        </div>
        <div style="padding:var(--space-3);background:var(--color-accent-muted);border:1px solid var(--color-accent-border);border-radius:var(--radius-sm);font-size:var(--text-xs);color:var(--color-text-secondary)">
          Your AI model always runs locally. This setting only controls whether skills that use the network (like web search) are allowed.
        </div>
      </div>`;break;case 2:n=`
      <div class="onboarding-title">Name your assistant</div>
      <div class="onboarding-sub">Give your assistant a name and choose a communication style.</div>
      <div class="onboarding-form">
        <div class="form-field">
          <label class="form-label">Assistant name</label>
          <input id="onb-name" type="text" class="form-input" value="${o(i.name)}" placeholder="e.g. Nova, Aria, Kai…" maxlength="24" />
        </div>
        <div class="form-field">
          <label class="form-label">Tone</label>
          <select id="onb-tone" class="form-select">
            <option value="concise"${i.tone==="concise"?" selected":""}>Concise — short, direct answers</option>
            <option value="friendly"${i.tone==="friendly"?" selected":""}>Friendly — warm and conversational</option>
            <option value="formal"${i.tone==="formal"?" selected":""}>Formal — professional language</option>
          </select>
        </div>
      </div>`;break;case 3:n=`
      <div class="onboarding-title">Allowed folders</div>
      <div class="onboarding-sub">The assistant can only read and write files inside folders you add here. You can change this later in Settings.</div>
      <div class="onboarding-form">
        <div style="display:flex;gap:var(--space-2)">
          <input id="onb-root-input" type="text" class="form-input" style="flex:1" placeholder="Full path, e.g. C:\\Users\\you\\Projects" />
          <button class="btn btn-secondary" id="onb-root-add" style="flex:0;white-space:nowrap">${v.plus} Add</button>
        </div>
        <div class="root-list" id="onb-root-list">
          ${i.roots.map(r=>`
            <div class="root-item">
              <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${o(r)}</span>
              <button class="root-item-remove" data-remove-root="${o(r)}">✕</button>
            </div>`).join("")||'<div style="font-size:var(--text-xs);color:var(--color-text-disabled)">No folders added. The assistant will have no file access.</div>'}
        </div>
      </div>`;break;case 4:n=`
      <div class="onboarding-title">Checking your setup</div>
      <div class="onboarding-sub">Kestrel needs Ollama running locally with a model installed.</div>
      <div class="onboarding-form">
        <div id="onb-check-result" class="onboarding-check-result warn">
          ${v.refresh} Checking Ollama…
        </div>
        <div style="font-size:var(--text-xs);color:var(--color-text-muted);margin-top:var(--space-2)">
          If Ollama is not running, start it with <code style="font-family:var(--font-mono)">ollama serve</code> and then pull a model:<br/>
          <code style="font-family:var(--font-mono)">ollama pull llama3.2:3b</code>
        </div>
      </div>`;break}const a=e===0,l=e===B.length-1;return`
    <div class="onboarding-view">
      <div class="onboarding-card">
        <div class="onboarding-step-indicator">${s}</div>
        ${n}
        <div class="onboarding-actions">
          ${a?"":'<button class="btn btn-secondary" id="onb-back">Back</button>'}
          ${l?'<button class="btn btn-primary" id="onb-finish" disabled>Finishing…</button>':'<button class="btn btn-primary" id="onb-next">Continue</button>'}
        </div>
      </div>
    </div>`}function ve(){var e,i,s,n,a;(e=document.getElementById("onb-back"))==null||e.addEventListener("click",()=>{t.onboardingStep=Math.max(0,t.onboardingStep-1),g()}),(i=document.getElementById("onb-next"))==null||i.addEventListener("click",()=>{H(),t.onboardingStep++,g(),t.onboardingStep===B.length-1&&ue()}),(s=document.getElementById("onb-finish"))==null||s.addEventListener("click",me),(n=document.getElementById("onb-root-add"))==null||n.addEventListener("click",()=>{var d;const l=document.getElementById("onb-root-input"),r=(d=l==null?void 0:l.value)==null?void 0:d.trim();r&&(t.onboardingData.roots.includes(r)||t.onboardingData.roots.push(r),l.value="",q())}),(a=document.getElementById("onb-root-input"))==null||a.addEventListener("keydown",l=>{var r;l.key==="Enter"&&(l.preventDefault(),(r=document.getElementById("onb-root-add"))==null||r.click())}),P()}function P(){document.querySelectorAll("[data-remove-root]").forEach(e=>{e.addEventListener("click",()=>{const i=e.dataset.removeRoot;t.onboardingData.roots=t.onboardingData.roots.filter(s=>s!==i),q()})})}function q(){const e=document.getElementById("onb-root-list");if(!e)return;const i=t.onboardingData.roots;e.innerHTML=i.length?i.map(s=>`
        <div class="root-item">
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${o(s)}</span>
          <button class="root-item-remove" data-remove-root="${o(s)}">✕</button>
        </div>`).join(""):'<div style="font-size:var(--text-xs);color:var(--color-text-disabled)">No folders added.</div>',P()}function H(){const e=t.onboardingStep;if(e===1){const i=document.getElementById("onb-privacy");i&&(t.onboardingData.privacy=i.value)}if(e===2){const i=document.getElementById("onb-name"),s=document.getElementById("onb-tone");i&&(t.onboardingData.name=i.value.trim()),s&&(t.onboardingData.tone=s.value)}}async function ue(){const e=document.getElementById("onb-check-result"),i=document.getElementById("onb-finish");try{const s=await y("ollama.health",{});if(s!=null&&s.running&&(s==null?void 0:s.modelInstalled)!==!1)e&&(e.className="onboarding-check-result ok",e.innerHTML=`${v.verify} Ollama is running · model: ${o(s.model??"ready")}`),i&&(i.disabled=!1,i.textContent="Start using Kestrel");else{const n=s!=null&&s.running?"No model installed. Run: ollama pull llama3.2:3b":"Ollama is not running. Start it with: ollama serve";e&&(e.className="onboarding-check-result warn",e.innerHTML=`${v.warning} ${o(n)}`),i&&(i.disabled=!1,i.textContent="Continue anyway")}}catch{e&&(e.className="onboarding-check-result fail",e.innerHTML=`${v.warning} Could not reach the service. Make sure Ollama is installed.`),i&&(i.disabled=!1,i.textContent="Continue anyway")}}async function me(){H();const e=t.onboardingData;try{await y("config.setup",{assistant:{name:e.name||"Kestrel",tone:e.tone},privacy:{mode:e.privacy}});for(const i of e.roots)await y("roots.add",{path:i}).catch(()=>{})}catch{}await x(),t.view="chat",g()}function pe(){var s,n,a,l,r,d,f,u,b,m,p,k,w,E,C,O;document.querySelectorAll("[data-view]").forEach(c=>{c.addEventListener("click",()=>N(c.dataset.view))}),(s=document.getElementById("btn-new-chat"))==null||s.addEventListener("click",async()=>{await y("chat.reset",{}).catch(()=>{}),t.messages=[],t.isThinking=!1,t.stream=null,t.sessionTainted=!1,g()});const e=document.getElementById("chat-input");e&&(e.addEventListener("keydown",c=>{c.key==="Enter"&&!c.shiftKey&&(c.preventDefault(),A())}),e.addEventListener("input",()=>{e.style.height="auto",e.style.height=Math.min(e.scrollHeight,160)+"px"}),e.focus()),(n=document.getElementById("btn-send"))==null||n.addEventListener("click",A),(a=document.getElementById("btn-cancel"))==null||a.addEventListener("click",ye),(l=document.getElementById("btn-clear-chat"))==null||l.addEventListener("click",async()=>{confirm("Clear this conversation?")&&(await y("chat.reset",{}).catch(()=>{}),t.messages=[],t.sessionTainted=!1,g())}),(r=document.getElementById("link-audit"))==null||r.addEventListener("click",c=>{c.preventDefault(),N("audit")}),document.querySelectorAll(".suggest-btn").forEach(c=>{c.addEventListener("click",()=>{const h=document.getElementById("chat-input");h&&(h.value=c.dataset.text,h.focus(),A())})}),(d=document.getElementById("btn-verify-audit"))==null||d.addEventListener("click",async()=>{try{const c=await y("audit.verify",{});t.auditValid=c.valid,g()}catch(c){$(`Verify failed: ${c.message}`,"fail")}}),(f=document.getElementById("btn-refresh-audit"))==null||f.addEventListener("click",()=>z().then(g)),document.querySelectorAll(".audit-entry.expandable").forEach(c=>{c.addEventListener("click",()=>{c.classList.toggle("open");const h=c.nextElementSibling;h!=null&&h.classList.contains("audit-entry-expanded")&&(h.style.display=c.classList.contains("open")?"block":"none")})}),(u=document.getElementById("btn-refresh-memory"))==null||u.addEventListener("click",()=>I().then(g)),(b=document.getElementById("btn-export-memory"))==null||b.addEventListener("click",he);let i;(m=document.getElementById("memory-search"))==null||m.addEventListener("input",c=>{clearTimeout(i),i=setTimeout(async()=>{const h=c.target.value.trim();t.memories=await y("memory.list",h.length>=2?{query:h,limit:20}:{limit:50}),U()},250)}),document.querySelectorAll("[data-del-id]").forEach(c=>{c.addEventListener("click",()=>F(Number(c.dataset.delId)))}),(p=document.getElementById("btn-save-settings"))==null||p.addEventListener("click",ke),(k=document.getElementById("btn-add-root"))==null||k.addEventListener("click",async()=>{const c=prompt("Full path of the folder to allow (e.g. C:\\Users\\you\\Projects)");if(c)try{await y("roots.add",{path:c.trim()}),await x(),g()}catch(h){$(h.message,"fail")}}),document.querySelectorAll("[data-remove-root]").forEach(c=>{c.addEventListener("click",async()=>{await y("roots.remove",{path:c.dataset.removeRoot}).catch(()=>{}),await x(),g()})}),(w=document.getElementById("btn-clear-memory"))==null||w.addEventListener("click",async()=>{prompt("Type DELETE to confirm clearing all memories:")==="DELETE"&&(await y("memory.clear",{confirm:!0}).catch(()=>{}),t.memories=[],g(),$("All memories cleared","ok"))}),(E=document.getElementById("btn-reset-audit"))==null||E.addEventListener("click",async()=>{if(!confirm("Archive the audit log? The old file is kept on disk and a new chain starts."))return;const c=await y("audit.archive",{}).catch(()=>({}));$(c!=null&&c.archivedTo?`Archived to ${c.archivedTo}`:"Nothing to archive.","info"),t.auditEntries=[],g()}),(C=document.getElementById("btn-approve"))==null||C.addEventListener("click",()=>T(!0)),(O=document.getElementById("btn-deny"))==null||O.addEventListener("click",()=>T(!1)),document.addEventListener("keydown",ge,{once:!0})}function ge(e){var i;e.key==="Escape"&&t.pendingApproval&&(e.preventDefault(),T(!1)),(e.ctrlKey||e.metaKey)&&e.key==="n"&&(e.preventDefault(),(i=document.getElementById("btn-new-chat"))==null||i.click())}async function A(){var s;const e=document.getElementById("chat-input"),i=(s=e==null?void 0:e.value)==null?void 0:s.trim();if(!(!i||t.isThinking)){e.value="",e.style.height="auto",t.messages.push({role:"user",text:i,ts:Date.now()}),t.isThinking=!0,t.stream=null,g(),S();try{const n=await y("chat.send",{message:i});n!=null&&n.cancelled&&(t.isThinking=!1,t.stream=null,g())}catch(n){t.isThinking=!1,t.stream=null,t.messages.push({role:"assistant",text:`Error: ${o(n.message)}`,ts:Date.now()}),g()}}}function fe(e){var i,s;switch(e.type){case"token":{if(t.stream||(t.stream={buffer:"",index:null}),t.stream.buffer+=e.text??"",t.stream.index===null)t.stream.index=t.messages.length,t.messages.push({role:"assistant",text:t.stream.buffer,ts:Date.now()}),g();else{t.messages[t.stream.index].text=t.stream.buffer;const n=document.querySelectorAll("#messages-list .message.assistant .message-bubble"),a=n[n.length-1];a?a.innerHTML=R(t.stream.buffer):g()}S();break}case"tool":{t.stream=null,t.messages.push({role:"assistant",type:"tool",name:e.name,ok:e.ok,error:e.error,evidence:e.evidence,limits:e.limits,tainted:e.tainted,ts:Date.now()}),g(),S();break}case"final":{t.isThinking=!1;const n=(i=t.stream)==null?void 0:i.index;n!=null?t.messages[n].text=e.text||t.messages[n].text:e.text&&t.messages.push({role:"assistant",text:e.text,ts:Date.now()}),e.tainted&&(t.sessionTainted=!0,t.messages.push({role:"assistant",type:"tool",name:"session is now tainted — untrusted content was read",ok:!0,limits:["risky actions will request approval"],ts:Date.now()})),t.stream=null,g(),S();break}case"cancelled":t.isThinking=!1,t.stream=null,g();break;case"approval.request":t.pendingApproval=e,t._approvalStart=Date.now(),g(),be();break;case"approval.closed":((s=t.pendingApproval)==null?void 0:s.id)===e.id&&(t.pendingApproval=null,M(),g());break;case"chat.error":t.isThinking=!1,t.stream=null,t.messages.push({role:"assistant",text:`Error: ${o(e.message??"unknown error")}`,ts:Date.now()}),g();break}}function be(){M(),t._approvalTimer=setInterval(()=>{if(!t.pendingApproval){M();return}const e=Date.now()-t._approvalStart,i=Math.max(0,L-e),s=i/L*100,n=document.getElementById("approval-timeout-fill");n&&(n.style.width=s+"%");const a=document.getElementById("approval-overlay");if(a){const l=a.querySelector(".approval-timeout span");l&&(l.textContent=`Auto-denies in ${Math.ceil(i/1e3)}s`)}i===0&&T(!1)},1e3)}function M(){t._approvalTimer&&(clearInterval(t._approvalTimer),t._approvalTimer=null)}async function ye(){await y("chat.cancel",{}).catch(()=>{}),t.isThinking=!1,t.stream=null,g()}async function z(){try{t.auditEntries=await y("audit.list",{limit:100})}catch{t.auditEntries=[]}}async function I(){try{t.memories=await y("memory.list",{limit:50})}catch{t.memories=[]}}async function K(){try{t.skills=await y("skills.list",{})}catch{t.skills=[]}}async function x(){try{t.config=await y("config.get",{})}catch{t.config={}}}function U(){const e={fact:"💡",preference:"♥",note:"📝"},i=document.getElementById("memory-grid");i&&(i.innerHTML=t.memories.length?t.memories.map(s=>{const n=typeof s.source=="string"&&s.source.startsWith("session-tainted");return`
      <div class="memory-card${n?" tainted":""} animate-in" data-id="${o(String(s.id))}">
        <div class="memory-kind-icon">${e[s.kind]??"🧠"}</div>
        <div class="memory-body">
          <div class="memory-text">${o(s.text)}</div>
          <div class="memory-meta">
            <span class="badge badge-muted">${o(s.kind)}</span>
            <span class="${n?"memory-source-tainted":""}">${o(s.source)}</span>
            <span>${new Date(s.created).toLocaleDateString()}</span>
          </div>
        </div>
        <button class="memory-del-btn" data-del-id="${o(String(s.id))}" title="Forget this memory">${v.trash}</button>
      </div>`}).join(""):'<div class="empty-state">No results.</div>',i.querySelectorAll("[data-del-id]").forEach(s=>{s.addEventListener("click",()=>F(Number(s.dataset.delId)))}))}async function F(e){confirm("Forget this memory permanently?")&&(await y("memory.delete",{id:e}),await I(),U())}async function he(){try{const e=await y("memory.export",{}),i=new Blob([JSON.stringify(e,null,2)],{type:"application/json"}),s=document.createElement("a");s.href=URL.createObjectURL(i),s.download=`kestrel-memory-${new Date().toISOString().slice(0,10)}.json`,s.click(),setTimeout(()=>URL.revokeObjectURL(s.href),1e3)}catch(e){$(`Export failed: ${e.message}`,"fail")}}async function ke(){var i,s,n,a;const e={assistant:{name:(i=document.getElementById("set-name"))==null?void 0:i.value,tone:(s=document.getElementById("set-tone"))==null?void 0:s.value},privacy:{mode:(n=document.getElementById("set-privacy"))==null?void 0:n.value},policy:{strictness:(a=document.getElementById("set-strictness"))==null?void 0:a.value}};try{await y("config.update",{patch:e}),await x(),$("✔ Settings saved","ok")}catch(l){$(`Failed to save: ${l.message}`,"fail")}}function T(e){const i=t.pendingApproval;t.pendingApproval=null,M(),g(),i&&y("approval.respond",{id:i.id,approved:e}).catch(()=>{})}function S(){const e=document.getElementById("messages-list");e&&(e.scrollTop=e.scrollHeight)}async function we(){var i,s,n,a,l,r,d;if(await X(),t.fatal){g();return}V.add(fe),await Promise.all([x(),K(),y("status.get",{}).then(f=>{t.status=f}).catch(()=>{})]),(!((s=(i=t.config)==null?void 0:i.assistant)!=null&&s.name)||((a=(n=t.config)==null?void 0:n.assistant)==null?void 0:a.name)==="Kestrel"&&!((d=(r=(l=t.config)==null?void 0:l.local)==null?void 0:r.roots)!=null&&d.length)&&!0)&&(t.view="onboarding"),g()}we();
