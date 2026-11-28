/**
 * Prevntiv — Lab Admin controller (lab.html)
 * Routes: /lab · /lab/search · /lab/upload/<patientId> · /lab/reports[/critical]
 *
 * Flow: Search patient → Proceed to Upload (patient locked) → Submit → report appears in
 * All Reports and on the dashboard. Files stay in the browser (object URLs); there is no lab API yet.
 */
(() => {
  "use strict";

  const L = window.LAB_DATA;
  const { $, $$, fmt, esc, svg, toast, openDrawer, closeDrawer, mountTable } = window.AdminUI;

  const MAX_BYTES = 10 * 1024 * 1024;
  const ACCEPTED = ["application/pdf", "image/jpeg", "image/png"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const state = { uploaded: [], file: null };
  const patientById = id => L.patients.find(p => p.id === id);
  const parseLongDate = s => { const [d, m, y] = s.split(" "); return new Date(Number(y), MONTHS.indexOf(m), Number(d)).getTime(); };
  const todayLong = () => { const n = new Date(); return `${n.getDate()} ${MONTHS[n.getMonth()]} ${n.getFullYear()}`; };
  const allReports = () => [...state.uploaded, ...L.reports];
  const statusBadge = s => `<span class="adm-status adm-status--${s === "Critical" ? "critical" : "normal"}">${esc(s)}</span>`;
  const categoryPill = c => `<span class="adm-pill adm-pill--slate">${esc(c)}</span>`;
  const riskTone = { Low: "green", Medium: "amber", High: "red" };

  // =====================================================================
  // DASHBOARD
  // =====================================================================
  function renderDashboard() {
    $("[data-last-updated]").textContent = L.lastUpdated;
    const published = L.totals.published + state.uploaded.length;
    const critical = L.totals.critical + state.uploaded.filter(r => r.status === "Critical").length;
    $('[data-kpi="published"]').textContent = fmt(published);
    $('[data-kpi="critical"]').textContent = fmt(critical);
    $('[data-kpi="patientsServed"]').textContent = fmt(L.totals.patientsServed);

    const counts = { ...L.byType };
    state.uploaded.forEach(r => { if (r.category in counts) counts[r.category]++; });
    const max = Math.max(...Object.values(counts));
    $("#type-bars").innerHTML = Object.entries(counts).map(([k, v]) => `
      <li>
        <div class="flex justify-between text-[13px]"><span class="text-slate-700">${esc(k)}</span><span class="font-semibold text-slate-900 tabular-nums">${fmt(v)}</span></div>
        <div class="adm-meter mt-1.5" role="meter" aria-label="${esc(k)} reports" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="${max}"><div style="width:${(v / max) * 100}%"></div></div>
      </li>`).join("");

    const recent = allReports().sort((a, b) => parseLongDate(b.date) - parseLongDate(a.date)).slice(0, 4);
    $("#recent-body").innerHTML = recent.map(r => `
      <tr class="${r.status === "Critical" ? "is-critical" : ""}">
        <td><p class="font-semibold text-slate-900">${esc(r.name)}</p><p class="text-[11px] text-slate-400 mt-0.5">ID: ${esc(r.id)}</p></td>
        <td class="text-slate-700">${esc(patientById(r.patientId)?.name || "—")}</td>
        <td>${categoryPill(r.category)}</td>
        <td class="whitespace-nowrap">${esc(r.date)}</td>
        <td>${statusBadge(r.status)}</td>
      </tr>`).join("");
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
    out.innerHTML = found.map(p => `
      <article class="rounded-xl border border-slate-200 p-5 ${found.length > 1 ? "mb-3" : ""}">
        <div class="flex items-start justify-between gap-3">
          <div><h2 class="text-lg font-bold text-slate-900">${esc(p.name)}</h2><p class="text-xs text-slate-400 mt-0.5">${esc(p.id)}</p></div>
          <span class="adm-pill adm-pill--${riskTone[p.risk]}"><span class="w-1.5 h-1.5 rounded-full bg-current"></span>${esc(p.risk)} Risk</span>
        </div>
        <dl class="grid grid-cols-2 gap-x-6 gap-y-4 mt-5 pb-5 border-b border-slate-100">
          <div><dt class="text-xs text-slate-500">Age / Gender</dt><dd class="mt-0.5 text-sm font-semibold text-slate-900">${p.age} / ${esc(p.gender)}</dd></div>
          <div><dt class="text-xs text-slate-500">Blood Group</dt><dd class="mt-0.5 text-sm font-semibold text-slate-900">${esc(p.blood)}</dd></div>
          <div><dt class="text-xs text-slate-500">Mobile</dt><dd class="mt-0.5 text-sm font-semibold text-slate-900">${esc(p.mobile)}</dd></div>
          <div><dt class="text-xs text-slate-500">Last Visit</dt><dd class="mt-0.5 text-sm font-semibold text-slate-900">${esc(p.lastVisit)}</dd></div>
        </dl>
        <a href="#upload/${encodeURIComponent(p.id)}" class="adm-btn-primary w-full mt-5 !h-11">Proceed to Upload Report ${svg("arrowRight", 15, 2.2)}</a>
      </article>`).join("");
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
    setFile(null);
    return true;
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
    L.lastUpdated = `Today, ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
    toast("Report published", `${report.name} for ${uploadPatient.name} is now in All Reports.`);
    flashId = report.id;
    router.go("reports");
  }

  // =====================================================================
  // ALL REPORTS
  // =====================================================================
  let flashId = null;
  let reportsTable = null;
  function openReports(arg) {
    reportsTable = mountTable($("#reports-table"), {
      search: "Search patient, report or ID…",
      rows: () => allReports(),
      rowId: r => r.id,
      rowClass: r => (r.status === "Critical" ? "is-critical" : ""),
      searchText: r => `${r.name} ${r.id} ${r.category} ${patientById(r.patientId)?.name || ""}`,
      segment: { key: "category", options: [["", "All"], ...L.categories.map(c => [c, c])] },
      selects: [{ key: "status", label: "Filter by status", options: [["", "All statuses"], ["Critical", "Critical"], ["Normal", "Normal"]] }],
      initial: arg === "critical" ? { selects: { status: "Critical" } } : {},
      sort: { label: "Sort reports", options: [["newest", "Newest first"], ["oldest", "Oldest first"]],
        apply: (rows, by) => [...rows].sort((a, b) => (by === "oldest" ? 1 : -1) * (parseLongDate(a.date) - parseLongDate(b.date))) },
      pageSize: 8,
      noun: "results",
      empty: ["No reports in this category yet", "Upload a report to see it here."],
      columns: ["Report Details", "Patient Name", "Category", "Published Date", "Status", { label: "Actions", num: true }],
      row: r => `
        <td><p class="font-semibold text-slate-900">${esc(r.name)}</p><p class="text-[11px] text-slate-400 mt-0.5">ID: ${esc(r.id)}</p></td>
        <td class="text-slate-700 whitespace-nowrap">${esc(patientById(r.patientId)?.name || "—")}</td>
        <td>${categoryPill(r.category)}</td>
        <td class="whitespace-nowrap">${esc(r.date)}</td>
        <td>${statusBadge(r.status)}</td>
        <td class="is-num"><button type="button" class="adm-btn-outline adm-btn-sm" data-view-report aria-label="View details for ${esc(r.name)}, ${esc(r.id)}">View Details</button></td>`,
    });
    if (flashId) { reportsTable.render({ flashId }); flashId = null; }
    reportsTable.body.addEventListener("click", e => {
      const btn = e.target.closest("[data-view-report]");
      if (!btn) return;
      const r = reportsTable.rowFor(btn);
      const p = patientById(r.patientId);
      openDrawer(r.name, [
        ["Report ID", r.id], ["Patient", p ? `${p.name} (${p.id})` : "—"], ["Category", r.category],
        ["Published", r.date], ["Status", r.status], ["Findings", r.findings],
      ], r.fileUrl || r.link ? "" : "The original report document is stored with the lab's records system, which isn't connected yet.");
      $("#drawer-actions").innerHTML = r.fileUrl
        ? `<a class="adm-btn-outline w-full" href="${r.fileUrl}" target="_blank" rel="noopener">${svg("report", 15)} Open ${esc(r.fileName)}</a>`
        : r.link ? `<a class="adm-btn-outline w-full" href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">${svg("arrowRight", 15)} Open external report</a>` : "";
    });
  }

  // =====================================================================
  // ROUTING
  // =====================================================================
  const TITLES = { dashboard: "Lab Admin Dashboard", search: "Search Patient", upload: "Upload Lab Report", reports: "All Reports" };

  // Paths: /lab (dashboard), /lab/search, /lab/upload/<patient id>, /lab/reports[/critical]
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
    if (name === "search") { $("#search-result").innerHTML = ""; $("#patient-query").removeAttribute("aria-invalid"); }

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
    $("#upload-form").addEventListener("input", e => {
      if (e.target.getAttribute("aria-invalid")) {
        e.target.removeAttribute("aria-invalid");
        const err = $(`#${e.target.getAttribute("aria-describedby")?.split(" ")[0]}`);
        if (err) err.textContent = "";
      }
    });
  }

  bind();
  route();
})();
