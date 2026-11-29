/**
 * Prevntiv — shared admin UI kit (used by admin.html and hospital.html)
 * Utilities, icons, toasts, CSV export, detail drawer, and a data table with
 * search / segment tabs / select filters / sort / pagination / empty state.
 */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = n => Number(n).toLocaleString("en-IN");
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const initials = name => String(name).replace(/^Dr\.\s*/, "").split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();

  const ICON = {
    hospital: '<path d="M12 6v4M14 8h-4"/><path d="M14 22v-4a2 2 0 0 0-4 0v4"/><path d="M18 22V5a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v17"/><path d="M4 22h16"/>',
    verified: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    report: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    flask: '<path d="M10 2v7.31M14 9.3V2M8.5 2h7M14 9.3a6.5 6.5 0 1 1-4 0"/><path d="M5.52 16h12.96"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    more: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    stethoscope: '<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>',
    bed: '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    asterisk: '<path d="M12 6v12M17.196 9 6.804 15M6.804 9l10.392 6"/>',
    trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/>',
    heartPulse: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
    baby: '<path d="M9 12h.01M15 12h.01M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>',
    siren: '<path d="M7 18v-6a5 5 0 1 1 10 0v6M5 21a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1zM21 12h1M18.5 4.5 18 5M2 12h1M12 2v1M4.93 4.93l.71.71"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
  };
  const svg = (name, size = 16, sw = 2) =>
    `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICON[name] || ""}</svg>`;

  // ---------- Toasts (#adm-toasts must exist) ----------
  function toast(title, body = "", { tone = "success", undo, ms = 5200 } = {}) {
    const el = document.createElement("div");
    el.className = `adm-toast${tone === "info" ? " adm-toast--info" : tone === "danger" ? " adm-toast--danger" : ""}`;
    el.setAttribute("role", "status");
    el.innerHTML = `
      <div class="flex-1 min-w-0">
        <p class="adm-toast-title">${esc(title)}</p>
        ${body ? `<p class="adm-toast-body">${esc(body)}</p>` : ""}
      </div>
      ${undo ? '<button type="button" class="adm-toast-undo">Undo</button>' : ""}
      <button type="button" class="adm-act adm-act--more !w-6 !h-6" aria-label="Dismiss">${svg("x", 14)}</button>`;
    const close = () => el.remove();
    el.lastElementChild.addEventListener("click", close);
    if (undo) $(".adm-toast-undo", el).addEventListener("click", () => { undo(); close(); });
    $("#adm-toasts").appendChild(el);
    setTimeout(close, ms);
  }
  const notBuilt = label => toast(`${label} isn't available yet`, "This screen hasn't been designed. It will open here once it's built.", { tone: "info", ms: 3600 });

  function downloadCsv(filename, header, rows) {
    const cell = v => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [header, ...rows].map(r => r.map(cell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: filename });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---------- Detail drawer (#adm-drawer, #adm-scrim, #drawer-title, #drawer-body) ----------
  let drawerReturn = null;
  function openDrawer(title, fields, note = "Editing and status changes need the admin API, which isn't connected yet.") {
    drawerReturn = document.activeElement;
    const actions = $("#drawer-actions");
    if (actions) { actions.innerHTML = ""; actions.onclick = null; }
    $("#drawer-body").onclick = null;
    $("#drawer-title").textContent = title;
    $("#drawer-body").innerHTML = fields.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("") +
      (note ? `<p class="pt-2 text-xs text-slate-400">${esc(note)}</p>` : "");
    $("#adm-scrim").hidden = false;
    $("#adm-drawer").hidden = false;
    $("[data-close-drawer]").focus();
  }
  function closeDrawer() {
    if ($("#adm-drawer").hidden) return;
    $("#adm-scrim").hidden = true;
    $("#adm-drawer").hidden = true;
    drawerReturn?.focus();
  }
  function bindDrawer() {
    $("#adm-scrim").addEventListener("click", closeDrawer);
    $("[data-close-drawer]").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeDrawer(); });
  }

  // ---------- Dropdown nav menus ([data-menu] > button[aria-controls] + .adm-menu) ----------
  function bindMenus() {
    const menus = $$("[data-menu]").map(wrap => {
      const btn = $("button", wrap);
      const menu = $(".adm-menu", wrap);
      const close = () => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); };
      const open = () => {
        menus.forEach(m => m.close());
        const r = btn.getBoundingClientRect();
        menu.style.top = `${r.bottom + 8}px`;
        menu.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 248))}px`;
        menu.hidden = false;
        btn.setAttribute("aria-expanded", "true");
        $(".adm-menu-item", menu)?.focus();
      };
      btn.addEventListener("click", () => (menu.hidden ? open() : close()));
      menu.addEventListener("keydown", e => {
        const items = $$(".adm-menu-item", menu);
        const i = items.indexOf(document.activeElement);
        if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
        if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
        if (e.key === "Escape") { close(); btn.focus(); }
        if (e.key === "Tab") close();
      });
      return { wrap, close };
    });
    document.addEventListener("click", e => menus.forEach(m => { if (!m.wrap.contains(e.target)) m.close(); }));
    window.addEventListener("resize", () => menus.forEach(m => m.close()));
    $(".adm-nav")?.addEventListener("scroll", () => menus.forEach(m => m.close()));
    return () => menus.forEach(m => m.close());
  }

  function bindUnbuilt() {
    document.addEventListener("click", e => {
      const el = e.target.closest("[data-unbuilt]");
      if (el) notBuilt(el.dataset.unbuilt);
    });
  }

  // =====================================================================
  // Data table: mountTable(container, cfg) → { render(opts), reset(), filtered() }
  //
  // cfg: { search, rows(), searchText(row), columns[], row(row) → <td>s, pageSize, noun,
  //        segment?: { key, options[[v,l]], match?(row,v) }, selects?: [{ key, label, options }],
  //        sort?: { label, options, apply(rows, by) }, tools?() → html, exportCsv?(rows),
  //        empty?: [title, body], rowId?(row), rowClass?(row),
  //        initial?: { segment, selects: { key: value } } }
  // =====================================================================
  function mountTable(container, cfg) {
    const init = cfg.initial || {};
    const st = { page: 1, q: "", segment: init.segment || "", selects: { ...(init.selects || {}) }, sort: cfg.sort ? cfg.sort.options[0][0] : "" };
    let pageRows = [];

    container.innerHTML = `
      <div class="adm-card overflow-hidden">
        <div class="flex flex-wrap items-center gap-3 p-4 sm:p-5">
          <label class="adm-search">
            <span class="sr-only">${esc(cfg.search.replace("…", ""))}</span>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="search" data-t="search" placeholder="${esc(cfg.search)}">
          </label>
          <div class="flex flex-wrap items-center gap-2 ml-auto max-w-full min-w-0" data-t="tools"></div>
        </div>
        <div class="adm-table-wrap" data-t="wrap">
          <table class="adm-table">
            <thead><tr>${cfg.columns.map(c => {
              const col = typeof c === "string" ? { label: c } : c;
              return `<th scope="col" class="${col.num ? "is-num" : ""}">${col.label}</th>`;
            }).join("")}</tr></thead>
            <tbody data-t="body"></tbody>
          </table>
        </div>
        <div class="px-6 py-14 text-center" data-t="empty" hidden>
          <p class="text-sm font-medium text-slate-700" data-t="empty-title"></p>
          <p class="mt-1 text-sm text-slate-500" data-t="empty-body"></p>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-t border-slate-100">
          <p class="text-xs text-slate-500" data-t="count" aria-live="polite"></p>
          <nav class="flex items-center gap-1.5" data-t="pager" aria-label="Pagination"></nav>
        </div>
      </div>`;
    const part = n => $(`[data-t="${n}"]`, container);

    function renderTools() {
      let html = "";
      if (cfg.segment) {
        html += `<div class="adm-segment" role="group" aria-label="Filter">${cfg.segment.options.map(([v, l]) =>
          `<button type="button" data-seg="${esc(v)}" aria-pressed="${v === st.segment}">${esc(l)}</button>`).join("")}</div>`;
      }
      (cfg.selects || []).forEach((s, i) => {
        html += `<label class="sr-only" for="${container.id}-sel-${i}">${esc(s.label)}</label>
          <select id="${container.id}-sel-${i}" class="adm-select" data-select="${s.key}">${s.options.map(([v, l]) =>
            `<option value="${esc(v)}" ${st.selects[s.key] === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
      });
      if (cfg.sort) {
        html += `<label class="sr-only" for="${container.id}-sort">${esc(cfg.sort.label)}</label>
          <select id="${container.id}-sort" class="adm-select" data-sort>${cfg.sort.options.map(([v, l]) =>
            `<option value="${v}" ${st.sort === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
      }
      if (cfg.exportCsv) html += `<button type="button" class="adm-btn-outline !px-2.5" data-export aria-label="Export as CSV" title="Export as CSV">${svg("download", 16)}</button>`;
      if (cfg.tools) html += cfg.tools();
      part("tools").innerHTML = html;
    }

    function filtered() {
      const q = st.q.trim().toLowerCase();
      let rows = cfg.rows().filter(r => !q || cfg.searchText(r).toLowerCase().includes(q));
      if (cfg.segment && st.segment) rows = rows.filter(r => (cfg.segment.match ? cfg.segment.match(r, st.segment) : r[cfg.segment.key] === st.segment));
      Object.entries(st.selects).forEach(([k, v]) => {
        if (!v) return;
        const sel = (cfg.selects || []).find(s => s.key === k);
        rows = rows.filter(r => (sel?.match ? sel.match(r, v) : r[k] === v));
      });
      if (cfg.sort) rows = cfg.sort.apply(rows, st.sort);
      return rows;
    }

    function render({ flashId, tools = false } = {}) {
      if (tools) renderTools();
      const rows = filtered();
      const pages = Math.max(1, Math.ceil(rows.length / cfg.pageSize));
      st.page = Math.min(st.page, pages);
      const start = (st.page - 1) * cfg.pageSize;
      pageRows = rows.slice(start, start + cfg.pageSize);
      part("body").innerHTML = pageRows.map((r, i) => {
        const id = cfg.rowId ? cfg.rowId(r) : "";
        const cls = [flashId && id === flashId ? "adm-row-new" : "", cfg.rowClass ? cfg.rowClass(r) : ""].filter(Boolean).join(" ");
        return `<tr data-i="${i}" ${cls ? `class="${cls}"` : ""}>${cfg.row(r)}</tr>`;
      }).join("");

      const empty = rows.length === 0;
      part("empty").hidden = !empty;
      part("wrap").hidden = empty;
      if (empty) {
        // A search or dropdown filter means "no matches"; a segment tab alone (e.g. Unread) means genuinely empty.
        const filteredView = st.q || Object.values(st.selects).some(Boolean);
        const [t, b] = filteredView ? ["No matches", "Try a different search term or clear the filters."] : (cfg.empty || ["Nothing here yet", ""]);
        part("empty-title").textContent = t;
        part("empty-body").textContent = b;
      }
      part("count").textContent = empty ? "" : `Showing ${start + 1} to ${start + pageRows.length} of ${rows.length} ${cfg.noun}`;
      renderPager(pages);
      cfg.onRender?.(rows, { ...st, selects: { ...st.selects } });
    }

    /** Set filters from outside the table (stat cards, charts, insight actions). */
    function set(opts = {}) {
      if ("q" in opts) { st.q = opts.q; part("search").value = opts.q; }
      if ("segment" in opts) st.segment = opts.segment;
      if (opts.selects) Object.assign(st.selects, opts.selects);
      if ("sort" in opts) st.sort = opts.sort;
      st.page = 1;
      renderTools();
      render();
    }

    function renderPager(pages) {
      const p = st.page;
      if (pages <= 1) { part("pager").innerHTML = ""; return; }
      const nums = [];
      for (let i = 1; i <= pages; i++) {
        if (i === 1 || i === pages || Math.abs(i - p) <= 1) nums.push(i);
        else if (nums[nums.length - 1] !== "…") nums.push("…");
      }
      part("pager").innerHTML = `
        <button type="button" class="adm-page" data-page="${p - 1}" ${p === 1 ? "disabled" : ""}>Previous</button>
        ${nums.map(n => n === "…" ? '<span class="px-1 text-slate-400" aria-hidden="true">…</span>'
          : `<button type="button" class="adm-page" data-page="${n}" ${n === p ? 'aria-current="page"' : ""} aria-label="Page ${n}">${n}</button>`).join("")}
        <button type="button" class="adm-page" data-page="${p + 1}" ${p === pages ? "disabled" : ""}>Next</button>`;
    }

    part("search").addEventListener("input", e => { st.q = e.target.value; st.page = 1; render(); });
    part("tools").addEventListener("click", e => {
      const seg = e.target.closest("[data-seg]");
      if (seg) {
        st.segment = seg.dataset.seg; st.page = 1;
        $$("[data-seg]", part("tools")).forEach(b => b.setAttribute("aria-pressed", String(b === seg)));
        render();
      }
      if (e.target.closest("[data-export]")) {
        const rows = filtered();
        if (cfg.exportCsv(rows) !== false) toast("Export ready", `${rows.length} rows exported as CSV.`, { ms: 3000 });
      }
    });
    part("tools").addEventListener("change", e => {
      if (e.target.dataset.select) { st.selects[e.target.dataset.select] = e.target.value; st.page = 1; render(); }
      if (e.target.hasAttribute("data-sort")) { st.sort = e.target.value; st.page = 1; render(); }
    });
    part("pager").addEventListener("click", e => {
      const b = e.target.closest("[data-page]");
      if (!b || b.disabled) return;
      st.page = Number(b.dataset.page);
      render();
      container.scrollIntoView({ block: "start", behavior: "smooth" });
    });

    renderTools();
    render();

    return {
      render,
      filtered,
      set,
      state: () => ({ ...st, selects: { ...st.selects } }),
      /** Row object for an element inside the table body. */
      rowFor: el => pageRows[Number(el.closest("tr")?.dataset.i)],
      body: part("body"),
      search: part("search"),
    };
  }

  window.AdminUI = {
    $, $$, fmt, esc, initials, svg, ICON, toast, notBuilt, downloadCsv,
    openDrawer, closeDrawer, bindDrawer, bindMenus, bindUnbuilt, mountTable,
  };
})();
