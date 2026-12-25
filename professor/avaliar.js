/* Avaliador de pronúncia.
   Compara o que o reconhecedor de voz ouviu com o que deveria ser dito, pelo SOM e não pela escrita:
   japonês vira batidas (moras), inglês vira fonemas. Assim 紙/髪/神 valem o mesmo "kami",
   e "there/their" também. Devolve nota, palavras certas/erradas e a dica para cada tipo de erro. */
(function (G) {
'use strict';

const KANJI = /[一-龯々]/, KANA = /[ぁ-んァ-ヶゔー]/, PEQ = /[ゃゅょぁぃぅぇぉゎ]/;
const hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

/* ═══════════ alinhamento genérico ═══════════
   E: sons esperados [{ok:Set de sons aceitos, som, tok}]
   grade: arestas[i] = [{ate, sons:[...]}] do que foi ouvido (um trecho pode ter várias leituras)
   Escolhe a leitura mais próxima do esperado, dando ao aluno o benefício da dúvida. */
const APAGA = .8, SOBRA = .75, SOBRA_BORDA = .25;

function melhorLeitura(E, arestas, N, custo) {
  const P = E.length, D = Array(N + 1).fill(null), B = Array(N + 1).fill(null);
  D[0] = new Float32Array(P + 1); for (let p = 1; p <= P; p++) D[0][p] = p * APAGA;
  for (let i = 0; i < N; i++) {
    if (!D[i]) continue;
    for (const { ate, sons, extra } of arestas[i]) {
      let row = D[i], org = Uint16Array.from({ length: P + 1 }, (_, p) => p);
      for (const h of sons) {
        const nova = new Float32Array(P + 1), o2 = new Uint16Array(P + 1);
        nova[0] = row[0] + SOBRA_BORDA; o2[0] = org[0];
        for (let p = 1; p <= P; p++) {
          let m = row[p] + (p === P ? SOBRA_BORDA : SOBRA), o = org[p];
          const t = row[p - 1] + custo(E[p - 1], h); if (t < m) { m = t; o = org[p - 1]; }
          const d = nova[p - 1] + APAGA; if (d < m) { m = d; o = o2[p - 1]; }
          nova[p] = m; o2[p] = o;
        }
        row = nova; org = o2;
      }
      if (!D[ate]) { D[ate] = new Float32Array(P + 1).fill(1e9); B[ate] = Array(P + 1).fill(null); }
      for (let p = 0; p <= P; p++) if (row[p] + (extra || 0) < D[ate][p] - 1e-6) { D[ate][p] = row[p] + (extra || 0); B[ate][p] = [i, org[p], sons]; }
    }
  }
  if (!D[N]) return [];
  const H = [], W = []; let i = N, p = P;
  while (i > 0) { const b = B[i][p]; if (!b) break; H.unshift(...b[2]); W.unshift(...b[2].map(() => b[0])); i = b[0]; p = b[1]; }
  H.pal = W; return H;      // pal: de que palavra ouvida veio cada som
}

// Alinhamento final som a som: [{e: índice esperado|-1, h: som ouvido|null, ok}]
function alinhar(E, H, custo) {
  const P = E.length, Q = H.length, D = [];
  for (let q = 0; q <= Q; q++) { D.push(new Float32Array(P + 1)); for (let p = 0; p <= P; p++) {
    if (!q) { D[q][p] = p * APAGA; continue; }
    let m = D[q - 1][p] + (p === 0 || p === P ? SOBRA_BORDA : SOBRA);
    if (p) { m = Math.min(m, D[q - 1][p - 1] + custo(E[p - 1], H[q - 1]), D[q][p - 1] + APAGA); }
    D[q][p] = m;
  } }
  const out = []; let q = Q, p = P; const eq = (a, b) => Math.abs(a - b) < 1e-4;
  while (q || p) {
    if (q && p && eq(D[q][p], D[q - 1][p - 1] + custo(E[p - 1], H[q - 1]))) { out.unshift({ e: p - 1, h: H[q - 1], ok: custo(E[p - 1], H[q - 1]) === 0 }); q--; p--; }
    else if (p && eq(D[q][p], D[q][p - 1] + APAGA)) { out.unshift({ e: p - 1, h: null, ok: false }); p--; }
    else { out.unshift({ e: -1, h: H[q - 1], ok: false, pos: p, borda: p === 0 || p === P, q: q - 1 }); q--; }
  }
  return out;
}

/* Junta o alinhamento em palavras com nota */
function notas(E, pares, tokens) {
  const T = tokens.map(t => ({ ...t, bons: 0, total: 0, sobra: 0, disse: [] }));
  pares.forEach(x => {
    if (x.e >= 0) { const t = T[E[x.e].tok]; t.total++; if (x.ok) t.bons++; if (x.h) t.disse.push(x.h); }
    else if (!x.borda) { const t = T[E[x.grudado && x.pos ? x.pos - 1 : Math.min(x.pos, E.length - 1)].tok]; t.sobra += x.grudado ? 2 : 1; t.disse.push(x.h); }
  });
  let b = 0, tot = Math.max(0, pares.filter(x => x.borda).length - 2 - E.length * .15) * .5;
  T.forEach(t => { const n = t.total + t.sobra * .5; t.nota = n ? t.bons / n : 1; b += t.bons; tot += n; t.estado = t.nota > .99 ? 'certo' : t.nota >= .6 ? 'quase' : 'errado'; });
  return { tokens: T, nota: tot ? Math.round(b / tot * 100) : 0 };
}

/* ═══════════ japonês ═══════════ */
const MORA = {};   // mora → [consoante, vogal]
(function () {
  const L = { '': 'あいうえお', k: 'かきくけこ', s: 'さ すせそ', t: 'た  てと', n: 'なにぬねの', h: 'はひ へほ', m: 'まみむめも', y: 'や ゆ よ', r: 'らりるれろ', w: 'わ   を', g: 'がぎぐげご', z: 'ざ ずぜぞ', d: 'だ  でど', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ' };
  for (const c in L) [...L[c]].forEach((k, i) => { if (k !== ' ') MORA[k] = [c, 'aiueo'[i]]; });
  Object.assign(MORA, { 'し': ['sh', 'i'], 'ち': ['ch', 'i'], 'つ': ['ts', 'u'], 'ふ': ['f', 'u'], 'じ': ['j', 'i'], 'ん': ['N', ''], 'っ': ['Q', ''], 'ゔ': ['v', 'u'] });
  const Y = { 'き': 'ky', 'に': 'ny', 'ひ': 'hy', 'み': 'my', 'り': 'ry', 'ぎ': 'gy', 'び': 'by', 'ぴ': 'py', 'し': 'sh', 'ち': 'ch', 'じ': 'j' };
  for (const k in Y) for (const [p, v] of [['ゃ', 'a'], ['ゅ', 'u'], ['ょ', 'o'], ['ぇ', 'e']]) MORA[k + p] = [Y[k], v];
  for (const [b, c] of [['ふ', 'f'], ['う', 'w'], ['ゔ', 'v'], ['て', 't'], ['で', 'd'], ['つ', 'ts']]) for (const [p, v] of [['ぁ', 'a'], ['ぃ', 'i'], ['ぅ', 'u'], ['ぇ', 'e'], ['ぉ', 'o']]) MORA[b + p] = [c, v];
})();
const vogal = m => (MORA[m] || ['', ''])[1];
const VK = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' };

// kana → moras: きょう → [きょ, う]
function moras(k) {
  k = hira(k.normalize('NFKC')).replace(/ぢ/g, 'じ').replace(/づ/g, 'ず').replace(/を/g, 'お').replace(/[^ぁ-んゔー]/g, '');
  const o = []; for (const c of k) { if (PEQ.test(c) && o.length) o[o.length - 1] += c; else o.push(c); } return o;
}
// Sons aceitos em cada posição: vogal longa vale escrita de qualquer jeito (とう = とお = とー)
function esperadoJa(tokens) {
  const E = [];
  tokens.forEach((t, tok) => { const ms = moras(t.k); ms.forEach((m, i) => {
    const ok = new Set([m]), ant = E.length ? vogal(E[E.length - 1].som) || (E[E.length - 1].som === 'ー' && E[E.length - 1].v) : '';
    let longa = false;
    if (ant && (m === 'ー' || m === VK[ant] || (m === 'う' && ant === 'o') || (m === 'い' && ant === 'e')) && (i > 0)) {
      longa = true; ok.add('ー').add(VK[ant]); if (ant === 'o') ok.add('う'); if (ant === 'e') ok.add('い');
    }
    if (i === ms.length - 1 && i > 0) { if (m === 'は') ok.add('わ'); if (m === 'へ') ok.add('え'); } else if (i && i === ms.length - 2 && m === 'へ' && /[はもの]/.test(ms[i + 1])) ok.add('え');      // どこへも
    E.push({ som: m, ok, tok, longa, v: m === 'ー' ? ant : vogal(m), fim: i === ms.length - 1, ini: i === 0 });
  }); });
  return E;
}
function custoJa(e, h) {
  if (e.ok.has(h)) return 0;
  const a = MORA[e.som] || [e.som, ''], b = MORA[h] || [h, ''];
  if (a[0] === b[0] && a[0] !== '' || a[1] && a[1] === b[1]) return .6;
  return 1;
}

// Números: 3時, 20歳, 1人… devolve todas as leituras plausíveis (a grade escolhe a que bate)
const UN = { 0: ['ぜろ', 'れい', 'まる'], 1: ['いち', 'いっ'], 2: ['に'], 3: ['さん'], 4: ['よん', 'し', 'よ'], 5: ['ご'], 6: ['ろく', 'ろっ'], 7: ['なな', 'しち'], 8: ['はち', 'はっ'], 9: ['きゅう', 'く'] };
function numJa(n) {
  if (n < 10) return UN[n];
  const cent = { 1: 'ひゃく', 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' }, mil = { 1: 'せん', 3: 'さんぜん', 8: 'はっせん' };
  let r = [''];
  const mais = l => { r = r.flatMap(a => l.map(b => a + b)); };
  const man = Math.floor(n / 1e4), m = Math.floor(n / 1000) % 10, c = Math.floor(n / 100) % 10, d = Math.floor(n / 10) % 10, u = n % 10;
  if (man) mais(numJa(man).slice(0, 1).map(x => x + 'まん'));
  if (m) mais([mil[m] || UN[m][0] + 'せん']);
  if (c) mais([cent[c] || UN[c][0] + 'ひゃく']);
  if (d) mais((d > 1 ? [UN[d][0]] : ['']).flatMap(x => u ? [x + 'じゅう'] : [x + 'じゅう', x + 'じゅっ']));
  if (u) mais(UN[u]);
  return r;
}
const CONT = { 時間: ['じかん'], 週間: ['しゅうかん'], 分間: ['ふんかん', 'ぷんかん'], か月: ['かげつ'], ヶ月: ['かげつ'], ケ月: ['かげつ'], カ月: ['かげつ'], 番目: ['ばんめ'], 時半: ['じはん'], 時: ['じ'], 分: ['ふん', 'ぷん'], 月: ['がつ', 'げつ'], 日: ['にち', 'か'], 人: ['にん'], 歳: ['さい'], 才: ['さい'], 年: ['ねん'], 円: ['えん'], 個: ['こ'], 本: ['ほん', 'ぽん', 'ぼん'], 枚: ['まい'], 番: ['ばん'], 階: ['かい', 'がい'], 回: ['かい'], 度: ['ど'], 冊: ['さつ'], 台: ['だい'], 杯: ['はい', 'ぱい', 'ばい'], 匹: ['ひき', 'ぴき', 'びき'], 名: ['めい'], つ: [] };
const ESP = { '1人': 'ひとり', '2人': 'ふたり', '20歳': 'はたち', '20才': 'はたち', '1日': 'ついたち', '2日': 'ふつか', '3日': 'みっか', '4日': 'よっか', '5日': 'いつか', '6日': 'むいか', '7日': 'なのか', '8日': 'ようか', '9日': 'ここのか', '10日': 'とおか', '20日': 'はつか', '1つ': 'ひとつ', '2つ': 'ふたつ', '3つ': 'みっつ', '4つ': 'よっつ', '5つ': 'いつつ', '6つ': 'むっつ', '7つ': 'ななつ', '8つ': 'やっつ', '9つ': 'ここのつ' };
const LETRA = { A: 'えー', B: 'びー', C: 'しー', D: 'でぃー', E: 'いー', F: 'えふ', G: 'じー', H: 'えいち', I: 'あい', J: 'じぇー', K: 'けー', L: 'える', M: 'えむ', N: 'えぬ', O: 'おー', P: 'ぴー', Q: 'きゅー', R: 'あーる', S: 'えす', T: 'てぃー', U: 'ゆー', V: 'ぶい', W: 'だぶりゅー', X: 'えっくす', Y: 'わい', Z: 'ぜっと' };

const SURDA = Object.fromEntries([...'がかぎきぐくげけごこざさじしずすぜせぞそだたでてどとばはびひぶふべへぼほぱはぴひぷふぺへぽほ'].reduce((a, c, i, l) => i % 2 ? a : [...a, [c, l[i + 1]]], []));
let LEIT = null;      // Map kanji → [leituras]
function carregarLeituras(txt) { LEIT = new Map(); for (const l of txt.split('\n')) { const i = l.indexOf('\t'); if (i > 0) LEIT.set(l.slice(0, i), l.slice(i + 1).split('/')); } return LEIT.size; }

function gradeJa(txt, tokens) {
  const t = txt.normalize('NFKC').toUpperCase().replace(/[^0-9A-Zぁ-んァ-ヶゔー一-龯々]/g, ''), N = t.length, A = [];
  const dentro = [];     // kanji solto dentro de palavra conhecida custa mais: 切手 é "kitte", não "ki + te"
  // as palavras da frase esperada têm prioridade de leitura: 明日 = あした se é isso que se pede
  const prop = new Map(); tokens.forEach(x => (x.r || []).forEach(([b, k]) => { if (k) { if (!prop.has(b)) prop.set(b, []); prop.get(b).push(k); } }));
  for (let i = 0; i < N; i++) {
    const c = t[i], arr = []; A.push(arr);
    if (KANA.test(c)) {
      if (PEQ.test(hira(t[i + 1] || ''))) arr.push({ ate: i + 2, sons: moras(t.substr(i, 2)) }); else arr.push({ ate: i + 1, sons: moras(c) });
    } else if (/[0-9]/.test(c)) {
      const num = t.slice(i).match(/^[0-9]+/)[0], fim = i + num.length, rs = numJa(+num);
      rs.forEach(r => arr.push({ ate: fim, sons: moras(r) }));
      for (const k in CONT) if (t.startsWith(k, fim)) { const j = fim + k.length; if (ESP[num + k]) arr.push({ ate: j, sons: moras(ESP[num + k]) }); rs.forEach(r => CONT[k].forEach(q => arr.push({ ate: j, sons: moras(r + q) }))); }
    } else if (KANJI.test(c)) {
      for (let L = Math.min(6, N - i); L > 0; L--) {
        const w = t.substr(i, L), meus = prop.get(w) || [], rs = (LEIT && LEIT.get(hira(w))) || [];
        meus.forEach(r => arr.push({ ate: i + L, sons: moras(r) }));
        rs.forEach((r, n) => { if (meus.includes(r)) return;
          const surda = SURDA[r[0]] && rs.includes(SURDA[r[0]] + r.slice(1));      // ばな só vale se はな não servir
          arr.push({ ate: i + L, sons: moras(r), extra: (dentro[i] && L === 1 ? .45 : 0) + (surda ? .06 : 0) + n * .004 }); });
        if (rs.length && L > 1) for (let j = i; j < i + L; j++) dentro[j] = true;
      }
      if (!arr.length) arr.push({ ate: i + 1, sons: ['?'] });
    } else arr.push({ ate: i + 1, sons: LETRA[c] ? moras(LETRA[c]) : ['?'] });
  }
  return { A, N };
}

/* ═══════════ inglês ═══════════
   Fonemas em 1 símbolo cada (fonemas-en.txt, do CMUdict). ˈ antes da vogal tônica. */
let FON = null;
function carregarFonemas(txt) { FON = new Map(); for (const l of txt.split('\n')) { const i = l.indexOf('\t'); if (i > 0) FON.set(l.slice(0, i), l.slice(i + 1).split('/')); } return FON.size; }
const VOGEN = 'aæʌɔAIɛɝeɪioOʊuə';
const PERTO = [['i', 'ɪ'], ['ɛ', 'æ'], ['u', 'ʊ'], ['ʌ', 'a'], ['ə', 'ɪ'], ['ə', 'ɛ'], ['ə', 'a'], ['ɔ', 'o'], ['e', 'ɛ'], ['ɝ', 'ə'], ['θ', 't'], ['θ', 'f'], ['θ', 's'], ['ð', 'd'], ['ð', 'z'], ['ð', 'v'], ['ð', 'θ'], ['r', 'h'], ['r', 'l'], ['n', 'm'], ['n', 'ŋ'], ['m', 'ŋ'], ['C', 't'], ['J', 'd'], ['ʃ', 'C'], ['ʒ', 'J'], ['s', 'z'], ['t', 'd'], ['p', 'b'], ['k', 'g'], ['f', 'v'], ['v', 'w'], ['v', 'b'], ['l', 'w'], ['l', 'o'], ['s', 'ʃ'], ['ʃ', 'ʒ']];
const PSET = new Set(PERTO.flatMap(([a, b]) => [a + b, b + a]));
const IGUAL = { 'ʌ': 'ə', 'ɔ': 'a' };              // cut/schwa e cot/caught contam como o mesmo som
const canon = c => IGUAL[c] || c;
function custoEn(e, h) {
  const a = canon(e.som), b = canon(h);
  if (a === b) return 0;
  if (PSET.has(e.som + h) || PSET.has(a + b)) return .5;
  const va = VOGEN.includes(e.som), vb = VOGEN.includes(h);
  return va && vb ? .8 : va !== vb ? 1.4 : 1;
}
const limpaEn = s => s.toLowerCase().replace(/[’‘`]/g, "'");
const NE = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], DE = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function numEn(n) {
  if (n < 20) return NE[n]; if (n < 100) return DE[n / 10 | 0] + (n % 10 ? ' ' + NE[n % 10] : '');
  if (n < 1000) return NE[n / 100 | 0] + ' hundred' + (n % 100 ? ' ' + numEn(n % 100) : '');
  if (n < 1e6) return numEn(n / 1000 | 0) + ' thousand' + (n % 1000 ? ' ' + numEn(n % 1000) : '');
  return numEn(n / 1e6 | 0) + ' million' + (n % 1e6 ? ' ' + numEn(n % 1e6) : '');
}
const ORD = { '1st': 'first', '2nd': 'second', '3rd': 'third', '4th': 'fourth', '5th': 'fifth', '6th': 'sixth', '7th': 'seventh', '8th': 'eighth', '9th': 'ninth', '10th': 'tenth', '15th': 'fifteenth', '20th': 'twentieth' };
function palavrasEn(txt) {
  return limpaEn(txt).replace(/([0-9]),([0-9]{3})/g, '$1$2').replace(/([0-9]{1,2}):00/g, "$1 o'clock").replace(/([0-9]{1,2}):0([0-9])/g, '$1 oh $2').replace(/([0-9]{1,2}):([0-9]{2})/g, '$1 $2')
    .replace(/\$([0-9.]+)/g, '$1 dollars').replace(/%/g, ' percent ').replace(/&/g, ' and ').replace(/\b(\d+)(st|nd|rd|th)\b/g, m => ORD[m] || m.replace(/\D/g, ''))
    .replace(/\b(1[1-9]|20)([0-9]{2})\b(?!\s*(dollars|percent))/g, (m, a, b) => +a === 20 && +b < 10 ? m : numEn(+a) + ' ' + (+b ? (+b < 10 ? 'oh ' : '') + numEn(+b) : 'hundred')).replace(/[0-9]+/g, m => ' ' + numEn(+m) + ' ')
    .replace(/[^a-z' ]+/g, ' ').replace(/(^|\s)'+|'+(?=\s|$)/g, '$1').trim().split(/\s+/).filter(Boolean);
}
const CONTR = { "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "we're": 'we are', "they're": 'they are', "that's": 'that is', "what's": 'what is', "where's": 'where is', "who's": 'who is', "there's": 'there is', "let's": 'let us', "i've": 'i have', "you've": 'you have', "we've": 'we have', "they've": 'they have', "i'll": 'i will', "you'll": 'you will', "he'll": 'he will', "she'll": 'she will', "we'll": 'we will', "they'll": 'they will', "it'll": 'it will', "i'd": 'i would', "you'd": 'you would', "we'd": 'we would', "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not', "haven't": 'have not', "hasn't": 'has not', "won't": 'will not', "can't": 'cannot', "couldn't": 'could not', "wouldn't": 'would not', "shouldn't": 'should not', gonna: 'going to', wanna: 'want to' };
const EXPA = Object.fromEntries(Object.entries(CONTR).map(([a, b]) => [b, a]));
// Palavra fora do dicionário (nome próprio): aproxima pelas letras
function chuteEn(w) {
  return w.replace(/'/g, '').replace(/ph/g, 'f').replace(/th/g, 'θ').replace(/sh/g, 'ʃ').replace(/ch/g, 'C').replace(/ck/g, 'k').replace(/ee|ea/g, 'i').replace(/oo/g, 'u').replace(/([bdfglmnprstz])\1/g, '$1').replace(/e$/, '')
    .replace(/a/g, 'æ').replace(/e/g, 'ɛ').replace(/i(?=.)/g, 'ɪ').replace(/o/g, 'o').replace(/u/g, 'ʌ').replace(/c/g, 'k').replace(/j/g, 'J').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/y$/, 'i');
}
const pron = w => (FON && FON.get(w)) || (w.endsWith("'s") && FON && FON.get(w.slice(0, -2)) ? FON.get(w.slice(0, -2)).map(x => x + 'z') : [chuteEn(w)]);
const sons = p => [...p.replace(/ˈ/g, '')];
function esperadoEn(tokens, escolha) {
  const E = [];
  tokens.forEach((t, tok) => { let n = 0; const ws = palavrasEn(t.s), total = ws.length;
    ws.forEach((w, wi) => { const ps = pron(w), p = sons(ps[Math.min((escolha && escolha[tok]) || 0, ps.length - 1)]); p.forEach((som, i) => E.push({ som, tok, w, ini: i === 0 && wi === 0, fim: i === p.length - 1, prox: p[i + 1] || '' })); n++; }); if (!total) return n; });
  return E;
}
// O reconhecedor escreve número em algarismo; aqui volta a ser fala, em todos os jeitos possíveis:
// 4729 → "four thousand…", "forty seven twenty nine", "four seven two nine" ; 7:30 → "seven thirty", "half past seven"
const ORDI = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
const ordEn = n => { const w = numEn(n).split(' '), u = w.pop(); return [...w, ORDI[u] || (u.endsWith('y') ? u.slice(0, -1) + 'ieth' : u + 'th')].join(' '); };
function falasNum(d) {
  const n = +d, o = [numEn(n)], um = (x, z) => [...x].map(c => c === '0' ? z : NE[c]).join(' ');
  if (d.length > 1) { o.push(um(d, 'oh')); if (/0/.test(d)) o.push(um(d, 'zero')); }
  if (d.length === 3) { const b = +d.slice(1); o.push(NE[d[0]] + ' ' + (b < 10 ? 'oh ' + NE[b] : numEn(b)), numEn(n).replace('hundred ', 'hundred and ')); }
  if (d.length === 4) { const a = +d.slice(0, 2), b = +d.slice(2); o.push(numEn(a) + ' ' + (b ? (b < 10 ? 'oh ' : '') + numEn(b) : 'hundred')); }
  if (/^one (hundred|thousand)/.test(o[0])) o.push(o[0].replace('one', 'a'));
  return [...new Set(o)];
}
function falasHora(h, m, ap) {
  const H = numEn(h), P = numEn(h % 12 + 1), M = m ? numEn(m) : '', o = !m ? [H, H + " o'clock"] : [H + ' ' + (m < 10 ? 'oh ' : '') + M, ...(m === 30 ? ['half past ' + H] : m === 15 ? ['quarter past ' + H, 'a quarter past ' + H] : m === 45 ? ['quarter to ' + P, 'a quarter to ' + P] : m < 30 ? [M + ' past ' + H] : [numEn(60 - m) + ' to ' + P])];
  return ap ? [...o.map(x => x + ' ' + ap[0] + ' m'), ...o] : o;
}
function pedacosEn(txt) {
  const out = [], re = /(\d{1,2}):(\d{2})(?:\s*([ap])\.?m\b\.?)?|(\d{1,2})\s*([ap])\.?m\b\.?|\$\s?(\d+)(?:\.(\d{2}))?|(\d+)(?:st|nd|rd|th)\b|(\d+)|([a-z][a-z']*|'[a-z]+)|([&%])/g; let m;
  const t = limpaEn(txt).replace(/(\d),(\d{3})/g, '$1$2');
  while ((m = re.exec(t))) {
    if (m[2]) out.push(falasHora(+m[1], +m[2], m[3])); else if (m[5]) out.push(falasHora(+m[4], 0, m[5]));
    else if (m[6]) out.push(falasNum(m[6]).flatMap(x => m[7] && +m[7] ? [`${x} dollars and ${numEn(+m[7])} cents`, `${x} ${numEn(+m[7])}`, `${x} dollars and ${numEn(+m[7])}`] : [x + (+m[6] === 1 ? ' dollar' : ' dollars')]));
    else if (m[8]) out.push([ordEn(+m[8])]); else if (m[9]) out.push(falasNum(m[9])); else if (m[11]) out.push([m[11] === '&' ? 'and' : 'percent']); else { const w = m[10].replace(/'+$/, '') || m[10]; out.push([w]); }
  }
  return out;
}
function gradeEn(txt) {
  const ps = pedacosEn(txt), N = ps.length, A = [];
  ps.forEach((falas, i) => {
    const arr = []; A.push(arr);
    falas.forEach(f => { const ws = f.split(' '); if (ws.length === 1) pron(f).forEach(p => arr.push({ ate: i + 1, sons: sons(p) })); else arr.push({ ate: i + 1, sons: sons(ws.map(w => pron(w)[0]).join('')) }); });
    const w = falas.length === 1 ? falas[0] : '';
    if (CONTR[w]) { let q = ['']; CONTR[w].split(' ').forEach(x => { q = q.flatMap(a => pron(x).slice(0, 2).map(b => a + b)); }); q.forEach(p => arr.push({ ate: i + 1, sons: sons(p) })); }
    const par = w && ps[i + 1] && ps[i + 1].length === 1 ? w + ' ' + ps[i + 1][0] : ''; if (EXPA[par]) pron(EXPA[par]).forEach(p => arr.push({ ate: i + 2, sons: sons(p) }));
  });
  return { A, N, ps };
}

/* ═══════════ dicas: do par (esperado, ouvido) para a explicação ═══════════ */
const FAM = { sh: 's', j: 'z', ch: 't', ts: 't', f: 'h', hy: 'h', ky: 'k', gy: 'g', ny: 'n', my: 'm', ry: 'r', by: 'b', py: 'p' }, fam = c => FAM[c] || c;
function dicasJa(E, pares) {
  const d = []; const add = (id, tok) => { if (!d.some(x => x.id === id)) d.push({ id, tok }); };
  pares.forEach((x, i) => {
    if (x.ok) return;
    if (x.e < 0) {                                   // som a mais
      if (x.borda) return; const ant = pares[i - 1], v = ant && ant.h ? vogal(ant.h) : '', tok = E[Math.min(x.pos, E.length - 1)].tok;
      if (x.h === 'っ') add('ja-tsu-sobra', tok); else if (x.h === 'ー' || (v && (x.h === VK[v] || (x.h === 'う' && v === 'o') || (x.h === 'い' && v === 'e')))) add('ja-longa-sobra', tok); else if (x.h === 'ん') add('ja-n', tok);
      return;
    }
    const e = E[x.e], a = MORA[e.som] || [e.som, ''], ant = pares[i - 1];
    if (!x.h) {
      if (e.longa) add('ja-longa-falta', e.tok); else if (e.som === 'っ') add('ja-tsu-falta', e.tok); else if (e.som === 'ん') add('ja-n', e.tok);
      else if (/^[やゆよ]$/.test(e.som) && ant && ant.h && ant.h.length > 1) add('ja-yoon', e.tok); else add('ja-faltou', e.tok);
      return;
    }
    const b = MORA[x.h] || [x.h, ''], H = ['h', 'hy', 'f'], mesma = fam(a[0]) === fam(b[0]);
    const troca = q => q.some(([l, r]) => (a[0] === l && b[0] === r) || (a[0] === r && b[0] === l));
    if (e.som === 'っ' || x.h === 'っ') add(e.som === 'っ' ? 'ja-tsu-falta' : 'ja-tsu-sobra', e.tok);
    else if (e.som === 'ん' || x.h === 'ん') add('ja-n', e.tok);
    else if ((e.som.length > 1) !== (x.h.length > 1) && (mesma || a[1] === b[1] || b[0] === 'y')) add('ja-yoon', e.tok);
    else if (/^r/.test(a[0]) || (H.includes(a[0]) && /^r/.test(b[0]))) add('ja-r', e.tok);
    else if ((H.includes(a[0]) && b[0] === '') || (a[0] === '' && H.includes(b[0]))) add('ja-h', e.tok);
    else if ((a[0] === 'ts') !== (b[0] === 'ts')) add('ja-tsu', e.tok);
    else if (mesma && a[1] !== b[1]) add((a[1] === 'e' && b[1] === 'i') || (a[1] === 'i' && b[1] === 'e') || (a[1] === 'o' && b[1] === 'u') || (a[1] === 'u' && b[1] === 'o') ? 'ja-vogal-fechada' : 'ja-vogal', e.tok);
    else if (['ch', 'j', 'sh'].includes(a[0]) && a[1] === b[1]) add('ja-chi', e.tok);
    else if (troca([['k', 'g'], ['t', 'd'], ['s', 'z'], ['h', 'b'], ['h', 'p'], ['b', 'p'], ['sh', 'j'], ['ch', 'j'], ['ky', 'gy']])) add('ja-voz', e.tok);
    else add('ja-geral', e.tok);
  });
  return d;
}
// -ed de passado de verdade (need, bed e hundred não contam)
const temEd = w => /[^e]ed$/.test(w) && w.length > 4 && !/(hundred|shred|naked|sacred|wicked|embed|shed)$/.test(w);
function dicasEn(E, pares) {
  const d = []; const add = (id, tok) => { if (!d.some(x => x.id === id)) d.push({ id, tok }); };
  const V = c => VOGEN.includes(c);
  pares.forEach((x, i) => {
    if (x.ok) return;
    if (x.e < 0) {
      const ant = pares[i - 1], prox = pares[i + 1];
      const pe = ant && ant.e >= 0 ? E[ant.e] : null, ne = prox && prox.e >= 0 ? E[prox.e] : null;
      if (x.h === 'n' && pe && /ty$/.test(pe.w)) add('en-tonica', pe.tok);
      else if (x.h === 'h') add('en-h-sobra', (ne || pe || E[0]).tok);
      else if (x.h === 'l' && pe && pe.fim && x.grudado) add('en-l-sobra', pe.tok);
      else if (pe && pe.fim && x.grudado && temEd(x.palavra || '') && ('td'.includes(x.h) || ('ɪə'.includes(x.h) && prox && prox.e < 0 && prox.h === 'd'))) add('en-ed-sobra', pe.tok);
      else if (ant && ant.e < 0 && d.length) return;
      else if ('iɪəeɛ'.includes(x.h)) { if (ne && ne.ini && ne.som === 's') add('en-s-inicial', ne.tok); else if (pe && temEd(pe.w)) add('en-ed', pe.tok); else if (pe && !V(pe.som)) add('en-vogal-extra', pe.tok); }
      else if (!x.borda && pe && pe.fim) add('en-sobra', pe.tok);
      return;
    }
    const e = E[x.e], a = e.som, b = x.h;
    if (a === 'θ') return add('en-th', e.tok); if (a === 'ð') return add('en-dh', e.tok); if (b === 'θ') return add('en-s-th', e.tok); if (b === 'ð') return add('en-d-dh', e.tok);
    if (!b) {
      if (a === 'h') return add('en-h', e.tok); if (a === 'n' && /teen$/.test(e.w)) return add('en-tonica', e.tok);
      if (temEd(e.w) && (e.fim || (E[x.e + 1] && E[x.e + 1].fim && 'ɪə'.includes(a)))) return add('en-ed', e.tok);
      if (e.fim && a === 'l') return add('en-l', e.tok); if (e.fim && a === 'i') return add('en-y', e.tok);
      if (V(a) && e.ini && e.prox === 's') return add('en-vogal-inicial', e.tok);
      if (e.fim && !V(a)) return add(a === 's' || a === 'z' ? 'en-s-final' : 'en-final', e.tok);
      return add('en-faltou', e.tok);
    }
    const eh = (p, q) => (a === p && b === q) || (a === q && b === p);
    if (eh('i', 'ɪ')) add('en-i', e.tok); else if (eh('æ', 'ɛ') || eh('æ', 'a')) add('en-ae', e.tok); else if (eh('u', 'ʊ')) add('en-u', e.tok);
    else if (eh('ʌ', 'a') || eh('ə', 'a') || eh('ʌ', 'o')) add('en-uh', e.tok); else if ((a === 'r' && b === 'h') || (a === 'h' && b === 'r')) add('en-r', e.tok);
    else if ((a === 't' && b === 'C') || (a === 'd' && b === 'J')) add('en-t', e.tok); else if ((a === 'C' && b === 't') || (a === 'J' && b === 'd')) add('en-ch', e.tok); else if (a === 'l' && 'wouʊ'.includes(b)) add('en-l', e.tok);
    else if ('mnŋ'.includes(a) && 'mnŋ'.includes(b)) add('en-n', e.tok); else if (eh('v', 'w') || eh('v', 'b')) add('en-v', e.tok);
    else if (eh('s', 'z') || eh('t', 'd') || eh('k', 'g') || eh('p', 'b') || eh('f', 'v')) add(e.fim ? 'en-voz-final' : 'en-voz', e.tok);
    else if (eh('ʃ', 'C') || eh('ʒ', 'J') || eh('ʃ', 's')) add('en-sh', e.tok); else if (a === 'ɝ' || b === 'ɝ') add('en-er', e.tok); else if (V(a)) add('en-vogal', e.tok); else add('en-geral', e.tok);
  });
  return d;
}

/* ═══════════ entrada principal ═══════════
   lang 'ja'|'en'; tokens: ja [{s, k, r:[[base,leitura]]}], en [{s}]; alts: textos que o reconhecedor devolveu (melhor primeiro) */
function avaliar(lang, tokens, alts) {
  alts = (Array.isArray(alts) ? alts : [alts]).filter(a => a && a.trim());
  if (!alts.length) return { nota: 0, vazio: true, tokens: tokens.map(t => ({ ...t, estado: 'errado', nota: 0, disse: [] })), dicas: [], ouviu: '', som: '' };
  let melhor = null;
  alts.slice(0, 5).forEach((txt, n) => { const r = (lang === 'ja' ? umaJa : umaEn)(tokens, txt); r.alt = n; if (!melhor || r.nota > melhor.nota) melhor = r; });
  melhor.duvida = melhor.alt > 0 ? alts[0] : '';     // o 1º palpite foi outro: foi entendido, mas sem firmeza
  return melhor;
}
function umaJa(tokens, txt) {
  const E = esperadoJa(tokens), { A, N } = gradeJa(txt, tokens), H = melhorLeitura(E, A, N, custoJa), pares = alinhar(E, H, custoJa), r = notas(E, pares, tokens);
  r.tokens.forEach(t => { t.disse = t.disse.join(''); });
  return { ...r, ouviu: txt, som: H.join(''), dicas: dicasJa(E, pares) };
}
function umaEn(tokens, txt) {
  const { A, N, ps } = gradeEn(txt); let esc = {}, E = esperadoEn(tokens, esc);
  if (!E.length) return { nota: 0, tokens: [], ouviu: txt, som: '', dicas: [] };
  const roda = () => { const H = melhorLeitura(E, A, N, custoEn), pares = alinhar(E, H, custoEn), usadas = new Set(); let q = 0;
    pares.forEach(x => { if (x.h) { x.w = H.pal[q++]; x.palavra = (ps[x.w] || [''])[0]; if (x.e >= 0) usadas.add(x.w); } });
    // som a mais grudado na mesma palavra troca a palavra (part → party, sleep → asleep); em palavra à parte é só fala extra
    pares.forEach(x => { if (x.e < 0 && x.borda && usadas.has(x.w)) { x.borda = false; x.grudado = true; } });
    return { H, pares, ...notas(E, pares, tokens) }; };
  let r = roda();
  // palavra com duas pronúncias (read, live): fica a que mais combina com o que foi dito
  tokens.forEach((t, i) => { if (r.tokens[i].estado === 'certo') return; const ws = palavrasEn(t.s); if (ws.length !== 1) return; pron(ws[0]).slice(1, 3).forEach((_, k) => { const e2 = { ...esc, [i]: k + 1 }; const E0 = E; E = esperadoEn(tokens, e2); const q = roda(); if (q.nota > r.nota) { r = q; esc = e2; } else E = E0; }); });
  const ditas = r.tokens.map(() => new Set()); r.pares.forEach((x, i) => { if (!x.h || !x.palavra) return; const e = x.e >= 0 ? E[x.e] : x.grudado ? E[x.pos ? x.pos - 1 : 0] : null; if (e) ditas[e.tok].add(x.palavra); });
  r.tokens.forEach((t, i) => { t.disse = [...ditas[i]].join(' '); }); const dicas = dicasEn(E, r.pares);
  // 13 no lugar de 30 é outro número, mesmo com quase todos os sons certos
  dicas.filter(d => d.id === 'en-tonica').forEach(d => { const t = r.tokens[d.tok], tot = r.tokens.reduce((a, x) => a + x.total, 0); t.estado = 'errado'; r.nota = Math.max(0, Math.min(r.nota, Math.round(r.nota - t.total * .4 / tot * 100))); });
  return { nota: r.nota, tokens: r.tokens, ouviu: txt, som: r.H.join(''), dicas };
}

/* ═══════════ escrita ═══════════
   Japonês: romaji ou kana, comparado pelo som (aceita ou/oo/ō, wa/ha). Inglês: palavra por palavra, na grafia. */
function escrita(lang, tokens, txt, paraKana) {
  if (lang === 'ja') { const k = /[a-zāīūēō]/i.test(txt) ? txt.toLowerCase().replace(/ā/g, 'aa').replace(/ī/g, 'ii').replace(/ū/g, 'uu').replace(/ē/g, 'ee').replace(/ō/g, 'ou').replace(/m(?=[bp])/g, 'n').split(/[\s,.!?]+/).filter(Boolean).map(paraKana).join('').replace(/ゐ/g, 'うぃ').replace(/ゑ/g, 'うぇ') : txt; return avaliar('ja', tokens, [k]); }
  const abre = ws => ws.flatMap(w => CONTR[w] ? CONTR[w].split(' ') : w === 'cannot' ? ['can', 'not'] : [w]).map(w => w === 'okay' ? 'ok' : w), E = tokens.flatMap((t, tok) => abre(palavrasEn(t.s)).map(w => ({ w, tok }))), semAp = new Map(tokens.flatMap(t => palavrasEn(t.s)).filter(w => w.includes("'")).map(w => [w.replace(/'/g, ''), w])), H = abre(palavrasEn(txt).map(w => semAp.get(w) || w)),      // im = I'm, dont = don't
     n = E.length, m = H.length;
  const D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => i && j ? 0 : i + j)), perto = (a, b) => { if (a === b) return 0; const d = dist(a, b); return d <= Math.max(1, Math.floor(a.length / 4)) && a.length > 2 ? .5 : 1; };
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + perto(E[i - 1].w, H[j - 1]));
  const T = tokens.map(t => ({ ...t, tot: 0, ok: 0, disse: '' })); let i = n, j = m; while (i || j) { if (i && j && D[i][j] === D[i - 1][j - 1] + perto(E[i - 1].w, H[j - 1])) { const c = perto(E[i - 1].w, H[j - 1]), t = T[E[i - 1].tok]; t.tot++; t.ok += c === 0 ? 1 : c < 1 ? .5 : 0; if (c) t.disse = H[j - 1]; i--; j--; } else if (i && D[i][j] === D[i - 1][j] + 1) { T[E[i - 1].tok].tot++; i--; } else j--; }
  T.forEach(t => { t.estado = !t.tot || t.ok === t.tot ? 'certo' : t.ok ? 'quase' : 'errado'; });
  return { nota: Math.max(0, Math.round((1 - D[n][m] / Math.max(1, n)) * 100)), tokens: T, ouviu: txt, dicas: [] };
}
function dist(a, b) { const d = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; }

/* Põe leitura nos kanji de um texto qualquer, pelo dicionário: 今日は寒い → 今日[きょう]は 寒[さむ]い.
   Blocos: começa um novo quando vem kanji, katakana ou número depois de hiragana, e depois de pontuação. */
const NUMK = /^[〇一二三四五六七八九十百千万]+$/, VALK = { 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const numK = t => { let tot = 0, sec = 0, d = 0; if (/^[〇一二三四五六七八九]{2,}$/.test(t)) return +[...t].map(c => VALK[c]).join(''); for (const c of t) { if (c in VALK) d = VALK[c]; else if (c === '万') { tot += (sec + d || 1) * 1e4; sec = d = 0; } else { sec += (d || 1) * { 十: 10, 百: 100, 千: 1000 }[c]; d = 0; } } return tot + sec + d; };
// contador → leitura; as mudanças de som (いっぽん, さんぼん, ろっぽん) saem da regra
const CONTA = { 時間: 'じかん', 時半: 'じはん', 週間: 'しゅうかん', 分間: 'ふんかん', 年間: 'ねんかん', か月: 'かげつ', ヶ月: 'かげつ', ヵ月: 'かげつ', カ月: 'かげつ', 番目: 'ばんめ', 時: 'じ', 分: 'ふん', 秒: 'びょう', 月: 'がつ', 日: 'にち', 人: 'にん', 歳: 'さい', 才: 'さい', 年: 'ねん', 円: 'えん', 個: 'こ', 本: 'ほん', 枚: 'まい', 番: 'ばん', 階: 'かい', 回: 'かい', 度: 'ど', 冊: 'さつ', 台: 'だい', 杯: 'はい', 匹: 'ひき', 名: 'めい', 曲: 'きょく', 歩: 'ほ', 泊: 'はく', 点: 'てん', 倍: 'ばい', 件: 'けん', 軒: 'けん', 足: 'そく', 着: 'ちゃく', 駅: 'えき', 月曜: 'げつよう' };
function contaJa(n, k) {
  if (ESP[n + k]) return ESP[n + k]; let r = numJa(n)[0], c = CONTA[k] || ''; if (!c) return r; const u = n % 10;
  if (['時', '時間', '時半', '人', '年', '年間', '円', '月'].includes(k) && u === 4) r = r.replace(/よん$/, k === '月' ? 'し' : 'よ');
  if (['時', '時間', '時半', '月'].includes(k)) r = r.replace(/なな$/, 'しち').replace(/きゅう$/, 'く');
  if (k === '匹' || k === '本' || k === '杯' || k === '分' || k === '分間' || k === '泊' || k === '歩') { if ((k === '分' || k === '分間') ? [1, 3, 4, 6, 8, 0].includes(u) : [1, 6, 8, 0].includes(u)) c = c.replace(/^./, x => ({ は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', ほ: 'ぽ' }[x])); else if (u === 3) c = c.replace(/^./, x => ({ は: 'ば', ひ: 'び', ほ: k === '歩' ? 'ぽ' : 'ぼ' }[x] || x)); }
  if (k === '階' && u === 3) c = 'がい';
  if (/^[かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(c)) { const kp = /^[かきくけこぱぴぷぺぽ]/.test(c); if (u === 1) r = r.replace(/いち$/, 'いっ'); if (u === 8) r = r.replace(/はち$/, 'はっ'); if (u === 6 && kp) r = r.replace(/ろく$/, 'ろっ'); if (u === 0 && n % 100) r = r.replace(/じゅう$/, 'じゅっ'); if (n % 1000 && !(n % 100) && kp) r = r.replace(/ひゃく$/, 'ひゃっ').replace(/びゃく$/, 'びゃっ').replace(/ぴゃく$/, 'ぴゃっ'); }
  return r + c;
}
const SUFK = { 人: 'じん', 語: 'ご', 製: 'せい', 式: 'しき', 系: 'けい', 駅: 'えき', 店: 'てん', 円: 'えん', 料: 'りょう', 室: 'しつ', 語学: 'ごがく', 旅行: 'りょこう', 料理: 'りょうり' };
const PARTIC = /^(は|が|を|に|へ|で|と|も|の|か|ね|よ|な|わ|ぞ|から|まで|より|だけ|しか|ので|のに|です|ます|ました|ません|ましょう|でした|でしょう|だ|だった|た|て|ている|ています|ない|なら|さん|ちゃん|くん|たち|など|ぐらい|くらい|[、。！？!?」』)]+)$/;
function blocosJa(txt) {
  const out = [];
  txt.normalize('NFKC').replace(/!/g, '！').replace(/\?/g, '？').split(/\s+/).filter(Boolean).forEach(p => {
    const cortes = new Set(); let i = 0; const seg = G.Intl && Intl.Segmenter ? [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(p)] : [];
    for (i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], ha = /[ぁ-ん]/.test(a), hb = /[ぁ-ん]/.test(b);
      if (/[、。！？」』]/.test(a) && !/[、。！？」』]/.test(b)) cortes.add(i); else if (/[おご]/.test(b) && KANJI.test(p[i + 1] || '') && !/[おご]/.test(a)) cortes.add(i); else if (KANJI.test(a) && /[ァ-ヶ]/.test(b)) cortes.add(i); else if (ha && !hb && !/[ー、。！？」』]/.test(b) && !(/[おご]/.test(a) && (i === 1 || cortes.has(i - 1)))) cortes.add(i); }
    seg.forEach((s, n) => { if (!n) return; const x = s.index, a = p[x - 1], b = p[x]; if (cortes.has(x)) return;
      if (KANJI.test(a) && KANJI.test(b)) { const e = seg[n - 1].segment, d = s.segment; if (e.length > 1 && d.length > 1 && !NUMK.test(e)) cortes.add(x); }   // 明日|友達
      else if (/[ァ-ヶー]/.test(a) && KANJI.test(b) && s.segment.length > 1 && !SUFK[s.segment]) cortes.add(x);
      else if (/[ぁ-ん]/.test(a) && /[ぁ-ん]/.test(b) && s.segment.length > 1 && !(LEIT && LEIT.get('+' + ((p.slice(0, x - 1).match(/[一-龯々]+$/) || [''])[0]) + a + b)) && !PARTIC.test(s.segment) && PARTIC.test(seg[n - 1].segment) && !/^(て|で|た|だ|ない|な)$/.test(seg[n - 1].segment)) cortes.add(x); });  // 料理は|とても
    let ini = 0; [...cortes].sort((a, b) => a - b).concat(p.length).forEach(c => { if (c > ini) out.push(p.slice(ini, c)); ini = c; });
  });
  // "お" sozinho gruda no que vem depois; pontuação solta gruda no que veio antes
  return out.reduce((l, b) => { if (l.length && (/^[おご]$/.test(l[l.length - 1]) || /^[、。！？」』]+$/.test(b))) l[l.length - 1] += b; else l.push(b); return l; }, []);
}
function anotar(txt) {
  const chuva = /[雨雪]/.test(txt), comida = /[食味飲]|料理|カレー|スープ|ラーメン|キムチ/.test(txt);
  const L1 = (k, dep) => { if (!LEIT) return null; if (k === '降' && chuva) return 'ふ'; if (k === '空' && /^[いき]/.test(dep) && /腹/.test(txt)) return 'す'; if (k === '辛' && comida && dep) return 'から'; const r = (dep && (LEIT.get('+' + k + dep) || LEIT.get('+' + k + dep[0]))) || LEIT.get('=' + k) || LEIT.get(k) || (/^.々$/.test(k) && (LEIT.get('=' + k[0]) || LEIT.get(k[0])) ? [(LEIT.get('=' + k[0]) || LEIT.get(k[0]))[0].repeat(2)] : null); return r && r[0]; };
  return blocosJa(txt).map(b => { let o = '', i = 0; while (i < b.length) {
    // número (7時, 三千円, 二十五日)
    const num = b.slice(i).match(/^([0-9]+|[〇一二三四五六七八九十百千万]+)/);
    if (num) { const v = /[0-9]/.test(num[0]) ? +num[0] : numK(num[0]), dep = b.slice(i + num[0].length), k = Object.keys(CONTA).find(x => dep.startsWith(x)) || (ESP[v + dep[0]] ? dep[0] : ''), junto = num[0] + k, dia1 = k === '日' && v === 1 && !/月$/.test(b.slice(0, i));
      if (/[0-9]/.test(num[0]) || k || (NUMK.test(b.slice(i).match(/^[一-龯々〇]+/)[0]))) { o += `${junto}[${dia1 ? 'いちにち' : contaJa(v, k)}]`; i += junto.length; continue; } }
    if (!KANJI.test(b[i])) { o += b[i++]; continue; }
    let fim = i; while (fim < b.length && KANJI.test(b[fim])) fim++; const run = b.slice(i, fim), dep = (b.slice(fim).match(/^[ぁ-ん]{1,2}/) || [''])[0];
    if (i && /[ァ-ヶー]/.test(b[i - 1]) && SUFK[run]) { o += `${run}[${SUFK[run]}]`; i = fim; continue; }
    const pre = { 飯: 'はん', 腹: 'なか', 金: 'かね', 父: 'とう', 母: 'かあ', 兄: 'にい', 姉: 'ねえ' }[run[0]]; if (pre && /[おご]/.test(b[i - 1] || '')) { o += `${run[0]}[${pre}]`; i++; continue; }
    const suf = i && KANJI.test(b[i - 1]);
    if (run[0] === '何' && run.length > 1 && !(LEIT && LEIT.get(run))) { const k = Object.keys(CONTA).find(x => run.slice(1).startsWith(x)); if (k) { o += `何${k}[なん${CONTA[k].replace(/^ふ/, 'ぷ').replace(/^ほ/, 'ぼ').replace(/^ひき/, 'びき')}]`; i += 1 + k.length; continue; } if (run.startsWith('何曜日')) { o += '何曜日[なんようび]'; i += 3; continue; } }
    let ok = false;
    for (let L = Math.min(6, b.length - i); L > run.length && !ok; L--) { const w = b.substr(i, L); if (!KANJI.test(w[L - 1])) continue; const r = L1(w, (b.slice(i + L).match(/^[ぁ-ん]{1,2}/) || [''])[0]); if (r) { o += `${w}[${r}]`; i += L; ok = true; } }   // 食べ物, 引っ越し
    for (let L = run.length; L > 0 && !ok; L--) { const w = run.slice(0, L), r = suf && (w === '中' ? (/[日界年国町]$/.test(b.slice(0, i)) ? 'じゅう' : 'ちゅう') : SUFK[w]) || L1(w, L === run.length ? dep : ''); if (r) { o += `${w}[${r}]`; i += L; ok = true; } }
    if (!ok) o += b[i++];
  } return o; }).join(' ');
}

G.Avaliar = { anotar, escrita, avaliar, moras, hira, carregarLeituras, carregarFonemas, palavrasEn, pron, sons, temLeituras: () => !!LEIT, temFonemas: () => !!FON, conhece: w => !!(FON && FON.has(w)), VOGEN };
})(typeof window === 'undefined' ? globalThis : window);
