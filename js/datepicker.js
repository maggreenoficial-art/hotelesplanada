/* ==========================================================
   Hotel Esplanada — calendário de reserva próprio (estilo Airbnb)
   Desktop: janela com 2 meses. Celular: gaveta com rolagem.
   Os campos com data-dp="in|out" (hero e modal) compartilham as datas,
   guardadas em #dpCheckin e #dpCheckout (formato AAAA-MM-DD).
   ========================================================== */
(() => {
  const checkin = document.getElementById("dpCheckin");
  const checkout = document.getElementById("dpCheckout");
  const triggers = [...document.querySelectorAll(".date-trigger[data-dp]")];
  if (!checkin || !checkout || !triggers.length) return;

  // ---- monta o diálogo ----
  const ICON = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const WEEK = '<div class="dp__week" aria-hidden="true"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span></div>';
  const dp = document.createElement("div");
  dp.className = "dp";
  dp.hidden = true;
  dp.setAttribute("role", "dialog");
  dp.setAttribute("aria-modal", "true");
  dp.setAttribute("aria-labelledby", "dp-title");
  dp.innerHTML = `
    <div class="dp__backdrop" data-dp-close></div>
    <div class="dp__panel">
      <div class="dp__handle" aria-hidden="true"></div>
      <header class="dp__head">
        <div>
          <h3 class="dp__title" id="dp-title">Quando você chega?</h3>
          <p class="dp__sub" id="dp-sub">Escolha a data de check-in</p>
        </div>
        <button type="button" class="dp__close" data-dp-close aria-label="Fechar calendário">${ICON("M6 6l12 12M18 6 6 18")}</button>
      </header>
      ${WEEK.replace('class="dp__week"', 'class="dp__week dp__week--sticky"')}
      <div class="dp__body">
        <div class="dp__nav">
          <button type="button" class="dp__prev" aria-label="Mês anterior">${ICON("M15 18l-6-6 6-6")}</button>
          <button type="button" class="dp__next" aria-label="Próximo mês">${ICON("M9 18l6-6-6-6")}</button>
        </div>
        <div class="dp__months"></div>
      </div>
      <footer class="dp__foot">
        <button type="button" class="dp__clear">Limpar datas</button>
        <button type="button" class="dp__confirm">Confirmar</button>
      </footer>
    </div>`;
  document.body.appendChild(dp);

  // ---- utilidades de data ----
  const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const TOTAL_MONTHS = 12;
  const pad = (n) => String(n).padStart(2, "0");
  const toISO = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const iso = (d) => toISO(d.getFullYear(), d.getMonth(), d.getDate());
  const parse = (v) => { const [y, m, d] = v.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const fmtShort = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" });
  const fmtLong = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const short = (v) => { const t = fmtShort.format(parse(v)).replace(/\./g, ""); return t.charAt(0).toUpperCase() + t.slice(1); };
  const nightsBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

  const $ = (sel) => dp.querySelector(sel);
  const dpMonths = $(".dp__months"), dpBody = $(".dp__body"), dpTitle = $("#dp-title"), dpSub = $("#dp-sub");
  const dpPrev = $(".dp__prev"), dpNext = $(".dp__next"), dpClear = $(".dp__clear"), dpConfirm = $(".dp__confirm");
  const mobileMQ = window.matchMedia("(max-width: 767px)");
  const today = new Date();
  const todayISO = iso(today);
  const firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  let sel = { start: null, end: null };
  let phase = "start";
  let hover = null;
  let view = 0;
  let openedBy = null;

  function renderMonths() {
    const mobile = mobileMQ.matches;
    const from = mobile ? 0 : view;
    const count = mobile ? TOTAL_MONTHS : 2;
    let html = "";
    for (let i = from; i < from + count; i++) {
      const md = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + i, 1);
      const y = md.getFullYear(), m = md.getMonth();
      const days = new Date(y, m + 1, 0).getDate();
      html += `<section class="dp__month"><h4>${MONTHS[m]} ${y}</h4>${WEEK}<div class="dp__grid" role="group" aria-label="${MONTHS[m]} ${y}">`;
      html += "<span></span>".repeat(md.getDay());
      for (let d = 1; d <= days; d++) {
        const v = toISO(y, m, d);
        html += `<button type="button" class="dp__day${v === todayISO ? " is-today" : ""}" data-date="${v}" tabindex="-1"` +
          `${v < todayISO ? " disabled" : ""} aria-label="${fmtLong.format(parse(v))}"><span>${d}</span></button>`;
      }
      html += "</div></section>";
    }
    dpMonths.innerHTML = html;
    dpPrev.disabled = view <= 0;
    dpNext.disabled = view >= TOTAL_MONTHS - 2;
    paint();
  }

  function paint() {
    const { start: s, end } = sel;
    const e = end || (s && phase === "end" && hover && hover > s ? hover : null);
    dpMonths.querySelectorAll(".dp__day").forEach((b) => {
      const v = b.dataset.date;
      b.classList.toggle("is-start", v === s);
      b.classList.toggle("is-linked", v === s && !!e);
      b.classList.toggle("is-end", !!e && v === e);
      b.classList.toggle("is-range", !!(s && e && v > s && v < e));
      b.setAttribute("aria-pressed", String(v === s || v === end));
    });
    if (!s) {
      dpTitle.textContent = "Quando você chega?";
      dpSub.textContent = "Escolha a data de check-in";
    } else if (!end) {
      dpTitle.textContent = "E o check-out?";
      dpSub.textContent = `Check-in ${short(s)} · escolha a data de saída`;
    } else {
      const n = nightsBetween(s, end);
      dpTitle.textContent = `${n} ${n === 1 ? "noite" : "noites"} em Cassilândia`;
      dpSub.textContent = `${short(s)}  →  ${short(end)}`;
    }
    dpClear.disabled = !s;
    dpConfirm.disabled = !(s && end);
  }

  function syncFields() {
    checkin.value = sel.start || "";
    checkout.value = sel.end || "";
    triggers.forEach((t) => {
      const v = t.dataset.dp === "in" ? checkin.value : checkout.value;
      t.querySelector(".date-trigger__value").textContent = v ? short(v) : "Adicionar data";
      t.classList.toggle("is-empty", !v);
    });
  }

  function focusDay(v) {
    const t = dpMonths.querySelector(`[data-date="${v}"]:not(:disabled)`);
    if (t) t.focus({ preventScroll: !mobileMQ.matches });
    return t;
  }

  function openDp(which, trigger) {
    sel = { start: checkin.value || null, end: checkout.value || null };
    phase = which === "out" && sel.start ? "end" : "start";
    hover = null;
    const anchor = sel.start ? parse(sel.start) : today;
    view = Math.max(0, Math.min(TOTAL_MONTHS - 2,
      (anchor.getFullYear() - firstMonth.getFullYear()) * 12 + anchor.getMonth() - firstMonth.getMonth()));
    openedBy = trigger || null;
    if (openedBy) openedBy.setAttribute("aria-expanded", "true");
    renderMonths();
    dp.hidden = false;
    dp.dataset.prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dpBody.scrollTop = 0;
    if (mobileMQ.matches && sel.start) {
      const month = dpMonths.querySelector(`[data-date="${sel.start}"]`)?.closest(".dp__month");
      if (month) dpBody.scrollTop = month.offsetTop - 8;
    }
    requestAnimationFrame(() => dp.classList.add("is-open"));
    if (!mobileMQ.matches) setTimeout(() => focusDay(sel.start || todayISO) || $(".dp__close").focus(), 60);
    else $(".dp__close").focus({ preventScroll: true });
  }

  function closeDp() {
    if (dp.hidden) return;
    dp.classList.remove("is-open");
    document.body.style.overflow = dp.dataset.prevOverflow || "";
    triggers.forEach((t) => t.setAttribute("aria-expanded", "false"));
    setTimeout(() => { dp.hidden = true; }, 320);
    if (openedBy) openedBy.focus({ preventScroll: true });
  }

  triggers.forEach((t) => t.addEventListener("click", () => openDp(t.dataset.dp, t)));
  dp.querySelectorAll("[data-dp-close]").forEach((el) => el.addEventListener("click", closeDp));
  dpConfirm.addEventListener("click", closeDp);
  dpClear.addEventListener("click", () => {
    sel = { start: null, end: null }; phase = "start"; hover = null;
    syncFields(); paint();
  });
  dpPrev.addEventListener("click", () => { if (view > 0) { view--; renderMonths(); } });
  dpNext.addEventListener("click", () => { if (view < TOTAL_MONTHS - 2) { view++; renderMonths(); } });

  dpMonths.addEventListener("click", (e) => {
    const b = e.target.closest(".dp__day");
    if (!b || b.disabled) return;
    const v = b.dataset.date;
    if (phase === "end" && sel.start && v > sel.start) { sel.end = v; phase = "start"; }
    else { sel = { start: v, end: null }; phase = "end"; }
    hover = null;
    syncFields(); paint();
  });
  dpMonths.addEventListener("mouseover", (e) => {
    if (phase !== "end" || sel.end || !sel.start || !window.matchMedia("(hover: hover)").matches) return;
    const b = e.target.closest(".dp__day");
    const v = b && !b.disabled ? b.dataset.date : null;
    if (v !== hover) { hover = v; paint(); }
  });
  dpMonths.addEventListener("mouseleave", () => { if (hover) { hover = null; paint(); } });

  // setas do teclado navegam entre os dias
  dpMonths.addEventListener("keydown", (e) => {
    const b = e.target.closest(".dp__day");
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!b || !step) return;
    e.preventDefault();
    const d = parse(b.dataset.date); d.setDate(d.getDate() + step);
    const v = iso(d);
    if (!dpMonths.querySelector(`[data-date="${v}"]`) && !mobileMQ.matches) {
      if (step > 0 && view < TOTAL_MONTHS - 2) view++;
      else if (step < 0 && view > 0) view--;
      renderMonths();
    }
    focusDay(v);
  });

  // Esc fecha; Tab fica dentro do calendário
  dp.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeDp(); return; }
    if (e.key !== "Tab") return;
    const f = [...dp.querySelectorAll("button:not(:disabled)")]
      .filter((el) => el.offsetParent !== null && (el.tabIndex >= 0 || el === document.activeElement));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  mobileMQ.addEventListener("change", () => { if (!dp.hidden) renderMonths(); });

  window.abrirCalendario = (which = "in") => openDp(which, null);
})();
