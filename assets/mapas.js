// Mapas: apontar um nome acende o alfinete dele, e o contrário. Clicar leva de um para o outro, no modo (Visual ou Lista) que está na tela.
(function () {
  const muda = acende => e => {
    const el = e.target.closest("[data-p]");
    if (!el || el.contains(e.relatedTarget)) return;
    document.querySelectorAll(`[data-p="${el.dataset.p}"]`).forEach(x => x.classList.toggle("aceso", acende));
  };
  for (const n of ["mouseover", "focusin"]) document.addEventListener(n, muda(true));
  for (const n of ["mouseout", "focusout"]) document.addEventListener(n, muda(false));

  // #t3 é o cartão do treinador 3, #l-t3 a linha dele na tabela e #m-t3 o alfinete
  const acha = id => /^(m-)?[tip]\d+$/.test(id) && [id, "l-" + id].map(i => document.getElementById(i)).find(x => x && x.offsetParent);
  function vai(id, e) {
    const alvo = acha(id);
    if (!alvo) return;
    if (e) { e.preventDefault(); location.hash = alvo.id; }
    alvo.scrollIntoView({ block: "center", inline: "center" });
  }
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (a) vai(a.hash.slice(1), e);
  });
  // o nome de um lugar que passa da borda do mapa anda para dentro
  const encaixa = () => document.querySelectorAll(".mp-im").forEach(m => {
    const b = m.getBoundingClientRect();
    if (b.width) m.querySelectorAll(".mp-s, .mp-d").forEach(s => {
      s.style.marginLeft = "";
      const r = s.getBoundingClientRect(), d = Math.min(0, b.right - 3 - r.right) || Math.max(0, b.left + 3 - r.left);
      if (d) s.style.marginLeft = d + "px";
    });
  });
  encaixa();
  addEventListener("resize", encaixa);

  // um mapa que não cabe na caixa (no telefone) abre onde há mais marcas
  for (const c of document.querySelectorAll(".mp-caixa")) {
    const w = c.clientWidth, h = c.clientHeight, q = c.getBoundingClientRect();
    if (!w || (c.scrollWidth <= w + 4 && c.scrollHeight <= h + 4)) continue;
    const ps = [...c.querySelectorAll(".mp-p b")].map(p => { const r = p.getBoundingClientRect(); return [r.left - q.left + c.scrollLeft + r.width / 2, r.top - q.top + c.scrollTop + r.height / 2]; });
    let melhor = 0, x = 0, y = 0;
    for (const [a] of [[24, 0], ...ps]) for (const [, b] of [[0, 24], ...ps]) {
      const x0 = Math.max(0, Math.min(a - 24, c.scrollWidth - w)), y0 = Math.max(0, Math.min(b - 24, c.scrollHeight - h));
      const n = ps.filter(([px, py]) => px >= x0 + 12 && px <= x0 + w - 12 && py >= y0 + 12 && py <= y0 + h - 12).length;
      if (n > melhor) { melhor = n; x = x0; y = y0; }
    }
    c.scrollTo(x, y);
  }
  vai(location.hash.slice(1));
})();
