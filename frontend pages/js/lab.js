/**
 * Prevntiv — Lab Admin controller (lab.html)
 * Routes: /lab · /lab/search · /lab/upload/<patientId> · /lab/reports[/critical] · /lab/settings
 *
 * Flow: Search patient (or pick from the worklist / recent patients) → Upload (patient locked, test prefilled
 * from the worklist) → Submit → report appears in All Reports and on the dashboard; the sample leaves the worklist.
 * Files stay in the browser (object URLs); there is no lab API yet.
 */
(() => {
  "use strict";

  const L = window.LAB_DATA;
  const { $, $$, fmt, esc, svg, toast, openDrawer, closeDrawer, mountTable, downloadCsv } = window.AdminUI;
  const K = window.Kit;

  const MAX_BYTES = 10 * 1024 * 1024;
  const ACCEPTED = ["application/pdf", "image/jpeg", "image/png"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const state = { uploaded: [], file: null, worklist: L.worklist.map(w => ({ ...w })), notified: new Set(), prefill: null };
  const patientById = id => L.patients.find(p => p.id === id);
  const parseLongDate = s => { const [d, m, y] = s.split(" "); return new Date(Number(y), MONTHS.indexOf(m), Number(d)).getTime(); };
  // The sample data's "today" (26 June 2026) so new reports sit alongside the rest of the timeline.
  const todayLong = () => L.today;
  const allReports = () => [...state.uploaded, ...L.reports];
  const statusBadge = s => `<span class="adm-status adm-status--${s === "Critical" ? "critical" : "normal"}">${esc(s)}</span>`;
  const categoryPill = c => `<span class="adm-pill adm-pill--slate">${esc(c)}</span>`;
  const riskTone = { Low: "green", Medium: "amber", High: "red" };
  const CAT_COLOR = { Hematology: "#029C6B", Biochemistry: "#6366F1", Radiology: "#0EA5E9", Pathology: "#F59E0B", Cardiology: "#F43F5E", Endocrinology: "#8B5CF6" };
  const LS = () => ({ tatTarget: L.turnaroundTarget, autoNotify: true, autoFlag: true, hb: 8, k: 6, plt: 50, ...K.prefs.get("lab.settings", {}) });

  function seeded(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // Daily publishing for the last 30 days (sample reports on their real dates are always included).
  function dailyVolume() {
    const rnd = seeded(77);
    const out = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(2026, 5, 26 - i);
      const label = `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
      const long = `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
      const weekend = d.getDay() === 0;
      const sample = allReports().filter(r => r.date === long);
      const critical = sample.filter(r => r.status === "Critical").length + (i > 7 ? Math.round(rnd() * 1.6) : 0);
      const normal = Math.round((weekend ? 18 : 34) + rnd() * 14);
      out.push({ label, long, normal, critical, sample });
    }
    // Reports published today in this session land on the last day.
    return out;
  }

  // =====================================================================
  // DASHBOARD
  // =====================================================================
  let volRange = "14";
  function renderDashboard() {
    $("[data-last-updated]").textContent = L.lastUpdated;
    $$("[data-lab-name]").forEach(e => { e.textContent = L.lab.name; });
    const published = L.totals.published + state.uploaded.length;
    const critical = L.totals.critical + state.uploaded.filter(r => r.status === "Critical").length;
    const critWeek = allReports().filter(r => r.status === "Critical" && parseLongDate(r.date) >= parseLongDate(L.today) - 6 * 864e5);
    const vol = dailyVolume();
    const wk = vol.slice(-7), prev = vol.slice(-14, -7);
    const tot = arr => arr.reduce((s, d) => s + d.normal + d.critical, 0);
    const wkDelta = Math.round(((tot(wk) - tot(prev)) / tot(prev)) * 100);
    const tatAvg = Object.values(L.turnaround).reduce((a, b) => a + b, 0) / Object.keys(L.turnaround).length;
    const breaching = state.worklist.filter(w => w.collectedHoursAgo / w.slaHours >= 0.75).length;
    const unNotified = allReports().filter(r => r.status === "Critical" && !state.notified.has(r.id));

    $("#lab-stats").innerHTML = [
      K.stat({ label: "Reports published", value: fmt(published), tone: "hero", icon: "report", sub: `${fmt(tot(wk))} in the last 7 days`, spark: vol.slice(-14).map(d => d.normal + d.critical), delta: { value: wkDelta, title: "Last 7 days vs previous 7" } }),
      K.stat({ label: "Critical this week", value: fmt(critWeek.length), icon: "alert", iconTone: "red", tone: "alert", sub: `${fmt(critical)} all time · ${unNotified.length ? `${unNotified.length} not escalated` : "all escalated"}`, href: "#reports/critical", spark: vol.slice(-14).map(d => d.critical) }),
      K.stat({ label: "Patients served", value: fmt(L.totals.patientsServed), icon: "users", iconTone: "blue", sub: "Unique ABHA IDs", href: "#search" }),
      K.stat({ label: "Avg turnaround", value: tatAvg.toFixed(1), unit: "hrs", icon: "clock", iconTone: "violet", sub: `Last 30 days · target ${LS().tatTarget} hrs` }),
      K.stat({ label: "Samples pending", value: state.worklist.length, icon: "flask", iconTone: "amber", sub: breaching ? `${breaching} close to deadline` : "All within turnaround", action: "worklist", tone: breaching ? "alert" : "" }),
    ].join("");

    renderInsights(vol, unNotified);
    drawVolume(vol);

    const counts = { ...L.byType };
    state.uploaded.forEach(r => { counts[r.category] = (counts[r.category] || 0) + 1; });
    K.donut($("#type-donut"), {
      size: 150, centerLabel: "Reports",
      items: Object.entries(counts).map(([k, v]) => ({ label: k, value: v, color: CAT_COLOR[k] || "#94A3B8", id: k })),
      onClick: it => { router.go("reports"); reportsTable?.set({ segment: it.id }); },
    });

    renderWorklist();

    const target = LS().tatTarget;
    $("#tat-target").textContent = `Target ≤ ${target} h`;
    $("#tat-bars").innerHTML = K.hbars(Object.entries(L.turnaround).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({
      label: k, id: k, value: v, color: v > target ? "#DC2626" : v > target * 0.75 ? "#F59E0B" : "#029C6B", display: `${v} h`,
    })), { max: Math.max(target, ...Object.values(L.turnaround)) * 1.05, clickable: true, attr: "data-tat" });

    const recent = allReports().sort((a, b) => parseLongDate(b.date) - parseLongDate(a.date)).slice(0, 5);
    $("#recent-body").innerHTML = recent.map(r => `
      <tr class="adm-row-link ${r.status === "Critical" ? "is-critical" : ""}" data-report="${esc(r.id)}">
        <td><button type="button" class="text-left group" aria-label="Open ${esc(r.name)}, ${esc(r.id)}"><span class="block font-semibold text-slate-900 group-hover:text-brand group-hover:underline underline-offset-2">${esc(r.name)}</span><span class="block text-[11px] text-slate-400 mt-0.5">ID: ${esc(r.id)}</span></button></td>
        <td class="text-slate-700">${esc(patientById(r.patientId)?.name || "—")}</td>
        <td>${categoryPill(r.category)}</td>
        <td class="whitespace-nowrap">${esc(r.date)}</td>
        <td>${statusBadge(r.status)}</td>
      </tr>`).join("");
  }

  function renderInsights(vol, unNotified) {
    const byPatient = {};
    allReports().filter(r => r.status === "Critical").forEach(r => { (byPatient[r.patientId] ||= []).push(r); });
    const repeat = Object.entries(byPatient).filter(([, list]) => list.length > 1).map(([id, list]) => ({ p: patientById(id), list }));
    const slow = Object.entries(L.turnaround).filter(([, v]) => v > LS().tatTarget);
    const urgent = state.worklist.filter(w => w.priority === "Urgent").sort((a, b) => (b.collectedHoursAgo / b.slaHours) - (a.collectedHoursAgo / a.slaHours));
    const last2 = vol.slice(-2).reduce((s, d) => s + d.critical, 0);
    K.insight($("#lab-si"), {
      storeKey: "lab",
      title: "Prevntiv SI · Lab Intelligence",
      subtitle: "Synthesised from published reports, samples and turnaround",
      summary: `<strong>${last2} critical results</strong> were published in the last 48 hours. ${repeat.length ? `<strong>${esc(repeat[0].p.name)}</strong> has ${repeat[0].list.length} critical reports (${repeat[0].list.map(r => esc(r.name)).join(", ")}) and should be escalated to the treating physician.` : ""} ${urgent.length ? `${urgent.length} urgent sample${urgent.length === 1 ? " is" : "s are"} in the worklist; ${esc(urgent[0].test)} for ${esc(patientById(urgent[0].patientId).name)} is closest to its ${urgent[0].slaHours}-hour deadline.` : ""}`,
      cards: [
        { title: "Physician escalation", tag: unNotified.length ? `${unNotified.length} pending` : "Done", tone: unNotified.length ? "red" : "mint",
          body: unNotified.length ? `${unNotified.length} critical report${unNotified.length === 1 ? " hasn't" : "s haven't"} been sent to a treating physician yet.` : "Every critical report has been escalated.",
          action: unNotified.length ? { label: "Escalate all", run: () => notify(unNotified.map(r => r.id)) } : { label: "View critical reports", href: "#reports/critical" } },
        { title: "Repeat critical patient", tag: repeat.length ? "Escalate" : "None", tone: repeat.length ? "amber" : "mint",
          body: repeat.length ? `${esc(repeat[0].p.name)} (${esc(repeat[0].p.id)}) · ${repeat[0].list.length} critical results this week.` : "No patient has more than one critical report.",
          action: repeat.length ? { label: `Review ${repeat[0].p.name.split(" ")[0]}'s reports`, run: () => { router.go("reports"); reportsTable.set({ q: repeat[0].p.name }); } } : null },
        { title: "Turnaround risk", tag: slow.length ? `${slow.length} over target` : "On target", tone: slow.length ? "amber" : "mint",
          body: slow.length ? `${slow.map(([k, v]) => `${k} (${v} h)`).join(", ")} ${slow.length === 1 ? "runs" : "run"} above the ${LS().tatTarget}-hour target.` : `All categories publish within ${LS().tatTarget} hours.`,
          action: { label: "Open the worklist", run: () => focusWorklist() } },
      ],
      chips: [
        { label: "Which samples are due next?", run: () => focusWorklist() },
        { label: "Show this week's critical reports", href: "#reports/critical" },
        { label: "Find a patient", href: "#search" },
      ],
    });
  }

  function drawVolume(vol = dailyVolume()) {
    const v = vol.slice(-Number(volRange));
    K.bars($("#vol-chart"), {
      labels: v.map(d => d.label), stacked: true, height: 220, highlight: v.length - 1, ariaLabel: "Reports published per day",
      series: [{ name: "Normal", color: "#A7F3D0", values: v.map(d => d.normal) }, { name: "Critical", color: "#DC2626", values: v.map(d => d.critical) }],
      onClick: i => openDay(v[i]),
    });
  }

  function openDay(d) {
    K.panel(`Published on ${d.label}`, `
      <div class="grid grid-cols-3 gap-3">
        <div class="rounded-xl bg-slate-50 p-3"><p class="kit-micro">Total</p><p class="text-2xl font-bold tabular-nums">${d.normal + d.critical}</p></div>
        <div class="rounded-xl bg-emerald-50 p-3"><p class="kit-micro">Normal</p><p class="text-2xl font-bold tabular-nums text-brand">${d.normal}</p></div>
        <div class="rounded-xl bg-red-50 p-3"><p class="kit-micro">Critical</p><p class="text-2xl font-bold tabular-nums text-red-700">${d.critical}</p></div>
      </div>
      <p class="kit-micro mt-6 mb-2">Reports in this workspace</p>
      ${d.sample.length ? `<div class="kit-list">${d.sample.map(r => `<button type="button" class="kit-list-item" data-day-report="${esc(r.id)}"><span class="adm-feed-icon ${r.status === "Critical" ? "tone-red" : "tone-green"}">${svg("report", 15)}</span><span class="min-w-0 flex-1"><span class="block text-[13px] font-semibold text-slate-800">${esc(r.name)}</span><span class="block text-[11.5px] text-slate-500">${esc(patientById(r.patientId)?.name || "")} · ${esc(r.category)}</span></span>${statusBadge(r.status)}</button>`).join("")}</div>`
        : '<p class="text-sm text-slate-500">The individual reports for this day are archived in the lab records system, which isn\'t connected yet. Daily totals come from the publishing log.</p>'}`);
    $("#drawer-body").onclick = e => { const b = e.target.closest("[data-day-report]"); if (b) openReport(b.dataset.dayReport); };
  }

  // Scroll to the worklist and pulse its card so the jump is obvious.
  function focusWorklist() {
    const card = $("#worklist").closest(".adm-card");
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.remove("kit-flash");
    void card.offsetWidth;
    card.classList.add("kit-flash");
  }

  function renderWorklist() {
    const list = [...state.worklist].sort((a, b) => (b.collectedHoursAgo / b.slaHours) - (a.collectedHoursAgo / a.slaHours));
    $("#work-count").textContent = `${list.length} pending`;
    $("#worklist").innerHTML = list.length ? list.map(w => {
      const p = patientById(w.patientId);
      const pct = Math.min(100, (w.collectedHoursAgo / w.slaHours) * 100);
      const left = Math.max(0, w.slaHours - w.collectedHoursAgo);
      const tone = pct >= 75 ? "#DC2626" : pct >= 50 ? "#F59E0B" : "#029C6B";
      return `<div class="kit-list-item">
        <span class="adm-feed-icon" style="background:${CAT_COLOR[w.category]}1A;color:${CAT_COLOR[w.category]}">${svg("flask", 15, 1.8)}</span>
        <div class="min-w-0 flex-1">
          <p class="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-slate-900">${esc(w.test)} ${w.priority === "Urgent" ? '<span class="kit-badge kit-badge--red">Urgent</span>' : ""}</p>
          <p class="text-[11.5px] text-slate-500 mt-0.5">${esc(p.name)} · ${esc(w.id)} · collected ${w.collectedHoursAgo} h ago</p>
          <div class="flex items-center gap-2 mt-2"><div class="kit-progress flex-1"><i style="width:${pct}%;background:${tone}"></i></div><span class="text-[11px] font-semibold tabular-nums" style="color:${tone}">${left ? `${left} h left` : "Overdue"}</span></div>
        </div>
        <button type="button" class="adm-btn-primary adm-btn-sm shrink-0" data-work-upload="${esc(w.id)}">${svg("upload", 13)} Report</button>
      </div>`;
    }).join("") : '<p class="py-8 text-center text-sm text-slate-500">All samples have been reported. Nice work.</p>';
  }

  // =====================================================================
  // SEARCH PATIENT
  // =====================================================================
  function findPatients(q) {
    const norm = q.trim().toUpperCase().replace(/\s+/g, "");
    const digits = q.replace(/\D/g, "");
    if (!norm) return [];
    return L.patients.filter(p => {
      const id = p.id.toUpperCase();
      const mobile = p.mobile.replace(/\D/g, "");
      return id === norm || id.replace(/-/g, "") === norm.replace(/-/g, "") ||
        (digits.length >= 10 && mobile.endsWith(digits.slice(-10))) ||
        (norm.length >= 3 && p.name.toUpperCase().replace(/\s+/g, "").includes(norm));
    });
  }

  function renderSearchResult(q) {
    const out = $("#search-result");
    const input = $("#patient-query");
    if (!q.trim()) {
      input.setAttribute("aria-invalid", "true");
      out.innerHTML = '<p class="adm-field-error !mt-0">Enter a Health ID or mobile number to search.</p>';
      return;
    }
    input.removeAttribute("aria-invalid");
    const found = findPatients(q);
    if (!found.length) {
      out.innerHTML = `<div class="rounded-xl border border-dashed border-slate-300 px-5 py-8 text-center">
        <p class="text-sm font-medium text-slate-800">No patient found for “${esc(q.trim())}”</p>
        <p class="mt-1 text-xs text-slate-500">Check the Health ID (format PRE-0000-A) or the 10-digit mobile number.</p></div>`;
      return;
    }
    out.innerHTML = found.map(p => {
      const reps = allReports().filter(r => r.patientId === p.id);
      return `
      <article class="rounded-xl border border-slate-200 p-5 ${found.length > 1 ? "mb-3" : ""}">
        <div class="flex items-start justify-between gap-3">
          <div><h2 class="text-lg font-bold text-slate-900">${esc(p.name)}</h2><p class="text-xs text-slate-400 mt-0.5">${esc(p.id)}</p></div>
          <span class="adm-pill adm-pill--${riskTone[p.risk]}"><span class="w-1.5 h-1.5 rounded-full bg-current"></span>${esc(p.risk)} Risk</span>
        </div>
        <dl class="grid grid-cols-2 gap-x-6 gap-y-4 mt-5 pb-5 border-b border-slate-100">
          <div><dt class="text-xs text-slate-500">Age / Gender</dt><dd class="mt-0.5 text-sm font-semibold text-slate-900">${p.age} / ${esc(p.gender)}</dd></div>
          <div><dt class="text-xs text-slate-500">Blood Group</dt><dd class="mt-0.5 text-sm font-semibold text-slate-900">${esc(p.blood)}</dd></div>
          <div><dt class="text-xs text-slate-500">Mobile</dt><dd class="mt-0.5 text-sm font-semibold text-slate-900">${esc(p.mobile)}</dd></div>
          <div><dt class="text-xs text-slate-500">Reports here</dt><dd class="mt-0.5 text-sm font-semibold text-slate-900">${reps.length} · ${reps.filter(r => r.status === "Critical").length} critical</dd></div>
        </dl>
        <div class="grid sm:grid-cols-2 gap-2 mt-5">
          <button type="button" class="adm-btn-outline !h-11" data-patient-reports="${esc(p.name)}">View reports</button>
          <a href="#upload/${encodeURIComponent(p.id)}" class="adm-btn-primary !h-11">Proceed to Upload Report ${svg("arrowRight", 15, 2.2)}</a>
        </div>
      </article>`;
    }).join("");
  }

  let recentFilter = "all";
  function renderRecentPatients() {
    if (!$("#recent-filter").childElementCount) {
      $("#recent-filter").innerHTML = K.segHTML([["all", "All"], ["High", "High risk"], ["pending", "Sample pending"]], recentFilter, "Filter patients");
      K.segmented($("#recent-filter .adm-segment"), v => { recentFilter = v; renderRecentPatients(); });
    }
    const list = L.patients.filter(p => recentFilter === "all" || (recentFilter === "pending" ? state.worklist.some(w => w.patientId === p.id) : p.risk === recentFilter));
    $("#recent-patients").innerHTML = list.length ? list.map(p => {
      const reps = allReports().filter(r => r.patientId === p.id);
      const crit = reps.filter(r => r.status === "Critical").length;
      const pend = state.worklist.filter(w => w.patientId === p.id).length;
      return `<li class="adm-card adm-card--link p-5 flex flex-col gap-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3"><span class="adm-avatar !w-10 !h-10 !rounded-xl bg-emerald-50 text-emerald-700">${window.AdminUI.initials(p.name)}</span><div><p class="font-semibold text-slate-900">${esc(p.name)}</p><p class="text-[11.5px] text-slate-400">${esc(p.id)} · ${p.age}${p.gender[0]}</p></div></div>
          <span class="kit-badge kit-badge--${p.risk === "High" ? "red" : p.risk === "Medium" ? "amber" : "mint"}">${esc(p.risk)}</span>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="rounded-lg bg-slate-50 py-2"><p class="text-base font-bold tabular-nums">${reps.length}</p><p class="text-[10.5px] text-slate-500">Reports</p></div>
          <div class="rounded-lg ${crit ? "bg-red-50" : "bg-slate-50"} py-2"><p class="text-base font-bold tabular-nums ${crit ? "text-red-700" : ""}">${crit}</p><p class="text-[10.5px] text-slate-500">Critical</p></div>
          <div class="rounded-lg ${pend ? "bg-amber-50" : "bg-slate-50"} py-2"><p class="text-base font-bold tabular-nums ${pend ? "text-amber-700" : ""}">${pend}</p><p class="text-[10.5px] text-slate-500">Pending</p></div>
        </div>
        <div class="flex gap-2 mt-auto"><button type="button" class="adm-btn-outline adm-btn-sm flex-1" data-patient-reports="${esc(p.name)}">Reports</button><a href="#upload/${encodeURIComponent(p.id)}" class="adm-btn-primary adm-btn-sm flex-1">${svg("upload", 13)} Upload</a></div>
      </li>`;
    }).join("") : '<li class="adm-empty-inline col-span-full !mt-0">No patients match this filter.</li>';
  }

  // =====================================================================
  // UPLOAD
  // =====================================================================
  let uploadPatient = null;
  function renderUpload(id) {
    const p = patientById(decodeURIComponent(id || ""));
    if (!p) {
      toast("Search for a patient first", "Reports are always attached to a verified patient record.", { tone: "info", ms: 3600 });
      router.replace("search");
      queueMicrotask(route);
      return false;
    }
    uploadPatient = p;
    const form = $("#upload-form");
    form.reset();
    $$("[aria-invalid]", form).forEach(el => el.removeAttribute("aria-invalid"));
    $$(".adm-field-error", form).forEach(el => { el.textContent = ""; });
    $("#up-patient").value = `${p.name} (${p.id})`;
    $("#up-category").innerHTML = `<option value="">Select Category</option>${L.categories.map(c => `<option>${esc(c)}</option>`).join("")}`;
    const pre = state.prefill?.patientId === p.id ? state.prefill : null;
    if (pre) { $("#up-name").value = pre.test; $("#up-category").value = pre.category; }
    setFile(null);
    syncAutoFlag();
    const s = LS();
    $("#up-limits").textContent = `Critical limits (Lab settings): Hb < ${s.hb} g/dL · K⁺ > ${s.k} mmol/L · platelets < ${s.plt}×10³/µL${s.autoFlag ? " · auto-flag on" : ""}.`;
    renderUploadContext(p, pre);
    return true;
  }

  function renderUploadContext(p, pre) {
    const reps = allReports().filter(r => r.patientId === p.id).sort((a, b) => parseLongDate(b.date) - parseLongDate(a.date));
    const pend = state.worklist.filter(w => w.patientId === p.id);
    $("#upload-context").innerHTML = `
      <article class="adm-card p-6">
        <div class="flex items-center gap-3"><span class="adm-avatar !w-11 !h-11 !rounded-xl bg-emerald-50 text-emerald-700">${window.AdminUI.initials(p.name)}</span>
          <div class="min-w-0"><p class="font-bold text-slate-900">${esc(p.name)}</p><p class="text-xs text-slate-500">${p.age} · ${esc(p.gender)} · ${esc(p.blood)}</p></div>
          <span class="kit-badge kit-badge--${p.risk === "High" ? "red" : p.risk === "Medium" ? "amber" : "mint"} ml-auto">${esc(p.risk)} risk</span></div>
        ${pre ? `<p class="mt-4 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2.5 text-[12.5px] text-emerald-800">${svg("flask", 13)} Reporting sample <strong>${esc(pre.id)}</strong> · ${esc(pre.test)}. The form is prefilled.</p>` : ""}
        ${pend.length && !pre ? `<div class="mt-4"><p class="kit-micro mb-2">Samples awaiting report</p><div class="flex flex-wrap gap-2">${pend.map(w => `<button type="button" class="kit-chip" data-use-sample="${esc(w.id)}">${svg("flask", 12)}${esc(w.test)}</button>`).join("")}</div></div>` : ""}
      </article>
      <article class="adm-card p-6">
        <div class="kit-section-title"><h2>Report <span>History</span></h2><span class="kit-muted">${reps.length} report${reps.length === 1 ? "" : "s"}</span></div>
        ${reps.length ? `<div class="kit-list mt-3">${reps.slice(0, 5).map(r => `<button type="button" class="kit-list-item" data-ctx-report="${esc(r.id)}"><span class="adm-feed-icon ${r.status === "Critical" ? "tone-red" : "tone-green"}">${svg("report", 14)}</span><span class="min-w-0 flex-1"><span class="block text-[13px] font-semibold text-slate-800 truncate">${esc(r.name)}</span><span class="block text-[11.5px] text-slate-500">${esc(r.date)} · ${esc(r.category)}</span></span>${statusBadge(r.status)}</button>`).join("")}</div>`
          : '<p class="mt-3 text-sm text-slate-500">This is the first report for this patient at your lab.</p>'}
      </article>`;
  }

  // Critical-value check on the findings text, using the limits in Lab settings.
  function criticalFindings(text) {
    const s = LS();
    const num = re => { const m = text.match(re); return m ? parseFloat(m[1].replace(/,/g, "")) : null; };
    const out = [];
    const hb = num(/ha?emoglobin\D{0,15}(\d+(?:\.\d+)?)/i);
    if (hb != null && hb < s.hb) out.push(`Haemoglobin ${hb} g/dL is below ${s.hb}`);
    const k = num(/potassium\D{0,15}(\d+(?:\.\d+)?)/i);
    if (k != null && k > s.k) out.push(`Potassium ${k} mmol/L is above ${s.k}`);
    let plt = num(/platelets?\D{0,15}([\d,]+(?:\.\d+)?)/i);
    if (plt != null) { if (plt > 1000) plt = plt / 1000; if (plt < s.plt) out.push(`Platelets ${plt}×10³/µL are below ${s.plt}`); }
    return out;
  }
  function syncAutoFlag() {
    const hint = $("#up-autoflag");
    const hits = LS().autoFlag ? criticalFindings($("#up-findings").value) : [];
    if (hits.length) $("#up-critical").checked = true;
    hint.hidden = !hits.length;
    hint.textContent = hits.length ? `Auto-flagged as critical: ${hits.join("; ")}.` : "";
  }

  function setFile(file) {
    state.file = file;
    const chip = $("#up-file-chip");
    if (!file) { chip.hidden = true; chip.innerHTML = ""; return; }
    const size = file.size > 1024 * 1024 ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    chip.hidden = false;
    chip.innerHTML = `<div class="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
      <span class="text-brand">${svg("report", 18)}</span>
      <div class="min-w-0 flex-1"><p class="text-sm font-medium text-slate-800 truncate">${esc(file.name)}</p><p class="text-xs text-slate-500">${size}</p></div>
      <button type="button" class="adm-act adm-act--more" data-remove-file aria-label="Remove ${esc(file.name)}">${svg("x", 15)}</button></div>`;
    $("#up-doc-err").textContent = "";
    $("#up-drop").removeAttribute("aria-invalid");
  }

  function acceptFile(file) {
    if (!file) return;
    const okType = ACCEPTED.includes(file.type) || /\.(pdf|jpe?g|png)$/i.test(file.name);
    if (!okType) { $("#up-doc-err").textContent = "Only PDF, JPEG or PNG files are supported."; $("#up-drop").setAttribute("aria-invalid", "true"); return; }
    if (file.size > MAX_BYTES) { $("#up-doc-err").textContent = "This file is larger than 10 MB."; $("#up-drop").setAttribute("aria-invalid", "true"); return; }
    setFile(file);
  }

  function submitUpload(e) {
    e.preventDefault();
    const name = $("#up-name"), cat = $("#up-category"), findings = $("#up-findings"), url = $("#up-url");
    const errs = [];
    const flag = (el, errEl, msg) => {
      $(errEl).textContent = msg;
      if (msg) { el.setAttribute("aria-invalid", "true"); errs.push(el); } else el.removeAttribute("aria-invalid");
    };
    flag(name, "#up-name-err", name.value.trim().length < 2 ? "Enter the report name." : "");
    flag(cat, "#up-category-err", cat.value ? "" : "Choose a category.");
    flag(findings, "#up-findings-err", findings.value.trim().length < 10 ? "Add the key findings (at least 10 characters)." : "");

    const urlVal = url.value.trim();
    let docMsg = "";
    if (!state.file && !urlVal) docMsg = "Attach the report file or paste a link to it.";
    else if (urlVal && !/^https:\/\/[^\s.]+\.[^\s]+$/i.test(urlVal)) docMsg = "Links must be a full https:// address.";
    $("#up-doc-err").textContent = docMsg;
    if (docMsg) { (state.file ? url : $("#up-drop")).setAttribute("aria-invalid", "true"); errs.push(state.file || urlVal ? url : $("#up-drop")); }
    else { url.removeAttribute("aria-invalid"); $("#up-drop").removeAttribute("aria-invalid"); }

    if (errs.length) { errs[0].focus(); return; }

    const btn = $("#upload-form [type=submit]");
    btn.classList.add("is-loading");
    setTimeout(() => {
      btn.classList.remove("is-loading");
      const nextNo = 8909 + state.uploaded.length;
      const report = {
        id: `RPT-2026-${nextNo}`,
        name: name.value.trim(),
        patientId: uploadPatient.id,
        category: cat.value,
        date: todayLong(),
        status: $("#up-critical").checked ? "Critical" : "Normal",
        findings: findings.value.trim(),
        fileName: state.file?.name || "",
        fileUrl: state.file ? URL.createObjectURL(state.file) : "",
        link: urlVal,
      };
      state.uploaded.unshift(report);
      if (state.prefill?.patientId === uploadPatient.id) {
        state.worklist = state.worklist.filter(w => w.id !== state.prefill.id);
        state.prefill = null;
      }
      if (report.status === "Critical" && LS().autoNotify) state.notified.add(report.id);
      L.lastUpdated = `Today, ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
      noteItems.unshift({ id: `n-${report.id}`, icon: "report", tone: report.status === "Critical" ? "red" : "green", title: `<strong>${esc(report.name)}</strong> published for ${esc(uploadPatient.name)}${report.status === "Critical" && LS().autoNotify ? " · escalation recorded" : ""}`, time: "Just now", read: true, run: () => openReport(report.id) });
      notes?.sync();
      toast("Report published", `${report.name} for ${uploadPatient.name} is now in All Reports.${report.status === "Critical" && LS().autoNotify ? " It was marked for physician escalation." : ""}`);
      flashId = report.id;
      router.go("reports");
    }, 600);
  }

  // =====================================================================
  // ALL REPORTS
  // =====================================================================
  let flashId = null;
  let reportsTable = null;
  function renderReportStats(st) {
    const all = allReports();
    const crit = all.filter(r => r.status === "Critical");
    const week = all.filter(r => parseLongDate(r.date) >= parseLongDate(L.today) - 6 * 864e5);
    $("#report-stats").innerHTML = [
      K.stat({ label: "All reports", value: all.length, icon: "report", action: "all", pressed: !st.selects.status && !st.segment && !st.q, sub: `${L.categories.length} categories` }),
      K.stat({ label: "Critical", value: crit.length, icon: "alert", iconTone: "red", action: "Critical", pressed: st.selects.status === "Critical", tone: "alert", sub: `${crit.filter(r => !state.notified.has(r.id)).length} awaiting escalation` }),
      K.stat({ label: "Normal", value: all.length - crit.length, icon: "checkCircle", action: "Normal", pressed: st.selects.status === "Normal", sub: "Within reference range" }),
      K.stat({ label: "Published this week", value: week.length, icon: "calendar", iconTone: "blue", sub: "Last 7 days" }),
    ].join("");
  }

  function openReports(arg) {
    reportsTable = mountTable($("#reports-table"), {
      search: "Search patient, report or ID…",
      rows: () => allReports(),
      rowId: r => r.id,
      rowClass: r => (r.status === "Critical" ? "is-critical" : ""),
      searchText: r => `${r.name} ${r.id} ${r.category} ${r.date} ${patientById(r.patientId)?.name || ""}`,
      segment: { key: "category", options: [["", "All"], ...L.categories.map(c => [c, c])] },
      selects: [{ key: "status", label: "Filter by status", options: [["", "All statuses"], ["Critical", "Critical"], ["Normal", "Normal"]] }],
      initial: arg === "critical" ? { selects: { status: "Critical" } } : {},
      sort: { label: "Sort reports", options: [["newest", "Newest first"], ["oldest", "Oldest first"]],
        apply: (rows, by) => [...rows].sort((a, b) => (by === "oldest" ? 1 : -1) * (parseLongDate(a.date) - parseLongDate(b.date))) },
      exportCsv: rows => downloadCsv("prevntiv-lab-reports.csv", ["Report ID", "Report", "Patient", "Patient ID", "Category", "Date", "Status", "Physician notified"], rows.map(r => [r.id, r.name, patientById(r.patientId)?.name || "", r.patientId, r.category, r.date, r.status, state.notified.has(r.id) ? "Yes" : "No"])),
      pageSize: 8,
      noun: "results",
      empty: ["No reports in this category yet", "Upload a report to see it here."],
      columns: ["Report Details", "Patient Name", "Category", "Published Date", "Status", { label: "Actions", num: true }],
      onRender: (_, st) => renderReportStats(st),
      row: r => `
        <td><p class="font-semibold text-slate-900">${esc(r.name)}</p><p class="text-[11px] text-slate-400 mt-0.5">ID: ${esc(r.id)}</p></td>
        <td class="text-slate-700 whitespace-nowrap">${esc(patientById(r.patientId)?.name || "—")}</td>
        <td>${categoryPill(r.category)}</td>
        <td class="whitespace-nowrap">${esc(r.date)}</td>
        <td>${statusBadge(r.status)}${r.status === "Critical" ? `<p class="text-[11px] mt-1 ${state.notified.has(r.id) ? "text-brand" : "text-amber-700"}">${state.notified.has(r.id) ? "✓ Escalated" : "Not escalated"}</p>` : ""}</td>
        <td class="is-num whitespace-nowrap">${r.status === "Critical" && !state.notified.has(r.id) ? `<button type="button" class="adm-btn-outline adm-btn-sm mr-2" data-notify="${esc(r.id)}">Escalate</button>` : ""}<button type="button" class="adm-btn-outline adm-btn-sm" data-view-report aria-label="View details for ${esc(r.name)}, ${esc(r.id)}">View Details</button></td>`,
    });
    if (flashId) { reportsTable.render({ flashId }); flashId = null; }
    reportsTable.body.addEventListener("click", e => {
      const n = e.target.closest("[data-notify]");
      if (n) return notify([n.dataset.notify]);
      const btn = e.target.closest("[data-view-report]");
      if (btn) openReport(reportsTable.rowFor(btn).id);
    });
  }

  function openReport(id) {
    const r = allReports().find(x => x.id === id);
    if (!r) return;
    const p = patientById(r.patientId);
    openDrawer(r.name, [
      ["Report ID", r.id], ["Patient", p ? `${p.name} (${p.id})` : "—"], ["Category", r.category],
      ["Published", r.date], ["Status", r.status + (r.status === "Critical" ? (state.notified.has(r.id) ? " · escalated" : " · not yet escalated") : "")], ["Findings", r.findings],
    ], r.fileUrl || r.link ? "" : "The original report document is stored with the lab's records system, which isn't connected yet.");
    const open = r.fileUrl
      ? `<a class="adm-btn-outline w-full" href="${r.fileUrl}" target="_blank" rel="noopener">${svg("report", 15)} Open ${esc(r.fileName)}</a>`
      : r.link ? `<a class="adm-btn-outline w-full" href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">${svg("arrowRight", 15)} Open external report</a>` : "";
    $("#drawer-actions").innerHTML = `<div class="grid gap-2">${r.status === "Critical" && !state.notified.has(r.id) ? `<button type="button" class="adm-btn-primary w-full" data-notify="${esc(r.id)}">${svg("bell", 14)} Escalate to treating physician</button>` : ""}${open}<a href="#upload/${encodeURIComponent(r.patientId)}" class="adm-btn-outline w-full">Upload another report for ${esc(p?.name.split(" ")[0] || "patient")}</a></div>`;
    $("#drawer-actions").onclick = e => {
      const n = e.target.closest("[data-notify]");
      if (n) { closeDrawer(); notify([n.dataset.notify]); }
    };
  }

  function notify(ids) {
    ids.forEach(id => state.notified.add(id));
    reportsTable?.render();
    if (!$('[data-view="dashboard"]').hidden) renderDashboard();
    toast(ids.length === 1 ? "Escalation recorded" : `${ids.length} escalations recorded`, "Marked as escalated here. Delivery to the physician's inbox needs the clinician API, which isn't connected yet.", {
      undo: () => { ids.forEach(id => state.notified.delete(id)); reportsTable?.render(); if (!$('[data-view="dashboard"]').hidden) renderDashboard(); },
    });
  }

  // =====================================================================
  // SETTINGS
  // =====================================================================
  function renderSettings() {
    K.settings($("#lab-settings"), {
      store: "lab.settings",
      sections: [
        { title: "Critical values", icon: "alert", desc: "Results outside these limits are flagged critical before publishing.", items: [
          { key: "hb", label: "Haemoglobin below", type: "number", min: 4, max: 12, suffix: "g/dL", default: 8 },
          { key: "k", label: "Potassium above", type: "number", min: 5, max: 8, suffix: "mmol/L", default: 6 },
          { key: "plt", label: "Platelets below", type: "number", min: 10, max: 150, suffix: "×10³/µL", default: 50 },
          { key: "autoFlag", label: "Auto-flag from findings", desc: "Tick “Flag as critical” automatically when the findings mention a value beyond these limits.", type: "toggle", default: true },
        ] },
        { title: "Delivery & alerts", icon: "send", items: [
          { key: "autoNotify", label: "Notify physician on critical", desc: "Send critical reports to the treating physician as soon as they're published.", type: "toggle", default: true },
          { key: "tatTarget", label: "Turnaround target", desc: "Used for worklist deadlines and turnaround colouring.", type: "number", min: 2, max: 72, suffix: "hours", default: L.turnaroundTarget },
        ] },
      ],
      onSave: () => { if (!$('[data-view="dashboard"]').hidden) renderDashboard(); },
    });
    $("#lab-profile").innerHTML = `
      <div class="flex items-center gap-3"><span class="adm-feed-icon tone-green !w-10 !h-10">${svg("flask", 18, 1.8)}</span><div><h2 class="text-[15px] font-bold text-slate-900">${esc(L.lab.name)}</h2><p class="text-xs text-slate-500">${esc(L.lab.city || "Hyderabad, Telangana")}</p></div><span class="kit-badge kit-badge--mint ml-auto">NABL</span></div>
      <dl class="kit-kv mt-5"><div><dt>Registration</dt><dd>${esc(L.lab.reg || "REG-2022-8472")}</dd></div><div><dt>Contact</dt><dd>${esc(L.lab.phone || "+91 40 2360 7777")}</dd></div></dl>
      <button type="button" class="adm-btn-outline w-full mt-5" id="edit-lab">Edit lab profile</button>`;
    $("#lab-integrations").innerHTML = L.integrations.map(i => `
      <div class="kit-list-item">
        <span class="adm-feed-icon ${i.connected ? "tone-green" : "tone-slate"}">${svg(i.connected ? "checkCircle" : "globe", 15, 1.8)}</span>
        <div class="min-w-0 flex-1"><p class="text-[13px] font-semibold text-slate-800">${esc(i.name)}</p><p class="text-[11.5px] text-slate-500">${esc(i.detail)}</p></div>
        <button type="button" class="adm-btn-${i.connected ? "outline" : "primary"} adm-btn-sm shrink-0" data-integration="${i.id}">${i.connected ? "Disconnect" : "Connect"}</button>
      </div>`).join("");
  }

  // =====================================================================
  // Notifications · help · palette
  // =====================================================================
  const noteItems = [];
  let notes = null;
  function buildNotes() {
    const crit = allReports().filter(r => r.status === "Critical");
    const urgent = state.worklist.filter(w => w.priority === "Urgent");
    noteItems.push(
      { id: "crit", icon: "alert", tone: "red", title: `<strong>${crit.length} critical reports</strong> this week need physician escalation`, time: "8 mins ago", read: false, href: "#reports/critical" },
      { id: "urgent", icon: "flask", tone: "amber", title: `<strong>${urgent.length} urgent samples</strong> are close to their turnaround deadline`, time: "25 mins ago", read: false, href: "#dashboard", run: () => setTimeout(() => focusWorklist(), 50) },
      { id: "abha", icon: "checkCircle", tone: "green", title: "<strong>54 reports</strong> synced to ABHA health lockers overnight", time: "Today, 6:00 AM", read: true, href: "#reports" },
      { id: "wa", icon: "globe", tone: "slate", title: "WhatsApp report delivery is <strong>not connected</strong>", time: "Yesterday", read: true, href: "#settings" },
    );
  }

  function paletteItems() {
    const nav = [["Dashboard", "#dashboard", "activity"], ["All reports", "#reports", "report"], ["Critical reports", "#reports/critical", "alert"], ["Search patient", "#search", "search"], ["Settings", "#settings", "settings"]]
      .map(([label, href, icon]) => ({ group: "Go to", label, href, icon }));
    const patients = L.patients.map(p => ({ group: "Patients", label: p.name, hint: p.id, icon: "users", keywords: p.mobile, href: `#upload/${encodeURIComponent(p.id)}` }));
    const samples = state.worklist.map(w => ({ group: "Worklist", label: `${w.test} — ${patientById(w.patientId).name}`, hint: w.id, icon: "flask", run: () => startSample(w.id) }));
    const reports = allReports().slice(0, 30).map(r => ({ group: "Reports", label: r.name, hint: `${patientById(r.patientId)?.name || ""} · ${r.status}`, icon: "report", keywords: r.id, run: () => openReport(r.id) }));
    return [...nav, { group: "Actions", label: "Upload a new report", icon: "upload", href: "#search" }, ...samples, ...patients, ...reports];
  }

  function startSample(id) {
    const w = state.worklist.find(x => x.id === id);
    if (!w) return;
    state.prefill = w;
    router.go(`upload/${encodeURIComponent(w.patientId)}`);
  }

  // =====================================================================
  // ROUTING
  // =====================================================================
  const TITLES = { dashboard: "Lab Command Center", search: "Search Patient", upload: "Upload Lab Report", reports: "All Reports", settings: "Lab Settings" };

  // Paths: /lab (dashboard), /lab/search, /lab/upload/<patient id>, /lab/reports[/critical], /lab/settings
  const router = AppRouter.init({
    base: "/lab",
    segments: Object.keys(TITLES),
    toPath: r => (r === "dashboard" ? "" : r),
    fromPath: p => p || "dashboard",
    owns: rest => !AppRouter.isAccessPath(rest),
  });

  function route() {
    const [name0, arg] = router.current().split("/");
    const name = TITLES[name0] ? name0 : "dashboard";
    closeDrawer();
    if (name === "upload" && !renderUpload(arg)) return;
    $$("[data-view]").forEach(v => { v.hidden = v.dataset.view !== name; });

    if (name === "dashboard") renderDashboard();
    if (name === "reports") openReports(arg);
    if (name === "search") { $("#search-result").innerHTML = ""; $("#patient-query").removeAttribute("aria-invalid"); renderRecentPatients(); }
    if (name === "settings") renderSettings();

    const navKey = { upload: "search" }[name] || name;
    $$("[data-nav]").forEach(n => {
      const on = n.dataset.nav === navKey;
      n.classList.toggle("is-active", on);
      if (on) n.setAttribute("aria-current", "page"); else n.removeAttribute("aria-current");
    });
    document.title = `Prevntiv | ${TITLES[name]} · Lab Admin`;
    window.scrollTo(0, 0);
    if (name === "search") $("#patient-query").focus();
    else $("#main").focus({ preventScroll: true });
  }

  function bind() {
    router.onChange(route);
    window.AdminUI.bindUnbuilt();
    window.AdminUI.bindDrawer();

    $("#search-form").addEventListener("submit", e => { e.preventDefault(); renderSearchResult($("#patient-query").value); });

    const drop = $("#up-drop"), fileIn = $("#up-file");
    drop.addEventListener("click", () => fileIn.click());
    drop.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileIn.click(); } });
    fileIn.addEventListener("change", () => { acceptFile(fileIn.files[0]); fileIn.value = ""; });
    ["dragenter", "dragover"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add("is-over"); }));
    ["dragleave", "drop"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove("is-over"); }));
    drop.addEventListener("drop", e => acceptFile(e.dataTransfer.files[0]));
    $("#up-file-chip").addEventListener("click", e => { if (e.target.closest("[data-remove-file]")) { setFile(null); drop.focus(); } });
    $("#upload-form").addEventListener("submit", submitUpload);
    $("#up-findings").addEventListener("input", syncAutoFlag);
    $("#upload-form").addEventListener("input", e => {
      if (e.target.getAttribute("aria-invalid")) {
        e.target.removeAttribute("aria-invalid");
        const err = $(`#${e.target.getAttribute("aria-describedby")?.split(" ")[0]}`);
        if (err) err.textContent = "";
      }
    });
    $("#upload-context").addEventListener("click", e => {
      const r = e.target.closest("[data-ctx-report]"); if (r) return openReport(r.dataset.ctxReport);
      const s = e.target.closest("[data-use-sample]");
      if (s) { state.prefill = state.worklist.find(w => w.id === s.dataset.useSample); renderUpload(uploadPatient.id); $("#up-findings").focus(); }
    });

    // Dashboard interactions
    $("#vol-range").innerHTML = K.segHTML([["7", "7D"], ["14", "14D"], ["30", "30D"]], volRange, "Date range");
    K.segmented($("#vol-range .adm-segment"), v => { volRange = v; drawVolume(); });
    $("#lab-stats").addEventListener("click", e => { if (e.target.closest('[data-stat="worklist"]')) focusWorklist(); });
    $("#worklist").addEventListener("click", e => { const b = e.target.closest("[data-work-upload]"); if (b) startSample(b.dataset.workUpload); });
    $("#tat-bars").addEventListener("click", e => { const b = e.target.closest("[data-tat]"); if (b) { router.go("reports"); reportsTable.set({ segment: b.dataset.tat }); } });
    $("#recent-body").addEventListener("click", e => { const tr = e.target.closest("[data-report]"); if (tr) openReport(tr.dataset.report); });

    // Search page
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-patient-reports]");
      if (b) { router.go("reports"); reportsTable.set({ q: b.dataset.patientReports }); }
    });

    // Reports page
    $("#report-stats").addEventListener("click", e => {
      const b = e.target.closest("[data-stat]");
      if (!b || !reportsTable) return;
      const v = b.dataset.stat;
      reportsTable.set(v === "all" ? { q: "", segment: "", selects: { status: "" } } : { selects: { status: v } });
    });

    // Settings page
    document.addEventListener("click", e => {
      const i = e.target.closest("[data-integration]");
      if (i) {
        const it = L.integrations.find(x => x.id === i.dataset.integration);
        i.classList.add("is-loading");
        setTimeout(() => {
          it.connected = !it.connected;
          renderSettings();
          toast(`${it.name} ${it.connected ? "enabled" : "disabled"}`, "Saved for this session. A live connection needs the integrations API, which isn't connected yet.", { tone: "info" });
        }, 700);
      }
      if (e.target.closest("#edit-lab")) {
        K.form({
          title: "Edit lab profile", icon: "flask", submitLabel: "Save profile",
          fields: [
            { name: "name", label: "Lab name", value: L.lab.name, required: true, full: true },
            { name: "city", label: "City", value: L.lab.city || "Hyderabad, Telangana", required: true },
            { name: "phone", label: "Contact number", type: "tel", value: L.lab.phone || "+91 40 2360 7777", required: true, pattern: /^\+?[\d\s-]{10,16}$/, patternMsg: "Enter a valid phone number." },
          ],
          onSubmit: v => { Object.assign(L.lab, v); renderSettings(); $$("[data-lab-name]").forEach(x => { x.textContent = L.lab.name; }); toast("Lab profile saved", "Stored in this browser until the lab API is connected."); },
        });
      }
    });

    buildNotes();
    notes = K.notifications($("#lab-notes"), { items: () => noteItems });
    K.help($("#lab-help"), {
      title: "Lab admin help",
      guide: [{ label: "Worklist", href: "#dashboard" }, { label: "Upload", href: "#search" }, { label: "Critical reports", href: "#reports/critical" }, { label: "Settings", href: "#settings" }],
      topics: [
        { q: "How do I upload a report?", a: "Find the patient by Health ID or mobile number (or pick them from Recent Patients), choose Proceed to Upload, fill in the findings and attach the PDF or image." },
        { q: "What does the sample worklist show?", a: "Samples collected but not yet reported, ordered by how close they are to the turnaround deadline. Report opens the upload form with the test prefilled." },
        { q: "Who is notified about critical reports?", a: "With “Notify physician on critical” on (Settings), the treating physician is alerted as soon as a critical report is published. You can also notify from All Reports." },
        { q: "Can I change the turnaround target?", a: "Yes. Settings → Delivery & alerts → Turnaround target. The worklist and turnaround chart use it straight away." },
      ],
    });
    K.palette({ items: paletteItems, placeholder: "Search patients, reports, samples…" });
  }

  bind();
  route();
})();
