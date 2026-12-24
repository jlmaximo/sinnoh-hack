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

  // ---- busca
  const modal = document.getElementById("busca"), q = document.getElementById("q"), res = document.getElementById("res");
  let carregou = false;
  window.abrirBusca = function () {
    modal.hidden = false; q.value = ""; res.innerHTML = ""; q.focus();
    if (!carregou) { const s = document.createElement("script"); s.src = RAIZ + "assets/busca.js"; s.onload = () => q.oninput(); document.head.appendChild(s); carregou = true; }
  };
  const fechar = () => { modal.hidden = true; };
  modal.onclick = e => { if (e.target === modal) fechar(); };
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); abrirBusca(); }
    else if (e.key === "Escape") fechar();
  });
  const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  q.oninput = () => {
    const termo = norm(q.value.trim());
    if (!termo || !window.BUSCA) { res.innerHTML = ""; return; }
    const achados = [];
    for (const p of BUSCA) {
      const t = norm(p.t), x = norm(p.x), i = x.indexOf(termo);
      if (t.includes(termo) || i >= 0) {
        const trecho = i < 0 ? "" : (i > 40 ? "… " + p.x.slice(i - 40, i + 80).replace(/^\S*\s/, "") : p.x.slice(0, i + 80)).replace(/\s\S*$/, " …");
        achados.push({ p, nota: t.includes(termo) ? 0 : 1, trecho });
      }
    }
    achados.sort((a, b) => a.nota - b.nota);
    res.innerHTML = achados.slice(0, 20).map(a =>
      `<li><a href="${RAIZ}${a.p.u}">${a.p.t}<small>${a.trecho.replace(/</g, "&lt;")}</small></a></li>`).join("") ||
      "<li><small>Nada encontrado.</small></li>";
  };
  q.onkeydown = e => { if (e.key === "Enter") { const a = res.querySelector("a"); if (a) location.href = a.href; } };

  // ---- "Onde achar cada Pokémon": mostra só quem tem o que foi escrito (nome, lugar ou jeito)
  const fonde = document.getElementById("fonde");
  if (fonde) {
    const itens = [...document.querySelectorAll("[data-onde]")].map(el => ({ el, x: norm(el.textContent) }));
    const conta = document.getElementById("fondecont");
    fonde.oninput = () => {
      const termo = norm(fonde.value.trim());
      let vis = 0;
      for (const i of itens) { i.el.hidden = !i.x.includes(termo); vis += !i.el.hidden; }
      conta.textContent = termo ? `${vis / 2} de ${itens.length / 2}` : "";      // cada um está duas vezes: Visual e Lista
    };
    fonde.oninput();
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
