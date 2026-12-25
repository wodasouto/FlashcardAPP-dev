/* Modo Falar nos cartões do app: você responde pelo microfone e o app corrige a pronúncia. */
(function (G) {
'use strict';
const area = () => document.getElementById('fala-area'); let mic = null, vez = 0;
function fechar() { vez++; if (mic) mic.fechar(); mic = null; const a = area(); if (a) { a.classList.remove('visible'); a.innerHTML = ''; } }
function abrir(card) {
  const eu = ++vez, a = area(), idx = queue[cursor], l = folderLang(folders[activeFolderIdx]), f = Prof.deCartao(card, null, l), alvos = [f.j, ...(f.a || [])]; let tent = 0, passou = false;
  a.classList.add('visible'); a.innerHTML = '<div class="pf-saida"></div><div class="d"></div>'; Prof.dicionario(l);
  const d = a.querySelector('.d'), saida = a.querySelector('.pf-saida'), diz = v => Voz.falar(Prof.falavel(f.j, l), l, { vel: v });
  // revela o verso sem contar ponto; no modo invertido o som é a resposta, então só depois
  const virar = () => { document.getElementById('card-inner').classList.add('flipped'); flipped = true; syncSpeakBtn(); };
  function escuta() {
    d.innerHTML = ''; const livre = !opts.invert || tent > 0; mic = Prof.doca(d, { l, alvos, silencio: 1200, teto: 9000, ouvir: livre ? () => diz(1) : null, devagar: livre ? () => diz(.6) : null, pronto });
    const b = document.createElement('button'); b.className = 'pf-link'; b.textContent = 'Não sei'; b.onclick = () => { virar(); if (opts.sound) diz(.85); fim(false); }; d.append(b);
  }
  function pronto(r) {
    if (eu !== vez) return; tent++; passou = passou || Prof.passou(r.nota); Prof.contabilizar(l, null, r); mic.fechar(); virar(); Voz.bip(Prof.passou(r.nota) ? 'certo' : 'quase');
    const fr = Prof.fraseHTML({ j: r.alvo || f.j, r: '' }, l); saida.innerHTML = Prof.painel(r, l) + `<div class="pf-papel menor">${fr}</div>`; saida.querySelector('.pf-papel .pf-frase').dataset.j = r.alvo || f.j; Prof.pintar(saida.querySelector('.pf-papel'), r, l);
    if (!Prof.passou(r.nota) && opts.sound) setTimeout(() => eu === vez && diz(.75), 450);
    if (Prof.passou(r.nota) || tent >= 3) fim(passou); else Prof.botoes(d, [['Seguir', () => conta(false)], ['🎤 Tentar de novo', () => { saida.innerHTML = ''; escuta(); mic.escutar(); }]]);
  }
  const fim = ok => Prof.botoes(d, [['🔊 Ouvir', () => diz(1)], ['Próximo', () => conta(ok)]]);
  function conta(ok) {
    if (eu !== vez) return; (ok ? yesList : noList).push(idx); if (ok) known++; else unknown++; updateStats(known, unknown); if (opts.srs) srsUpdate(activeFolderIdx, idx, ok); updateQuickReview(); advanceCard();
  }
  escuta();
}
G.CartaoFala = { abrir, fechar };
})(window);
