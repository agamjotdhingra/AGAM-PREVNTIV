/**
 * Prevntiv — shared phone + OTP verification (join.html, welcome.html)
 *
 * Expects the markup used on both pages:
 *   #phone-form > #phone-box > (#phone-cc, #phone-number), #phone-error
 *   #otp-form   > #otp-boxes, #otp-error, #otp-timer, #otp-resend
 *
 * No SMS service exists yet, so any 6 digits verify (the pages say so on screen).
 */
(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const digits = (s) => String(s || "").replace(/\D/g, "");
  const PHONE_LEN = { "+91": 10, "+1": 10, "+44": 10, "+971": 9, "+65": 8 };

  function formatPhone(cc, num) {
    const d = digits(num);
    if (cc === "+91" && d.length === 10) return `${cc} ${d.slice(0, 5)} ${d.slice(5)}`;
    if (cc === "+1" && d.length === 10) return `${cc} (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
    return `${cc} ${d}`;
  }

  /** Phone step. onSubmit({ cc, number }) runs once the number is valid. */
  function phone({ onSubmit }) {
    const form = $("#phone-form");
    const input = $("#phone-number");
    const cc = $("#phone-cc");
    const err = $("#phone-error");
    const box = $("#phone-box");

    function validate() {
      const d = digits(input.value);
      const len = PHONE_LEN[cc.value];
      let msg = "";
      if (!d) msg = "Enter your phone number.";
      else if (len ? d.length !== len : d.length < 6 || d.length > 14) msg = `Enter a ${len || "valid"}-digit number for ${cc.value}.`;
      else if (cc.value === "+91" && !/^[6-9]/.test(d)) msg = "Indian mobile numbers start with 6, 7, 8 or 9.";
      err.textContent = msg;
      box.classList.toggle("is-invalid", !!msg);
      input.setAttribute("aria-invalid", String(!!msg));
      return !msg;
    }

    input.addEventListener("input", () => {
      input.value = input.value.replace(/[^\d\s]/g, "");
      if (err.textContent) validate();
    });
    cc.addEventListener("change", () => { if (err.textContent) validate(); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate()) return input.focus();
      onSubmit({ cc: cc.value, number: digits(input.value) });
    });

    return {
      fill(p) {
        if (p) { cc.value = p.cc; input.value = p.number; }
        err.textContent = "";
        box.classList.remove("is-invalid");
        input.removeAttribute("aria-invalid");
      },
    };
  }

  /** OTP step. onVerified() runs when 6 digits are entered and submitted; onResend() after a resend. */
  function otp({ onVerified, onResend }) {
    const form = $("#otp-form");
    const wrap = $("#otp-boxes");
    const err = $("#otp-error");
    wrap.innerHTML = Array.from({ length: 6 }, (_, i) =>
      `<input type="text" inputmode="numeric" autocomplete="${i === 0 ? "one-time-code" : "off"}" aria-label="Digit ${i + 1} of 6">`
    ).join("");
    const boxes = Array.from(wrap.querySelectorAll("input"));
    let timer = null;

    const value = () => boxes.map((b) => b.value).join("");
    const clearError = () => { err.textContent = ""; wrap.classList.remove("is-invalid"); };
    const submitIfFull = () => { if (value().length === 6) form.requestSubmit(); };

    function fillFrom(i, str) {
      let k = i;
      digits(str).split("").forEach((c) => { if (k < 6) boxes[k++].value = c; });
      boxes[Math.min(k, 5)].focus();
    }

    boxes.forEach((box, i) => {
      box.addEventListener("input", () => {
        const v = digits(box.value);
        // More than one digit lands here when typing fast or when autofill fills one box.
        if (v.length > 1) { box.value = ""; fillFrom(i, v); }
        else { box.value = v; if (v && i < 5) boxes[i + 1].focus(); }
        clearError();
        submitIfFull();
      });
      box.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !box.value && i > 0) { boxes[i - 1].value = ""; boxes[i - 1].focus(); e.preventDefault(); }
        else if (e.key === "ArrowLeft" && i > 0) { boxes[i - 1].focus(); e.preventDefault(); }
        else if (e.key === "ArrowRight" && i < 5) { boxes[i + 1].focus(); e.preventDefault(); }
      });
      box.addEventListener("paste", (e) => {
        e.preventDefault();
        fillFrom(i, (e.clipboardData || window.clipboardData).getData("text"));
        clearError();
        submitIfFull();
      });
      box.addEventListener("focus", () => box.select());
    });

    function startTimer() {
      clearInterval(timer);
      let left = 30;
      const t = $("#otp-timer");
      const resend = $("#otp-resend");
      t.hidden = false;
      resend.hidden = true;
      const tick = () => {
        t.textContent = `Resend code in 00:${String(left).padStart(2, "0")}`;
        if (left-- <= 0) { clearInterval(timer); t.hidden = true; resend.hidden = false; }
      };
      tick();
      timer = setInterval(tick, 1000);
    }

    $("#otp-resend").addEventListener("click", () => {
      boxes.forEach((b) => (b.value = ""));
      clearError();
      startTimer();
      boxes[0].focus();
      if (onResend) onResend();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (value().length < 6) {
        err.textContent = "Enter all 6 digits.";
        wrap.classList.add("is-invalid");
        (boxes.find((b) => !b.value) || boxes[5]).focus();
        return;
      }
      clearInterval(timer);
      onVerified();
    });

    return {
      /** Reset boxes, restart the resend timer; returns the first box to focus. */
      start() { boxes.forEach((b) => (b.value = "")); clearError(); startTimer(); return boxes[0]; },
      stop() { clearInterval(timer); },
    };
  }

  window.PaVerify = { phone, otp, formatPhone, digits };
})();
