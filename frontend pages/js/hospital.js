/**
 * Prevntiv — Hospital Admin controller (hospital.html)
 * Routes: #dashboard · #admissions · #discharge/<admissionId> · #summary/<summaryId>
 *         #staff · #wards · #beds[/<wardId>]
 *
 * Flow: Admissions → Discharge (notes + finalize) → Finalized Clinical Summary.
 * All state is in memory (window.HOSPITAL_DATA); there is no hospital API yet.
 */
(() => {
  "use strict";

  const H = window.HOSPITAL_DATA;
  const { $, $$, fmt, esc, initials, svg, toast, openDrawer, closeDrawer, mountTable } = window.AdminUI;

  // ---------- Derived ward / bed stats (single source of truth: H.beds) ----------
  const wardById = id => H.wards.find(w => w.id === id);
  function wardStats(w) {
    const beds = H.beds.filter(b => b.wardId === w.id);
    const occupied = beds.filter(b => b.status === "Occupied").length;
    const maintenance = beds.filter(b => b.status === "Maintenance").length;
    const pct = Math.round((occupied / beds.length) * 100);
    return { total: beds.length, occupied, maintenance, available: beds.length - occupied - maintenance, pct };
  }
  const occClass = pct => (pct >= 90 ? "occ-critical" : pct >= 80 ? "occ-high" : "occ-normal");
  const occLabel = pct => (pct >= 90 ? "Critical Level" : pct >= 80 ? "High Load" : "Normal");

  // ---------- Dates ----------
  const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  function parseDate(d, t = "12:00 AM") {
    const [day, mon, year] = d.split(" ");
    let [, hh, mm, ap] = t.match(/(\d+):(\d+)\s*(AM|PM)/i) || [0, 0, 0, "AM"];
    hh = (Number(hh) % 12) + (ap.toUpperCase() === "PM" ? 12 : 0);
    return new Date(Number(year), MONTHS[mon.slice(0, 3)], Number(day), hh, Number(mm)).getTime();
  }
  const longDate = short => { const [d, m, y] = short.split(" "); return `${d} ${new Date(2000, MONTHS[m.slice(0, 3)]).toLocaleString("en-GB", { month: "long" })} ${y}`; };
  const AS_OF_SHORT = (() => { const [d, m, y] = H.asOf.split(" "); return `${d} ${m.slice(0, 3)} ${y}`; })();

  // =====================================================================
  // COMMAND CENTER
  // =====================================================================
  function renderDashboard() {
    $$("[data-as-of]").forEach(e => { e.textContent = H.asOf; });
    const total = H.beds.length;
    const occupied = H.beds.filter(b => b.status === "Occupied").length;
    const pct = Math.round((occupied / total) * 100);
    const icu = wardStats(wardById("icu"));
    const set = (k, v) => $$(`[data-kpi="${k}"]`).forEach(e => { e.textContent = v; });
    set("occupied", fmt(occupied));
    set("totalBeds", fmt(total));
    set("capacityPct", pct);
    set("capacityLevel", occLabel(pct));
    $('[data-kpi="capacityLevel"]').className = `font-medium occ-text ${occClass(pct)}`;
    const meter = $("#capacity-meter");
    meter.className = `adm-meter !h-2 mt-2 ${occClass(pct)}`;
    meter.setAttribute("aria-valuenow", pct);
    $("div", meter).style.width = `${pct}%`;
    set("admitted", fmt(H.admissions.filter(a => a.status !== "Discharged").length));
    set("icu", icu.occupied);
    set("icuFree", icu.available === 1 ? "1 bed remaining" : `${icu.available} beds remaining`);
    set("doctors", H.onDuty.doctors);
    set("nurses", H.onDuty.nurses);

    $("#ward-occupancy").innerHTML = H.wards.map(w => {
      const s = wardStats(w);
      const cls = occClass(s.pct);
      return `
        <tr class="adm-row-link ${s.pct >= 90 ? "adm-row-critical" : ""}" data-ward="${w.id}">
          <td><a href="#beds/${w.id}" class="hover:underline underline-offset-2 ${s.pct >= 90 ? "" : "text-slate-900 font-semibold"}">${esc(w.name)}</a></td>
          <td>${esc(w.type)}</td>
          <td class="whitespace-nowrap ${s.pct >= 90 ? "text-red-700 font-semibold" : "text-slate-800"}">${s.occupied}/${s.total} <span class="text-xs ${s.pct >= 90 ? "" : "text-slate-400"} font-normal">(${s.pct}%)</span></td>
          <td><div class="adm-meter ${cls}" role="meter" aria-label="${esc(w.name)} occupancy" aria-valuenow="${s.pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${s.pct}%"></div></div></td>
        </tr>`;
    }).join("");
  }

  // =====================================================================
  // TABLE PAGES — Admissions, Staff
  // =====================================================================
  const admissionTone = { Admitted: "blue", ICU: "red", Recovery: "green", Observation: "orange", Discharged: "slate" };
  const roleTone = { Doctor: "green", Nurse: "red", Admin: "blue" };
  const shiftDot = { Morning: "#F59E0B", Evening: "#F97316", Night: "#6366F1", General: "#94A3B8" };
  const avatarTone = ["bg-emerald-50 text-emerald-700", "bg-sky-50 text-sky-700", "bg-violet-50 text-violet-700", "bg-amber-50 text-amber-700", "bg-rose-50 text-rose-700"];
  const avatar = name => `<span class="adm-avatar ${avatarTone[name.length % avatarTone.length]}" aria-hidden="true">${initials(name)}</span>`;

  const LISTS = {
    admissions: {
      title: '<strong>Patient</strong> <span>Admissions</span>',
      subtitle: "Track inpatients from admission through discharge.",
      action: () => `<button type="button" class="adm-btn-primary" data-unbuilt="New Admission form">${svg("plus", 15, 2.4)} New Admission</button>`,
      search: "Search by patient name or reason…",
      rows: () => H.admissions,
      rowId: a => a.id,
      searchText: a => `${a.patient} ${a.patientId} ${a.reason} ${a.physician} ${a.bed} ${wardById(a.wardId).name}`,
      selects: [{ key: "status", label: "Filter by status", options: [["", "All statuses"], ...Object.keys(admissionTone).map(s => [s, s])] }],
      sort: { label: "Sort admissions", options: [["newest", "Newest first"], ["oldest", "Oldest first"]],
        apply: (rows, by) => [...rows].sort((a, b) => (by === "oldest" ? 1 : -1) * (parseDate(a.date, a.time) - parseDate(b.date, b.time))) },
      pageSize: 8,
      noun: "patients",
      columns: ["Admission Date", "Patient", "Department / Bed", "Primary Physician", "Status", { label: "Action", num: true }],
      row: a => {
        const ward = wardById(a.wardId);
        let action;
        if (a.status === "Discharged") {
          action = a.summaryId
            ? `<a href="#summary/${a.summaryId}" class="adm-link !text-[12.5px]">View Summary</a>`
            : '<span class="text-xs text-slate-400">Completed</span>';
        } else if (a.status === "ICU") {
          action = `<button type="button" class="adm-btn-outline adm-btn-sm" disabled aria-disabled="true" style="opacity:.45;cursor:not-allowed" title="Transfer the patient out of ICU before discharge">Discharge</button>`;
        } else {
          action = `<a href="#discharge/${a.id}" class="adm-btn-outline adm-btn-sm" aria-label="Discharge ${esc(a.patient)}">Discharge</a>`;
        }
        return `
          <td class="whitespace-nowrap"><p class="text-slate-800 font-medium">${esc(a.date)}</p><p class="text-xs text-slate-400 mt-0.5">${esc(a.time)}</p></td>
          <td><p class="font-semibold text-slate-900">${esc(a.patient)}</p><p class="text-xs text-slate-500 mt-0.5">${esc(a.reason)}</p></td>
          <td><p class="text-slate-800">${esc(ward.name)}</p><p class="text-xs text-slate-500 mt-0.5">${a.bed ? `Bed ${esc(a.bed)}` : "Discharged"}</p></td>
          <td class="whitespace-nowrap text-slate-700">${esc(a.physician)}</td>
          <td><span class="adm-pill adm-pill--${admissionTone[a.status]}">${esc(a.status)}</span></td>
          <td class="is-num whitespace-nowrap">${action}</td>`;
      },
    },

    staff: {
      title: '<strong>Staff</strong> <span>Registry</span>',
      subtitle: "Manage clinical and administrative staff across all wards.",
      action: () => `<button type="button" class="adm-btn-primary" data-unbuilt="Add Staff Member form">${svg("plus", 15, 2.4)} Add Staff Member</button>`,
      search: "Search by name, ID, or role…",
      rows: () => H.staff,
      searchText: s => `${s.name} ${s.empId} ${s.role} ${s.qualification}`,
      selects: [
        { key: "role", label: "Filter by role", options: [["", "All roles"], ["Doctor", "Doctors"], ["Nurse", "Nurses"], ["Admin", "Admin"]] },
        { key: "shift", label: "Filter by shift", options: [["", "All shifts"], ...Object.keys(shiftDot).map(s => [s, s])] },
      ],
      pageSize: 8,
      noun: "staff",
      columns: ["Staff Member", "Employee ID", "Role", "Shift Time", "Shift", { label: "Actions", num: true }],
      row: s => `
        <td><div class="flex items-center gap-3">
          <span class="relative">${avatar(s.name)}<span class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${s.onDuty ? "bg-emerald-500" : "bg-slate-300"}" title="${s.onDuty ? "On duty" : "Off duty"}"></span></span>
          <div><p class="font-semibold text-slate-900">${esc(s.name)}</p><p class="text-xs text-slate-500">${esc(s.qualification)}</p><span class="sr-only">${s.onDuty ? "On duty" : "Off duty"}</span></div>
        </div></td>
        <td><span class="adm-mono">${esc(s.empId)}</span></td>
        <td><span class="adm-pill adm-pill--${roleTone[s.role]}">${esc(s.role)}</span></td>
        <td class="whitespace-nowrap text-slate-700">${esc(s.shiftTime)}</td>
        <td class="whitespace-nowrap"><span class="inline-flex items-center gap-1.5 text-slate-700"><span class="w-1.5 h-1.5 rounded-full" style="background:${shiftDot[s.shift]}"></span>${esc(s.shift)}</span></td>
        <td><button type="button" class="adm-act adm-act--more ml-auto" data-row-more aria-label="View details for ${esc(s.name)}">${svg("more", 16)}</button></td>`,
      detail: s => [["Name", s.name], ["Qualification", s.qualification], ["Employee ID", s.empId], ["Role", s.role], ["Shift", `${s.shift} · ${s.shiftTime}`], ["Status", s.onDuty ? "On duty" : "Off duty"]],
    },
  };

  let listTable = null;
  let currentList = "";
  function openList(name) {
    const cfg = LISTS[name];
    currentList = name;
    $("#list-title").innerHTML = cfg.title;
    $("#list-subtitle").textContent = cfg.subtitle;
    $("#list-action").innerHTML = cfg.action();
    listTable = mountTable($("#list-table"), cfg);
    listTable.body.addEventListener("click", e => {
      const more = e.target.closest("[data-row-more]");
      if (!more) return;
      const row = listTable.rowFor(more);
      if (row && LISTS[currentList].detail) { $("#drawer-actions").innerHTML = ""; openDrawer(row.name, LISTS[currentList].detail(row)); }
    });
  }

  // =====================================================================
  // DISCHARGE
  // =====================================================================
  let dischargeId = null;
  function renderDischarge(id) {
    const a = H.admissions.find(x => x.id === id);
    dischargeId = null;
    const form = $("#discharge-form");
    if (!a || a.status === "Discharged" || a.status === "ICU") {
      $("#dc-body").innerHTML = `<div class="py-10 text-center">
        <p class="text-sm font-medium text-slate-800">${!a ? "Admission not found" : a.status === "ICU" ? `${esc(a.patient)} is in the ICU` : `${esc(a.patient)} has already been discharged`}</p>
        <p class="mt-1 text-sm text-slate-500">${a && a.status === "ICU" ? "Transfer the patient to a general ward before starting discharge." : "Return to Patient Admissions to choose another patient."}</p></div>`;
      $$("textarea, button[type=submit]", form).forEach(el => { el.disabled = true; });
      return;
    }
    dischargeId = id;
    $$("textarea, button[type=submit]", form).forEach(el => { el.disabled = false; });
    const ward = wardById(a.wardId);
    const delta = a.scoreNow - a.scoreIn;
    const ringTone = s => (s >= 80 ? "text-brand" : s >= 60 ? "text-amber-600" : "text-red-800");
    $("#dc-body").innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <span class="adm-avatar !w-12 !h-12 !text-sm !rounded-xl bg-emerald-100 text-emerald-800" aria-hidden="true">${initials(a.patient)}</span>
          <div>
            <p class="text-lg font-medium text-slate-900">${esc(a.patient)}</p>
            <p class="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500"><span class="adm-mono-pill">${esc(a.patientId)}</span><span class="inline-flex items-center gap-1">${svg("stethoscope", 12)}${esc(a.physician)}</span></p>
          </div>
        </div>
        <span class="adm-pill adm-pill--mint !py-1.5 !px-3"><span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>Cleared for Discharge</span>
      </div>

      <dl class="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-7 pb-7 border-b border-slate-100">
        <div><dt class="adm-label-caps">Admission Date</dt><dd class="mt-1.5 flex items-center gap-2 text-sm text-slate-800">${svg("calendar", 14)}${esc(a.date)}</dd></div>
        <div><dt class="adm-label-caps">Discharge Date</dt><dd class="mt-1.5 flex items-center gap-2 text-sm text-slate-800">${svg("calendar", 14)}${esc(AS_OF_SHORT)}</dd></div>
        <div><dt class="adm-label-caps">Ward &amp; Bed Freed</dt><dd class="mt-1.5 flex items-center gap-2 text-sm text-slate-800">${svg("bed", 14)}${esc(ward.name)} - Bed ${esc(a.bed)}</dd></div>
      </dl>

      <h2 class="mt-7 text-sm font-medium text-slate-800">Clinical Outcome</h2>
      <div class="adm-outcome mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-xl bg-slate-50 border border-slate-100 px-6 py-6">
        <div class="flex flex-col items-center gap-2"><p class="adm-label-caps">Score on Admission</p><span class="adm-ring ${ringTone(a.scoreIn)}">${a.scoreIn}</span></div>
        <div class="flex flex-col items-center gap-2 text-slate-400">
          ${svg("arrowRight", 20)}
          <span class="adm-pill ${delta >= 0 ? "adm-pill--mint" : "adm-pill--red"}">${svg("trend", 12)}${delta >= 0 ? "+" : ""}${delta} ${delta >= 0 ? "Improved" : "Declined"}</span>
        </div>
        <div class="flex flex-col items-center gap-2"><p class="adm-label-caps">Current Score</p><span class="adm-ring ${ringTone(a.scoreNow)}">${a.scoreNow}</span></div>
      </div>`;
    $("#dc-notes").value = "";
    $("#dc-notes-count").textContent = "0";
    $("#dc-notes-error").textContent = "";
    $("#dc-notes").removeAttribute("aria-invalid");
  }

  function finalizeDischarge(e) {
    e.preventDefault();
    const a = H.admissions.find(x => x.id === dischargeId);
    if (!a) return;
    const notes = $("#dc-notes").value.trim();
    if (notes.length < 20) {
      $("#dc-notes-error").textContent = "Add discharge notes (at least 20 characters) before finalizing.";
      $("#dc-notes").setAttribute("aria-invalid", "true");
      $("#dc-notes").focus();
      return;
    }
    const ward = wardById(a.wardId);
    const bed = H.beds.find(b => b.code === a.bed);
    const bedCode = a.bed;
    if (bed) { bed.status = "Available"; bed.patient = ""; }
    const summaryId = `s-${a.id}`;
    H.summaries[summaryId] = {
      admissionId: a.id,
      patient: a.patient,
      admitted: longDate(a.date),
      discharged: H.asOf,
      wardBed: `${ward.name}, Bed ${bedCode}`,
      physician: a.physician,
      signedAt: `${H.asOf}, ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`,
      diagnosis: a.reason,
      course: notes,
      procedures: [], medications: [], instructions: [], followUp: null,
      generated: true,
    };
    Object.assign(a, { status: "Discharged", bed: "", summaryId });
    renderDashboard();
    toast("Discharge finalized", `${a.patient} has been discharged. Bed ${bedCode} is now available.`);
    router.go(`summary/${summaryId}`);
  }

  // =====================================================================
  // FINALIZED CLINICAL SUMMARY
  // =====================================================================
  function renderSummary(id) {
    const s = H.summaries[id];
    const doc = $("#summary-doc");
    if (!s) {
      doc.innerHTML = '<p class="py-10 text-center text-sm text-slate-500">This clinical summary could not be found.</p>';
      return;
    }
    const section = (icon, title, body) => `<section><h2>${svg(icon, 20, 1.8)}${title}</h2><div class="mt-3">${body}</div></section>`;
    doc.innerHTML = `
      <header class="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 id="sum-title" class="text-2xl font-bold text-slate-900">Finalized Clinical Summary</h1>
          <p class="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">${svg("shield", 13)}Signed by ${esc(s.physician)} — ${esc(s.signedAt)}</p>
        </div>
        <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand text-white text-xs font-semibold tracking-wide">${svg("checkCircle", 13, 2.2)}FINALIZED</span>
      </header>

      <dl class="grid grid-cols-2 md:grid-cols-5 gap-5 py-6">
        <div><dt>Patient Name</dt><dd>${esc(s.patient)}</dd></div>
        <div><dt>Admission Date</dt><dd>${esc(s.admitted)}</dd></div>
        <div><dt>Discharge Date</dt><dd>${esc(s.discharged)}</dd></div>
        <div><dt>Ward / Bed</dt><dd>${esc(s.wardBed)}</dd></div>
        <div><dt>Attending Physician</dt><dd>${esc(s.physician)}</dd></div>
      </dl>

      <div class="pt-2">
        ${section("stethoscope", s.generated ? "Reason for Admission" : "Final Diagnosis", `<p>${esc(s.diagnosis)}</p>`)}
        ${section("trend", s.generated ? "Discharge Notes" : "Course in Hospital", `<p class="whitespace-pre-line">${esc(s.course)}</p>`)}
        ${s.procedures.length ? section("clipboard", "Procedures Performed", `<ul class="space-y-3">${s.procedures.map(p => `
          <li class="flex gap-3"><span class="mt-1 text-slate-500">${svg(p.icon, 15)}</span><div><p class="!text-[13.5px] font-semibold !text-slate-800 !leading-snug">${esc(p.name)}</p><p class="!text-[13px]">${esc(p.detail)}</p></div></li>`).join("")}</ul>`) : ""}
        ${s.medications.length ? section("pill", "Medications on Discharge", `
          <div class="adm-table-wrap"><table class="adm-table adm-table--plain !min-w-[480px]">
            <thead><tr><th scope="col">Medication Name</th><th scope="col">Dosage</th><th scope="col">Frequency</th></tr></thead>
            <tbody>${s.medications.map(m => `<tr><td class="!text-slate-800">${esc(m.name)}</td><td>${esc(m.dose)}</td><td>${esc(m.frequency)}</td></tr>`).join("")}</tbody>
          </table></div>`) : ""}
        ${s.instructions.length ? section("report", "Discharge Instructions &amp; Follow-Up Care", `<ul class="list-disc pl-5 space-y-1.5">${s.instructions.map(i => `<li>${esc(i)}</li>`).join("")}</ul>`) : ""}
        ${s.followUp ? `<section><div class="flex items-center gap-4 rounded-xl border border-slate-200 px-5 py-4">
            <span class="text-slate-600">${svg("calendar", 22, 1.8)}</span>
            <div><p class="adm-label-caps">Scheduled Follow-Up</p><p class="!text-xl font-bold !text-slate-900 !leading-tight mt-0.5">${esc(s.followUp.when)}</p><p class="!text-[13px]">${esc(s.followUp.where)}</p></div>
          </div></section>` : ""}
        ${s.generated ? `<section><p class="!text-xs !text-slate-400 border-t border-slate-100 pt-4">Procedures, discharge medications and follow-up appointments are pulled from the EHR. They will appear here once the EHR integration is connected.</p></section>` : ""}
      </div>`;
  }

  // =====================================================================
  // WARD MANAGEMENT
  // =====================================================================
  function renderWards() {
    const q = $("#ward-search").value.trim().toLowerCase();
    const type = $("#ward-type").value;
    const status = $("#ward-status").value;
    const list = H.wards.filter(w => {
      const s = wardStats(w);
      const band = s.pct >= 90 ? "critical" : s.pct >= 80 ? "high" : "normal";
      return (!q || `${w.name} ${w.type}`.toLowerCase().includes(q)) && (!type || w.type === type) && (!status || band === status);
    });
    $("#ward-grid").innerHTML = list.map(w => {
      const s = wardStats(w);
      const cls = occClass(s.pct);
      return `<li><a href="#beds/${w.id}" class="adm-ward ${cls}" aria-label="${esc(w.name)}: ${s.occupied} of ${s.total} beds occupied, ${s.pct}%. View beds">
        <div class="flex items-start justify-between gap-3">
          <div><p class="text-sm font-semibold text-slate-900">${esc(w.name)}</p><p class="text-xs text-slate-500 mt-0.5">${esc(w.type)}</p></div>
          <span class="adm-ward-icon">${svg(w.icon, 15)}</span>
        </div>
        <div>
          <div class="flex justify-between text-xs"><span class="text-slate-500">Occupancy</span><span class="text-slate-700 tabular-nums">${s.occupied}/${s.total} Beds</span></div>
          <div class="adm-meter ${cls} mt-2"><div style="width:${s.pct}%"></div></div>
        </div>
        <div class="grid grid-cols-2 gap-3 mt-auto">
          <div><p class="text-[11px] text-slate-500">Available</p><p class="text-xl font-bold tabular-nums ${s.available <= 2 ? "text-red-700" : "text-slate-900"}">${s.available}</p></div>
          <div><p class="text-[11px] text-slate-500">Occupancy %</p><p class="text-xl font-bold tabular-nums ${s.pct >= 80 ? "occ-text" : "text-slate-900"}">${s.pct}%</p></div>
        </div>
      </a></li>`;
    }).join("");
    $("#ward-empty").hidden = list.length > 0;
  }

  // =====================================================================
  // BED ROSTER
  // =====================================================================
  const BED_PAGE = 36;
  const bedView = { status: "", shown: BED_PAGE };
  function filteredBeds() {
    const q = $("#bed-search").value.trim().toLowerCase();
    const ward = $("#bed-ward").value;
    return H.beds.filter(b =>
      (!ward || b.wardId === ward) && (!bedView.status || b.status === bedView.status) &&
      (!q || `${b.code} ${b.room} ${b.patient}`.toLowerCase().includes(q)));
  }
  function renderBeds() {
    const list = filteredBeds();
    const shown = list.slice(0, bedView.shown);
    const counts = { Available: 0, Occupied: 0, Maintenance: 0 };
    list.forEach(b => { counts[b.status]++; });
    $("#bed-count").textContent = list.length
      ? `${list.length} beds · ${counts.Available} available · ${counts.Occupied} occupied · ${counts.Maintenance} in maintenance`
      : "";
    $("#bed-grid").innerHTML = shown.map(b => {
      const w = wardById(b.wardId);
      return `<li><button type="button" class="adm-bed" data-status="${b.status}" data-bed="${b.code}" aria-label="Bed ${b.code}, ${b.room}, ${esc(w.name)}: ${b.status}${b.patient ? `, ${esc(b.patient)}` : ""}">
        <span class="text-slate-400">${svg(b.status === "Maintenance" ? "wrench" : "bed", 15)}</span>
        <span class="adm-bed-dot" aria-hidden="true"></span>
        <span class="adm-bed-code">${b.code}</span>
        <span class="adm-bed-meta">${esc(b.room)}<span class="adm-bed-ward">${esc(w.name)}</span></span>
      </button></li>`;
    }).join("");
    $("#bed-empty").hidden = list.length > 0;
    const more = $("#bed-more");
    more.hidden = list.length <= bedView.shown;
    more.textContent = `Show more beds (${list.length - shown.length} remaining)`;
  }

  function openBed(code) {
    const b = H.beds.find(x => x.code === code);
    if (!b) return;
    const w = wardById(b.wardId);
    const fields = [["Bed", b.code], ["Room", b.room], ["Ward", `${w.name} (${w.type})`], ["Status", b.status]];
    if (b.patient) fields.push(["Patient", b.patient]);
    openDrawer(`Bed ${b.code}`, fields, b.status === "Occupied" ? "Occupied beds are freed by discharging the patient from Patient Admissions." : "");
    const actions = $("#drawer-actions");
    if (b.status === "Maintenance") actions.innerHTML = `<button type="button" class="adm-btn-primary w-full" data-bed-set="Available">Mark as Available</button>`;
    else if (b.status === "Available") actions.innerHTML = `<button type="button" class="adm-btn-outline w-full" data-bed-set="Maintenance">${svg("wrench", 14)} Mark for Maintenance</button>`;
    else {
      const adm = H.admissions.find(a => a.bed === b.code && a.status !== "Discharged");
      actions.innerHTML = adm && adm.status !== "ICU" ? `<a href="#discharge/${adm.id}" class="adm-btn-outline w-full">Start discharge for ${esc(adm.patient)}</a>` : "";
    }
    actions.onclick = e => {
      const btn = e.target.closest("[data-bed-set]");
      if (!btn) return;
      const prev = b.status;
      b.status = btn.dataset.bedSet;
      closeDrawer();
      renderBeds(); renderDashboard();
      toast(`Bed ${b.code} marked ${b.status === "Available" ? "available" : "for maintenance"}`, "", {
        undo: () => { b.status = prev; renderBeds(); renderDashboard(); },
      });
    };
  }

  // =====================================================================
  // ROUTING
  // =====================================================================
  const TITLES = { dashboard: "Command Center", admissions: "Patient Admissions", discharge: "Patient Discharge", summary: "Clinical Summary", staff: "Staff Registry", wards: "Ward Management", beds: "Bed Roster" };
  let closeMenus = () => {};

  // Paths: /hospital (command center), /hospital/admissions, /hospital/discharge/<id>,
  // /hospital/summary/<id>, /hospital/staff, /hospital/wards, /hospital/beds[/<ward>]
  const router = AppRouter.init({
    base: "/hospital",
    segments: Object.keys(TITLES),
    toPath: r => (r === "dashboard" ? "" : r),
    fromPath: p => p || "dashboard",
    owns: rest => !AppRouter.isAccessPath(rest),
  });

  function route() {
    const [name0, arg] = router.current().split("/");
    const name = TITLES[name0] ? name0 : "dashboard";
    closeMenus();
    closeDrawer();

    const viewFor = { dashboard: "dashboard", admissions: "list", staff: "list", discharge: "discharge", summary: "summary", wards: "wards", beds: "beds" };
    $$("[data-view]").forEach(v => { v.hidden = v.dataset.view !== viewFor[name]; });

    if (name === "dashboard") renderDashboard();
    if (name === "admissions" || name === "staff") openList(name);
    if (name === "discharge") renderDischarge(arg);
    if (name === "summary") renderSummary(arg);
    if (name === "wards") renderWards();
    if (name === "beds") {
      $("#bed-ward").value = wardById(arg) ? arg : "";
      bedView.shown = BED_PAGE;
      renderBeds();
    }

    const navKey = { discharge: "admissions", summary: "admissions", beds: "wards" }[name] || name;
    $$("[data-nav]").forEach(n => {
      const on = n.dataset.nav === navKey;
      n.classList.toggle("is-active", on);
      if (on && n.tagName === "A") n.setAttribute("aria-current", "page"); else n.removeAttribute("aria-current");
    });
    $$(".adm-menu-item").forEach(a => {
      if (a.getAttribute("href") === `#${name}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });

    document.title = `Prevntiv | ${TITLES[name]} · Hospital Admin`;
    window.scrollTo(0, 0);
    $("#main").focus({ preventScroll: true });
  }

  function bind() {
    router.onChange(route);
    closeMenus = window.AdminUI.bindMenus();
    window.AdminUI.bindUnbuilt();
    window.AdminUI.bindDrawer();

    $("#ward-occupancy").addEventListener("click", e => {
      const tr = e.target.closest("tr[data-ward]");
      if (tr && !e.target.closest("a")) router.go(`beds/${tr.dataset.ward}`);
    });

    $("#discharge-form").addEventListener("submit", finalizeDischarge);
    $("#dc-notes").addEventListener("input", e => {
      $("#dc-notes-count").textContent = e.target.value.trim().length;
      if (e.target.value.trim().length >= 20) { $("#dc-notes-error").textContent = ""; e.target.removeAttribute("aria-invalid"); }
    });
    $("#print-summary").addEventListener("click", () => window.print());

    $("#ward-type").innerHTML = `<option value="">All Types</option>${[...new Set(H.wards.map(w => w.type))].map(t => `<option>${esc(t)}</option>`).join("")}`;
    ["#ward-search", "#ward-type", "#ward-status"].forEach(s => $(s).addEventListener("input", renderWards));

    $("#bed-ward").innerHTML = `<option value="">All Wards</option>${H.wards.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join("")}`;
    $("[data-last-synced]").textContent = H.lastSynced;
    $("#bed-search").addEventListener("input", () => { bedView.shown = BED_PAGE; renderBeds(); });
    $("#bed-ward").addEventListener("change", e => {
      bedView.shown = BED_PAGE;
      router.replace(e.target.value ? `beds/${e.target.value}` : "beds");
      renderBeds();
    });
    $("#bed-status").addEventListener("click", e => {
      const b = e.target.closest("[data-status]");
      if (!b) return;
      bedView.status = b.dataset.status;
      bedView.shown = BED_PAGE;
      $$("[data-status]", $("#bed-status")).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      renderBeds();
    });
    $("#bed-more").addEventListener("click", () => { bedView.shown += BED_PAGE; renderBeds(); });
    $("#bed-grid").addEventListener("click", e => {
      const b = e.target.closest("[data-bed]");
      if (b) openBed(b.dataset.bed);
    });
  }

  bind();
  route();
})();
