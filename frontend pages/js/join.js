/**
 * Prevntiv — Professional & facility access (join.html)
 *
 * One flow, three portals, built from the Figma row-4 frames. The portal comes from the path:
 * /doctor/... (clinical), /hospital/..., /lab/...
 *   /<area>/login           Professional Login (all three portals)
 *   /<area>/join/phone      Phone Verification   (hospital / lab application, or "sign in with OTP")
 *   /<area>/join/otp        OTP Verification – Enter Code
 *   /<area>/join/details    Professional Sign Up – Step 1 / Hospital Details / Lab Details
 *   /<area>/join/documents  Professional Sign Up – Step 2 / Verification – Step 2·3
 *   /<area>/join/review     Professional Onboarding – Under Review / Under Review – Step 3·4
 *
 * No auth, SMS or upload service exists yet: sign-in says so plainly, OTP accepts any 6 digits
 * (stated on the screen), and files never leave the browser. Text answers are kept in
 * sessionStorage so a refresh doesn't lose progress; attached files are held in memory only.
 */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------------------------------------------------------------------------
  // Portal configuration
  // ---------------------------------------------------------------------------
  const FACILITY_FIELDS = (kind) => [
    { id: "orgName", label: kind === "hospital" ? "Hospital / organisation name" : "Lab / organisation name", placeholder: "Official registered name", span: 2, autocomplete: "organization", rule: "name" },
    { id: "regNo", label: "Registration number", placeholder: "e.g. REG-12345678", rule: "regNo" },
    { id: "category", label: "Category", type: "select", options: kind === "hospital"
        ? ["Multi-specialty hospital", "Single-specialty hospital", "Nursing home", "Clinic / polyclinic", "Day-care centre"]
        : ["Pathology lab", "Diagnostic & imaging centre", "Sample collection centre", "Hospital-based lab"] },
    { id: "address", label: "Primary address", placeholder: "Street address", span: 2, autocomplete: "street-address", rule: "text" },
    { id: "city", label: "City", placeholder: "City", autocomplete: "address-level2", rule: "text" },
    { id: "state", label: "State / province", placeholder: "State or province", autocomplete: "address-level1", rule: "text" },
    { id: "contact", label: "Contact person", placeholder: "Full name", autocomplete: "name", rule: "name" },
    { id: "phone", label: "Phone number", type: "verifiedPhone" },
    { id: "email", label: "Official email", placeholder: kind === "hospital" ? "admin@hospital.org" : "admin@lab.org", type: "email", span: 2, autocomplete: "email", rule: "email",
      hint: "We'll send the review decision here." },
  ];

  const PORTALS = {
    clinical: {
      name: "Clinical Portal", short: "C", applyNeedsPhone: false, previewHref: "/doctor", previewLabel: "Doctor",
      steps: ["Basic details", "Verification", "Under review"],
      titles: { details: "Create professional account", documents: "Professional verification" },
      subs: {
        details: "Join our network to manage patients and appointments.",
        documents: "Provide your medical license number and the documents that verify your professional status.",
      },
      fields: [
        { id: "fullName", label: "Full name (as per records)", placeholder: "Dr. Jane Doe", autocomplete: "name", rule: "name" },
        { id: "email", label: "Professional email", placeholder: "jane.doe@clinic.com", type: "email", autocomplete: "email", rule: "email" },
        { id: "mobile", label: "Mobile number", placeholder: "98765 43210", type: "tel", autocomplete: "tel-national", rule: "mobile" },
        { id: "qualification", label: "Highest qualification", type: "select", options: ["MBBS", "MD", "MS", "DNB", "DM / MCh", "BDS", "MDS", "BAMS", "BHMS", "BPT / MPT", "Other"] },
        { id: "specialization", label: "Specialization", placeholder: "Search specialization…", list: [
            "General Medicine", "Cardiology", "Endocrinology", "Dermatology", "Gastroenterology", "Nephrology", "Neurology",
            "Obstetrics & Gynaecology", "Oncology", "Ophthalmology", "Orthopaedics", "Paediatrics", "Psychiatry",
            "Pulmonology", "Radiology", "Nutrition & Dietetics", "Physiotherapy", "Dentistry"], rule: "text", search: true },
        { id: "experience", label: "Years of experience", placeholder: "e.g. 5", type: "number", rule: "years" },
      ],
      license: { id: "licenseNo", label: "Medical license number", placeholder: "e.g. MD-12345678" },
      docs: [
        { id: "registration", label: "Registration certificate", required: true },
        { id: "degree", label: "Medical degree", required: true },
      ],
      who: (d) => [d.fullName, d.specialization].filter(Boolean).join(" · "),
      whoLabel: "Applicant",
      lead: "Thank you for applying to join the Prevntiv Professionals network. Our credentialing team is reviewing your documents.",
      team: "credentialing team",
    },
    hospital: {
      name: "Hospital Portal", short: "H", applyNeedsPhone: true, previewHref: "/hospital", previewLabel: "Hospital Admin",
      steps: ["Hospital details", "Verification", "Under review"],
      titles: { details: "Hospital details", documents: "Document verification" },
      subs: {
        details: "Provide the primary information for your healthcare facility.",
        documents: "Upload the documents that verify your facility.",
      },
      fields: FACILITY_FIELDS("hospital"),
      docs: [
        { id: "license", label: "Healthcare facility license", required: true },
        { id: "accreditation", label: "NABH / JCI accreditation", required: false },
        { id: "signatory", label: "Authorized signatory proof", required: true },
      ],
      who: (d) => [d.orgName, d.city].filter(Boolean).join(", "),
      whoLabel: "Facility",
      lead: "Our compliance team is verifying your hospital's credentials. This step keeps the network safe for patients.",
      team: "compliance team",
    },
    lab: {
      name: "Lab Portal", short: "L", applyNeedsPhone: true, previewHref: "/lab", previewLabel: "Lab Admin",
      steps: ["Lab details", "Verification", "Under review"],
      titles: { details: "Lab details", documents: "Document verification" },
      subs: {
        details: "Provide the primary information for your diagnostic facility.",
        documents: "Upload the documents that verify your lab.",
      },
      fields: FACILITY_FIELDS("lab"),
      docs: [
        { id: "license", label: "Healthcare facility license", required: true },
        { id: "gst", label: "GST registration certificate", required: true },
        { id: "signatory", label: "Authorized signatory proof", required: true },
      ],
      who: (d) => [d.orgName, d.city].filter(Boolean).join(", "),
      whoLabel: "Facility",
      lead: "Our compliance team is verifying your lab's credentials. This step keeps the network safe for patients.",
      team: "compliance team",
    },
  };

  const AREA_PORTAL = { doctor: "clinical", hospital: "hospital", lab: "lab" };
  const area = location.pathname.split("/")[1];
  const portalKey = AREA_PORTAL[area] || "clinical";
  const P = PORTALS[portalKey];

  // ---------------------------------------------------------------------------
  // State (text in sessionStorage, files in memory)
  // ---------------------------------------------------------------------------
  const STORE = `prevntiv.join.${portalKey}.v1`;
  const state = Object.assign(
    { intent: "login", phone: null, verified: false, details: {}, detailsDone: false, licenseNo: "", submitted: null },
    (() => { try { return JSON.parse(sessionStorage.getItem(STORE)) || {}; } catch { return {}; } })()
  );
  const files = {}; // docId -> File
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode */ } };

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const { digits, formatPhone } = window.PaVerify;

  function setError(input, errEl, msg) {
    if (errEl) errEl.textContent = msg || "";
    if (input) {
      if (msg) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    return !msg;
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#pa-toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 4200);
  }

  function fmtBytes(n) {
    return n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
  }

  const ICON = {
    doc: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h4"/></svg>',
    upload: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 16l-4-4-4 4M12 12v9"/><path d="M20.4 18.4A5 5 0 0 0 18 9h-1.3A8 8 0 1 0 3 16.3"/></svg>',
    check: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    search: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
  };

  // ---------------------------------------------------------------------------
  // Portal chrome
  // ---------------------------------------------------------------------------
  $$("[data-portal-name]").forEach((el) => (el.textContent = P.name));
  $$("[data-portal-link]").forEach((a) => {
    if (a.dataset.portalLink === portalKey) a.setAttribute("aria-current", "page");
  });

  function renderStepper(ol, current) {
    const order = ["details", "documents", "review"];
    const idx = order.indexOf(current);
    ol.innerHTML = P.steps.map((label, i) => {
      const st = i < idx ? "done" : i === idx ? "current" : "todo";
      const dot = st === "done" ? ICON.check : String(i + 1);
      const line = i < P.steps.length - 1 ? `<li class="pa-step-line${i < idx ? " is-done" : ""}" aria-hidden="true"></li>` : "";
      return `<li data-step="${i + 1}" data-state="${st}"${st === "current" ? ' aria-current="step"' : ""}>
          <span class="pa-step-dot">${dot}</span>
          <span class="pa-step-label">${esc(label)}<span class="sr-only">${st === "done" ? " (completed)" : st === "current" ? " (current step)" : ""}</span></span>
        </li>${line}`;
    }).join("");
  }

  // ---------------------------------------------------------------------------
  // Sign in
  // ---------------------------------------------------------------------------
  const loginForm = $("#login-form");
  const otpToggle = $("#login-otp");

  function syncLoginMode() {
    const otp = otpToggle.checked;
    $("#login-password-group").hidden = otp;
    $("#login-submit span").textContent = otp ? "Send OTP" : "Log in";
    $("label[for='login-id']").textContent = otp ? "Mobile number" : "Email or mobile number";
    $("#login-id").placeholder = otp ? "Enter your mobile number" : "Enter your email or mobile";
    $("#login-notice").hidden = true;
    setError($("#login-id"), $("#login-id-error"), "");
  }
  otpToggle.addEventListener("change", syncLoginMode);

  $("#login-reveal").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const input = $("#login-password");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.setAttribute("aria-pressed", String(show));
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    $('[data-eye="show"]', btn).hidden = show;
    $('[data-eye="hide"]', btn).hidden = !show;
  });

  $("#login-forgot").addEventListener("click", () => toast("Password reset isn't available yet. Sign in with OTP instead."));

  function showAuthNotice() {
    const n = $("#login-notice");
    n.innerHTML = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
      <span>Sign-in isn't connected to an account service yet, so we can't open your account.${
        P.previewHref ? ` You can still <a class="pa-link" href="${P.previewHref}">preview the ${esc(P.previewLabel)} portal</a>.` : ""
      }</span>`;
    n.hidden = false;
  }

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    $("#login-notice").hidden = true;
    const idInput = $("#login-id");
    const raw = idInput.value.trim();
    const d = digits(raw);
    const looksPhone = /^[+\d\s()-]+$/.test(raw) && d.length >= 8;

    if (otpToggle.checked) {
      if (!raw) return setError(idInput, $("#login-id-error"), "Enter your mobile number."), idInput.focus();
      if (!looksPhone) return setError(idInput, $("#login-id-error"), "OTP sign-in needs a mobile number, not an email."), idInput.focus();
      setError(idInput, $("#login-id-error"), "");
      const local = d.length > 10 && d.startsWith("91") ? d.slice(-10) : d;
      state.intent = "login";
      state.phone = { cc: "+91", number: local };
      save();
      return go("otp");
    }

    let ok = true;
    if (!raw) ok = setError(idInput, $("#login-id-error"), "Enter your email or mobile number.");
    else if (!looksPhone && !EMAIL_RE.test(raw)) ok = setError(idInput, $("#login-id-error"), "Enter a valid email address or mobile number.");
    else setError(idInput, $("#login-id-error"), "");

    const pw = $("#login-password");
    const okPw = setError(pw, $("#login-password-error"), pw.value ? "" : "Enter your password.");
    if (!ok) return idInput.focus();
    if (!okPw) return pw.focus();
    showAuthNotice();
  });

  // ---------------------------------------------------------------------------
  // Phone + OTP (shared with welcome.html — js/pa-verify.js)
  // ---------------------------------------------------------------------------
  const phoneStep = window.PaVerify.phone({
    onSubmit({ cc, number }) {
      const changed = !state.phone || state.phone.number !== number || state.phone.cc !== cc;
      state.phone = { cc, number };
      if (changed) state.verified = false;
      save();
      go("otp");
    },
  });

  const otpStep = window.PaVerify.otp({
    onResend: () => toast("New code requested. SMS isn't connected yet, so nothing was sent."),
    onVerified() {
      state.verified = true;
      save();
      if (state.intent === "apply") {
        toast("Phone number verified.");
        go("details");
      } else {
        pendingNotice = true;
        go("login");
      }
    },
  });

  // ---------------------------------------------------------------------------
  // Details (step 1)
  // ---------------------------------------------------------------------------
  function fieldHTML(f) {
    const v = state.details[f.id] ?? "";
    const span = f.span === 2 ? " sm:col-span-2" : "";
    const err = `<p id="err-${f.id}" class="pa-error" role="alert"></p>`;
    const hint = f.hint ? `<p class="pa-hint" id="hint-${f.id}">${esc(f.hint)}</p>` : "";
    const described = `err-${f.id}${f.hint ? ` hint-${f.id}` : ""}`;

    if (f.type === "verifiedPhone") {
      const ph = state.phone ? formatPhone(state.phone.cc, state.phone.number) : "";
      return `<div class="${span}">
          <label class="pa-label" for="f-${f.id}">${esc(f.label)}</label>
          <input id="f-${f.id}" class="pa-input" value="${esc(ph)}" readonly aria-describedby="hint-${f.id}">
          <p class="pa-hint flex items-center gap-1.5" id="hint-${f.id}"><span class="text-pa-primary">${ICON.check}</span> Verified by OTP · <a href="#phone" class="pa-link">Change</a></p>
        </div>`;
    }
    if (f.type === "select") {
      return `<div class="${span}">
          <label class="pa-label" for="f-${f.id}">${esc(f.label)}</label>
          <select id="f-${f.id}" name="${f.id}" class="pa-input${v ? "" : " is-placeholder"}" aria-describedby="${described}">
            <option value="">Select ${esc(f.label.toLowerCase())}</option>
            ${f.options.map((o) => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}
          </select>${err}${hint}
        </div>`;
    }
    const list = f.list ? ` list="dl-${f.id}"` : "";
    const datalist = f.list ? `<datalist id="dl-${f.id}">${f.list.map((o) => `<option value="${esc(o)}">`).join("")}</datalist>` : "";
    const extra = f.type === "number" ? ' inputmode="numeric" min="0" max="60" step="1"' : f.type === "tel" ? ' inputmode="numeric"' : "";
    const input = `<input id="f-${f.id}" name="${f.id}" type="${f.type === "number" ? "number" : f.type || "text"}" class="pa-input"
        value="${esc(v)}" placeholder="${esc(f.placeholder || "")}"${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ""}${list}${extra}
        aria-describedby="${described}">`;
    return `<div class="${span}">
        <label class="pa-label" for="f-${f.id}">${esc(f.label)}</label>
        ${f.search ? `<div class="pa-affix">${ICON.search}${input}</div>` : input}${datalist}${err}${hint}
      </div>`;
  }

  function renderDetails() {
    const box = $("#details-fields");
    // Clinical sign-up asks for the mobile in the form; prefill it from an OTP login attempt.
    if (portalKey === "clinical" && !state.details.mobile && state.phone) state.details.mobile = state.phone.number;
    box.innerHTML = P.fields.map(fieldHTML).join("");
    $$("select", box).forEach((s) => s.addEventListener("change", () => s.classList.toggle("is-placeholder", !s.value)));
    $$("input:not([readonly]), select", box).forEach((el) => {
      const handler = () => {
        state.details[el.name] = el.value.trim();
        state.detailsDone = false;
        save();
        if (el.getAttribute("aria-invalid") === "true") validateField(P.fields.find((f) => f.id === el.name));
      };
      el.addEventListener("input", handler);
      el.addEventListener("change", handler);
    });
  }

  function fieldError(f, v) {
    if (f.type === "select") return v ? "" : `Select ${f.label.toLowerCase()}.`;
    if (!v) return `Enter ${f.label.replace(/\s*\(.*\)/, "").toLowerCase()}.`;
    switch (f.rule) {
      case "name": return v.length < 2 ? "That looks too short." : "";
      case "email": return EMAIL_RE.test(v) ? "" : "Enter a valid email address.";
      case "mobile": {
        const d = digits(v);
        const local = d.length === 12 && d.startsWith("91") ? d.slice(2) : d;
        return /^[6-9]\d{9}$/.test(local) ? "" : "Enter a 10-digit Indian mobile number.";
      }
      case "regNo": return /^[A-Za-z0-9][A-Za-z0-9\-\/ ]{3,}$/.test(v) ? "" : "Use at least 4 letters or numbers.";
      case "years": {
        const n = Number(v);
        return Number.isInteger(n) && n >= 0 && n <= 60 ? "" : "Enter whole years between 0 and 60.";
      }
      case "text": return v.length < 2 ? "That looks too short." : "";
      default: return "";
    }
  }

  function validateField(f) {
    if (!f || f.type === "verifiedPhone") return true;
    const el = $(`#f-${f.id}`);
    return setError(el, $(`#err-${f.id}`), fieldError(f, el.value.trim()));
  }

  $("#details-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = P.fields.filter((f) => !validateField(f));
    if (bad.length) { $(`#f-${bad[0].id}`).focus(); return; }
    P.fields.forEach((f) => { if (f.type !== "verifiedPhone") state.details[f.id] = $(`#f-${f.id}`).value.trim(); });
    state.detailsDone = true;
    save();
    go("documents");
  });

  // ---------------------------------------------------------------------------
  // Documents (step 2)
  // ---------------------------------------------------------------------------
  const OK_TYPES = ["application/pdf", "image/jpeg", "image/png"];
  const OK_EXT = /\.(pdf|jpe?g|png)$/i;
  const MAX = 5 * 1024 * 1024;

  function renderDocs() {
    $("#docs-title").textContent = P.license ? "Upload credentials" : "Required documents";
    if (P.license) {
      $("#docs-license").innerHTML = `
        <label class="pa-label-caps" for="f-license">${esc(P.license.label)}</label>
        <div class="pa-affix">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2"/><path d="M14 10h4M14 14h3"/></svg>
          <input id="f-license" class="pa-input" placeholder="${esc(P.license.placeholder)}" value="${esc(state.licenseNo)}" autocomplete="off" aria-describedby="err-license">
        </div>
        <p id="err-license" class="pa-error" role="alert"></p>`;
      $("#f-license").addEventListener("input", (e) => {
        state.licenseNo = e.target.value.trim();
        save();
        if (e.target.getAttribute("aria-invalid") === "true") validateLicense();
      });
    }
    const grid = $("#docs-fields");
    grid.classList.toggle("sm:grid-cols-2", P.docs.length === 2);
    grid.innerHTML = P.docs.map((d) => `
      <div>
        <p class="pa-label" id="lbl-${d.id}">${esc(d.label)}${d.required ? "" : ' <span class="pa-optional">(optional)</span>'}</p>
        <div data-doc="${d.id}"></div>
        <input type="file" id="file-${d.id}" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" class="sr-only" tabindex="-1" aria-hidden="true">
        <p id="err-${d.id}" class="pa-error" role="alert"></p>
      </div>`).join("");
    P.docs.forEach((d) => {
      renderSlot(d);
      $(`#file-${d.id}`).addEventListener("change", (e) => {
        if (e.target.files[0]) attach(d, e.target.files[0]);
        e.target.value = "";
      });
    });
  }

  function renderSlot(d) {
    const slot = $(`[data-doc="${d.id}"]`);
    const f = files[d.id];
    if (f) {
      slot.innerHTML = `<div class="pa-file">
          <span class="pa-file-icon">${ICON.doc}</span>
          <p class="mt-2.5 max-w-full text-sm font-medium truncate" title="${esc(f.name)}">${esc(f.name)}</p>
          <p class="text-xs text-pa-subtle">${fmtBytes(f.size)} · Ready to submit</p>
          <p class="mt-2 flex items-center gap-4 text-[13px]">
            <button type="button" class="pa-link" data-replace aria-label="Replace ${esc(d.label)}">Replace</button>
            <button type="button" class="pa-link !text-pa-muted" data-remove aria-label="Remove ${esc(d.label)}">Remove</button>
          </p>
        </div>`;
      $("[data-replace]", slot).addEventListener("click", () => $(`#file-${d.id}`).click());
      $("[data-remove]", slot).addEventListener("click", () => {
        delete files[d.id];
        renderSlot(d);
        $(`[data-doc="${d.id}"] .pa-drop`).focus();
      });
      return;
    }
    slot.innerHTML = `<div class="pa-drop" role="button" tabindex="0" aria-labelledby="lbl-${d.id} drop-${d.id}" aria-describedby="err-${d.id}">
        <span class="pa-drop-icon">${ICON.upload}</span>
        <p class="mt-3 text-sm font-medium text-pa-ink" id="drop-${d.id}">Click to upload or drag and drop</p>
        <p class="mt-0.5 text-xs text-pa-subtle">PDF, JPG or PNG · max 5 MB</p>
      </div>`;
    const drop = $(".pa-drop", slot);
    const open = () => $(`#file-${d.id}`).click();
    drop.addEventListener("click", open);
    drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("is-over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      drop.classList.remove("is-over");
      const file = e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) attach(d, file);
    });
  }

  function attach(d, file) {
    const err = $(`#err-${d.id}`);
    const typeOk = OK_TYPES.includes(file.type) || OK_EXT.test(file.name);
    if (!typeOk) { err.textContent = `"${file.name}" isn't a PDF, JPG or PNG.`; return; }
    if (file.size > MAX) { err.textContent = `"${file.name}" is ${fmtBytes(file.size)}. The limit is 5 MB.`; return; }
    if (file.size === 0) { err.textContent = `"${file.name}" is empty.`; return; }
    err.textContent = "";
    files[d.id] = file;
    renderSlot(d);
  }

  function validateLicense() {
    if (!P.license) return true;
    const el = $("#f-license");
    const v = el.value.trim();
    const msg = !v ? `Enter your ${P.license.label.toLowerCase()}.` : /^[A-Za-z0-9][A-Za-z0-9\-\/]{4,}$/.test(v) ? "" : "Use at least 5 letters or numbers (hyphens allowed).";
    return setError(el, $("#err-license"), msg);
  }

  $("#docs-form").addEventListener("submit", (e) => {
    e.preventDefault();
    let first = null;
    if (!validateLicense()) first = $("#f-license");
    P.docs.forEach((d) => {
      const err = $(`#err-${d.id}`);
      if (d.required && !files[d.id]) {
        err.textContent = `Upload your ${d.label.toLowerCase()}.`;
        const drop = $(`[data-doc="${d.id}"] .pa-drop`);
        if (drop) drop.setAttribute("aria-invalid", "true");
        first = first || drop;
      }
    });
    if (first) { first.focus(); return; }

    const now = new Date();
    state.submitted = {
      ref: `PRV-${P.short}-${now.getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      at: now.toISOString(),
      docs: P.docs.filter((d) => files[d.id]).map((d) => ({ label: d.label, name: files[d.id].name })),
    };
    save();
    go("review");
  });

  // ---------------------------------------------------------------------------
  // Review
  // ---------------------------------------------------------------------------
  function renderReview() {
    const s = state.submitted;
    const d = state.details;
    renderStepper($("#review-stepper"), "review");
    // Every step is done once submitted; mark "Under review" as current so it reads as in progress.
    $("#review-lead").textContent = P.lead;
    $("#review-ref").textContent = s.ref;
    $("#review-date").textContent = new Date(s.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    $("#review-who-label").textContent = P.whoLabel;
    $("#review-who").textContent = P.who(d) || "—";
    $("#review-docs").textContent = s.docs.map((x) => x.label).join(", ") || "—";
    $("#review-next").innerHTML = `Review usually takes 2–3 business days. Our ${esc(P.team)} will email <strong class="font-semibold text-pa-ink break-all">${esc(d.email)}</strong> when access is granted or if more documents are needed.`;
  }

  $("#review-download").addEventListener("click", () => {
    const s = state.submitted;
    if (!s) return;
    const d = state.details;
    const lines = [
      `Prevntiv — ${P.name} application`,
      "",
      `Reference: ${s.ref}`,
      `Submitted: ${new Date(s.at).toLocaleString("en-IN")}`,
      `Status:    Pending review`,
      "",
      ...P.fields.map((f) => {
        const v = f.type === "verifiedPhone" ? (state.phone ? formatPhone(state.phone.cc, state.phone.number) + " (verified)" : "") : d[f.id];
        return `${f.label.padEnd(30)} ${v || "—"}`;
      }),
      ...(P.license ? [`${P.license.label.padEnd(30)} ${state.licenseNo}`] : []),
      "",
      "Documents",
      ...s.docs.map((x) => `  - ${x.label}: ${x.name}`),
      "",
      "Questions? support@prevntiv.com",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `prevntiv-application-${s.ref}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  // ---------------------------------------------------------------------------
  // Apply back button
  // ---------------------------------------------------------------------------
  $("#apply-back").addEventListener("click", () => {
    if (currentView === "documents") go("details");
    else go("login");
  });

  // ---------------------------------------------------------------------------
  // Router
  // ---------------------------------------------------------------------------
  let currentView = null;
  let pendingNotice = false;
  const VIEWS = ["login", "phone", "otp", "details", "documents", "review"];

  // login → /<area>/login; every other view → /<area>/join/<view> ("apply" picks the first step).
  const router = AppRouter.init({
    base: `/${Object.keys(AREA_PORTAL).find(a => AREA_PORTAL[a] === portalKey)}`,
    segments: [...VIEWS, "apply"],
    toPath: v => (v === "login" ? "login" : `join/${v}`),
    fromPath: p => (!p || p === "login" ? "login" : p === "join" ? "apply" : p.replace(/^join\//, "")),
    owns: AppRouter.isAccessPath,
  });

  function go(view) { router.go(view); }

  function resolve(view) {
    if (view === "apply") {
      if (state.submitted) return "review";
      state.intent = "apply";
      save();
      return P.applyNeedsPhone && !state.verified ? "phone" : "details";
    }
    if (!VIEWS.includes(view)) return "login";
    if (view === "otp" && !state.phone) return "phone";
    if (view === "details" || view === "documents") {
      if (state.submitted) return "review";
      if (P.applyNeedsPhone && !state.verified) { state.intent = "apply"; save(); return "phone"; }
      if (view === "documents" && !state.detailsDone) return "details";
    }
    if (view === "review" && !state.submitted) return "login";
    return view;
  }

  function route() {
    const asked = router.current();
    const view = resolve(asked);
    if (view !== asked) router.replace(view);

    $$("[data-view]").forEach((sec) => (sec.hidden = !sec.dataset.view.split(" ").includes(view)));
    const applying = state.intent === "apply" || ["details", "documents", "review"].includes(view);
    $("#pa-secure").hidden = !applying || view === "login";
    if (view !== "otp") otpStep.stop();

    const titles = { login: "Sign in", phone: "Verify your number", otp: "Enter code", details: P.titles.details, documents: P.titles.documents, review: "Application submitted" };
    document.title = `Prevntiv | ${titles[view]} · ${P.name}`;

    let focusEl;
    if (view === "login") {
      syncLoginMode();
      if (pendingNotice) { pendingNotice = false; showAuthNotice(); }
      focusEl = $("#login-title");
    } else if (view === "phone") {
      $("#phone-sub").textContent = state.intent === "apply"
        ? "Start your application by confirming the number we can reach you on."
        : "We'll send a code to confirm your identity.";
      phoneStep.fill(state.phone);
      focusEl = $("#phone-title");
    } else if (view === "otp") {
      $("#otp-phone").textContent = formatPhone(state.phone.cc, state.phone.number);
      focusEl = otpStep.start();
    } else if (view === "details" || view === "documents") {
      $("#apply-title").textContent = P.titles[view];
      $("#apply-sub").textContent = P.subs[view];
      $("#apply-back-label").textContent = view === "documents" ? `Back to ${P.steps[0].toLowerCase()}` : "Back to sign in";
      renderStepper($("#apply-stepper"), view);
      $("#details-form").hidden = view !== "details";
      $("#docs-form").hidden = view !== "documents";
      if (view === "details") renderDetails(); else renderDocs();
      focusEl = $("#apply-title");
    } else if (view === "review") {
      renderReview();
      focusEl = $("#review-title");
    }

    if (currentView !== null) {
      window.scrollTo(0, 0);
      if (focusEl) focusEl.focus({ preventScroll: true });
    }
    currentView = view;
  }

  router.onChange(route);
  route();
})();
