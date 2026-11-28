/**
 * Prevntiv — Patient onboarding controller
 * Steps: 1 Personal Details → 2 Health Assessment → 3 Health History → 4 Sync → done (Prevntiv ID)
 * Paths: /onboarding, /onboarding/health, /onboarding/history, /onboarding/devices, /onboarding/complete
 *
 * There is no onboarding API yet, so progress is kept as a draft in localStorage
 * (STORAGE_KEY) and survives refresh/back. Replace `persist()` / `submitProfile()`
 * with API calls once the backend exists. The Prevntiv ID shown at the end is generated
 * here and must come from the server once one exists.
 */
(() => {
  "use strict";

  const STORAGE_KEY = "prevntiv.onboarding.v1";
  const TOTAL_STEPS = 4;          // Sync is step 4 in the stepper
  const BUILT_STEPS = 5;          // panel 5 is the "You're all set" screen (not a stepper step)

  const STEP_COPY = {
    1: { title: "Personal Details", subtitle: "Tell us a little about yourself." },
    2: { title: "Health Assessment", subtitle: "A quick baseline helps us personalise your care." },
    3: { title: "Health History", subtitle: "You're almost done…" },
    4: { title: "Connect Your Devices", subtitle: "Sync fitness, sleep and heart-rate data for a more proactive health profile." },
    5: { title: "You're all set", subtitle: "" },
  };

  // Figma: Sync Your Wearable – Step 4
  const DEVICES = [
    { id: "apple", name: "Apple Health", detail: "iOS devices", icon: '<path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>' },
    { id: "google", name: "Google Fit", detail: "Android devices", icon: '<circle cx="13" cy="4" r="2"/><path d="m7 22 3-8 3 3v5M7 12l2-4 4 1 3 3 3-1"/>' },
    { id: "fitbit", name: "Fitbit", detail: "Wearables & scales", icon: '<circle cx="12" cy="12" r="6"/><path d="M12 10v2l1 1M9 4l1-2h4l1 2M9 20l1 2h4l1-2"/>' },
    { id: "garmin", name: "Garmin", detail: "Sport watches", icon: '<circle cx="12" cy="12" r="9"/><path d="m16 8-6 2-2 6 6-2z"/>' },
    { id: "oura", name: "Oura", detail: "Smart rings", icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>' },
  ];

  const DEFAULT_VACCINES = [
    { id: "covid", name: "COVID-19 Booster", detail: "Pfizer-BioNTech", taken: false, date: "" },
    { id: "flu", name: "Influenza", detail: "Annual Flu Shot", taken: false, date: "" },
    { id: "tdap", name: "Tetanus (Tdap)", detail: "Required every 10 years", taken: false, date: "" },
  ];

  const emptyGroup = () => ({ selected: [], custom: [] });

  const defaultState = () => ({
    step: 1,
    fullName: "", dob: "", age: "", gender: "", bloodGroup: "", email: "",
    heightCm: "", weightKg: "", avgSleep: "",
    groups: {
      medications: emptyGroup(), allergies: emptyGroup(),
      conditions: emptyGroup(), chronic: emptyGroup(), genetic: emptyGroup(),
    },
    surgeries: [{ id: uid(), name: "", year: "" }],
    vaccines: DEFAULT_VACCINES.map(v => ({ ...v })),
    devices: [],
    prevntivId: "",
  });

  let state = load();

  // ---------- DOM ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const el = {
    title: $("#ob-title"),
    subtitle: $("#ob-subtitle"),
    stepper: $("#ob-stepper"),
    form: $("#ob-form"),
    topBack: $("#ob-top-back"),
    name: $("#ob-name"), dob: $("#ob-dob"), age: $("#ob-age"),
    gender: $("#ob-gender"), blood: $("#ob-blood"), email: $("#ob-email"),
    heightCm: $("#ob-height-cm"), weightKg: $("#ob-weight-kg"),
    heightFt: $("#ob-height-ft"), weightLbs: $("#ob-weight-lbs"), sleep: $("#ob-sleep"),
    bmiValue: $("#ob-bmi-value"), bmiBand: $("#ob-bmi-band"),
    surgeries: $("#ob-surgeries"), surgeriesEmpty: $("#ob-surgeries-empty"), addSurgery: $("#ob-add-surgery"),
    vaccines: $("#ob-vaccines"),
    toast: $("#ob-toast"),
  };

  // ---------- Utilities ----------
  function uid() { return Math.random().toString(36).slice(2, 9); }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved === "object") {
        const base = defaultState();
        return { ...base, ...saved, groups: { ...base.groups, ...(saved.groups || {}) } };
      }
    } catch (_) { /* corrupted draft: start fresh */ }
    return defaultState();
  }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { /* storage full/blocked */ }
  }

  let toastTimer;
  function toast(message, ms = 2800) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, ms);
  }

  const num = v => (v === "" || v === null || isNaN(Number(v)) ? null : Number(v));
  const round1 = n => Math.round(n * 10) / 10;

  function ageFromDob(dob) {
    if (!dob) return "";
    const d = new Date(dob + "T00:00:00");
    if (isNaN(d)) return "";
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age >= 0 ? String(age) : "";
  }

  function cmToFtIn(cm) {
    const c = num(cm);
    if (c === null || c <= 0) return "";
    let ft = Math.floor(c / 2.54 / 12);
    let inch = Math.round(c / 2.54 - ft * 12);
    if (inch === 12) { ft += 1; inch = 0; }
    return `${ft}' ${inch}"`;
  }

  /** Accepts 5'10", 5' 10, 5 10, 5ft 10in, 5.10 (ft.in) or a lone 5 */
  function ftInToCm(text) {
    const m = String(text).trim().match(/^(\d{1,2})(?:\s*(?:'|ft|feet|\.|\s)\s*(\d{1,2}(?:\.\d+)?)?\s*(?:"|in|inches)?)?$/i);
    if (!m) return null;
    const ft = Number(m[1]);
    const inch = m[2] ? Number(m[2]) : 0;
    if (inch >= 12 || ft > 8) return null;
    return round1((ft * 12 + inch) * 2.54);
  }

  const kgToLbs = kg => (num(kg) === null ? "" : String(Math.round(num(kg) * 2.20462)));
  const lbsToKg = lbs => (num(lbs) === null ? "" : String(round1(num(lbs) / 2.20462)));

  function bmiBand(bmi) {
    if (bmi < 18.5) return { band: "under", label: "Underweight" };
    if (bmi < 25) return { band: "healthy", label: "Healthy Weight" };
    if (bmi < 30) return { band: "over", label: "Overweight" };
    return { band: "obese", label: "Obese" };
  }

  // ---------- Field errors ----------
  function setError(input, message) {
    const slot = $(`[data-error-for="${input.id}"]`);
    if (message) {
      input.setAttribute("aria-invalid", "true");
      if (slot) { slot.id = slot.id || `${input.id}-error`; input.setAttribute("aria-describedby", slot.id); }
    } else {
      input.removeAttribute("aria-invalid");
    }
    if (slot) slot.textContent = message || "";
  }

  // ---------- Step navigation ----------
  function renderStep() {
    const step = state.step;
    $$("[data-panel]").forEach(p => { p.hidden = Number(p.dataset.panel) !== step; });

    el.title.textContent = STEP_COPY[step].title;
    el.subtitle.textContent = STEP_COPY[step].subtitle;
    el.title.closest("section").hidden = step > TOTAL_STEPS;
    document.title = step > TOTAL_STEPS
      ? "Prevntiv | You're all set"
      : `Prevntiv | ${STEP_COPY[step].title} · Step ${step} of ${TOTAL_STEPS}`;
    if (step === 4) renderDevices();
    if (step === 5) renderDone();

    $$("li[data-step]", el.stepper).forEach(li => {
      const n = Number(li.dataset.step);
      const s = n < step ? "done" : n === step ? "current" : "todo";
      li.dataset.state = s;
      const dot = $(".ob-step-dot", li);
      dot.innerHTML = s === "done"
        ? '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
        : String(n);
      if (s === "current") li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      li.setAttribute("aria-label", `Step ${n}: ${$(".ob-step-label", li).textContent} — ${s === "done" ? "completed" : s === "current" ? "current" : "not started"}`);
    });
    $$(".ob-step-line", el.stepper).forEach((line, i) => line.classList.toggle("is-done", i + 1 < step));
  }

  // Paths: /onboarding (Personal details), /onboarding/health, /onboarding/history,
  // /onboarding/devices, /onboarding/complete (Prevntiv ID). Routes are step numbers "1"–"5".
  const STEP_SLUGS = ["", "", "health", "history", "devices", "complete"];
  const router = AppRouter.init({
    base: "/onboarding",
    toPath: r => STEP_SLUGS[Number(r)] || "",
    fromPath: p => String(Math.max(1, STEP_SLUGS.indexOf(p))),
  });

  function goTo(step, { push = true } = {}) {
    const target = Math.min(Math.max(step, 1), BUILT_STEPS);
    state.step = target;
    persist();
    renderStep();
    if (push) history.pushState({ step: target }, "", router.href(String(target)));
    window.scrollTo({ top: 0, behavior: "smooth" });
    const heading = $(`[data-panel="${target}"] h2`);
    if (heading) { heading.setAttribute("tabindex", "-1"); heading.focus({ preventScroll: true }); }
  }

  // ---------- Step 1: Personal details ----------
  function bindStep1() {
    const fields = [
      [el.name, "fullName"], [el.dob, "dob"], [el.gender, "gender"],
      [el.blood, "bloodGroup"], [el.email, "email"],
    ];
    fields.forEach(([input, key]) => {
      input.value = state[key] || "";
      input.addEventListener("input", () => {
        state[key] = input.value;
        if (input.getAttribute("aria-invalid")) setError(input, "");
        persist();
      });
      input.addEventListener("change", () => syncSelectPlaceholder(input));
      syncSelectPlaceholder(input);
    });

    el.dob.max = new Date().toISOString().slice(0, 10);
    el.dob.addEventListener("input", syncAge);
    el.age.addEventListener("input", () => { state.age = el.age.value; persist(); });
    syncAge();
    el.age.value = state.dob ? ageFromDob(state.dob) : state.age;

    el.heightCm.value = state.heightCm;
    el.weightKg.value = state.weightKg;
    el.heightCm.addEventListener("input", () => { state.heightCm = el.heightCm.value; persist(); });
    el.weightKg.addEventListener("input", () => { state.weightKg = el.weightKg.value; persist(); });
  }

  function syncSelectPlaceholder(input) {
    if (input.tagName === "SELECT") input.classList.toggle("is-placeholder", !input.value);
    if (input.type === "date") input.classList.toggle("is-empty", !input.value);
  }

  function syncAge() {
    const age = ageFromDob(el.dob.value);
    el.age.readOnly = Boolean(el.dob.value);
    if (el.dob.value) { el.age.value = age; state.age = age; }
    syncSelectPlaceholder(el.dob);
    persist();
  }

  function validateStep1() {
    const errors = [];
    const check = (input, msg) => { setError(input, msg); if (msg) errors.push(input); };

    check(el.name, el.name.value.trim().length < 2 ? "Please enter your full name." : "");

    let dobMsg = "";
    if (!el.dob.value) dobMsg = "Please enter your date of birth.";
    else if (new Date(el.dob.value) > new Date()) dobMsg = "Date of birth can't be in the future.";
    else if (Number(ageFromDob(el.dob.value)) > 120) dobMsg = "Please check the year.";
    check(el.dob, dobMsg);

    check(el.gender, el.gender.value ? "" : "Please select an option.");

    const email = el.email.value.trim();
    check(el.email, email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Enter a valid email, or leave it blank." : "");

    if (errors.length) errors[0].focus();
    return errors.length === 0;
  }

  // ---------- Step 2: Health assessment ----------
  function bindStep2() {
    el.heightFt.addEventListener("input", () => {
      const cm = ftInToCm(el.heightFt.value);
      el.heightFt.toggleAttribute("aria-invalid", el.heightFt.value.trim() !== "" && cm === null);
      if (cm !== null) { state.heightCm = String(cm); el.heightCm.value = state.heightCm; }
      else if (!el.heightFt.value.trim()) { state.heightCm = ""; el.heightCm.value = ""; }
      persist(); updateBmi();
    });
    el.heightFt.addEventListener("blur", () => {
      if (ftInToCm(el.heightFt.value) !== null) el.heightFt.value = cmToFtIn(state.heightCm);
    });
    el.weightLbs.addEventListener("input", () => {
      state.weightKg = lbsToKg(el.weightLbs.value);
      el.weightKg.value = state.weightKg;
      persist(); updateBmi();
    });
    el.sleep.value = state.avgSleep;
    el.sleep.addEventListener("input", () => { state.avgSleep = el.sleep.value; persist(); });
  }

  /** Step 2 shows the same height/weight entered in Step 1, in imperial units. */
  function hydrateStep2() {
    el.heightFt.value = cmToFtIn(state.heightCm);
    el.heightFt.removeAttribute("aria-invalid");
    el.weightLbs.value = kgToLbs(state.weightKg);
    updateBmi();
  }

  function updateBmi() {
    const cm = num(state.heightCm), kg = num(state.weightKg);
    if (!cm || !kg || cm < 50 || kg < 2) {
      el.bmiValue.textContent = "—";
      el.bmiBand.dataset.band = "none";
      el.bmiBand.textContent = "Add height & weight";
      return;
    }
    const bmi = kg / Math.pow(cm / 100, 2);
    const { band, label } = bmiBand(bmi);
    el.bmiValue.textContent = bmi.toFixed(1);
    el.bmiBand.dataset.band = band;
    el.bmiBand.textContent = label;
  }

  // ---------- Chip groups (multi-select, exclusive "None", "+ Add Other") ----------
  function renderChips(container) {
    const key = container.dataset.group;
    const group = state.groups[key];
    const options = [...JSON.parse(container.dataset.options || "[]"), ...group.custom];
    const allowNone = container.dataset.noNone !== "true";
    const accentAdd = container.closest('[data-panel="2"]') !== null;

    container.innerHTML = "";
    container.setAttribute("role", "group");

    options.forEach(opt => container.appendChild(chip(opt, group.selected.includes(opt), () => toggle(key, opt, container))));
    if (allowNone) container.appendChild(chip("None", group.selected.includes("None"), () => toggle(key, "None", container)));

    if (container.dataset.allowOther === "true") {
      const add = document.createElement("button");
      add.type = "button";
      add.className = `ob-chip ob-chip--add${accentAdd ? " is-accent" : ""}`;
      add.textContent = "+ Add Other";
      add.addEventListener("click", () => openOtherInput(container, add));
      container.appendChild(add);
    }
  }

  function chip(label, pressed, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ob-chip";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(pressed));
    b.addEventListener("click", onClick);
    return b;
  }

  function toggle(key, opt, container) {
    const sel = state.groups[key].selected;
    const idx = sel.indexOf(opt);
    if (idx >= 0) sel.splice(idx, 1);
    else if (opt === "None") sel.splice(0, sel.length, "None");
    else { const n = sel.indexOf("None"); if (n >= 0) sel.splice(n, 1); sel.push(opt); }
    persist();
    const focusedLabel = opt;
    renderChips(container);
    const again = $$(".ob-chip", container).find(c => c.textContent === focusedLabel);
    again?.focus();
  }

  function openOtherInput(container, addBtn) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "ob-chip-input";
    input.placeholder = "Type and press Enter";
    input.setAttribute("aria-label", `Add another ${container.closest("fieldset")?.querySelector("legend")?.textContent.toLowerCase() || "item"}`);
    addBtn.replaceWith(input);
    input.focus();

    let done = false;
    const commit = (save) => {
      if (done) return; done = true;
      const value = input.value.trim().replace(/\s+/g, " ");
      const key = container.dataset.group;
      const group = state.groups[key];
      const existing = [...JSON.parse(container.dataset.options || "[]"), ...group.custom, "None"]
        .find(o => o.toLowerCase() === value.toLowerCase());
      if (save && value) {
        const label = existing && existing !== "None" ? existing : value;
        if (!existing) group.custom.push(label);
        if (!group.selected.includes(label)) toggle(key, label, container);
        else renderChips(container);
      } else {
        renderChips(container);
      }
      persist();
      if (!save) $(".ob-chip--add", container)?.focus();
    };
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); commit(true); }
      if (e.key === "Escape") { e.preventDefault(); commit(false); }
    });
    input.addEventListener("blur", () => commit(true));
  }

  // ---------- Step 3: Surgeries ----------
  const TRASH_ICON = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M10 11v6M14 11v6"/></svg>';

  function renderSurgeries() {
    el.surgeries.innerHTML = "";
    state.surgeries.forEach((s, i) => {
      const li = document.createElement("li");
      li.className = "ob-surgery";
      li.innerHTML = `
        <div class="flex-1 min-w-0">
          <label class="sr-only" for="ob-surg-name-${s.id}">Surgery ${i + 1} name</label>
          <input id="ob-surg-name-${s.id}" type="text" class="ob-input" placeholder="e.g. Appendectomy" value="${escapeAttr(s.name)}">
        </div>
        <div>
          <label class="sr-only" for="ob-surg-year-${s.id}">Surgery ${i + 1} year</label>
          <input id="ob-surg-year-${s.id}" type="text" inputmode="numeric" maxlength="4" class="ob-input ob-input--year" placeholder="Year" value="${escapeAttr(s.year)}">
        </div>
        <button type="button" class="ob-icon-btn" aria-label="Remove surgery ${i + 1}">${TRASH_ICON}</button>`;
      const [nameIn, yearIn] = $$("input", li);
      nameIn.addEventListener("input", () => { s.name = nameIn.value; persist(); });
      yearIn.addEventListener("input", () => {
        yearIn.value = yearIn.value.replace(/\D/g, "");
        s.year = yearIn.value; yearIn.removeAttribute("aria-invalid"); persist();
      });
      $("button", li).addEventListener("click", () => {
        state.surgeries = state.surgeries.filter(x => x.id !== s.id);
        persist(); renderSurgeries();
        (el.surgeries.querySelector("input") || el.addSurgery).focus();
      });
      el.surgeries.appendChild(li);
    });
    el.surgeriesEmpty.hidden = state.surgeries.length > 0;
  }

  function escapeAttr(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  // ---------- Step 3: Vaccinations ----------
  function renderVaccines() {
    el.vaccines.innerHTML = "";
    const today = new Date().toISOString().slice(0, 10);
    state.vaccines.forEach(v => {
      const li = document.createElement("li");
      li.className = "ob-vaccine";
      li.innerHTML = `
        <input type="checkbox" class="ob-check" id="ob-vac-${v.id}" ${v.taken ? "checked" : ""}>
        <label for="ob-vac-${v.id}" class="flex-1 min-w-0 cursor-pointer">
          <span class="block text-sm font-medium text-ob-ink">${v.name}</span>
          <span class="block text-xs text-ob-muted mt-0.5">${v.detail}</span>
        </label>
        <input type="date" class="ob-input" max="${today}" aria-label="${v.name} date received" value="${v.date}" ${v.taken ? "" : "disabled"}>`;
      const [check, date] = $$("input", li);
      check.addEventListener("change", () => {
        v.taken = check.checked;
        date.disabled = !check.checked;
        if (check.checked) date.focus();
        persist();
      });
      date.addEventListener("input", () => { v.date = date.value; persist(); });
      el.vaccines.appendChild(li);
    });
  }

  function validateStep3() {
    const year = new Date().getFullYear();
    let firstBad = null;
    $$("li", el.surgeries).forEach((li, i) => {
      const s = state.surgeries[i];
      const yearIn = $$("input", li)[1];
      const bad = s.year && (s.year.length !== 4 || Number(s.year) < 1900 || Number(s.year) > year);
      yearIn.toggleAttribute("aria-invalid", Boolean(bad));
      if (bad && !firstBad) firstBad = yearIn;
    });
    if (firstBad) { firstBad.focus(); toast(`Enter a 4-digit year between 1900 and ${year}.`); return false; }
    return true;
  }

  // ---------- Step 4: Devices ----------
  function renderDevices() {
    const list = $("#ob-devices");
    list.innerHTML = DEVICES.map((d, i) => {
      const on = state.devices.includes(d.id);
      const wide = i === DEVICES.length - 1 && DEVICES.length % 2 ? " sm:col-span-2" : "";
      return `<li class="ob-device${on ? " is-selected" : ""}${wide}">
          <span class="ob-device-icon"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d.icon}</svg></span>
          <span class="flex-1 min-w-0">
            <span class="block text-[15px] font-semibold text-ob-ink">${d.name}</span>
            <span class="block text-xs text-ob-subtle">${d.detail}</span>
          </span>
          <button type="button" class="ob-device-btn" data-device="${d.id}" aria-pressed="${on}" aria-label="${on ? "Remove" : "Add"} ${d.name}">
            ${on ? '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>Added' : "Connect"}
          </button>
        </li>`;
    }).join("");
  }

  function toggleDevice(id) {
    const i = state.devices.indexOf(id);
    if (i >= 0) state.devices.splice(i, 1); else state.devices.push(id);
    persist();
    renderDevices();
    $(`[data-device="${id}"]`)?.focus();
  }

  // ---------- Submit ----------
  function submitProfile() {
    state.completedAt = new Date().toISOString();
    // Placeholder ID until the onboarding API issues real ones. Generated once and kept.
    if (!state.prevntivId) state.prevntivId = `PRV-${String(Math.floor(10000 + Math.random() * 90000))}`;
    persist();
    goTo(5);
  }

  // ---------- Done: Prevntiv ID ----------
  function initials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "P";
  }

  function qrSvg(text) {
    if (typeof window.qrcode !== "function") return "";
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }

  function renderDone() {
    $("#ob-id-avatar").textContent = initials(state.fullName);
    $("#ob-id-name").textContent = state.fullName || "Prevntiv member";
    $("#ob-id-value").textContent = state.prevntivId;
    const svg = qrSvg(state.prevntivId);
    $("#ob-id-qr").innerHTML = svg
      ? svg.replace("<svg", `<svg role="img" aria-label="QR code for ${state.prevntivId}"`)
      : '<p class="text-xs text-ob-subtle">QR code couldn\'t load. Check your connection.</p>';
    $("#ob-id-share").hidden = false;
  }

  async function copyId() {
    try {
      await navigator.clipboard.writeText(state.prevntivId);
      toast("Prevntiv ID copied.");
    } catch (_) {
      toast(`Couldn't copy automatically. Your ID is ${state.prevntivId}.`, 4200);
    }
  }

  /** Draws the ID card (name, ID, QR) to a PNG and downloads it. */
  function saveId() {
    const svgEl = $("#ob-id-qr svg");
    const W = 600, H = 760;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#00855A"; g.fillRect(0, 0, W, 10);
    g.textAlign = "center";
    g.fillStyle = "#191C1A"; g.font = "600 34px Inter, system-ui, sans-serif";
    g.fillText(state.fullName || "Prevntiv member", W / 2, 90);
    g.fillStyle = "#6F7970"; g.font = "500 20px Inter, system-ui, sans-serif";
    g.fillText("PREVNTIV ID", W / 2, 150);
    g.fillStyle = "#006C49"; g.font = "700 44px ui-monospace, Menlo, monospace";
    g.fillText(state.prevntivId, W / 2, 205);
    const finish = () => {
      g.fillStyle = "#6F7970"; g.font = "400 18px Inter, system-ui, sans-serif";
      g.fillText("Show this code to any professional in the Prevntiv network.", W / 2, 720);
      const a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = `prevntiv-id-${state.prevntivId}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      toast("ID card saved.");
    };
    if (!svgEl) return finish();
    const img = new Image();
    img.onload = () => { g.drawImage(img, 150, 250, 300, 300); finish(); };
    img.onerror = finish;
    const xml = new XMLSerializer().serializeToString(svgEl);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  }

  async function shareId() {
    const text = `My Prevntiv ID is ${state.prevntivId}`;
    if (navigator.share) {
      try { await navigator.share({ title: "Prevntiv ID", text }); } catch (_) { /* dismissed */ }
    } else {
      copyId();
    }
  }

  // ---------- Wiring ----------
  function bindNav() {
    el.form.addEventListener("submit", e => e.preventDefault());
    el.form.addEventListener("click", e => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === "prev") return goTo(state.step - 1);
      if (action === "next") {
        if (state.step === 1 && !validateStep1()) return;
        if (state.step === 1) hydrateStep2();
        return goTo(state.step + 1);
      }
      if (action === "next-3" && validateStep3()) {
        // Drop empty surgery rows before moving on.
        state.surgeries = state.surgeries.filter(s => s.name.trim());
        renderSurgeries();
        return goTo(4);
      }
      if (action === "skip-sync") { state.devices = []; return submitProfile(); }
      if (action === "finish") return submitProfile();
    });
    $("#ob-devices").addEventListener("click", e => {
      const b = e.target.closest("[data-device]");
      if (b) toggleDevice(b.dataset.device);
    });
    $("#ob-id-copy").addEventListener("click", copyId);
    $("#ob-id-save").addEventListener("click", saveId);
    $("#ob-id-share").addEventListener("click", shareId);

    el.topBack.addEventListener("click", () => {
      if (state.step > 1) return goTo(state.step - 1);
      if (document.referrer && new URL(document.referrer).origin === location.origin) history.back();
      else window.location.href = "/";
    });

    el.addSurgery.addEventListener("click", () => {
      state.surgeries.push({ id: uid(), name: "", year: "" });
      persist(); renderSurgeries();
      const inputs = $$("input[type='text']", el.surgeries);
      inputs[inputs.length - 2]?.focus();
    });

    window.addEventListener("popstate", () => {
      goTo(Number(router.current()), { push: false });
      if (state.step === 2) hydrateStep2();
    });
  }

  function init() {
    // A step in the path (/onboarding/history) or an old #step-N link wins over the saved
    // draft; plain /onboarding resumes the draft. Never skip past an invalid step 1.
    const legacy = location.hash.match(/^#step-(\d)$/);
    const hasStepInPath = location.pathname.replace(/\/+$/, "") !== "/onboarding";
    let start = legacy ? Number(legacy[1]) : hasStepInPath ? Number(router.current()) : state.step;
    bindStep1();
    if (start > 1 && !(state.fullName && state.dob && state.gender)) start = 1;
    if (start === 5 && !state.prevntivId) start = 4;

    bindStep2();
    hydrateStep2();
    $$(".ob-chips").forEach(renderChips);
    renderSurgeries();
    renderVaccines();
    bindNav();

    state.step = Math.min(Math.max(start, 1), BUILT_STEPS);
    history.replaceState({ step: state.step }, "", router.href(String(state.step)));
    renderStep();
  }

  init();
})();
