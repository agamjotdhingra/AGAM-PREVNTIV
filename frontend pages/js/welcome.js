/**
 * Prevntiv — Welcome, Select your role, patient phone + OTP (welcome.html)
 *
 *   /  (or /welcome)               Welcome to Prevntiv
 *   /welcome/role[?start]          Select Your Role  (?start = "Get started"; plain = "Log in")
 *   /welcome/phone, /welcome/otp   Patient phone verification
 *
 * After OTP a patient goes to /onboarding unless this browser already finished it, in which
 * case they go to the dashboard (/patient). Professionals, hospitals and labs continue at
 * /doctor/login, /hospital/login and /lab/login. No auth/SMS service exists yet (stated on
 * the OTP screen).
 */
(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const STORE = "prevntiv.welcome.v1";
  const ONBOARDING_KEY = "prevntiv.onboarding.v1"; // written by js/onboarding.js

  const state = Object.assign({ mode: "start", phone: null },
    (() => { try { return JSON.parse(sessionStorage.getItem(STORE)) || {}; } catch { return {}; } })());
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode */ } };

  $("#wl-year").textContent = new Date().getFullYear();

  let toastTimer;
  function toast(msg) {
    const t = $("#pa-toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 4000);
  }

  function hasFinishedOnboarding() {
    try { return Boolean((JSON.parse(localStorage.getItem(ONBOARDING_KEY)) || {}).prevntivId); } catch { return false; }
  }

  const phoneStep = window.PaVerify.phone({
    onSubmit(phone) { state.phone = phone; save(); router.go("otp"); },
  });
  const otpStep = window.PaVerify.otp({
    onResend: () => toast("New code requested. SMS isn't connected yet, so nothing was sent."),
    onVerified() {
      state.verifiedAt = new Date().toISOString();
      save();
      location.href = hasFinishedOnboarding() ? "/patient#dashboard" : "/onboarding";
    },
  });

  const TITLES = { welcome: "Health, without the heavy lifting", role: "Select your role", phone: "Verify your number", otp: "Enter code" };
  const router = AppRouter.init({
    base: "/welcome",
    home: "/",
    segments: Object.keys(TITLES),
    toPath: r => (r === "welcome" ? "" : r),
    fromPath: p => p || "welcome",
  });
  let first = true;

  function route() {
    const [rawView, query] = router.current().split("?");
    let view = TITLES[rawView] ? rawView : "welcome";
    if (view === "otp" && !state.phone) view = "phone";
    if (view !== rawView) router.replace(view);

    if (view === "role") {
      state.mode = query === "start" ? "start" : "login";
      save();
      $("#role-sub").textContent = state.mode === "start" ? "Choose how you'll use Prevntiv." : "Choose your workspace to log in.";
      $("[data-role-cta]").innerHTML = `${state.mode === "start" ? "Create account" : "Log in"} <span aria-hidden="true">→</span>`;
    }

    $$("[data-view]").forEach((s) => (s.hidden = s.dataset.view !== view));
    $$("[data-hide-on]").forEach((el) => (el.hidden = el.dataset.hideOn === view || view === "phone" || view === "otp"));
    document.title = `Prevntiv | ${TITLES[view]}`;
    if (view !== "otp") otpStep.stop();

    let focusEl = $(`[data-view="${view}"] h1`);
    if (view === "phone") phoneStep.fill(state.phone);
    if (view === "otp") {
      $("#otp-phone").textContent = window.PaVerify.formatPhone(state.phone.cc, state.phone.number);
      focusEl = otpStep.start();
    }
    if (!first) {
      window.scrollTo(0, 0);
      focusEl.focus({ preventScroll: true });
    }
    first = false;
  }

  router.onChange(route);
  route();
})();
