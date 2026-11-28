/**
 * Prevntiv — client-side router shared by every role area.
 *
 * Each area (welcome, onboarding, doctor, hospital, lab, admin, and the professional access
 * flow) is one page served by server.js for all of its paths, e.g. /doctor, /doctor/patients,
 * /doctor/messages/PRV-882-901. This router maps those paths to the area's internal route
 * names ("queue", "patients", "chat/PRV-882-901") without reloading the page.
 *
 *   AppRouter.init({ base, home?, segments, toPath?, fromPath?, owns? })
 *     owns(rest) → whether this page renders that path; e.g. the sign-in page owns
 *     /doctor/login and /doctor/join/*, the doctor portal owns the rest of /doctor.
 *   AppRouter.current()          → internal route, plus "?query" when the URL has one
 *   AppRouter.go(route)          → push a new history entry and notify listeners
 *   AppRouter.replace(route)     → swap the current entry, no notification
 *   AppRouter.href(route)        → the path for a route (for links)
 *   AppRouter.onChange(fn)       → called on go() and on browser back/forward
 *
 * Links written as href="#patients" (the areas' original markup) are intercepted when their
 * first segment is one of `segments`, so they navigate by path. Old bookmarks such as
 * /doctor#patients are converted to /doctor/patients on load. Same-area absolute links
 * (href="/doctor/patients") are handled in place too; links to other areas load normally.
 */
(function () {
  "use strict";

  let cfg = null;
  const listeners = [];

  const trim = s => s.replace(/^\/+|\/+$/g, "");
  const splitRoute = route => {
    const i = route.indexOf("?");
    return i < 0 ? [route, ""] : [route.slice(0, i), route.slice(i)];
  };

  function restOf(pathname) {
    const p = decodeURI(pathname);
    if (p === cfg.base || p.startsWith(cfg.base + "/")) return trim(p.slice(cfg.base.length));
    return "";
  }

  function current() {
    const rest = restOf(location.pathname);
    return cfg.fromPath(rest) + location.search;
  }

  function href(route) {
    const [r, query] = splitRoute(route);
    const rest = trim(cfg.toPath(r));
    const path = rest ? `${cfg.base}/${rest}` : (cfg.home || cfg.base);
    return encodeURI(path) + query;
  }

  function notify() { listeners.forEach(fn => fn(current())); }

  function go(route) {
    const url = href(route);
    if (url === location.pathname + location.search) history.replaceState(history.state, "", url);
    else history.pushState(null, "", url);
    notify();
  }

  function replace(route) { history.replaceState(history.state, "", href(route)); }

  function onChange(fn) { listeners.push(fn); }

  function init(options) {
    cfg = Object.assign({ segments: [], toPath: r => r, fromPath: r => r, owns: () => true }, options);
    cfg.base = "/" + trim(cfg.base);

    // Old hash URLs (/doctor#patients) become paths.
    const h = location.hash.slice(1);
    if (h && cfg.segments.includes(h.split(/[/?]/)[0])) history.replaceState(history.state, "", href(h));

    window.addEventListener("popstate", notify);

    document.addEventListener("click", e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a[href]");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const raw = a.getAttribute("href");
      if (raw.startsWith("#")) {
        const route = raw.slice(1);
        if (!cfg.segments.includes(route.split(/[/?]/)[0])) return; // e.g. the #main skip link
        e.preventDefault();
        go(route);
        return;
      }
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.hash) return;
      const path = decodeURI(url.pathname);
      const inBase = path === cfg.base || path.startsWith(cfg.base + "/");
      if (!inBase && !(cfg.home && path === cfg.home)) return;
      const rest = inBase ? trim(path.slice(cfg.base.length)) : "";
      if (!cfg.owns(rest)) return; // another page renders it: let the browser load it
      e.preventDefault();
      go(cfg.fromPath(rest) + url.search);
    });
    return api;
  }

  // /doctor, /hospital and /lab each hold two pages: the sign-in / application flow
  // (login, join/*) and the portal itself (everything else). See server.js.
  const isAccessPath = rest => rest === "login" || rest === "join" || rest.startsWith("join/");

  const api = { init, current, go, replace, href, onChange, isAccessPath };
  window.AppRouter = api;
})();
