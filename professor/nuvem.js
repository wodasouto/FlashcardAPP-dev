/* Só na versão aberta dentro do Claude: guarda o progresso num banco privado seu (vale em qualquer aparelho)
   e salva o backup pelo Claude. No GitHub Pages este arquivo não faz nada. */
(function (G) {
'use strict';
let dl = null; G.ProfNuvem = { baixar(nome, blob) { if (!dl) return false; Promise.resolve(dl.save ? dl.save(blob, nome) : dl.download(blob, nome)).catch(() => Prof.aviso('Não consegui salvar o arquivo.')); return true; }, ligada: false };
if (!G.claude || !claude.use) return;
const usar = n => claude.use(n).catch(() => null);
(async () => {
  usar('downloads').then(x => { dl = x; });
  const [db, user] = await Promise.all([usar('db'), usar('user')]); if (!db || !user) return;
  let id; try { id = await user.id(); } catch (e) { return; } if (!id) return;
  const ref = db.doc(`data/users/${id}/professor`), refC = db.doc(`data/users/${id}/cartoes`), limpo = () => { const x = JSON.parse(JSON.stringify(Memoria.S)); delete x.cfg.chave; return x; };
  let pode = false, fila = Promise.resolve();
  const guardar = () => { if (!pode) return; fila = fila.then(() => ref.set({ t: Memoria.S.t, dados: JSON.stringify(limpo()) })).then(() => refC.set({ t: Date.now(), dados: JSON.stringify(folders) })).catch(() => {}); };
  try {
    const [a, b] = await Promise.all([ref.get(), refC.get()]), fresco = s => !(s.metadata && s.metadata.fromCache);
    if (a.exists && a.data().t > (Memoria.S.t || 0)) { Memoria.trocar(JSON.parse(a.data().dados)); Prof.atualizar(); }
    if (b.exists && !folders.length) { folders.push(...JSON.parse(b.data().dados)); save(); renderLibrary(); }
    pode = fresco(a); ProfNuvem.ligada = pode; if (pode && (!a.exists || a.data().t < Memoria.S.t)) guardar();
  } catch (e) { return; }
  Memoria.aoSalvar(guardar);
})();
})(window);
