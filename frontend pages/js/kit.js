/**
 * Prevntiv — analytics & interaction kit shared by the portals (doctor, hospital, lab, admin).
 * Load after js/admin-ui.js. Styles in css/kit.css. No dependencies.
 *
 *   Kit.stat(cfg)                    KPI card HTML (value, delta, sparkline, click-through)
 *   Kit.spark(values, opts)          inline SVG sparkline
 *   Kit.ring(pct, opts)              progress ring HTML
 *   Kit.line(el, cfg)                interactive line / area chart (hover crosshair + tooltip)
 *   Kit.bars(el, cfg)                interactive grouped or stacked bar chart (hover, click)
 *   Kit.donut(el, cfg)               interactive donut with legend (hover, click)
 *   Kit.hbars(items, opts)           horizontal comparison bars HTML
 *   Kit.insight(el, cfg)             "Prevntiv SI" insight panel with actionable cards and chips
 *   Kit.modal(cfg) / Kit.form(cfg)   modal dialog / validated form modal with loading state
 *   Kit.panel(title, html)           rich detail drawer (uses #adm-drawer)
 *   Kit.notifications(btn, cfg)      notification popover with unread badge
 *   Kit.help(btn, cfg)               searchable help popover with shortcuts
 *   Kit.settings(el, cfg)            settings list (toggles / selects) persisted in localStorage
 *   Kit.palette(cfg)                 ⌘K / Ctrl+K command palette, mounted into the header
 *   Kit.prefs                        localStorage-backed preferences
 */
(() => {
  "use strict";

  const U = window.AdminUI;
  const { $, $$, esc, svg, fmt } = U;

  // Extra icons used by the kit and the portals.
  Object.assign(U.ICON, {
    sparkle: '<path d="M12 3l1.9 5.8L20 10.7l-5.1 3.7L16.8 21 12 17.3 7.2 21l1.9-6.6L4 10.7l6.1-1.9z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    video: '<path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
    phoneOff: '<path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><path d="M22 2 2 22"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    rupee: '<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    trendDown: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/>',
    userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  });

  const GREEN = "#029C6B";
  const round = (n, d = 0) => { const f = 10 ** d; return Math.round(n * f) / f; };
  const compact = n => (Math.abs(n) >= 1e7 ? `${round(n / 1e7, 1)}Cr` : Math.abs(n) >= 1e5 ? `${round(n / 1e5, 1)}L` : Math.abs(n) >= 1e3 ? `${round(n / 1e3, 1)}k` : `${round(n, 1)}`);

  // =====================================================================
  // Preferences (localStorage)
  // =====================================================================
  const prefs = {
    get(key, fallback) { try { const v = localStorage.getItem(`prevntiv:${key}`); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(`prevntiv:${key}`, JSON.stringify(value)); } catch { /* private mode */ } },
  };
  if (prefs.get("account.compact", false)) document.body.classList.add("kit-compact");

  // =====================================================================
  // Small visuals
  // =====================================================================
  function spark(values, { w = 92, h = 30, color = GREEN, fill = true } = {}) {
    if (!values || values.length < 2) return "";
    const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
    const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)]);
    const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
    const id = `sg${Math.random().toString(36).slice(2, 8)}`;
    return `<svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">
      ${fill ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${d}L${w},${h}L0,${h}Z" fill="url(#${id})"/>` : ""}
      <path d="${d}" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="2.6" fill="${color}"/></svg>`;
  }

  function delta(d) {
    if (!d) return "";
    const dir = d.dir || (d.value > 0 ? "up" : d.value < 0 ? "down" : "flat");
    // tone: whether the direction is good. Default: up is good.
    const good = d.good ?? (dir === "up");
    const tone = dir === "flat" ? "flat" : good ? "up" : "down";
    const arrow = dir === "up" ? "▲" : dir === "down" ? "▼" : "•";
    return `<span class="kit-delta kit-delta--${tone}" title="${esc(d.title || "")}">${arrow} ${esc(d.label ?? `${Math.abs(d.value)}%`)}</span>`;
  }

  /** KPI card. cfg: { label, value, unit, sub, delta, spark, sparkColor, icon, iconTone, href, action, tone: "alert"|"hero", attrs, pressed } */
  function stat(c) {
    const tag = c.href ? "a" : c.action ? "button" : "article";
    const attrs = [
      c.href ? `href="${esc(c.href)}"` : "",
      c.action ? `type="button" data-stat="${esc(c.action)}"` : "",
      c.pressed !== undefined ? `aria-pressed="${c.pressed}"` : "",
      c.attrs || "",
    ].join(" ");
    const go = c.href || c.action;
    return `<${tag} class="kit-stat ${c.tone ? `kit-stat--${c.tone}` : ""}" ${attrs}>
      <span class="kit-stat-top">
        <span class="kit-stat-label">${c.icon ? `<span class="kit-stat-icon ${c.iconTone ? `tone-${c.iconTone}` : "tone-green"}">${svg(c.icon, 13, 2)}</span>` : ""}${esc(c.label)}</span>
        ${delta(c.delta)}
      </span>
      <span class="kit-stat-value">${c.value}${c.unit ? `<small>${esc(c.unit)}</small>` : ""}</span>
      <span class="kit-stat-foot">
        <span class="kit-stat-sub">${c.sub || ""}</span>
        ${c.spark ? spark(c.spark, { color: c.sparkColor || (c.tone === "hero" ? "#FFFFFF" : c.tone === "alert" ? "#DC2626" : GREEN) }) : go ? `<span class="kit-stat-go">${svg("arrowRight", 15)}</span>` : ""}
      </span>
    </${tag}>`;
  }

  function ring(pct, { size = 64, stroke = 7, color = GREEN, track = "#E2E8F0", label, font = 15 } = {}) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    const p = Math.max(0, Math.min(100, pct));
    return `<span class="kit-ring" style="width:${size}px;height:${size}px" role="img" aria-label="${Math.round(p)}%">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p / 100)}"/></svg>
      <span style="font-size:${font}px">${label ?? `${Math.round(p)}%`}</span></span>`;
  }

  /** Horizontal comparison bars. items: [{ label, value, color?, parts?: [{value,color,label}], id? }] */
  function hbars(items, { max, format = v => fmt(v), clickable = false, attr = "data-hbar" } = {}) {
    const top = max ?? Math.max(...items.map(i => i.parts ? i.parts.reduce((s, p) => s + p.value, 0) : i.value), 1);
    return `<div class="kit-hbar">${items.map(i => {
      const total = i.parts ? i.parts.reduce((s, p) => s + p.value, 0) : i.value;
      const fills = i.parts
        ? i.parts.map(p => `<i style="width:${(p.value / top) * 100}%;background:${p.color}" title="${esc(p.label)}: ${format(p.value)}"></i>`).join("")
        : `<i style="width:${(i.value / top) * 100}%;background:${i.color || GREEN}"></i>`;
      const tag = clickable ? "button" : "div";
      return `<${tag} ${clickable ? `type="button" ${attr}="${esc(i.id ?? i.label)}"` : ""} class="kit-hbar-row"><span title="${esc(i.label)}">${esc(i.label)}</span><span class="kit-hbar-track">${fills}</span><em>${i.display ?? format(total)}</em></${tag}>`;
    }).join("")}</div>`;
  }

  // =====================================================================
  // Charts (SVG, responsive: re-render on container resize)
  // =====================================================================
  const charts = new Map();
  const ro = "ResizeObserver" in window ? new ResizeObserver(entries => {
    entries.forEach(e => { const c = charts.get(e.target); if (c && Math.abs(c.w - e.contentRect.width) > 4) c.draw(); });
  }) : null;

  function mountChart(el, draw) {
    el.classList.add("kit-chart");
    const entry = { w: 0, draw: () => { entry.w = el.clientWidth; draw(entry.w || 600); } };
    charts.set(el, entry);
    ro?.observe(el);
    entry.draw();
    return entry;
  }

  function tipHTML(title, rows) {
    return `<b>${esc(title)}</b>${rows.map(r => `<div><i style="background:${r.color}"></i>${esc(r.name)}: <strong>${esc(r.value)}</strong></div>`).join("")}`;
  }

  function niceMax(v) {
    if (v <= 0) return 1;
    const e = 10 ** Math.floor(Math.log10(v));
    const n = v / e;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * e;
  }

  /**
   * Line / area chart.
   * cfg: { labels[], series: [{ name, color, values[], dashed?, area? }], height, format(v), min?, max?, ariaLabel }
   */
  function line(el, cfg) {
    return mountChart(el, w => {
      const h = cfg.height || 220, padL = 40, padR = 12, padT = 14, padB = 26;
      const all = cfg.series.flatMap(s => s.values.filter(v => v != null));
      const lo = cfg.min ?? Math.min(0, ...all);
      const hi = cfg.max ?? niceMax(Math.max(...all) * 1.08);
      const n = cfg.labels.length;
      const x = i => padL + (n === 1 ? (w - padL - padR) / 2 : (i / (n - 1)) * (w - padL - padR));
      const y = v => padT + (1 - (v - lo) / (hi - lo || 1)) * (h - padT - padB);
      const fmtV = cfg.format || (v => fmt(v));
      const grid = [0, .25, .5, .75, 1].map(t => {
        const v = lo + (hi - lo) * t;
        return `<line class="kit-grid" x1="${padL}" x2="${w - padR}" y1="${y(v)}" y2="${y(v)}"/><text class="kit-axis" x="${padL - 8}" y="${y(v) + 3.5}" text-anchor="end">${esc(cfg.axisFormat ? cfg.axisFormat(v) : compact(v))}</text>`;
      }).join("");
      const step = Math.ceil(n / Math.max(2, Math.floor((w - padL) / 64)));
      const xl = cfg.labels.map((l, i) => (i % step === 0 || i === n - 1) ? `<text class="kit-axis" x="${x(i)}" y="${h - 6}" text-anchor="middle">${esc(l)}</text>` : "").join("");
      const paths = cfg.series.map((s, si) => {
        const pts = s.values.map((v, i) => (v == null ? null : [x(i), y(v)]));
        const segs = pts.filter(Boolean);
        const d = segs.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
        const gid = `lg${si}${Math.random().toString(36).slice(2, 7)}`;
        const area = s.area !== false && !s.dashed && segs.length
          ? `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".18"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient></defs><path d="${d}L${segs[segs.length - 1][0]},${y(lo)}L${segs[0][0]},${y(lo)}Z" fill="url(#${gid})"/>`
          : "";
        return `${area}<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${s.dashed ? 'stroke-dasharray="5 5"' : ""}/>`;
      }).join("");
      const hits = cfg.labels.map((_, i) => {
        const x0 = i === 0 ? padL : (x(i - 1) + x(i)) / 2, x1 = i === n - 1 ? w - padR : (x(i) + x(i + 1)) / 2;
        return `<rect class="kit-hit" data-i="${i}" x="${x0}" y="${padT}" width="${Math.max(1, x1 - x0)}" height="${h - padT - padB}"/>`;
      }).join("");
      el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(cfg.ariaLabel || "Chart")}">${grid}${xl}${paths}
        <line class="kit-cross" y1="${padT}" y2="${h - padB}" x1="-10" x2="-10"/>${cfg.series.map((s, si) => `<circle data-dot="${si}" r="4.5" fill="#fff" stroke="${s.color}" stroke-width="2.4" cx="-10" cy="-10"/>`).join("")}${hits}</svg><div class="kit-tip" hidden></div>`;
      const tip = $(".kit-tip", el), cross = $(".kit-cross", el);
      $$(".kit-hit", el).forEach(r => {
        r.addEventListener("mouseenter", () => {
          const i = +r.dataset.i;
          cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i));
          cfg.series.forEach((s, si) => { const dot = $(`[data-dot="${si}"]`, el); const v = s.values[i]; dot.setAttribute("cx", v == null ? -10 : x(i)); dot.setAttribute("cy", v == null ? -10 : y(v)); });
          tip.innerHTML = tipHTML(cfg.labels[i], cfg.series.filter(s => s.values[i] != null).map(s => ({ name: s.name, color: s.color, value: (s.format || fmtV)(s.values[i]) })));
          tip.hidden = false;
          const top = Math.min(...cfg.series.map(s => (s.values[i] == null ? h : y(s.values[i]))));
          tip.style.left = `${Math.min(Math.max(x(i), 70), w - 70)}px`;
          tip.style.top = `${top}px`;
        });
      });
      $("svg", el).addEventListener("mouseleave", () => { tip.hidden = true; cross.setAttribute("x1", -10); cross.setAttribute("x2", -10); $$("[data-dot]", el).forEach(d => d.setAttribute("cx", -10)); });
    });
  }

  /**
   * Bar chart.
   * cfg: { labels[], series: [{ name, color, values[] }], stacked, height, format(v), onClick(i), highlight?: i, ariaLabel }
   */
  function bars(el, cfg) {
    return mountChart(el, w => {
      const h = cfg.height || 220, padL = 40, padR = 8, padT = 14, padB = 26;
      const n = cfg.labels.length, S = cfg.series.length;
      const totals = cfg.labels.map((_, i) => cfg.stacked ? cfg.series.reduce((s, se) => s + (se.values[i] || 0), 0) : Math.max(...cfg.series.map(se => se.values[i] || 0)));
      const hi = cfg.max ?? niceMax(Math.max(...totals) * 1.08);
      const y = v => padT + (1 - v / hi) * (h - padT - padB);
      const band = (w - padL - padR) / n;
      const groupW = Math.min(band * .68, cfg.stacked ? 44 : 22 * S + 4 * (S - 1));
      const barW = cfg.stacked ? groupW : (groupW - 4 * (S - 1)) / S;
      const fmtV = cfg.format || (v => fmt(v));
      const grid = [0, .25, .5, .75, 1].map(t => {
        const v = hi * t;
        return `<line class="kit-grid" x1="${padL}" x2="${w - padR}" y1="${y(v)}" y2="${y(v)}"/><text class="kit-axis" x="${padL - 8}" y="${y(v) + 3.5}" text-anchor="end">${esc(cfg.axisFormat ? cfg.axisFormat(v) : compact(v))}</text>`;
      }).join("");
      const step = Math.ceil(n / Math.max(2, Math.floor((w - padL) / 44)));
      let rects = "";
      cfg.labels.forEach((l, i) => {
        const gx = padL + band * i + (band - groupW) / 2;
        let acc = 0;
        let parts = "";
        cfg.series.forEach((s, si) => {
          const v = s.values[i] || 0;
          if (!v) return;
          const bx = cfg.stacked ? gx : gx + si * (barW + 4);
          const y1 = cfg.stacked ? y(acc + v) : y(v), y0 = cfg.stacked ? y(acc) : y(0);
          const isTop = cfg.stacked ? si === cfg.series.length - 1 || cfg.series.slice(si + 1).every(z => !(z.values[i] || 0)) : true;
          const r = Math.min(6, barW / 2, (y0 - y1));
          const hgt = Math.max(0, y0 - y1);
          parts += isTop && r > 0
            ? `<path d="M${bx},${y0}V${y1 + r}Q${bx},${y1} ${bx + r},${y1}H${bx + barW - r}Q${bx + barW},${y1} ${bx + barW},${y1 + r}V${y0}Z" fill="${s.color}"/>`
            : `<rect x="${bx}" y="${y1}" width="${barW}" height="${hgt}" fill="${s.color}"/>`;
          acc += v;
        });
        rects += `<g class="kit-bar ${cfg.highlight === i ? "is-on" : ""}" data-i="${i}" tabindex="0" role="img" aria-label="${esc(l)}: ${cfg.series.map(s => `${s.name} ${fmtV(s.values[i] || 0)}`).join(", ")}">
          <rect x="${padL + band * i}" y="${padT}" width="${band}" height="${h - padT - padB}" fill="transparent"/>${parts}</g>`;
        if (i % step === 0 || i === n - 1) rects += `<text class="kit-axis" x="${padL + band * i + band / 2}" y="${h - 6}" text-anchor="middle" ${cfg.highlight === i ? 'style="fill:#0F172A;font-weight:800"' : ""}>${esc(l)}</text>`;
      });
      el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(cfg.ariaLabel || "Bar chart")}">${grid}${rects}</svg><div class="kit-tip" hidden></div>`;
      const tip = $(".kit-tip", el);
      $$(".kit-bar", el).forEach(g => {
        const i = +g.dataset.i;
        const show = () => {
          el.classList.add("is-hovering");
          $$(".kit-bar", el).forEach(o => o.classList.toggle("is-on", o === g));
          tip.innerHTML = tipHTML(cfg.labels[i], cfg.series.map(s => ({ name: s.name, color: s.color, value: fmtV(s.values[i] || 0) })).concat(cfg.stacked && S > 1 ? [{ name: "Total", color: "transparent", value: fmtV(totals[i]) }] : []));
          tip.hidden = false;
          tip.style.left = `${Math.min(Math.max(padL + band * i + band / 2, 70), w - 70)}px`;
          tip.style.top = `${y(totals[i])}px`;
        };
        const hide = () => { el.classList.remove("is-hovering"); tip.hidden = true; $$(".kit-bar", el).forEach(o => o.classList.toggle("is-on", cfg.highlight === +o.dataset.i)); };
        g.addEventListener("mouseenter", show); g.addEventListener("focus", show);
        g.addEventListener("mouseleave", hide); g.addEventListener("blur", hide);
        if (cfg.onClick) {
          g.style.cursor = "pointer";
          g.addEventListener("click", () => cfg.onClick(i));
          g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cfg.onClick(i); } });
        }
      });
    });
  }

  /** Donut. cfg: { items: [{ label, value, color, id? }], size, thickness, centerLabel, centerValue, format, onClick(item) } */
  function donut(el, cfg) {
    const size = cfg.size || 168, th = cfg.thickness || 18, r = (size - th) / 2 - 4, c = 2 * Math.PI * r;
    const total = cfg.items.reduce((s, i) => s + i.value, 0) || 1;
    const fmtV = cfg.format || (v => fmt(v));
    let off = 0;
    const segs = cfg.items.map((it, k) => {
      const len = (it.value / total) * c;
      const s = `<circle class="seg" data-k="${k}" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${it.color}" stroke-width="${th}" stroke-dasharray="${Math.max(len - 2, 0.01)} ${c}" stroke-dashoffset="${-off}"><title>${esc(it.label)}: ${fmtV(it.value)} (${Math.round((it.value / total) * 100)}%)</title></circle>`;
      off += len;
      return s;
    }).join("");
    el.classList.add("kit-donut");
    el.innerHTML = `
      <div class="relative shrink-0" style="width:${size}px;height:${size}px">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)" role="img" aria-label="${esc(cfg.ariaLabel || cfg.items.map(i => `${i.label} ${fmtV(i.value)}`).join(", "))}">
          <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#F1F5F9" stroke-width="${th}"/>${segs}</svg>
        <div class="kit-donut-center"><div><b data-dc-value>${esc(cfg.centerValue ?? fmtV(total))}</b><span data-dc-label>${esc(cfg.centerLabel || "Total")}</span></div></div>
      </div>
      <div class="kit-donut-legend">${cfg.items.map((it, k) => `<button type="button" data-k="${k}"><i style="background:${it.color}"></i>${esc(it.label)}<em>${fmtV(it.value)}</em><span class="text-[11px] text-slate-400 w-9 text-right tabular-nums">${Math.round((it.value / total) * 100)}%</span></button>`).join("")}</div>`;
    const setOn = k => {
      el.classList.toggle("is-hovering", k != null);
      $$("[data-k]", el).forEach(n => n.classList.toggle("is-on", k != null && +n.dataset.k === k));
      $("[data-dc-value]", el).textContent = k == null ? (cfg.centerValue ?? fmtV(total)) : `${Math.round((cfg.items[k].value / total) * 100)}%`;
      $("[data-dc-label]", el).textContent = k == null ? (cfg.centerLabel || "Total") : cfg.items[k].label;
      $$("circle.seg", el).forEach(s => s.setAttribute("stroke-width", k != null && +s.dataset.k === k ? th + 5 : th));
    };
    $$("[data-k]", el).forEach(n => {
      const k = +n.dataset.k;
      n.addEventListener("mouseenter", () => setOn(k));
      n.addEventListener("mouseleave", () => setOn(null));
      n.addEventListener("focus", () => setOn(k));
      n.addEventListener("blur", () => setOn(null));
      if (cfg.onClick) n.addEventListener("click", () => cfg.onClick(cfg.items[k]));
    });
  }

  /** Segmented control wiring: el contains buttons[data-seg]; calls onChange(value). */
  function segmented(el, onChange) {
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-seg]");
      if (!b) return;
      $$("[data-seg]", el).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      onChange(b.dataset.seg);
    });
  }
  const segHTML = (opts, value, label = "Range") =>
    `<div class="adm-segment" role="group" aria-label="${esc(label)}">${opts.map(([v, l]) => `<button type="button" data-seg="${esc(v)}" aria-pressed="${v === value}">${esc(l)}</button>`).join("")}</div>`;

  // =====================================================================
  // SI insight panel
  // =====================================================================
  /**
   * cfg: { title, subtitle, summary (html), cards: [{ tag, tone, title, body, action: { label, href | run } }],
   *        chips: [{ label, href | run }], storeKey }
   */
  function insight(el, cfg) {
    const key = `si.${cfg.storeKey || "default"}.collapsed`;
    const collapsed = prefs.get(key, false);
    el.innerHTML = `<section class="kit-si" data-collapsed="${collapsed}" aria-label="${esc(cfg.title)}">
      <div class="kit-si-head">
        <div class="kit-si-brand">
          <span class="kit-si-logo">${svg("sparkle", 17, 2)}</span>
          <div><p class="kit-si-title">${esc(cfg.title)} <span class="kit-badge kit-badge--mint align-middle ml-1">Auto-summary</span></p><p class="kit-si-sub">${esc(cfg.subtitle || "")}</p></div>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="adm-btn-outline adm-btn-sm" data-si-refresh>${svg("refresh", 13)} Refresh</button>
          <button type="button" class="kit-si-collapse adm-btn-outline adm-btn-sm" data-si-toggle aria-expanded="${!collapsed}">${collapsed ? "Show insights" : "Hide"}</button>
        </div>
      </div>
      <div class="kit-si-body">
        <p class="kit-si-summary">${cfg.summary}</p>
        ${cfg.cards?.length ? `<div class="kit-si-cards">${cfg.cards.map((c, i) => `
          <article class="kit-si-card">
            <div class="kit-si-card-top"><h3>${esc(c.title)}</h3>${c.tag ? `<span class="kit-badge kit-badge--${c.tone || "mint"}">${esc(c.tag)}</span>` : ""}</div>
            <p>${c.body}</p>
            ${c.action ? (c.action.href
              ? `<a class="kit-si-act" href="${esc(c.action.href)}">${esc(c.action.label)} ${svg("arrowRight", 12, 2.4)}</a>`
              : `<button type="button" class="kit-si-act" data-si-card="${i}">${esc(c.action.label)} ${svg("arrowRight", 12, 2.4)}</button>`) : ""}
          </article>`).join("")}</div>` : ""}
        ${cfg.chips?.length ? `<div class="kit-si-foot"><span class="kit-micro mr-1">Ask SI</span>${cfg.chips.map((c, i) => c.href
          ? `<a class="kit-chip" href="${esc(c.href)}">${svg("sparkle", 12)}${esc(c.label)}</a>`
          : `<button type="button" class="kit-chip" data-si-chip="${i}">${svg("sparkle", 12)}${esc(c.label)}</button>`).join("")}</div>` : ""}
      </div>
    </section>`;
    const root = $(".kit-si", el);
    $("[data-si-toggle]", el).addEventListener("click", e => {
      const now = root.dataset.collapsed !== "true";
      root.dataset.collapsed = String(now);
      e.currentTarget.textContent = now ? "Show insights" : "Hide";
      e.currentTarget.setAttribute("aria-expanded", String(!now));
      prefs.set(key, now);
    });
    $("[data-si-refresh]", el).addEventListener("click", e => {
      const b = e.currentTarget;
      b.classList.add("is-loading");
      setTimeout(() => {
        b.classList.remove("is-loading");
        root.classList.add("kit-shimmer");
        setTimeout(() => root.classList.remove("kit-shimmer"), 1000);
        (cfg.onRefresh || (() => U.toast("Insights refreshed", "Synthesised from the latest data on this page.", { ms: 2600 })))();
      }, 650);
    });
    el.onclick = e => {
      const card = e.target.closest("[data-si-card]");
      if (card) cfg.cards[+card.dataset.siCard].action.run();
      const chip = e.target.closest("[data-si-chip]");
      if (chip) cfg.chips[+chip.dataset.siChip].run();
    };
  }

  // =====================================================================
  // Modal + validated form modal
  // =====================================================================
  let modalStack = [];
  function modal({ title, subtitle, icon = "plus", body, foot, wide = false, onClose, label } = {}) {
    const ret = document.activeElement;
    const scrim = document.createElement("div");
    scrim.className = "kit-scrim";
    scrim.innerHTML = `<div class="kit-modal ${wide ? "kit-modal--wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(label || title)}">
      ${title ? `<div class="kit-modal-head"><span class="kit-modal-icon">${svg(icon, 18, 2)}</span><div class="flex-1 min-w-0"><h2>${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>
        <button type="button" class="adm-icon-btn -mr-2 -mt-1" data-modal-close aria-label="Close">${svg("x", 18)}</button></div>` : ""}
      <div class="kit-modal-body">${body || ""}</div>
      ${foot ? `<div class="kit-modal-foot">${foot}</div>` : ""}
    </div>`;
    document.body.appendChild(scrim);
    document.body.style.overflow = "hidden";
    const box = $(".kit-modal", scrim);
    const close = () => {
      if (!scrim.isConnected) return;
      scrim.remove();
      modalStack = modalStack.filter(m => m !== api);
      if (!modalStack.length) document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey, true);
      onClose?.();
      ret?.focus?.();
    };
    const onKey = e => {
      if (modalStack[modalStack.length - 1] !== api) return;
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      if (e.key === "Tab") {
        const f = $$('button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', box).filter(n => n.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey, true);
    scrim.addEventListener("mousedown", e => { if (e.target === scrim) close(); });
    $$("[data-modal-close]", scrim).forEach(b => b.addEventListener("click", close));
    const api = { el: box, scrim, close };
    modalStack.push(api);
    setTimeout(() => ($("input:not([type=hidden]):not([readonly]), select, textarea", box) || $("button", box))?.focus(), 30);
    return api;
  }

  /**
   * Form modal.
   * fields: [{ name, label, type: text|email|tel|number|date|select|textarea|toggle, options: [[v,l]] | [v],
   *            required, value, placeholder, hint, full, min, max, pattern, patternMsg }]
   * validate(values) → { name: message }, onSubmit(values, api) → void | false (keep open)
   */
  function form({ title, subtitle, icon, fields, submitLabel = "Save", validate, onSubmit, wide, note, onChange }) {
    const f = fields;
    const control = fl => {
      const id = `kf-${fl.name}`;
      const req = fl.required ? 'aria-required="true"' : "";
      const describe = `aria-describedby="${id}-err${fl.hint ? ` ${id}-hint` : ""}"`;
      if (fl.type === "select") return `<select id="${id}" name="${fl.name}" class="adm-field adm-select !w-full" ${req} ${describe}>${fl.placeholder ? `<option value="">${esc(fl.placeholder)}</option>` : ""}${(fl.options || []).map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(fl.value ?? "") === String(v) ? "selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`;
      if (fl.type === "textarea") return `<textarea id="${id}" name="${fl.name}" rows="${fl.rows || 3}" class="adm-field !h-auto py-2.5" placeholder="${esc(fl.placeholder || "")}" ${req} ${describe}>${esc(fl.value ?? "")}</textarea>`;
      if (fl.type === "toggle") return `<label class="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-3 cursor-pointer"><span class="text-[13px] text-slate-700">${esc(fl.text || fl.label)}</span><span class="kit-toggle"><input type="checkbox" id="${id}" name="${fl.name}" ${fl.value ? "checked" : ""}><span></span></span></label>`;
      return `<input id="${id}" name="${fl.name}" type="${fl.type || "text"}" class="adm-field" value="${esc(fl.value ?? "")}" placeholder="${esc(fl.placeholder || "")}" ${fl.min != null ? `min="${fl.min}"` : ""} ${fl.max != null ? `max="${fl.max}"` : ""} ${fl.type === "number" ? 'inputmode="numeric"' : ""} autocomplete="off" ${req} ${describe}>`;
    };
    const body = `<form class="kit-form" novalidate id="kit-form">
      ${f.map(fl => `<div class="${fl.full || fl.type === "textarea" ? "is-full" : ""}" data-field="${fl.name}">
        ${fl.type === "toggle" ? "" : `<label class="adm-field-label" for="kf-${fl.name}">${esc(fl.label)}${fl.required ? ' <span class="text-red-600">*</span>' : ""}</label>`}
        ${control(fl)}
        ${fl.hint ? `<p class="adm-field-hint" id="kf-${fl.name}-hint">${fl.hint}</p>` : ""}
        <p class="adm-field-error" id="kf-${fl.name}-err" role="alert"></p>
      </div>`).join("")}
      ${note ? `<p class="is-full text-[11.5px] text-slate-500 rounded-lg bg-slate-50 px-3 py-2">${note}</p>` : ""}
    </form>`;
    const m = modal({
      title, subtitle, icon, wide, body,
      foot: `<button type="button" class="adm-btn-outline" data-modal-close>Cancel</button><button type="submit" form="kit-form" class="adm-btn-primary" data-submit>${esc(submitLabel)}</button>`,
    });
    const formEl = $("#kit-form", m.el);
    const values = () => Object.fromEntries(f.map(fl => {
      const el = $(`[name="${fl.name}"]`, formEl);
      return [fl.name, fl.type === "toggle" ? el.checked : el.value.trim()];
    }));
    const setErr = (name, msg) => {
      const el = $(`[name="${name}"]`, formEl), er = $(`#kf-${name}-err`, formEl);
      if (er) er.textContent = msg || "";
      if (el) { if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); }
    };
    formEl.addEventListener("input", e => {
      if (e.target.name) setErr(e.target.name, "");
      onChange?.(values(), { el: formEl, setErr, field: e.target.name });
    });
    formEl.addEventListener("change", e => onChange?.(values(), { el: formEl, setErr, field: e.target.name }));
    formEl.addEventListener("submit", e => {
      e.preventDefault();
      const v = values();
      const errs = {};
      f.forEach(fl => {
        if (fl.required && (v[fl.name] === "" || v[fl.name] == null)) errs[fl.name] = `${fl.label} is required.`;
        else if (fl.pattern && v[fl.name] && !fl.pattern.test(v[fl.name])) errs[fl.name] = fl.patternMsg || `Check ${fl.label.toLowerCase()}.`;
        else if (fl.type === "email" && v[fl.name] && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v[fl.name])) errs[fl.name] = "Enter a valid email address.";
        else if (fl.type === "number" && v[fl.name] !== "" && ((fl.min != null && +v[fl.name] < fl.min) || (fl.max != null && +v[fl.name] > fl.max))) errs[fl.name] = `Enter a number from ${fl.min} to ${fl.max}.`;
      });
      Object.assign(errs, Object.fromEntries(Object.entries(validate?.(v) || {}).filter(([k, msg]) => msg && !errs[k])));
      f.forEach(fl => setErr(fl.name, errs[fl.name]));
      const first = f.find(fl => errs[fl.name]);
      if (first) { $(`[name="${first.name}"]`, formEl).focus(); return; }
      const btn = $("[data-submit]", m.el);
      btn.classList.add("is-loading");
      btn.disabled = true;
      setTimeout(() => {
        btn.classList.remove("is-loading");
        btn.disabled = false;
        if (onSubmit(v, m) !== false) m.close();
      }, 550);
    });
    onChange?.(values(), { el: formEl, setErr, field: null });
    return m;
  }

  // =====================================================================
  // Rich drawer (reuses #adm-drawer from the page)
  // =====================================================================
  let panelReturn = null;
  function panel(title, html, actions = "") {
    panelReturn = document.activeElement;
    $("#drawer-body").onclick = null;
    if ($("#drawer-actions")) $("#drawer-actions").onclick = null;
    $("#drawer-title").textContent = title;
    $("#drawer-body").innerHTML = `<div class="kit-drawer-body -m-6">${html}</div>`;
    const act = $("#drawer-actions");
    if (act) act.innerHTML = actions;
    $("#adm-scrim").hidden = false;
    $("#adm-drawer").hidden = false;
    $("[data-close-drawer]").focus();
    return $("#adm-drawer");
  }

  // =====================================================================
  // Popover
  // =====================================================================
  let openPop = null;
  function popover(btn, render, { width = 380 } = {}) {
    const close = () => {
      if (!openPop) return;
      openPop.el.remove();
      openPop.btn.setAttribute("aria-expanded", "false");
      openPop = null;
    };
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", e => {
      e.stopPropagation();
      if (openPop?.btn === btn) return close();
      close();
      const el = document.createElement("div");
      el.className = "kit-pop";
      el.setAttribute("role", "dialog");
      el.style.width = `min(${width}px, calc(100vw - 16px))`;
      document.body.appendChild(el);
      openPop = { el, btn, close };
      btn.setAttribute("aria-expanded", "true");
      const place = () => {
        const r = btn.getBoundingClientRect();
        el.style.top = `${r.bottom + 10}px`;
        el.style.left = `${Math.max(8, Math.min(r.right - el.offsetWidth, window.innerWidth - el.offsetWidth - 8))}px`;
      };
      render(el, close);
      place();
      $("button, a, input", el)?.focus();
    });
    return { close };
  }
  document.addEventListener("click", e => { if (openPop && !openPop.el.contains(e.target) && !openPop.btn.contains(e.target)) openPop.close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && openPop) { const b = openPop.btn; openPop.close(); b.focus(); } });
  window.addEventListener("resize", () => openPop?.close());

  // =====================================================================
  // Notifications
  // =====================================================================
  /** cfg: { items: () => [{ id, icon, tone, title(html), time, read, href?, run? }], onChange?(), title } */
  function notifications(btn, cfg) {
    btn.removeAttribute("data-unbuilt");
    btn.classList.add("relative");
    $$("span", btn).forEach(s => s.remove());
    const badge = document.createElement("span");
    badge.className = "adm-badge";
    btn.appendChild(badge);
    const sync = () => {
      const n = cfg.items().filter(i => !i.read).length;
      badge.hidden = n === 0;
      badge.textContent = n > 9 ? "9+" : n;
      btn.setAttribute("aria-label", n ? `Notifications, ${n} unread` : "Notifications");
    };
    let tab = "all";
    const render = (el, close) => {
      const items = cfg.items();
      const list = tab === "unread" ? items.filter(i => !i.read) : items;
      el.innerHTML = `
        <div class="kit-pop-head"><h2>${esc(cfg.title || "Notifications")}</h2>
          <button type="button" class="adm-link !text-xs" data-n-all ${items.some(i => !i.read) ? "" : "disabled style='opacity:.4'"}>Mark all as read</button></div>
        <div class="px-4 pt-3">${segHTML([["all", `All (${items.length})`], ["unread", `Unread (${items.filter(i => !i.read).length})`]], tab, "Filter notifications")}</div>
        <div class="kit-pop-body">${list.length ? list.map(n => `
          <button type="button" class="kit-note ${n.read ? "" : "is-unread"}" data-n="${esc(n.id)}">
            <span class="adm-feed-icon tone-${n.tone || "slate"}">${svg(n.icon || "bell", 15, 1.8)}</span>
            <span class="min-w-0"><span class="kit-note-text">${n.title}</span><time>${esc(n.time)}</time></span>
          </button>`).join("") : '<p class="px-4 py-10 text-center text-sm text-slate-500">You\'re all caught up.</p>'}</div>
        ${cfg.footer ? `<div class="kit-pop-foot">${cfg.footer}</div>` : ""}`;
      segmented($(".adm-segment", el), v => { tab = v; render(el, close); });
      $("[data-n-all]", el).addEventListener("click", () => {
        const changed = cfg.items().filter(i => !i.read);
        changed.forEach(i => { i.read = true; });
        sync(); cfg.onChange?.(); render(el, close);
        U.toast("All notifications marked as read", "", { ms: 3000, undo: () => { changed.forEach(i => { i.read = false; }); sync(); cfg.onChange?.(); } });
      });
      $$("[data-n]", el).forEach(b => b.addEventListener("click", () => {
        const n = cfg.items().find(i => String(i.id) === b.dataset.n);
        if (!n) return;
        n.read = true;
        sync(); cfg.onChange?.();
        close();
        if (n.href) { const a = Object.assign(document.createElement("a"), { href: n.href }); document.body.appendChild(a); a.click(); a.remove(); }
        n.run?.();
      }));
      $$("a", el).forEach(a => a.addEventListener("click", () => close()));
    };
    popover(btn, render);
    sync();
    return { sync };
  }

  // =====================================================================
  // Help
  // =====================================================================
  /** cfg: { title, topics: [{ q, a }], shortcuts: [[keys, label]], guide?: [{ label, href }] } */
  function help(btn, cfg) {
    btn.removeAttribute("data-unbuilt");
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
    popover(btn, (el, close) => {
      el.innerHTML = `
        <div class="kit-pop-head"><h2>${esc(cfg.title || "Help centre")}</h2><span class="kit-badge kit-badge--mint">Guide</span></div>
        <div class="px-4 pt-3"><label class="adm-search !max-w-none"><span class="sr-only">Search help</span>${svg("search", 16)}<input type="search" data-help-q placeholder="Search help topics…"></label></div>
        <div class="kit-pop-body">
          ${cfg.guide?.length ? `<p class="kit-micro px-2.5 pt-2 pb-1">Jump to</p><div class="flex flex-wrap gap-1.5 px-2 pb-2">${cfg.guide.map(g => `<a class="kit-chip" href="${esc(g.href)}">${esc(g.label)}</a>`).join("")}</div>` : ""}
          <p class="kit-micro px-2.5 pt-2 pb-1">Common questions</p>
          <div class="kit-faq" data-help-list>${cfg.topics.map(t => `<details data-q="${esc((t.q + " " + t.a).toLowerCase())}"><summary>${esc(t.q)}</summary><p>${esc(t.a)}</p></details>`).join("")}</div>
          <p class="px-3 py-6 text-center text-sm text-slate-500" data-help-empty hidden>No topics match. Try another word or contact support.</p>
          <p class="kit-micro px-2.5 pt-4 pb-2">Keyboard shortcuts</p>
          <ul class="px-2.5 pb-2 space-y-2">${[[isMac ? "⌘ K" : "Ctrl K", "Search and jump anywhere"], ["Esc", "Close dialogs and panels"], ...(cfg.shortcuts || [])].map(([k, l]) => `<li class="flex items-center justify-between text-[12.5px] text-slate-600">${esc(l)}<span class="flex gap-1">${k.split(" ").map(x => `<kbd class="kit-kbd">${esc(x)}</kbd>`).join("")}</span></li>`).join("")}</ul>
        </div>
        <div class="kit-pop-foot flex items-center justify-between gap-2"><span class="text-xs text-slate-500">Still stuck?</span><a href="mailto:support@prevntiv.com" class="adm-btn-primary adm-btn-sm">${svg("mail", 13)} Contact support</a></div>`;
      $("[data-help-q]", el).addEventListener("input", e => {
        const q = e.target.value.trim().toLowerCase();
        let shown = 0;
        $$("[data-q]", el).forEach(d => { const on = !q || d.dataset.q.includes(q); d.hidden = !on; if (on) shown++; if (q && on) d.open = true; });
        $("[data-help-empty]", el).hidden = shown > 0;
      });
      $$("a[href^='#'], a[href^='/']", el).forEach(a => a.addEventListener("click", () => close()));
    }, { width: 400 });
  }

  // =====================================================================
  // Settings (rendered into a page or a modal)
  // =====================================================================
  /** cfg: { store, sections: [{ title, icon, items: [{ key, label, desc, type: toggle|select|number, options, default, suffix }] }], onSave?(values) } */
  function settings(el, cfg) {
    const saved = prefs.get(cfg.store, {});
    const defaults = Object.fromEntries(cfg.sections.flatMap(s => s.items.map(i => [i.key, i.default])));
    let current = { ...defaults, ...saved };
    let draft = { ...current };
    const dirty = () => JSON.stringify(draft) !== JSON.stringify(current);
    const ctl = i => {
      const id = `st-${cfg.store}-${i.key}`.replace(/\W/g, "-");
      if (i.type === "toggle") return `<span class="kit-toggle"><input type="checkbox" id="${id}" data-st="${i.key}" ${draft[i.key] ? "checked" : ""} aria-label="${esc(i.label)}"><span></span></span>`;
      if (i.type === "select") return `<select id="${id}" class="adm-select" data-st="${i.key}" aria-label="${esc(i.label)}">${i.options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(draft[i.key]) === String(v) ? "selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`;
      return `<span class="inline-flex items-center gap-2"><input id="${id}" type="number" class="adm-field !w-24 !h-9" data-st="${i.key}" value="${esc(draft[i.key])}" min="${i.min ?? 0}" max="${i.max ?? 9999}" aria-label="${esc(i.label)}">${i.suffix ? `<span class="text-xs text-slate-500">${esc(i.suffix)}</span>` : ""}</span>`;
    };
    const render = () => {
      el.innerHTML = `<div class="grid gap-5">${cfg.sections.map(s => `
        <section class="adm-card p-5 sm:p-6">
          <div class="flex items-center gap-2.5 mb-2"><span class="adm-feed-icon tone-green !w-8 !h-8">${svg(s.icon || "settings", 15, 1.8)}</span><div><h3 class="text-[14px] font-bold text-slate-900">${esc(s.title)}</h3>${s.desc ? `<p class="text-xs text-slate-500">${esc(s.desc)}</p>` : ""}</div></div>
          ${s.items.map(i => `<div class="kit-setting"><div><h4>${esc(i.label)}</h4>${i.desc ? `<p>${esc(i.desc)}</p>` : ""}</div>${ctl(i)}</div>`).join("")}
        </section>`).join("")}
        <div class="adm-card flex flex-wrap items-center justify-end gap-3 sticky bottom-4 px-4 py-3 !shadow-[0_12px_32px_-12px_rgba(15,23,42,.25)]">
          <span class="text-xs text-slate-500 mr-auto" data-st-status>${dirty() ? "You have unsaved changes." : "All changes saved."}</span>
          <button type="button" class="adm-btn-outline" data-st-reset>Restore defaults</button>
          <button type="button" class="adm-btn-outline" data-st-discard ${dirty() ? "" : "disabled"}>Discard</button>
          <button type="button" class="adm-btn-primary" data-st-save ${dirty() ? "" : "disabled"}>Save changes</button>
        </div></div>`;
    };
    const sync = () => {
      $("[data-st-status]", el).textContent = dirty() ? "You have unsaved changes." : "All changes saved.";
      $("[data-st-save]", el).disabled = !dirty();
      $("[data-st-discard]", el).disabled = !dirty();
    };
    el.oninput = el.onchange = e => {
      const k = e.target.dataset.st;
      if (!k) return;
      draft[k] = e.target.type === "checkbox" ? e.target.checked : e.target.type === "number" ? Number(e.target.value) : e.target.value;
      sync();
    };
    el.onclick = e => {
      if (e.target.closest("[data-st-discard]")) { draft = { ...current }; render(); U.toast("Changes discarded", "", { tone: "info", ms: 2400 }); }
      if (e.target.closest("[data-st-reset]")) { draft = { ...defaults }; render(); sync(); }
      const save = e.target.closest("[data-st-save]");
      if (save) {
        save.classList.add("is-loading");
        setTimeout(() => {
          current = { ...draft };
          prefs.set(cfg.store, current);
          cfg.onSave?.(current);
          render();
          U.toast("Settings saved", "Stored in this browser until the settings API is connected.", { ms: 3200 });
        }, 500);
      }
    };
    render();
    return { values: () => ({ ...current }) };
  }

  // =====================================================================
  // Command palette (⌘K)
  // =====================================================================
  /** cfg: { placeholder, items: () => [{ group, label, hint, icon, href | run, keywords }] } */
  function palette(cfg) {
    const header = $("header .ml-auto, header .shrink-0.ml-auto") || $("header");
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "kit-cmd-btn mr-1";
    btn.setAttribute("aria-label", "Search and jump to (" + (isMac ? "Command" : "Control") + " K)");
    btn.innerHTML = `${svg("search", 15)}<span class="kit-cmd-label hidden lg:inline">Search or jump to…</span><kbd class="kit-kbd hidden lg:inline-grid">${isMac ? "⌘K" : "Ctrl K"}</kbd>`;
    header.prepend(btn);

    const open = () => {
      if ($(".kit-cmd")) return;
      const m = modal({ label: "Command palette", body: "" });
      m.el.classList.add("kit-cmd");
      m.el.innerHTML = `<div class="kit-cmd-input">${svg("search", 18)}<input type="text" placeholder="${esc(cfg.placeholder || "Search screens, actions and records…")}" aria-label="Search" role="combobox" aria-expanded="true" aria-controls="kit-cmd-list"><kbd class="kit-kbd">Esc</kbd></div><div class="kit-cmd-list" id="kit-cmd-list" role="listbox"></div>`;
      const input = $("input", m.el), list = $(".kit-cmd-list", m.el);
      let sel = 0, shown = [];
      const draw = () => {
        const q = input.value.trim().toLowerCase();
        const words = q.split(/\s+/).filter(Boolean);
        shown = cfg.items().filter(i => words.every(w => `${i.label} ${i.hint || ""} ${i.group} ${i.keywords || ""}`.toLowerCase().includes(w))).slice(0, 40);
        sel = Math.min(sel, Math.max(0, shown.length - 1));
        let g = "";
        list.innerHTML = shown.length ? shown.map((i, k) => {
          const head = i.group !== g ? `<p class="kit-cmd-group">${esc(i.group)}</p>` : "";
          g = i.group;
          return `${head}<button type="button" class="kit-cmd-item" role="option" data-k="${k}" aria-selected="${k === sel}"><span class="ico">${svg(i.icon || "arrowRight", 15, 1.9)}</span><span class="truncate">${esc(i.label)}</span>${i.hint ? `<small>${esc(i.hint)}</small>` : ""}</button>`;
        }).join("") : `<p class="kit-cmd-empty">No results for “${esc(input.value)}”.</p>`;
        $(`[data-k="${sel}"]`, list)?.scrollIntoView({ block: "nearest" });
      };
      const pick = k => {
        const i = shown[k];
        if (!i) return;
        m.close();
        if (i.href) { const a = Object.assign(document.createElement("a"), { href: i.href }); document.body.appendChild(a); a.click(); a.remove(); }
        else i.run?.();
      };
      input.addEventListener("input", () => { sel = 0; draw(); });
      input.addEventListener("keydown", e => {
        if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); draw(); }
        if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); }
        if (e.key === "Enter") { e.preventDefault(); pick(sel); }
      });
      list.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) pick(+b.dataset.k); });
      list.addEventListener("mousemove", e => { const b = e.target.closest("[data-k]"); if (b && +b.dataset.k !== sel) { sel = +b.dataset.k; $$("[data-k]", list).forEach(x => x.setAttribute("aria-selected", String(+x.dataset.k === sel))); } });
      draw();
      setTimeout(() => input.focus(), 20);
    };
    btn.addEventListener("click", open);
    document.addEventListener("keydown", e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
    });
    return { open };
  }

  // =====================================================================
  // Account settings (shared account menu → "Account settings")
  // =====================================================================
  function accountSettings() {
    const m = modal({ title: "Account settings", subtitle: "Preferences for this browser.", icon: "settings", body: '<div data-acct></div>' });
    settings($("[data-acct]", m.el), {
      store: "account",
      sections: [
        { title: "Display", icon: "layers", items: [
          { key: "compact", label: "Compact tables", desc: "Tighter rows so more records fit on screen.", type: "toggle", default: false },
          { key: "landing", label: "Show insight panels", desc: "The SI summary at the top of each dashboard.", type: "toggle", default: true },
        ] },
        { title: "Notifications", icon: "bell", items: [
          { key: "email", label: "Email digests", desc: "A daily summary of activity in your workspace.", type: "select", options: [["off", "Off"], ["daily", "Daily"], ["weekly", "Weekly"]], default: "daily" },
          { key: "critical", label: "Critical alerts", desc: "Push alerts for critical patients and reports.", type: "toggle", default: true },
        ] },
        { title: "Security", icon: "lock", items: [
          { key: "mfa", label: "Two-step sign-in", desc: "Ask for a one-time code on new devices.", type: "toggle", default: true },
          { key: "timeout", label: "Auto sign-out", desc: "Sign out after a period of inactivity.", type: "select", options: [["15", "15 minutes"], ["30", "30 minutes"], ["60", "1 hour"]], default: "30" },
        ] },
      ],
      onSave: v => {
        document.body.classList.toggle("kit-compact", !!v.compact);
        $$("[data-si-root]").forEach(r => { r.hidden = v.landing === false; });
      },
    });
  }
  // Honour the "Show insight panels" preference on load.
  document.addEventListener("DOMContentLoaded", () => {
    if (prefs.get("account", {}).landing === false) $$("[data-si-root]").forEach(r => { r.hidden = true; });
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-account-settings]");
    if (b) accountSettings();
  });

  window.Kit = {
    stat, spark, ring, delta, hbars, line, bars, donut, segmented, segHTML, insight,
    modal, form, panel, popover, notifications, help, settings, palette, prefs, accountSettings, compact, GREEN,
  };
})();
