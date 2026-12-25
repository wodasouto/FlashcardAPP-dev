/* Bolhas: estoure a palavra certa antes que ela suba. As ondas alternam figura, significado, ouvido, tema, escrita e tradução. */
(function (G) {
'use strict';
const { $, el, esc, mistura, um, cfg } = Prof, { palco, apresentar, quadro, sfx, FONTE, dados } = Jogos, H = Palavras, TAU = Math.PI * 2;
const NOMES = { fig: 'Figura', sig: 'Significado', ouvir: 'Ouvido', tema: 'Tema', escrita: 'Escrita', inv: 'Tradução' };
const ORDEM = ['fig', 'sig', 'ouvir', 'tema', 'sig', 'escrita', 'inv', 'ouvir', 'tema', 'fig'];
// temas que valem como missão e de onde saem as intrusas (peixe é animal e é comida: esses temas não se misturam)
const TEMAS = { animais: [['animais'], ['casa', 'lugares', 'tempo', 'transporte', 'verbos1']], comida: [['comida', 'bebidas'], ['casa', 'transporte', 'verbos1', 'tempo', 'corpo']], corpo: [['corpo'], ['transporte', 'lugares', 'animais', 'comida', 'verbos1']], transporte: [['transporte'], ['animais', 'comida', 'corpo', 'cores', 'verbos1']], cores: [['cores'], ['casa', 'animais', 'transporte', 'verbos1', 'corpo']], numeros: [['numeros'], ['animais', 'casa', 'corpo', 'cores', 'verbos1']], acoes: [['verbos1', 'verbos2'], ['animais', 'casa', 'lugares', 'cores', 'pessoas']], pessoas: [['pessoas'], ['animais', 'casa', 'comida', 'transporte', 'verbos1']] };
const TITULO = { acoes: ['Ações', '🏃'], comida: ['Comida e bebida', '🍱'] };
const CORES = [[352, 74], [38, 88], [152, 52], [192, 66], [266, 62]];

/* céu de festival, desenhado uma vez só */
function ceu(w, h, k) {
  const cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.scale(k, k);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#10122b'); g.addColorStop(.55, '#232553'); g.addColorStop(1, '#4a3160'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { c.globalAlpha = .25 + r() * .6; c.fillStyle = '#fff'; c.beginPath(); c.arc(r() * w, r() * h * .62, .5 + r() * 1.1, 0, TAU); c.fill(); } c.globalAlpha = 1;
  const mx = w * .8, my = h * .3, l = c.createRadialGradient(mx, my, 10, mx, my, 120); l.addColorStop(0, 'rgba(255,238,200,.32)'); l.addColorStop(1, 'rgba(255,238,200,0)'); c.fillStyle = l; c.fillRect(0, 0, w, h); c.fillStyle = '#ffeecb'; c.beginPath(); c.arc(mx, my, 27, 0, TAU); c.fill(); c.fillStyle = 'rgba(214,180,130,.35)'; [[-8, -6, 6], [9, 5, 4.500], [-3, 10, 3.500]].forEach(([x, y, q]) => { c.beginPath(); c.arc(mx + x, my + y, q, 0, TAU); c.fill(); });
  c.fillStyle = '#1b1b3c'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h - 74); c.quadraticCurveTo(w * .22, h - 150, w * .42, h - 84); c.quadraticCurveTo(w * .7, h - 132, w, h - 66); c.lineTo(w, h); c.fill();
  // telhados e lanternas da festa
  c.fillStyle = '#12122a'; const telha = (x, y, q) => { c.beginPath(); c.moveTo(x - q * .62, y); c.quadraticCurveTo(x - q * .3, y - 4, x - q * .2, y - q * .24); c.lineTo(x + q * .2, y - q * .24); c.quadraticCurveTo(x + q * .3, y - 4, x + q * .62, y); c.closePath(); c.fill(); c.fillRect(x - q * .4, y, q * .8, h - y); }; telha(w * .12, h - 40, 90); telha(w * .47, h - 32, 120); telha(w * .87, h - 42, 96);
  c.fillStyle = 'rgba(255,205,120,.75)'; [[.09, 24], [.15, 24], [.42, 16], [.47, 16], [.52, 16], [.84, 26], [.9, 26]].forEach(([x, y]) => c.fillRect(w * x - 4, h - y, 8, 10));
  const fio = y => { c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.500; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(w / 2, y + 34, w, y - 6); c.stroke(); for (let i = 0; i < 7; i++) { const t = (i + .5) / 7, x = t * w, yy = (1 - t) * (1 - t) * y + 2 * t * (1 - t) * (y + 34) + t * t * (y - 6), b = c.createRadialGradient(x, yy + 9, 1, x, yy + 9, 22); b.addColorStop(0, i % 2 ? 'rgba(255,190,110,.6)' : 'rgba(255,120,90,.6)'); b.addColorStop(1, 'rgba(255,120,90,0)'); c.fillStyle = b; c.fillRect(x - 24, yy - 14, 48, 48); c.fillStyle = i % 2 ? '#ffc875' : '#e4573d'; c.beginPath(); c.ellipse(x, yy + 9, 6.500, 8, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 3.500, yy, 7, 2); c.fillRect(x - 3.500, yy + 16, 7, 2); } }; fio(h - 96);
  return cv;
}

function jogar(l) {
  const D = dados('bolhas', l), X = palco({ id: 'bolhas', titulo: l === 'ja' ? '<span lang="ja">シャボン玉</span>' : 'Bubble pop', vidas: 3 }), Q = quadro(X), c = Q.c; X.placar(0);
  const M = el('<div class="jb-missao"><small></small><div class="jb-pede"></div><div class="jb-pontos"></div></div>'); X.area.append(M);
  let fundo = ceu(Q.w, Q.h, Q.k), bs = [], gotas = [], textos = [], onda = 0, tipo = 'sig', fila = [], alvo = null, extras = [], tNasce = 0, t = 0, tAlvo = 0, lento = 0, tEstrela = 18, tremor = 0, falhas = 0, ondaErros = 0, tema = null, faltam = 0, livre = false, voltar = []; const usadas = new Set();
  Q.aoMudar = () => { fundo = ceu(Q.w, Q.h, Q.k); }; const teto = () => M.offsetHeight + 14, aoTema = x => tema && tema.temas.has(x.tema);
  const texto = (b) => b.estrela ? '★' : b.txt || (tipo === 'inv' ? b.x.pt : b.x.w), leitura = b => !b.txt && !b.estrela && tipo !== 'inv' && l === 'ja' && cfg('furi') && b.x.k !== b.x.w ? b.x.k : '';

  /* ── bolha ── */
  function linhas(s, r) { const max = r * 1.62; let q = Math.min(r * .62, 30); const quebra = z => { c.font = `700 ${z}px ${FONTE(tipo === 'inv' ? 'en' : l)}`; if (c.measureText(s).width <= max || !/[ ,]/.test(s)) return [s]; const ps = s.split(/(?<=[ ,])/), ls = ['']; ps.forEach(p => { if (ls[ls.length - 1] && c.measureText(ls[ls.length - 1] + p.trimEnd()).width > max) ls.push(p); else ls[ls.length - 1] += p; }); return ls.map(x => x.trim()); }; let ls = quebra(q); while (q > 11 && (ls.some(x => c.measureText(x).width > max) || ls.length * q * 1.12 > r * 1.45)) { q -= 1; ls = quebra(q); } return { ls, q }; }
  function nasce(x, o = {}) {
    const s = o.txt || (o.estrela ? '★' : tipo === 'inv' ? x.pt : x.w), base = Math.max(37, Math.min(54, Q.w * .108)), r = o.estrela ? 27 : base + Math.min(13, Math.max(0, s.length - (l === 'ja' && tipo !== 'inv' ? 3 : 5)) * 1.700);
    let mx = 0, melhor = -1; for (let i = 0; i < 9; i++) { const px = r + 6 + Math.random() * (Q.w - 2 * r - 12), d = Math.min(999, ...bs.filter(b => b.y > Q.h - 230).map(b => Math.hypot(b.pos - px, b.y - (Q.h + r)) - b.r - r)); if (d > melhor) { melhor = d; mx = px; } } if (melhor < 4 && !o.ja) return false;
    const [mt, sa] = o.estrela ? [44, 95] : um(CORES); const b = { x, pos: o.x0 || mx, y: Q.h + r + (o.atraso || 0), r, f: Math.random() * TAU, a: 7 + Math.random() * 9, w: .8 + Math.random() * .7, v: .85 + Math.random() * .3, mt, sa, estrela: !!o.estrela, txt: o.txt, certo: o.certo, cresce: 0, treme: 0 }; b.L = linhas(texto(b), r); bs.push(b); return true;
  }
  function desenha(b) {
    const r = b.r * Math.min(1, b.cresce), px = b.pos + (b.treme > 0 ? Math.sin(b.treme * 60) * 5 : 0), y = b.y, g = c.createRadialGradient(px, y, r * .25, px, y, r); if (r < 2) return; const m = b.morta;
    g.addColorStop(0, m ? 'rgba(90,90,110,.32)' : `hsla(${b.mt},${b.sa}%,58%,.2)`); g.addColorStop(.72, m ? 'rgba(90,90,110,.4)' : `hsla(${b.mt},${b.sa}%,52%,.4)`); g.addColorStop(1, m ? 'rgba(120,120,140,.6)' : `hsla(${b.mt},${b.sa}%,68%,.88)`); c.fillStyle = g; c.beginPath(); c.arc(px, y, r, 0, TAU); c.fill();
    if (b.brilha) { c.strokeStyle = `rgba(255,236,170,${.6 + .4 * Math.sin(t * 9)})`; c.lineWidth = 5; c.beginPath(); c.arc(px, y, r + 5, 0, TAU); c.stroke(); }
    c.strokeStyle = m ? 'rgba(200,200,215,.4)' : 'rgba(255,255,255,.55)'; c.lineWidth = 1.600; c.beginPath(); c.arc(px, y, r - .8, 0, TAU); c.stroke();
    // reflexos: lua em cima, cor trocada embaixo
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = r * .085; c.beginPath(); c.arc(px, y, r * .8, Math.PI * 1.130, Math.PI * 1.400); c.stroke(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(px - r * .2, y - r * .77, r * .045, 0, TAU); c.fill(); c.strokeStyle = `hsla(${b.mt + 150},90%,80%,.45)`; c.lineWidth = r * .06; c.beginPath(); c.arc(px, y, r * .83, Math.PI * .150, Math.PI * .420); c.stroke();
    if (b.estrela) { c.fillStyle = '#ffe9a8'; c.font = `900 ${r * 1.100}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', px, y + 1); return; }
    const { ls, q } = b.L, lt = leitura(b), dy = lt ? q * .22 : 0; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = `700 ${q}px ${FONTE(tipo === 'inv' ? 'en' : l)}`; c.strokeStyle = 'rgba(16,18,43,.72)'; c.lineWidth = 4.500; c.fillStyle = m ? '#cfcbd8' : '#fff';
    ls.forEach((s, i) => { const yy = y + dy + (i - (ls.length - 1) / 2) * q * 1.140; c.strokeText(s, px, yy); c.fillText(s, px, yy); });
    if (lt) { c.font = `500 ${Math.max(10, q * .46)}px ${FONTE(l)}`; c.lineWidth = 3; const yy = y + dy - q * .92; c.strokeText(lt, px, yy); c.fillText(lt, px, yy); }
    if (b.nota) { c.font = `600 12px ${FONTE('en')}`; const w = c.measureText(b.nota).width + 14; c.fillStyle = 'rgba(16,18,43,.92)'; c.beginPath(); const x0 = Math.max(4, Math.min(Q.w - w - 4, px - w / 2)); c.roundRect ? c.roundRect(x0, y + r - 4, w, 22, 8) : c.rect(x0, y + r - 4, w, 22); c.fill(); c.fillStyle = '#ffd9d3'; c.fillText(b.nota, x0 + w / 2, y + r + 7.500); }
  }
  function espirra(b, cor) { const n = Jogos.reduz.matches ? 4 : 15; for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .4, v = 70 + Math.random() * 150; gotas.push({ x: b.pos + Math.cos(a) * b.r * .8, y: b.y + Math.sin(a) * b.r * .8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 1.500 + Math.random() * 3.500, t: 0, d: .5 + Math.random() * .35, cor: cor || `hsl(${b.mt},${b.sa}%,76%)` }); } gotas.push({ anel: 1, x: b.pos, y: b.y, r: b.r, t: 0, d: .32, cor: cor || '#fff' }); }
  const flutua = (s, x, y, cor = '#ffe9a8', q = 20) => textos.push({ s, x: Math.max(40, Math.min(Q.w - 40, x)), y, t: 0, cor, q });

  /* ── missão ── */
  function mostra() {
    const s = $('small', M), p = $('.jb-pede', M); M.className = 'jb-missao jb-' + tipo; s.textContent = tipo === 'tema' ? 'Estoure tudo que for' : { fig: 'Estoure a palavra da figura', sig: 'Estoure a palavra que significa', ouvir: 'Ouça e estoure', escrita: 'Estoure a escrita certa', inv: 'Estoure a tradução de' }[tipo];
    p.innerHTML = tipo === 'fig' ? `<i>${alvo.fig}</i>` : tipo === 'sig' ? `<b>${esc(alvo.pt)}</b>` : tipo === 'ouvir' ? '<button class="jb-ouvir" aria-label="Ouvir de novo">🔊</button>' : tipo === 'escrita' ? `<b>${esc(alvo.pt)}</b><button class="jb-ouvir menor" aria-label="Ouvir">🔊</button>` : tipo === 'inv' ? `<b class="${l}" lang="${l}">${H.html(alvo)}</b><button class="jb-ouvir menor" aria-label="Ouvir">🔊</button>` : `<b>${tema.icone} ${tema.nome}</b>`;
    const b = $('.jb-ouvir', p); if (b) b.onclick = () => H.falar(alvo); pinta();
  }
  const pinta = () => { const n = tipo === 'tema' ? 6 : X.estado.total, f = tipo === 'tema' ? 6 - faltam : n - fila.length - (alvo ? 1 : 0); $('.jb-pontos', M).innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < f ? 'ok' : ''}"></i>`).join(''); };
  // a próxima pedida é, de preferência, uma que já está na tela: o jogo não para
  function proximo() {
    if (!fila.length) return fimOnda(); const jaTem = tipo === 'escrita' ? -1 : fila.findIndex(x => bs.some(b => b.x === x && !b.morta && b.y > Q.h * .42 && b.y < Q.h)); alvo = fila.splice(Math.max(0, jaTem), 1)[0];
    falhas = 0; tAlvo = t; livre = false; bs.forEach(b => { b.brilha = false; }); mostra(); X.estado.alvo = alvo;
    if (tipo === 'escrita') { bs.forEach(b => { if (!b.estrela) b.foge = true; }); const vs = new Set(); for (let i = 0; i < 24 && vs.size < (onda > 6 ? 3 : 2); i++) { const e = H.errada(alvo); if (e) vs.add(e); } const op = mistura([{ txt: l === 'ja' ? alvo.k : alvo.w, certo: true }, ...[...vs].map(v => ({ txt: v, certo: false }))]), q = Q.w / op.length; op.forEach((o, i) => nasce(alvo, { ...o, ja: true, x0: q * (i + .5), atraso: (i % 2) * 58 })); }
    if ((tipo === 'ouvir' || tipo === 'escrita') && Voz.temVoz) H.falar(alvo);
  }
  function novaOnda() {
    onda++; ondaErros = 0; tipo = ORDEM[(onda - 1) % ORDEM.length]; if (tipo === 'ouvir' && !Voz.temVoz) tipo = 'sig'; alvo = null; tema = null; X.estado.onda = onda; let ps;
    if (tipo === 'tema') {
      const ids = H.temas(l), nv = Math.max(2, H.aberto(l)), id = um(Object.keys(TEMAS).filter(k => k !== D.tema)), de = n => new Set(n.map(z => ids.findIndex(q => q.id === z))), T = TEMAS[id], info = TITULO[id] || [ids.find(q => q.id === T[0][0]).nome, ids.find(q => q.id === T[0][0]).icone]; D.tema = id;
      tema = { temas: de(T[0]), nome: info[0], icone: info[1] }; const fora = de(T[1]), v = H.voc(l); ps = mistura(H.banco(l).filter(x => tema.temas.has(x.tema) && x.nivel <= nv)).sort((a, b) => !!v[b.w] - !!v[a.w]).slice(0, 9); extras = mistura(H.banco(l).filter(x => fora.has(x.tema) && x.nivel <= nv)).sort((a, b) => !!v[b.w] - !!v[a.w]).slice(0, 14); faltam = 6; fila = []; X.estado.total = 6;
    } else {
      const f = tipo === 'fig' ? x => x.figura : tipo === 'escrita' ? x => (l === 'ja' ? x.k : x.w).length >= 3 && !!H.errada(x) : null, n = 7; ps = voltar.filter(x => !f || f(x)).slice(0, 2); voltar = voltar.filter(x => !ps.includes(x));
      const fora = new Set([...usadas, ...ps.map(x => x.w)]); for (const x of H.escolher(l, n + 4, { novas: onda === 1 ? 4 : 3, fora, filtro: f })) if (ps.length < n && !ps.some(y => H.conflita(x, y, tipo === 'ouvir'))) ps.push(x);
      const v = H.voc(l); extras = []; ps.forEach(x => H.iscas(x, 2, { ouvido: tipo === 'ouvir' }).forEach(y => { if (!extras.includes(y) && ![...ps, ...extras].some(z => H.conflita(y, z, tipo === 'ouvir'))) extras.push(y); })); fila = mistura(ps).sort((a, b) => !!v[b.w] - !!v[a.w]); X.estado.total = fila.length;
    }
    ps.forEach(x => usadas.add(x.w)); if (usadas.size > 60) usadas.clear(); X.estado.tipo = tipo; const v = H.voc(l), novas = ps.filter(x => !v[x.w]).slice(0, 5), vai = () => { flutua(`Onda ${onda}`, Q.w / 2, Q.h * .46, '#fff', 34); flutua(NOMES[tipo], Q.w / 2, Q.h * .46 + 34, '#ffe9a8', 18); if (tipo === 'tema') { alvo = null; mostra(); X.estado.alvo = null; } else proximo(); tNasce = 0; rodando = true; };
    M.style.visibility = 'hidden'; const inicia = () => { M.style.visibility = ''; vai(); }; if (novas.length && tipo !== 'tema') apresentar(X, novas, novas.length === 1 ? 'Palavra nova' : `${novas.length} palavras novas`, inicia); else inicia();
  }
  let rodando = false;
  function fimOnda() {
    rodando = false; alvo = null; X.estado.alvo = null; const perf = !ondaErros; bs.forEach((b, i) => X.depois(i * 70, () => { if (bs.includes(b)) { espirra(b); bs.splice(bs.indexOf(b), 1); sfx('pop', i); } })); X.soma(20 + onda * 5); sfx('estrela'); M.style.visibility = 'hidden';
    flutua(perf ? 'Onda perfeita!' : 'Onda vencida!', Q.w / 2, Q.h * .42, '#fff', 28); if (perf && X.ganhaVida()) flutua('+1 vida', Q.w / 2, Q.h * .42 + 34, '#ff9d8d', 18); X.depois(1500, novaOnda);
  }
  function certo(b) {
    const x = b.x, rap = Math.max(0, 1 - (t - tAlvo) / 6), mult = 1 + Math.floor(X.combo / 5) * .5; b.fora = true; bs.splice(bs.indexOf(b), 1); espirra(b); sfx('pop', X.combo); X.acertou(x); const p = Math.round((10 + rap * 10) * mult); X.soma(p); flutua('+' + p, b.pos, b.y - 8); if (X.combo && X.combo % 5 === 0) { flutua(`${X.combo} seguidas!`, Q.w / 2, Q.h * .5, '#fff', 24); sfx('estrela'); }
    H.resposta(x, true, { facil: rap > .8, ajuda: falhas > 0 }); if (G.Heroi) Heroi.conta('bolhas'); if (tipo !== 'inv') H.falar(x);
    if (tipo === 'tema') { flutua(x.pt, b.pos, b.y + 16, '#fff', 15); if (--faltam <= 0) { pinta(); fimOnda(); } else pinta(); return; }
    alvo = null; livre = true; const pd = $('.jb-pede', M); M.classList.add('ok'); pd.innerHTML = `<b class="${l}" lang="${l}">${H.html(x)}</b><span>${esc(x.pt)}</span>`; pinta(); X.depois(tipo === 'escrita' ? 750 : 620, () => { if (rodando) proximo(); });
  }
  function errado(b) {
    b.treme = .4; b.morta = true; b.nota = tipo === 'escrita' ? 'assim não' : tipo === 'inv' ? '' : b.x.pt; if (tipo === 'inv') b.nota = b.x.w; X.errou(tipo === 'tema' ? b.x : alvo); ondaErros++; falhas++; sfx('erro'); tremor = .25; if (tipo !== 'tema' && falhas === 1) { H.resposta(alvo, false); if (!voltar.includes(alvo)) voltar.push(alvo); } if (tipo === 'tema') H.resposta(b.x, false);
    if (falhas >= 2 || tipo === 'escrita') bs.forEach(z => { if (tipo === 'escrita' ? z.certo : z.x === alvo) z.brilha = true; }); if (X.perdeVida() <= 0) acabou();
  }
  function escapou(b) { sfx('escapou'); X.errou(b.x); ondaErros++; H.resposta(b.x, false); if (!voltar.includes(b.x)) voltar.push(b.x); const pd = $('.jb-pede', M); M.classList.add('ruim'); pd.innerHTML = `<b class="${l}" lang="${l}">${H.html(b.x)}</b><span>${esc(b.x.pt)}</span>`; H.falar(b.x); alvo = null; livre = true; if (X.perdeVida() <= 0) return acabou(); X.depois(1300, () => { if (rodando) proximo(); }); }
  function acabou() { rodando = false; alvo = null; if (onda > (D.onda || 0)) D.onda = onda; X.depois(700, () => X.fim({ venceu: onda >= 4, titulo: onda >= 8 ? 'Que fôlego!' : onda >= 4 ? 'Boa partida!' : 'As bolhas venceram', sub: `Você chegou à onda ${onda}. Melhor: onda ${D.onda}.`, estrelas: onda >= 8 ? 3 : onda >= 4 ? 2 : 1, xp: Math.min(60, 4 + X.certas.length + onda * 2), denovo: () => jogar(l) })); }

  /* ── toque ── */
  Q.cv.addEventListener('pointerdown', e => {
    e.preventDefault(); if (X.pausado || X.acabou) return; const r = Q.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let m = null, md = 1e9; bs.forEach(b => { const d = Math.hypot(b.pos - x, b.y - y) - b.r; if (d < 9 && d < md && !b.morta && !b.foge) { md = d; m = b; } });
    if (!m) { gotas.push({ anel: 1, x, y, r: 5, t: 0, d: .25, cor: 'rgba(255,255,255,.5)' }); return; }
    if (m.estrela) { bs.splice(bs.indexOf(m), 1); espirra(m, '#ffe08a'); sfx('estrela'); if (X.vidas < 3 && X.ganhaVida()) flutua('+1 vida', m.pos, m.y); else { X.soma(30); lento = 5; flutua('Câmera lenta!', m.pos, m.y); } return; }
    if (!rodando || (!alvo && tipo !== 'tema') || livre && tipo !== 'tema') return; const bom = tipo === 'tema' ? aoTema(m.x) : tipo === 'escrita' ? m.certo : m.x === alvo; bom ? certo(m) : errado(m);
  });

  /* ── quadro a quadro ── */
  X.laco(dt => {
    t += dt; if (lento > 0) lento -= dt; const fator = lento > 0 ? .4 : 1, v = Math.min(34 + onda * 4.500, 86) * (Q.h / 560) * fator, tt = teto();
    if (rodando) {
      const max = Math.min(4 + Math.floor(onda / 2), Math.max(5, Math.floor(Q.w * Q.h / 47000))), viva = bs.filter(b => !b.morta && !b.estrela && !b.foge), falta = alvo && tipo !== 'tema' && tipo !== 'escrita' && !viva.some(b => b.x === alvo); tNasce -= dt * fator; if (falta) tNasce = Math.min(tNasce, .15);
      if (tipo !== 'escrita' && tNasce <= 0 && (viva.length < max || falta)) {
        const naTela = new Set(bs.map(b => b.x && b.x.w)); let x = null; if (tipo === 'tema') { const deTema = viva.filter(b => aoTema(b.x)).length, L = deTema < 2 || (deTema < 3 && Math.random() < .5) ? H.banco(l).filter(z => aoTema(z) && z.nivel <= Math.max(2, H.aberto(l)) && !naTela.has(z.w)) : extras.filter(z => !naTela.has(z.w)); x = um(L); }
        else if (alvo && !naTela.has(alvo.w)) x = alvo; else x = um([...fila, ...fila, ...extras].filter(z => !naTela.has(z.w)));
        if (x && nasce(x, { ja: x === alvo })) tNasce = x === alvo ? .35 : .55 + Math.random() * .5; else tNasce = .12;
      }
      tEstrela -= dt; if (tEstrela <= 0) { nasce(null, { estrela: true, ja: true }); tEstrela = 24 + Math.random() * 14; }
    }
    // sobe, balança e não se amontoa
    for (const b of bs) { b.cresce = Math.min(1, b.cresce + dt * 3.500); if (b.treme > 0) b.treme -= dt; b.f += dt * b.w; b.y -= v * b.v * (b.foge ? 5 : b.morta ? 1.700 : b.estrela ? 1.500 : 1) * dt; b.pos += Math.cos(b.f) * b.a * dt; }
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], b = bs[j], dx = b.pos - a.pos, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, s = a.r + b.r + 3 - d; if (s > 0) { const e = Math.min(s, 3) * .5, ux = dx / d || .1, uy = dy / d; a.pos -= ux * e; b.pos += ux * e; a.y -= uy * e * .4; b.y += uy * e * .4; } }
    for (const b of [...bs]) { b.pos = Math.max(b.r + 2, Math.min(Q.w - b.r - 2, b.pos)); if (b.y < tt - b.r * .1 || b.y < -b.r) { bs.splice(bs.indexOf(b), 1); if (b.estrela || b.morta || b.foge || !rodando) continue; if (tipo === 'escrita' ? b.certo && alvo : b.x === alvo) { espirra(b, '#8f8aa8'); escapou(b); } else espirra(b, 'rgba(180,176,200,.6)'); } }
    c.save(); if (tremor > 0) { tremor -= dt; c.translate((Math.random() - .5) * 9, (Math.random() - .5) * 7); } c.drawImage(fundo, 0, 0, Q.w, Q.h); if (lento > 0) { c.fillStyle = `rgba(90,140,220,${.12 * Math.min(1, lento)})`; c.fillRect(0, 0, Q.w, Q.h); } bs.forEach(desenha);
    gotas = gotas.filter(g => (g.t += dt) < g.d); gotas.forEach(g => { const k = g.t / g.d; c.globalAlpha = 1 - k; if (g.anel) { c.strokeStyle = g.cor; c.lineWidth = 3 * (1 - k); c.beginPath(); c.arc(g.x, g.y, g.r * (1 + k * .5), 0, TAU); c.stroke(); } else { g.vy += 340 * dt; g.x += g.vx * dt; g.y += g.vy * dt; c.fillStyle = g.cor; c.beginPath(); c.arc(g.x, g.y, g.r * (1 - k * .5), 0, TAU); c.fill(); } }); c.globalAlpha = 1;
    textos = textos.filter(z => (z.t += dt) < 1.150); c.textAlign = 'center'; c.textBaseline = 'middle'; textos.forEach(z => { const k = z.t / 1.150; c.globalAlpha = k > .6 ? (1 - k) / .4 : 1; c.font = `800 ${z.q * Math.min(1, .6 + z.t * 4)}px ${FONTE('en')}`; c.lineWidth = 5; c.strokeStyle = 'rgba(16,18,43,.8)'; c.strokeText(z.s, z.x, z.y - k * 34); c.fillStyle = z.cor; c.fillText(z.s, z.x, z.y - k * 34); }); c.globalAlpha = 1; c.restore();
  });
  X.estado.bolhas = () => bs.map(b => ({ x: b.pos, y: b.y, r: b.r, w: b.x && b.x.w, morta: !!b.morta, foge: !!b.foge, estrela: b.estrela, bom: !b.estrela && !!b.x && (tipo === 'tema' ? !!aoTema(b.x) : tipo === 'escrita' ? !!b.certo : b.x === alvo) })); X.estado.pronto = () => rodando && (tipo === 'tema' || (!!alvo && !livre));
  (document.fonts ? Promise.race([document.fonts.load(`700 20px ${FONTE(l)}`, l === 'ja' ? 'あ亜' : 'a'), Voz.espera(600)]) : Promise.resolve()).catch(() => {}).then(() => { if (X.vivo) novaOnda(); });
}
Jogos.lista.push({ id: 'bolhas', nome: l => l === 'ja' ? 'Bolhas' : 'Bolhas', sub: l => { const o = dados('bolhas', l).onda; return o ? `melhor: onda ${o}` : 'estoure a palavra certa'; }, cor: ['#2b2f66', '#5b3a72'], abrir: jogar,
  arte: l => { const b = (x, y, r, h, s) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="hsl(${h} 70% 56% / .42)" stroke="#fff" stroke-opacity=".7" stroke-width="1.500"/><path d="M${-r * .72} ${-r * .3}A${r * .78} ${r * .78} 0 0 1 ${-r * .1} ${-r * .77}" stroke="#fff" stroke-width="${r * .12}" stroke-linecap="round" fill="none"/><text y="${r * .24}" font-size="${r * .74}" font-weight="700" fill="#fff" text-anchor="middle">${s}</text></g>`, w = l === 'ja' ? ['花', '犬', 'あ', '水'] : ['cat', 'sun', 'go', 'red']; return `<svg viewBox="0 0 160 92" aria-hidden="true"><circle cx="134" cy="20" r="9" fill="#ffeecb"/><path d="M0 92V78q30-22 62-6 44-20 98-2v22z" fill="#17173a"/>${b(40, 52, 25, 352, w[0])}${b(92, 34, 20, 38, w[1])}${b(124, 64, 17, 192, w[2])}${b(74, 74, 12, 152, w[3])}</svg>`; } });
})(window);
