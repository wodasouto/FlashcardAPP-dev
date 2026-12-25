/* Memória do professor: o que você já sabe, quando revisar, sequência de dias, sons fracos.
   Fica no aparelho (localStorage). Na versão hospedada no Claude, também num banco privado seu. */
(function (G) {
'use strict';
const CHAVE = 'prof_v1', DIA = 864e5;
const nova = () => ({ itens: {}, licao: 1, parte: 0, sons: {}, textos: {}, dialogos: {}, erros: [], total: 0 });
const base = () => ({ v: 1, lang: 'ja', cfg: { meta: 12, tom: 'firme', romaji: true, furi: true, trad: true }, dias: {}, melhor: 0, ja: nova(), en: nova(), t: 0 });
let S = base();
function junta(a, b) { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') junta(a[k], b[k]); else if (b[k] !== undefined) a[k] = b[k]; return a; }
let lido = 0;      // carimbo do que estava guardado ao abrir (a tela Hoje já salva sozinha logo depois)
function abrir() { try { const d = JSON.parse(localStorage.getItem(CHAVE)); if (d && d.v) { S = junta(base(), d); lido = S.t || 0; } } catch (e) {} return S; }
let espera = null; const ouvintes = [];
function salvar() { S.t = Date.now(); try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) {} clearTimeout(espera); espera = setTimeout(() => ouvintes.forEach(f => f(S)), 1500); }
function trocar(d) { if (!d || !d.v) return false; S = junta(base(), d); salvar(); return true; }
/* Dois aparelhos estudaram sem se falar: junta os dois sem perder nada. a é o mais recente (dele valem as preferências), b é o outro. */
function mesclar(a, b) {
  const r = JSON.parse(JSON.stringify(a)), soma = v => v.reduce((x, y) => x + y, 0), por = (x, y, melhor) => { for (const k in y || {}) if (!(k in x) || melhor(y[k], x[k])) x[k] = y[k]; }, mais = (m, n) => m > n, peso = d => (d.falas || 0) * 60 + (d.s || 0);
  r.melhor = Math.max(r.melhor || 0, b.melhor || 0); r.dias = r.dias || {};
  for (const k in b.dias || {}) { const x = r.dias[k] || (r.dias[k] = {}), y = b.dias[k]; for (const c in y) { const v = y[c]; if (Array.isArray(v)) { if (!x[c] || soma(v) > soma(x[c])) x[c] = v; } else if (v && typeof v === 'object') { const f = v.feito || (x[c] && x[c].feito); if (!x[c] || peso(v) > peso(x[c])) x[c] = { ...v }; if (f) x[c].feito = 1; } else if (v && !x[c]) x[c] = v; } }
  for (const l of ['ja', 'en']) {
    const x = r[l] || (r[l] = nova()), y = b[l]; if (!y) continue; const tarde = (m, n) => m[2] > n[2] || (m[2] === n[2] && m[4] + m[5] > n[4] + n[5]), nota = (m, n) => (m.nota || 0) > (n.nota || 0);
    ['itens', 'voc', 'textos', 'dialogos', 'provas', 'sons'].forEach(c => { if (y[c]) por(x[c] || (x[c] = {}), y[c], { itens: tarde, voc: tarde, textos: nota, dialogos: nota, provas: mais, sons: () => false }[c]); });
    if (y.licao > x.licao || (y.licao === x.licao && y.parte > x.parte)) { x.licao = y.licao; x.parte = y.parte; } ['total', 'treinos'].forEach(c => { if (y[c]) x[c] = Math.max(x[c] || 0, y[c]); });
    if (y.hoje && (!x.hoje || y.hoje.d > x.hoje.d || (y.hoje.d === x.hoje.d && ((y.hoje.pronto || 0) > (x.hoje.pronto || 0) || ((y.hoje.pronto || 0) === (x.hoje.pronto || 0) && y.hoje.i > x.hoje.i))))) x.hoje = y.hoje;
  }
  if (b.rpg && (!r.rpg || b.rpg.xp > r.rpg.xp || (r.rpg.tipo < 0 && b.rpg.tipo >= 0))) r.rpg = b.rpg;
  for (const g in b.jogos || {}) { r.jogos = r.jogos || {}; const x = r.jogos[g] || (r.jogos[g] = {}); for (const l in b.jogos[g]) { const y = b.jogos[g][l], z = x[l] || (x[l] = y); for (const c in y) if (typeof y[c] === 'number' && !(z[c] >= y[c])) z[c] = y[c]; } }
  return r;
}

/* ── datas (sempre pelo dia local) ── */
const chaveDia = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
const diaN = k => { const [a, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(a, m - 1, d) / DIA); };
const hojeN = () => diaN(chaveDia());

/* ── FSRS-6 (o agendador do Anki), pesos padrão, retenção-alvo 90% ── */
const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const DEC = -W[20], FAT = Math.pow(.9, 1 / DEC) - 1, lim = (x, a, b) => Math.min(b, Math.max(a, x)), r8 = x => Math.round(x * 1e8) / 1e8;
const D0 = g => W[4] - Math.exp((g - 1) * W[5]) + 1;
const lembranca = (dias, s) => Math.pow(1 + FAT * dias / s, DEC);
// c: [estabilidade, dificuldade, dia da última revisão, dia de vencer, acertos, lapsos]
function revisar(c, g, dia = hojeN(), alvo = .9) {
  let s, d;
  if (!c) { s = Math.max(W[g - 1], .1); d = lim(r8(D0(g)), 1, 10); c = [0, 0, 0, 0, 0, 0]; }
  else {
    const t = Math.max(0, dia - c[2]), R = lembranca(t, c[0]); s = c[0]; d = c[1];
    if (t === 0) { let k = Math.pow(s, -W[19]) * Math.exp(W[17] * (g - 3 + W[18])); if (g >= 3) k = Math.max(k, 1); s = s * k; }
    else if (g > 1) s = s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp((1 - R) * W[10]) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
    else s = Math.min(W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp((1 - R) * W[14]), s / Math.exp(W[17] * W[18]));
    const dd = -W[6] * (g - 3), nd = d + dd * (10 - d) / 9; d = lim(r8(W[7] * D0(4) + (1 - W[7]) * nd), 1, 10);
  }
  s = lim(r8(s), .001, 36500);
  const int = g === 1 ? 1 : lim(Math.round(s / FAT * (Math.pow(alvo, 1 / DEC) - 1)), 1, 365);
  return [s, d, dia, dia + int, c[4] + (g > 1 ? 1 : 0), c[5] + (g === 1 && c[4] ? 1 : 0)];
}

/* ── itens ── */
const M = l => S[l || S.lang];
function registrar(id, g, l) { const m = M(l); if (id.startsWith('w:')) { const v = m.voc || (m.voc = {}), w = id.slice(2); if (!v[w] || v[w][2] !== hojeN()) v[w] = revisar(v[w], g).map(x => Math.round(x * 1000) / 1000); salvar(); return v[w]; } m.itens[id] = revisar(m.itens[id], g); salvar(); return m.itens[id]; }
function vencidos(l) { const m = M(l), h = hojeN(); return Object.keys(m.itens).filter(i => m.itens[i][3] <= h).sort((a, b) => m.itens[a][3] - m.itens[b][3] || m.itens[a][0] - m.itens[b][0]); }

/* ── dias, sequência e meta ── */
function dia(k = chaveDia()) { return S.dias[k] || (S.dias[k] = {}); }
const ganchos = [];      // quem quer saber do estudo (o personagem ganha experiência com isso)
function marcar(o, l = S.lang) { const d = dia(), x = d[l] || (d[l] = { s: 0, falas: 0, soma: 0, n: 0 }); if (o.seg) x.s += o.seg; if (o.fala) { x.falas++; M(l).total++; } if (o.nota != null) { x.soma += o.nota; x.n++; } if (o.ini) d.ini = 1; const antes = !!x.feito; if (o.feito) { x.feito = 1; d.feito = 1; } ganchos.forEach(f => f(o, l, antes)); salvar(); return d; }
const feito = k => !!(S.dias[k] && S.dias[k].feito);
const maisDias = (k, n) => { const [a, m, d] = k.split('-').map(Number), x = new Date(a, m - 1, d + n); return chaveDia(x); };
function sequencia() { let k = chaveDia(), n = 0; if (!feito(k)) k = maisDias(k, -1); while (feito(k)) { n++; k = maisDias(k, -1); } if (n > S.melhor) { S.melhor = n; } return n; }
// Dias parados: desde o último treino completo, sem contar hoje
function parado() { const ks = Object.keys(S.dias).filter(feito).sort(); if (!ks.length) return -1; return Math.max(0, hojeN() - diaN(ks[ks.length - 1]) - 1); }

/* ── sons fracos: [acertos, erros], com o passado pesando menos ── */
function som(id, ok, l) { const m = M(l).sons, x = m[id] || (m[id] = [0, 0]); x[0] *= .94; x[1] *= .94; x[ok ? 0 : 1]++; m[id] = x.map(v => Math.round(v * 1000) / 1000); }
function sonsFracos(l) { const m = M(l).sons; return Object.keys(m).map(id => ({ id, erro: (m[id][1] + .3) / (m[id][0] + m[id][1] + 1), n: m[id][0] + m[id][1] })).filter(x => m[x.id][1] >= .8).sort((a, b) => b.erro * Math.min(b.n, 6) - a.erro * Math.min(a.n, 6)); }
function errou(o, l) { const e = M(l).erros; const i = e.findIndex(x => x.id === o.id); if (i >= 0) e.splice(i, 1); e.unshift({ ...o, d: chaveDia() }); if (e.length > 60) e.length = 60; }
function acertou(id, l) { const e = M(l).erros, i = e.findIndex(x => x.id === id); if (i >= 0) e.splice(i, 1); }

G.Memoria = { abrir, salvar, trocar, mesclar, get S() { return S; }, get lido() { return lido; }, M, revisar, registrar, vencidos, dia, marcar, feito, sequencia, parado, maisDias, chaveDia, hojeN, diaN, som, sonsFracos, errou, acertou, aoSalvar: f => ouvintes.push(f), aoMarcar: f => ganchos.push(f) };
})(typeof window === 'undefined' ? globalThis : window);
