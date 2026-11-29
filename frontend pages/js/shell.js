/**
 * Prevntiv — shared portal chrome for the admin-style areas (doctor, hospital, lab, admin).
 *
 *   <footer data-app-footer></footer>         → the one portal footer (Figma "Standardized" frames)
 *   <button data-account-menu …>              → account menu: Switch role, Account settings
 *
 * Kept separate from each area's own script so the four portals share one footer and one
 * account menu instead of four copies. Uses the .adm-menu styles from css/admin.css.
 */
(function () {
  "use strict";

  const ROLE_PICKER = "/welcome/role";

  // ---------- Footer ----------
  document.querySelectorAll("[data-app-footer]").forEach(footer => {
    footer.className = "bg-white border-t border-slate-200/70 print:hidden";
    footer.innerHTML = `
      <div class="max-w-admin mx-auto px-4 sm:px-8 py-5 flex flex-col md:flex-row items-center gap-3 md:gap-6 text-xs text-slate-500">
        <span class="text-base font-semibold text-brand">Prevntiv</span>
        <span class="md:mx-auto">© ${new Date().getFullYear()} Prevntiv India. All rights reserved. <span class="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700" title="No backend is connected. Data is sample data and changes stay in this browser.">Demo environment · sample data</span></span>
        <nav class="flex flex-wrap justify-center items-center gap-x-5 gap-y-1" aria-label="Footer">
          <span>Privacy Policy</span><span>Terms of Service</span><span>Compliance</span>
          <a href="mailto:support@prevntiv.com" class="adm-link !text-xs">Contact support</a>
          <a href="${ROLE_PICKER}" class="adm-link !text-xs">Switch role</a>
        </nav>
      </div>`;
  });

  // ---------- Account menu ----------
  document.querySelectorAll("[data-account-menu]").forEach((btn, i) => {
    const id = `account-menu-${i}`;
    btn.removeAttribute("data-unbuilt");
    btn.setAttribute("aria-haspopup", "menu");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", id);
    const menu = document.createElement("div");
    menu.className = "adm-menu";
    menu.id = id;
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    menu.innerHTML = `
      <a role="menuitem" class="adm-menu-item" href="${ROLE_PICKER}">Switch role</a>
      <button type="button" role="menuitem" class="adm-menu-item w-full text-left" data-account-settings>Account settings</button>
      <a role="menuitem" class="adm-menu-item" href="/">Back to Prevntiv home</a>`;
    document.body.appendChild(menu);

    const items = () => [...menu.querySelectorAll(".adm-menu-item")];
    const close = (focus) => {
      if (menu.hidden) return;
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      if (focus) btn.focus();
    };
    const open = () => {
      const r = btn.getBoundingClientRect();
      menu.style.position = "fixed";
      menu.style.top = `${r.bottom + 8}px`;
      menu.style.left = `${Math.max(8, Math.min(r.right - 220, window.innerWidth - 228))}px`;
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      items()[0].focus();
    };
    btn.addEventListener("click", e => { e.stopPropagation(); menu.hidden ? open() : close(); });
    menu.addEventListener("keydown", e => {
      const list = items();
      const at = list.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); list[(at + 1) % list.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); list[(at - 1 + list.length) % list.length].focus(); }
      if (e.key === "Escape") close(true);
      if (e.key === "Tab") close();
    });
    menu.addEventListener("click", () => close());
    document.addEventListener("click", e => { if (!menu.contains(e.target) && e.target !== btn) close(); });
    window.addEventListener("resize", () => close());
  });
})();
