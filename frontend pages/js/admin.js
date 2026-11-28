/**
 * Prevntiv — Platform Admin controller (admin.html)
 * Hash routes: #dashboard, #verifications, #patients, #doctors, #hospitals, #labs, #notifications
 *
 * Data comes from window.ADMIN_DATA (js/admin-data.js); shared UI from window.AdminUI (js/admin-ui.js).
 * Approve / reject / mark-as-read change in-memory state only — there is no admin API yet.
 */
(() => {
  "use strict";

  const D = window.ADMIN_DATA;
  const { $, $$, fmt, esc, initials, svg, toast, downloadCsv, openDrawer, closeDrawer, mountTable } = window.AdminUI;

  const state = {
    verifications: D.verifications.map(v => ({ ...v })),
    notifications: D.notifications.map(n => ({ ...n })),
  };

  // ---------- Counters shared across views ----------
  function syncCounts() {
    const pending = state.verifications.length;
    const unread = state.notifications.filter(n => !n.read).length;
    $$('[data-count="verifications"]').forEach(e => { e.textContent = pending || ""; });
    $$('[data-count="notifications"]').forEach(e => { e.textContent = unread > 9 ? "9+" : unread; e.hidden = unread === 0; });
    $('[data-nav="notifications"]').setAttribute("aria-label", unread ? `Notifications, ${unread} unread` : "Notifications");
    $('[data-kpi="pending"]').textContent = pending;
    $("[data-pending-note]").hidden = pending === 0;
  }

  // =====================================================================
  // DASHBOARD
  // =====================================================================
  function renderDashboard() {
    $$("[data-kpi]").forEach(el => {
      const key = el.dataset.kpi;
      if (key in D.kpis) el.textContent = fmt(D.kpis[key]);
    });

    $("#regional-body").innerHTML = D.regions.map(r => `
      <tr><th scope="row" class="adm-rowhead">${esc(r.region)}</th>
      <td>${fmt(r.patients)}</td><td>${r.hospitals}</td><td>${r.labs}</td><td>${r.doctors}</td></tr>`).join("");

    const shades = ["#ECFDF5", "#D1FAE5", "#A7F3D0", "#6EE7B7", "#34D399", "#029C6B"];
    const vol = D.performance.appointmentVolume;
    const max = Math.max(...vol.map(v => v.value));
    const chart = $("#volume-chart");
    chart.setAttribute("aria-label", "Appointment volume, last 6 months: " + vol.map(v => `${v.month} ${fmt(v.value)}`).join(", "));
    chart.innerHTML = vol.map((v, i) => `
      <div class="adm-bar">
        <div class="adm-bar-fill" tabindex="0" style="height:${Math.max(12, (v.value / max) * 100)}%;background:${shades[i]}" aria-label="${v.month}: ${fmt(v.value)} appointments">
          <span class="adm-tip">${fmt(v.value)}</span>
        </div>
        <span>${v.month}</span>
      </div>`).join("");

    $("#perf-summary").textContent = D.performance.summary;
    $("#turnaround-list").innerHTML = D.performance.turnaround.map(t => `
      <li>
        <div class="flex justify-between text-[12.5px]"><span class="text-slate-700">${t.label}</span><span class="font-semibold text-slate-800 tabular-nums">${t.hours}h</span></div>
        <div class="adm-meter mt-1.5" role="meter" aria-label="${t.label} turnaround" aria-valuenow="${t.hours}" aria-valuemin="0" aria-valuemax="${D.performance.turnaroundMax}"><div style="width:${(t.hours / D.performance.turnaroundMax) * 100}%"></div></div>
      </li>`).join("");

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

    renderDonut();

    $("#activity-feed").innerHTML = D.activity.map(a => `
      <li class="flex items-center gap-3 py-3">
        <span class="adm-feed-icon tone-${a.tone}">${svg(a.icon, 16, 1.8)}</span>
        <div class="min-w-0">
          <p class="text-[13px] font-medium ${a.critical ? "text-red-700" : "text-slate-800"}">${esc(a.title)}</p>
          <p class="text-[11.5px] text-slate-400 mt-0.5">${esc(a.time)}</p>
        </div>
      </li>`).join("");
  }

  function renderDonut() {
    const r = 48, c = 2 * Math.PI * r, gap = 1.5;
    let offset = 0;
    const segs = D.riskDistribution.map(s => {
      const len = (s.pct / 100) * c;
      const seg = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${s.color}" stroke-width="14" stroke-dasharray="${Math.max(len - gap, 0)} ${c}" stroke-dashoffset="${-offset}"><title>${s.label}: ${s.pct}%</title></circle>`;
      offset += len;
      return seg;
    }).join("");
    const donut = $("#risk-donut");
    donut.innerHTML = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="#F1F5F9" stroke-width="14"/>${segs}`;
    donut.setAttribute("aria-label", "Patient risk distribution: " + D.riskDistribution.map(s => `${s.label} ${s.pct}%`).join(", "));
    $("#risk-legend").innerHTML = D.riskDistribution.map(s => `
      <li class="flex items-center gap-2 text-[12.5px] text-slate-600"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${s.color}"></span>${s.label} (${s.pct}%)</li>`).join("");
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

  const REGISTRIES = {
    verifications: {
      title: 'Pending <span>Verifications</span>',
      subtitle: "Review and approve applications to join the Prevntiv network.",
      headAction: () => `<span class="adm-pill adm-pill--mint !text-[13px] !px-3 !py-1.5"><strong>${state.verifications.length}</strong> Awaiting Action</span>`,
      search: "Search by name, email, or license…",
      rows: () => state.verifications,
      rowId: v => v.id,
      searchText: v => [v.name, v.email, v.phone, v.detail, ...v.lines].join(" "),
      segment: { key: "role", options: [["", "All Roles"], ["Doctor", "Doctor"], ["Lab Admin", "Lab Admin"], ["Hospital Admin", "Hospital Admin"]] },
      pageSize: 5,
      noun: "entries",
      empty: ["All caught up", "There are no applications waiting for review."],
      columns: ["Applicant Details", "Applied Role", "Professional Details", "Submission Date", { label: "Actions", num: true }],
      row: v => {
        const [tone, icon] = roleStyle[v.role] || ["slate", "verified"];
        return `
          <td><p class="font-semibold text-slate-900">${esc(v.name)}</p><p class="text-xs text-slate-500 mt-0.5">${esc(v.email)}</p><p class="text-xs text-slate-500">${esc(v.phone)}</p></td>
          <td><span class="adm-pill adm-pill--${tone}">${svg(icon, 12)}${esc(v.role)}</span></td>
          <td><p class="font-semibold text-slate-800">${esc(v.detail)}</p>${v.lines.map(l => `<p class="text-xs text-slate-500 mt-0.5">${esc(l)}</p>`).join("")}</td>
          <td class="whitespace-nowrap"><p class="text-slate-700">${esc(v.date)}</p><p class="text-xs text-slate-400 mt-0.5">${esc(v.time)}</p></td>
          <td><div class="flex justify-end gap-2">
            <button type="button" class="adm-act adm-act--reject" data-reject="${v.id}" aria-label="Reject ${esc(v.name)}">${svg("x", 15, 2.4)}</button>
            <button type="button" class="adm-act adm-act--approve" data-approve="${v.id}" aria-label="Approve ${esc(v.name)}">${svg("check", 15, 2.6)}</button>
          </div></td>`;
      },
    },

    labs: {
      title: 'Lab <span>Registry</span>',
      subtitle: "Manage accredited diagnostic laboratories on the network.",
      headAction: () => `<button type="button" class="adm-btn-primary" data-unbuilt="Register Lab form">${svg("plus", 15, 2.4)} Register Lab</button>`,
      search: "Search by name, ID or location…",
      rows: () => D.labs,
      searchText: l => `${l.name} ${l.reg} ${l.address}`,
      selects: [{ key: "status", label: "Filter by status", options: statusOptions(D.labs) }],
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
    },

    patients: {
      title: 'Patient <span>Registry</span>',
      subtitle: "Manage and monitor patient health records securely.",
      headAction: () => `<button type="button" class="adm-btn-primary" data-unbuilt="New Patient form">${svg("plus", 15, 2.4)} New Patient</button>`,
      search: "Search patients by name or ID…",
      rows: () => D.patients,
      searchText: p => `${p.name} ${p.healthId}`,
      selects: [{ key: "risk", label: "Filter by risk level", options: [["", "All risk levels"], ["Low", "Low"], ["Medium", "Medium"], ["High", "High"], ["Critical", "Critical"]] }],
      sort: { label: "Sort patients", options: [["name", "Name (A–Z)"], ["score-desc", "Health score: high → low"], ["score-asc", "Health score: low → high"]],
        apply: (rows, by) => [...rows].sort(by === "score-desc" ? (a, b) => b.score - a.score : by === "score-asc" ? (a, b) => a.score - b.score : (a, b) => a.name.localeCompare(b.name)) },
      pageSize: 8,
      noun: "patients",
      columns: ["Name", "Health ID", "Risk Level", { label: "Health Score", num: true }, { label: "<span class='sr-only'>Actions</span>", num: true }],
      row: p => `
        <td><div class="flex items-center gap-3">${avatar(p.name)}<div><p class="font-semibold text-slate-900">${esc(p.name)}</p><p class="text-xs text-slate-500">${p.gender}, ${p.age}</p></div></div></td>
        <td><span class="adm-mono">${esc(p.healthId)}</span></td>
        <td><span class="adm-pill adm-pill--${riskTone[p.risk]}">${esc(p.risk)}</span></td>
        <td class="is-num"><span class="text-xl font-bold ${scoreClass(p.score)}">${p.score}</span></td>
        <td class="w-12">${moreBtn(p.name)}</td>`,
      detail: p => [["Name", p.name], ["Gender / age", `${p.gender}, ${p.age}`], ["Health ID", p.healthId], ["Risk level", p.risk], ["Health score", `${p.score} / 100`]],
    },

    hospitals: {
      title: 'Hospital <span>Registry</span>',
      subtitle: "Manage and oversee accredited healthcare facilities.",
      headAction: () => `<button type="button" class="adm-btn-primary" data-unbuilt="New Facility form">${svg("plus", 15, 2.4)} New Facility</button>`,
      search: "Search hospitals, IDs…",
      rows: () => D.hospitals,
      searchText: h => `${h.name} ${h.city} ${h.reg}`,
      selects: [{ key: "status", label: "Filter by status", options: statusOptions(D.hospitals) }],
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
    },

    doctors: {
      title: 'Doctor <span>Registry</span>',
      subtitle: "Manage clinical staff, specializations, and licensing status.",
      headAction: () => `<button type="button" class="adm-btn-primary" data-unbuilt="New Doctor form">${svg("plus", 15, 2.4)} New Doctor</button>`,
      search: "Search doctors by name or ID…",
      rows: () => D.doctors,
      searchText: d => `${d.name} ${d.id} ${d.specialization} ${d.license}`,
      selects: [{ key: "status", label: "Filter by status", options: statusOptions(D.doctors) }],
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
    },

    notifications: {
      title: 'Platform <span>Notifications</span>',
      subtitle: "Alerts and updates from across the Prevntiv network.",
      headAction: () => "",
      search: "Search notifications…",
      rows: () => state.notifications,
      searchText: n => `${n.title} ${n.body}`,
      segment: { key: "read", options: [["", "All"], ["unread", "Unread"]], match: (n, v) => (v === "unread" ? !n.read : true) },
      tools: () => `<button type="button" class="adm-btn-primary" id="mark-all-read" ${state.notifications.some(n => !n.read) ? "" : "disabled aria-disabled='true' style='opacity:.5;cursor:not-allowed'"}>${svg("check", 15, 2.4)} Mark All as Read</button>`,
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
    $("#reg-subtitle").textContent = cfg.subtitle;
    $("#reg-head").classList.toggle("adm-head--center", name === "notifications");
    $("#reg-head-action").innerHTML = cfg.headAction();
    table = mountTable($("#reg-table"), cfg);
    table.body.addEventListener("click", onRowClick);
    $("[data-t='tools']", $("#reg-table")).addEventListener("click", onToolClick);
  }

  function onRowClick(e) {
    const a = e.target.closest("[data-approve]");
    if (a) return approve(a.dataset.approve);
    const r = e.target.closest("[data-reject]");
    if (r) return reject(r.dataset.reject);
    const m = e.target.closest("[data-mark-read]");
    if (m) return markRead(m.dataset.markRead);
    const more = e.target.closest("[data-row-more]");
    if (more) {
      const cfg = REGISTRIES[currentRegistry];
      const row = table.rowFor(more);
      if (row && cfg.detail) openDrawer(row.name, cfg.detail(row));
    }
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

  // ---------- Verification actions ----------
  function approve(id) {
    const idx = state.verifications.findIndex(v => v.id === id);
    if (idx < 0) return;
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
  // ROUTING
  // =====================================================================
  const ROUTES = ["dashboard", "verifications", "patients", "doctors", "hospitals", "labs", "notifications"];
  const TITLES = { dashboard: "Dashboard", verifications: "Pending Verifications", patients: "Patient Registry", doctors: "Doctor Registry", hospitals: "Hospital Registry", labs: "Lab Registry", notifications: "Notifications" };
  let closeMenus = () => {};

  // Paths: /admin (dashboard), /admin/verifications, /admin/patients, /admin/doctors,
  // /admin/hospitals, /admin/labs, /admin/notifications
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
    $('[data-view="dashboard"]').hidden = name !== "dashboard";
    $('[data-view="registry"]').hidden = name === "dashboard";
    if (name !== "dashboard") openRegistry(name);
    else currentRegistry = "";

    const entity = !["dashboard", "notifications"].includes(name);
    $('[data-nav="dashboard"]').classList.toggle("is-active", name === "dashboard");
    $('[data-nav="entities"]').classList.toggle("is-active", entity);
    $('[data-nav="notifications"]').classList.toggle("is-active", name === "notifications");
    if (name === "dashboard") $('[data-nav="dashboard"]').setAttribute("aria-current", "page");
    else $('[data-nav="dashboard"]').removeAttribute("aria-current");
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

    $("#download-regional").addEventListener("click", () => {
      downloadCsv("prevntiv-regional-operations.csv", ["State/Region", "Total Patients", "Hospitals", "Labs", "Active Doctors"],
        D.regions.map(r => [r.region, r.patients, r.hospitals, r.labs, r.doctors]));
      toast("Report downloaded", "prevntiv-regional-operations.csv", { ms: 3000 });
    });
  }

  renderDashboard();
  syncCounts();
  bind();
  route();
})();
