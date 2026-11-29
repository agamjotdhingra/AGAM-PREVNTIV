/**
 * Prevntiv — Hospital Admin controller (hospital.html)
 * Routes: #dashboard · #admissions · #discharge/<admissionId> · #summary/<summaryId>
 *         #staff · #wards · #beds[/<wardId>] · #billing
 *
 * Flow: Admissions → Discharge (checklist + notes + finalize) → Finalized Clinical Summary → invoice in Billing.
 * New admissions take the first free bed in the chosen ward; wards and beds can be added.
 * All state is in memory (window.HOSPITAL_DATA); there is no hospital API yet.
 */
(() => {
  "use strict";

  const H = window.HOSPITAL_DATA;
  const { $, $$, fmt, esc, initials, svg, toast, openDrawer, closeDrawer, mountTable } = window.AdminUI;
  const K = window.Kit;

  // ---------- Settings (persisted) ----------
  const SETTINGS_DEFAULTS = { highAt: 80, criticalAt: 90, icuReserve: 2, reminderDays: 7 };
  let HS = { ...SETTINGS_DEFAULTS, ...K.prefs.get("hospital.settings", {}) };

  // ---------- Derived ward / bed stats (single source of truth: H.beds) ----------
  const wardById = id => H.wards.find(w => w.id === id);
  function wardStats(w) {
    const beds = H.beds.filter(b => b.wardId === w.id);
    const occupied = beds.filter(b => b.status === "Occupied").length;
    const maintenance = beds.filter(b => b.status === "Maintenance").length;
    const pct = beds.length ? Math.round((occupied / beds.length) * 100) : 0;
    return { total: beds.length, occupied, maintenance, available: beds.length - occupied - maintenance, pct };
  }
  const occClass = pct => (pct >= HS.criticalAt ? "occ-critical" : pct >= HS.highAt ? "occ-high" : "occ-normal");
  const occLabel = pct => (pct >= HS.criticalAt ? "Critical Level" : pct >= HS.highAt ? "High Load" : "Normal");
  const OCC_COLOR = { "occ-normal": "#029C6B", "occ-high": "#F59E0B", "occ-critical": "#DC2626" };
  function hospitalStats() {
    const total = H.beds.length;
    const occupied = H.beds.filter(b => b.status === "Occupied").length;
    const maintenance = H.beds.filter(b => b.status === "Maintenance").length;
    return { total, occupied, maintenance, available: total - occupied - maintenance, pct: Math.round((occupied / total) * 100) };
  }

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
  const AS_OF_T = parseDate(AS_OF_SHORT, "11:59 PM");
  const nowClock = () => new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  const stayDays = a => {
    const end = a.status === "Discharged" ? parseDate(H.billing[a.id]?.discharged || AS_OF_SHORT) : AS_OF_T;
    return Math.max(1, Math.round((end - parseDate(a.date, a.time)) / 864e5));
  };
  const rupees = n => `₹${fmt(Math.round(n))}`;
  const rupeesShort = n => `₹${K.compact(n)}`;

  // Seeded random → stable sample trends on every load.
  function seeded(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // Hospital-wide daily census for the last 30 days (ends on H.asOf, ends at today's live occupancy).
  function flowSeries() {
    const rnd = seeded(2026);
    const live = hospitalStats().pct;
    const out = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(2026, MONTHS.Jun, 26 - i);
      const weekend = d.getDay() === 0 || d.getDay() === 6;
      const adm = Math.round(24 + rnd() * 9 - (weekend ? 7 : 0));
      const dis = Math.max(8, Math.round(adm - 1 + (rnd() - 0.45) * 9));
      const occ = Math.round((live - i * 0.13 + Math.sin(i / 3) * 1.6) * 10) / 10;
      out.push({ label: `${d.getDate()} ${d.toLocaleString("en-GB", { month: "short" })}`, adm, dis, occ: i === 0 ? live : occ });
    }
    const today = H.admissions.filter(a => a.date === AS_OF_SHORT).length;
    out[out.length - 1].adm = Math.max(out[out.length - 1].adm, today);
    return out;
  }

  const avatarTone = ["bg-emerald-50 text-emerald-700", "bg-sky-50 text-sky-700", "bg-violet-50 text-violet-700", "bg-amber-50 text-amber-700", "bg-rose-50 text-rose-700"];
  const avatar = name => `<span class="adm-avatar ${avatarTone[name.length % avatarTone.length]}" aria-hidden="true">${initials(name)}</span>`;

  // =====================================================================
  // COMMAND CENTER
  // =====================================================================
  let flowRange = "14";
  function renderDashboard() {
    $$("[data-as-of]").forEach(e => { e.textContent = H.asOf; });
    $$("[data-hosp-name]").forEach(e => { e.textContent = `${H.hospital.name}, ${H.hospital.city}`; });
    const s = hospitalStats();
    const icu = wardStats(wardById("icu"));
    const active = H.admissions.filter(a => a.status !== "Discharged");
    const losAll = H.admissions.map(stayDays);
    const avgLos = losAll.reduce((x, y) => x + y, 0) / losAll.length;
    const flow = flowSeries();
    const last7 = flow.slice(-7), prev7 = flow.slice(-14, -7);
    const sum = (arr, k) => arr.reduce((x, y) => x + y[k], 0);
    const admDelta = Math.round(((sum(last7, "adm") - sum(prev7, "adm")) / sum(prev7, "adm")) * 100);
    const onDuty = H.staff.filter(x => x.onDuty);
    const overdue = invoices().filter(i => i.status === "Overdue");

    $("#cc-stats").innerHTML = [
      K.stat({ label: "Occupied beds", value: fmt(s.occupied), unit: `/ ${fmt(s.total)}`, tone: "hero", icon: "bed", sub: `${s.pct}% capacity · ${occLabel(s.pct)}`, spark: flow.slice(-14).map(f => f.occ), href: "#beds", delta: { value: Math.round((s.pct - flow[flow.length - 8].occ) * 10) / 10, label: `${Math.abs(Math.round((s.pct - flow[flow.length - 8].occ) * 10) / 10)} pts`, good: false, title: "vs 7 days ago" } }),
      K.stat({ label: "Inpatients tracked", value: fmt(active.length), icon: "activity", sub: `${H.admissions.filter(a => a.date === AS_OF_SHORT).length} admitted today`, href: "#admissions", spark: last7.map(f => f.adm), delta: { value: admDelta, title: "Admissions, last 7 days vs previous 7" } }),
      K.stat({ label: "ICU", value: `${icu.occupied}`, unit: `/ ${icu.total}`, icon: "heartPulse", iconTone: "red", tone: icu.available <= HS.icuReserve ? "alert" : "", sub: icu.available <= HS.icuReserve ? `Only ${icu.available} bed${icu.available === 1 ? "" : "s"} free — below reserve of ${HS.icuReserve}` : `${icu.available} beds free`, href: "#beds/icu" }),
      K.stat({ label: "Avg length of stay", value: avgLos.toFixed(1), unit: "days", icon: "clock", iconTone: "blue", sub: `Across ${H.admissions.length} recent admissions` }),
      K.stat({ label: "On-duty staff", value: fmt(H.onDuty.doctors + H.onDuty.nurses), icon: "users", iconTone: "violet", sub: `${H.onDuty.doctors} doctors · ${H.onDuty.nurses} nurses`, href: "#staff" }),
      K.stat({ label: "Overdue invoices", value: fmt(overdue.length), icon: "wallet", iconTone: "amber", sub: overdue.length ? `${rupeesShort(overdue.reduce((x, y) => x + y.amount, 0))} awaiting payment` : "Nothing overdue", action: "overdue" }),
    ].join("");

    renderInsights(s, icu, flow, overdue);
    renderFlow(flow);
    renderBedDonut(s);
    renderWardTable();
    renderFeed();
    $$("[data-last-synced]").forEach(e => { e.textContent = H.lastSynced; });
  }

  function renderInsights(s, icu, flow, overdue) {
    const hot = H.wards.map(w => ({ w, st: wardStats(w) })).sort((a, b) => b.st.pct - a.st.pct);
    const pending = H.admissions.filter(a => (a.status === "Recovery" || a.status === "Admitted") && a.scoreNow >= 80);
    const icuImproving = H.admissions.filter(a => a.status === "ICU" && a.scoreNow - a.scoreIn >= 10);
    const coolest = hot[hot.length - 1];
    const next7 = flow.slice(-7);
    const net = next7.reduce((x, f) => x + f.adm - f.dis, 0);
    K.insight($("#cc-si"), {
      storeKey: "hospital",
      title: "Prevntiv SI · Operations",
      subtitle: "Synthesised from beds, admissions, staffing and billing",
      summary: `The hospital is at <strong>${s.pct}% capacity</strong> (${s.occupied} of ${s.total} beds). <strong>${esc(hot[0].w.name)}</strong> is the tightest ward at ${hot[0].st.pct}%, while ${esc(coolest.w.name)} has the most headroom (${coolest.st.available} free beds). Over the last 7 days ${net >= 0 ? `admissions outpaced discharges by <strong>${net} patient${net === 1 ? "" : "s"}</strong>` : `discharges outpaced admissions by <strong>${-net} patient${net === -1 ? "" : "s"}</strong>`}; ${pending.length} inpatient${pending.length === 1 ? " is" : "s are"} clinically ready for discharge, which would free capacity before the evening peak.`,
      cards: [
        { title: "ICU pressure", tag: icu.available <= HS.icuReserve ? "Act now" : "Watch", tone: icu.available <= HS.icuReserve ? "red" : "amber",
          body: `${icu.occupied}/${icu.total} beds used, ${icu.available} free. ${icuImproving.length} ICU patient${icuImproving.length === 1 ? " has" : "s have"} improved ≥10 points and may step down to a ward.`,
          action: { label: "Open ICU beds", href: "#beds/icu" } },
        { title: "Discharge-ready patients", tag: `${pending.length} ready`, tone: "mint",
          body: pending.length ? `${pending.map(a => esc(a.patient)).slice(0, 3).join(", ")} ${pending.length > 3 ? "and others " : ""}score 80+ and are out of the ICU.` : "No inpatients currently meet the discharge-ready score.",
          action: pending[0] ? { label: `Start discharge for ${pending[0].patient.split(" ")[0]}`, href: `#discharge/${pending[0].id}` } : { label: "View admissions", href: "#admissions" } },
        { title: "Collections", tag: overdue.length ? `${overdue.length} overdue` : "On track", tone: overdue.length ? "amber" : "mint",
          body: `${rupeesShort(H.revenue[5].collected)} collected of ${rupeesShort(H.revenue[5].billed)} billed in June (${Math.round((H.revenue[5].collected / H.revenue[5].billed) * 100)}%). ${overdue.length ? `${rupeesShort(overdue.reduce((x, y) => x + y.amount, 0))} is overdue.` : ""}`,
          action: { label: "Review overdue invoices", run: () => { router.go("billing"); billTable?.set({ segment: "Overdue" }); } } },
      ],
      chips: [
        { label: "Which ward can take the next admission?", run: () => suggestWard() },
        { label: "Show beds under maintenance", run: () => { router.go("beds"); setBedStatus("Maintenance"); } },
        { label: "Who is on duty now?", run: () => { router.go("staff"); listTable?.set({ selects: { onDutyKey: "yes" } }); } },
      ],
    });
  }

  function suggestWard() {
    const best = H.wards.filter(w => w.id !== "icu").map(w => ({ w, st: wardStats(w) })).sort((a, b) => a.st.pct - b.st.pct)[0];
    toast(`${best.w.name} has the most room`, `${best.st.available} free beds at ${best.st.pct}% occupancy. Opening its roster.`, { tone: "info" });
    router.go(`beds/${best.w.id}`);
  }

  function renderFlow(flow) {
    const n = Number(flowRange);
    const f = flow.slice(-n);
    const sum = k => f.reduce((x, y) => x + y[k], 0);
    $("#flow-totals").innerHTML = [
      ["Admissions", fmt(sum("adm")), "#029C6B"], ["Discharges", fmt(sum("dis")), "#6366F1"],
      ["Net change", `${sum("adm") - sum("dis") >= 0 ? "+" : ""}${sum("adm") - sum("dis")}`, "#0F172A"],
      ["Peak occupancy", `${Math.max(...f.map(x => x.occ))}%`, "#B45309"],
    ].map(([l, v, c]) => `<div><p class="kit-micro">${l}</p><p class="text-xl font-bold tabular-nums mt-0.5" style="color:${c}">${v}</p></div>`).join("");
    K.line($("#flow-chart"), {
      labels: f.map(x => x.label), height: 230, ariaLabel: `Admissions and discharges, last ${n} days`,
      series: [
        { name: "Admissions", color: "#029C6B", values: f.map(x => x.adm) },
        { name: "Discharges", color: "#6366F1", values: f.map(x => x.dis), area: false },
        { name: "Occupancy", color: "#F59E0B", values: f.map(x => x.occ * 0.4), dashed: true, format: v => `${Math.round((v / 0.4) * 10) / 10}%` },
      ],
      format: v => fmt(v),
    });
  }

  function renderBedDonut(s) {
    K.donut($("#bed-donut"), {
      centerLabel: "Beds", size: 156,
      items: [
        { label: "Occupied", value: s.occupied, color: "#029C6B", id: "Occupied" },
        { label: "Available", value: s.available, color: "#A7F3D0", id: "Available" },
        { label: "Maintenance", value: s.maintenance, color: "#F59E0B", id: "Maintenance" },
      ],
      onClick: it => { router.go("beds"); setBedStatus(it.id); },
    });
  }

  let wardSort = "pct";
  function renderWardTable() {
    const rows = H.wards.map(w => ({ w, s: wardStats(w) }))
      .sort((a, b) => wardSort === "pct" ? b.s.pct - a.s.pct : wardSort === "free" ? b.s.available - a.s.available : a.w.name.localeCompare(b.w.name));
    $("#ward-occupancy").innerHTML = rows.map(({ w, s }) => {
      const cls = occClass(s.pct);
      const crit = cls === "occ-critical";
      return `
        <tr class="adm-row-link ${crit ? "adm-row-critical" : ""}" data-ward="${w.id}">
          <td><a href="#beds/${w.id}" class="hover:underline underline-offset-2 ${crit ? "" : "text-slate-900 font-semibold"}">${esc(w.name)}</a></td>
          <td>${esc(w.type)}</td>
          <td class="whitespace-nowrap ${crit ? "text-red-700 font-semibold" : "text-slate-800"}">${s.occupied}/${s.total} <span class="text-xs ${crit ? "" : "text-slate-400"} font-normal">(${s.pct}%)</span></td>
          <td class="tabular-nums font-semibold ${s.available <= 2 ? "text-red-700" : "text-slate-800"}">${s.available}</td>
          <td><div class="flex items-center gap-3"><div class="adm-meter ${cls} flex-1" role="meter" aria-label="${esc(w.name)} occupancy" aria-valuenow="${s.pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${s.pct}%"></div></div><span class="kit-badge kit-badge--${crit ? "red" : cls === "occ-high" ? "amber" : "mint"}">${occLabel(s.pct).replace(" Level", "")}</span></div></td>
        </tr>`;
    }).join("");
  }

  function renderFeed() {
    const events = [];
    H.admissions.forEach(a => {
      events.push({ t: parseDate(a.date, a.time), when: `${a.date.slice(0, 6)}, ${a.time}`, icon: "activity", tone: a.status === "ICU" ? "red" : "blue", text: `<strong>${esc(a.patient)}</strong> admitted to ${esc(wardById(a.wardId).name)}`, href: a.status === "Discharged" ? (a.summaryId ? `#summary/${a.summaryId}` : "#admissions") : `#discharge/${a.id}` });
      if (a.status === "Discharged") {
        const d = H.billing[a.id]?.discharged || AS_OF_SHORT;
        events.push({ t: parseDate(d, a.dischargedTime || "03:45 PM"), when: `${d.slice(0, 6)}${a.dischargedTime ? `, ${a.dischargedTime}` : ""}`, icon: "logout", tone: "green", text: `<strong>${esc(a.patient)}</strong> discharged`, href: a.summaryId ? `#summary/${a.summaryId}` : "#admissions" });
      }
    });
    events.sort((a, b) => b.t - a.t);
    $("#cc-feed").innerHTML = events.slice(0, 6).map(e => `
      <a href="${e.href}" class="kit-list-item">
        <span class="adm-feed-icon tone-${e.tone}">${svg(e.icon, 15, 1.8)}</span>
        <span class="min-w-0 flex-1"><span class="block text-[13px] text-slate-700 truncate">${e.text}</span><span class="block text-[11.5px] text-slate-400 mt-0.5">${esc(e.when)}</span></span>
        <span class="text-slate-300">${svg("arrowRight", 14)}</span>
      </a>`).join("");
  }

  function exportSnapshot() {
    U_download("prevntiv-ward-snapshot.csv", ["Ward", "Type", "Total beds", "Occupied", "Available", "Maintenance", "Occupancy %"],
      H.wards.map(w => { const s = wardStats(w); return [w.name, w.type, s.total, s.occupied, s.available, s.maintenance, s.pct]; }));
    toast("Snapshot exported", "prevntiv-ward-snapshot.csv", { ms: 3000 });
  }
  const U_download = window.AdminUI.downloadCsv;

  // =====================================================================
  // TABLE PAGES — Admissions, Staff
  // =====================================================================
  const admissionTone = { Admitted: "blue", ICU: "red", Recovery: "green", Observation: "orange", Discharged: "slate" };
  const roleTone = { Doctor: "green", Nurse: "red", Admin: "blue" };
  const shiftDot = { Morning: "#F59E0B", Evening: "#F97316", Night: "#6366F1", General: "#94A3B8" };

  const LISTS = {
    admissions: {
      title: '<strong>Patient</strong> <span>Admissions</span>',
      subtitle: "Recent admissions and discharges, from admission through to the final bill.",
      action: () => `<button type="button" class="adm-btn-primary" data-new-admission>${svg("plus", 15, 2.4)} New Admission</button>`,
      search: "Search by patient name or reason…",
      rows: () => H.admissions,
      rowId: a => a.id,
      searchText: a => `${a.patient} ${a.patientId} ${a.reason} ${a.physician} ${a.bed} ${wardById(a.wardId).name}`,
      selects: [
        { key: "status", label: "Filter by status", options: [["", "All statuses"], ...Object.keys(admissionTone).map(s => [s, s])] },
        { key: "wardId", label: "Filter by ward", options: [["", "All wards"], ...H.wards.map(w => [w.id, w.name])] },
      ],
      sort: { label: "Sort admissions", options: [["newest", "Newest first"], ["oldest", "Oldest first"], ["score", "Lowest score first"], ["los", "Longest stay first"]],
        apply: (rows, by) => [...rows].sort((a, b) => by === "score" ? a.scoreNow - b.scoreNow : by === "los" ? stayDays(b) - stayDays(a) : (by === "oldest" ? 1 : -1) * (parseDate(a.date, a.time) - parseDate(b.date, b.time))) },
      exportCsv: rows => U_download("prevntiv-admissions.csv", ["Date", "Time", "Patient", "Patient ID", "Reason", "Ward", "Bed", "Physician", "Status", "Score on admission", "Current score"],
        rows.map(a => [a.date, a.time, a.patient, a.patientId, a.reason, wardById(a.wardId).name, a.bed, a.physician, a.status, a.scoreIn, a.scoreNow])),
      pageSize: 8,
      noun: "patients",
      columns: ["Admission Date", "Patient", "Department / Bed", "Primary Physician", "Health Score", "Status", { label: "Action", num: true }],
      row: a => {
        const ward = wardById(a.wardId);
        let action;
        if (a.status === "Discharged") {
          action = a.summaryId
            ? `<a href="#summary/${a.summaryId}" class="adm-link !text-[12.5px]">View Summary</a>`
            : '<span class="text-xs text-slate-400">Completed</span>';
        } else if (a.status === "ICU") {
          action = `<button type="button" class="adm-btn-outline adm-btn-sm" data-transfer="${a.id}" title="Step down from ICU to a ward bed">Step down</button>`;
        } else {
          action = `<a href="#discharge/${a.id}" class="adm-btn-outline adm-btn-sm" aria-label="Discharge ${esc(a.patient)}">Discharge</a>`;
        }
        const d = a.scoreNow - a.scoreIn;
        return `
          <td class="whitespace-nowrap"><p class="text-slate-800 font-medium">${esc(a.date)}</p><p class="text-xs text-slate-400 mt-0.5">${esc(a.time)} · ${stayDays(a)}d stay</p></td>
          <td><button type="button" class="text-left group" data-adm="${a.id}"><span class="block font-semibold text-slate-900 group-hover:text-brand group-hover:underline underline-offset-2">${esc(a.patient)}</span><span class="block text-xs text-slate-500 mt-0.5">${esc(a.reason)}</span></button></td>
          <td><p class="text-slate-800">${esc(ward.name)}</p><p class="text-xs text-slate-500 mt-0.5">${a.bed ? `Bed ${esc(a.bed)}` : "Discharged"}</p></td>
          <td class="whitespace-nowrap text-slate-700">${esc(a.physician)}</td>
          <td class="whitespace-nowrap"><span class="font-bold tabular-nums ${a.scoreNow >= 80 ? "text-brand" : a.scoreNow >= 60 ? "text-amber-600" : "text-red-700"}">${a.scoreNow}</span> <span class="kit-delta ${d >= 0 ? "kit-delta--up" : "kit-delta--down"}">${d >= 0 ? "▲" : "▼"} ${Math.abs(d)}</span></td>
          <td><span class="adm-pill adm-pill--${admissionTone[a.status]}">${esc(a.status)}</span></td>
          <td class="is-num whitespace-nowrap">${action}</td>`;
      },
      stats: () => {
        const active = H.admissions.filter(a => a.status !== "Discharged");
        const by = s => H.admissions.filter(a => a.status === s).length;
        const los = active.map(stayDays);
        return [
          { label: "Active inpatients", value: active.length, icon: "activity", sub: `Avg stay ${(los.reduce((x, y) => x + y, 0) / los.length).toFixed(1)} days`, filter: { status: "" } },
          { label: "ICU", value: by("ICU"), icon: "heartPulse", iconTone: "red", sub: "Critical care", filter: { status: "ICU" }, tone: by("ICU") ? "alert" : "" },
          { label: "Observation", value: by("Observation"), icon: "eye", iconTone: "amber", sub: "Under evaluation", filter: { status: "Observation" } },
          { label: "Recovery", value: by("Recovery"), icon: "trend", sub: "Improving", filter: { status: "Recovery" } },
          { label: "Discharged", value: by("Discharged"), icon: "logout", iconTone: "slate", sub: "This period", filter: { status: "Discharged" } },
        ];
      },
    },

    staff: {
      title: '<strong>Staff</strong> <span>Registry</span>',
      subtitle: () => `Recently active clinical and administrative staff (${H.staff.length} of ${H.staffTotal}).`,
      action: () => `<button type="button" class="adm-btn-primary" data-add-staff>${svg("plus", 15, 2.4)} Add Staff Member</button>`,
      search: "Search by name, ID, or role…",
      rows: () => H.staff.map(s => Object.assign(s, { onDutyKey: s.onDuty ? "yes" : "no" })),
      rowId: s => s.empId,
      searchText: s => `${s.name} ${s.empId} ${s.role} ${s.qualification}`,
      selects: [
        { key: "role", label: "Filter by role", options: [["", "All roles"], ["Doctor", "Doctors"], ["Nurse", "Nurses"], ["Admin", "Admin"]] },
        { key: "shift", label: "Filter by shift", options: [["", "All shifts"], ...Object.keys(shiftDot).map(s => [s, s])] },
        { key: "onDutyKey", label: "Filter by duty status", options: [["", "Any status"], ["yes", "On duty"], ["no", "Off duty"]] },
      ],
      exportCsv: rows => U_download("prevntiv-staff.csv", ["Name", "Qualification", "Employee ID", "Role", "Shift", "Shift time", "On duty"], rows.map(s => [s.name, s.qualification, s.empId, s.role, s.shift, s.shiftTime, s.onDuty ? "Yes" : "No"])),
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
        <td><div class="flex items-center justify-end gap-2"><button type="button" class="adm-btn-outline adm-btn-sm" data-duty="${s.empId}">${s.onDuty ? "Clock out" : "Clock in"}</button><button type="button" class="adm-act adm-act--more" data-row-more aria-label="View details for ${esc(s.name)}">${svg("more", 16)}</button></div></td>`,
      detail: s => [["Name", s.name], ["Qualification", s.qualification], ["Employee ID", s.empId], ["Role", s.role], ["Shift", `${s.shift} · ${s.shiftTime}`], ["Status", s.onDuty ? "On duty" : "Off duty"]],
      stats: () => {
        const on = H.staff.filter(s => s.onDuty);
        const r = role => H.staff.filter(s => s.role === role);
        return [
          { label: "On duty now", value: on.length, unit: `/ ${H.staff.length}`, icon: "users", sub: "Clocked in across wards", filter: { onDutyKey: "yes", role: "" }, tone: "hero" },
          { label: "Doctors", value: r("Doctor").length, icon: "stethoscope", sub: `${r("Doctor").filter(s => s.onDuty).length} on duty`, filter: { role: "Doctor", onDutyKey: "" } },
          { label: "Nurses", value: r("Nurse").length, icon: "heartPulse", iconTone: "red", sub: `${r("Nurse").filter(s => s.onDuty).length} on duty`, filter: { role: "Nurse", onDutyKey: "" } },
          { label: "Admin", value: r("Admin").length, icon: "clipboard", iconTone: "blue", sub: `${r("Admin").filter(s => s.onDuty).length} on duty`, filter: { role: "Admin", onDutyKey: "" } },
        ];
      },
      extra: () => {
        const shifts = Object.keys(shiftDot);
        const roleColor = { Doctor: "#029C6B", Nurse: "#F43F5E", Admin: "#3B82F6" };
        return `<article class="adm-card mt-6 p-6"><div class="kit-section-title flex-wrap"><div><h2>Shift <span>Coverage</span></h2><p class="kit-muted mt-0.5">Staff per shift by role. Select a shift to filter the registry.</p></div>
          <div class="kit-legend">${Object.entries(roleColor).map(([k, c]) => `<span><i style="background:${c}"></i>${k}</span>`).join("")}</div></div>
          <div class="mt-5">${K.hbars(shifts.map(sh => ({ label: sh, id: sh, parts: Object.entries(roleColor).map(([role, color]) => ({ label: role, color, value: H.staff.filter(s => s.shift === sh && s.role === role).length })) })), { clickable: true, attr: "data-shift", format: v => `${v} staff` })}</div></article>`;
      },
    },
  };

  let listTable = null;
  let currentList = "";
  function openList(name) {
    const cfg = LISTS[name];
    currentList = name;
    $("#list-title").innerHTML = cfg.title;
    $("#list-subtitle").textContent = typeof cfg.subtitle === "function" ? cfg.subtitle() : cfg.subtitle;
    $("#list-action").innerHTML = cfg.action();
    $("#list-extra").innerHTML = cfg.extra ? cfg.extra() : "";
    listTable = mountTable($("#list-table"), { ...cfg, onRender: (_, st) => syncListStats(st) });
    listTable.body.addEventListener("click", e => {
      const more = e.target.closest("[data-row-more]");
      if (more) {
        const row = listTable.rowFor(more);
        if (row && cfg.detail) { openStaff(row); }
        return;
      }
      const adm = e.target.closest("[data-adm]");
      if (adm) return openAdmission(adm.dataset.adm);
      const tr = e.target.closest("[data-transfer]");
      if (tr) return stepDown(tr.dataset.transfer);
      const duty = e.target.closest("[data-duty]");
      if (duty) return toggleDuty(duty.dataset.duty);
    });
  }

  function syncListStats(st) {
    const cfg = LISTS[currentList];
    if (!cfg?.stats) { $("#list-stats").innerHTML = ""; return; }
    const items = cfg.stats();
    $("#list-stats").innerHTML = items.map((it, i) => {
      const on = Object.entries(it.filter).every(([k, v]) => (st.selects[k] || "") === v) && !st.q;
      return K.stat({ ...it, value: fmt(it.value), action: `list-${i}`, pressed: on });
    }).join("");
  }

  $("#list-stats").addEventListener("click", e => {
    const b = e.target.closest("[data-stat]");
    if (!b || !listTable) return;
    const it = LISTS[currentList].stats()[+b.dataset.stat.split("-")[1]];
    listTable.set({ q: "", selects: it.filter });
  });
  $("#list-extra").addEventListener("click", e => {
    const b = e.target.closest("[data-shift]");
    if (b && listTable) listTable.set({ selects: { shift: listTable.state().selects.shift === b.dataset.shift ? "" : b.dataset.shift } });
  });

  function openAdmission(id) {
    const a = H.admissions.find(x => x.id === id);
    if (!a) return;
    const w = wardById(a.wardId);
    const inv = invoices().find(i => i.admissionId === a.id);
    const d = a.scoreNow - a.scoreIn;
    const tone = s => (s >= 80 ? "#029C6B" : s >= 60 ? "#D97706" : "#B91C1C");
    K.panel(a.patient, `
      <div class="flex items-center gap-3"><span class="adm-pill adm-pill--${admissionTone[a.status]}">${esc(a.status)}</span><span class="adm-mono-pill">${esc(a.patientId)}</span></div>
      <div class="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl bg-slate-50 border border-slate-100 p-4">
        <div class="text-center"><p class="kit-micro mb-2">On admission</p>${K.ring(a.scoreIn, { size: 64, color: tone(a.scoreIn), label: a.scoreIn })}</div>
        <span class="kit-delta ${d >= 0 ? "kit-delta--up" : "kit-delta--down"}">${d >= 0 ? "▲" : "▼"} ${Math.abs(d)} pts</span>
        <div class="text-center"><p class="kit-micro mb-2">Current</p>${K.ring(a.scoreNow, { size: 64, color: tone(a.scoreNow), label: a.scoreNow })}</div>
      </div>
      <dl class="kit-kv mt-5">
        <div><dt>Reason</dt><dd>${esc(a.reason)}</dd></div>
        <div><dt>Admitted</dt><dd>${esc(a.date)}, ${esc(a.time)}</dd></div>
        <div><dt>Ward / bed</dt><dd>${esc(w.name)}${a.bed ? ` · ${esc(a.bed)}` : ""}</dd></div>
        <div><dt>Length of stay</dt><dd>${stayDays(a)} day${stayDays(a) === 1 ? "" : "s"}</dd></div>
        <div><dt>Physician</dt><dd>${esc(a.physician)}</dd></div>
        <div><dt>Running bill</dt><dd>${inv ? rupees(inv.amount) : "—"}</dd></div>
      </dl>`,
      `<div class="grid gap-2">
        ${a.status === "Discharged" ? (a.summaryId ? `<a href="#summary/${a.summaryId}" class="adm-btn-primary w-full">View clinical summary</a>` : "") :
          a.status === "ICU" ? `<button type="button" class="adm-btn-primary w-full" data-panel-stepdown="${a.id}">Step down to a ward bed</button>` : `<a href="#discharge/${a.id}" class="adm-btn-primary w-full">Start discharge</a>`}
        ${a.bed ? `<a href="#beds/${a.wardId}" class="adm-btn-outline w-full">Open ${esc(w.name)} beds</a>` : ""}
        <a href="#billing" class="adm-btn-outline w-full" data-panel-bill="${inv?.id || ""}">View invoice</a>
      </div>`);
    $("#drawer-actions").onclick = e => {
      const sd = e.target.closest("[data-panel-stepdown]");
      if (sd) { closeDrawer(); stepDown(sd.dataset.panelStepdown); }
      const bill = e.target.closest("[data-panel-bill]");
      if (bill) setTimeout(() => billTable?.set({ q: a.patient }), 0);
      if (e.target.closest("a")) closeDrawer();
    };
  }

  function stepDown(id) {
    const a = H.admissions.find(x => x.id === id);
    if (!a || a.status !== "ICU") return;
    const target = H.wards.filter(w => w.id !== "icu" && w.type !== "Specialized").map(w => ({ w, st: wardStats(w) })).sort((x, y) => y.st.available - x.st.available)[0];
    const bed = H.beds.find(b => b.wardId === target.w.id && b.status === "Available");
    if (!bed) return toast("No ward bed free", "Free a bed before stepping this patient down.", { tone: "danger" });
    const prev = { wardId: a.wardId, bed: a.bed, status: a.status };
    const oldBed = H.beds.find(b => b.code === a.bed);
    if (oldBed) { oldBed.status = "Available"; oldBed.patient = ""; }
    bed.status = "Occupied"; bed.patient = a.patient;
    Object.assign(a, { wardId: target.w.id, bed: bed.code, status: "Recovery" });
    listTable?.render({ flashId: a.id });
    renderDashboard();
    toast(`${a.patient} stepped down`, `Moved to ${target.w.name}, bed ${bed.code}. ICU bed ${prev.bed} is free.`, {
      undo: () => {
        bed.status = "Available"; bed.patient = "";
        if (oldBed) { oldBed.status = "Occupied"; oldBed.patient = a.patient; }
        Object.assign(a, prev);
        listTable?.render({ flashId: a.id }); renderDashboard();
      },
    });
  }

  function openStaff(s) {
    openDrawer(s.name, LISTS.staff.detail(s), "");
    $("#drawer-actions").innerHTML = `<button type="button" class="adm-btn-${s.onDuty ? "outline" : "primary"} w-full" data-duty="${s.empId}">${s.onDuty ? "Clock out" : "Clock in"} ${esc(s.name.split(" ").slice(-1)[0])}</button>`;
    $("#drawer-actions").onclick = e => { const b = e.target.closest("[data-duty]"); if (b) { closeDrawer(); toggleDuty(b.dataset.duty); } };
  }

  function toggleDuty(empId) {
    const s = H.staff.find(x => x.empId === empId);
    if (!s) return;
    s.onDuty = !s.onDuty;
    const key = s.role === "Doctor" ? "doctors" : s.role === "Nurse" ? "nurses" : null;
    if (key) H.onDuty[key] += s.onDuty ? 1 : -1;
    const redraw = () => { if (currentList === "staff") { listTable.render({ flashId: s.empId }); $("#list-extra").innerHTML = LISTS.staff.extra(); } };
    redraw();
    toast(`${s.name} ${s.onDuty ? "clocked in" : "clocked out"}`, "", {
      undo: () => { s.onDuty = !s.onDuty; if (key) H.onDuty[key] += s.onDuty ? 1 : -1; redraw(); },
    });
  }

  // ---------- New admission ----------
  function newAdmission(prefWard) {
    const doctors = H.staff.filter(s => s.role === "Doctor").map(s => s.name);
    const wardOpt = H.wards.map(w => { const st = wardStats(w); return [w.id, `${w.name} — ${st.available} free`]; });
    K.form({
      title: "New admission", subtitle: "The patient is placed in the first free bed of the ward you choose.", icon: "userPlus", submitLabel: "Admit patient",
      fields: [
        { name: "patient", label: "Patient name", required: true, placeholder: "e.g. Ravi Shankar" },
        { name: "patientId", label: "Prevntiv Health ID", placeholder: "e.g. PR-4821X", hint: "Leave blank to generate one.", pattern: /^PR-\w{4,6}$/i, patternMsg: "Use the format PR-0000X." },
        { name: "reason", label: "Reason for admission", required: true, full: true, placeholder: "e.g. Community-acquired pneumonia" },
        { name: "wardId", label: "Ward", type: "select", options: wardOpt, value: prefWard || "general", required: true },
        { name: "physician", label: "Primary physician", type: "select", options: doctors, required: true, placeholder: "Select physician" },
        { name: "status", label: "Admission type", type: "select", options: ["Admitted", "Observation", "ICU"], value: "Admitted" },
        { name: "scoreIn", label: "Health score on admission", type: "number", min: 1, max: 100, value: "65", hint: "From the patient's Prevntiv record." },
      ],
      onChange: (v, { el, field }) => {
        if (field === "wardId" && (v.wardId === "icu") !== (v.status === "ICU")) $('[name="status"]', el).value = v.wardId === "icu" ? "ICU" : "Admitted";
        const w = wardById(v.wardId);
        const st = w && wardStats(w);
        let hint = $("[data-ward-hint]", el);
        if (!hint) { hint = document.createElement("p"); hint.className = "adm-field-hint"; hint.dataset.wardHint = ""; $('[data-field="wardId"]', el).appendChild(hint); }
        hint.innerHTML = st ? (st.available ? `Next free bed: <strong>${H.beds.find(b => b.wardId === w.id && b.status === "Available").code}</strong> · ${st.pct}% occupied` : '<span class="text-red-700 font-medium">No free beds in this ward.</span>') : "";
      },
      validate: v => {
        const w = wardById(v.wardId);
        if (!w || !wardStats(w).available) return { wardId: "This ward has no free beds. Choose another ward." };
        if (v.status === "ICU" && v.wardId !== "icu") return { status: "ICU admissions must use the ICU ward." };
        if (v.wardId === "icu" && v.status !== "ICU") return { status: "Admissions to the ICU ward use the ICU admission type." };
        if (v.patientId && H.admissions.some(a => a.patientId.toUpperCase() === v.patientId.toUpperCase() && a.status !== "Discharged")) return { patientId: "This patient is already admitted." };
        return {};
      },
      onSubmit: v => {
        const bed = H.beds.find(b => b.wardId === v.wardId && b.status === "Available");
        const id = `a${H.admissions.length + 1}`;
        const a = {
          id, date: AS_OF_SHORT, time: nowClock(), patient: v.patient, patientId: (v.patientId || `PR-${Math.floor(1000 + Math.random() * 9000)}${String.fromCharCode(78 + H.admissions.length % 12)}`).toUpperCase(),
          reason: v.reason, wardId: v.wardId, bed: bed.code, physician: v.physician, status: v.status, scoreIn: Number(v.scoreIn) || 65, scoreNow: Number(v.scoreIn) || 65,
        };
        H.admissions.unshift(a);
        H.billing[id] = { payer: "Cash" };
        bed.status = "Occupied"; bed.patient = a.patient;
        notesState.unshift({ id: `n-${id}`, icon: "userPlus", tone: "blue", title: `<strong>${esc(a.patient)}</strong> admitted to ${esc(wardById(a.wardId).name)}, bed ${a.bed}`, time: "Just now", read: false, href: "#admissions" });
        notes?.sync();
        renderDashboard();
        if (currentList === "admissions" && !$('[data-view="list"]').hidden) { listTable.set({ q: a.patient, selects: { status: "", wardId: "" } }); listTable.render({ flashId: id }); }
        toast("Patient admitted", `${a.patient} → ${wardById(a.wardId).name}, bed ${a.bed}.`, {
          undo: () => {
            H.admissions.splice(H.admissions.indexOf(a), 1);
            bed.status = "Available"; bed.patient = "";
            renderDashboard();
            if (currentList === "admissions") listTable.render();
          },
        });
      },
    });
  }

  // ---------- Add staff ----------
  function addStaff() {
    K.form({
      title: "Add staff member", subtitle: "They appear in the registry and shift coverage straight away.", icon: "userPlus", submitLabel: "Add to registry",
      fields: [
        { name: "name", label: "Full name", required: true, placeholder: "e.g. Dr. Rohit Bansal" },
        { name: "role", label: "Role", type: "select", options: ["Doctor", "Nurse", "Admin"], value: "Doctor", required: true },
        { name: "qualification", label: "Qualification", required: true, placeholder: "e.g. MBBS, MD (Medicine)", full: true },
        { name: "shift", label: "Shift", type: "select", options: ["Morning", "Evening", "Night", "General"], value: "Morning" },
        { name: "onDuty", label: "On duty", type: "toggle", text: "Clock in now", value: false },
      ],
      validate: v => (v.role === "Doctor" && !/^dr\.?\s/i.test(v.name) ? { name: "Doctors are listed with the “Dr.” prefix." } : {}),
      onSubmit: v => {
        const times = { Morning: "8:00 AM - 4:00 PM", Evening: "4:00 PM - 12:00 AM", Night: "12:00 AM - 8:00 AM", General: "9:00 AM - 5:00 PM" };
        const empId = `EMP-${8200 + H.staff.length}`;
        const s = { name: v.name, qualification: v.qualification, empId, role: v.role, shiftTime: times[v.shift], shift: v.shift, onDuty: v.onDuty };
        H.staff.unshift(s);
        H.staffTotal++;
        if (currentList === "staff") $("#list-subtitle").textContent = LISTS.staff.subtitle();
        if (v.onDuty && v.role !== "Admin") H.onDuty[v.role === "Doctor" ? "doctors" : "nurses"]++;
        if (currentList === "staff" && !$('[data-view="list"]').hidden) { listTable.set({ q: s.name, selects: { role: "", shift: "", onDutyKey: "" } }); listTable.render({ flashId: empId }); $("#list-extra").innerHTML = LISTS.staff.extra(); }
        toast("Staff member added", `${s.name} (${empId}) · ${s.role}, ${s.shift} shift.`);
      },
    });
  }

  // =====================================================================
  // DISCHARGE
  // =====================================================================
  let dischargeId = null;
  const CHECKLIST = [
    ["meds", "Medications reconciled", "Discharge medicines checked against inpatient chart"],
    ["followup", "Follow-up booked", "Appointment scheduled with the treating physician"],
    ["education", "Patient education done", "Warning signs and home care explained to patient / family"],
    ["bill", "Final bill shared", "Invoice reviewed with the patient or payer"],
  ];
  let checklist = {};
  function renderChecklist() {
    const done = CHECKLIST.filter(([k]) => checklist[k]).length;
    $("#dc-checklist").innerHTML = `
      <div class="rounded-2xl border border-slate-200 p-5">
        <div class="flex items-center justify-between gap-4">
          <div><h2 class="text-sm font-semibold text-slate-800">Discharge checklist</h2><p class="text-xs text-slate-500 mt-0.5">${done === CHECKLIST.length ? "All steps complete — ready to finalize." : `${CHECKLIST.length - done} step${CHECKLIST.length - done === 1 ? "" : "s"} left before the patient leaves.`}</p></div>
          ${K.ring((done / CHECKLIST.length) * 100, { size: 52, stroke: 6, label: `${done}/${CHECKLIST.length}`, font: 12, color: done === CHECKLIST.length ? "#029C6B" : "#F59E0B" })}
        </div>
        <div class="grid sm:grid-cols-2 gap-2 mt-4">${CHECKLIST.map(([k, l, d]) => `
          <label class="flex items-start gap-3 rounded-xl border ${checklist[k] ? "border-emerald-200 bg-emerald-50/50" : "border-slate-200"} px-3.5 py-3 cursor-pointer transition-colors">
            <input type="checkbox" class="mt-0.5 w-4 h-4 accent-emerald-600" data-check="${k}" ${checklist[k] ? "checked" : ""}>
            <span><span class="block text-[13px] font-semibold text-slate-800">${l}</span><span class="block text-[11.5px] text-slate-500 mt-0.5">${d}</span></span>
          </label>`).join("")}</div>
      </div>`;
  }

  function renderDischarge(id) {
    const a = H.admissions.find(x => x.id === id);
    dischargeId = null;
    checklist = {};
    const form = $("#discharge-form");
    if (!a || a.status === "Discharged" || a.status === "ICU") {
      $("#dc-body").innerHTML = `<div class="py-10 text-center">
        <p class="text-sm font-medium text-slate-800">${!a ? "Admission not found" : a.status === "ICU" ? `${esc(a.patient)} is in the ICU` : `${esc(a.patient)} has already been discharged`}</p>
        <p class="mt-1 text-sm text-slate-500">${a && a.status === "ICU" ? "Step the patient down to a ward bed before starting discharge." : "Return to Patient Admissions to choose another patient."}</p>
        ${a && a.status === "ICU" ? `<button type="button" class="adm-btn-primary mt-4" data-dc-stepdown="${a.id}">Step down ${esc(a.patient.split(" ")[0])} now</button>` : ""}</div>`;
      $("#dc-checklist").innerHTML = "";
      $$("textarea, button[type=submit]", form).forEach(el => { el.disabled = true; });
      return;
    }
    dischargeId = id;
    $$("textarea, button[type=submit]", form).forEach(el => { el.disabled = false; });
    const ward = wardById(a.wardId);
    const delta = a.scoreNow - a.scoreIn;
    const ringTone = s => (s >= 80 ? "text-brand" : s >= 60 ? "text-amber-600" : "text-red-800");
    const inv = invoices().find(i => i.admissionId === a.id);
    $("#dc-body").innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <span class="adm-avatar !w-12 !h-12 !text-sm !rounded-xl bg-emerald-100 text-emerald-800" aria-hidden="true">${initials(a.patient)}</span>
          <div>
            <p class="text-lg font-medium text-slate-900">${esc(a.patient)}</p>
            <p class="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500"><span class="adm-mono-pill">${esc(a.patientId)}</span><span class="inline-flex items-center gap-1">${svg("stethoscope", 12)}${esc(a.physician)}</span></p>
          </div>
        </div>
        <span class="adm-pill ${a.scoreNow >= 70 ? "adm-pill--mint" : "adm-pill--amber"} !py-1.5 !px-3"><span class="w-1.5 h-1.5 rounded-full ${a.scoreNow >= 70 ? "bg-emerald-600" : "bg-amber-500"}"></span>${a.scoreNow >= 70 ? "Cleared for Discharge" : "Review before discharge"}</span>
      </div>

      <dl class="grid grid-cols-2 sm:grid-cols-4 gap-5 mt-7 pb-7 border-b border-slate-100">
        <div><dt class="adm-label-caps">Admission Date</dt><dd class="mt-1.5 flex items-center gap-2 text-sm text-slate-800">${svg("calendar", 14)}${esc(a.date)}</dd></div>
        <div><dt class="adm-label-caps">Discharge Date</dt><dd class="mt-1.5 flex items-center gap-2 text-sm text-slate-800">${svg("calendar", 14)}${esc(AS_OF_SHORT)}</dd></div>
        <div><dt class="adm-label-caps">Ward &amp; Bed Freed</dt><dd class="mt-1.5 flex items-center gap-2 text-sm text-slate-800">${svg("bed", 14)}${esc(ward.name)} - Bed ${esc(a.bed)}</dd></div>
        <div><dt class="adm-label-caps">Stay &amp; Bill</dt><dd class="mt-1.5 flex items-center gap-2 text-sm text-slate-800">${svg("wallet", 14)}${stayDays(a)}d · ${inv ? rupees(inv.amount) : "—"}</dd></div>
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
    renderChecklist();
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
    const open = CHECKLIST.filter(([k]) => !checklist[k]).map(([, l]) => l.toLowerCase());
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
    H.billing[a.id] = { ...(H.billing[a.id] || { payer: "Cash" }), discharged: AS_OF_SHORT, status: "Pending" };
    Object.assign(a, { status: "Discharged", bed: "", summaryId, dischargedTime: nowClock() });
    renderDashboard();
    toast("Discharge finalized", `${a.patient} has been discharged. Bed ${bedCode} is now available.${open.length ? ` Open checklist items: ${open.join(", ")}.` : ""}`, { ms: open.length ? 7000 : 5200 });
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
    const all = H.wards.map(w => ({ w, s: wardStats(w) }));
    const hs = hospitalStats();
    $("#ward-stats").innerHTML = [
      K.stat({ label: "Wards", value: H.wards.length, icon: "hospital", sub: `${new Set(H.wards.map(w => w.type)).size} ward types` }),
      K.stat({ label: "Total beds", value: fmt(hs.total), icon: "bed", sub: `${hs.pct}% occupied`, tone: "hero" }),
      K.stat({ label: "Free beds", value: fmt(hs.available), icon: "checkCircle", sub: "Ready for admission", href: "#beds" }),
      K.stat({ label: "Wards at critical load", value: all.filter(x => occClass(x.s.pct) === "occ-critical").length, icon: "alert", iconTone: "red", sub: `≥ ${HS.criticalAt}% occupancy`, action: "ward-critical", tone: all.some(x => occClass(x.s.pct) === "occ-critical") ? "alert" : "" }),
    ].join("");
    $("#ward-capacity").innerHTML = K.hbars(all.sort((a, b) => b.s.pct - a.s.pct).map(({ w, s }) => ({
      label: w.name, id: w.id, display: `${s.pct}%`,
      parts: [{ label: "Occupied", value: s.occupied, color: OCC_COLOR[occClass(s.pct)] }, { label: "Available", value: s.available, color: "#A7F3D0" }, { label: "Maintenance", value: s.maintenance, color: "#F59E0B" }],
    })), { clickable: true, attr: "data-cap-ward", format: v => `${v} beds` });

    const list = H.wards.filter(w => {
      const s = wardStats(w);
      const band = occClass(s.pct).replace("occ-", "");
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
        <div class="flex items-center gap-4">
          ${K.ring(s.pct, { size: 58, stroke: 6, color: OCC_COLOR[cls], font: 13 })}
          <div class="flex-1">
            <div class="flex justify-between text-xs"><span class="text-slate-500">Occupancy</span><span class="text-slate-700 tabular-nums">${s.occupied}/${s.total} Beds</span></div>
            <div class="adm-meter ${cls} mt-2"><div style="width:${s.pct}%"></div></div>
            <span class="kit-badge kit-badge--${cls === "occ-critical" ? "red" : cls === "occ-high" ? "amber" : "mint"} mt-2">${occLabel(s.pct)}</span>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-3 mt-auto pt-3 border-t border-slate-100">
          <div><p class="text-[11px] text-slate-500">Available</p><p class="text-lg font-bold tabular-nums ${s.available <= 2 ? "text-red-700" : "text-slate-900"}">${s.available}</p></div>
          <div><p class="text-[11px] text-slate-500">Maint.</p><p class="text-lg font-bold tabular-nums text-slate-900">${s.maintenance}</p></div>
          <div><p class="text-[11px] text-slate-500">Rate/day</p><p class="text-lg font-bold tabular-nums text-slate-900">${rupeesShort(H.rates[w.id] || 4500)}</p></div>
        </div>
      </a></li>`;
    }).join("");
    $("#ward-empty").hidden = list.length > 0;
  }

  function createWard() {
    const types = [...new Set(H.wards.map(w => w.type))];
    K.form({
      title: "Create ward", subtitle: "Beds are generated and available immediately.", icon: "hospital", submitLabel: "Create ward",
      fields: [
        { name: "name", label: "Ward name", required: true, placeholder: "e.g. Cardiology Wing", full: true },
        { name: "type", label: "Type", type: "select", options: types, value: "Medical", required: true },
        { name: "beds", label: "Number of beds", type: "number", min: 2, max: 120, value: "20", required: true },
        { name: "prefix", label: "Bed code prefix", placeholder: "e.g. C", hint: "One letter. Defaults to the ward's first letter.", pattern: /^[A-Za-z]$/, patternMsg: "Use a single letter." },
        { name: "rate", label: "Daily room rate (₹)", type: "number", min: 500, max: 100000, value: "6000" },
      ],
      validate: v => {
        const e = {};
        if (H.wards.some(w => w.name.toLowerCase() === v.name.toLowerCase())) e.name = "A ward with this name already exists.";
        const px = (v.prefix || v.name[0] || "").toUpperCase();
        if (H.wards.some(w => w.prefix === px)) e.prefix = `Prefix ${px} is used by ${H.wards.find(w => w.prefix === px).name}. Choose another letter.`;
        return e;
      },
      onSubmit: v => {
        const prefix = (v.prefix || v.name[0]).toUpperCase();
        const id = v.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const icon = { "Critical Care": "heartPulse", Surgical: "scissors", Acute: "siren", Specialized: "baby" }[v.type] || "hospital";
        const w = { id, name: v.name, type: v.type, prefix, room: "Room", icon, beds: Number(v.beds), occupied: 0, maintenance: 0 };
        H.wards.push(w);
        H.rates[id] = Number(v.rate) || 6000;
        for (let i = 1; i <= w.beds; i++) H.beds.push({ code: `${prefix}-${String(400 + i).padStart(3, "0")}`, room: `Room ${400 + Math.ceil(i / 2)}`, wardId: id, status: "Available", patient: "" });
        syncWardFilters();
        renderWards();
        renderDashboard();
        toast("Ward created", `${w.name} with ${w.beds} available beds (${prefix}-401 onward).`);
      },
    });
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
  function setBedStatus(status) {
    bedView.status = status || "";
    bedView.shown = BED_PAGE;
    $$("[data-status]", $("#bed-status")).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.status === bedView.status)));
    renderBeds();
  }
  function renderBeds() {
    const list = filteredBeds();
    const shown = list.slice(0, bedView.shown);
    const ward = $("#bed-ward").value;
    const scope = H.beds.filter(b => !ward || b.wardId === ward);
    const c = s => scope.filter(b => b.status === s).length;
    $("#bed-stats").innerHTML = [
      K.stat({ label: ward ? `${wardById(ward).name}` : "All beds", value: fmt(scope.length), icon: "bed", action: "bed-", pressed: bedView.status === "", sub: `${Math.round((c("Occupied") / scope.length) * 100)}% occupied` }),
      K.stat({ label: "Available", value: fmt(c("Available")), icon: "checkCircle", action: "bed-Available", pressed: bedView.status === "Available", sub: "Ready now" }),
      K.stat({ label: "Occupied", value: fmt(c("Occupied")), icon: "users", iconTone: "red", action: "bed-Occupied", pressed: bedView.status === "Occupied", sub: "In use" }),
      K.stat({ label: "Maintenance", value: fmt(c("Maintenance")), icon: "wrench", iconTone: "amber", action: "bed-Maintenance", pressed: bedView.status === "Maintenance", sub: "Out of service" }),
    ].join("");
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
        <span class="adm-bed-meta">${b.patient ? `<span class="block font-semibold text-slate-700 truncate">${esc(b.patient)}</span>` : ""}${esc(b.room)}<span class="adm-bed-ward">${esc(w.name)}</span></span>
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
    const fields = [["Bed", b.code], ["Room", b.room], ["Ward", `${w.name} (${w.type})`], ["Status", b.status], ["Daily rate", rupees(H.rates[w.id] || 4500)]];
    if (b.patient) fields.push(["Patient", b.patient]);
    openDrawer(`Bed ${b.code}`, fields, b.status === "Occupied" ? "Occupied beds are freed by discharging the patient from Patient Admissions." : "");
    const actions = $("#drawer-actions");
    if (b.status === "Maintenance") actions.innerHTML = `<button type="button" class="adm-btn-primary w-full" data-bed-set="Available">Mark as Available</button>`;
    else if (b.status === "Available") actions.innerHTML = `<div class="grid gap-2"><button type="button" class="adm-btn-primary w-full" data-bed-admit>Admit a patient to this ward</button><button type="button" class="adm-btn-outline w-full" data-bed-set="Maintenance">${svg("wrench", 14)} Mark for Maintenance</button></div>`;
    else {
      const adm = H.admissions.find(a => a.bed === b.code && a.status !== "Discharged");
      actions.innerHTML = adm ? (adm.status !== "ICU" ? `<a href="#discharge/${adm.id}" class="adm-btn-outline w-full">Start discharge for ${esc(adm.patient)}</a>` : `<button type="button" class="adm-btn-outline w-full" data-bed-stepdown="${adm.id}">Step ${esc(adm.patient)} down to a ward</button>`) : "";
    }
    actions.onclick = e => {
      if (e.target.closest("[data-bed-admit]")) { closeDrawer(); return newAdmission(b.wardId); }
      const sd = e.target.closest("[data-bed-stepdown]");
      if (sd) { closeDrawer(); stepDown(sd.dataset.bedStepdown); renderBeds(); return; }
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

  function addBed() {
    K.form({
      title: "Add bed", subtitle: "New beds start as available.", icon: "bed", submitLabel: "Add bed",
      fields: [
        { name: "wardId", label: "Ward", type: "select", options: H.wards.map(w => [w.id, w.name]), value: $("#bed-ward").value || "general", required: true },
        { name: "count", label: "How many beds", type: "number", min: 1, max: 20, value: "1", required: true },
        { name: "room", label: "Room / bay", placeholder: "e.g. Room 140", hint: "Optional. Defaults to the ward's next room." },
      ],
      onSubmit: v => {
        const w = wardById(v.wardId);
        const nums = H.beds.filter(b => b.wardId === w.id).map(b => Number(b.code.split("-")[1]) || 0);
        const start = Math.max(0, ...nums) + 1;
        const added = [];
        for (let i = 0; i < Number(v.count); i++) {
          const n = start + i;
          const bed = { code: `${w.prefix}-${String(n).padStart(3, "0")}`, room: v.room || `${w.room} ${Math.ceil(n / 2)}`, wardId: w.id, status: "Available", patient: "" };
          H.beds.push(bed); added.push(bed);
        }
        renderBeds(); renderDashboard();
        toast(`${added.length} bed${added.length === 1 ? "" : "s"} added to ${w.name}`, added.map(b => b.code).join(", "), {
          undo: () => { added.forEach(b => H.beds.splice(H.beds.indexOf(b), 1)); renderBeds(); renderDashboard(); },
        });
      },
    });
  }

  // =====================================================================
  // BILLING
  // =====================================================================
  const invStatus = {};   // invoice id → status override (paid / reminders)
  const reminders = {};
  function invoices() {
    const fromAdmissions = H.admissions.map((a, i) => {
      const b = H.billing[a.id] || { payer: "Cash" };
      const days = stayDays(a);
      const rate = H.rates[a.wardId] || 4500;
      const room = days * rate, services = Math.round(room * 0.55), pharmacy = Math.round(room * 0.22);
      const id = `INV-26-${String(700 + Number(a.id.replace(/\D/g, "")) * 7).padStart(4, "0")}`;
      const status = invStatus[id] || (a.status === "Discharged" ? ageStatus(b.status, b.discharged || AS_OF_SHORT) : "Interim");
      return { id, admissionId: a.id, patient: a.patient, patientId: a.patientId, wardId: a.wardId, admitted: a.date, discharged: a.status === "Discharged" ? (b.discharged || AS_OF_SHORT) : "", payer: b.payer, days, amount: room + services + pharmacy, breakdown: { room, services, pharmacy }, status };
    });
    const past = H.pastInvoices.map(p => {
      const room = Math.round(p.amount / 1.77);
      return { ...p, status: invStatus[p.id] || ageStatus(p.status, p.discharged), days: Math.max(1, Math.round((parseDate(p.discharged) - parseDate(p.admitted)) / 864e5)), breakdown: { room, services: Math.round(room * 0.55), pharmacy: p.amount - room - Math.round(room * 0.55) } };
    });
    return [...fromAdmissions, ...past];
  }
  // Unpaid invoices turn overdue once they are older than the "Mark invoices overdue after" setting.
  function ageStatus(base, discharged) {
    if (base === "Paid") return "Paid";
    return (AS_OF_T - parseDate(discharged, "11:59 PM")) / 864e5 > HS.reminderDays ? "Overdue" : "Pending";
  }
  const INV_TONE = { Paid: "green", Pending: "amber", Overdue: "red", Interim: "blue" };
  const PAYER_COLOR = { Insurance: "#029C6B", "Ayushman Bharat": "#6366F1", Corporate: "#0EA5E9", Cash: "#F59E0B" };
  let billTable = null;
  let revMode = "amount";

  function renderBilling() {
    const all = invoices();
    const sum = (list) => list.reduce((x, y) => x + y.amount, 0);
    const by = s => all.filter(i => i.status === s);
    const jun = H.revenue[5], may = H.revenue[4];
    $("#bill-stats").innerHTML = [
      K.stat({ label: "Billed in June", value: rupeesShort(jun.billed), icon: "rupee", tone: "hero", sub: "All departments", spark: H.revenue.map(r => r.billed / 1e5), delta: { value: Math.round(((jun.billed - may.billed) / may.billed) * 1000) / 10, label: `${(Math.round(((jun.billed - may.billed) / may.billed) * 1000) / 10)}%`, title: "vs May" } }),
      K.stat({ label: "Collection rate", value: `${Math.round((jun.collected / jun.billed) * 100)}%`, icon: "target", sub: `${rupeesShort(jun.collected)} collected`, spark: H.revenue.map(r => Math.round((r.collected / r.billed) * 1000) / 10), delta: (() => { const d = Math.round(((jun.collected / jun.billed) - (may.collected / may.billed)) * 1000) / 10; return { value: d, label: `${Math.abs(d)} pts`, good: d >= 0, title: "vs May" }; })() }),
      K.stat({ label: "Interim bills", value: rupeesShort(sum(by("Interim"))), icon: "bed", iconTone: "blue", sub: `${by("Interim").length} running inpatient bills`, action: "Interim" }),
      K.stat({ label: "Awaiting payment", value: rupeesShort(sum(by("Pending"))), icon: "clock", iconTone: "amber", sub: `${by("Pending").length} invoices pending`, action: "Pending" }),
      K.stat({ label: "Overdue", value: rupeesShort(sum(by("Overdue"))), icon: "alert", iconTone: "red", tone: by("Overdue").length ? "alert" : "", sub: `${by("Overdue").length} unpaid for over ${HS.reminderDays} days`, action: "Overdue" }),
    ].join("");

    if (!$("#rev-mode").childElementCount) {
      $("#rev-mode").innerHTML = K.segHTML([["amount", "Billed vs collected"], ["rate", "Collection %"]], revMode, "Revenue view");
      K.segmented($("#rev-mode .adm-segment"), v => { revMode = v; drawRevenue(); });
    }
    drawRevenue();

    const payers = Object.keys(PAYER_COLOR).map(p => ({ label: p, id: p, value: sum(all.filter(i => i.payer === p)), color: PAYER_COLOR[p] }));
    K.donut($("#payer-donut"), { items: payers, size: 150, centerLabel: "Invoiced", format: v => rupeesShort(v), onClick: it => { billTable.set({ selects: { payer: it.id } }); $("#payer-clear").hidden = false; $("#bill-table").scrollIntoView({ behavior: "smooth", block: "start" }); } });

    if (!billTable) {
      billTable = mountTable($("#bill-table"), {
        search: "Search invoice, patient or ID…",
        rows: invoices,
        rowId: i => i.id,
        searchText: i => `${i.id} ${i.patient} ${i.patientId} ${i.payer}`,
        segment: { key: "status", options: [["", "All"], ["Interim", "Interim"], ["Pending", "Pending"], ["Overdue", "Overdue"], ["Paid", "Paid"]] },
        selects: [{ key: "payer", label: "Filter by payer", options: [["", "All payers"], ...Object.keys(PAYER_COLOR).map(p => [p, p])] }],
        sort: { label: "Sort invoices", options: [["amount", "Highest amount"], ["recent", "Most recent"], ["stay", "Longest stay"]],
          apply: (rows, by) => [...rows].sort((a, b) => by === "recent" ? parseDate(b.discharged || b.admitted) - parseDate(a.discharged || a.admitted) : by === "stay" ? b.days - a.days : b.amount - a.amount) },
        exportCsv: rows => U_download("prevntiv-invoices.csv", ["Invoice", "Patient", "Patient ID", "Ward", "Admitted", "Discharged", "Days", "Payer", "Amount (INR)", "Status"], rows.map(i => [i.id, i.patient, i.patientId, wardById(i.wardId)?.name || "", i.admitted, i.discharged, i.days, i.payer, i.amount, i.status])),
        pageSize: 8,
        noun: "invoices",
        empty: ["No invoices here", "Nothing matches this status."],
        columns: ["Invoice", "Patient", "Ward / Stay", "Payer", { label: "Amount", num: true }, "Status", { label: "Actions", num: true }],
        onRender: (_, st) => { $$("[data-stat]", $("#bill-stats")).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.stat === st.segment))); $("#payer-clear").hidden = !st.selects.payer; },
        row: i => `
          <td><p class="font-semibold text-slate-900 adm-mono !text-[12.5px]">${esc(i.id)}</p><p class="text-xs text-slate-400 mt-0.5">${esc(i.discharged ? `Discharged ${i.discharged}` : `Admitted ${i.admitted}`)}</p></td>
          <td><p class="font-semibold text-slate-900">${esc(i.patient)}</p><p class="text-xs text-slate-500">${esc(i.patientId)}</p></td>
          <td><p class="text-slate-800">${esc(wardById(i.wardId)?.name || "—")}</p><p class="text-xs text-slate-500">${i.days} day${i.days === 1 ? "" : "s"}</p></td>
          <td><span class="inline-flex items-center gap-1.5 text-slate-700 whitespace-nowrap"><span class="w-2 h-2 rounded-full" style="background:${PAYER_COLOR[i.payer]}"></span>${esc(i.payer)}</span></td>
          <td class="is-num font-semibold text-slate-900">${rupees(i.amount)}</td>
          <td><span class="adm-pill adm-pill--${INV_TONE[i.status]}">${esc(i.status)}</span>${reminders[i.id] ? `<p class="text-[11px] text-slate-400 mt-1">${reminders[i.id]} reminder${reminders[i.id] === 1 ? "" : "s"} logged</p>` : ""}</td>
          <td><div class="flex justify-end gap-2 whitespace-nowrap">
            ${i.status === "Pending" || i.status === "Overdue" ? `<button type="button" class="adm-btn-outline adm-btn-sm" data-inv-remind="${i.id}">Remind</button><button type="button" class="adm-btn-primary adm-btn-sm" data-inv-paid="${i.id}">Mark paid</button>` : ""}
            <button type="button" class="adm-act adm-act--more" data-inv-view="${i.id}" aria-label="View invoice ${esc(i.id)}">${svg("eye", 15)}</button>
          </div></td>`,
      });
      billTable.body.addEventListener("click", e => {
        const v = e.target.closest("[data-inv-view]"); if (v) return viewInvoice(v.dataset.invView);
        const p = e.target.closest("[data-inv-paid]"); if (p) return markPaid(p.dataset.invPaid);
        const r = e.target.closest("[data-inv-remind]"); if (r) return remind([r.dataset.invRemind]);
      });
    } else billTable.render();
  }

  function drawRevenue() {
    const r = H.revenue;
    if (revMode === "rate") {
      K.line($("#rev-chart"), { labels: r.map(x => x.month), height: 230, min: 80, max: 100, axisFormat: v => `${Math.round(v)}%`, format: v => `${v}%`, ariaLabel: "Collection rate by month",
        series: [{ name: "Collection rate", color: "#029C6B", values: r.map(x => Math.round((x.collected / x.billed) * 1000) / 10) }] });
      $("#rev-legend").innerHTML = '<span><i style="background:#029C6B"></i>Collected ÷ billed</span><span class="text-slate-400">Target 90%</span>';
    } else {
      K.bars($("#rev-chart"), { labels: r.map(x => x.month), height: 230, highlight: r.length - 1, format: v => rupeesShort(v), axisFormat: v => `₹${K.compact(v)}`, ariaLabel: "Billed vs collected by month",
        series: [{ name: "Billed", color: "#A7F3D0", values: r.map(x => x.billed) }, { name: "Collected", color: "#029C6B", values: r.map(x => x.collected) }] });
      $("#rev-legend").innerHTML = '<span><i style="background:#A7F3D0"></i>Billed</span><span><i style="background:#029C6B"></i>Collected</span>';
    }
  }

  function viewInvoice(id) {
    const i = invoices().find(x => x.id === id);
    if (!i) return;
    const w = wardById(i.wardId);
    const line = (l, v) => `<div class="flex justify-between py-2 border-b border-slate-100 text-[13px]"><span class="text-slate-600">${l}</span><span class="font-semibold tabular-nums">${rupees(v)}</span></div>`;
    K.panel(i.id, `
      <div class="flex items-center gap-2"><span class="adm-pill adm-pill--${INV_TONE[i.status]}">${esc(i.status)}</span><span class="inline-flex items-center gap-1.5 text-xs text-slate-600"><span class="w-2 h-2 rounded-full" style="background:${PAYER_COLOR[i.payer]}"></span>${esc(i.payer)}</span></div>
      <p class="mt-4 text-3xl font-bold tabular-nums text-slate-900">${rupees(i.amount)}</p>
      <p class="text-xs text-slate-500 mt-1">${esc(i.patient)} · ${esc(i.patientId)}</p>
      <dl class="kit-kv mt-5"><div><dt>Ward</dt><dd>${esc(w?.name || "—")}</dd></div><div><dt>Stay</dt><dd>${i.days} day${i.days === 1 ? "" : "s"}</dd></div><div><dt>Admitted</dt><dd>${esc(i.admitted)}</dd></div><div><dt>Discharged</dt><dd>${esc(i.discharged || "In hospital")}</dd></div></dl>
      <p class="kit-micro mt-6 mb-1">Line items</p>
      ${line(`Room charges (${i.days} × ${rupees(H.rates[i.wardId] || Math.round(i.breakdown.room / i.days))})`, i.breakdown.room)}
      ${line("Clinical services & procedures", i.breakdown.services)}
      ${line("Pharmacy & consumables", i.breakdown.pharmacy)}
      <div class="flex justify-between pt-3 text-sm"><span class="font-semibold">Total</span><span class="font-bold tabular-nums">${rupees(i.amount)}</span></div>
      ${i.status === "Interim" ? '<p class="mt-4 text-xs text-slate-500 rounded-lg bg-blue-50 px-3 py-2">Interim bill — charges keep accruing daily until discharge.</p>' : ""}`,
      i.status === "Pending" || i.status === "Overdue"
        ? `<div class="grid grid-cols-2 gap-2"><button type="button" class="adm-btn-outline" data-inv-remind="${i.id}">Send reminder</button><button type="button" class="adm-btn-primary" data-inv-paid="${i.id}">Mark paid</button></div>`
        : "");
    $("#drawer-actions").onclick = e => {
      const p = e.target.closest("[data-inv-paid]"); if (p) { closeDrawer(); markPaid(p.dataset.invPaid); }
      const r = e.target.closest("[data-inv-remind]"); if (r) { closeDrawer(); remind([r.dataset.invRemind]); }
    };
  }

  function markPaid(id) {
    const prev = invStatus[id];
    invStatus[id] = "Paid";
    renderBilling();
    billTable.render({ flashId: id });
    notes?.sync();
    toast("Payment recorded", `${id} marked as paid.`, { undo: () => { if (prev) invStatus[id] = prev; else delete invStatus[id]; renderBilling(); notes?.sync(); } });
  }

  function remind(ids) {
    ids.forEach(id => { reminders[id] = (reminders[id] || 0) + 1; });
    billTable?.render();
    toast(ids.length === 1 ? "Reminder logged" : `${ids.length} reminders logged`, "Recorded on the invoice. Sending to payers needs the messaging service, which isn't connected yet.", { tone: "info" });
  }

  // =====================================================================
  // Notifications · help · settings · command palette
  // =====================================================================
  const notesState = [];
  function buildNotes() {
    const icu = wardStats(wardById("icu"));
    const overdue = invoices().filter(i => i.status === "Overdue");
    const maint = H.beds.filter(b => b.status === "Maintenance").length;
    notesState.push(
      { id: "icu", icon: "heartPulse", tone: "red", title: `<strong>ICU at ${icu.pct}%</strong> — ${icu.available} bed${icu.available === 1 ? "" : "s"} free, below the reserve of ${HS.icuReserve}`, time: "12 mins ago", read: false, href: "#beds/icu" },
      { id: "overdue", icon: "wallet", tone: "amber", title: `<strong>${overdue.length} invoices overdue</strong> totalling ${rupeesShort(overdue.reduce((x, y) => x + y.amount, 0))}`, time: "1 hour ago", read: false, href: "#billing", run: () => billTable?.set({ segment: "Overdue" }) },
      { id: "today", icon: "userPlus", tone: "blue", title: `<strong>${H.admissions.filter(a => a.date === AS_OF_SHORT).length} admissions</strong> logged today`, time: "2 hours ago", read: false, href: "#admissions" },
      { id: "summary", icon: "checkCircle", tone: "green", title: "Discharge summary signed for <strong>Alex Johnson</strong>", time: "Today, 3:45 PM", read: true, href: "#summary/s-alex" },
      { id: "maint", icon: "wrench", tone: "slate", title: `<strong>${maint} beds</strong> are under maintenance`, time: "Yesterday", read: true, href: "#beds", run: () => setBedStatus("Maintenance") },
    );
  }
  let notes = null;

  function openSettings() {
    const m = K.modal({ title: "Hospital settings", subtitle: `${H.hospital.name}, ${H.hospital.city}`, icon: "settings", wide: true, body: "<div data-hs></div>" });
    K.settings($("[data-hs]", m.el), {
      store: "hospital.settings",
      sections: [
        { title: "Capacity alerts", icon: "bed", desc: "Thresholds used for ward colouring and alerts across the portal.", items: [
          { key: "highAt", label: "High load from", desc: "Wards at or above this occupancy show amber.", type: "number", min: 50, max: 95, suffix: "%", default: 80 },
          { key: "criticalAt", label: "Critical level from", desc: "Wards at or above this occupancy show red.", type: "number", min: 60, max: 100, suffix: "%", default: 90 },
          { key: "icuReserve", label: "ICU reserve beds", desc: "Alert when free ICU beds drop to this number.", type: "number", min: 0, max: 10, suffix: "beds", default: 2 },
        ] },
        { title: "Admissions & billing", icon: "wallet", items: [
          { key: "reminderDays", label: "Mark invoices overdue after", desc: "Unpaid invoices older than this (from discharge) count as overdue.", type: "select", options: [["7", "7 days"], ["14", "14 days"], ["30", "30 days"]], default: 7 },
        ] },
      ],
      onSave: v => {
        HS = { ...SETTINGS_DEFAULTS, ...v, highAt: Number(v.highAt), criticalAt: Number(v.criticalAt), icuReserve: Number(v.icuReserve), reminderDays: Number(v.reminderDays) };
        route();
      },
    });
  }

  function paletteItems() {
    const nav = [["Command Center", "#dashboard", "activity"], ["Patient Admissions", "#admissions", "users"], ["Ward Management", "#wards", "hospital"], ["Bed Roster", "#beds", "bed"], ["Staff Registry", "#staff", "stethoscope"], ["Billing & Revenue", "#billing", "wallet"]]
      .map(([label, href, icon]) => ({ group: "Go to", label, href, icon }));
    const actions = [
      { label: "New admission", icon: "userPlus", run: () => newAdmission() },
      { label: "Add staff member", icon: "userPlus", run: () => addStaff() },
      { label: "Create ward", icon: "hospital", run: () => createWard() },
      { label: "Add bed", icon: "bed", run: () => { router.go("beds"); addBed(); } },
      { label: "Export ward snapshot (CSV)", icon: "download", run: exportSnapshot },
      { label: "Which ward can take the next admission?", icon: "sparkle", run: suggestWard },
      { label: "Hospital settings", icon: "settings", run: openSettings },
    ].map(a => ({ group: "Actions", ...a }));
    const people = H.admissions.map(a => ({ group: "Patients", label: a.patient, hint: `${a.status} · ${wardById(a.wardId).name}`, icon: "users", keywords: `${a.patientId} ${a.reason}`, run: () => { router.go("admissions"); openAdmission(a.id); } }));
    const wards = H.wards.map(w => { const s = wardStats(w); return { group: "Wards", label: w.name, hint: `${s.available} free · ${s.pct}%`, icon: w.icon, href: `#beds/${w.id}` }; });
    const staff = H.staff.map(s => ({ group: "Staff", label: s.name, hint: `${s.role} · ${s.onDuty ? "On duty" : "Off duty"}`, icon: "stethoscope", keywords: s.empId, run: () => { router.go("staff"); openStaff(s); } }));
    return [...nav, ...actions, ...people, ...wards, ...staff];
  }

  // =====================================================================
  // ROUTING
  // =====================================================================
  const TITLES = { dashboard: "Command Center", admissions: "Patient Admissions", discharge: "Patient Discharge", summary: "Clinical Summary", staff: "Staff Registry", wards: "Ward Management", beds: "Bed Roster", billing: "Billing & Revenue" };
  let closeMenus = () => {};

  // Paths: /hospital (command center), /hospital/admissions, /hospital/discharge/<id>,
  // /hospital/summary/<id>, /hospital/staff, /hospital/wards, /hospital/beds[/<ward>], /hospital/billing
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

    const viewFor = { dashboard: "dashboard", admissions: "list", staff: "list", discharge: "discharge", summary: "summary", wards: "wards", beds: "beds", billing: "billing" };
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
    if (name === "billing") renderBilling();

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

  function syncWardFilters() {
    const t = $("#ward-type").value, w = $("#bed-ward").value;
    $("#ward-type").innerHTML = `<option value="">All Types</option>${[...new Set(H.wards.map(x => x.type))].map(x => `<option>${esc(x)}</option>`).join("")}`;
    $("#ward-type").value = t;
    $("#bed-ward").innerHTML = `<option value="">All Wards</option>${H.wards.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}`;
    $("#bed-ward").value = w;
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
    $("#occ-sort").innerHTML = K.segHTML([["pct", "Busiest"], ["free", "Most free"], ["name", "A–Z"]], wardSort, "Sort wards");
    K.segmented($("#occ-sort .adm-segment"), v => { wardSort = v; renderWardTable(); });
    $("#flow-range").innerHTML = K.segHTML([["7", "7D"], ["14", "14D"], ["30", "30D"]], flowRange, "Date range");
    K.segmented($("#flow-range .adm-segment"), v => { flowRange = v; renderFlow(flowSeries()); });
    $("#cc-export").addEventListener("click", exportSnapshot);
    $("#cc-stats").addEventListener("click", e => { if (e.target.closest('[data-stat="overdue"]')) { router.go("billing"); billTable.set({ segment: "Overdue" }); } });
    document.addEventListener("click", e => {
      if (e.target.closest("[data-new-admission]")) newAdmission();
      if (e.target.closest("[data-add-staff]")) addStaff();
      const sd = e.target.closest("[data-dc-stepdown]");
      if (sd) { stepDown(sd.dataset.dcStepdown); renderDischarge(sd.dataset.dcStepdown); }
    });

    $("#discharge-form").addEventListener("submit", finalizeDischarge);
    $("#dc-checklist").addEventListener("change", e => { const c = e.target.closest("[data-check]"); if (c) { checklist[c.dataset.check] = c.checked; renderChecklist(); $(`[data-check="${c.dataset.check}"]`).focus(); } });
    $("#dc-notes").addEventListener("input", e => {
      $("#dc-notes-count").textContent = e.target.value.trim().length;
      if (e.target.value.trim().length >= 20) { $("#dc-notes-error").textContent = ""; e.target.removeAttribute("aria-invalid"); }
    });
    $("#print-summary").addEventListener("click", () => window.print());

    syncWardFilters();
    ["#ward-search", "#ward-type", "#ward-status"].forEach(s => $(s).addEventListener("input", renderWards));
    $("#ward-status").innerHTML = `<option value="">All Status</option><option value="normal">Normal (&lt; ${HS.highAt}%)</option><option value="high">High (${HS.highAt}–${HS.criticalAt - 1}%)</option><option value="critical">Critical (${HS.criticalAt}%+)</option>`;
    $("#ward-capacity").addEventListener("click", e => { const b = e.target.closest("[data-cap-ward]"); if (b) router.go(`beds/${b.dataset.capWard}`); });
    $("#ward-stats").addEventListener("click", e => { if (e.target.closest('[data-stat="ward-critical"]')) { $("#ward-status").value = "critical"; renderWards(); } });
    $("#create-ward").addEventListener("click", createWard);
    $("#add-bed").addEventListener("click", addBed);

    $$("[data-last-synced]").forEach(e => { e.textContent = H.lastSynced; });
    $("#bed-search").addEventListener("input", () => { bedView.shown = BED_PAGE; renderBeds(); });
    $("#bed-ward").addEventListener("change", e => {
      bedView.shown = BED_PAGE;
      router.replace(e.target.value ? `beds/${e.target.value}` : "beds");
      renderBeds();
    });
    $("#bed-status").addEventListener("click", e => {
      const b = e.target.closest("[data-status]");
      if (b) setBedStatus(b.dataset.status);
    });
    $("#bed-stats").addEventListener("click", e => { const b = e.target.closest("[data-stat]"); if (b) setBedStatus(b.dataset.stat.slice(4)); });
    $("#bed-more").addEventListener("click", () => { bedView.shown += BED_PAGE; renderBeds(); });
    $("#bed-grid").addEventListener("click", e => {
      const b = e.target.closest("[data-bed]");
      if (b) openBed(b.dataset.bed);
    });

    $("#bill-stats").addEventListener("click", e => { const b = e.target.closest("[data-stat]"); if (b) billTable.set({ segment: billTable.state().segment === b.dataset.stat ? "" : b.dataset.stat }); });
    $("#payer-clear").addEventListener("click", () => billTable.set({ selects: { payer: "" } }));
    $("#bill-export").addEventListener("click", () => {
      const rows = billTable.filtered();
      U_download("prevntiv-invoices.csv", ["Invoice", "Patient", "Payer", "Amount (INR)", "Status"], rows.map(i => [i.id, i.patient, i.payer, i.amount, i.status]));
      toast("Invoices exported", `${rows.length} invoices in prevntiv-invoices.csv`, { ms: 3000 });
    });
    $("#bill-remind-all").addEventListener("click", e => {
      const ids = invoices().filter(i => i.status === "Overdue").map(i => i.id);
      if (!ids.length) return toast("Nothing overdue", "Every invoice is paid, pending or interim.", { tone: "info" });
      const b = e.currentTarget;
      b.classList.add("is-loading");
      setTimeout(() => { b.classList.remove("is-loading"); remind(ids); }, 600);
    });

    buildNotes();
    notes = K.notifications($("#hosp-notes"), { items: () => notesState });
    K.help($("#hosp-help"), {
      title: "Hospital admin help",
      guide: [{ label: "Command Center", href: "#dashboard" }, { label: "Admissions", href: "#admissions" }, { label: "Bed roster", href: "#beds" }, { label: "Billing", href: "#billing" }],
      topics: [
        { q: "How do I admit a patient?", a: "Use New Admission on the Command Center or Admissions page. Choose a ward and the patient is placed in its first free bed; the bed roster and occupancy update immediately." },
        { q: "Why can't I discharge an ICU patient?", a: "ICU patients must be stepped down to a ward bed first. Use Step down on the admissions row, the patient panel, or the ICU bed itself." },
        { q: "How are occupancy colours decided?", a: `Wards turn amber at ${HS.highAt}% and red at ${HS.criticalAt}% occupancy. Change these thresholds in Hospital settings (gear icon).` },
        { q: "Where does the invoice come from after discharge?", a: "Finalising a discharge moves the patient's interim bill to Pending in Billing. Mark it paid or send a reminder from there." },
        { q: "Can I put a bed out of service?", a: "Open any available bed in the Bed Roster and choose Mark for Maintenance. Use Undo in the confirmation if it was a mistake." },
      ],
    });
    $("#hosp-settings").addEventListener("click", openSettings);
    K.palette({ items: paletteItems });
  }

  bind();
  route();
})();
