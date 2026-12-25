/* O personagem: quatro heróis desenhados em camadas. Cada forma nova acrescenta roupa, armadura e brilho. */
(function (G) {
'use strict';
const T = '#1b1a2b';      // traço
const HEROIS = [
  { id: 'samurai', nome: 'Samurai', ja: '侍', leit: 'さむらい', en: 'Samurai', pele: '#f3c9a0', pele2: '#dfa87b', cabelo: '#2a2230', cor: ['#3b5ba5', '#2a427c', '#6f8fd6'], arma: 'katana' },
  { id: 'ninja', nome: 'Ninja', ja: '忍者', leit: 'にんじゃ', en: 'Ninja', pele: '#eebd92', pele2: '#d69a6c', cabelo: '#3a2a26', cor: ['#4b3f72', '#342b54', '#7d6fb0'], arma: 'foice' },
  { id: 'miko', nome: 'Miko', ja: '巫女', leit: 'みこ', en: 'Shrine maiden', pele: '#f8d5b4', pele2: '#e6b58c', cabelo: '#241c2c', cor: ['#d2483a', '#a03228', '#ee7f6c'], arma: 'naginata' },
  { id: 'raposa', nome: 'Raposa', ja: '狐', leit: 'きつね', en: 'Fox spirit', pele: '#f3a65a', pele2: '#d98338', cabelo: '#f3a65a', cor: ['#2f7d6b', '#205a4d', '#5fb39e'], arma: 'cajado' }
];
/* forma 0 a 6. o: {forma, arma (0–5), humor: ''|'bravo'|'feliz'|'dor', tam, classe} */
function heroi(i, o = {}) {
  const H = HEROIS[i] || HEROIS[0], f = o.forma || 0, ar = o.arma || 0, [c1, c2, c3] = f >= 1 ? H.cor : ['#b9a58a', '#93806a', '#d8c7ad'], ouro = f >= 6 ? '#ffe08a' : '#f0c674', ferro = f >= 6 ? ['#f3d27a', '#c99a37'] : f >= 5 ? ['#c0392b', '#8c2a20'] : ['#5d6478', '#434a5e'], s = [], p = (d, fill, st = T, w = 2.600, x = '') => s.push(`<path d="${d}" fill="${fill}" ${st ? `stroke="${st}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''} ${x}/>`), e = (cx, cy, rx, ry, fill, st = T, w = 2.600) => s.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${st ? `stroke="${st}" stroke-width="${w}"` : ''}/>`);
  const raposa = H.id === 'raposa', miko = H.id === 'miko', ninja = H.id === 'ninja', saia = miko ? H.cor : f >= 1 ? ['#3a3650', '#2a273c', '#57527a'] : ['#7d6d58', '#61543f', '#a08f78'];
  e(80, 186, 44, 7, 'rgba(0,0,0,.28)', null);
  if (f >= 6) s.push('<g class="hr-aura"><circle cx="80" cy="96" r="78" fill="url(#hrA)"/></g>');
  if (raposa) { p('M112 150C150 158 158 120 140 104c4 18-12 20-24 24z', H.pele); p('M140 104c4 9 3 15-3 21-1-8-3-14-9-16 5-1 9-2 12-5z', '#fff'); if (f >= 5) { p('M48 150C10 158 2 120 20 104c-4 18 12 20 24 24z', H.pele); p('M20 104c-4 9-3 15 3 21 1-8 3-14 9-16-5-1-9-2-12-5z', '#fff'); } }
  // capa
  if (f >= 4) p('M54 94C36 118 30 150 26 172c14 8 28 4 34-2h40c6 6 20 10 34 2-4-22-10-54-28-78z', f >= 6 ? '#c0392b' : c2); if (f >= 4) p('M26 172c14 8 28 4 34-2h40c6 6 20 10 34 2l-1-7c-12 6-26 4-32-2H59c-6 6-20 8-32 2z', ouro, null);
  // cabelo de trás
  if (miko) p('M46 52C36 90 40 122 48 140h64c8-18 12-50 2-88z', H.cabelo); if (H.id === 'samurai' && f < 5) p('M96 24c18-6 30 6 26 28-2 10-8 16-12 18 4-14 0-26-14-34z', H.cabelo);
  // pernas
  p('M58 134L50 172h26l4-28 4 28h26l-8-38z', saia[0]); p('M80 144l-4 28M66 146l-5 24M94 146l5 24', 'none', saia[1], 2.200); e(62, 176, 13, 6, '#c9a97a'); e(98, 176, 13, 6, '#c9a97a'); p('M55 175q7-6 14 0M91 175q7-6 14 0', 'none', '#c0392b', 2.600);
  if (f >= 2) { p('M52 150l3 20 18 0 1-20z', ferro[0]); p('M108 150l-3 20-18 0-1-20z', ferro[0]); p('M54 159h19M106 159H87', 'none', ferro[1], 2); }
  // tronco
  p('M54 96Q80 86 106 96l5 40Q80 146 49 136z', c1); p('M80 92v50', 'none', c2, 2); p('M66 92l14 26 14-26-14-4z', '#fbf6ea'); p('M58 95l26 36M102 95L82 122', 'none', c3, 5.500); p('M58 95l26 36M102 95L82 122', 'none', T, 0); s.push(`<path d="M50 126Q80 136 110 126l1 11Q80 148 49 137z" fill="${f >= 3 ? '#c0392b' : miko ? '#fbf6ea' : ouro}" stroke="${T}" stroke-width="2.600"/>`);
  if (f >= 3) { // peitoral de lâminas amarradas
    p('M58 98Q80 91 102 98l3 30Q80 137 55 128z', ferro[0]); p('M57 108Q80 115 103 108M56 118q24 8 48 0', 'none', ferro[1], 2.600); for (const x of [64, 72, 80, 88, 96]) p(`M${x} 99v29`, 'none', f >= 5 ? ouro : '#c0392b', 1.800, 'stroke-dasharray="4 5"'); e(80, 107, 6.500, 6.500, ouro); if (f >= 6) p('M80 102l1.500 3.500 3.500.3-2.600 2.300.8 3.500-3.200-1.900-3.200 1.900.8-3.500-2.600-2.300 3.500-.3z', '#c0392b', null); }
  // braço de trás e mão
  p('M56 98C40 104 32 120 32 132l18 6c2-12 6-20 12-26z', c1); e(40, 138, 8, 8, H.pele); if (f >= 2) p('M34 122l18 6-3 9-17-6z', ferro[0]);
  // arma na mão da frente
  const lam = ['#c79a63', '#cfd6e2', '#dfe7f3', '#a9e3ff', '#ffb35c', '#fff1b0'][ar], lam2 = ['#8f6a3d', '#8d97ab', '#7f9cc9', '#4aa6dd', '#e4573d', '#f0c674'][ar];
  if (H.arma === 'katana') { p('M124 130L150 44q8 2 7 10l-24 80z', lam, lam2, 2.400); p('M150 44q8 2 7 10', 'none', '#fff', 1.500); p('M116 146l10-22 9 4-10 22z', '#2c2438'); p('M115 124l24 10', 'none', ouro, 6); }
  else if (H.arma === 'foice') { p('M118 152L140 62', 'none', '#5a4636', 7); p('M136 60c10-22 30-20 34-8-12-3-20 2-26 14z', lam, lam2, 2.400); p('M134 72l10 3', 'none', ouro, 5); }
  else if (H.arma === 'naginata') { p('M112 176L146 42', 'none', '#7a2f2a', 6.500); p('M143 46C140 24 150 8 162 4c0 18-3 32-11 45z', lam, lam2, 2.400); p('M139 52l13 4', 'none', ouro, 5.500); p('M138 60c-6 8-4 16-10 22M144 62c-4 8 0 14-6 22', 'none', '#fbf6ea', 2.600); }
  else { p('M118 170L140 52', 'none', '#6b4a2c', 7); s.push(`<circle cx="143" cy="38" r="15" fill="${lam}" stroke="${lam2}" stroke-width="3"/><circle cx="138" cy="33" r="4.500" fill="#fff" opacity=".8"/>`); p('M132 50q11 8 22 1', 'none', ouro, 4); }
  // braço da frente
  p('M104 98C120 104 130 114 134 128l-16 9c-4-10-10-17-18-22z', c1); if (f >= 2) p('M117 137l17-9 3 8-15 9z', ferro[0]); e(126, 139, 8.500, 8.500, H.pele);
  if (f >= 2) { p('M56 92C40 92 32 104 32 116l22 6 8-24z', ferro[0]); p('M36 106l22 6M34 113l21 6', 'none', ferro[1], 2.200); p('M104 92c16 0 24 12 24 24l-22 6-8-24z', ferro[0]); p('M124 106l-22 6M126 113l-21 6', 'none', ferro[1], 2.200); if (f >= 4) { p('M56 92C46 92 40 97 36 103l21 6 5-11zM104 92c10 0 16 5 20 11l-21 6-5-11z', ouro); } }
  // cabeça
  if (raposa) { p('M48 34L42 4 70 20zM112 34l6-30-28 16z', H.pele); p('M52 28l-4-15 14 9zM108 28l4-15-14 9z', '#4a2c22', null); } else { e(43, 60, 7, 9, H.pele); e(117, 60, 7, 9, H.pele); }
  p('M80 20c26 0 39 17 39 38 0 22-15 36-39 36S41 80 41 58c0-21 13-38 39-38z', H.pele); if (raposa) { p('M80 94c-18 0-31-9-36-23 12-2 24 2 36 2s24-4 36-2c-5 14-18 23-36 23z', '#fff', null); p('M41 58c0 22 15 36 39 36s39-14 39-36', 'none'); }
  // cabelo da frente
  if (ninja) { p('M80 17c29 0 42 18 42 42 0 6-1 11-3 16-10-14-24-17-39-17s-29 3-39 17c-2-5-3-10-3-16 0-24 13-42 42-42z', f >= 1 ? c2 : '#5b5148'); p('M41 72c10-10 24-14 39-14s29 4 39 14c-4 14-18 24-39 24S45 86 41 72z', f >= 1 ? c1 : '#6d6257'); p('M46 50q34-10 68 0v17q-34-9-68 0z', H.pele, null); }
  else if (H.id === 'samurai') { p('M80 17c28 0 41 17 41 38-4-8-12-15-18-17-10 6-26 8-40 4-8 2-20 6-24 14 0-22 13-39 41-39z', H.cabelo); if (f < 5) { p('M70 18c0-14 22-16 24-3 2 6-2 9-6 9H76c-4 0-6-2-6-6z', H.cabelo); p('M72 20h20', 'none', '#c0392b', 4); } }
  else if (miko) { p('M80 16c30 0 43 18 42 44-3-10-8-18-14-22-4 6-10 8-16 8 2-4 2-7 1-10-6 8-18 12-32 11 2-3 3-6 3-9-12 4-22 12-25 23-1-27 11-45 41-45z', H.cabelo); p('M42 62c-3 14-2 28 2 36M118 62c3 14 2 28-2 36', 'none', H.cabelo, 8); p('M38 92l10 3M122 92l-10 3', 'none', '#c0392b', 5); if (f < 5) { p('M104 18c8-10 20-8 18 2s-12 6-18 2zM104 18c4-12-6-18-12-10s4 12 12 10z', '#c0392b'); } }
  else { p('M56 30c6 6 12 8 24 8s18-2 24-8c-2 12-10 16-24 16s-22-4-24-16z', '#fff', null); }
  // rosto
  const y = 62; if (o.humor === 'feliz') p(`M60 ${y}q6-8 12 0M90 ${y}q6-8 12 0`, 'none', T, 3.600); else if (o.humor === 'dor') p(`M60 ${y - 5}l11 5-11 5M102 ${y - 5}l-11 5 11 5`, 'none', T, 3.600); else { for (const x of [66, 96]) { e(x, y, 5.200, 7, T, null); e(x + 1.800, y - 2.500, 1.900, 2.300, '#fff', null); } }
  if (!ninja || o.humor === 'bravo') p(o.humor === 'bravo' ? 'M56 48l16 6M106 48l-16 6' : 'M58 50q7-5 14-2M90 48q7-3 14 2', 'none', H.id === 'raposa' ? '#8a4a1c' : H.cabelo, 3.200);
  if (!ninja) { if (raposa) { p('M75 73q5-4 10 0-2 5-5 5t-5-5z', T, null); p('M80 78q-1 6-7 6M80 78q1 6 7 6', 'none', T, 2.400); } else p(o.humor === 'feliz' ? 'M72 75q9 10 18 0z' : o.humor === 'bravo' ? 'M73 79q8-5 16 0' : o.humor === 'dor' ? 'M74 80q7-6 14 0' : 'M75 77q6 4 12 0', o.humor === 'feliz' ? '#a33a35' : 'none', T, 2.600); s.push('<ellipse cx="56" cy="74" rx="6" ry="3.600" fill="#e4573d" opacity=".28"/><ellipse cx="106" cy="74" rx="6" ry="3.600" fill="#e4573d" opacity=".28"/>'); }
  // faixa, capacete ou coroa
  if (f >= 1 && f < 5 && !miko) { const yy = ninja ? 46 : raposa ? 40 : 40; p(`M42 ${yy + 4}Q80 ${yy - 9} 118 ${yy + 4}l1 9Q80 ${yy} 41 ${yy + 13}z`, '#c0392b'); if (ninja) p(`M66 ${yy - 3}h28v11H66z`, '#cfd6e2'); p(`M41 ${yy + 6}c-10 0-16 6-22 4 4 6 12 6 16 4-2 6-8 8-12 8 10 4 18-4 20-8z`, '#c0392b'); }
  if (f >= 5 && (H.id === 'samurai' || ninja)) { p('M36 60C32 28 54 10 80 10s48 18 44 50c-6-10-14-16-20-18H56c-6 2-14 8-20 18z', ferro[0]); p('M80 10v30M62 14c-4 8-6 16-6 26M98 14c4 8 6 16 6 26', 'none', ferro[1], 2.400); p('M52 42h56l8 8Q80 38 44 50z', ouro); p('M36 60c-8 4-12 12-12 20 8 0 16-4 18-10zM124 60c8 4 12 12 12 20-8 0-16-4-18-10z', ferro[0]); if (ninja) p('M80 40L66 12M80 40l14-28', 'none', ouro, 5); else p('M80 36C58 34 50 16 54 0c4 14 14 20 26 20s22-6 26-20c4 16-4 34-26 36z', ouro); e(80, 38, 5.500, 5.500, '#c0392b'); }
  if (f >= 5 && miko) { p('M50 34l6-22 12 14 12-20 12 20 12-14 6 22Q80 24 50 34z', ouro); [[56, 13], [80, 7], [104, 13]].forEach(([x, yy]) => e(x, yy, 3.600, 3.600, '#c0392b')); p('M46 40c-6 10-6 22-4 32M114 40c6 10 6 22 4 32', 'none', ouro, 2.600); }
  if (f >= 5 && raposa) { p('M58 36Q80 26 102 36l-4 7Q80 35 62 43z', ouro); e(80, 34, 5.500, 5.500, '#c0392b'); [[20, 62], [142, 84], [28, 118]].forEach(([x, yy]) => s.push(`<path class="hr-fogo" d="M${x} ${yy}c8-4 8-12 3-18 0 5-4 6-6 9-3-3-2-6-1-9-6 5-6 15 4 18z" fill="#8fd3ff" stroke="#4aa6dd" stroke-width="1.500"/>`)); }
  const id = 'hrA'; return `<svg viewBox="0 0 176 194" class="heroi ${o.classe || ''}" ${o.tam ? `width="${o.tam}"` : ''} role="img" aria-label="${H.nome}, forma ${f + 1}"><defs><radialGradient id="${id}"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".75"/><stop offset=".6" stop-color="#ffb35c" stop-opacity=".25"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient></defs>${s.join('')}</svg>`;
}
G.HeroiArte = { HEROIS, heroi };
})(window);
