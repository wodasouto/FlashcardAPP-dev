/* Só na versão aberta dentro do Claude: guarda o progresso e os baralhos num banco privado seu
   (vale em qualquer aparelho) e salva arquivos pelo Claude. No GitHub Pages este arquivo não faz nada. */
(function (G) {
'use strict';
let dl = null, mudou = null;
G.ProfNuvem = {
  ligada: false, noClaude: !!(G.claude && G.claude.use),
  // devolve true se o Claude assumiu o download (a página hospedada não pode baixar sozinha)
  baixar(nome, blob) { if (!dl) return false; dl.save({ filename: nome, data: blob }).then(() => Prof.aviso('Arquivo salvo.'), e => { if (!e || e.code !== 'declined') Prof.aviso('Não consegui salvar o arquivo aqui.'); }); return true; },
  mudouCartoes() { if (mudou) mudou(); }
};
if (!ProfNuvem.noClaude) return;
const usar = n => G.claude.use(n).catch(() => null);
(async () => {
  usar('downloads').then(x => { dl = x; });
  const [db, user] = await Promise.all([usar('db'), usar('user')]); if (!db || !user) return;
  const id = await user.id().catch(() => null); if (!id) return;
  let ult = 0; try { ult = +localStorage.getItem('prof_sinc') || 0; } catch (e) {} const lembra = t => { ult = t; try { localStorage.setItem('prof_sinc', t); } catch (e) {} };      // carimbo da última versão igual aqui e no banco
  const col = db.collection('data/users/' + id), LIM = 250000, gravado = new Map(); let pode = false, fila = Promise.resolve(), espera = null;
  const limpo = () => { const x = JSON.parse(JSON.stringify(Memoria.S)); delete x.cfg.chave; return x; };
  // um documento para o progresso e um por pasta; só grava o que mudou, um de cada vez
  const grava = (doc, t, dados) => { const s = JSON.stringify(dados); if (gravado.get(doc) === s || s.length > LIM) return; gravado.set(doc, s); fila = fila.then(() => col.doc(doc).set({ t, dados: s })).then(() => { if (doc === 'professor') lembra(t); }).catch(() => { gravado.delete(doc); }); };
  const professor = () => { if (pode) grava('professor', Memoria.S.t, limpo()); };
  const pastas = () => { if (!pode) return; const vivos = new Set(folders.map(f => 'pasta-' + String(f.id).replace(/[^\w.-]/g, '_'))); folders.forEach(f => grava('pasta-' + String(f.id).replace(/[^\w.-]/g, '_'), Date.now(), f)); for (const d of [...gravado.keys()]) if (d.startsWith('pasta-') && !vivos.has(d)) { gravado.delete(d); fila = fila.then(() => col.doc(d).delete()).catch(() => {}); } };
  /* Progresso que veio do banco. Só lá mudou: vale o de lá. Os dois mudaram: junta. No meio de um treino ou jogo, espera acabar (e nada é gravado por cima). */
  let volta = null; const ocupado = () => Prof.T || (G.Jogos && Jogos.atual) || document.getElementById('jo');
  const receber = (p, inicio) => new Promise(ok => { const tenta = () => { clearTimeout(volta); if (!p || !p.t || p.t === ult) return ok(); if (ocupado()) { pode = false; inicio = false; volta = setTimeout(tenta, 3000); return; } const aqui = inicio ? Memoria.lido : Memoria.S.t; if (p.t === aqui) { lembra(p.t); return ok(); }
    const la = JSON.parse(p.dados), eu = JSON.parse(JSON.stringify(Memoria.S)), n = !aqui || (ult && aqui <= ult) ? la : p.t > aqui ? Memoria.mesclar(la, eu) : Memoria.mesclar(eu, la); if (eu.cfg.chave) n.cfg.chave = eu.cfg.chave; Memoria.trocar(n); lembra(p.t); Prof.atualizar(); ok(); }; tenta(); });
  try {
    const r = await col.get(), por = {}; r.docs.forEach(d => { por[d.id] = d.data(); }); const p = por.professor;
    await receber(p, true);
    const rem = Object.keys(por).filter(k => k.startsWith('pasta-')); rem.forEach(k => gravado.set(k, por[k].dados));
    if (!folders.length && rem.length) { rem.forEach(k => folders.push(JSON.parse(por[k].dados))); save(); renderLibrary(); }
    pode = !r.metadata.fromCache; ProfNuvem.ligada = pode; if (pode) { professor(); pastas(); }
  } catch (e) { return; }
  Memoria.aoSalvar(professor); // voltou para o app: outro aparelho pode ter estudado nesse meio-tempo
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; col.doc('professor').get().then(s => { if (!s.exists || (s.metadata && s.metadata.fromCache)) return; const d = s.data(); if (d.t !== ult) receber(d, false).then(() => { pode = true; professor(); }); }).catch(() => {}); });
  mudou = () => { clearTimeout(espera); espera = setTimeout(pastas, 2000); };
})();
})(window);
