// Aplicador do patch no navegador: confere a ROM, baixa o .bps deste site, aplica e confere o resultado.
// Nenhum arquivo é enviado: a ROM é lida e o resultado é salvo localmente.
(function () {
  const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = (b, end = b.length) => { let c = 0xFFFFFFFF; for (let i = 0; i < end; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const u32 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
  const hex = n => n.toString(16).toUpperCase().padStart(8, "0");
  const SEM_ASSINATURA = 0x1D8A5220;      // cópia sem a assinatura do cabeçalho: o patch dá o mesmo resultado (tools/patch.py)

  function applyBps(src, patch) {
    if (String.fromCharCode(...patch.slice(0, 4)) !== "BPS1") throw "O arquivo do patch não é um BPS.";
    const n = patch.length;
    if (crc32(patch, n - 4) !== u32(patch, n - 4)) throw "O patch veio corrompido. Recarregue a página e tente de novo.";
    let p = 4;
    const num = () => { let d = 0, s = 1; for (;;) { const x = patch[p++]; d += (x & 0x7f) * s; if (x & 0x80) return d; s *= 128; d += s; } };
    if (num() !== src.length) throw "O tamanho da ROM é diferente do esperado (arquivo cortado ou de outra versão?).";
    const out = new Uint8Array(num());
    const meta = num(); p += meta;
    let o = 0, sr = 0, tr = 0;
    while (p < n - 12) {
      const d = num(), act = d & 3, len = Math.floor(d / 4) + 1;
      if (act === 0) { out.set(src.subarray(o, o + len), o); o += len; }
      else if (act === 1) { out.set(patch.subarray(p, p + len), o); p += len; o += len; }
      else { const v = num(), off = (v & 1 ? -1 : 1) * Math.floor(v / 2);
        if (act === 2) { sr += off; out.set(src.subarray(sr, sr + len), o); sr += len; o += len; }
        else { tr += off; for (let i = 0; i < len; i++) out[o++] = out[tr++]; } }
    }
    if (crc32(out) !== u32(patch, n - 8)) throw "O resultado não bateu com o esperado. Nada foi salvo.";
    return out;
  }

  const $ = id => document.getElementById(id);
  const passo = (i, cls, txt) => { const el = $("s" + i); el.className = "passo " + cls; if (txt) el.textContent = txt; };
  const msg = (t, cls) => { $("msg").textContent = t; $("msg").className = "msg " + (cls || ""); };
  let rom = null, resultado = null;

  async function lerZipOuNds(file) {
    return new Uint8Array(await file.arrayBuffer());
  }

  async function comRom(file) {
    resultado = null; $("salvar").hidden = true; $("manual").hidden = true;
    passo(1, "vez", "1. Conferindo a ROM…"); passo(2, "", "2. Baixar o patch"); passo(3, "", "3. Aplicar e conferir o resultado"); msg("");
    rom = await lerZipOuNds(file);
    const titulo = String.fromCharCode(...rom.slice(0, 12)).replace(/\0/g, ""), codigo = String.fromCharCode(...rom.slice(12, 16));
    if (codigo !== "CPUE") {
      passo(1, "bad", `1. ROM errada: ${titulo || "?"} (${codigo})`);
      msg("O patch precisa da Pokémon Platinum (US), a versão americana.", "bad"); return;
    }
    passo(1, "ok", `1. ${titulo} (${codigo}), ${(rom.length / 1048576).toFixed(0)} MiB`);
    passo(2, "vez", "2. Baixando o patch…");
    try {
      const r = await fetch("stolen_spring.bps");
      if (!r.ok) throw 0;
      await comPatch(new Uint8Array(await r.arrayBuffer()));
    } catch (e) {
      if (typeof e === "string") return;
      passo(2, "bad", "2. Não consegui baixar o patch");
      $("manual").hidden = false;
    }
  }

  async function comPatch(bps) {
    passo(2, "ok", `2. Patch baixado (${(bps.length / 1048576).toFixed(1)} MB)`);
    const esperado = u32(bps, bps.length - 12), lido = crc32(rom);
    if (lido !== esperado && lido !== SEM_ASSINATURA) {
      passo(3, "bad", "3. Esta ROM não serve");
      msg(rom[0x1E] ? "Sua ROM é da segunda tiragem americana (Rev 1). O patch só serve na primeira (Rev 0)."
        : `O CRC32 da sua ROM é ${hex(lido)}, e o patch espera ${hex(esperado)}. Use um dump limpo, sem nenhum outro patch.`, "bad");
      throw "rom";
    }
    passo(3, "vez", "3. Aplicando…");
    await new Promise(r => setTimeout(r, 30));
    try {
      resultado = applyBps(rom, bps);
      passo(3, "ok", "3. Aplicado e conferido");
      msg("Pronto! Clique em salvar e abra o arquivo no seu emulador.", "ok");
      $("salvar").hidden = false;
    } catch (e) { passo(3, "bad", "3. Falhou"); msg(String(e), "bad"); throw "falhou"; }
  }

  $("rom").onchange = e => e.target.files[0] && comRom(e.target.files[0]);
  $("bps").onchange = async e => { if (e.target.files[0] && rom) { try { await comPatch(new Uint8Array(await e.target.files[0].arrayBuffer())); } catch (_) {} } };
  const drop = $("drop");
  drop.ondragover = e => { e.preventDefault(); drop.classList.add("sobre"); };
  drop.ondragleave = () => drop.classList.remove("sobre");
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove("sobre"); if (e.dataTransfer.files[0]) comRom(e.dataTransfer.files[0]); };
  $("salvar").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([resultado])); a.download = "stolen_spring.nds"; a.click();
  };
})();
