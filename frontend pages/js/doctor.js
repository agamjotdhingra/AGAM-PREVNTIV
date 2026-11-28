/**
 * Prevntiv — Doctor portal (doctor.html)
 *
 *   #queue                 Priority Queue
 *   #patients              My Patients (registry) — "View EHR" opens a record drawer
 *   #chat[/<patientId>]    Consultation messages
 *   #prescribe[/<patientId>]  Medical or nutrition prescription (one builder, two modes)
 *   #profile               Doctor profile
 *
 * Data lives in memory (js/doctor-data.js) and resets on reload. No clinician, messaging or
 * prescriptions API exists yet; every place that would call one says so in the UI.
 */
(() => {
  "use strict";

  const U = window.AdminUI;
  const { $, $$, esc, svg, toast } = U;
  const D = window.DOCTOR_DATA;

  const state = {
    doctor: structuredClone(D.doctor),
    patients: structuredClone(D.patients),
    queue: structuredClone(D.queue),
    threads: structuredClone(D.threads),
    issued: [],          // prescriptions issued this session
    toldAboutChat: false,
  };
  const patient = id => state.patients.find(p => p.id === id);
  const initials = name => U.initials(name);
  const nowTime = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase();
  const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const fmtDate = iso => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });


  // ---------------------------------------------------------------------------
  // Shared bits
  // ---------------------------------------------------------------------------
  const RISK = {
    Critical: { pill: "red", score: "critical", rank: 0 },
    High: { pill: "orange", score: "high", rank: 1 },
    Moderate: { pill: "blue", score: "moderate", rank: 2 },
    Healthy: { pill: "green", score: "healthy", rank: 3 },
    Unknown: { pill: "slate", score: "none", rank: 4 },
  };
  const riskPill = r => `<span class="adm-pill adm-pill--${RISK[r].pill}">${r === "Unknown" ? "N/A" : esc(r)}</span>`;
  const scoreCell = p => `<span class="dr-score dr-score--${RISK[p.risk].score}">${p.score ?? "—"}</span>`;
  const STATUS_PILL = { Active: "mint", Scheduled: "slate", Completed: "slate", Cancelled: "slate" };
  const TYPE_ICON = {
    Video: '<path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    "In-person": '<circle cx="12" cy="7" r="4"/><path d="M5.5 21a6.5 6.5 0 0 1 13 0"/>',
    Tele: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  };
  const icon = (paths, size = 16) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

  function syncDoctor() {
    const d = state.doctor;
    $$("[data-doctor-name]").forEach(el => (el.textContent = d.name));
    $$("[data-doctor-initials]").forEach(el => (el.textContent = initials(d.name)));
    $$("[data-doctor-title]").forEach(el => (el.textContent = d.title));
    $$("[data-doctor-years]").forEach(el => (el.textContent = `${d.yearsExperience}+ years experience`));
    $("#stat-patients").textContent = `${U.fmt(d.totals.patients)}+`;
    $("#stat-consults").textContent = `${U.fmt(d.totals.consultations)}+`;
  }

  function syncUnread() {
    const n = state.threads.reduce((s, t) => s + (t.unread || 0), 0);
    const b = $("#nav-unread");
    b.hidden = n === 0;
    b.textContent = n;
    b.setAttribute("aria-label", `${n} unread`);
  }

  // Patient record drawer ("View EHR")
  function openRecord(p) {
    const rx = state.issued.filter(r => r.patientId === p.id);
    U.openDrawer(p.name, [
      ["Health ID", p.id],
      ["Age / sex", `${p.age} · ${p.sex === "F" ? "Female" : "Male"}`],
      ["Blood group", p.blood],
      ["Health score", p.score ?? "Not available"],
      ["Risk level", p.risk === "Unknown" ? "Not assessed" : p.risk],
      ["Known conditions", p.conditions.join(", ") || "None recorded"],
      ["Current medications", p.meds.join(", ") || "None recorded"],
      ["Last visit", p.lastVisit],
      ["Prescriptions issued today", rx.length ? rx.map(r => `${r.id} (${r.type})`).join(", ") : "None"],
    ], "Full records, vitals and reports need the records API, which isn't connected yet.");
    $("#drawer-actions").innerHTML = `
      <div class="flex gap-2">
        <a href="#chat/${esc(p.id)}" class="adm-btn-outline flex-1 justify-center" data-close-link>Message</a>
        <a href="#prescribe/${esc(p.id)}" class="adm-btn-primary flex-1 justify-center" data-close-link>Prescribe</a>
      </div>`;
    $$("[data-close-link]", $("#drawer-actions")).forEach(a => a.addEventListener("click", () => U.closeDrawer()));
  }

  // ---------------------------------------------------------------------------
  // Priority Queue
  // ---------------------------------------------------------------------------
  const STATUS_RANK = { Active: 0, Scheduled: 1, Completed: 2, Cancelled: 3 };
  const toMinutes = t => { const m = t.match(/(\d+):(\d+)\s*(AM|PM)/i); if (!m) return 0; let h = +m[1] % 12; if (m[3].toUpperCase() === "PM") h += 12; return h * 60 + +m[2]; };

  const queueTable = U.mountTable($("#queue-table"), {
    search: "Search patient, ID or reason…",
    rows: () => state.queue.map(q => ({ ...q, p: patient(q.patientId) })),
    searchText: r => `${r.p.name} ${r.p.id} ${r.reason}`,
    columns: ["Patient", "Health score", "Risk level", "Date & time", "Type", "Status", "Reason", { label: '<span class="block text-right">Action</span>' }],
    segment: { key: "status", options: [["", "All"], ["Active", "Active"], ["Scheduled", "Scheduled"], ["Completed", "Completed"], ["Cancelled", "Cancelled"]] },
    sort: {
      label: "Sort queue",
      options: [["urgency", "Most urgent first"], ["time", "By time"]],
      apply: (rows, by) => [...rows].sort((a, b) => by === "time"
        ? toMinutes(a.time) - toMinutes(b.time)
        : STATUS_RANK[a.status] - STATUS_RANK[b.status] || RISK[a.p.risk].rank - RISK[b.p.risk].rank || toMinutes(a.time) - toMinutes(b.time)),
    },
    pageSize: 8,
    noun: "appointments",
    empty: ["No appointments here", "Nothing matches this status today."],
    rowId: r => r.id,
    rowClass: r => [r.status === "Completed" || r.status === "Cancelled" ? "is-closed" : "", r.p.risk === "Critical" && r.status === "Active" ? "is-critical" : ""].filter(Boolean).join(" "),
    row: r => {
      const closed = r.status === "Completed" || r.status === "Cancelled";
      let action;
      if (r.status === "Active") action = `<a href="#chat/${esc(r.p.id)}" class="adm-btn-primary adm-btn-sm">Open consult</a><button type="button" class="adm-btn-outline adm-btn-sm" data-act="complete">Complete</button>`;
      else if (r.status === "Scheduled") action = `<button type="button" class="adm-btn-outline adm-btn-sm" data-act="complete">Complete</button><button type="button" class="adm-btn-outline adm-btn-sm" data-act="ehr">View EHR</button>`;
      else if (r.status === "Completed") action = `<span class="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand">${svg("checkCircle", 15)}Completed</span><a href="#prescribe/${esc(r.p.id)}" class="adm-link !text-[13px]">Prescribe</a>`;
      else action = `<button type="button" class="adm-btn-outline adm-btn-sm" data-act="details">Details</button>`;
      return `
        <td><p class="font-medium ${closed ? "" : "text-slate-900"}"><span class="${r.status === "Cancelled" ? "dr-strike" : ""}">${esc(r.p.name)}</span></p><p class="text-xs text-slate-400">${esc(r.p.id)}</p></td>
        <td>${scoreCell(r.p)}</td>
        <td>${riskPill(r.p.risk)}</td>
        <td class="whitespace-nowrap"><p>${esc(r.date)}</p><p class="text-xs text-slate-500">${esc(r.time)}</p></td>
        <td><span class="inline-flex items-center gap-1.5 whitespace-nowrap text-slate-600">${icon(TYPE_ICON[r.type], 15)}${esc(r.type)}</span></td>
        <td><span class="adm-pill adm-pill--${STATUS_PILL[r.status]}">${r.status === "Active" ? "● " : ""}${esc(r.status)}</span></td>
        <td class="max-w-[240px] text-slate-600">${esc(r.reason)}</td>
        <td><div class="flex items-center justify-end gap-2 whitespace-nowrap">${action}</div></td>`;
    },
  });

  $("#queue-table").addEventListener("click", e => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const r = queueTable.rowFor(btn);
    const item = state.queue.find(q => q.id === r.id);
    if (btn.dataset.act === "ehr") return openRecord(r.p);
    if (btn.dataset.act === "details") {
      U.openDrawer(`${r.p.name} — cancelled`, [["Health ID", r.p.id], ["Was booked for", `${r.date}, ${r.time} · ${r.type}`], ["Reason", r.reason]], "Rescheduling needs the appointments API, which isn't connected yet.");
      $("#drawer-actions").innerHTML = "";
      return;
    }
    if (btn.dataset.act === "complete") {
      const prev = item.status;
      item.status = "Completed";
      queueTable.render({ flashId: item.id });
      toast("Consultation completed", `${r.p.name} moved to Completed.`, {
        undo: () => { item.status = prev; queueTable.render({ flashId: item.id }); },
      });
    }
  });

  // ---------------------------------------------------------------------------
  // My Patients
  // ---------------------------------------------------------------------------
  const patientsTable = U.mountTable($("#patients-table"), {
    search: "Live search patients…",
    rows: () => state.patients,
    searchText: p => `${p.name} ${p.id} ${p.blood} ${p.conditions.join(" ")}`,
    columns: ["Patient", "Health ID", "Blood group", "Health score", "Risk level", { label: '<span class="block text-right">Action</span>' }],
    selects: [{ key: "risk", label: "Filter by risk", options: [["", "All risk levels"], ["Critical", "Critical"], ["High", "High"], ["Moderate", "Moderate"], ["Healthy", "Healthy"]] }],
    sort: {
      label: "Sort patients",
      options: [["name", "Name A–Z"], ["risk", "Highest risk first"]],
      apply: (rows, by) => [...rows].sort((a, b) => by === "risk" ? RISK[a.risk].rank - RISK[b.risk].rank || a.name.localeCompare(b.name) : a.name.localeCompare(b.name)),
    },
    pageSize: 8,
    noun: "patients",
    row: p => `
      <td><div class="flex items-center gap-3"><span class="dr-avatar dr-avatar--sm" aria-hidden="true">${esc(initials(p.name))}</span>
        <div><p class="font-medium text-slate-900">${esc(p.name)}</p><p class="text-xs text-slate-400">${p.sex}/${p.age}</p></div></div></td>
      <td class="text-slate-500 whitespace-nowrap">${esc(p.id)}</td>
      <td>${esc(p.blood)}</td>
      <td>${scoreCell(p)}</td>
      <td>${riskPill(p.risk)}</td>
      <td><div class="flex justify-end"><button type="button" class="adm-btn-outline adm-btn-sm" data-act="ehr">View EHR</button></div></td>`,
  });
  $("#patients-table").addEventListener("click", e => {
    const btn = e.target.closest("[data-act='ehr']");
    if (btn) openRecord(patientsTable.rowFor(btn));
  });

  // ---------------------------------------------------------------------------
  // Messages
  // ---------------------------------------------------------------------------
  let activeThread = null;
  let pendingFile = null;

  function threadFor(pid, create = false) {
    let t = state.threads.find(x => x.patientId === pid);
    if (!t && create && patient(pid)) { t = { patientId: pid, unread: 0, messages: [] }; state.threads.unshift(t); }
    return t;
  }

  function renderThreadList() {
    const q = $("#thread-search").value.trim().toLowerCase();
    const list = state.threads.filter(t => !q || patient(t.patientId).name.toLowerCase().includes(q) || t.patientId.toLowerCase().includes(q));
    $("#thread-list").innerHTML = list.length ? list.map(t => {
      const p = patient(t.patientId);
      const last = t.messages[t.messages.length - 1];
      return `<li><a href="#chat/${esc(p.id)}" class="dr-thread" ${t.patientId === activeThread ? 'aria-current="true"' : ""}>
          <span class="dr-avatar dr-avatar--lg" aria-hidden="true">${esc(initials(p.name))}</span>
          <span class="flex-1 min-w-0">
            <span class="flex items-baseline justify-between gap-2"><span class="font-medium text-slate-900 truncate">${esc(p.name)}</span><span class="text-[11.5px] shrink-0 ${t.unread ? "text-brand font-semibold" : "text-slate-400"}">${esc(last?.time || "New")}</span></span>
            <span class="flex items-center justify-between gap-2 mt-0.5"><span class="text-[13px] text-slate-500 truncate">${esc(last ? (last.from === "doctor" ? "You: " : "") + (last.text || last.file?.name || "") : "No messages yet")}</span>
            ${t.unread ? `<span class="dr-count !ml-0" aria-label="${t.unread} unread">${t.unread}</span>` : ""}</span>
          </span></a></li>`;
    }).join("") : `<li class="px-5 py-8 text-center text-sm text-slate-500">No conversations match “${esc(q)}”.</li>`;
  }

  function renderThread() {
    const main = $("#chat-main");
    const wrap = $(".dr-chat");
    if (!activeThread) {
      wrap.dataset.pane = "list";
      main.innerHTML = `<div class="flex-1 grid place-items-center p-10 text-center"><div>
        <span class="mx-auto grid place-items-center w-12 h-12 rounded-full bg-brand-light text-brand">${icon('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', 22)}</span>
        <p class="mt-3 font-medium text-slate-800">Select a conversation</p>
        <p class="mt-1 text-sm text-slate-500">Or start one from a patient's record.</p></div></div>`;
      return;
    }
    wrap.dataset.pane = "thread";
    const t = threadFor(activeThread);
    const p = patient(activeThread);
    const consult = state.queue.find(q => q.patientId === p.id && q.status === "Active");
    main.innerHTML = `
      ${consult ? `<div class="dr-banner">${icon('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>', 14)} Consultation in progress · started ${esc(consult.time)}</div>` : ""}
      <div class="flex items-center gap-3 px-4 sm:px-5 py-3 border-b border-slate-100">
        <a href="#chat" class="adm-icon-btn dr-back" aria-label="Back to conversations">${svg("arrowLeft", 18)}</a>
        <span class="dr-avatar dr-avatar--lg" aria-hidden="true">${esc(initials(p.name))}</span>
        <div class="flex-1 min-w-0"><h2 class="font-semibold text-slate-900 truncate">${esc(p.name)}</h2><p class="text-xs text-slate-500 truncate">ID: ${esc(p.id)}</p></div>
        <button type="button" class="adm-icon-btn" data-chat="ehr" aria-label="View ${esc(p.name)}'s record">${svg("report", 18, 1.8)}</button>
        <a href="#prescribe/${esc(p.id)}" class="adm-icon-btn" aria-label="Write a prescription for ${esc(p.name)}">${svg("clipboard", 18, 1.8)}</a>
        <button type="button" class="adm-btn-primary !h-9 !px-3" data-unbuilt="Video consultation" aria-label="Start video call">${icon(TYPE_ICON.Video, 17)}</button>
      </div>
      <div class="dr-messages" id="messages" role="log" aria-label="Messages with ${esc(p.name)}" aria-live="polite">
        ${t.messages.length ? `<span class="dr-day">Today</span>` : `<p class="m-auto text-sm text-slate-500">No messages yet. Say hello to ${esc(p.name.split(" ")[0])}.</p>`}
        ${t.messages.map(msgHTML).join("")}
      </div>
      <div class="dr-pending" id="pending" hidden></div>
      <form class="dr-composer" id="composer" novalidate>
        <input type="file" id="chat-file" class="sr-only" tabindex="-1" accept=".pdf,.jpg,.jpeg,.png">
        <button type="button" class="adm-icon-btn" id="chat-attach" aria-label="Attach a file">${icon('<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>', 18)}</button>
        <label for="chat-input" class="sr-only">Message ${esc(p.name)}</label>
        <textarea id="chat-input" rows="1" placeholder="Type a message…"></textarea>
        <button type="submit" class="adm-btn-primary !h-[42px]" id="chat-send" disabled>Send ${icon('<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>', 15)}</button>
      </form>`;
    pendingFile = null;
    const box = $("#messages");
    box.scrollTop = box.scrollHeight;
    bindComposer(t, p);
  }

  function msgHTML(m) {
    const out = m.from === "doctor";
    return `<div class="dr-msg ${out ? "dr-msg--out" : "dr-msg--in"}">
        ${m.text ? `<p>${esc(m.text)}</p>` : ""}
        ${m.file ? `<a class="dr-attach" href="${m.file.url}" target="_blank" rel="noopener">${svg("report", 14)}${esc(m.file.name)}</a>` : ""}
        <time>${esc(m.time)}${out && m.local ? " · not delivered" : ""}</time></div>`;
  }

  function bindComposer(t, p) {
    const input = $("#chat-input");
    const send = $("#chat-send");
    const canSend = () => { send.disabled = !input.value.trim() && !pendingFile; };
    const grow = () => { input.style.height = "auto"; input.style.height = `${Math.min(input.scrollHeight, 140)}px`; };
    input.addEventListener("input", () => { grow(); canSend(); });
    input.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#composer").requestSubmit(); }
    });
    $("#chat-attach").addEventListener("click", () => $("#chat-file").click());
    $("#chat-file").addEventListener("change", e => {
      const f = e.target.files[0];
      e.target.value = "";
      if (!f) return;
      if (!/\.(pdf|jpe?g|png)$/i.test(f.name)) return toast("File not attached", `"${f.name}" isn't a PDF, JPG or PNG.`, { tone: "danger" });
      if (f.size > 10 * 1024 * 1024) return toast("File not attached", `"${f.name}" is larger than 10 MB.`, { tone: "danger" });
      pendingFile = f;
      const pend = $("#pending");
      pend.hidden = false;
      pend.innerHTML = `<span class="dr-chip">${svg("report", 13)}${esc(f.name)}<button type="button" aria-label="Remove ${esc(f.name)}">${svg("x", 12)}</button></span>`;
      $("button", pend).addEventListener("click", () => { pendingFile = null; pend.hidden = true; canSend(); input.focus(); });
      canSend();
      input.focus();
    });
    $("#composer").addEventListener("submit", e => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text && !pendingFile) return;
      const m = { from: "doctor", text, time: nowTime(), local: true };
      if (pendingFile) m.file = { name: pendingFile.name, url: URL.createObjectURL(pendingFile) };
      t.messages.push(m);
      renderThread();
      renderThreadList();
      $("#chat-input").focus();
      if (!state.toldAboutChat) {
        state.toldAboutChat = true;
        toast("Message saved here only", "Messaging isn't connected yet, so the patient won't receive it.", { tone: "info", ms: 6000 });
      }
    });
    $("[data-chat='ehr']").addEventListener("click", () => openRecord(p));
  }

  $("#thread-search").addEventListener("input", renderThreadList);

  function showChat(pid) {
    if (pid && !patient(pid)) { AppRouter.replace("chat"); pid = null; }
    activeThread = pid ? (threadFor(pid, true), pid) : null;
    if (activeThread) { threadFor(activeThread).unread = 0; syncUnread(); }
    renderThreadList();
    renderThread();
  }

  // ---------------------------------------------------------------------------
  // Prescribe (medical + nutrition)
  // ---------------------------------------------------------------------------
  const blankDraft = () => ({
    type: "medical", patientId: "", diagnosis: "", followUp: "",
    meds: [{ name: "", dose: "", freq: "", duration: "" }],
    labs: [],
    instructions: "",
    meals: [{ meal: "", foods: "", timing: "" }],
    supplements: [],
    notes: "",
  });
  let rx = blankDraft();

  const ROWS = {
    meds: { cls: "dr-row--med", blank: { name: "", dose: "", freq: "", duration: "" }, min: 1, add: "Add medication",
      cols: [["name", "Drug name", "e.g. Atorvastatin", "drugs"], ["dose", "Dose", "e.g. 10 mg"], ["freq", "Frequency", "", "freq"], ["duration", "Duration", "e.g. 30 days"]] },
    labs: { cls: "dr-row--lab", blank: { test: "", notes: "" }, min: 0, add: "Add test",
      cols: [["test", "Test", "e.g. Complete Blood Count", "labs"], ["notes", "Notes (optional)", "e.g. fasting required"]] },
    meals: { cls: "dr-row--meal", blank: { meal: "", foods: "", timing: "" }, min: 1, add: "Add meal",
      cols: [["meal", "Meal", "e.g. Breakfast"], ["foods", "Foods / ingredients", "e.g. Oats with berries"], ["timing", "Portion / timing", "e.g. 1 bowl, 8:00 AM"]] },
    supplements: { cls: "dr-row--supp", blank: { name: "", dosage: "" }, min: 0, add: "Add supplement",
      cols: [["name", "Supplement", "e.g. Vitamin D3"], ["dosage", "Dosage / frequency", "e.g. 2000 IU daily"]] },
  };

  function rowsHTML(key) {
    const def = ROWS[key];
    const list = rx[key];
    const head = list.length ? `<div class="dr-row ${def.cls} dr-row-head" aria-hidden="true">${def.cols.map(c => `<span>${c[1]}</span>`).join("")}<span></span></div>` : "";
    return `${head}${list.map((r, i) => `
      <div class="dr-row ${def.cls}" data-row="${key}" data-i="${i}">
        ${def.cols.map(([k, label, ph, kind]) => {
          const id = `rx-${key}-${i}-${k}`;
          const lbl = `<label class="sr-only dr-row-label" for="${id}">${label}<span class="sr-only"> ${i + 1}</span></label>`;
          if (kind === "freq") return `<div>${lbl}<select id="${id}" class="adm-field" data-k="${key}.${i}.${k}"><option value="">Frequency…</option>${D.frequencies.map(f => `<option ${r[k] === f ? "selected" : ""}>${esc(f)}</option>`).join("")}</select></div>`;
          return `<div>${lbl}<input id="${id}" class="adm-field" data-k="${key}.${i}.${k}" value="${esc(r[k])}" placeholder="${esc(ph)}" ${kind === "labs" ? 'list="dl-labs"' : ""} autocomplete="off"></div>`;
        }).join("")}
        <button type="button" class="dr-del" data-del="${key}" data-i="${i}" aria-label="Remove row ${i + 1}" ${list.length <= def.min ? "disabled" : ""}>${icon('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', 17)}</button>
      </div>`).join("")}
      ${!list.length ? `<p class="text-sm text-slate-500">None added.</p>` : ""}
      <button type="button" class="dr-add" data-addrow="${key}">${svg("plus", 15)}${def.add}</button>`;
  }

  function patientOptions() {
    return [...state.patients].sort((a, b) => a.name.localeCompare(b.name))
      .map(p => `<option value="${esc(p.id)}" ${rx.patientId === p.id ? "selected" : ""}>${esc(p.name)} — ${esc(p.id)}</option>`).join("");
  }

  function patientHint() {
    const p = patient(rx.patientId);
    if (!p) return "";
    return `<p class="mt-2 text-xs text-slate-500">${p.sex === "F" ? "Female" : "Male"}, ${p.age} · ${esc(p.blood)} · ${riskPill(p.risk)}
      ${p.meds.length ? `<span class="block mt-1">Current medications: ${esc(p.meds.join(", "))}</span>` : ""}</p>`;
  }

  function renderRx() {
    const med = rx.type === "medical";
    $$("[data-rx-type]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.rxType === rx.type)));
    $("#rx-title").innerHTML = med ? "Create <span>Prescription</span>" : "Nutrition <span>Prescription</span>";
    $("#rx-body").innerHTML = `
      <datalist id="dl-labs">${D.labTests.map(t => `<option value="${esc(t)}">`).join("")}</datalist>
      <div class="adm-card p-6 sm:p-7">
        <h2 class="dr-section-title">Patient &amp; ${med ? "diagnosis" : "goals"}</h2>
        <div class="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label class="adm-field-label" for="rx-patient">Patient <span class="text-red-600">*</span></label>
            <select id="rx-patient" class="adm-field" data-k="patientId" aria-describedby="err-patient"><option value="">Select a patient…</option>${patientOptions()}</select>
            <p class="adm-field-error" id="err-patient" role="alert"></p>
            <div id="rx-patient-hint">${patientHint()}</div>
          </div>
          <div>
            <label class="adm-field-label" for="rx-diagnosis">${med ? "Diagnosis" : "Dietary goals / diagnosis"} <span class="text-red-600">*</span></label>
            <input id="rx-diagnosis" class="adm-field" data-k="diagnosis" value="${esc(rx.diagnosis)}" placeholder="${med ? "e.g. Dyslipidaemia" : "e.g. Weight management, lower LDL"}" aria-describedby="err-diagnosis">
            <p class="adm-field-error" id="err-diagnosis" role="alert"></p>
          </div>
        </div>
      </div>
      ${med ? `
      <div class="adm-card p-6 sm:p-7"><h2 class="dr-section-title">Medications</h2><div class="dr-rows mt-5" id="rows-meds">${rowsHTML("meds")}</div><p class="adm-field-error" id="err-meds" role="alert"></p></div>
      <div class="adm-card p-6 sm:p-7"><h2 class="dr-section-title">Order lab tests <span class="text-sm font-normal text-slate-500">(optional)</span></h2><div class="dr-rows mt-5" id="rows-labs">${rowsHTML("labs")}</div><p class="adm-field-error" id="err-labs" role="alert"></p></div>
      ` : `
      <div class="adm-card p-6 sm:p-7"><h2 class="dr-section-title">Meal plan</h2><div class="dr-rows mt-5" id="rows-meals">${rowsHTML("meals")}</div><p class="adm-field-error" id="err-meals" role="alert"></p></div>
      <div class="adm-card p-6 sm:p-7"><h2 class="dr-section-title">Supplements <span class="text-sm font-normal text-slate-500">(optional)</span></h2><div class="dr-rows mt-5" id="rows-supplements">${rowsHTML("supplements")}</div><p class="adm-field-error" id="err-supplements" role="alert"></p></div>
      `}
      <div class="adm-card p-6 sm:p-7 grid grid-cols-1 md:grid-cols-[1fr_240px] gap-5">
        <div>
          <label class="adm-field-label" for="rx-notes">${med ? "Instructions for the patient" : "Clinical notes &amp; dietary instructions"}</label>
          <textarea id="rx-notes" class="adm-field" rows="4" data-k="${med ? "instructions" : "notes"}" placeholder="${med ? "e.g. Take after meals. Avoid grapefruit." : "e.g. Limit added sugar; 30 min walk daily."}">${esc(med ? rx.instructions : rx.notes)}</textarea>
        </div>
        <div>
          <label class="adm-field-label" for="rx-follow">Follow-up date</label>
          <input id="rx-follow" type="date" class="adm-field" data-k="followUp" value="${esc(rx.followUp)}" min="${todayISO()}" aria-describedby="err-follow">
          <p class="adm-field-error" id="err-follow" role="alert"></p>
        </div>
      </div>`;
  }

  // Delegated input → draft binding
  $("#rx-body").addEventListener("input", e => setDraft(e.target));
  $("#rx-body").addEventListener("change", e => {
    setDraft(e.target);
    if (e.target.id === "rx-patient") $("#rx-patient-hint").innerHTML = patientHint();
  });
  function setDraft(el) {
    const k = el.dataset.k;
    if (!k) return;
    const parts = k.split(".");
    if (parts.length === 1) rx[k] = el.value;
    else rx[parts[0]][+parts[1]][parts[2]] = el.value;
    if (el.getAttribute("aria-invalid") === "true") {
      el.removeAttribute("aria-invalid");
      const own = el.getAttribute("aria-describedby");
      if (own && own.startsWith("err-")) document.getElementById(own).textContent = "";
      // Clear the section's message once nothing in it is flagged any more.
      const box = el.closest(".adm-card > div, .adm-card");
      const card = el.closest(".adm-card");
      if (box && !box.querySelector("[aria-invalid]")) box.querySelectorAll(".adm-field-error").forEach(m => (m.textContent = ""));
      if (card && !card.querySelector("[aria-invalid]")) card.querySelectorAll(".adm-field-error").forEach(m => (m.textContent = ""));
    }
  }
  $("#rx-body").addEventListener("click", e => {
    const add = e.target.closest("[data-addrow]");
    const del = e.target.closest("[data-del]");
    if (add) {
      const key = add.dataset.addrow;
      rx[key].push({ ...ROWS[key].blank });
      $(`#rows-${key}`).innerHTML = rowsHTML(key);
      const rows = $$(`#rows-${key} [data-row]`);
      $("input, select", rows[rows.length - 1])?.focus();
    }
    if (del && !del.disabled) {
      const key = del.dataset.del;
      rx[key].splice(+del.dataset.i, 1);
      $(`#rows-${key}`).innerHTML = rowsHTML(key);
      $(`#rows-${key} [data-addrow]`).focus();
    }
  });

  $$("[data-rx-type]").forEach(b => b.addEventListener("click", () => { rx.type = b.dataset.rxType; renderRx(); }));
  $("#rx-reset").addEventListener("click", () => {
    const saved = structuredClone(rx);
    rx = { ...blankDraft(), type: saved.type };
    renderRx();
    toast("Form cleared", "", { tone: "info", undo: () => { rx = saved; renderRx(); } });
  });

  function validateRx() {
    const errs = [];
    const fail = (el, errId, msg) => { if (el) el.setAttribute("aria-invalid", "true"); if (errId) $(`#${errId}`).textContent = msg; errs.push(el); };
    $$("#rx-body .adm-field-error").forEach(e => (e.textContent = ""));
    $$("#rx-body [aria-invalid]").forEach(e => e.removeAttribute("aria-invalid"));

    if (!rx.patientId) fail($("#rx-patient"), "err-patient", "Select the patient this is for.");
    if (rx.diagnosis.trim().length < 3) fail($("#rx-diagnosis"), "err-diagnosis", rx.type === "medical" ? "Enter a diagnosis." : "Enter the goal or diagnosis.");

    const checkRows = (key, required, errId, need, emptyMsg) => {
      let complete = 0;
      rx[key].forEach((r, i) => {
        const filled = Object.values(r).some(v => String(v).trim());
        if (!filled) return;
        const missing = need.filter(f => !String(r[f]).trim());
        if (missing.length) missing.forEach(f => fail($(`#rx-${key}-${i}-${f}`), errId, "Complete or remove the highlighted rows."));
        else complete++;
      });
      if (required && !complete && !$(`#${errId}`).textContent) fail($(`#rx-${key}-0-${need[0]}`), errId, emptyMsg);
    };
    if (rx.type === "medical") {
      checkRows("meds", true, "err-meds", ["name", "dose", "freq"], "Add at least one medication with dose and frequency.");
      checkRows("labs", false, "err-labs", ["test"]);
    } else {
      checkRows("meals", true, "err-meals", ["meal", "foods"], "Add at least one meal with foods.");
      checkRows("supplements", false, "err-supplements", ["name", "dosage"]);
    }
    if (rx.followUp && rx.followUp < todayISO()) fail($("#rx-follow"), "err-follow", "Follow-up can't be in the past.");
    if (errs.length) errs.find(Boolean)?.focus();
    return errs.length === 0;
  }

  $("#rx-form").addEventListener("submit", e => {
    e.preventDefault();
    if (!validateRx()) return;
    const clean = (list, key) => list.filter(r => String(r[key]).trim());
    const issued = {
      id: `RX-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      type: rx.type === "medical" ? "Medical" : "Nutrition",
      patientId: rx.patientId,
      issuedAt: new Date(),
      diagnosis: rx.diagnosis.trim(),
      followUp: rx.followUp,
      meds: clean(rx.meds, "name"), labs: clean(rx.labs, "test"), instructions: rx.instructions.trim(),
      meals: clean(rx.meals, "meal"), supplements: clean(rx.supplements, "name"), notes: rx.notes.trim(),
    };
    state.issued.push(issued);
    showIssued(issued);
    rx = { ...blankDraft(), type: rx.type };
  });

  function showIssued(r) {
    const p = patient(r.patientId);
    const d = state.doctor;
    const table = (head, rows) => `<table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(c => `<tr>${c.map(v => `<td>${esc(v || "—")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    $("#rx-form").hidden = true;
    $("[data-rx-type]").closest(".adm-segment").hidden = true;
    const done = $("#rx-done");
    done.hidden = false;
    done.innerHTML = `
      <div class="adm-card p-6 sm:p-8 mt-6 dr-rx-doc" aria-labelledby="rx-doc-title">
        <div class="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div><p class="font-semibold text-slate-900">${esc(d.name)}</p><p class="text-sm text-slate-500">${esc(d.qualification)} · Reg. ${esc(d.license)}</p></div>
          <div class="text-right"><p class="adm-label-caps">${esc(r.type)} prescription</p><p class="font-mono text-sm font-semibold text-brand" id="rx-doc-title">${esc(r.id)}</p>
          <p class="text-xs text-slate-500">${r.issuedAt.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p></div>
        </div>
        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 text-sm">
          <div><dt class="text-xs text-slate-500">Patient</dt><dd class="font-medium">${esc(p.name)} · ${p.sex}/${p.age} · ${esc(p.id)}</dd></div>
          <div><dt class="text-xs text-slate-500">${r.type === "Medical" ? "Diagnosis" : "Goals / diagnosis"}</dt><dd class="font-medium">${esc(r.diagnosis)}</dd></div>
        </dl>
        <div class="space-y-5">
          ${r.type === "Medical"
            ? `${table(["Medication", "Dose", "Frequency", "Duration"], r.meds.map(m => [m.name, m.dose, m.freq, m.duration]))}
               ${r.labs.length ? `<div><p class="adm-label-caps mb-2">Lab tests ordered</p>${table(["Test", "Notes"], r.labs.map(l => [l.test, l.notes]))}</div>` : ""}`
            : `${table(["Meal", "Foods", "Portion / timing"], r.meals.map(m => [m.meal, m.foods, m.timing]))}
               ${r.supplements.length ? `<div><p class="adm-label-caps mb-2">Supplements</p>${table(["Supplement", "Dosage"], r.supplements.map(s => [s.name, s.dosage]))}</div>` : ""}`}
          ${(r.instructions || r.notes) ? `<div><p class="adm-label-caps mb-1">Instructions</p><p class="text-sm text-slate-700 whitespace-pre-line">${esc(r.instructions || r.notes)}</p></div>` : ""}
          <p class="text-sm"><span class="text-slate-500">Follow-up:</span> <span class="font-medium">${r.followUp ? fmtDate(r.followUp) : "Not scheduled"}</span></p>
        </div>
      </div>
      <p class="max-w-[760px] mx-auto mt-4 text-xs text-slate-500" data-noprint>This prescription is saved in this browser only. It isn't sent to the patient or a pharmacy until the prescriptions API is connected.</p>
      <div class="max-w-[760px] mx-auto mt-4 flex flex-col sm:flex-row gap-3 sm:justify-end" data-noprint>
        <button type="button" class="adm-btn-outline justify-center" id="rx-new">New prescription</button>
        <a href="#chat/${esc(p.id)}" class="adm-btn-outline justify-center">Message ${esc(p.name.split(" ")[0])}</a>
        <button type="button" class="adm-btn-primary justify-center" id="rx-print">${svg("printer", 15)}Print</button>
      </div>`;
    $("#rx-print").addEventListener("click", () => window.print());
    $("#rx-new").addEventListener("click", () => openPrescribe(null));
    toast("Prescription issued", `${r.id} for ${p.name}.`);
    window.scrollTo(0, 0);
    $("#rx-doc-title").setAttribute("tabindex", "-1");
    $("#rx-doc-title").focus({ preventScroll: true });
  }

  function openPrescribe(pid) {
    $("#rx-form").hidden = false;
    $("#rx-done").hidden = true;
    $("[data-rx-type]").closest(".adm-segment").hidden = false;
    if (pid && patient(pid)) rx.patientId = pid;
    renderRx();
  }

  // ---------------------------------------------------------------------------
  // Profile
  // ---------------------------------------------------------------------------
  let profileDraft = null;

  function renderProfile() {
    const d = profileDraft;
    $("#profile-form").innerHTML = `
      <fieldset>
        <legend class="flex items-center gap-2 text-sm font-semibold text-slate-800">${svg("users", 16)} Personal details</legend>
        <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div><label class="adm-field-label" for="pf-name">Full name</label><input id="pf-name" class="adm-field" data-p="name" value="${esc(d.name)}" autocomplete="name"><p class="adm-field-error" id="err-pf-name" role="alert"></p></div>
          <div><label class="adm-field-label" for="pf-qual">Qualification / degree</label><input id="pf-qual" class="adm-field" data-p="qualification" value="${esc(d.qualification)}"><p class="adm-field-error" id="err-pf-qual" role="alert"></p></div>
        </div>
      </fieldset>

      <fieldset class="mt-8 pt-8 border-t border-slate-100">
        <legend class="flex items-center gap-2 text-sm font-semibold text-slate-800">${svg("stethoscope", 16)} Professional details</legend>
        <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div><label class="adm-field-label" for="pf-spec">Specialization</label><select id="pf-spec" class="adm-field" data-p="specialization">${D.specializations.map(s => `<option ${s === d.specialization ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div>
          <div><label class="adm-field-label" for="pf-license">License number</label><input id="pf-license" class="adm-field !bg-slate-50 !text-slate-500" value="${esc(d.license)}" readonly aria-describedby="pf-license-hint">
            <p class="mt-1.5 text-xs text-slate-500" id="pf-license-hint">Changing your license needs re-verification. <a class="adm-link !text-xs" href="mailto:support@prevntiv.com">Contact support</a></p></div>
          <div><label class="adm-field-label" for="pf-fee">In-person consultation fee</label>
            <div class="dr-prefix"><span aria-hidden="true">₹</span><input id="pf-fee" class="adm-field" data-p="fee" inputmode="numeric" value="${esc(d.fee)}" aria-describedby="err-pf-fee"></div><p class="adm-field-error" id="err-pf-fee" role="alert"></p></div>
          <div><label class="adm-field-label" for="pf-title">Title shown to patients</label><input id="pf-title" class="adm-field" data-p="title" value="${esc(d.title)}"></div>
        </div>

        <div class="mt-6 flex items-center justify-between"><p class="adm-field-label !mb-0">Experience</p><button type="button" class="dr-add !mt-0" id="pf-add-exp">${svg("plus", 15)}Add experience</button></div>
        <div class="mt-3 space-y-3" id="pf-exp">${d.experience.map((x, i) => `
          <div class="dr-exp" data-exp="${i}">
            <div><label class="adm-field-label" for="pf-x${i}-role">Role / title</label><input id="pf-x${i}-role" class="adm-field" data-x="${i}.role" value="${esc(x.role)}"></div>
            <div><label class="adm-field-label" for="pf-x${i}-place">Institution</label><input id="pf-x${i}-place" class="adm-field" data-x="${i}.place" value="${esc(x.place)}"></div>
            <div><label class="adm-field-label" for="pf-x${i}-from">Start year</label><input id="pf-x${i}-from" class="adm-field" data-x="${i}.from" inputmode="numeric" maxlength="4" value="${esc(x.from)}" placeholder="YYYY"></div>
            <div><label class="adm-field-label" for="pf-x${i}-to">End year</label><input id="pf-x${i}-to" class="adm-field" data-x="${i}.to" value="${esc(x.to)}" placeholder="YYYY or Present" list="dl-present"></div>
            <button type="button" class="dr-del self-end" data-del-exp="${i}" aria-label="Remove experience ${i + 1}">${icon('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', 17)}</button>
          </div>`).join("") || '<p class="text-sm text-slate-500">No experience added.</p>'}</div>
        <datalist id="dl-present"><option value="Present"></datalist>
        <p class="adm-field-error" id="err-pf-exp" role="alert"></p>
      </fieldset>

      <fieldset class="mt-8 pt-8 border-t border-slate-100">
        <legend class="flex items-center gap-2 text-sm font-semibold text-slate-800">${svg("clipboard", 16)} Contact information</legend>
        <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div><label class="adm-field-label" for="pf-mobile">Mobile number</label><div class="dr-prefix"><span aria-hidden="true">+91</span><input id="pf-mobile" class="adm-field" data-p="mobile" inputmode="numeric" value="${esc(d.mobile)}" autocomplete="tel-national"></div><p class="adm-field-error" id="err-pf-mobile" role="alert"></p></div>
          <div><label class="adm-field-label" for="pf-email">Email address</label><input id="pf-email" type="email" class="adm-field" data-p="email" value="${esc(d.email)}" autocomplete="email"><p class="adm-field-error" id="err-pf-email" role="alert"></p></div>
        </div>
      </fieldset>

      <fieldset class="mt-8 pt-8 border-t border-slate-100">
        <legend class="flex items-center gap-2 text-sm font-semibold text-slate-800">${svg("report", 16)} Professional biography</legend>
        <label class="sr-only" for="pf-bio">Biography</label>
        <textarea id="pf-bio" class="adm-field mt-4" rows="5" data-p="bio" maxlength="600" aria-describedby="pf-bio-count">${esc(d.bio)}</textarea>
        <p class="mt-1.5 text-xs text-slate-500 text-right" id="pf-bio-count">${d.bio.length}/600</p>
      </fieldset>

      <div class="mt-8 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
        <button type="button" class="adm-btn-outline justify-center" id="pf-discard" disabled>Discard changes</button>
        <button type="submit" class="adm-btn-primary justify-center" id="pf-save" disabled>Save changes</button>
      </div>
      <p class="mt-3 text-xs text-slate-500 sm:text-right">Changes stay in this browser until the profile API is connected.</p>`;
    syncDirty();
  }

  const isDirty = () => JSON.stringify(profileDraft) !== JSON.stringify(pick(state.doctor));
  const pick = d => ({ name: d.name, qualification: d.qualification, specialization: d.specialization, license: d.license, fee: String(d.fee), title: d.title, mobile: d.mobile, email: d.email, bio: d.bio, experience: structuredClone(d.experience) });
  function syncDirty() {
    const dirty = isDirty();
    $("#pf-save").disabled = !dirty;
    $("#pf-discard").disabled = !dirty;
  }

  $("#profile-form").addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.p) profileDraft[el.dataset.p] = el.value;
    if (el.dataset.x) { const [i, k] = el.dataset.x.split("."); profileDraft.experience[+i][k] = el.value; }
    if (el.id === "pf-bio") $("#pf-bio-count").textContent = `${el.value.length}/600`;
    if (el.getAttribute("aria-invalid") === "true") el.removeAttribute("aria-invalid");
    syncDirty();
  });
  $("#profile-form").addEventListener("change", e => { if (e.target.dataset.p) { profileDraft[e.target.dataset.p] = e.target.value; syncDirty(); } });
  $("#profile-form").addEventListener("click", e => {
    if (e.target.closest("#pf-add-exp")) {
      profileDraft.experience.push({ role: "", place: "", from: "", to: "" });
      renderProfile();
      $(`#pf-x${profileDraft.experience.length - 1}-role`).focus();
    }
    const del = e.target.closest("[data-del-exp]");
    if (del) { profileDraft.experience.splice(+del.dataset.delExp, 1); renderProfile(); $("#pf-add-exp").focus(); }
    if (e.target.closest("#pf-discard")) { profileDraft = pick(state.doctor); renderProfile(); toast("Changes discarded", "", { tone: "info", ms: 2500 }); }
  });

  $("#profile-form").addEventListener("submit", e => {
    e.preventDefault();
    const d = profileDraft;
    const errs = [];
    const set = (id, msg) => { const el = $(`#${id}`); const er = $(`#err-${id}`); if (er) er.textContent = msg || ""; if (msg) { el.setAttribute("aria-invalid", "true"); errs.push(el); } };
    set("pf-name", d.name.trim().length < 3 ? "Enter your full name." : "");
    set("pf-qual", d.qualification.trim() ? "" : "Enter your qualification.");
    set("pf-fee", /^\d{1,6}$/.test(String(d.fee).trim()) ? "" : "Enter the fee in whole rupees.");
    set("pf-mobile", /^[6-9]\d{9}$/.test(String(d.mobile).replace(/\s/g, "")) ? "" : "Enter a 10-digit Indian mobile number.");
    set("pf-email", /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim()) ? "" : "Enter a valid email address.");
    const year = new Date().getFullYear();
    let expMsg = "";
    d.experience.forEach((x, i) => {
      const bad = [];
      if (!x.role.trim()) bad.push("role");
      if (!x.place.trim()) bad.push("place");
      const from = +x.from;
      if (!/^\d{4}$/.test(x.from) || from < 1950 || from > year) bad.push("from");
      const present = /^present$/i.test(x.to.trim());
      if (!present && (!/^\d{4}$/.test(x.to) || +x.to < from || +x.to > year)) bad.push("to");
      bad.forEach(k => { const el = $(`#pf-x${i}-${k}`); el.setAttribute("aria-invalid", "true"); errs.push(el); });
      if (bad.length) expMsg = `Check the highlighted experience fields. Years run 1950–${year}, and the end year can be "Present".`;
    });
    $("#err-pf-exp").textContent = expMsg;
    if (errs.length) { errs[0].focus(); return; }

    Object.assign(state.doctor, {
      name: d.name.trim(), qualification: d.qualification.trim(), specialization: d.specialization, title: d.title.trim(),
      fee: Number(d.fee), mobile: String(d.mobile).replace(/\s/g, ""), email: d.email.trim(), bio: d.bio.trim(),
      experience: d.experience.map(x => ({ ...x, to: /^present$/i.test(x.to.trim()) ? "Present" : x.to })),
    });
    profileDraft = pick(state.doctor);
    syncDoctor();
    renderProfile();
    toast("Profile saved", "Saved in this browser only. The profile API isn't connected yet.");
  });

  // ---------------------------------------------------------------------------
  // Router
  // ---------------------------------------------------------------------------
  const TITLES = { queue: "Priority Queue", patients: "My Patients", chat: "Messages", prescribe: "Prescribe", profile: "Profile" };

  // Paths: /doctor (queue), /doctor/patients, /doctor/messages[/<id>], /doctor/prescribe[/<id>], /doctor/profile
  const router = AppRouter.init({
    base: "/doctor",
    segments: Object.keys(TITLES),
    toPath: r => (r === "queue" ? "" : r.replace(/^chat(?=\/|$)/, "messages")),
    fromPath: p => (p ? p.replace(/^messages(?=\/|$)/, "chat") : "queue"),
    owns: rest => !AppRouter.isAccessPath(rest),
  });

  function route() {
    const [view0, arg] = router.current().split("/");
    const view = TITLES[view0] ? view0 : "queue";
    if (view !== view0) router.replace("queue");

    $$("[data-view]").forEach(s => (s.hidden = s.dataset.view !== view));
    $$(".adm-nav-link[data-nav]").forEach(a => {
      const on = a.dataset.nav === view;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    $(".dr-me").classList.toggle("is-active", view === "profile");
    document.title = `Prevntiv | ${TITLES[view]} · Doctor`;
    U.closeDrawer();

    if (view === "queue") queueTable.render();
    if (view === "patients") patientsTable.render();
    if (view === "chat") showChat(arg ? decodeURIComponent(arg) : null);
    if (view === "prescribe") openPrescribe(arg ? decodeURIComponent(arg) : null);
    if (view === "profile") { profileDraft = pick(state.doctor); renderProfile(); }

    window.scrollTo(0, 0);
    const h = $(`[data-view="${view}"] h1`);
    if (h && !first) h.focus({ preventScroll: true });
    first = false;
  }
  let first = true;

  U.bindDrawer();
  U.bindUnbuilt();
  syncDoctor();
  syncUnread();
  router.onChange(route);
  route();
})();
