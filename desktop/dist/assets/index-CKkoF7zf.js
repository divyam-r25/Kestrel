const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/event-D6xIiUZv.js","assets/core-BUhCcD2K.js"])))=>i.map(i=>d[i]);
(function(){const a=document.createElement("link").relList;if(a&&a.supports&&a.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))n(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const o of r.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&n(o)}).observe(document,{childList:!0,subtree:!0});function i(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(s){if(s.ep)return;s.ep=!0;const r=i(s);fetch(s.href,r)}})();const R="modulepreload",_=function(e){return"/"+e},B={},P=function(a,i,n){let s=Promise.resolve();if(i&&i.length>0){let o=function(m){return Promise.all(m.map(f=>Promise.resolve(f).then(y=>({status:"fulfilled",value:y}),y=>({status:"rejected",reason:y}))))};document.getElementsByTagName("link");const l=document.querySelector("meta[property=csp-nonce]"),p=(l==null?void 0:l.nonce)||(l==null?void 0:l.getAttribute("nonce"));s=o(i.map(m=>{if(m=_(m),m in B)return;B[m]=!0;const f=m.endsWith(".css"),y=f?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${m}"]${y}`))return;const g=document.createElement("link");if(g.rel=f?"stylesheet":R,f||(g.as="script"),g.crossOrigin="",g.href=m,p&&g.setAttribute("nonce",p),document.head.appendChild(g),f)return new Promise((w,k)=>{g.addEventListener("load",w),g.addEventListener("error",()=>k(new Error(`Unable to preload CSS for ${m}`)))})}))}function r(o){const l=new Event("vite:preloadError",{cancelable:!0});if(l.payload=o,window.dispatchEvent(l),!l.defaultPrevented)throw o}return s.then(o=>{for(const l of o||[])l.status==="rejected"&&r(l.reason);return a().catch(r)})},z={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;","`":"&#96;"},d=e=>String(e??"").replace(/[&<>"'`]/g,a=>z[a]),M=e=>d(e).replace(/\r?\n/g,"<br>");let u;const q=new Set,N=e=>{for(const a of q)a(e)};async function O(){if(typeof window<"u"&&window.__TAURI_INTERNALS__)try{const{invoke:e}=await P(async()=>{const{invoke:i}=await import("./core-BUhCcD2K.js");return{invoke:i}},[]),{listen:a}=await P(async()=>{const{listen:i}=await import("./event-D6xIiUZv.js");return{listen:i}},__vite__mapDeps([0,1]));u=async(i,n)=>{try{return JSON.parse(await e("rpc_call",{method:i,params:JSON.stringify(n??{})}))}catch(s){throw new Error(typeof s=="string"?s:(s==null?void 0:s.message)??"request failed")}},await a("kestrel-event",i=>N(i.payload));return}catch(e){t.fatal=`Could not start the Tauri bridge: ${(e==null?void 0:e.message)??e}`;return}t.fatal="Kestrel could not connect to its core service. Reinstall the app or check the logs."}const t={view:"chat",messages:[],isThinking:!1,auditEntries:[],auditValid:null,memories:[],skills:[],config:{},pendingApproval:null,recording:!1,fatal:null,demo:!1,status:null,stream:null};function v(){var e;if((e=document.getElementById("demo-banner"))==null||e.remove(),t.fatal){document.getElementById("app").innerHTML=`<div style="padding:3rem;max-width:560px;margin:10vh auto;color:var(--text-1)"><h2>Kestrel cannot start</h2><p style="color:var(--text-2)">${d(t.fatal)}</p></div>`;return}document.getElementById("app").innerHTML=V(),Q()}function V(){var e,a,i,n,s,r,o,l;return`
    ${Y()}
    <div class="titlebar">
      <div class="titlebar-logo">
        <span class="titlebar-logo-icon">🦅</span>
        <span>Kestrel</span>
      </div>
      <div class="titlebar-status">
        <span class="status-dot"></span>
        <span>${d(((a=(e=t.config)==null?void 0:e.assistant)==null?void 0:a.name)??"assistant")} · ${d(((n=(i=t.config)==null?void 0:i.hardware)==null?void 0:n.tier)??"auto")} tier · ${d(((r=(s=t.config)==null?void 0:s.privacy)==null?void 0:r.mode)??"offline")}${t.status&&t.status.ollama&&!t.status.ollama.running?" · ⚠ Ollama is not running":(l=(o=t.status)==null?void 0:o.ollama)!=null&&l.running&&t.status.ollama.modelInstalled===!1?" · ⚠ model not installed":""}</span>
      </div>
      <div class="titlebar-actions">
        <button class="icon-btn" id="btn-new-chat" title="New conversation">↺</button>
      </div>
    </div>
    <div class="shell">
      ${U()}
      <div class="content">
        ${F()}
      </div>
    </div>
  `}function U(){const e=(a,i,n)=>`<button class="nav-item${t.view===a?" active":""}" data-view="${a}" id="nav-${a}">
      <span class="nav-icon">${i}</span> ${n}
    </button>`;return`
    <div class="sidebar">
      <div class="sidebar-nav">
        <div class="nav-section-label">Assistant</div>
        ${e("chat","💬","Chat")}
        <div class="nav-section-label">History</div>
        ${e("audit","📋","Audit Log")}
        ${e("memory","🧠","Memory")}
        <div class="nav-section-label">Config</div>
        ${e("skills","🔧","Skills")}
        ${e("settings","⚙️","Settings")}
      </div>
      <div class="sidebar-footer">
        <button class="mic-btn${t.recording?" recording":""}" id="btn-mic">
          ${t.recording?"🔴 Recording…":"🎙️ Push to talk"}
        </button>
      </div>
    </div>
  `}function F(){switch(t.view){case"chat":return j();case"audit":return K();case"memory":return J();case"skills":return G();case"settings":return W();default:return j()}}function j(){var n,s,r,o;const e=t.messages.map(H).join(""),a=t.isThinking?`
    <div class="message animate-in">
      <div class="message-avatar">🦅</div>
      <div class="thinking">
        <div class="thinking-dots">
          <div class="thinking-dot"></div>
          <div class="thinking-dot"></div>
          <div class="thinking-dot"></div>
        </div>
        <span>thinking…</span>
      </div>
    </div>`:"";return`
    <div class="chat-view">
      <div class="messages" id="messages-list">
        ${t.messages.length===0?`
    <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;color:var(--text-3);">
      <div style="font-size:3rem">🦅</div>
      <div style="font-size:1rem;font-weight:600;color:var(--text-2)">Ask ${d(((s=(n=t.config)==null?void 0:n.assistant)==null?void 0:s.name)??"Kestrel")} anything</div>
      <div style="font-size:0.85rem;max-width:320px;text-align:center">Search files, remember facts, check reminders, explain errors, look up ports…</div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;justify-content:center;margin-top:0.5rem">
        ${["Find my DBMS notes","What's on port 3000?","Remind me to submit lab at 5 PM","Search for git summary"].map(l=>`<button class="suggest-btn" data-text="${l}" style="background:var(--bg-elevated);border:1px solid var(--border);color:var(--text-2);padding:0.4rem 0.8rem;border-radius:999px;font-size:0.8rem;cursor:pointer;">${l}</button>`).join("")}
      </div>
    </div>`:""}
        ${e}
        ${a}
      </div>
      <div class="input-bar">
        <div class="input-wrap">
          <textarea class="chat-input" id="chat-input" rows="1"
            placeholder="Message ${d(((o=(r=t.config)==null?void 0:r.assistant)==null?void 0:o.name)??"Kestrel")}… (Shift+Enter for new line)"
            ${t.isThinking?"disabled":""}></textarea>
        </div>
        ${t.isThinking?'<button class="send-btn" id="btn-cancel" style="background:var(--red)">⏹ Stop</button>':`<button class="send-btn" id="btn-send" ${t.isThinking?"disabled":""}>Send ↵</button>`}
      </div>
      <div style="padding:0.25rem 1rem 0.5rem;display:flex;justify-content:space-between;align-items:center">
        <div class="input-hint">🔒 Local model · nothing sent to cloud · <a href="#" id="link-audit" style="color:var(--accent);text-decoration:none">view audit log</a></div>
        ${t.messages.length>0?'<button class="icon-btn" id="btn-clear-chat" style="font-size:0.75rem;color:var(--text-3)">Clear</button>':""}
      </div>
    </div>
  `}function H(e){var s,r,o;const a=e.role==="user",i=new Date(e.ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});let n="";return e.type==="tool"?(n=`<div class="tool-pill ${e.ok?"ok":"fail"}">${e.ok?"✔":"✖"} ${d(e.name)}</div>`,e.error&&(n+=`<div style="font-size:0.72rem;color:var(--text-3);margin-top:0.3rem">${d(e.error)}</div>`),(s=e.evidence)!=null&&s.length&&(n+=`<div class="evidence-chips">${e.evidence.map(l=>`<span class="evidence-chip">📎 ${d(String(l.ref??l.type).split(/[/\\]/).at(-1))}</span>`).join("")}</div>`),(r=e.limits)!=null&&r.length&&(n+=`<div style="font-size:0.72rem;color:var(--text-3);margin-top:0.3rem">⚠ ${d(e.limits.join(" · "))}</div>`)):(n=`<div class="message-bubble">${M(e.text??"")}</div>`,(o=e.evidence)!=null&&o.length&&(n+=`<div class="evidence-chips">${e.evidence.map(p=>`<span class="evidence-chip">📎 ${d(String(p.ref??p.type).split(/[/\\]/).at(-1))}</span>`).join("")}</div>`)),`
    <div class="message ${a?"user":"assistant"} animate-in">
      <div class="message-avatar">${a?"👤":"🦅"}</div>
      <div class="message-body">
        ${n}
        <div class="message-meta">${i}${e.tainted?' · <span style="color:var(--amber)">⚠ tainted session</span>':""}</div>
      </div>
    </div>`}function K(){const e=t.auditValid===null?"":`<div class="verify-banner ${t.auditValid?"verify-ok":"verify-fail"}">
      ${t.auditValid?"✔ Chain intact — audit log has not been tampered with":"✖ TAMPERED — the audit chain is broken!"}
    </div>`,a=t.auditEntries.map(i=>{var r,o,l,p,m;const n=new Date(i.ts).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}),s=(r=i.decision)!=null&&r.allow?(o=i.decision)!=null&&o.prompted?"warn":"safe":"danger";return`<div class="audit-entry">
      <div class="audit-seq">#${i.seq}</div>
      <div>
        <div class="audit-skill" style="color:var(--cyan)">${d(i.skill??i.attempted??i.type??"—")}</div>
        <div class="audit-meta">${d(n)} · ${d(((l=i.decision)==null?void 0:l.reason)??"")}</div>
      </div>
      <div class="audit-outcome">
        <span class="badge badge-${s}">${(p=i.decision)!=null&&p.allow?(m=i.decision)!=null&&m.prompted?"approved":"auto":"denied"}</span>
        <div style="font-size:0.72rem;color:var(--text-3);margin-top:0.2rem">${i.durationMs??0}ms</div>
      </div>
    </div>`}).join("");return`
    <div class="chat-view">
      <div class="view-header">
        <div class="view-title">📋 Audit Log</div>
        <div style="display:flex;gap:0.5rem">
          <button class="icon-btn" id="btn-verify-audit" title="Verify chain integrity">🔍 Verify</button>
          <button class="icon-btn" id="btn-refresh-audit" title="Refresh">↺</button>
        </div>
      </div>
      ${e}
      <div class="audit-list">${a||'<div style="padding:2rem;text-align:center;color:var(--text-3)">No audit entries yet.</div>'}</div>
    </div>`}function J(){const e={fact:"💡",preference:"❤️",note:"📝"},a=t.memories.map(i=>`
    <div class="memory-card animate-in" data-id="${i.id}">
      <div class="memory-icon">${e[i.kind]??"🧠"}</div>
      <div style="flex:1">
        <div class="memory-text">${d(i.text)}</div>
        <div class="memory-meta">${d(i.kind)} · ${d(i.source)} · ${new Date(i.created).toLocaleDateString()}</div>
      </div>
      <button class="memory-del-btn" data-del-id="${i.id}" title="Forget this">🗑</button>
    </div>`).join("");return`
    <div class="chat-view">
      <div class="view-header">
        <div class="view-title">🧠 Memory (${t.memories.length})</div>
        <div style="display:flex;gap:0.5rem">
          <button class="icon-btn" id="btn-export-memory" title="Export all memories">⬇ Export</button>
          <button class="icon-btn" id="btn-refresh-memory" title="Refresh">↺</button>
        </div>
      </div>
      <div class="input-bar" style="border-top:none;border-bottom:1px solid var(--border)">
        <input id="memory-search" type="text" class="chat-input" style="max-height:none;height:36px"
          placeholder="Search memories…" value="" />
      </div>
      <div class="memory-grid">${a||'<div style="color:var(--text-3);text-align:center;padding:2rem">No memories stored yet.</div>'}</div>
    </div>`}function G(){const e={safe:"badge-safe",ask:"badge-warn",blocked:"badge-danger"},a=t.skills.map(i=>`
    <div class="audit-entry" style="grid-template-columns:1fr 60px 70px">
      <div>
        <div style="font-family:var(--mono);font-size:0.85rem;color:var(--cyan)">${d(i.name)}</div>
        <div style="font-size:0.78rem;color:var(--text-3)">${d(i.description)}</div>
      </div>
      <span class="badge ${e[i.tier]??"badge-info"}">${d(i.tier)}</span>
      <span style="font-size:0.75rem;color:var(--text-3)">${d(i.pack)}</span>
    </div>`).join("");return`
    <div class="chat-view">
      <div class="view-header">
        <div class="view-title">🔧 Skills (${t.skills.length})</div>
        <div style="font-size:0.75rem;color:var(--text-3)">safe = auto · ask = approval · blocked = disabled</div>
      </div>
      <div style="flex:1;overflow-y:auto">
        <div class="audit-entry" style="grid-template-columns:1fr 60px 70px;font-size:0.72rem;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-3);padding:0.5rem 1.25rem">
          <div>Skill</div><div>Tier</div><div>Pack</div>
        </div>
        ${a}
      </div>
    </div>`}function W(){var a,i,n;const e=t.config;return`
    <div class="chat-view">
      <div class="view-header">
        <div class="view-title">⚙️ Settings</div>
        <button class="icon-btn" id="btn-save-settings">💾 Save</button>
      </div>
      <div class="settings-body">
        <div class="setting-group">
          <div class="setting-group-title">Assistant</div>
          <div class="setting-row">
            <div><div class="setting-label">Name</div><div class="setting-desc">Your assistant's name</div></div>
            <input id="set-name" type="text" class="chat-input" style="width:160px;height:34px;padding:0 0.75rem"
              value="${d(((a=e==null?void 0:e.assistant)==null?void 0:a.name)??"")}" maxlength="24" />
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Tone</div><div class="setting-desc">Communication style</div></div>
            <select id="set-tone" class="chat-input" style="width:130px;height:34px;padding:0 0.5rem">
              ${["concise","friendly","formal"].map(s=>{var r;return`<option value="${s}" ${((r=e==null?void 0:e.assistant)==null?void 0:r.tone)===s?"selected":""}>${s}</option>`}).join("")}
            </select>
          </div>
        </div>
        <div class="setting-group">
          <div class="setting-group-title">Privacy</div>
          <div class="setting-row">
            <div><div class="setting-label">Mode</div><div class="setting-desc">offline blocks skills that use the network (web search); hybrid allows them</div></div>
            <select id="set-privacy" class="chat-input" style="width:130px;height:34px;padding:0 0.5rem">
              ${["offline","hybrid"].map(s=>{var r;return`<option value="${s}" ${((r=e==null?void 0:e.privacy)==null?void 0:r.mode)===s?"selected":""}>${s}</option>`}).join("")}
            </select>
          </div>
        </div>
        <div class="setting-group">
          <div class="setting-group-title">Approvals</div>
          <div class="setting-row">
            <div><div class="setting-label">Strictness</div><div class="setting-desc">cautious: ask for anything with side effects. balanced: default. relaxed: allow low-risk actions in a clean chat. File changes always ask.</div></div>
            <select id="set-strictness" class="chat-input" style="width:130px;height:34px;padding:0 0.5rem">
              ${["cautious","balanced","relaxed"].map(s=>{var r;return`<option value="${s}" ${((r=e==null?void 0:e.policy)==null?void 0:r.strictness)===s?"selected":""}>${s}</option>`}).join("")}
            </select>
          </div>
        </div>
        <div class="setting-group">
          <div class="setting-group-title">Allowed folders</div>
          ${(((i=e==null?void 0:e.local)==null?void 0:i.roots)??[]).map(s=>`<div class="setting-row"><div class="setting-desc" style="font-family:var(--mono)">${d(s)}</div><button class="icon-btn" data-remove-root="${d(s)}">Remove</button></div>`).join("")||'<div class="setting-desc" style="padding:0.5rem 0">No folders allowed yet.</div>'}
          <div class="setting-row"><div class="setting-desc">The assistant can only read or change files inside these folders. Credentials and its own data are always excluded.</div><button class="icon-btn" id="btn-add-root">+ Add folder</button></div>
        </div>
        <div class="setting-group">
          <div class="setting-group-title">Hardware</div>
          <div class="setting-row">
            <div><div class="setting-label">Tier</div><div class="setting-desc">auto-detected from RAM/GPU; affects model choice</div></div>
            <span class="badge badge-info">${d(((n=e==null?void 0:e.hardware)==null?void 0:n.tier)??"auto")}</span>
          </div>
        </div>
        <div class="setting-group" style="border-color:rgba(239,68,68,0.2)">
          <div class="setting-group-title" style="color:var(--red)">Danger zone</div>
          <div class="setting-row">
            <div><div class="setting-label">Clear all memory</div><div class="setting-desc">Permanently delete all stored facts and notes</div></div>
            <button class="icon-btn" id="btn-clear-memory" style="color:var(--red)">🗑 Delete</button>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Archive audit log</div><div class="setting-desc">Move the current log aside (kept on disk) and start a new chain</div></div>
            <button class="icon-btn" id="btn-reset-audit" style="color:var(--red)">Archive</button>
          </div>
        </div>
      </div>
    </div>`}function Y(){if(!t.pendingApproval)return"";const{skill:e,args:a,reason:i,tainted:n}=t.pendingApproval,s=JSON.stringify(a,null,2)??"";return`
    <div class="overlay" id="approval-overlay">
      <div class="approval-dialog slide-up">
        <div class="approval-icon">${n?"⚠️":"🔐"}</div>
        <div class="approval-title">Permission request</div>
        <div class="approval-reason">${d(i)}</div>
        ${n?'<div class="taint-banner">⚠️ Untrusted content is in the session context. Be extra careful.</div>':""}
        <div class="approval-detail">
          <div class="approval-detail-row">
            <div class="approval-detail-key">Skill</div>
            <div class="approval-detail-val">${d(e)}</div>
          </div>
          <div class="approval-detail-row">
            <div class="approval-detail-key">Args</div>
            <div class="approval-detail-val"><pre style="margin:0;white-space:pre-wrap;font-size:0.78rem">${d(s)}</pre></div>
          </div>
        </div>
        <div class="approval-actions">
          <button class="btn-deny" id="btn-deny">✖ Deny</button>
          <button class="btn-approve" id="btn-approve">✔ Allow</button>
        </div>
      </div>
    </div>`}function Q(){var a,i,n,s,r,o,l,p,m,f,y,g,w,k,A,I,T;document.querySelectorAll("[data-view]").forEach(c=>{c.addEventListener("click",()=>{t.view=c.dataset.view,t.view==="audit"&&S(),t.view==="memory"&&$(),t.view==="skills"&&C(),t.view==="settings"&&b(),v()})}),(a=document.getElementById("btn-new-chat"))==null||a.addEventListener("click",async()=>{await u("chat.reset",{}).catch(()=>{}),t.messages=[],t.isThinking=!1,t.stream=null,v()});const e=document.getElementById("chat-input");e&&(e.addEventListener("keydown",c=>{c.key==="Enter"&&!c.shiftKey&&(c.preventDefault(),E())}),e.addEventListener("input",()=>{e.style.height="auto",e.style.height=Math.min(e.scrollHeight,160)+"px"})),(i=document.getElementById("btn-send"))==null||i.addEventListener("click",E),(n=document.getElementById("btn-cancel"))==null||n.addEventListener("click",Z),(s=document.getElementById("btn-clear-chat"))==null||s.addEventListener("click",async()=>{await u("chat.reset",{}).catch(()=>{}),t.messages=[],v()}),(r=document.getElementById("link-audit"))==null||r.addEventListener("click",c=>{c.preventDefault(),t.view="audit",S(),v()}),document.querySelectorAll(".suggest-btn").forEach(c=>{c.addEventListener("click",()=>{document.getElementById("chat-input").value=c.dataset.text,E()})}),(o=document.getElementById("btn-verify-audit"))==null||o.addEventListener("click",async()=>{const c=await u("audit.verify",{});t.auditValid=c.valid,v()}),(l=document.getElementById("btn-refresh-audit"))==null||l.addEventListener("click",()=>S().then(v)),(p=document.getElementById("btn-refresh-memory"))==null||p.addEventListener("click",()=>$().then(v)),(m=document.getElementById("btn-export-memory"))==null||m.addEventListener("click",ee),(f=document.getElementById("memory-search"))==null||f.addEventListener("input",async c=>{const h=c.target.value.trim();h.length>=2?t.memories=await u("memory.list",{query:h,limit:20}):h||(t.memories=await u("memory.list",{limit:30})),L()}),document.querySelectorAll("[data-del-id]").forEach(c=>{c.addEventListener("click",async()=>{confirm("Forget this memory permanently?")&&(await u("memory.delete",{id:Number(c.dataset.delId)}),await $(),L())})}),(y=document.getElementById("btn-save-settings"))==null||y.addEventListener("click",te),(g=document.getElementById("btn-add-root"))==null||g.addEventListener("click",async()=>{const c=prompt("Full path of the folder to allow (for example C:\\Users\\you\\Projects)");if(c)try{await u("roots.add",{path:c.trim()}),await b(),v()}catch(h){alert(h.message)}}),document.querySelectorAll("[data-remove-root]").forEach(c=>c.addEventListener("click",async()=>{await u("roots.remove",{path:c.dataset.removeRoot}),await b(),v()})),(w=document.getElementById("btn-clear-memory"))==null||w.addEventListener("click",async()=>{confirm("Permanently delete ALL memories? This cannot be undone.")&&(await u("memory.clear",{confirm:!0}),t.memories=[],v())}),(k=document.getElementById("btn-reset-audit"))==null||k.addEventListener("click",async()=>{if(!confirm("Archive the audit log? The old file is kept on disk and a new chain starts."))return;const c=await u("audit.archive",{});alert(c.archivedTo?`Archived to ${c.archivedTo}`:"Nothing to archive."),t.auditEntries=[],v()}),(A=document.getElementById("btn-approve"))==null||A.addEventListener("click",()=>D(!0)),(I=document.getElementById("btn-deny"))==null||I.addEventListener("click",()=>D(!1)),(T=document.getElementById("btn-mic"))==null||T.addEventListener("click",()=>{t.recording=!t.recording,v()})}async function E(){var i;const e=document.getElementById("chat-input"),a=(i=e==null?void 0:e.value)==null?void 0:i.trim();if(!(!a||t.isThinking)){e.value="",e.style.height="auto",t.messages.push({role:"user",text:a,ts:Date.now()}),t.isThinking=!0,v(),x(),t.stream={buffer:"",index:null};try{const n=await u("chat.send",{message:a});n!=null&&n.cancelled&&(t.isThinking=!1,t.stream=null,v())}catch(n){t.isThinking=!1,t.stream=null,t.messages.push({role:"assistant",text:`Error: ${n.message}`,ts:Date.now()}),v()}}}function X(e){var a,i;switch(e.type){case"token":{if(t.stream||(t.stream={buffer:"",index:null}),t.stream.buffer+=e.text,t.stream.index===null)t.stream.index=t.messages.length,t.messages.push({role:"assistant",text:t.stream.buffer,ts:Date.now()}),v();else{t.messages[t.stream.index].text=t.stream.buffer;const n=document.querySelectorAll("#messages-list .message.assistant .message-bubble"),s=n[n.length-1];s?s.innerHTML=M(t.stream.buffer):v()}x();break}case"tool":t.stream=t.stream?{buffer:"",index:null}:null,t.messages.push({role:"assistant",type:"tool",name:e.name,ok:e.ok,error:e.error,evidence:e.evidence,limits:e.limits,tainted:e.tainted,ts:Date.now()}),v(),x();break;case"final":{t.isThinking=!1;const n=(a=t.stream)==null?void 0:a.index;n!=null?t.messages[n].text=e.text||t.messages[n].text:e.text&&t.messages.push({role:"assistant",text:e.text,ts:Date.now()}),e.tainted&&t.messages.push({role:"assistant",type:"tool",name:"untrusted content was read in this chat",ok:!0,limits:["risky actions will ask for approval"],ts:Date.now()}),t.stream=null,v(),x();break}case"cancelled":t.isThinking=!1,t.stream=null,v();break;case"approval.request":t.pendingApproval=e,v();break;case"approval.closed":((i=t.pendingApproval)==null?void 0:i.id)===e.id&&(t.pendingApproval=null,v());break}}async function Z(){await u("chat.cancel",{}).catch(()=>{}),t.isThinking=!1,t.stream=null,v()}async function S(){t.auditEntries=await u("audit.list",{limit:100})}async function $(){t.memories=await u("memory.list",{limit:50})}async function C(){t.skills=await u("skills.list",{})}async function b(){t.config=await u("config.get",{})}function L(){const e={fact:"💡",preference:"❤️",note:"📝"},a=document.querySelector(".memory-grid");a&&(a.innerHTML=t.memories.map(i=>`
      <div class="memory-card animate-in" data-id="${i.id}">
        <div class="memory-icon">${e[i.kind]??"🧠"}</div>
        <div style="flex:1">
          <div class="memory-text">${d(i.text)}</div>
          <div class="memory-meta">${d(i.kind)} · ${d(i.source)} · ${new Date(i.created).toLocaleDateString()}</div>
        </div>
        <button class="memory-del-btn" data-del-id="${i.id}" title="Forget this">🗑</button>
      </div>`).join("")||'<div style="color:var(--text-3);text-align:center;padding:2rem">No results.</div>',document.querySelectorAll("[data-del-id]").forEach(i=>{i.addEventListener("click",async()=>{confirm("Forget this memory permanently?")&&(await u("memory.delete",{id:Number(i.dataset.delId)}),await $(),L())})}))}async function ee(){const e=await u("memory.export",{}),a=new Blob([JSON.stringify(e,null,2)],{type:"application/json"}),i=document.createElement("a");i.href=URL.createObjectURL(a),i.download=`kestrel-memory-${new Date().toISOString().slice(0,10)}.json`,i.click()}async function te(){var i,n,s,r;const e={assistant:{name:(i=document.getElementById("set-name"))==null?void 0:i.value,tone:(n=document.getElementById("set-tone"))==null?void 0:n.value},privacy:{mode:(s=document.getElementById("set-privacy"))==null?void 0:s.value},policy:{strictness:(r=document.getElementById("set-strictness"))==null?void 0:r.value}};try{await u("config.update",{patch:e})}catch(o){alert(o.message);return}await b();const a=document.createElement("div");a.style.cssText="position:fixed;bottom:1.5rem;right:1.5rem;background:var(--green);color:#fff;padding:0.6rem 1.2rem;border-radius:8px;font-size:0.875rem;font-weight:600;z-index:999;animation:fadeIn 0.2s ease",a.textContent="✔ Settings saved",document.body.appendChild(a),setTimeout(()=>a.remove(),2500)}function D(e){const a=t.pendingApproval;t.pendingApproval=null,v(),a&&u("approval.respond",{id:a.id,approved:e}).catch(()=>{})}function x(){const e=document.getElementById("messages-list");e&&(e.scrollTop=e.scrollHeight)}async function ie(){if(await O(),t.fatal){v();return}q.add(X),await Promise.all([b(),C(),u("status.get",{}).then(e=>{t.status=e}).catch(()=>{})]),v()}ie();
