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
  const col = db.collection('data/users/' + id), LIM = 250000, gravado = new Map(); let pode = false, fila = Promise.resolve(), espera = null;
  const limpo = () => { const x = JSON.parse(JSON.stringify(Memoria.S)); delete x.cfg.chave; return x; };
  // um documento para o progresso e um por pasta; só grava o que mudou, um de cada vez
  const grava = (doc, t, dados) => { const s = JSON.stringify(dados); if (gravado.get(doc) === s || s.length > LIM) return; gravado.set(doc, s); fila = fila.then(() => col.doc(doc).set({ t, dados: s })).catch(() => { gravado.delete(doc); }); };
  const professor = () => { if (pode) grava('professor', Memoria.S.t, limpo()); };
  const pastas = () => { if (!pode) return; const vivos = new Set(folders.map(f => 'pasta-' + String(f.id).replace(/[^\w.-]/g, '_'))); folders.forEach(f => grava('pasta-' + String(f.id).replace(/[^\w.-]/g, '_'), Date.now(), f)); for (const d of [...gravado.keys()]) if (d.startsWith('pasta-') && !vivos.has(d)) { gravado.delete(d); fila = fila.then(() => col.doc(d).delete()).catch(() => {}); } };
  try {
    const r = await col.get(), por = {}; r.docs.forEach(d => { por[d.id] = d.data(); }); const p = por.professor;
    if (p && p.t > (Memoria.S.t || 0) && !Prof.T) { Memoria.trocar(JSON.parse(p.dados)); Memoria.S.t = p.t; Prof.atualizar(); }
    const rem = Object.keys(por).filter(k => k.startsWith('pasta-')); rem.forEach(k => gravado.set(k, por[k].dados));
    if (!folders.length && rem.length) { rem.forEach(k => folders.push(JSON.parse(por[k].dados))); save(); renderLibrary(); }
    pode = !r.metadata.fromCache; ProfNuvem.ligada = pode; if (pode) { professor(); pastas(); }
  } catch (e) { return; }
  Memoria.aoSalvar(professor); mudou = () => { clearTimeout(espera); espera = setTimeout(pastas, 2000); };
})();
})(window);
