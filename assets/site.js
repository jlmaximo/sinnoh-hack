// Tema, busca (Ctrl K) e filtros do guia. Nada sai do navegador: o "Feito" fica no localStorage.
(function () {
  const tema = document.getElementById("tema");
  tema.value = localStorage.getItem("tema") || "auto";
  tema.onchange = () => { localStorage.setItem("tema", tema.value); document.documentElement.dataset.theme = tema.value; };

  // ---- modo Visual ou Lista
  const raiz = document.documentElement, botoes = [...document.querySelectorAll(".modo button")];
  const marca = () => botoes.forEach(b => b.setAttribute("aria-pressed", b.dataset.m === raiz.dataset.modo));
  botoes.forEach(b => b.onclick = () => { raiz.dataset.modo = b.dataset.m; localStorage.setItem("modo", b.dataset.m); marca(); });
  marca();
  document.querySelectorAll(`[data-dia="${new Date().getDay()}"]`).forEach(e => e.classList.add("hoje"));

  // ---- cenas em movimento da página inicial: pausar e continuar
  const pausa = document.querySelector(".pausa");
  if (pausa) {
    const im = pausa.parentElement.querySelector("img"), anda = im.getAttribute("src");
    pausa.hidden = matchMedia("(prefers-reduced-motion: reduce)").matches;
    pausa.onclick = () => {
      const parada = im.getAttribute("src") !== anda;
      im.src = parada ? anda : im.dataset.parada;
      pausa.textContent = parada ? "Pausar" : "Continuar";
    };
  }

  // ---- menu: abre já mostrando a página de agora; no telefone, tocar fora ou apertar Esc fecha
  const lado = document.querySelector(".side"), atual = lado.querySelector("[aria-current]"), corpo = document.body;
  if (atual) lado.scrollTop = atual.getBoundingClientRect().top - lado.getBoundingClientRect().top - lado.clientHeight / 2;
  document.addEventListener("click", e => {
    if (corpo.classList.contains("nav-open") && !e.target.closest(".side, .menu")) { e.preventDefault(); e.stopPropagation(); corpo.classList.remove("nav-open"); }
  }, true);

  // ---- "Topo", depois de duas telas
  const topo = document.querySelector(".acima"), rola = () => topo.classList.toggle("ver", scrollY > innerHeight * 2);
  addEventListener("scroll", rola, { passive: true });
  rola();

  // ---- busca
  const modal = document.getElementById("busca"), q = document.getElementById("q"), res = document.getElementById("res");
  let carregou = false, paginas;
  window.abrirBusca = function () {
    modal.hidden = false; q.value = ""; res.innerHTML = ""; q.focus();
    if (!carregou) { const s = document.createElement("script"); s.src = RAIZ + "assets/busca.js"; s.onload = () => q.oninput(); document.head.appendChild(s); carregou = true; }
  };
  const fechar = () => { modal.hidden = true; corpo.classList.remove("nav-open"); };
  modal.onclick = e => { if (e.target === modal) fechar(); };
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); abrirBusca(); }
    else if (e.key === "Escape") fechar();
  });
  // sem acento, sem maiúscula e com espaço no lugar da pontuação: o texto continua do mesmo tamanho, e a posição vale no original
  const limpo = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, " ");
  const junta = s => limpo(s).replace(/ +/g, " ").trim(), html = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const comeca = (texto, w) => (" " + texto).indexOf(" " + w);                                  // onde uma palavra começa assim (-1 = não tem)
  const PEQUENAS = new Set("a o as os e de da do das dos em no na nos nas um uma com para pra por que como onde qual quais quando quem feira".split(" "));
  const GERAIS = /^(index|patch\/|novidades\/|guia\/index|faq\/)/;                              // falam de tudo um pouco: ficam por último
  const ANTES = [/^treinadores/, /^lendarios/, /^onde-achar/, /^guia/, /^mapas/], vez = u => { const i = ANTES.findIndex(r => r.test(u)); return i < 0 ? 9 : i; };
  const cod = s => encodeURIComponent(s).replace(/-/g, "%2D");
  function procura(pedido, tira) {                                 // tira: aceita outro final de palavra ("evoluir" acha "evolui")
    const todas = pedido.split(" "), pesam = todas.filter(w => !PEQUENAS.has(w));
    const ws = (pesam.length ? pesam : todas).map(w => tira && w.length > 5 ? w.slice(0, -2) : w), tem = s => ws.every(w => comeca(s, w) >= 0);
    const frase = new RegExp("(^| )(" + todas.join(" +") + ")(?= |$)"), maior = [...ws].sort((a, b) => b.length - a.length)[0], achados = [];
    for (const g of paginas) {
      const m = g.x.match(frase), igual = g.h.indexOf(pedido), perto = igual >= 0 ? igual : g.h.findIndex(tem);
      const nota = g.t === pedido ? 0 : igual >= 0 && !/^(mapas|eventos)\//.test(g.p.u) ? 1 : tem(g.t) || tem(g.k) ? 2 : perto >= 0 ? 3 : m ? 4 : tem(g.t + " " + g.x) ? 5 : 9;
      if (nota > 8) continue;
      const i = m ? m.index + m[1].length : comeca(g.x, maior), x = g.p.x;
      const trecho = i < 0 ? x.slice(0, 90) : (i > 40 ? "… " + x.slice(i - 40, i + 80).replace(/^\S*\s/, "") : x.slice(0, i + 80));
      // a página abre já na palavra procurada; "Onde achar cada Pokémon", já filtrada por ela
      let ali = "";
      if (g.p.u.startsWith("onde-achar/")) { const f = (pesam.length ? pesam : todas).filter(w => comeca(g.t, w) < 0 && comeca(g.x, w) >= 0); if (f.length) ali = "#busca=" + cod(f.join(" ")); }
      else if (nota === 1 || nota === 3) ali = "#:~:text=" + cod(g.p.h[perto]);
      else if (nota > 1 && i >= 0) ali = "#:~:text=" + cod(m ? x.slice(i, i + m[2].length) : x.slice(i).match(/^[^\s.,;:!?()"“”]+/)[0]);
      achados.push({ g, ali, nota: nota > 2 && GERAIS.test(g.p.u) ? nota + 4 : nota, trecho: trecho.replace(/\s\S*$/, " …") });
    }
    return achados.sort((a, b) => a.nota - b.nota || vez(a.g.p.u) - vez(b.g.p.u) || a.g.i - b.g.i);
  }
  const VA = [["onde-achar/index.html", "Onde achar cada Pokémon"], ["treinadores/index.html", "Treinadores"], ["guia/index.html", "Guia da aventura"], ["patch/index.html", "Aplicar o patch"]];
  q.oninput = () => {
    const pedido = junta(q.value);
    if (!pedido || !window.BUSCA) { res.innerHTML = ""; return; }
    paginas = paginas || BUSCA.map((p, i) => ({ p, i, t: junta(p.t), h: p.h.map(junta), k: junta(p.k), x: limpo(p.x) }));
    let achados = procura(pedido, false);
    if (!achados.length) achados = procura(pedido, true);
    res.innerHTML = achados.slice(0, 20).map(a => `<li><a href="${RAIZ}${a.g.p.u}${a.ali}">${html(a.g.p.t)}<small>${html(a.trecho)}</small></a></li>`).join("") ||
      "<li><small>Nada encontrado. Tente só o nome do Pokémon, da pessoa, do item ou do lugar, ou vá direto:</small></li>" +
      VA.map(([u, t]) => `<li><a href="${RAIZ}${u}">${t}</a></li>`).join("");
  };
  q.onkeydown = e => { if (e.key === "Enter") { const a = res.querySelector("a"); if (a) location.href = a.href; } };

  // ---- "Onde achar cada Pokémon": mostra só quem tem o que foi escrito (nome, lugar ou jeito)
  const fonde = document.getElementById("fonde");
  if (fonde) {
    const itens = [...document.querySelectorAll("[data-onde]")].map(el => ({ el, x: junta(el.textContent) }));
    const conta = document.getElementById("fondecont");
    fonde.oninput = () => {
      const termo = junta(fonde.value), ws = termo.split(" "), frase = itens.some(i => i.x.includes(termo));      // a frase inteira ou, sem ela, todas as palavras
      let vis = 0;
      for (const i of itens) { i.el.hidden = frase ? !i.x.includes(termo) : !ws.every(w => i.x.includes(w)); vis += !i.el.hidden; }
      for (const r of document.querySelectorAll(".regiao")) r.hidden = !r.querySelector("[data-onde]:not([hidden])");
      conta.textContent = termo ? `${vis / 2} de ${itens.length / 2}` : "";      // cada um está duas vezes: Visual e Lista
    };
    const pedido = () => {
      const m = location.hash.match(/^#busca=(.+)/);
      if (m) { fonde.value = decodeURIComponent(m[1]); fechar(); }
      fonde.oninput();
    };
    addEventListener("hashchange", pedido);
    pedido();
  }

  // ---- filtros e "Feito" do guia
  const ftipo = document.getElementById("ftipo");
  if (!ftipo) return;
  const fesc = document.getElementById("fesc"), cont = document.getElementById("fcont");
  const feitas = JSON.parse(localStorage.getItem("feitas") || "{}");
  ftipo.value = localStorage.getItem("ftipo") || "";
  fesc.checked = localStorage.getItem("fesc") === "1";
  const quests = [...document.querySelectorAll(".quest")];
  function aplicar() {
    let vis = 0;
    for (const el of quests) {
      const id = el.id, feita = !!feitas[id];
      el.classList.toggle("feita", feita);
      el.querySelector("input").checked = feita;
      const tipoOk = !ftipo.value || el.dataset.tags.split(" ").includes(ftipo.value);
      const mostra = (tipoOk && !(fesc.checked && feita)) || location.hash === "#" + id;
      el.hidden = !mostra; if (mostra) vis++;
    }
    cont.textContent = `${vis} de ${quests.length} mostradas`;
  }
  ftipo.onchange = () => { localStorage.setItem("ftipo", ftipo.value); aplicar(); };
  fesc.onchange = () => { localStorage.setItem("fesc", fesc.checked ? "1" : "0"); aplicar(); };
  for (const el of quests) el.querySelector("input").onchange = e => {
    if (e.target.checked) feitas[el.id] = 1; else delete feitas[el.id];
    localStorage.setItem("feitas", JSON.stringify(feitas)); aplicar();
  };
  aplicar();
})();
