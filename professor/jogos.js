/* Jogos: a aba, o palco comum (placar, vidas, pausa, tela final) e os efeitos sonoros. Cada jogo se registra em Jogos.lista. */
(function (G) {
'use strict';
const { $, $$, esc, el, S, lang, cfg, IDIOMA, aviso, perguntar, treinar } = Prof;
const lista = [], reduz = matchMedia('(prefers-reduced-motion: reduce)');
const dados = (id, l = lang()) => { const j = S().jogos || (S().jogos = {}), x = j[id] || (j[id] = {}); return x[l] || (x[l] = { rec: 0, vezes: 0 }); };

/* ═══ efeitos sonoros: tudo sintetizado, sem arquivo ═══ */
function tom(c, f, t, d, tipo = 'sine', v = .12, f2) { const o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .02); }
let ruidoBuf = null;
function ruido(c, t, d, f1, f2, v = .2) { if (!ruidoBuf) { ruidoBuf = c.createBuffer(1, c.sampleRate * .5, c.sampleRate); const a = ruidoBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruidoBuf; b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(f1, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(c.destination); s.start(t); s.stop(t + d); }
const SFX = {
  pop: (c, t, n) => { tom(c, 420 + 45 * n, t, .09, 'sine', .2, 1250 + 70 * n); ruido(c, t, .05, 2600, 900, .1); },
  certo: (c, t, n) => { tom(c, 659 + 20 * n, t, .13, 'triangle', .14); tom(c, 988 + 30 * n, t + .07, .2, 'triangle', .14); },
  erro: (c, t) => { tom(c, 196, t, .22, 'triangle', .16, 118); tom(c, 185, t + .03, .22, 'square', .035, 110); },
  escapou: (c, t) => tom(c, 520, t, .35, 'sine', .1, 170),
  estrela: (c, t) => [784, 1175, 1568, 2093].forEach((f, i) => tom(c, f, t + i * .055, .22, 'sine', .09)),
  tique: (c, t) => tom(c, 1500, t, .03, 'square', .03),
  carta: (c, t) => { ruido(c, t, .09, 900, 2600, .22); tom(c, 180, t, .07, 'sine', .14, 90); },
  corte: (c, t) => { ruido(c, t, .16, 6500, 1400, .3); tom(c, 1900, t, .12, 'sine', .04, 700); },
  come: (c, t, n) => tom(c, 392 * Math.pow(1.122, n), t, .12, 'triangle', .16, 392 * Math.pow(1.122, n) * 1.5),
  golpe: (c, t) => { ruido(c, t, .12, 3200, 500, .32); tom(c, 160, t + .02, .16, 'sine', .3, 55); },
  critico: (c, t) => { ruido(c, t, .2, 7000, 600, .36); tom(c, 220, t + .02, .24, 'sine', .32, 45); tom(c, 1320, t + .05, .3, 'triangle', .08); },
  dano: (c, t) => { ruido(c, t, .16, 700, 180, .36); tom(c, 130, t, .22, 'sawtooth', .08, 60); },
  magia: (c, t) => [440, 554, 659, 880, 1109].forEach((f, i) => tom(c, f, t + i * .04, .3, 'sine', .07)),
  cura: (c, t) => [523, 659, 784].forEach((f, i) => tom(c, f, t + i * .09, .35, 'sine', .1)),
  moeda: (c, t) => { tom(c, 1175, t, .06, 'triangle', .1); tom(c, 1760, t + .06, .22, 'triangle', .1); },
  nivel: (c, t) => { [392, 494, 587, 784, 988, 1175].forEach((f, i) => tom(c, f, t + i * .085, .34, 'triangle', .12)); [784, 988, 1175].forEach(f => tom(c, f, t + .56, .7, 'sine', .08)); },
  vitoria: (c, t) => { [[440, 0], [587, .12], [740, .24], [880, .36], [740, .5], [880, .62]].forEach(([f, d]) => tom(c, f, t + d, .24, 'triangle', .13)); [587, 740, 880].forEach(f => tom(c, f, t + .8, .7, 'sine', .08)); },
  derrota: (c, t) => [392, 349, 311, 262].forEach((f, i) => tom(c, f, t + i * .17, .32, 'triangle', .11))
};
function sfx(nome, n = 0) { if (cfg('efeitos') === 0) return; try { const c = Voz.audio(); if (c.state !== 'running') c.resume(); SFX[nome](c, c.currentTime + .005, Math.min(n, 12)); } catch (e) {} }

/* ═══ palco ═══ */
let P = null;
const CORACAO = c => `<svg viewBox="0 0 24 24" width="19" height="19" class="${c ? '' : 'vazio'}" aria-hidden="true"><path d="M12 21C5 15.500 2.500 12 2.500 8.300A5 5 0 0 1 12 6.200a5 5 0 0 1 9.500 2.100C21.500 12 19 15.500 12 21z"/></svg>`;
/* o: {id, titulo, vidas, aoSair(), confirma} → objeto usado pelos jogos */
function palco(o) {
  if (P) P.fechar(true);
  const l = lang(), d = el(`<div id="jg" class="jg jg-${o.id} ${cfg('furi') ? '' : 'sem-furi'}" data-l="${l}"><div class="jg-topo"><button class="pf-x" aria-label="Sair do jogo">✕</button><div class="jg-titulo">${o.titulo || ''}</div>${l === 'ja' && !o.semFuri ? `<button class="jg-furi ${cfg('furi') ? 'on' : ''}" aria-label="Mostrar leitura" aria-pressed="${!!cfg('furi')}">あ</button>` : ''}<div class="jg-vidas" role="img"></div><b class="jg-pts" aria-live="off"></b></div><div class="jg-area"></div><div class="jg-pe"></div></div>`);
  document.body.append(d); document.documentElement.classList.add('pf-aberto');
  const temporizadores = new Set(); let raf = 0, ult = 0, marca = Date.now(), passos = null;
  const X = P = {
    l, id: o.id, d, area: $('.jg-area', d), pe: $('.jg-pe', d), vivo: true, pausado: false, pts: 0, vidas: o.vidas || 0, maxVidas: Math.max(o.vidas || 0, 5), combo: 0, melhorCombo: 0, certas: [], erradas: [], estado: {},
    titulo(t) { $('.jg-titulo', d).innerHTML = t; },
    pintaVidas() { const v = $('.jg-vidas', d); if (!o.vidas) return; v.innerHTML = Array.from({ length: Math.max(o.vidas, X.vidas) }, (_, i) => CORACAO(i < X.vidas)).join(''); v.setAttribute('aria-label', X.vidas + ' vidas'); },
    placar(n) { X.pts = n; const e = $('.jg-pts', d); e.textContent = n; e.classList.remove('pula'); void e.offsetWidth; e.classList.add('pula'); },
    soma(n) { X.placar(X.pts + n); },
    acertou(x) { X.combo++; X.melhorCombo = Math.max(X.melhorCombo, X.combo); if (x && !X.erradas.includes(x) && !X.certas.includes(x)) X.certas.push(x); },
    errou(x) { X.combo = 0; if (x) { const i = X.certas.indexOf(x); if (i >= 0) X.certas.splice(i, 1); if (!X.erradas.includes(x)) X.erradas.push(x); } },
    perdeVida() { if (!o.vidas || X.vidas <= 0) return X.vidas; X.vidas--; X.pintaVidas(); d.classList.remove('treme'); void d.offsetWidth; d.classList.add('treme'); return X.vidas; },
    ganhaVida() { if (X.vidas < X.maxVidas) { X.vidas++; X.pintaVidas(); return true; } return false; },
    depois(ms, f) { const t = setTimeout(() => { temporizadores.delete(t); if (X.vivo) f(); }, ms); temporizadores.add(t); return t; },
    cancela(t) { clearTimeout(t); temporizadores.delete(t); },
    // laço de animação: f(dt em segundos). Para sozinho quando o app some da tela
    laco(f) { passos = f; ult = 0; const roda = t => { if (!X.vivo || !passos) return; raf = requestAnimationFrame(roda); if (X.pausado) { ult = t; return; } const dt = ult ? Math.min(.05, (t - ult) / 1000) : 0; ult = t; passos(dt); }; cancelAnimationFrame(raf); raf = requestAnimationFrame(roda); },
    paraLaco() { passos = null; cancelAnimationFrame(raf); },
    tempo() { const s = Math.min(180, Math.round((Date.now() - marca) / 1000)); marca = Date.now(); if (s > 1) Memoria.marcar({ seg: s }, l); },
    pausar(v) { if (X.pausado === v || X.acabou) return; X.pausado = v; const p = $('.jg-pausa', d); if (v) { X.tempo(); if (!p && passos) { const b = el('<button class="jg-pausa"><b>Pausado</b>Toque para continuar</button>'); b.onclick = () => X.pausar(false); d.append(b); } } else { marca = Date.now(); if (p) p.remove(); } },
    fechar(mudo) { if (!X.vivo) return; X.vivo = false; X.tempo(); X.paraLaco(); temporizadores.forEach(clearTimeout); Voz.cancelar(); Palavras.descarregar(); document.removeEventListener('visibilitychange', some); if (o.aoSair) o.aoSair(); d.remove(); P = null; if (!mudo) { document.documentElement.classList.remove('pf-aberto'); Prof.atualizar(); if (G.Heroi) Heroi.festejar(); } },
    fim: r => fim(X, r)
  };
  const some = () => { if (document.hidden) X.pausar(true); else if (!passos) X.pausar(false); }; document.addEventListener('visibilitychange', some);
  $('.pf-x', d).onclick = async () => { if (o.confirma && !X.acabou && o.confirma()) { X.pausado = true; const v = await perguntar('Sair do jogo?', `<p>${o.confirma()}</p>`, [['Continuar jogando', 0], ['Sair', 1]]); X.pausado = false; if (!v) return; } X.fechar(); };
  const fu = $('.jg-furi', d); if (fu) fu.onclick = () => { cfg('furi', !cfg('furi')); fu.classList.toggle('on', !!cfg('furi')); fu.setAttribute('aria-pressed', !!cfg('furi')); d.classList.toggle('sem-furi', !cfg('furi')); if (X.aoFuri) X.aoFuri(); };
  X.pintaVidas(); return X;
}
/* Tela final. r: {venceu, titulo, sub, estrelas 0–3, xp, moedas, denovo(), extra (html), unidade (dos pontos), meio: [número, rótulo]} */
function fim(X, r) {
  if (X.acabou) return; X.acabou = true; X.paraLaco(); X.tempo(); Voz.calar(); Palavras.descarregar();
  const D = dados(X.id, X.l), novo = X.pts > (D.rec || 0) && D.vezes > 0; if (X.pts > (D.rec || 0)) D.rec = X.pts; D.vezes++; if (r.guardar) Object.assign(D, r.guardar); Memoria.salvar();
  const xp = r.xp ?? Math.min(45, 5 + X.certas.length), g = G.Heroi ? Heroi.ganhar(xp, r.moedas ?? Math.round(xp / 2), X.id) : null, erradas = X.erradas.slice(0, 8), H = G.Palavras;
  sfx(r.venceu === false ? 'derrota' : 'vitoria');
  const t = el(`<div class="jg-fim" role="dialog" aria-modal="true"><div class="jg-fimcaixa">
    <div class="jg-estrelas" role="img" aria-label="${r.estrelas ?? 1} de 3 estrelas">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= (r.estrelas ?? 1) ? 'on' : ''}" style="--i:${i}"><path d="M12 2.500l2.900 6.100 6.700.8-5 4.600 1.300 6.600L12 17.300 6.100 20.600l1.300-6.600-5-4.600 6.700-.8z"/></svg>`).join('')}</div>
    <h2>${r.titulo || 'Fim de jogo'}</h2>${r.sub ? `<p class="pf-sub">${r.sub}</p>` : ''}
    <div class="pf-nums"><div><b>${X.pts}</b>${r.unidade || (novo ? '<em>recorde!</em>' : `pontos${D.rec ? `, recorde ${D.rec}` : ''}`)}</div><div><b>${r.meio ? r.meio[0] : X.certas.length}</b>${r.meio ? r.meio[1] : X.certas.length === 1 ? 'palavra certa' : 'palavras certas'}</div><div><b>${X.melhorCombo}</b>seguidas</div></div>
    ${g ? Heroi.barraGanho(g) : ''}${r.extra || ''}
    ${erradas.length ? `<div class="pf-papel menor esq"><b>Para rever</b>${erradas.map((x, i) => `<button class="jg-rever" data-i="${i}"><span class="${X.l}" lang="${X.l}">${H.html(x)}</span><small>${esc(x.pt)}</small><i>🔊</i></button>`).join('')}</div>` : ''}
    <div class="jg-fimbts">${erradas.length ? '<button class="pf-bt" data-a="falar">🎤 Falar as que errei</button>' : ''}<div class="pf-bts"><button class="pf-bt" data-a="sair">Sair</button><button class="pf-bt forte" data-a="denovo">${r.rotulo || 'Jogar de novo'}</button></div></div></div></div>`);
  t.classList.toggle('sem-furi', !cfg('furi') && X.l === 'ja' && !erradas.length); t.style.setProperty('--n', 1); X.d.append(t); $$('.jg-rever', t).forEach(b => b.onclick = () => H.falar(erradas[+b.dataset.i]));
  $('[data-a=sair]', t).onclick = () => X.fechar(); $('[data-a=denovo]', t).onclick = () => { X.fechar(true); r.denovo(); };
  const f = $('[data-a=falar]', t); if (f) f.onclick = () => { X.fechar(true); document.documentElement.classList.remove('pf-aberto'); treinar({ titulo: 'Palavras do jogo', solto: 1, l: X.l, passos: erradas.map(x => ({ t: 'falar', id: x.id, m: 'ver' })), aoSair: () => { if (G.Heroi) Heroi.festejar(); } }); };
}
/* Palavras que aparecem pela primeira vez são apresentadas antes de valer ponto */
function apresentar(X, novas, titulo, depois) {
  if (!novas.length) return depois(); const H = Palavras; X.pausado = true;
  const t = el(`<div class="jg-novas" role="dialog" aria-modal="true"><div><h3>${titulo}</h3><p class="pf-sub">Toque para ouvir. Elas vão aparecer agora.</p><div class="jg-cartoes">${novas.map((x, i) => `<button data-i="${i}"><i>${x.fig || '✨'}</i><b class="${X.l}" lang="${X.l}">${H.html(x)}</b>${X.l === 'ja' ? '' : `<em>${G.Figurada ? esc(Figurada(x.w)) : ''}</em>`}<small>${esc(x.pt)}</small></button>`).join('')}</div><button class="pf-bt forte grande">Vamos lá</button></div></div>`);
  $$('[data-i]', t).forEach(b => b.onclick = () => { H.falar(novas[+b.dataset.i]); b.classList.add('ouviu'); }); $('.pf-bt', t).onclick = () => { t.remove(); X.pausado = false; depois(); }; X.d.append(t); $('.pf-bt', t).focus({ preventScroll: true });
}

/* ═══ tela inteira em canvas, com nitidez de retina ═══ */
function quadro(X) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), Q = { cv, c, w: 0, h: 0, k: 1, aoMudar: null };
  X.area.append(cv); const mede = () => { const r = X.area.getBoundingClientRect(); if (!r.width) return; Q.k = Math.min(2, devicePixelRatio || 1); Q.w = r.width; Q.h = r.height; cv.width = Math.round(Q.w * Q.k); cv.height = Math.round(Q.h * Q.k); cv.style.width = Q.w + 'px'; cv.style.height = Q.h + 'px'; c.setTransform(Q.k, 0, 0, Q.k, 0, 0); if (Q.aoMudar) Q.aoMudar(); };
  mede(); const ob = new ResizeObserver(mede); ob.observe(X.area); Q.solta = () => ob.disconnect(); return Q;
}
const FONTE = l => l === 'ja' ? '"Noto Sans JP","Hiragino Sans",sans-serif' : '"Inter",system-ui,sans-serif';

/* ═══ a aba ═══ */
function tela(c) {
  const l = lang(), N = Palavras.numeros(l);
  c.innerHTML = `<h1 class="pf-t">Jogos em ${IDIOMA[l].nome}</h1>${G.Jornada ? Jornada.cartao() : ''}${G.Heroi ? Heroi.missoesHTML() : ''}
    <div class="jg-grade">${lista.map(j => { const D = dados(j.id, l); return `<button class="jg-cartao" data-jogo="${j.id}" style="--c1:${j.cor[0]};--c2:${j.cor[1]}"><span class="jg-arte">${j.arte(l)}</span><b>${j.nome(l)}</b><small>${j.sub(l)}</small>${D.rec ? `<em>recorde ${D.rec}</em>` : ''}</button>`; }).join('')}</div>
    <section class="pf-cartao jg-voc"><header><h2>Suas palavras</h2><span>nível ${N.nivel} de 4</span></header><div class="jg-vocbarra"><i style="width:${N.vistas / N.total * 100}%"></i><i class="f" style="width:${N.firmes / N.total * 100}%"></i></div><p class="pf-sub"><b>${N.vistas}</b> de ${N.total} já apareceram, <b>${N.firmes}</b> firmes${N.vencidas ? `, <b>${N.vencidas}</b> pedindo revisão` : ''}. Os jogos escolhem sozinhos as que você está para esquecer.</p></section>
    <button class="pf-link" id="jg-antigos">🃏 Jogar com os meus baralhos</button>`;
  $$('[data-jogo]', c).forEach(b => b.onclick = () => abrir(b.dataset.jogo)); $('#jg-antigos', c).onclick = () => { Prof.ir('cartoes'); const b = document.getElementById('btn-games-hub'); if (b) b.click(); };
  if (G.Jornada) Jornada.ligar(c); if (G.Heroi) Heroi.ligarMissoes(c);
}
function abrir(id) { const j = lista.find(x => x.id === id); if (!j) return; Prof.dicionario(lang()); j.abrir(lang()); }

G.Jogos = { lista, dados, palco, apresentar, quadro, sfx, FONTE, tela, abrir, reduz, get atual() { return P; } };
})(window);
