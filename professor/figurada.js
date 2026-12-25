/* Pronúncia figurada: escreve o som do inglês com as letras do português, a partir do dicionário de fonemas.
   MAIÚSCULA = sílaba forte · â = o som de "cup" · æ = A bem aberto (bad) · íi/úu = vogal longa
   th = língua entre os dentes · dh = o mesmo com voz · water vira "UÓrâr": o T entre vogais soa como o R de "caro" */
(function (G) {
'use strict';
const V = new Set('aæʌəɔAIɛɝeɪioOʊu'), FORTE = { a: 'á', 'æ': 'æ', 'ʌ': 'â', 'ə': 'â', 'ɔ': 'ó', A: 'áu', I: 'ái', 'ɛ': 'é', 'ɝ': 'âr', e: 'êi', 'ɪ': 'í', i: 'íi', o: 'ôu', O: 'ói', 'ʊ': 'ú', u: 'úu' };
const FRACA = { ...FORTE, a: 'a', 'ɔ': 'o', A: 'au', I: 'ai', 'ɛ': 'e', e: 'ei', 'ɪ': 'i', i: 'i', o: 'ou', O: 'oi', 'ʊ': 'u', u: 'u' };
const C = { C: 'tch', J: 'dj', 'ʃ': 'sh', 'ʒ': 'j', 'θ': 'th', 'ð': 'dh', y: 'i', w: 'u' };
// começos de sílaba que existem em inglês, para saber onde a sílaba forte começa
const INI = new Set('pl pr py bl br by tr tw ty dr dw dy kl kr kw ky gl gr gw fl fr fy θr θw ʃr sp st sk sm sn sf sl sw spl spr str skr skw hy my vy'.split(' '));
const memo = new Map();
function palavra(w) {
  if (memo.has(w)) return memo.get(w);
  const p = Avaliar.pron(w)[0], s = []; let forte = false; for (const c of p) { if (c === 'ˈ') forte = true; else { s.push({ c, f: forte }); forte = false; } }
  const vog = s.map((x, i) => V.has(x.c) ? i : -1).filter(i => i >= 0); if (!vog.length) return p;
  // divide em sílabas: a consoante vai para a sílaba da frente sempre que o grupo existir em inglês
  const ini = [0]; for (let k = 1; k < vog.length; k++) { let a = vog[k]; while (a - 1 > vog[k - 1]) { const g = s.slice(a - 1, vog[k]).map(x => x.c).join(''); if (g === 'ŋ' || (g.length > 1 && !INI.has(g))) break; a--; } ini.push(a); }
  const o = vog.map((v, k) => {
    const ate = k + 1 < ini.length ? ini[k + 1] : s.length, f = s[v].f; let t = '';
    for (let i = ini[k]; i < ate; i++) {
      const c = s[i].c, ant = (s[i - 1] || {}).c, prox = (s[i + 1] || {}).c, fraca = s[i + 1] && V.has(prox) && !s[i + 1].f;
      if (V.has(c)) { t += (f ? FORTE : FRACA)[c]; continue; }
      if ((c === 't' || c === 'd') && fraca && V.has(ant) && ant !== 'ɝ' && (s[i + 2] || {}).c !== 'n') { t += 'r'; continue; }        // water, city, ladder
      if (c === 't' && fraca && (ant === 'r' || ant === 'ɝ')) { t += 'd'; continue; }                                                    // party, thirty
      if (c === 'g') { t += prox && 'ɪieɛ'.includes(prox) ? 'gu' : 'g'; continue; }
      if (c === 'ŋ') { t += prox === 'k' || prox === 'g' ? 'n' : 'ng'; continue; }
      if (c === 's' && V.has(ant) && V.has(prox)) { t += 'ss'; continue; }
      if (c === 'w' && 'uʊ'.includes(prox || '-')) { t += 'w'; continue; }
      if (c === 'r' && i === 0) { t += 'ur'; continue; }                                                                                  // red começa quase com um U
      t += C[c] || c;
    }
    return s[v].f && vog.length > 1 ? t.replace(/^[iu](?=[^\s])/, x => s[ini[k]] && 'yw'.includes(s[ini[k]].c) ? '\u0001' + x : x).replace(/\u0001(.)|([^\u0001]+)/g, (_, g, r) => g || r.toUpperCase()) : t;
  }).join('');
  memo.set(w, o); return o;
}
G.Figurada = txt => Avaliar.temFonemas() ? Avaliar.palavrasEn(txt).map(palavra).join('-') : '';
// O dicionário chega depois da tela: completa o que já estava desenhado
G.Figurada.completar = () => document.querySelectorAll('.pf-frase.en .tk').forEach(t => { const r = t.querySelector('.ro'), x = t.querySelector('.tx'); if (r && x && !r.textContent) r.textContent = G.Figurada(x.textContent); });
})(typeof window === 'undefined' ? globalThis : window);
