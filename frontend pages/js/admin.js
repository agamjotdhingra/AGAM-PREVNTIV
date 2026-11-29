/**
 * Prevntiv — Platform Admin controller (admin.html)
 * Routes: /admin, /admin/verifications, /admin/patients, /admin/doctors, /admin/hospitals, /admin/labs,
 *         /admin/notifications, /admin/analytics, /admin/audits, /admin/settings
 *
 * Data comes from window.ADMIN_DATA (js/admin-data.js); shared UI from window.AdminUI (js/admin-ui.js)
 * and window.Kit (js/kit.js). Approve / reject / status changes / new records change in-memory state
 * only — there is no admin API yet.
 */
(() => {
  "use strict";

  const D = window.ADMIN_DATA;
  const { $, $$, fmt, esc, initials, svg, toast, downloadCsv, openDrawer, closeDrawer, mountTable } = window.AdminUI;
  const K = window.Kit;

  const state = {
    verifications: D.verifications.map(v => ({ ...v })),
    notifications: D.notifications.map(n => ({ ...n })),
    admins: D.admins.map(a => ({ ...a })),
  };
  const PS = () => ({ sla: 24, flagAfterHours: true, ...K.prefs.get("admin.settings", {}) });
  const G = D.growth;
  const pctChange = (a, b) => Math.round(((a - b) / b) * 1000) / 10;

  // ---------- Counters shared across views ----------
  function syncCounts() {
    const pending = state.verifications.length;
    const unread = state.notifications.filter(n => !n.read).length;
    $$('[data-count="verifications"]').forEach(e => { e.textContent = pending || ""; });
    $$('[data-count="notifications"]').forEach(e => { e.textContent = unread > 9 ? "9+" : unread; e.hidden = unread === 0; });
    $('[data-nav="notifications"]').setAttribute("aria-label", unread ? `Notifications, ${unread} unread` : "Notifications");
    $('[data-kpi="pending"]').textContent = pending;
    $("[data-pending-note]").hidden = pending === 0;
    const roles = [["Doctor", "stethoscope", "green"], ["Lab Admin", "flask", "violet"], ["Hospital Admin", "hospital", "amber"]];
    $("#pending-mix").innerHTML = roles.map(([r, icon, tone]) => `<a href="#verifications" data-pending-role="${r}" class="rounded-xl border border-slate-200 px-2.5 py-2 hover:border-brand transition-colors"><span class="adm-feed-icon tone-${tone} !w-6 !h-6 mb-1.5">${svg(icon, 12)}</span><p class="text-lg font-bold tabular-nums leading-none">${state.verifications.filter(v => v.role === r).length}</p><p class="text-[10.5px] text-slate-500 mt-1">${r.replace(" Admin", "s").replace("Doctor", "Doctors")}</p></a>`).join("");
  }

  // =====================================================================
  // DASHBOARD
  // =====================================================================
  let regionSort = "patients";
  let perfMetric = "appointments";
  function renderDashboard() {
    const k = D.kpis;
    const last = a => a[a.length - 1], prev = a => a[a.length - 2];
    $("#kpi-grid").innerHTML = [
      K.stat({ label: "Total patients", value: fmt(k.totalPatients), icon: "users", href: "#patients", spark: G.patients.slice(-6), delta: { value: pctChange(last(G.patients), prev(G.patients)), title: "Month on month" } }),
      K.stat({ label: "Doctors", value: fmt(k.totalDoctors), icon: "stethoscope", iconTone: "blue", href: "#doctors", spark: G.doctors.slice(-6), delta: { value: pctChange(last(G.doctors), prev(G.doctors)) } }),
      K.stat({ label: "Labs", value: fmt(k.totalLabs), icon: "flask", iconTone: "violet", href: "#labs", spark: G.labs.slice(-6), delta: { value: pctChange(last(G.labs), prev(G.labs)) } }),
      K.stat({ label: "Hospitals", value: fmt(k.totalHospitals), icon: "hospital", iconTone: "amber", href: "#hospitals", spark: G.hospitals.slice(-6), delta: { value: pctChange(last(G.hospitals), prev(G.hospitals)) } }),
      K.stat({ label: "Critical patients", value: fmt(k.criticalPatients), icon: "alert", iconTone: "red", tone: "alert", sub: `${((k.criticalPatients / k.totalPatients) * 100).toFixed(1)}% of patients`, action: "critical" }),
      K.stat({ label: "Today's appointments", value: fmt(k.todaysAppointments), icon: "calendar", iconTone: "blue", sub: `${fmt(last(G.appointments))} this month`, href: "#analytics" }),
      K.stat({ label: "Total reports", value: fmt(k.totalReports), icon: "report", sub: `${fmt(last(G.reports))} this month`, spark: G.reports.slice(-6), href: "#analytics" }),
      K.stat({ label: "Avg verification", value: (D.performance.turnaround.reduce((s, t) => s + t.hours, 0) / D.performance.turnaround.length).toFixed(1), unit: "hrs", icon: "clock", iconTone: "violet", sub: `Across all roles · SLA ${PS().sla} h`, href: "#verifications" }),
    ].join("");
    $$('[data-kpi="totalPatients"]').forEach(el => { el.textContent = fmt(k.totalPatients); });

    renderRegions();
    renderPerformance();

    const roleTone = { Doctor: "blue", Admin: "amber" };
    const actionTone = { View: "green", Export: "violet", Update: "orange" };
    $("#audit-body").innerHTML = D.auditTrail.map(a => `
      <tr>
        <td class="whitespace-nowrap">${esc(a.time)}</td>
        <td class="!text-slate-900 font-semibold whitespace-nowrap">${esc(a.operator)}</td>
        <td><span class="adm-pill adm-pill--${roleTone[a.role] || "slate"}">${esc(a.role)}</span></td>
        <td><span class="block text-slate-700">${esc(a.patient)}</span><span class="adm-mono text-[11px] text-slate-400">${esc(a.patientId)}</span></td>
        <td><span class="adm-pill adm-pill--${actionTone[a.action] || "slate"}">${esc(a.action)}</span></td>
      </tr>`).join("");

    const riskMap = { Healthy: "Low", Moderate: "Medium", High: "High", Critical: "Critical" };
    K.donut($("#risk-donut"), {
      size: 160, centerLabel: "Patients", centerValue: fmt(k.totalPatients),
      items: D.riskDistribution.map(s => ({ label: s.label, value: s.label === "Critical" ? k.criticalPatients : s.label === "Healthy" ? k.totalPatients - k.criticalPatients - D.riskDistribution.filter(x => x.label !== "Healthy" && x.label !== "Critical").reduce((t, x) => t + x.count, 0) : s.count, color: s.color, id: riskMap[s.label] })),
      onClick: it => { router.go("patients"); table.set({ selects: { risk: it.id } }); },
    });

    const feedLink = { hospital: "#hospitals", verified: "#doctors", alert: "#patients", report: "#labs", calendar: "" };
    $("#activity-feed").innerHTML = D.activity.map((a, i) => `
      <${feedLink[a.icon] ? `a href="${feedLink[a.icon]}"` : `button type="button"`} class="kit-list-item" data-feed="${i}">
        <span class="adm-feed-icon tone-${a.tone}">${svg(a.icon, 16, 1.8)}</span>
        <span class="min-w-0 flex-1">
          <span class="block text-[13px] font-medium ${a.critical ? "text-red-700" : "text-slate-800"}">${esc(a.title)}</span>
          <span class="block text-[11.5px] text-slate-400 mt-0.5">${esc(a.time)}</span>
        </span>
        <span class="text-[11.5px] font-semibold text-brand whitespace-nowrap">${a.icon === "calendar" ? "Download" : a.critical ? "Review" : "Open"} →</span>
      </${feedLink[a.icon] ? "a" : "button"}>`).join("");

    renderDashInsights();
  }

  function renderRegions() {
    const total = D.regions.reduce((s, r) => s + r.patients, 0);
    const rows = [...D.regions].sort((a, b) => regionSort === "ratio" ? (b.patients / b.doctors) - (a.patients / a.doctors) : b[regionSort] - a[regionSort]);
    $("#regional-body").innerHTML = rows.map(r => `
      <tr class="adm-row-link" data-region="${esc(r.region)}"><th scope="row" class="adm-rowhead"><button type="button" class="hover:text-brand hover:underline underline-offset-2">${esc(r.region)}</button></th>
      <td class="tabular-nums">${fmt(r.patients)}</td>
      <td><div class="flex items-center gap-2"><div class="kit-progress flex-1"><i style="width:${(r.patients / total) * 100}%"></i></div><span class="text-[11.5px] font-semibold tabular-nums text-slate-600 w-10 text-right">${Math.round((r.patients / total) * 100)}%</span></div></td>
      <td>${r.hospitals}</td><td>${r.labs}</td><td>${r.doctors}</td>
      <td><span class="kit-badge kit-badge--${r.patients / r.doctors > D.kpis.totalPatients / D.kpis.totalDoctors ? "amber" : "mint"}" title="Network average ${(D.kpis.totalPatients / D.kpis.totalDoctors).toFixed(1)}">${(r.patients / r.doctors).toFixed(1)}</span></td></tr>`).join("");
  }

  function openRegion(name) {
    const r = D.regions.find(x => x.region === name);
    if (!r) return;
    const avg = D.kpis.totalPatients / D.kpis.totalDoctors;
    K.panel(r.region, `
      <div class="grid grid-cols-2 gap-3">
        ${[["Patients", fmt(r.patients), "users"], ["Active doctors", r.doctors, "stethoscope"], ["Hospitals", r.hospitals, "hospital"], ["Labs", r.labs, "flask"]].map(([l, v, i]) => `<div class="rounded-xl bg-slate-50 p-3"><span class="text-slate-400">${svg(i, 14)}</span><p class="text-xl font-bold tabular-nums mt-1">${v}</p><p class="text-[11px] text-slate-500">${l}</p></div>`).join("")}
      </div>
      <p class="kit-micro mt-6 mb-2">Coverage</p>
      ${K.hbars([
        { label: "Patients / doctor", value: Math.round((r.patients / r.doctors) * 10) / 10, color: r.patients / r.doctors > avg ? "#F59E0B" : "#029C6B", display: (r.patients / r.doctors).toFixed(1) },
        { label: "Network average", value: Math.round(avg * 10) / 10, color: "#CBD5E1", display: avg.toFixed(1) },
        { label: "Patients / lab", value: Math.round(r.patients / r.labs), color: "#6366F1" },
      ], { max: Math.max(r.patients / r.labs, 30) })}
      <p class="mt-5 text-[12.5px] leading-relaxed text-slate-600 rounded-xl bg-emerald-50/60 border border-emerald-100 p-3">${r.patients / r.doctors > avg ? `${esc(r.region)} has more patients per doctor than the network average. Prioritise doctor verifications from this region.` : `${esc(r.region)} is well staffed relative to its patient base.`}</p>`,
      `<a href="#verifications" class="adm-btn-primary w-full">Review pending verifications</a>`);
    $("#drawer-actions").onclick = e => { if (e.target.closest("a")) closeDrawer(); };
  }

  function renderPerformance() {
    const months = G.months.slice(-6);
    const label = { appointments: "Appointment Volume (Last 6 Months)", patients: "Patient Registrations (Last 6 Months)", reports: "Lab Reports Published (Last 6 Months)" };
    $("#volume-title").textContent = label[perfMetric];
    const values = perfMetric === "patients" ? G.patients.slice(-7).map((v, i, a) => (i ? v - a[i - 1] : null)).slice(1) : G[perfMetric].slice(-6);
    K.bars($("#volume-chart"), {
      labels: months, height: 190, highlight: 5, ariaLabel: label[perfMetric],
      series: [{ name: perfMetric === "patients" ? "New patients" : perfMetric === "reports" ? "Reports" : "Appointments", color: "#029C6B", values }],
      onClick: () => router.go("analytics"),
    });
    $("#perf-summary").textContent = `Appointments ${pctChange(G.appointments[11], G.appointments[10]) >= 0 ? "up" : "down"} ${Math.abs(pctChange(G.appointments[11], G.appointments[10]))}% in June vs May`;
    const sla = PS().sla;
    $$("[data-sla]").forEach(e => { e.textContent = sla; });
    $("#turnaround-list").innerHTML = D.performance.turnaround.map(t => `
      <li>
        <div class="flex justify-between text-[12.5px]"><span class="text-slate-700">${t.label}</span><span class="font-semibold tabular-nums ${t.hours > sla ? "text-red-700" : t.hours > sla * 0.75 ? "text-amber-700" : "text-slate-800"}">${t.hours}h</span></div>
        <div class="adm-meter mt-1.5" role="meter" aria-label="${t.label} turnaround" aria-valuenow="${t.hours}" aria-valuemin="0" aria-valuemax="${D.performance.turnaroundMax}"><div style="width:${(t.hours / D.performance.turnaroundMax) * 100}%;background:${t.hours > sla ? "#DC2626" : t.hours > sla * 0.75 ? "#F59E0B" : "#029C6B"}"></div></div>
      </li>`).join("");
  }

  function renderDashInsights() {
    const oldest = [...state.verifications].sort((a, b) => new Date(a.date) - new Date(b.date))[0];
    const tight = [...D.regions].sort((a, b) => (b.patients / b.doctors) - (a.patients / a.doctors))[0];
    const crit = D.patients.filter(p => p.risk === "Critical");
    const slow = D.performance.turnaround.filter(t => t.hours > PS().sla * 0.75).sort((a, b) => b.hours - a.hours);
    K.insight($("#adm-si"), {
      storeKey: "admin",
      title: "Prevntiv SI · Network Intelligence",
      subtitle: "Synthesised from registries, verifications, audits and growth",
      summary: `The network grew to <strong>${fmt(D.kpis.totalPatients)} patients</strong> (+${pctChange(G.patients[11], G.patients[10])}% this month) and appointments rose <strong>${pctChange(G.appointments[11], G.appointments[10])}%</strong>. <strong>${state.verifications.length} applications</strong> are waiting${oldest ? `; the oldest (${esc(oldest.name)}) was submitted on ${esc(oldest.date)}` : ""}. <strong>${esc(tight.region)}</strong> has the highest load at ${(tight.patients / tight.doctors).toFixed(1)} patients per doctor.`,
      cards: [
        { title: "Verification backlog", tag: state.verifications.length ? `${state.verifications.length} waiting` : "Clear", tone: state.verifications.length > 8 ? "amber" : "mint",
          body: slow.length ? `${slow.map(t => `${t.label} (${t.hours} h)`).join(", ")} ${slow.length === 1 ? "is" : "are"} closest to the ${PS().sla}-hour SLA.` : `All roles are verified within the ${PS().sla}-hour SLA.`,
          action: { label: "Review oldest first", run: () => { router.go("verifications"); } } },
        { title: "Critical patients", tag: `${fmt(D.kpis.criticalPatients)} flagged`, tone: "red",
          body: `${crit.map(p => esc(p.name)).join(", ")} ${crit.length === 1 ? "is" : "are"} critical in the registry sample. Confirm each has an assigned care team.`,
          action: { label: "Open critical patients", run: () => { router.go("patients"); table.set({ selects: { risk: "Critical" } }); } } },
        { title: "Doctor coverage", tag: "Capacity", tone: "amber",
          body: `${esc(tight.region)}: ${fmt(tight.patients)} patients, ${tight.doctors} doctors. Approving pending doctors from this region would ease load.`,
          action: { label: "See regional comparison", run: () => router.go("analytics") } },
      ],
      chips: [
        { label: "Which features are patients using most?", href: "#analytics" },
        { label: "Show after-hours record access", run: () => { router.go("audits"); auditTable.set({ selects: { flag: "After hours" } }); } },
        { label: "Suspended facilities", run: () => { router.go("hospitals"); table.set({ selects: { status: "Suspended" } }); } },
      ],
    });
  }

  // =====================================================================
  // REGISTRIES (configs for AdminUI.mountTable)
  // =====================================================================
  const statusTone = { Active: "green", "Pending Review": "amber", Suspended: "red", "On Leave": "slate", Inactive: "red" };
  const riskTone = { Low: "green", Medium: "amber", High: "red", Critical: "red" };
  const roleStyle = { Doctor: ["green", "stethoscope"], "Lab Admin": ["violet", "flask"], "Hospital Admin": ["amber", "hospital"] };
  const scoreClass = s => (s >= 80 ? "text-brand" : s >= 60 ? "text-amber-600" : "text-red-700");
  const avatarTone = ["bg-emerald-50 text-emerald-700", "bg-sky-50 text-sky-700", "bg-violet-50 text-violet-700", "bg-amber-50 text-amber-700", "bg-rose-50 text-rose-700"];
  const avatar = name => `<span class="adm-avatar ${avatarTone[name.length % avatarTone.length]}" aria-hidden="true">${initials(name)}</span>`;
  const moreBtn = label => `<button type="button" class="adm-act adm-act--more ml-auto" data-row-more aria-label="View details for ${esc(label)}">${svg("more", 16)}</button>`;
  const statusOptions = list => [["", "All statuses"], ...[...new Set(list.map(x => x.status))].map(s => [s, s])];
  const statusStats = (list, icons = {}) => [
    { label: "In this list", value: list.length, icon: "layers", filter: { status: "" } },
    ...["Active", "Pending Review", "On Leave", "Suspended", "Inactive"].filter(s => list.some(x => x.status === s))
      .map(s => ({ label: s, value: list.filter(x => x.status === s).length, icon: icons[s] || (s === "Active" ? "checkCircle" : s === "Pending Review" ? "clock" : "alert"), iconTone: s === "Active" ? "green" : s === "Pending Review" || s === "On Leave" ? "amber" : "red", filter: { status: s } })),
  ];
  const daysWaiting = v => Math.max(0, Math.round((new Date(2026, 5, 26) - new Date(v.date)) / 864e5));

  const REGISTRIES = {
    verifications: {
      title: 'Pending <span>Verifications</span>',
      subtitle: "Review and approve applications to join the Prevntiv network.",
      headAction: () => {
        const labs = state.verifications.filter(v => v.role === "Lab Admin");
        return `<div class="flex flex-wrap items-center gap-2">${PS().autoLabs !== false && labs.length ? `<button type="button" class="adm-btn-outline" id="auto-approve-labs">${svg("zap", 14)} Auto-approve ${labs.length} NABL lab${labs.length === 1 ? "" : "s"}</button>` : ""}<span class="adm-pill adm-pill--mint !text-[13px] !px-3 !py-1.5"><strong>${state.verifications.length}</strong> Awaiting Action</span></div>`;
      },
      search: "Search by name, email, or license…",
      rows: () => state.verifications,
      rowId: v => v.id,
      searchText: v => [v.name, v.email, v.phone, v.detail, ...v.lines].join(" "),
      segment: { key: "role", options: [["", "All Roles"], ["Doctor", "Doctor"], ["Lab Admin", "Lab Admin"], ["Hospital Admin", "Hospital Admin"]] },
      sort: { label: "Sort applications", options: [["oldest", "Oldest first"], ["newest", "Newest first"]], apply: (rows, by) => [...rows].sort((a, b) => (by === "newest" ? -1 : 1) * (new Date(`${a.date} ${a.time}`) - new Date(`${b.date} ${b.time}`))) },
      pageSize: 5,
      noun: "entries",
      empty: ["All caught up", "There are no applications waiting for review."],
      columns: ["Applicant Details", "Applied Role", "Professional Details", "Submission Date", { label: "Actions", num: true }],
      row: v => {
        const [tone, icon] = roleStyle[v.role] || ["slate", "verified"];
        const d = daysWaiting(v);
        return `
          <td><button type="button" class="text-left group" data-applicant="${v.id}"><span class="block font-semibold text-slate-900 group-hover:text-brand group-hover:underline underline-offset-2">${esc(v.name)}</span><span class="block text-xs text-slate-500 mt-0.5">${esc(v.email)}</span><span class="block text-xs text-slate-500">${esc(v.phone)}</span></button></td>
          <td><span class="adm-pill adm-pill--${tone}">${svg(icon, 12)}${esc(v.role)}</span></td>
          <td><p class="font-semibold text-slate-800">${esc(v.detail)}</p>${v.lines.map(l => `<p class="text-xs text-slate-500 mt-0.5">${esc(l)}</p>`).join("")}</td>
          <td class="whitespace-nowrap"><p class="text-slate-700">${esc(v.date)}</p><p class="text-xs text-slate-400 mt-0.5">${esc(v.time)}</p><span class="kit-badge kit-badge--${d >= 4 ? "red" : d >= 2 ? "amber" : "slate"} mt-1">${d ? `${d} day${d === 1 ? "" : "s"} waiting` : "Today"}</span>${v.firstApproval ? '<span class="kit-badge kit-badge--blue mt-1 ml-1">1 of 2 approvals</span>' : ""}${v.role === "Lab Admin" && PS().autoLabs !== false ? '<span class="kit-badge kit-badge--mint mt-1 ml-1">NABL · auto-approve</span>' : ""}</td>
          <td><div class="flex justify-end gap-2">
            <button type="button" class="adm-act adm-act--reject" data-reject="${v.id}" aria-label="Reject ${esc(v.name)}">${svg("x", 15, 2.4)}</button>
            <button type="button" class="adm-act adm-act--approve" data-approve="${v.id}" aria-label="Approve ${esc(v.name)}">${svg("check", 15, 2.6)}</button>
          </div></td>`;
      },
      stats: () => {
        const by = r => state.verifications.filter(v => v.role === r).length;
        const oldest = Math.max(0, ...state.verifications.map(daysWaiting));
        return [
          { label: "Awaiting review", value: state.verifications.length, icon: "clipboard", seg: "", tone: "hero", sub: `Oldest waiting ${oldest} days` },
          { label: "Doctors", value: by("Doctor"), icon: "stethoscope", seg: "Doctor", sub: "Licence + degree checks" },
          { label: "Lab admins", value: by("Lab Admin"), icon: "flask", iconTone: "violet", seg: "Lab Admin", sub: "NABL + registration" },
          { label: "Hospital admins", value: by("Hospital Admin"), icon: "hospital", iconTone: "amber", seg: "Hospital Admin", sub: "Facility registration" },
        ];
      },
    },

    labs: {
      title: 'Lab <span>Registry</span>',
      subtitle: () => `Accredited diagnostic laboratories — the ${D.labs.length} most recently updated of ${fmt(D.kpis.totalLabs)}.`,
      headAction: () => `<button type="button" class="adm-btn-primary" data-new="labs">${svg("plus", 15, 2.4)} Register Lab</button>`,
      search: "Search by name, ID or location…",
      rows: () => D.labs,
      rowId: l => l.reg,
      searchText: l => `${l.name} ${l.reg} ${l.address}`,
      selects: [{ key: "status", label: "Filter by status", options: statusOptions(D.labs) }],
      exportCsv: rows => downloadCsv("prevntiv-labs.csv", ["Lab", "Registration No.", "Address", "Status"], rows.map(l => [l.name, l.reg, l.address, l.status])),
      pageSize: 8,
      noun: "labs",
      columns: ["Lab Name", "Registration No.", "Address", "Status", { label: "Actions", num: true }],
      row: l => `
        <td><div class="flex items-center gap-3">${avatar(l.name)}<span class="font-semibold text-slate-900">${esc(l.name)}</span></div></td>
        <td><span class="adm-mono-pill">${esc(l.reg)}</span></td>
        <td class="min-w-[240px] max-w-[340px] text-[12.5px] leading-relaxed">${esc(l.address)}</td>
        <td><span class="adm-pill adm-pill--${statusTone[l.status]}">${esc(l.status)}</span></td>
        <td>${moreBtn(l.name)}</td>`,
      detail: l => [["Lab name", l.name], ["Registration no.", l.reg], ["Address", l.address], ["Status", l.status]],
      stats: () => statusStats(D.labs),
      statuses: ["Active", "Suspended"],
    },

    patients: {
      title: 'Patient <span>Registry</span>',
      subtitle: () => `Recently active patients (${D.patients.length} of ${fmt(D.kpis.totalPatients)}). Search covers this list.`,
      headAction: () => `<button type="button" class="adm-btn-primary" data-new="patients">${svg("plus", 15, 2.4)} New Patient</button>`,
      search: "Search patients by name or ID…",
      rows: () => D.patients,
      rowId: p => p.healthId,
      searchText: p => `${p.name} ${p.healthId}`,
      selects: [{ key: "risk", label: "Filter by risk level", options: [["", "All risk levels"], ["Low", "Low"], ["Medium", "Medium"], ["High", "High"], ["Critical", "Critical"]] }],
      sort: { label: "Sort patients", options: [["name", "Name (A–Z)"], ["score-desc", "Health score: high → low"], ["score-asc", "Health score: low → high"]],
        apply: (rows, by) => [...rows].sort(by === "score-desc" ? (a, b) => b.score - a.score : by === "score-asc" ? (a, b) => a.score - b.score : (a, b) => a.name.localeCompare(b.name)) },
      exportCsv: rows => downloadCsv("prevntiv-patients.csv", ["Name", "Gender", "Age", "Health ID", "Risk", "Score"], rows.map(p => [p.name, p.gender, p.age, p.healthId, p.risk, p.score])),
      pageSize: 8,
      noun: "patients",
      columns: ["Name", "Health ID", "Risk Level", { label: "Health Score", num: true }, { label: "<span class='sr-only'>Actions</span>", num: true }],
      row: p => `
        <td><div class="flex items-center gap-3">${avatar(p.name)}<div><p class="font-semibold text-slate-900">${esc(p.name)}</p><p class="text-xs text-slate-500">${p.gender}, ${p.age}</p></div></div></td>
        <td><span class="adm-mono">${esc(p.healthId)}</span></td>
        <td><span class="adm-pill adm-pill--${riskTone[p.risk]}">${esc(p.risk)}</span></td>
        <td class="is-num"><div class="inline-flex items-center gap-3"><div class="kit-progress w-20 hidden sm:block"><i style="width:${p.score}%;background:${p.score >= 80 ? "#029C6B" : p.score >= 60 ? "#D97706" : "#B91C1C"}"></i></div><span class="text-xl font-bold ${scoreClass(p.score)}">${p.score}</span></div></td>
        <td class="w-12">${moreBtn(p.name)}</td>`,
      detail: p => [["Name", p.name], ["Gender / age", `${p.gender}, ${p.age}`], ["Health ID", p.healthId], ["Risk level", p.risk], ["Health score", `${p.score} / 100`]],
      stats: () => {
        const by = r => D.patients.filter(p => p.risk === r).length;
        const avg = Math.round(D.patients.reduce((s, p) => s + p.score, 0) / D.patients.length);
        return [
          { label: "In this list", value: D.patients.length, icon: "users", filter: { risk: "" }, sub: `Avg score ${avg}` },
          { label: "Low risk", value: by("Low"), icon: "checkCircle", filter: { risk: "Low" } },
          { label: "Medium risk", value: by("Medium"), icon: "activity", iconTone: "amber", filter: { risk: "Medium" } },
          { label: "High risk", value: by("High"), icon: "trendDown", iconTone: "red", filter: { risk: "High" } },
          { label: "Critical", value: by("Critical"), icon: "alert", iconTone: "red", filter: { risk: "Critical" }, tone: "alert" },
        ];
      },
    },

    hospitals: {
      title: 'Hospital <span>Registry</span>',
      subtitle: () => `Accredited facilities — the ${D.hospitals.length} most recently updated of ${fmt(D.kpis.totalHospitals)}.`,
      headAction: () => `<button type="button" class="adm-btn-primary" data-new="hospitals">${svg("plus", 15, 2.4)} New Facility</button>`,
      search: "Search hospitals, IDs…",
      rows: () => D.hospitals,
      rowId: h => h.reg,
      searchText: h => `${h.name} ${h.city} ${h.reg}`,
      selects: [{ key: "status", label: "Filter by status", options: statusOptions(D.hospitals) }],
      sort: { label: "Sort facilities", options: [["name", "Name (A–Z)"], ["beds", "Largest first"]], apply: (rows, by) => [...rows].sort(by === "beds" ? (a, b) => b.beds - a.beds : (a, b) => a.name.localeCompare(b.name)) },
      exportCsv: rows => downloadCsv("prevntiv-hospitals.csv", ["Facility", "City", "Registration No.", "Beds", "Status"], rows.map(h => [h.name, h.city, h.reg, h.beds, h.status])),
      pageSize: 8,
      noun: "entries",
      columns: ["Facility Name", "Registration No.", { label: "Capacity", num: true }, "Status", { label: "Actions", num: true }],
      row: h => `
        <td><div class="flex items-center gap-3">${avatar(h.name)}<div><p class="font-semibold text-slate-900">${esc(h.name)}</p><p class="text-xs text-slate-500">${esc(h.city)}</p></div></div></td>
        <td><span class="adm-mono">${esc(h.reg)}</span></td>
        <td class="is-num whitespace-nowrap text-slate-800">${fmt(h.beds)} Beds</td>
        <td><span class="adm-pill adm-pill--${statusTone[h.status]}">${esc(h.status)}</span></td>
        <td>${moreBtn(h.name)}</td>`,
      detail: h => [["Facility", h.name], ["Location", h.city], ["Registration no.", h.reg], ["Capacity", `${fmt(h.beds)} beds`], ["Status", h.status]],
      stats: () => [...statusStats(D.hospitals), { label: "Network beds", value: D.hospitals.filter(h => h.status === "Active").reduce((s, h) => s + h.beds, 0), icon: "bed", iconTone: "blue", sub: "Active facilities" }],
      statuses: ["Active", "Suspended"],
    },

    doctors: {
      title: 'Doctor <span>Registry</span>',
      subtitle: () => `Clinicians, specializations and licensing — the ${D.doctors.length} most recently updated of ${fmt(D.kpis.totalDoctors)}.`,
      headAction: () => `<button type="button" class="adm-btn-primary" data-new="doctors">${svg("plus", 15, 2.4)} New Doctor</button>`,
      search: "Search doctors by name or ID…",
      rows: () => D.doctors,
      rowId: d => d.id,
      searchText: d => `${d.name} ${d.id} ${d.specialization} ${d.license}`,
      selects: [
        { key: "status", label: "Filter by status", options: statusOptions(D.doctors) },
        { key: "specialization", label: "Filter by specialization", options: [["", "All specializations"], ...[...new Set(D.doctors.map(d => d.specialization))].sort().map(s => [s, s])] },
      ],
      exportCsv: rows => downloadCsv("prevntiv-doctors.csv", ["Name", "ID", "Specialization", "License", "Status"], rows.map(d => [d.name, d.id, d.specialization, d.license, d.status])),
      pageSize: 8,
      noun: "doctors",
      columns: ["Name", "Specialization", "License", "Status", { label: "<span class='sr-only'>Actions</span>", num: true }],
      row: d => `
        <td><div class="flex items-center gap-3">${avatar(d.name)}<div><p class="font-semibold text-slate-900">${esc(d.name)}</p><p class="text-xs text-slate-500">ID: ${esc(d.id)}</p></div></div></td>
        <td class="text-slate-700">${esc(d.specialization)}</td>
        <td><span class="adm-mono">${esc(d.license)}</span></td>
        <td><span class="adm-pill adm-pill--${statusTone[d.status]}">${esc(d.status)}</span></td>
        <td class="w-12">${moreBtn(d.name)}</td>`,
      detail: d => [["Name", d.name], ["Doctor ID", d.id], ["Specialization", d.specialization], ["License", d.license], ["Status", d.status]],
      stats: () => statusStats(D.doctors, { "On Leave": "calendar" }),
      statuses: ["Active", "On Leave", "Inactive"],
    },

    notifications: {
      title: 'Platform <span>Notifications</span>',
      subtitle: "Alerts and updates from across the Prevntiv network.",
      headAction: () => "",
      search: "Search notifications…",
      rows: () => state.notifications,
      searchText: n => `${n.title} ${n.body}`,
      segment: { key: "read", options: [["", "All"], ["unread", "Unread"]], match: (n, v) => (v === "unread" ? !n.read : true) },
      tools: () => `<button type="button" class="adm-btn-primary" id="mark-all-read" ${state.notifications.some(n => !n.read) ? "" : "disabled aria-disabled='true'"}>${svg("check", 15, 2.4)} Mark All as Read</button>`,
      pageSize: 8,
      noun: "notifications",
      empty: ["You're all caught up", "No notifications match this view."],
      columns: ["Message", "Status", { label: "Action", num: true }],
      row: n => `
        <td><div class="flex items-start gap-3">
          <span class="adm-feed-icon tone-${n.tone} mt-0.5">${svg(n.icon, 16, 1.8)}</span>
          <div class="min-w-0 max-w-[620px]">
            <p class="${n.read ? "font-medium text-slate-600" : "font-semibold text-slate-900"}">${esc(n.title)}</p>
            <p class="text-[12.5px] leading-relaxed text-slate-500 mt-0.5">${esc(n.body)}</p>
            <p class="text-[11.5px] text-slate-400 mt-1">${esc(n.time)}</p>
          </div></div></td>
        <td><span class="adm-pill adm-pill--${n.read ? "slate" : "red"}">${n.read ? "Read" : "Unread"}</span></td>
        <td class="is-num">${n.read ? "" : `<button type="button" class="adm-btn-outline adm-btn-sm" data-mark-read="${n.id}">Mark as Read</button>`}</td>`,
    },
  };

  let table = null;
  let currentRegistry = "";

  function openRegistry(name) {
    const cfg = REGISTRIES[name];
    currentRegistry = name;
    $("#reg-title").innerHTML = cfg.title;
    $("#reg-subtitle").textContent = typeof cfg.subtitle === "function" ? cfg.subtitle() : cfg.subtitle;
    $("#reg-head").classList.toggle("adm-head--center", name === "notifications");
    $("#reg-head-action").innerHTML = cfg.headAction();
    table = mountTable($("#reg-table"), { ...cfg, onRender: (_, st) => syncRegStats(st) });
    table.body.addEventListener("click", onRowClick);
    $("[data-t='tools']", $("#reg-table")).addEventListener("click", onToolClick);
  }

  function syncRegStats(st) {
    const cfg = REGISTRIES[currentRegistry];
    if (!cfg?.stats) { $("#reg-stats").innerHTML = ""; return; }
    $("#reg-stats").innerHTML = cfg.stats().map((it, i) => {
      const on = it.seg !== undefined ? st.segment === it.seg : it.filter ? Object.entries(it.filter).every(([k, v]) => (st.selects[k] || "") === v) && !st.q : undefined;
      return K.stat({ ...it, value: fmt(it.value), action: it.filter || it.seg !== undefined ? `reg-${i}` : undefined, pressed: on });
    }).join("");
  }
  $("#reg-stats").addEventListener("click", e => {
    const b = e.target.closest("[data-stat]");
    if (!b || !table) return;
    const it = REGISTRIES[currentRegistry].stats()[+b.dataset.stat.split("-")[1]];
    if (it.seg !== undefined) table.set({ q: "", segment: it.seg });
    else if (it.filter) table.set({ q: "", selects: it.filter });
  });

  function onRowClick(e) {
    const a = e.target.closest("[data-approve]");
    if (a) return approve(a.dataset.approve);
    const r = e.target.closest("[data-reject]");
    if (r) return reject(r.dataset.reject);
    const ap = e.target.closest("[data-applicant]");
    if (ap) return openApplicant(ap.dataset.applicant);
    const m = e.target.closest("[data-mark-read]");
    if (m) return markRead(m.dataset.markRead);
    const more = e.target.closest("[data-row-more]");
    if (more) {
      const row = table.rowFor(more);
      if (row) openRecord(currentRegistry, row);
    }
  }

  function openRecord(reg, row) {
    const cfg = REGISTRIES[reg];
    openDrawer(row.name, cfg.detail(row), "");
    const acts = $("#drawer-actions");
    if (cfg.statuses) {
      acts.innerHTML = `<p class="kit-micro mb-2">Change status</p><div class="flex flex-wrap gap-2">${cfg.statuses.filter(s => s !== row.status).map(s => `<button type="button" class="adm-btn-${s === "Active" ? "primary" : "outline"} adm-btn-sm" data-set-status="${s}">${s === "Active" ? (row.status === "Pending Review" ? "Approve & activate" : "Activate") : s === "Suspended" ? "Suspend" : `Mark ${s.toLowerCase()}`}</button>`).join("")}</div>`;
      acts.onclick = e => {
        const b = e.target.closest("[data-set-status]");
        if (!b) return;
        const prev = row.status;
        row.status = b.dataset.setStatus;
        closeDrawer();
        table.render({ flashId: cfg.rowId(row) });
        toast(`${row.name} is now ${row.status.toLowerCase()}`, "", { tone: row.status === "Suspended" || row.status === "Inactive" ? "danger" : "success", undo: () => { row.status = prev; table.render({ flashId: cfg.rowId(row) }); } });
      };
    } else if (reg === "patients") {
      acts.innerHTML = `<button type="button" class="adm-btn-${row.risk === "Critical" || row.risk === "High" ? "primary" : "outline"} w-full" data-escalate>${svg("flag", 14)} Escalate to care team</button>`;
      acts.onclick = e => {
        if (!e.target.closest("[data-escalate]")) return;
        closeDrawer();
        state.notifications.unshift({ id: `n-esc-${Date.now()}`, icon: "alert", tone: "red", title: `Care team review requested: ${row.name}`, body: `${row.healthId} · ${row.risk} risk, health score ${row.score}. Escalated from the Patient Registry.`, time: "Just now", read: false });
        syncCounts();
        toast("Escalation recorded", `${row.name} was added to Notifications for care-team review. Delivery needs the clinician API.`);
      };
    }
  }

  function openApplicant(id) {
    const v = state.verifications.find(x => x.id === id);
    if (!v) return;
    const [tone, icon] = roleStyle[v.role] || ["slate", "verified"];
    const docs = v.role === "Doctor" ? [["Medical licence (NMC registry)", true], ["Degree certificate", true], ["Government photo ID", true], ["Clinic address proof", daysWaiting(v) % 2 === 0]]
      : v.role === "Lab Admin" ? [["NABL accreditation", true], ["Lab registration certificate", true], ["Authorised signatory ID", daysWaiting(v) % 2 === 1]]
        : [["Clinical establishment registration", true], ["Fire & safety NOC", daysWaiting(v) % 2 === 0], ["Authorised signatory ID", true]];
    const ok = docs.filter(d => d[1]).length;
    K.panel(v.name, `
      <div class="flex items-center gap-2"><span class="adm-pill adm-pill--${tone}">${svg(icon, 12)}${esc(v.role)}</span><span class="kit-badge kit-badge--slate">${daysWaiting(v)} days waiting</span></div>
      <dl class="kit-kv mt-5"><div><dt>Organisation / specialty</dt><dd>${esc(v.detail)}</dd></div><div><dt>Submitted</dt><dd>${esc(v.date)}, ${esc(v.time)}</dd></div><div><dt>Email</dt><dd class="break-all">${esc(v.email)}</dd></div><div><dt>Phone</dt><dd>${esc(v.phone)}</dd></div></dl>
      <div class="flex items-center justify-between mt-6"><p class="kit-micro">Document checks</p><span class="text-xs font-semibold ${ok === docs.length ? "text-brand" : "text-amber-700"}">${ok}/${docs.length} verified</span></div>
      <ul class="mt-2 space-y-2">${docs.map(([d, good]) => `<li class="flex items-center gap-2.5 rounded-xl border ${good ? "border-emerald-100 bg-emerald-50/50" : "border-amber-200 bg-amber-50/60"} px-3 py-2.5 text-[13px]"><span class="${good ? "text-brand" : "text-amber-600"}">${svg(good ? "checkCircle" : "alert", 15)}</span><span class="flex-1 text-slate-700">${d}</span><span class="text-[11px] font-semibold ${good ? "text-brand" : "text-amber-700"}">${good ? "Verified" : "Needs review"}</span></li>`).join("")}</ul>
      <p class="mt-4 text-xs text-slate-500">${v.lines.map(esc).join(" · ")}</p>`,
      `<div class="grid grid-cols-2 gap-2"><button type="button" class="adm-btn-outline" data-panel-reject>Reject</button><button type="button" class="adm-btn-primary" data-panel-approve>Approve</button></div>`);
    $("#drawer-actions").onclick = e => {
      if (e.target.closest("[data-panel-approve]")) { closeDrawer(); approve(id); }
      if (e.target.closest("[data-panel-reject]")) { closeDrawer(); reject(id); }
    };
  }

  function onToolClick(e) {
    if (!e.target.closest("#mark-all-read")) return;
    const changed = state.notifications.filter(n => !n.read);
    if (!changed.length) return;
    changed.forEach(n => { n.read = true; });
    syncCounts();
    table.render({ tools: true });
    toast("All notifications marked as read", "", {
      undo: () => {
        changed.forEach(n => { n.read = false; });
        syncCounts();
        if (currentRegistry === "notifications") table.render({ tools: true });
      },
    });
  }

  // ---------- New records ----------
  const NEW = {
    patients: () => K.form({
      title: "New patient", subtitle: "Creates a Prevntiv Health ID for the patient.", icon: "userPlus", submitLabel: "Create patient",
      fields: [
        { name: "name", label: "Full name", required: true, placeholder: "e.g. Kiran Bedi", full: true },
        { name: "gender", label: "Gender", type: "select", options: ["Female", "Male", "Other"], value: "Female" },
        { name: "age", label: "Age", type: "number", min: 0, max: 120, required: true },
        { name: "risk", label: "Initial risk level", type: "select", options: ["Low", "Medium", "High", "Critical"], value: "Low" },
        { name: "score", label: "Health score", type: "number", min: 1, max: 100, value: "80" },
      ],
      onSubmit: v => {
        const p = { name: v.name, gender: v.gender, age: Number(v.age), healthId: `#PR-${Math.floor(1000 + Math.random() * 9000)}${String.fromCharCode(75 + D.patients.length % 14)}`, risk: v.risk, score: Number(v.score) || 80 };
        D.patients.unshift(p); D.kpis.totalPatients++;
        afterNew("patients", p.healthId, `${p.name} added with Health ID ${p.healthId}.`);
      },
    }),
    doctors: () => K.form({
      title: "New doctor", subtitle: "Doctors added here skip the public application but still need a valid licence.", icon: "stethoscope", submitLabel: "Add doctor",
      fields: [
        { name: "name", label: "Full name", required: true, placeholder: "e.g. Dr. Aisha Khan", full: true },
        { name: "specialization", label: "Specialization", type: "select", options: [...new Set(D.doctors.map(d => d.specialization))].sort(), required: true, placeholder: "Select" },
        { name: "license", label: "Licence number", required: true, placeholder: "MCI-000000", pattern: /^MCI-\d{6}$/i, patternMsg: "Use the format MCI-000000." },
        { name: "status", label: "Status", type: "select", options: ["Active", "On Leave"], value: "Active" },
      ],
      validate: v => ({ name: /^dr\.?\s/i.test(v.name) ? "" : "Doctors are listed with the “Dr.” prefix.", license: D.doctors.some(d => d.license.toUpperCase() === v.license.toUpperCase()) ? "This licence is already registered." : "" }),
      onSubmit: v => {
        const d = { name: v.name, id: `D-${4140 + D.doctors.length}`, specialization: v.specialization, license: v.license.toUpperCase(), status: v.status };
        D.doctors.unshift(d); D.kpis.totalDoctors++;
        afterNew("doctors", d.id, `${d.name} (${d.id}) is now in the registry.`);
      },
    }),
    hospitals: () => K.form({
      title: "New facility", subtitle: "New facilities start in Pending Review until documents are verified.", icon: "hospital", submitLabel: "Register facility",
      fields: [
        { name: "name", label: "Facility name", required: true, full: true, placeholder: "e.g. CareWell Multispeciality" },
        { name: "city", label: "City, State", required: true, placeholder: "e.g. Lucknow, Uttar Pradesh" },
        { name: "beds", label: "Bed capacity", type: "number", min: 10, max: 5000, required: true },
      ],
      onSubmit: v => {
        const h = { name: v.name, city: v.city, reg: `REG-2026-${Math.floor(1000 + Math.random() * 9000)}K`, beds: Number(v.beds), status: "Pending Review" };
        D.hospitals.unshift(h);
        afterNew("hospitals", h.reg, `${h.name} registered as ${h.reg}. It's pending review.`);
      },
    }),
    labs: () => K.form({
      title: "Register lab", subtitle: "New labs start in Pending Review until NABL accreditation is confirmed.", icon: "flask", submitLabel: "Register lab",
      fields: [
        { name: "name", label: "Lab name", required: true, full: true, placeholder: "e.g. Healthians Diagnostics" },
        { name: "address", label: "Address", type: "textarea", required: true, rows: 2, placeholder: "Street, area, city, PIN" },
      ],
      validate: v => ({ address: v.address.length < 12 ? "Enter the full address." : "" }),
      onSubmit: v => {
        const l = { name: v.name, reg: `REG-2026-${Math.floor(1000 + Math.random() * 9000)}`, address: v.address, status: "Pending Review" };
        D.labs.unshift(l);
        afterNew("labs", l.reg, `${l.name} registered as ${l.reg}. It's pending review.`);
      },
    }),
  };
  function afterNew(reg, id, msg) {
    if (currentRegistry === reg) {
      // Clear filters and search for the new record so it's visible whatever view was active.
      const row = REGISTRIES[reg].rows().find(r => REGISTRIES[reg].rowId(r) === id);
      const st = table.state();
      table.set({ q: row?.name || "", segment: "", selects: Object.fromEntries(Object.keys(st.selects).map(k => [k, ""])) });
      table.render({ flashId: id });
      const sub = REGISTRIES[reg].subtitle;
      $("#reg-subtitle").textContent = typeof sub === "function" ? sub() : sub;
    }
    renderDashboard();
    toast("Record created", msg);
  }

  // ---------- Verification actions ----------
  function approve(id) {
    const idx = state.verifications.findIndex(v => v.id === id);
    if (idx < 0) return;
    const v = state.verifications[idx];
    // Settings → "Two reviewers for hospitals": the first approval is recorded, the second one admits.
    if (v.role === "Hospital Admin" && PS().dualReview && !v.firstApproval) {
      v.firstApproval = "You";
      afterVerificationChange(v.id);
      toast("First approval recorded", `${v.name} needs a second admin's approval before joining (Settings → two reviewers for hospitals).`, { tone: "info", undo: () => { delete v.firstApproval; afterVerificationChange(v.id); } });
      return;
    }
    const [item] = state.verifications.splice(idx, 1);
    afterVerificationChange();
    toast("Verification Approved", `${item.name} has been successfully added to the network.`, {
      undo: () => { state.verifications.splice(idx, 0, item); afterVerificationChange(item.id); },
    });
  }

  let pendingReject = null;
  function reject(id) {
    const item = state.verifications.find(v => v.id === id);
    if (!item) return;
    pendingReject = id;
    $("#confirm-title").textContent = `Reject ${item.name}'s application?`;
    $("#confirm-body").textContent = `They applied as ${item.role} (${item.detail}). They'll be notified and can re-apply later.`;
    $("#confirm-reason").value = "";
    $("#adm-confirm").showModal();
  }

  $("#adm-confirm").addEventListener("close", () => {
    const dlg = $("#adm-confirm");
    const id = pendingReject;
    pendingReject = null;
    if (dlg.returnValue !== "confirm" || !id) return;
    const idx = state.verifications.findIndex(v => v.id === id);
    if (idx < 0) return;
    const [item] = state.verifications.splice(idx, 1);
    afterVerificationChange();
    toast("Application Rejected", `${item.name} will be notified${$("#confirm-reason").value.trim() ? " with your reason" : ""}.`, {
      tone: "danger",
      undo: () => { state.verifications.splice(idx, 0, item); afterVerificationChange(item.id); },
    });
  });

  function afterVerificationChange(flashId) {
    syncCounts();
    renderDashInsights();
    if (currentRegistry === "verifications") {
      $("#reg-head-action").innerHTML = REGISTRIES.verifications.headAction();
      table.render({ flashId });
    }
  }

  // ---------- Notification actions ----------
  function markRead(id) {
    const n = state.notifications.find(x => x.id === id);
    if (n) n.read = true;
    syncCounts();
    table.render({ tools: true });
    ($("[data-mark-read]") || table.search).focus();
  }

  // =====================================================================
  // ANALYTICS
  // =====================================================================
  let anRange = "12", growthMetric = "patients", regionMetric = "patients";
  function renderAnalytics() {
    const n = Number(anRange);
    const sl = a => a.slice(-n);
    const first = a => sl(a)[0], last = a => a[a.length - 1];
    $("#an-stats").innerHTML = [
      K.stat({ label: "Patient growth", value: `+${pctChange(last(G.patients), first(G.patients))}%`, icon: "users", tone: "hero", sub: `${fmt(first(G.patients))} → ${fmt(last(G.patients))}`, spark: sl(G.patients) }),
      K.stat({ label: "Active doctors", value: fmt(last(G.doctors)), icon: "stethoscope", iconTone: "blue", sub: `+${last(G.doctors) - first(G.doctors)} in ${n} months`, spark: sl(G.doctors), href: "#doctors" }),
      K.stat({ label: "Appointments / month", value: fmt(last(G.appointments)), icon: "calendar", iconTone: "violet", spark: sl(G.appointments), delta: { value: pctChange(last(G.appointments), G.appointments[10]), title: "vs last month" } }),
      K.stat({ label: "Reports / month", value: fmt(last(G.reports)), icon: "report", spark: sl(G.reports), delta: { value: pctChange(last(G.reports), G.reports[10]) } }),
      K.stat({ label: "Patients per doctor", value: (last(G.patients) / last(G.doctors)).toFixed(1), icon: "target", iconTone: "amber", sub: `was ${(first(G.patients) / first(G.doctors)).toFixed(1)}`, delta: { value: 1, label: `${((last(G.patients) / last(G.doctors)) - (first(G.patients) / first(G.doctors))).toFixed(1)}`, dir: "up", good: false } }),
    ].join("");

    const names = { patients: "Patients", doctors: "Doctors", appointments: "Appointments", reports: "Lab reports" };
    $("#growth-sub").textContent = `${names[growthMetric]}, last ${n} months`;
    K.line($("#growth-chart"), {
      labels: sl(G.months), height: 250, ariaLabel: `${names[growthMetric]} over time`,
      series: [{ name: names[growthMetric], color: "#029C6B", values: sl(G[growthMetric]) }],
      min: growthMetric === "doctors" ? 400 : undefined,
    });

    const top = D.funnel[0].value;
    $("#funnel").innerHTML = D.funnel.map((f, i) => `
      <div>
        <div class="flex justify-between text-[12.5px]"><span class="font-semibold text-slate-700">${esc(f.stage)}</span><span class="tabular-nums font-bold">${fmt(f.value)} ${i ? `<span class="text-[11px] font-semibold ${f.value / D.funnel[i - 1].value < 0.8 ? "text-amber-700" : "text-slate-400"}">${Math.round((f.value / D.funnel[i - 1].value) * 100)}%</span>` : ""}</span></div>
        <div class="mt-1.5 h-7 rounded-lg bg-slate-100 overflow-hidden"><div class="h-full rounded-lg" style="width:${(f.value / top) * 100}%;background:linear-gradient(90deg,#029C6B,#34D399);opacity:${1 - i * 0.15}"></div></div>
      </div>`).join("") + `<p class="text-[12px] text-slate-500 pt-2">Biggest drop-off: <strong class="text-slate-700">document upload</strong> (${Math.round((1 - D.funnel[1].value / D.funnel[0].value) * 100)}% of applicants never upload).</p>`;

    $("#adoption").innerHTML = K.hbars(D.adoption.map(a => ({ label: a.feature, value: a.pct, display: `${a.pct}%`, color: a.pct >= 50 ? "#029C6B" : a.pct >= 30 ? "#34D399" : "#A7F3D0" })), { max: 100 });

    const rm = { patients: "Patients", doctors: "Doctors", hospitals: "Hospitals", labs: "Labs" };
    K.bars($("#region-chart"), {
      labels: D.regions.map(r => r.region), height: 210, ariaLabel: `${rm[regionMetric]} by region`,
      series: [{ name: rm[regionMetric], color: "#6366F1", values: D.regions.map(r => r[regionMetric]) }],
      onClick: i => openRegion(D.regions[i].region),
    });

    const lowest = [...D.adoption].sort((a, b) => a.pct - b.pct)[0];
    K.insight($("#an-si"), {
      storeKey: "analytics", title: "Prevntiv SI · What this means", subtitle: "Read-out of the charts above",
      summary: `Patients grew <strong>${pctChange(last(G.patients), first(G.patients))}%</strong> over ${n} months while doctors grew <strong>${pctChange(last(G.doctors), first(G.doctors))}%</strong>, so each doctor now serves more patients. <strong>${esc(D.adoption[0].feature)}</strong> is the most used feature (${D.adoption[0].pct}%); <strong>${esc(lowest.feature)}</strong> is used by only ${lowest.pct}% of patients and is the clearest discovery opportunity.`,
      cards: [
        { title: "Grow supply", tag: "Doctors", tone: "amber", body: "Patient growth is outpacing doctor onboarding. Clearing the doctor backlog first keeps consultation wait times stable.", action: { label: "Review doctor applications", run: () => { router.go("verifications"); table.set({ segment: "Doctor" }); } } },
        { title: "Fix onboarding drop-off", tag: `${Math.round((1 - D.funnel[1].value / D.funnel[0].value) * 100)}% lost`, tone: "red", body: "Most applicants stall at document upload. A reminder to applicants with incomplete uploads usually recovers a third of them.", action: { label: "Send upload reminders", run: () => toast("Reminder batch recorded", `${D.funnel[0].value - D.funnel[1].value} applicants selected. Sending needs the messaging service, which isn't connected yet.`, { tone: "info" }) } },
        { title: "Promote a feature", tag: lowest.feature, tone: "violet", body: `Only ${lowest.pct}% of patients use ${esc(lowest.feature.toLowerCase())}. Feature it in the next patient-app announcement.`, action: { label: "Draft announcement", run: () => announce(lowest.feature) } },
      ],
    });
  }

  function announce(feature) {
    K.form({
      title: "Patient-app announcement", subtitle: "Shown on the patient dashboard as an SI tip.", icon: "send", submitLabel: "Schedule",
      fields: [
        { name: "title", label: "Headline", value: `Try ${feature}`, required: true, full: true },
        { name: "body", label: "Message", type: "textarea", value: `${feature} keeps your care team in the loop. Open Settings → Sharing to get started.`, required: true },
        { name: "audience", label: "Audience", type: "select", options: ["All active patients", "Patients not using this feature", "High-risk patients only"], value: "Patients not using this feature" },
        { name: "when", label: "Send on", type: "date", value: "2026-07-01", required: true },
      ],
      onSubmit: v => toast("Announcement saved", `“${v.title}” for ${v.audience.toLowerCase()} on ${new Date(v.when).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}. Publishing needs the content API, which isn't connected yet.`, { tone: "info" }),
    });
  }

  // =====================================================================
  // AUDITS
  // =====================================================================
  function seeded(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const AUDIT = (() => {
    const rnd = seeded(9);
    const ops = [...D.doctors.slice(0, 6).map(d => [d.name, "Doctor"]), ["Priya Sharma", "Lab Admin"], ["Amit Patel", "Hospital Admin"], ["SysAdmin_01", "Admin"], ["Karthik Iyer", "Admin"]];
    const acts = ["View", "View", "View", "View", "Update", "Update", "Export", "Share"];
    const out = D.auditTrail.map((a, i) => ({ ...a, id: `ev${i}`, hour: Number(a.time.split(", ")[1].split(":")[0]), ip: "10.4.2.18" }));
    let t = 13 * 60 + 40;
    for (let i = 0; i < 52; i++) {
      t -= Math.round(8 + rnd() * 30);
      const mins = (t + 1440) % 1440;
      const [op, role] = ops[Math.floor(rnd() * ops.length)];
      const p = D.patients[Math.floor(rnd() * D.patients.length)];
      const hh = Math.floor(mins / 60), mm = mins % 60;
      const day = t < 0 ? "25 Jun 2026" : "26 Jun 2026";
      out.push({ id: `ev${i + 3}`, time: `${day}, ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`, hour: hh, operator: op, role, patient: p.name, patientId: p.healthId.replace("#", ""), action: acts[Math.floor(rnd() * acts.length)], ip: `10.4.${Math.floor(rnd() * 9)}.${Math.floor(10 + rnd() * 200)}` });
    }
    out.forEach(e => {
      const after = e.hour >= 22 || e.hour < 6;
      e.baseFlag = after && (e.action !== "View" || e.role === "Admin") ? "After hours" : e.action === "Export" && e.role !== "Doctor" ? "Bulk export" : "";
      e.flag = e.baseFlag;
      e.hourKey = String(e.hour);
    });
    return out;
  })();
  let auditTable = null;
  function renderAudits() {
    // Settings → "Flag after-hours record access" decides whether after-hours events are flagged.
    AUDIT.forEach(e => { e.flag = e.baseFlag === "After hours" && PS().flagAfterHours === false ? "" : e.baseFlag; });
    const flagged = AUDIT.filter(e => e.flag);
    $("#au-stats").innerHTML = [
      K.stat({ label: "Events (24 h)", value: AUDIT.length, icon: "eye", tone: "hero", sub: `${new Set(AUDIT.map(e => e.operator)).size} operators` }),
      K.stat({ label: "Flagged", value: flagged.length, icon: "flag", iconTone: "red", tone: flagged.length ? "alert" : "", sub: "Needs compliance review", action: "flagged" }),
      K.stat({ label: "Exports", value: AUDIT.filter(e => e.action === "Export").length, icon: "download", iconTone: "violet", sub: "Records leaving the platform", action: "Export" }),
      K.stat({ label: "Updates", value: AUDIT.filter(e => e.action === "Update").length, icon: "activity", iconTone: "amber", sub: "Record changes", action: "Update" }),
      K.stat({ label: "Patients accessed", value: new Set(AUDIT.map(e => e.patientId)).size, icon: "users", iconTone: "blue", sub: "Unique records" }),
    ].join("");
    const hours = Array.from({ length: 24 }, (_, h) => h);
    const count = (h, after) => AUDIT.filter(e => e.hour === h && (after ? (h >= 22 || h < 6) : !(h >= 22 || h < 6))).length;
    K.bars($("#au-chart"), {
      labels: hours.map(h => `${String(h).padStart(2, "0")}`), stacked: true, height: 170, ariaLabel: "Record access by hour",
      series: [{ name: "Business hours", color: "#029C6B", values: hours.map(h => count(h, false)) }, { name: "After hours", color: "#F59E0B", values: hours.map(h => count(h, true)) }],
      onClick: i => { auditTable.set({ selects: { hourKey: String(i) } }); $("#au-clear-hour").hidden = false; },
    });
    const roleTone = { Doctor: "blue", Admin: "amber", "Lab Admin": "violet", "Hospital Admin": "orange" };
    const actionTone = { View: "green", Export: "violet", Update: "orange", Share: "blue" };
    auditTable = mountTable($("#au-table"), {
      search: "Search operator, patient or IP…",
      rows: () => AUDIT,
      rowId: e => e.id,
      rowClass: e => (e.flag ? "is-critical" : ""),
      searchText: e => `${e.operator} ${e.patient} ${e.patientId} ${e.ip} ${e.role}`,
      segment: { key: "action", options: [["", "All actions"], ["View", "View"], ["Update", "Update"], ["Export", "Export"], ["Share", "Share"]] },
      selects: [
        { key: "role", label: "Filter by role", options: [["", "All roles"], ["Doctor", "Doctor"], ["Lab Admin", "Lab Admin"], ["Hospital Admin", "Hospital Admin"], ["Admin", "Admin"]] },
        { key: "flag", label: "Filter by flag", options: [["", "All events"], ["any", "Any flag"], ["After hours", "After hours"], ["Bulk export", "Bulk export"]], match: (e, v) => (v === "any" ? !!e.flag : e.flag === v) },
        { key: "hourKey", label: "Filter by hour", options: [["", "Any hour"], ...hours.map(h => [String(h), `${String(h).padStart(2, "0")}:00–${String(h).padStart(2, "0")}:59`])] },
      ],
      exportCsv: rows => {
        const go = reason => downloadCsv("prevntiv-audit-log.csv", ["Time", "Operator", "Role", "Patient", "Patient ID", "Action", "IP", "Flag", "Export reason"], rows.map(e => [e.time, e.operator, e.role, e.patient, e.patientId, e.action, e.ip, e.flag, reason]));
        if (PS().exportReason === false) { go(""); return true; }
        // Settings → "Require a reason for exports".
        K.form({
          title: "Why are you exporting this log?", subtitle: `${rows.length} events will be exported. The reason is written into the file.`, icon: "download", submitLabel: "Export CSV",
          fields: [{ name: "reason", label: "Reason", type: "select", required: true, placeholder: "Choose a reason", options: ["Compliance review", "Incident investigation", "Patient data request (DPDP)", "Internal audit"] }],
          onSubmit: v => { go(v.reason); toast("Export ready", `${rows.length} events exported with reason “${v.reason}”.`, { ms: 3000 }); },
        });
        return false;
      },
      pageSize: 10,
      noun: "events",
      columns: ["Time", "Operator", "Role", "Patient", "Action", "Source IP", { label: "Review", num: true }],
      onRender: (_, st) => { $("#au-clear-hour").hidden = !st.selects.hourKey; $$("[data-stat]", $("#au-stats")).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.stat === "flagged" ? !!st.selects.flag : b.dataset.stat === st.segment))); },
      row: e => `
        <td class="whitespace-nowrap">${esc(e.time)}</td>
        <td class="!text-slate-900 font-semibold whitespace-nowrap">${esc(e.operator)}</td>
        <td><span class="adm-pill adm-pill--${roleTone[e.role] || "slate"}">${esc(e.role)}</span></td>
        <td><span class="block text-slate-700">${esc(e.patient)}</span><span class="adm-mono text-[11px] text-slate-400">${esc(e.patientId)}</span></td>
        <td><span class="adm-pill adm-pill--${actionTone[e.action] || "slate"}">${esc(e.action)}</span></td>
        <td><span class="adm-mono">${esc(e.ip)}</span></td>
        <td class="is-num whitespace-nowrap">${e.flag ? `<span class="kit-badge kit-badge--${e.reviewed ? "mint" : "amber"} mr-2">${e.reviewed ? "Reviewed" : esc(e.flag)}</span>${e.reviewed ? "" : `<button type="button" class="adm-btn-outline adm-btn-sm" data-review="${e.id}">Mark reviewed</button>`}` : '<span class="text-xs text-slate-400">—</span>'}</td>`,
    });
    auditTable.body.addEventListener("click", ev => {
      const b = ev.target.closest("[data-review]");
      if (!b) return;
      const e = AUDIT.find(x => x.id === b.dataset.review);
      e.reviewed = true;
      auditTable.render({ flashId: e.id });
      toast("Event reviewed", `${e.operator} · ${e.action} on ${e.patient} recorded as reviewed.`, { undo: () => { e.reviewed = false; auditTable.render(); } });
    });
  }

  // =====================================================================
  // SETTINGS
  // =====================================================================
  function renderSettings() {
    K.settings($("#platform-settings"), {
      store: "admin.settings",
      sections: [
        { title: "Verification", icon: "verified", desc: "How applications to join the network are handled.", items: [
          { key: "sla", label: "Verification SLA", desc: "Target time from submission to decision. Used on the dashboard turnaround chart.", type: "number", min: 2, max: 96, suffix: "hours", default: 24 },
          { key: "autoLabs", label: "Auto-approve NABL-accredited labs", desc: "Skip manual review when the NABL certificate number validates.", type: "toggle", default: true },
          { key: "dualReview", label: "Two reviewers for hospitals", desc: "Hospital applications need approval from two admins.", type: "toggle", default: false },
        ] },
        { title: "Security", icon: "lock", items: [
          { key: "mfa", label: "Require two-step sign-in for admins", type: "toggle", default: true },
          { key: "timeout", label: "Admin session timeout", type: "select", options: [["15", "15 minutes"], ["30", "30 minutes"], ["60", "1 hour"]], default: "30" },
        ] },
        { title: "Data & privacy", icon: "shield", desc: "Audit and consent rules under the DPDP Act 2023.", items: [
          { key: "flagAfterHours", label: "Flag after-hours record access", desc: "Mark access between 10 PM and 6 AM for compliance review.", type: "toggle", default: true },
          { key: "exportReason", label: "Require a reason for exports", type: "toggle", default: true },
          { key: "retention", label: "Audit log retention", type: "select", options: [["1", "1 year"], ["3", "3 years"], ["7", "7 years"]], default: "7" },
        ] },
      ],
      onSave: () => { renderPerformance(); renderDashInsights(); },
    });
    renderTeam();
    $("#sys-status").innerHTML = [
      ["Patient app API", "Operational", "99.98% uptime, 30 days", "green"], ["SMS OTP gateway", "Operational", "Median delivery 4 s", "green"],
      ["Lab HL7 ingest", "Degraded", "Results delayed ~4 min", "amber"], ["ABDM health locker sync", "Operational", "Last sync 6:00 AM", "green"],
    ].map(([n, s, d, t]) => `<div class="kit-list-item"><span class="w-2.5 h-2.5 rounded-full shrink-0 ${t === "green" ? "bg-emerald-500" : "bg-amber-500"}"></span><div class="min-w-0 flex-1"><p class="text-[13px] font-semibold text-slate-800">${n}</p><p class="text-[11.5px] text-slate-500">${d}</p></div><span class="kit-badge kit-badge--${t === "green" ? "mint" : "amber"}">${s}</span></div>`).join("");
  }
  function renderTeam() {
    $("#admin-team").innerHTML = state.admins.map(a => `<div class="kit-list-item">${avatar(a.name)}<div class="min-w-0 flex-1"><p class="text-[13px] font-semibold text-slate-800 truncate">${esc(a.name)}</p><p class="text-[11.5px] text-slate-500 truncate">${esc(a.role)} · ${esc(a.lastActive)}</p></div>${a.invited ? '<span class="kit-badge kit-badge--amber">Invited</span>' : ""}</div>`).join("");
  }

  // =====================================================================
  // Help · palette
  // =====================================================================
  function paletteItems() {
    const nav = [["Dashboard", "#dashboard", "activity"], ["Pending verifications", "#verifications", "clipboard"], ["Patient registry", "#patients", "users"], ["Doctor registry", "#doctors", "stethoscope"], ["Hospital registry", "#hospitals", "hospital"], ["Lab registry", "#labs", "flask"], ["Analytics", "#analytics", "chart"], ["Audit log", "#audits", "eye"], ["Notifications", "#notifications", "bell"], ["Settings", "#settings", "settings"]]
      .map(([label, href, icon]) => ({ group: "Go to", label, href, icon }));
    const actions = [
      ["New patient", "patients"], ["New doctor", "doctors"], ["New facility", "hospitals"], ["Register lab", "labs"],
    ].map(([label, reg]) => ({ group: "Actions", label, icon: "plus", run: () => { router.go(reg); NEW[reg](); } }))
      .concat([{ group: "Actions", label: "Download regional report (CSV)", icon: "download", run: downloadRegional }, { group: "Actions", label: "Review flagged audit events", icon: "flag", run: () => { router.go("audits"); auditTable.set({ selects: { flag: "After hours" } }); } }]);
    const apps = state.verifications.map(v => ({ group: "Applications", label: v.name, hint: `${v.role} · ${v.detail}`, icon: "clipboard", run: () => { router.go("verifications"); openApplicant(v.id); } }));
    const people = [...D.patients.map(p => ({ group: "Patients", label: p.name, hint: `${p.risk} risk · ${p.healthId}`, icon: "users", reg: "patients", row: p })),
      ...D.doctors.map(d => ({ group: "Doctors", label: d.name, hint: `${d.specialization} · ${d.status}`, icon: "stethoscope", reg: "doctors", row: d })),
      ...D.hospitals.map(h => ({ group: "Hospitals", label: h.name, hint: h.city, icon: "hospital", reg: "hospitals", row: h })),
      ...D.labs.map(l => ({ group: "Labs", label: l.name, hint: l.status, icon: "flask", reg: "labs", row: l }))]
      .map(x => ({ ...x, run: () => { router.go(x.reg); openRecord(x.reg, x.row); } }));
    return [...nav, ...actions, ...apps, ...people];
  }

  function downloadRegional() {
    downloadCsv("prevntiv-regional-operations.csv", ["State/Region", "Total Patients", "Hospitals", "Labs", "Active Doctors"],
      D.regions.map(r => [r.region, r.patients, r.hospitals, r.labs, r.doctors]));
    toast("Report downloaded", "prevntiv-regional-operations.csv", { ms: 3000 });
  }

  // =====================================================================
  // ROUTING
  // =====================================================================
  const ROUTES = ["dashboard", "verifications", "patients", "doctors", "hospitals", "labs", "notifications", "analytics", "audits", "settings"];
  const TITLES = { dashboard: "Dashboard", verifications: "Pending Verifications", patients: "Patient Registry", doctors: "Doctor Registry", hospitals: "Hospital Registry", labs: "Lab Registry", notifications: "Notifications", analytics: "Analytics", audits: "Audit Log", settings: "Settings" };
  const PAGES = ["dashboard", "analytics", "audits", "settings"];
  let closeMenus = () => {};

  // Paths: /admin (dashboard), /admin/<route>
  const router = AppRouter.init({
    base: "/admin",
    segments: ROUTES,
    toPath: r => (r === "dashboard" ? "" : r),
    fromPath: p => p || "dashboard",
  });

  function route() {
    const asked = router.current();
    const name = ROUTES.includes(asked) ? asked : "dashboard";
    closeMenus();
    closeDrawer();
    $$("[data-view]").forEach(v => { v.hidden = v.dataset.view !== (PAGES.includes(name) ? name : "registry"); });
    if (PAGES.includes(name)) currentRegistry = "";
    else openRegistry(name);
    if (name === "dashboard") renderDashboard();
    if (name === "analytics") renderAnalytics();
    if (name === "audits") renderAudits();
    if (name === "settings") renderSettings();

    const entity = !["dashboard", "notifications", ...PAGES].includes(name);
    $$("[data-nav]").forEach(n => {
      const on = n.dataset.nav === name || (n.dataset.nav === "entities" && entity);
      n.classList.toggle("is-active", on);
      if (on && n.tagName === "A") n.setAttribute("aria-current", "page"); else n.removeAttribute("aria-current");
    });
    $$(".adm-menu-item").forEach(a => {
      if (a.getAttribute("href") === `#${name}`) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    document.title = `Prevntiv | ${TITLES[name]} · Platform Admin`;
    window.scrollTo(0, 0);
    $("#main").focus({ preventScroll: true });
  }

  function bind() {
    router.onChange(route);
    closeMenus = window.AdminUI.bindMenus();
    window.AdminUI.bindUnbuilt();
    window.AdminUI.bindDrawer();

    $("#download-regional").addEventListener("click", downloadRegional);
    $("#regional-sort").innerHTML = K.segHTML([["patients", "Patients"], ["doctors", "Doctors"], ["ratio", "Load"]], regionSort, "Sort regions");
    K.segmented($("#regional-sort .adm-segment"), v => { regionSort = v; renderRegions(); });
    $("#regional-body").addEventListener("click", e => { const tr = e.target.closest("[data-region]"); if (tr) openRegion(tr.dataset.region); });
    $("#perf-metric").innerHTML = K.segHTML([["appointments", "Appointments"], ["patients", "Registrations"], ["reports", "Reports"]], perfMetric, "Metric");
    K.segmented($("#perf-metric .adm-segment"), v => { perfMetric = v; renderPerformance(); });
    $("#kpi-grid").addEventListener("click", e => { if (e.target.closest('[data-stat="critical"]')) { router.go("patients"); table.set({ selects: { risk: "Critical" } }); } });
    $("#pending-mix").addEventListener("click", e => { const a = e.target.closest("[data-pending-role]"); if (a) setTimeout(() => table?.set({ segment: a.dataset.pendingRole }), 0); });
    $("#activity-feed").addEventListener("click", e => {
      const it = e.target.closest("[data-feed]");
      if (!it) return;
      const a = D.activity[+it.dataset.feed];
      if (a.icon === "calendar") return downloadRegional();
      if (a.critical) setTimeout(() => { table?.set({ q: a.title.split(": ")[1] || "" }); }, 0);
    });
    document.addEventListener("click", e => { const b = e.target.closest("[data-new]"); if (b) NEW[b.dataset.new](); });
    document.addEventListener("click", e => {
      if (!e.target.closest("#auto-approve-labs")) return;
      const labs = state.verifications.filter(v => v.role === "Lab Admin");
      const before = state.verifications.slice();
      state.verifications = state.verifications.filter(v => v.role !== "Lab Admin");
      afterVerificationChange();
      toast(`${labs.length} labs approved`, "NABL-accredited labs were approved under Settings → auto-approve.", { undo: () => { state.verifications = before; afterVerificationChange(); } });
    });

    $("#an-range").innerHTML = K.segHTML([["6", "6M"], ["12", "12M"]], anRange, "Range");
    K.segmented($("#an-range .adm-segment"), v => { anRange = v; renderAnalytics(); });
    $("#growth-metric").innerHTML = K.segHTML([["patients", "Patients"], ["doctors", "Doctors"], ["appointments", "Appointments"], ["reports", "Reports"]], growthMetric, "Metric");
    K.segmented($("#growth-metric .adm-segment"), v => { growthMetric = v; renderAnalytics(); });
    $("#region-metric").innerHTML = K.segHTML([["patients", "Patients"], ["doctors", "Doctors"], ["hospitals", "Hospitals"], ["labs", "Labs"]], regionMetric, "Metric");
    K.segmented($("#region-metric .adm-segment"), v => { regionMetric = v; renderAnalytics(); });
    $("#an-export").addEventListener("click", () => {
      downloadCsv("prevntiv-network-growth.csv", ["Month", "Patients", "Doctors", "Hospitals", "Labs", "Appointments", "Reports"], G.months.map((m, i) => [m, G.patients[i], G.doctors[i], G.hospitals[i], G.labs[i], G.appointments[i], G.reports[i]]));
      toast("Analytics exported", "prevntiv-network-growth.csv", { ms: 3000 });
    });

    $("#au-stats").addEventListener("click", e => {
      const b = e.target.closest("[data-stat]");
      if (!b) return;
      if (b.dataset.stat === "flagged") auditTable.set({ selects: { flag: auditTable.state().selects.flag ? "" : "any" } });
      else auditTable.set({ segment: auditTable.state().segment === b.dataset.stat ? "" : b.dataset.stat });
    });
    $("#au-clear-hour").addEventListener("click", () => auditTable.set({ selects: { hourKey: "" } }));

    $("#invite-admin").addEventListener("click", () => K.form({
      title: "Invite an admin", subtitle: "They'll get an email to set up two-step sign-in.", icon: "userPlus", submitLabel: "Send invite",
      fields: [
        { name: "name", label: "Full name", required: true },
        { name: "email", label: "Work email", type: "email", required: true, placeholder: "name@prevntiv.in" },
        { name: "role", label: "Role", type: "select", options: ["Operations", "Compliance", "Support", "Super admin"], value: "Operations", full: true },
      ],
      validate: v => ({ email: /@prevntiv\.in$/i.test(v.email) ? "" : "Admins must use a @prevntiv.in address." }),
      onSubmit: v => { state.admins.push({ ...v, lastActive: "Invite pending", invited: true }); renderTeam(); toast("Invite recorded", `${v.name} added as ${v.role}. Email delivery needs the admin API, which isn't connected yet.`, { tone: "info" }); },
    }));

    K.help($("#adm-help"), {
      title: "Platform admin help",
      guide: [{ label: "Verifications", href: "#verifications" }, { label: "Analytics", href: "#analytics" }, { label: "Audit log", href: "#audits" }, { label: "Settings", href: "#settings" }],
      topics: [
        { q: "How do I approve an application?", a: "Open Pending Verifications, select the applicant's name to see document checks, then Approve or Reject. Every decision can be undone from the confirmation for a few seconds." },
        { q: "What counts as a flagged audit event?", a: "Record access between 10 PM and 6 AM that isn't a plain view, and exports by non-clinical roles. Mark each one reviewed once you've checked it." },
        { q: "Can I suspend a hospital or lab?", a: "Yes. Open the registry, select ⋯ on the row and choose Suspend. Suspended facilities can't publish reports or admit patients." },
        { q: "Where do I change the verification SLA?", a: "Settings → Verification. The dashboard turnaround chart colours roles that approach or exceed it." },
      ],
    });
    K.palette({ items: paletteItems, placeholder: "Search people, facilities, pages and actions…" });
  }

  renderDashboard();
  syncCounts();
  bind();
  route();
})();
