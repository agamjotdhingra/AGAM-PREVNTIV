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
  const K = window.Kit;
  const SIM_NOW = 10 * 60 + 5;   // the sample day's clock: 10:05 AM on 26 June 2026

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
    $$("[data-unread-inline]").forEach(x => { x.hidden = n === 0; x.textContent = n; });
    notes?.sync();
  }

  // Patient record drawer ("View EHR")
  const scoreTrend = p => {
    if (p.score == null) return [];
    const seed = p.id.split("").reduce((x, c) => x + c.charCodeAt(0), 0);
    const drift = p.risk === "Critical" || p.risk === "High" ? -2.4 : 1.2;
    return Array.from({ length: 6 }, (_, i) => Math.max(10, Math.min(99, Math.round(p.score - drift * (5 - i) + ((seed * (i + 3)) % 7) - 3)))).map((v, i, a) => (i === a.length - 1 ? p.score : v));
  };
  const scoreColor = s => (s == null ? "#94A3B8" : s >= 80 ? "#029C6B" : s >= 60 ? "#D97706" : "#B91C1C");
  function openRecord(p) {
    const rx = state.issued.filter(r => r.patientId === p.id);
    const trend = scoreTrend(p);
    const next = state.queue.find(q => q.patientId === p.id && (q.status === "Scheduled" || q.status === "Active"));
    K.panel(p.name, `
      <div class="flex items-center gap-4">
        ${K.ring(p.score ?? 0, { size: 76, stroke: 8, color: scoreColor(p.score), label: p.score ?? "—", font: 20 })}
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">${riskPill(p.risk)}<span class="adm-mono-pill">${esc(p.id)}</span></div>
          <p class="mt-2 text-[12.5px] text-slate-600">${p.age} · ${p.sex === "F" ? "Female" : "Male"} · ${esc(p.blood)} · last visit ${esc(p.lastVisit)}</p>
          ${next ? `<p class="mt-1 text-[12.5px] font-semibold text-brand">${next.status === "Active" ? "In consultation now" : `Next: today ${esc(next.time)} · ${esc(next.type)}`}</p>` : ""}
        </div>
      </div>
      ${trend.length ? `<div class="mt-5 rounded-2xl border border-slate-100 bg-slate-50/60 p-4"><div class="flex items-center justify-between"><p class="kit-micro">Health score · 6 months</p><span class="kit-delta ${trend[5] - trend[0] >= 0 ? "kit-delta--up" : "kit-delta--down"}">${trend[5] - trend[0] >= 0 ? "▲" : "▼"} ${Math.abs(trend[5] - trend[0])} pts</span></div><div class="mt-2">${K.spark(trend, { w: 330, h: 56, color: scoreColor(p.score) })}</div><div class="flex justify-between text-[10.5px] text-slate-400 mt-1"><span>Jan</span><span>Jun</span></div></div>` : '<p class="mt-5 text-sm text-slate-500 rounded-xl bg-slate-50 p-3">No health score yet — the patient has not synced vitals or completed onboarding.</p>'}
      <p class="kit-micro mt-6 mb-2">Known conditions</p>
      <div class="kit-tags">${p.conditions.length ? p.conditions.map(c => `<span class="kit-tag">${esc(c)}</span>`).join("") : '<span class="text-sm text-slate-500">None recorded</span>'}</div>
      <p class="kit-micro mt-5 mb-2">Current medications</p>
      <div class="kit-tags">${p.meds.length ? p.meds.map(m => `<span class="kit-tag">${svg("pill", 12)} ${esc(m)}</span>`).join("") : '<span class="text-sm text-slate-500">None recorded</span>'}</div>
      ${rx.length ? `<p class="kit-micro mt-5 mb-2">Issued today</p><div class="kit-tags">${rx.map(r => `<span class="kit-tag !bg-emerald-50 !text-emerald-700">${esc(r.id)} · ${esc(r.type)}</span>`).join("")}</div>` : ""}
      <p class="mt-6 text-[11.5px] text-slate-400">Full records, vitals and reports need the records API, which isn't connected yet.</p>`,
      `<div class="flex gap-2">
        <a href="#chat/${esc(p.id)}" class="adm-btn-outline flex-1 justify-center" data-close-link>Message</a>
        <a href="#prescribe/${esc(p.id)}" class="adm-btn-primary flex-1 justify-center" data-close-link>Prescribe</a>
      </div>`);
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
    onRender: (_, st) => renderQueueExtras(st),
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

  function renderQueueExtras(st = { segment: "" }) {
    const rows = state.queue.map(q => ({ ...q, p: patient(q.patientId) }));
    const by = s => rows.filter(r => r.status === s);
    const done = by("Completed").length, live = rows.length - by("Cancelled").length;
    const next = by("Scheduled").sort((a, b) => toMinutes(a.time) - toMinutes(b.time))[0];
    const active = by("Active")[0];
    const critical = rows.filter(r => r.p.risk === "Critical" && r.status !== "Completed" && r.status !== "Cancelled");
    const unread = state.threads.reduce((x, t) => x + (t.unread || 0), 0);
    const mins = next ? toMinutes(next.time) - SIM_NOW : 0;
    $("#queue-stats").innerHTML = [
      K.stat({ label: "Today's consults", value: `${done}`, unit: `/ ${live} done`, tone: "hero", icon: "calendar", sub: `${by("Scheduled").length} scheduled · ${by("Cancelled").length} cancelled`, action: "q-", pressed: st.segment === "" }),
      K.stat({ label: "In consultation", value: active ? esc(active.p.name.split(" ")[0]) : "—", icon: "video", iconTone: "red", sub: active ? `${esc(active.type)} since ${esc(active.time)}` : "No active consult", href: active ? `#chat/${active.p.id}` : undefined, tone: active && active.p.risk === "Critical" ? "alert" : "" }),
      K.stat({ label: "Next up", value: next ? esc(next.time) : "—", icon: "clock", iconTone: "blue", sub: next ? `${esc(next.p.name)} · ${mins > 0 ? `in ${mins} min` : "now"}` : "Nothing else today", action: next ? `next-${next.id}` : undefined }),
      K.stat({ label: "Critical today", value: critical.length, icon: "alert", iconTone: "red", sub: critical.map(r => esc(r.p.name.split(" ")[0])).join(", ") || "None", action: "q-Active", pressed: st.segment === "Active" }),
      K.stat({ label: "Unread messages", value: unread, icon: "message", iconTone: "violet", sub: unread ? `From ${state.threads.filter(t => t.unread).map(t => esc(patient(t.patientId).name.split(" ")[0])).join(", ")}` : "Inbox clear", href: "#chat" }),
    ].join("");

    const color = { Active: "#DC2626", Scheduled: "#029C6B", Completed: "#94A3B8", Cancelled: "#E2E8F0" };
    const pos = m => ((m - 480) / 420) * 100;
    $("#timeline").innerHTML = rows.sort((a, b) => toMinutes(a.time) - toMinutes(b.time)).map(r => `
      <button type="button" class="kit-tl-item" data-tl="${r.id}" style="left:${pos(toMinutes(r.time))}%;width:calc(${(30 / 420) * 100}% - 4px);background:${color[r.status]};${r.status === "Cancelled" ? "color:#64748B;text-decoration:line-through;" : ""}" title="${esc(r.time)} · ${esc(r.p.name)} · ${esc(r.status)}" aria-label="${esc(r.time)}, ${esc(r.p.name)}, ${esc(r.status)}">${esc(r.p.name.split(" ")[0])}</button>`).join("") +
      `<span class="kit-tl-now" style="left:${pos(SIM_NOW)}%" aria-hidden="true"></span>`;

    const pending = rows.filter(r => r.status === "Scheduled" || r.status === "Active").sort((a, b) => RISK[a.p.risk].rank - RISK[b.p.risk].rank);
    const top = pending[0];
    const ref = patient("PRV-331-29N");
    K.insight($("#dr-si"), {
      storeKey: "doctor",
      title: "Prevntiv SI · Clinical Intelligence",
      subtitle: "Synthesised from today's queue, records and messages",
      summary: `You have <strong>${live - done} consultations</strong> left today. ${top ? `<strong>${esc(top.p.name)}</strong> (${esc(top.p.risk.toLowerCase())}, score ${top.p.score ?? "n/a"}) is the highest priority — ${esc(top.reason.toLowerCase())}.` : ""} ${critical.length > 1 ? `${critical.length} critical patients are on today's list.` : ""} ${unread ? `${unread} patient message${unread === 1 ? " is" : "s are"} waiting.` : ""}`,
      cards: [
        top ? { title: `${top.p.name.split(" ")[0]}: ${top.status === "Active" ? "in consult" : `at ${top.time}`}`, tag: top.p.risk, tone: top.p.risk === "Critical" ? "red" : "amber",
          body: `${esc(top.reason)}. ${top.p.conditions.length ? `History: ${top.p.conditions.map(esc).join(", ")}.` : ""} Consider Troponin I and an ECG.`,
          action: { label: "Order tests", run: () => { router.go(`prescribe/${top.p.id}`); rx.labs = [{ test: "Troponin I", notes: "Urgent" }, { test: "ECG", notes: "" }]; renderRx(); } } } : null,
        ref ? { title: `${ref.name.split(" ")[0]}: post-CABG fever`, tag: "Watch", tone: "amber", body: `On ${ref.meds.map(esc).join(" + ")}. Fever after CABG can signal a wound or sternal infection — check the incision and inflammatory markers.`, action: { label: "View record", run: () => openRecord(ref) } } : null,
        { title: "Patient messages", tag: unread ? `${unread} unread` : "Clear", tone: unread ? "violet" : "mint", body: unread ? state.threads.filter(t => t.unread).map(t => `${esc(patient(t.patientId).name)}: “${esc(t.messages[t.messages.length - 1].text.slice(0, 60))}…”`).join("<br>") : "No unread messages.", action: { label: "Open inbox", href: unread ? `#chat/${state.threads.find(t => t.unread)?.patientId || ""}` : "#chat" } },
      ].filter(Boolean),
      chips: [
        { label: "Show only critical patients", run: () => { router.go("patients"); patientsTable.set({ selects: { risk: "Critical" } }); } },
        { label: "Who is due for follow-up?", run: () => { router.go("patients"); setTimeout(() => $("#followups").scrollIntoView({ behavior: "smooth", block: "center" }), 50); } },
        { label: "Start a nutrition plan", run: () => { router.go("prescribe"); rx.type = "nutrition"; renderRx(); } },
      ],
    });
  }

  $("#queue-stats").addEventListener("click", e => {
    const b = e.target.closest("[data-stat]");
    if (!b) return;
    const v = b.dataset.stat;
    if (v.startsWith("q-")) queueTable.set({ segment: v.slice(2) });
    if (v.startsWith("next-")) { const r = state.queue.find(q => q.id === v.slice(5)); if (r) openRecord(patient(r.patientId)); }
  });
  $("#timeline").addEventListener("click", e => {
    const b = e.target.closest("[data-tl]");
    if (!b) return;
    const r = state.queue.find(q => q.id === b.dataset.tl);
    if (r.status === "Active") router.go(`chat/${r.patientId}`);
    else openRecord(patient(r.patientId));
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
    onRender: (_, st) => renderPatientExtras(st),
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

  function daysSince(d) { return d === "—" ? 999 : Math.round((new Date(2026, 5, 26) - new Date(d)) / 864e5); }
  function renderPatientExtras(st = { selects: {} }) {
    const ps = state.patients;
    const by = r => ps.filter(p => p.risk === r).length;
    const scored = ps.filter(p => p.score != null);
    const avg = Math.round(scored.reduce((x, p) => x + p.score, 0) / scored.length);
    $("#patients-sub").textContent = `Patients with recent activity — ${ps.length} of your ${U.fmt(state.doctor.totals.patients)}+. Search and filters cover this list.`;
    $("#patients-stats").innerHTML = [
      K.stat({ label: "My patients", value: ps.length, icon: "users", tone: "hero", sub: `Avg health score ${avg}`, action: "risk-", pressed: !st.selects.risk }),
      K.stat({ label: "Critical", value: by("Critical"), icon: "alert", iconTone: "red", tone: "alert", sub: "Review this week", action: "risk-Critical", pressed: st.selects.risk === "Critical" }),
      K.stat({ label: "High risk", value: by("High"), icon: "trendDown", iconTone: "amber", sub: "Monitor closely", action: "risk-High", pressed: st.selects.risk === "High" }),
      K.stat({ label: "Moderate", value: by("Moderate"), icon: "activity", iconTone: "blue", sub: "Stable with care", action: "risk-Moderate", pressed: st.selects.risk === "Moderate" }),
      K.stat({ label: "Healthy", value: by("Healthy"), icon: "checkCircle", sub: "Routine follow-up", action: "risk-Healthy", pressed: st.selects.risk === "Healthy" }),
    ].join("");
    const bands = [["< 40", 0, 39, "#B91C1C"], ["40–59", 40, 59, "#F97316"], ["60–79", 60, 79, "#F59E0B"], ["80+", 80, 100, "#029C6B"]];
    K.bars($("#score-dist"), {
      labels: bands.map(b => b[0]), height: 170, ariaLabel: "Patients per health-score band",
      series: [{ name: "Patients", color: "#029C6B", values: bands.map(([, lo, hi]) => scored.filter(p => p.score >= lo && p.score <= hi).length) }],
      onClick: i => { const [, lo, hi] = bands[i]; const names = scored.filter(p => p.score >= lo && p.score <= hi); K.panel(`Score ${bands[i][0]}`, `<div class="kit-list">${names.map(p => `<button type="button" class="kit-list-item" data-band-p="${esc(p.id)}"><span class="dr-avatar dr-avatar--sm">${esc(initials(p.name))}</span><span class="flex-1 min-w-0"><span class="block text-[13px] font-semibold">${esc(p.name)}</span><span class="block text-[11.5px] text-slate-500">${esc(p.conditions.join(", ") || "No conditions")}</span></span><span class="font-bold tabular-nums" style="color:${scoreColor(p.score)}">${p.score}</span></button>`).join("") || '<p class="text-sm text-slate-500">No patients in this band.</p>'}</div>`); $("#drawer-body").onclick = e => { const b = e.target.closest("[data-band-p]"); if (b) openRecord(patient(b.dataset.bandP)); }; },
    });
    const due = ps.filter(p => (p.risk === "Critical" || p.risk === "High" || p.risk === "Moderate") && daysSince(p.lastVisit) >= 7).sort((a, b) => RISK[a.risk].rank - RISK[b.risk].rank || daysSince(b.lastVisit) - daysSince(a.lastVisit));
    $("#followups").innerHTML = due.length ? due.slice(0, 5).map(p => `
      <div class="kit-list-item"><span class="dr-avatar dr-avatar--sm">${esc(initials(p.name))}</span>
        <div class="min-w-0 flex-1"><p class="text-[13px] font-semibold text-slate-900">${esc(p.name)} ${riskPill(p.risk)}</p><p class="text-[11.5px] text-slate-500 mt-0.5">Last visit ${esc(p.lastVisit)} · ${daysSince(p.lastVisit)} days ago</p></div>
        <a href="#chat/${esc(p.id)}" class="adm-btn-outline adm-btn-sm">Message</a></div>`).join("") : '<p class="py-6 text-center text-sm text-slate-500">Everyone higher-risk was seen this week.</p>';
  }
  $("#patients-stats").addEventListener("click", e => { const b = e.target.closest("[data-stat]"); if (b) patientsTable.set({ q: "", selects: { risk: b.dataset.stat.slice(5) } }); });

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
        <button type="button" class="adm-btn-primary !h-9 !px-3" data-chat="video" aria-label="Start video call with ${esc(p.name)}">${icon(TYPE_ICON.Video, 17)}</button>
      </div>
      <div class="dr-messages" id="messages" role="log" aria-label="Messages with ${esc(p.name)}" aria-live="polite">
        ${t.messages.length ? `<span class="dr-day">Today</span>` : `<p class="m-auto text-sm text-slate-500">No messages yet. Say hello to ${esc(p.name.split(" ")[0])}.</p>`}
        ${t.messages.map(msgHTML).join("")}
      </div>
      <div class="flex gap-2 overflow-x-auto px-4 pt-3 bg-white border-t border-slate-100" id="quick-replies" aria-label="Quick replies">${QUICK.map((q, i) => `<button type="button" class="kit-chip shrink-0" data-quick="${i}">${esc(q)}</button>`).join("")}</div>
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

  const QUICK = ["Please share your latest BP and pulse readings.", "Your recent reports look stable.", "Let's book a follow-up next week.", "Take your medicines after meals.", "Please get the tests done this week."];

  function startCall(p, t) {
    let secs = 0, muted = false, cam = true;
    const m = K.modal({ label: `Video consultation with ${p.name}`, onClose: () => end(false) });
    m.el.className = "kit-call";
    m.el.innerHTML = `
      <div class="kit-call-stage">
        <div class="absolute top-4 left-4 flex items-center gap-2 text-sm"><span class="w-2 h-2 rounded-full bg-red-500"></span><span class="font-semibold">${esc(p.name)}</span><span class="text-white/60" data-call-time>Connecting…</span></div>
        <div class="absolute top-4 right-4 text-xs text-white/60">${esc(p.id)} · score ${p.score ?? "—"}</div>
        <div class="text-center"><div class="kit-call-avatar mx-auto">${esc(initials(p.name))}</div><p class="mt-6 text-white/70 text-sm" data-call-state>Starting call preview…</p></div>
        <div class="kit-call-self" data-self>${esc(initials(state.doctor.name))} · You</div>
      </div>
      <div class="kit-call-bar">
        <button type="button" class="kit-call-btn" data-call="mic" aria-pressed="false" aria-label="Mute microphone">${svg("mic", 20, 1.8)}</button>
        <button type="button" class="kit-call-btn" data-call="cam" aria-pressed="false" aria-label="Turn camera off">${svg("video", 20, 1.8)}</button>
        <button type="button" class="kit-call-btn" data-call="rx" aria-label="Write a prescription after the call">${svg("clipboard", 20, 1.8)}</button>
        <button type="button" class="kit-call-btn kit-call-btn--end" data-call="end" aria-label="End call">${svg("phoneOff", 22, 1.8)}</button>
      </div>`;
    const timeEl = $("[data-call-time]", m.el), stateEl = $("[data-call-state]", m.el);
    const connect = setTimeout(() => { stateEl.textContent = "Call preview — the video service isn't connected yet, so no audio or video is sent."; }, 1400);
    const tick = setInterval(() => { secs++; if (secs > 1) timeEl.textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`; }, 1000);
    let ended = false;
    function end(close = true, thenRx = false) {
      if (ended) return;
      ended = true;
      clearInterval(tick); clearTimeout(connect);
      if (close) m.close();
      const dur = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
      t.messages.push({ from: "doctor", text: `Video consultation ended · ${dur}`, time: nowTime(), local: true });
      if (activeThread === p.id) { renderThread(); renderThreadList(); }
      toast("Call ended", `${dur} with ${p.name}. Logged in the conversation.`, { tone: "info" });
      if (thenRx) router.go(`prescribe/${p.id}`);
    }
    m.el.addEventListener("click", e => {
      const b = e.target.closest("[data-call]");
      if (!b) return;
      const k = b.dataset.call;
      if (k === "mic") { muted = !muted; b.setAttribute("aria-pressed", String(muted)); b.setAttribute("aria-label", muted ? "Unmute microphone" : "Mute microphone"); }
      if (k === "cam") { cam = !cam; b.setAttribute("aria-pressed", String(!cam)); $("[data-self]", m.el).style.opacity = cam ? 1 : .35; b.setAttribute("aria-label", cam ? "Turn camera off" : "Turn camera on"); }
      if (k === "end") end(true);
      if (k === "rx") end(true, true);
    });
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
    $("[data-chat='video']").addEventListener("click", () => startCall(p, t));
    $("#quick-replies").addEventListener("click", e => {
      const q = e.target.closest("[data-quick]");
      if (!q) return;
      input.value = input.value.trim() ? `${input.value.trim()} ${QUICK[+q.dataset.quick]}` : QUICK[+q.dataset.quick];
      grow(); canSend(); input.focus();
    });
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
      <div id="rx-safety"></div>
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
    renderSafety();
  }

  // Live safety check: duplicates and known interactions against the patient's current medicines.
  const INTERACTIONS = [
    [["aspirin", "clopidogrel"], "Dual antiplatelet therapy raises bleeding risk. Consider gastric protection (PPI).", "amber"],
    [["aspirin", "apixaban"], "Anticoagulant with antiplatelet: major bleeding risk.", "red"],
    [["clopidogrel", "apixaban"], "Anticoagulant with antiplatelet: major bleeding risk.", "red"],
    [["atorvastatin", "clarithromycin"], "Clarithromycin raises statin levels: myopathy risk.", "red"],
    [["rosuvastatin", "gemfibrozil"], "Raised statin exposure: myopathy risk.", "red"],
    [["metoprolol", "verapamil"], "Additive slowing of heart rate and AV conduction.", "red"],
    [["amlodipine", "simvastatin"], "Limit simvastatin to 20 mg daily with amlodipine.", "amber"],
    [["telmisartan", "spironolactone"], "Hyperkalaemia risk: monitor potassium.", "amber"],
    [["levothyroxine", "calcium"], "Calcium reduces levothyroxine absorption: separate doses by 4 hours.", "amber"],
    [["metformin", "contrast"], "Hold metformin around iodinated contrast.", "amber"],
  ];
  function renderSafety() {
    const box = $("#rx-safety");
    if (!box) return;
    const p = patient(rx.patientId);
    if (!p || rx.type !== "medical") { box.innerHTML = ""; return; }
    const word = s => String(s).trim().toLowerCase().split(/\s+/)[0];
    const current = p.meds.map(word);
    const added = rx.meds.map(m => word(m.name)).filter(Boolean);
    const all = [...new Set([...current, ...added])];
    const issues = [];
    added.forEach(a => { if (current.includes(a)) issues.push(["amber", `${a[0].toUpperCase() + a.slice(1)} is already in ${p.name.split(" ")[0]}'s current medicines.`]); });
    INTERACTIONS.forEach(([pair, msg, tone]) => { if (pair.every(x => all.includes(x)) && pair.some(x => added.includes(x))) issues.push([tone, `${pair.map(x => x[0].toUpperCase() + x.slice(1)).join(" + ")}: ${msg}`]); });
    box.innerHTML = `<div class="adm-card p-6 sm:p-7 ${issues.some(i => i[0] === "red") ? "!border-red-200" : issues.length ? "!border-amber-200" : ""}">
      <div class="flex flex-wrap items-center justify-between gap-3"><h2 class="dr-section-title flex items-center gap-2">${svg("shield", 16)} Safety check</h2>
        <span class="kit-badge kit-badge--${issues.some(i => i[0] === "red") ? "red" : issues.length ? "amber" : "mint"}">${issues.length ? `${issues.length} to review` : added.length ? "No issues found" : "Add medicines to check"}</span></div>
      <div class="mt-4 grid sm:grid-cols-2 gap-4">
        <div><p class="kit-micro mb-2">Currently taking</p><div class="kit-tags">${p.meds.length ? p.meds.map(m => `<span class="kit-tag">${esc(m)}</span>`).join("") : '<span class="text-sm text-slate-500">No current medicines</span>'}</div></div>
        <div><p class="kit-micro mb-2">Conditions</p><div class="kit-tags">${p.conditions.length ? p.conditions.map(c => `<span class="kit-tag">${esc(c)}</span>`).join("") : '<span class="text-sm text-slate-500">None recorded</span>'}</div></div>
      </div>
      ${issues.length ? `<ul class="mt-4 space-y-2">${issues.map(([t, m]) => `<li class="flex items-start gap-2 rounded-xl px-3 py-2.5 text-[13px] ${t === "red" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-800"}">${svg("alert", 15)}<span>${esc(m)}</span></li>`).join("")}</ul>` : ""}
    </div>`;
  }

  // Delegated input → draft binding
  $("#rx-body").addEventListener("input", e => { setDraft(e.target); if (e.target.dataset.k?.startsWith("meds.")) renderSafety(); });
  $("#rx-body").addEventListener("change", e => {
    setDraft(e.target);
    if (e.target.id === "rx-patient") $("#rx-patient-hint").innerHTML = patientHint();
    renderSafety();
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

  function renderProfileAside() {
    const d = state.doctor;
    const checks = [
      ["Professional bio (120+ characters)", d.bio.trim().length >= 120],
      ["At least two experience entries", d.experience.length >= 2],
      ["Consultation fee set", Number(d.fee) > 0],
      ["Verified licence", !!d.license],
      ["Professional title shown to patients", d.title.trim().length > 3],
    ];
    const pct = Math.round((checks.filter(c => c[1]).length / checks.length) * 100);
    $("#profile-complete").innerHTML = `
      <div class="flex items-center gap-3">${K.ring(pct, { size: 52, stroke: 6, font: 12 })}<div><p class="text-[13px] font-bold text-slate-900">Profile strength</p><p class="text-[11.5px] text-slate-500">Complete profiles get more bookings.</p></div></div>
      <ul class="mt-3 space-y-1.5">${checks.map(([l, ok]) => `<li class="flex items-center gap-2 text-[12px] ${ok ? "text-slate-500" : "text-slate-800 font-medium"}"><span class="${ok ? "text-brand" : "text-slate-300"}">${svg(ok ? "checkCircle" : "plus", 13)}</span>${l}</li>`).join("")}</ul>`;
    const m = d.monthly;
    $("#practice-stats").innerHTML = `
      <div class="flex items-center justify-between"><p class="text-[13px] font-bold text-slate-900">Practice · 6 months</p><span class="kit-delta kit-delta--up">▲ ${Math.round(((m[5] - m[4]) / m[4]) * 100)}%</span></div>
      <div class="mt-2" id="practice-chart"></div>
      <div class="grid grid-cols-2 gap-2 mt-3">
        <div class="rounded-xl bg-slate-50 p-2.5"><p class="text-lg font-bold">${d.rating} <span class="text-amber-500">★</span></p><p class="text-[10.5px] text-slate-500">${d.reviews} reviews</p></div>
        <div class="rounded-xl bg-slate-50 p-2.5"><p class="text-lg font-bold">${d.replyMinutes} min</p><p class="text-[10.5px] text-slate-500">Median reply</p></div>
      </div>`;
    K.bars($("#practice-chart"), { labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"], height: 130, highlight: 5, series: [{ name: "Consultations", color: "#029C6B", values: m }], ariaLabel: "Consultations per month" });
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
    renderProfileAside();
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
    if (view === "profile") { profileDraft = pick(state.doctor); renderProfile(); renderProfileAside(); }

    window.scrollTo(0, 0);
    const h = $(`[data-view="${view}"] h1`);
    if (h && !first) h.focus({ preventScroll: true });
    first = false;
  }
  let first = true;

  // Notifications · help · palette
  const noteItems = [
    { id: "crit", icon: "alert", tone: "red", title: "<strong>Ananya Sharma</strong> (critical) is waiting in an active video consult", time: "Started 9:30 AM", read: false, href: "#chat/PRV-982-44X" },
    { id: "msg", icon: "message", tone: "violet", title: "<strong>Priya Sharma</strong> sent 2 new messages about evening tiredness", time: "10:42 AM", read: false, href: "#chat/PRV-882-901" },
    { id: "lab", icon: "flask", tone: "green", title: "HbA1c report uploaded for <strong>Amit Patel</strong> by Apollo Diagnostics", time: "Yesterday", read: true, href: "#chat/PRV-102-445" },
    { id: "fu", icon: "calendar", tone: "amber", title: "<strong>Arjun Menon</strong> is due an INR review today at 12:30 PM", time: "Yesterday", read: true, run: () => openRecord(patient("PRV-640-13D")) },
  ];
  var notes = K.notifications($("#dr-notes"), { items: () => noteItems });
  K.help($("#dr-help"), {
    title: "Doctor portal help",
    guide: [{ label: "Queue", href: "#queue" }, { label: "Patients", href: "#patients" }, { label: "Messages", href: "#chat" }, { label: "Prescribe", href: "#prescribe" }],
    topics: [
      { q: "How is the queue ordered?", a: "Active consults first, then by the patient's clinical risk (critical → healthy), then by appointment time. Switch to “By time” in the sort menu for a chronological view." },
      { q: "What does the safety check look at?", a: "Medicines you add are compared with the patient's current medicines for duplicates and a set of common high-risk interactions. It supports, not replaces, clinical judgement." },
      { q: "Do patients receive my messages?", a: "Not yet — messaging isn't connected, so messages stay in this browser. Video calls are a preview of the consult experience." },
      { q: "How do I start a video consultation?", a: "Open the patient's conversation in Messages and press the green camera button. Ending the call logs its duration in the conversation." },
    ],
  });
  K.palette({
    placeholder: "Search patients, screens and actions…",
    items: () => [
      ...[["Priority queue", "#queue", "activity"], ["My patients", "#patients", "users"], ["Messages", "#chat", "message"], ["New prescription", "#prescribe", "clipboard"], ["My profile", "#profile", "settings"]].map(([label, href, icon]) => ({ group: "Go to", label, href, icon })),
      ...state.patients.map(p => ({ group: "Patients", label: p.name, hint: `${p.risk === "Unknown" ? "Not assessed" : p.risk} · ${p.id}`, icon: "users", keywords: p.conditions.join(" "), run: () => openRecord(p) })),
      ...state.patients.map(p => ({ group: "Message", label: `Message ${p.name}`, icon: "message", href: `#chat/${p.id}` })),
      ...state.patients.map(p => ({ group: "Prescribe", label: `Prescribe for ${p.name}`, icon: "clipboard", href: `#prescribe/${p.id}` })),
    ],
  });
  $$("[data-today]").forEach(e => { e.textContent = "26 June 2026"; });

  U.bindDrawer();
  U.bindUnbuilt();
  syncDoctor();
  syncUnread();
  router.onChange(route);
  route();
})();
