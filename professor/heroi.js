/* O personagem: experiência, níveis, formas, moedas e missões do dia. Tudo que é estudo no app faz ele crescer. */
(function (G) {
'use strict';
const { $, $$, el, esc, S, lang, cfg, aviso } = Prof, { HEROIS, heroi: desenho } = HeroiArte;
/* ── níveis ── */
const custo = n => 40 + 20 * n;      // do nível n para o n + 1
const FORMAS = [[1, 'Aprendiz', '見習[みなら]い', 'Apprentice'], [5, 'Viajante', '旅人[たびびと]', 'Traveler'], [10, 'Guerreiro', '戦士[せんし]', 'Warrior'], [16, 'Guardião', '守[まも]り手[て]', 'Guardian'], [23, 'Comandante', '隊長[たいちょう]', 'Captain'], [31, 'Mestre', '達人[たつじん]', 'Master'], [40, 'Lenda', '伝説[でんせつ]', 'Legend']];
function calc(xp) { let n = 1, r = xp; while (r >= custo(n)) { r -= custo(n); n++; } return { n, r, de: custo(n), k: r / custo(n), forma: forma(n) }; }
const forma = n => { let f = 0; FORMAS.forEach((x, i) => { if (n >= x[0]) f = i; }); return f; };
const titulo = (f, l = lang()) => l === 'ja' ? `<span class="ja" lang="ja">${Prof.rubi(Prof.tokens(FORMAS[f][2], 'ja')[0], 'ja')}</span>` : FORMAS[f][3];
// quem já estudou antes de o personagem existir não começa do zero
function inicio() { let xp = 0; Object.values(S().dias).forEach(d => { if (d.feito) xp += 70; ['ja', 'en'].forEach(l => { if (d[l]) xp += Math.min(40, (d[l].falas || 0) * 2); }); }); return Math.min(700, xp); }
function R() { const r = S().rpg || (S().rpg = { v: 1, tipo: -1, xp: inicio(), moedas: 30, arma: 0, amuletos: [], pocoes: 2, mapa: { ja: { r: 0, n: 0 }, en: { r: 0, n: 0 } }, mis: null, vit: 0, visto: 0 }); if (!r.visto) r.visto = calc(r.xp).n; if (!r.mapa) r.mapa = { ja: { r: 0, n: 0 }, en: { r: 0, n: 0 } }; if (!r.amuletos) r.amuletos = []; return r; }
const tem = a => R().amuletos.includes(a), estado = () => calc(R().xp);
const vidaMax = () => 60 + 8 * estado().n + (tem('vida') ? 25 : 0), ataque = () => 1 + .055 * (estado().n - 1) + .14 * R().arma;
const sprite = (o = {}) => desenho(Math.max(0, R().tipo), { forma: estado().forma, arma: R().arma, ...o });

/* ── ganhar ── */
function ganhar(xp, moedas = 0) {
  const r = R(), antes = calc(r.xp); xp = Math.round(xp * (tem('xp') ? 1.100 : 1)); r.xp += xp; r.moedas += moedas; const depois = calc(r.xp); Memoria.salvar(); return { xp, moedas, antes, depois, subiu: depois.n > antes.n, evoluiu: depois.forma > antes.forma };
}
// o que o personagem ganhou desde um ponto guardado (para o fim do treino, onde a experiência entra aos poucos)
const marco = () => ({ xp: R().xp, moedas: R().moedas }), desde = m => { const antes = calc(m.xp), depois = estado(); return { xp: R().xp - m.xp, moedas: Math.max(0, R().moedas - m.moedas), antes, depois, subiu: depois.n > antes.n, evoluiu: depois.forma > antes.forma }; };
// barra que enche na tela final dos jogos
const barraGanho = g => `<div class="hr-ganho" style="--de:${g.subiu ? 0 : g.antes.k * 100}%;--ate:${g.depois.k * 100}%"><div class="hr-mini">${sprite({ humor: 'feliz' })}</div><div><b>+${g.xp} XP${g.moedas ? ` <span>+${g.moedas} 🪙</span>` : ''}</b><div class="hr-barra"><i></i></div><small>${g.subiu ? `<strong>Subiu para o nível ${g.depois.n}!</strong>` : `nível ${g.depois.n}, faltam ${g.depois.de - g.depois.r} XP`}</small></div></div>`;
/* Subiu de nível: comemora quando a pessoa sai do treino ou do jogo, nunca no meio */
function festejar() {
  const r = R(), n = calc(r.xp), v = r.visto; if (n.n <= v || $('#hr-festa') || Prof.T || Jogos.atual) return; r.visto = n.n; Memoria.salvar(); if (r.tipo < 0) return; const f0 = forma(v), f1 = n.forma, evo = f1 > f0; Jogos.sfx('nivel');
  const d = el(`<div id="hr-festa" class="${evo ? 'evo' : ''}" role="dialog" aria-modal="true"><div class="hr-raios"></div><div class="hr-palco">${evo ? `<div class="hr-antes">${sprite({ forma: f0 })}</div>` : ''}<div class="hr-depois">${sprite({ humor: 'feliz' })}</div></div><small>${evo ? 'Seu personagem evoluiu' : 'Subiu de nível'}</small><h2>${evo ? FORMAS[f1][1] : 'Nível ' + n.n}</h2>${evo ? `<p>${titulo(f1)}, nível ${n.n}</p>` : `<p>Vida ${vidaMax()}, ataque ${Math.round(ataque() * 100)}%${FORMAS[f1 + 1] ? `. Nova forma no nível ${FORMAS[f1 + 1][0]}.` : '.'}</p>`}<button class="pf-bt forte grande">Continuar</button></div>`); $('button', d).onclick = () => { d.remove(); Prof.atualizar(); }; document.body.append(d); $('button', d).focus({ preventScroll: true });
}

/* ── missões do dia ── */
const irJogo = id => () => Jogos.abrir(id), MISSOES = {
  treino: ['Cumpra o treino do dia', 1, '🏮', () => Prof.ir('hoje')], falas: ['Fale 10 vezes no microfone', 10, '🎤', () => Prof.ir('praticar')], novas: ['Conheça 8 palavras novas', 8, '✨', irJogo('bolhas')], batalha: ['Vença 2 batalhas na Jornada', 2, '⚔️', () => Jornada.abrir()],
  bolhas: ['Estoure 30 bolhas certas', 30, '🫧', irJogo('bolhas')], karuta: ['Vença uma partida de karuta', 1, '🎴', irJogo('karuta')], pares: ['Ligue 25 pares', 25, '⚡', irJogo('pares')], dragao: ['Escreva 5 palavras com o dragão', 5, '🐉', irJogo('dragao')], corte: ['Complete 10 frases no Corte', 10, '🎋', irJogo('corte')], shiritori: ['Fale 5 palavras na corrente', 5, '🔗', irJogo('shiritori')]
};
function missoes() {
  const r = R(), hj = Memoria.chaveDia(); if (!r.mis || r.mis.d !== hj) { const s = Memoria.hojeN(), jogos = ['bolhas', 'karuta', 'pares', 'dragao', 'corte', 'shiritori'], meio = ['batalha', 'falas', 'novas']; r.mis = { d: hj, l: ['treino', meio[s % 3], jogos[(s * 5 + 2) % 6]].map(id => [id, 0, 0]), bau: 0 }; const d = S().dias[hj]; if (d && d.feito) { r.mis.l[0][1] = 1; r.mis.l[0][2] = 1; } Memoria.salvar(); } return r.mis;
}
function conta(ev, n = 1) {
  const m = missoes(); let mudou = false; m.l.forEach(x => { const M = MISSOES[x[0]]; if (x[0] !== ev || x[2]) return; x[1] = Math.min(M[1], x[1] + n); mudou = true; if (x[1] >= M[1]) { x[2] = 1; ganhar(25, 20); setTimeout(() => aviso(`Missão cumprida: ${M[0].toLowerCase()}. +25 XP, +20 🪙`, 3600), 400); if (m.l.every(y => y[2]) && !m.bau) { m.bau = 1; R().pocoes++; ganhar(40, 40); setTimeout(() => aviso('Baú do dia: +40 XP, +40 🪙 e uma poção 🧪', 4200), 4200); } } }); if (mudou) Memoria.salvar();
}
function missoesHTML() { const m = missoes(), ok = m.l.filter(x => x[2]).length; return `<section class="pf-cartao hr-missoes"><header><h2>Missões de hoje</h2><span>${ok === 3 ? 'baú aberto 🎁' : `${ok} de 3 · baú no fim 🎁`}</span></header>${m.l.map(x => { const M = MISSOES[x[0]]; return `<button data-mis="${x[0]}" class="${x[2] ? 'ok' : ''}"><i>${x[2] ? '✓' : M[2]}</i><span><b>${M[0]}</b>${M[1] > 1 && !x[2] ? `<u><s style="width:${x[1] / M[1] * 100}%"></s></u>` : ''}</span><small>${x[2] ? 'feita' : M[1] > 1 ? `${x[1]}/${M[1]}` : '+25 XP'}</small></button>`; }).join('')}</section>`; }
const ligarMissoes = c => $$('[data-mis]', c).forEach(b => b.onclick = () => MISSOES[b.dataset.mis][3]());

/* ── todo estudo vira experiência ── */
Memoria.aoMarcar((o, l, jaTinha) => { if (o.fala) { conta('falas'); if (o.nota == null || o.nota >= 70) ganhar(2); } if (o.feito && !jaTinha) { ganhar(70, 40); conta('treino'); } });
const antes = Prof.atualizar; Prof.atualizar = () => { antes(); if (!Prof.T && !Jogos.atual) setTimeout(festejar, 350); };

/* ── faixa na tela Hoje ── */
function faixa() { const r = R(); if (r.tipo < 0) return `<button class="hr-faixa novo" data-heroi><div class="hr-mini">${desenho(0, { forma: 1, arma: 1 })}</div><span><b>Crie seu personagem</b><small>Ele evolui conforme você estuda</small></span><i>›</i></button>`; const n = calc(r.xp); return `<button class="hr-faixa" data-heroi><div class="hr-mini">${sprite()}</div><span><b>Nível ${n.n} · ${FORMAS[n.forma][1]}</b><div class="hr-barra"><i style="width:${n.k * 100}%"></i></div><small>${esc(Jornada.proximo(lang()))}</small></span><i>›</i></button>`; }

G.Heroi = { R, estado, calc, custo, marco, desde, FORMAS, forma, titulo, vidaMax, ataque, tem, sprite, desenho, HEROIS, ganhar, barraGanho, festejar, conta, missoes, missoesHTML, ligarMissoes, faixa };
})(window);
