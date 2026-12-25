/* Palavras dos jogos: escolhe o que jogar pelo que está na hora de rever, monta as alternativas
   e registra cada resposta na mesma memória espaçada do resto do app (FSRS). */
(function (G) {
'use strict';
const { mistura, um, tokens, rubi, esc } = Prof;
const KJ = /[一-龯々]/, hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)), r3 = x => Math.round(x * 1000) / 1000;

/* ── banco ── */
// 女の子 + おんなのこ → 女[おんな]の子[こ]
function anota(w, k) {
  if (!k) return w; const ps = w.match(/[一-龯々]+|[^一-龯々]+/g), m = hira(k).match(new RegExp('^' + ps.map(p => KJ.test(p) ? '(.+?)' : hira(p)).join('') + '$')); let i = 1;
  return m ? ps.map(p => KJ.test(p) ? `${p}[${m[i++]}]` : p).join('') : `${w}[${k}]`;
}
const partesPt = pt => pt.replace(/\s*\([^)]*\)/g, '').split(/\s*,\s*/);
const feito = {};
function banco(l) {
  return feito[l] || (feito[l] = Banco[l].p.map(([w, k, pt, fig, tema, nivel, figura, le]) => ({ id: 'w:' + w, l, w, k: k || (l === 'ja' ? w : ''), pt, fig, tema, nivel, figura: !!figura, le: !!le, j: l === 'ja' ? anota(w, k) : w, ps: partesPt(pt) })));
}
const temas = l => Banco[l].temas.map(([id, nome, icone], i) => ({ id, nome, icone, i }));
let IDX = {}; const achar = (id, l) => { if (!IDX[l]) IDX[l] = new Map(banco(l).map(x => [x.id, x])); return IDX[l].get(id); };
// Para as telas de fala do app, uma palavra é uma frase curta
const comoFrase = (id, l) => { const x = achar(id, l); return x && { id, j: x.j, p: x.pt }; };

/* ── memória ── */
const voc = l => { const m = Memoria.M(l); return m.voc || (m.voc = {}); }, hj = () => Memoria.hojeN();
let sujo = null; const salvar = () => { if (!sujo) sujo = setTimeout(() => { sujo = null; Memoria.salvar(); }, 3000); };      // no meio do jogo, gravar a cada resposta travaria a animação
function descarregar() { if (sujo) { clearTimeout(sujo); sujo = null; Memoria.salvar(); } }
/* Só a primeira resposta do dia mexe no intervalo; errar depois disso antecipa a revisão para amanhã. */
function resposta(x, certo, o = {}) {
  const v = voc(x.l), c = v[x.w], h = hj(), d = Memoria.dia(), n = d['v' + x.l] || (d['v' + x.l] = [0, 0, 0]);      // hoje: [certas, erradas, novas]
  if (!c) { n[2]++; if (G.Heroi) Heroi.conta('novas'); } n[certo ? 0 : 1]++;
  if (!c || c[2] !== h) v[x.w] = Memoria.revisar(c, certo ? (o.facil ? 4 : o.ajuda ? 2 : 3) : 1).map(r3); else if (!certo) { c[3] = Math.min(c[3], h + 1); c[5]++; }
  salvar();
}
// O nível seguinte de palavras abre quando 70% do atual já apareceu
function aberto(l) { const v = voc(l), B = banco(l); for (let n = 1; n < 4; n++) { const t = B.filter(x => x.nivel === n); if (t.filter(x => v[x.w]).length < t.length * .7) return n; } return 4; }
function numeros(l) { const v = voc(l), B = banco(l), h = hj(), cs = B.map(x => v[x.w]).filter(Boolean); return { total: B.length, vistas: cs.length, firmes: cs.filter(c => c[0] >= 14).length, vencidas: cs.filter(c => c[3] <= h).length, nivel: aberto(l) }; }

/* ── escolha ── */
/* o: {tema, filtro(x), novas (máximo), fora: Set de palavras, nivel}. Metade para rever, um terço novas, o resto do que já sabe. */
function escolher(l, n, o = {}) {
  const v = voc(l), h = hj(), ate = o.nivel || aberto(l), serve = x => (!o.fora || !o.fora.has(x.w)) && (o.tema == null || x.tema === o.tema) && (!o.filtro || o.filtro(x));
  const P = banco(l).filter(serve), vistas = P.filter(x => v[x.w]), novas = mistura(P.filter(x => !v[x.w] && x.nivel <= ate)).sort((a, b) => a.nivel - b.nivel);
  const venc = vistas.filter(x => v[x.w][3] <= h).sort((a, b) => v[a.w][3] - v[b.w][3]), fracas = mistura(vistas.filter(x => v[x.w][3] > h && (v[x.w][0] < 4 || v[x.w][5] > v[x.w][4]))), firmes = mistura(vistas.filter(x => v[x.w][3] > h && !fracas.includes(x)));
  const maxN = Math.min(o.novas ?? Math.ceil(n * .35), novas.length), r = [], por = (lista, q) => { for (const x of lista) { if (q <= 0 || r.length >= n) break; if (!r.includes(x)) { r.push(x); q--; } } };
  por(venc, Math.ceil(n * .5)); por(novas, maxN); por(fracas, n); por(venc, n); por(firmes, n); por(novas, n); if (r.length < n) por(mistura(banco(l).filter(x => serve(x))), n);
  return mistura(r);
}
const conflita = (x, y, ouvido) => y.w === x.w || y.ps.some(p => x.ps.includes(p)) || (ouvido && x.l === 'ja' && hira(y.k) === hira(x.k));
/* Alternativas erradas: metade do mesmo tema (exige saber de verdade), metade do que a pessoa já viu */
function iscas(x, n, o = {}) {
  const v = voc(x.l), ok = y => !conflita(x, y, o.ouvido) && (!o.filtro || o.filtro(y)) && !(o.fora && o.fora.has(y.w)), B = banco(x.l).filter(ok), ate = Math.max(x.nivel, aberto(x.l)), r = [];
  const por = (lista, q) => { for (const y of lista) { if (q <= 0 || r.length >= n) break; if (!r.some(z => conflita(z, y, o.ouvido))) { r.push(y); q--; } } };
  por(mistura(B.filter(y => y.tema === x.tema && y.nivel <= ate)), Math.ceil(n * (o.perto ?? .5))); por(mistura(B.filter(y => v[y.w])), n); por(mistura(B.filter(y => y.nivel <= ate)), n); por(mistura(B), n);
  return r;
}

/* ── escrita errada, para "estoure só as que estão certas": os tropeços de quem fala português ── */
const TROCA = { が: 'か', ぎ: 'き', ぐ: 'く', げ: 'け', ご: 'こ', ざ: 'さ', じ: 'し', ず: 'す', ぜ: 'せ', だ: 'た', で: 'て', ど: 'と', ば: 'は', び: 'ひ', ぶ: 'ふ', べ: 'へ', ぼ: 'ほ', か: 'が', き: 'ぎ', く: 'ぐ', こ: 'ご', た: 'だ', て: 'で', と: 'ど', つ: 'す', ち: 'し', ね: 'れ', め: 'ぬ', る: 'ろ', わ: 'ね', は: 'ほ', さ: 'ち', り: 'い' };
function errada(x) {
  const B = banco(x.l), certas = new Set(B.map(y => x.l === 'ja' ? hira(y.k) : y.w.toLowerCase())), ops = [];
  if (x.l === 'ja') {
    const k = x.k, kata = /[ァ-ヶー]/.test(k), h = hira(k), volta = s => kata ? s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)) : s, a = [...h];
    a.forEach((c, i) => { const s = (n, q = 1) => ops.push([...a.slice(0, i), ...n, ...a.slice(i + q)].join('')); if (c === 'っ' || c === 'ー') s([]); if (c === 'う' && i && /[うおこごそぞとどのほぼもよろょゅゆくぐすずつづぬふむる]/.test(a[i - 1])) s([]); if (/[かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(c) && i && !/[っんー]/.test(a[i - 1])) s(['っ', c]); if ('ゃゅょ'.includes(c)) s([{ ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' }[c]]); if (TROCA[c]) s([TROCA[c]]); if (/[おこごとどもよろょ]/.test(c) && a[i + 1] !== 'う') s([c, 'う']); });
    const boas = [...new Set(ops)].filter(s => s && s !== h && !certas.has(s)); return boas.length ? volta(um(boas)) : null;
  }
  const w = x.w, troca = (re, n) => { if (re.test(w)) ops.push(w.replace(re, n)); };
  troca(/([a-z])\1/, '$1'); troca(/ie/, 'ei'); troca(/ei/, 'ie'); troca(/ph/, 'f'); troca(/th/, 't'); troca(/ght/, 'th'); troca(/ck/, 'k'); troca(/([^aeiou])e$/, '$1'); troca(/tion/, 'cion'); troca(/ou/, 'o'); troca(/ea/, 'ee'); troca(/ee/, 'ea'); troca(/oo/, 'u'); troca(/^kn/, 'n'); troca(/^wh/, 'w'); troca(/y$/, 'i'); troca(/le$/, 'el'); troca(/er$/, 'ar'); troca(/ow/, 'ou'); troca(/([aeiou])([lmnprst])([aeiou])/, '$1$2$2$3');
  for (let i = 1; i < w.length - 2; i++) if (w[i] !== w[i + 1] && w[i] !== ' ' && w[i + 1] !== ' ') ops.push(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
  const boas = [...new Set(ops)].filter(s => s !== w && !certas.has(s) && !s.split(' ').every(t => Avaliar.conhece(t))); return boas.length ? um(boas.slice(0, 6)) : null;
}

/* ── exibição e voz ── */
const html = x => x.l === 'ja' ? rubi(tokens(x.j, 'ja')[0], 'ja') : esc(x.w);
const falar = (x, o) => Voz.falar(x.l === 'ja' ? (x.le ? x.w : x.k) : x.w, x.l, o);

G.Palavras = { banco, temas, achar, comoFrase, anota, hira, voc, resposta, descarregar, aberto, numeros, escolher, iscas, conflita, errada, html, falar };
})(window);
