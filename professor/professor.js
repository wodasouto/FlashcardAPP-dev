/* Professor: motor dos exercícios (falar, lembrar, ler, ouvir, montar, diálogo, pares) e o microfone.
   As telas (Hoje, Praticar, Progresso) ficam em telas.js. Usa Voz, Avaliar, Memoria, Dicas e Cursos. */
(function (G) {
'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const mistura = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const um = a => a[Math.floor(Math.random() * a.length)];
Memoria.abrir();
const S = () => Memoria.S, lang = () => S().lang, curso = l => (G.Cursos || {})[l || lang()] || { licoes: [], textos: [], dialogos: [], pares: [] };
function cfg(k, v) { if (v === undefined) return S().cfg[k]; S().cfg[k] = v; Memoria.salvar(); return v; }

const IDIOMA = {
  ja: { nome: 'japonês', proprio: '日本語', bom: [['完璧！', 'Perfeito!'], ['すごい！', 'Incrível!'], ['ばっちり！', 'Na mosca!']], ok: [['いいですね！', 'Muito bom!'], ['その調子！', 'Continue assim!']], quase: [['もう少し！', 'Quase lá!'], ['惜しい！', 'Passou perto!']], ruim: [['もう一度！', 'Mais uma vez!'], ['ゆっくりでいいよ', 'Com calma']] },
  en: { nome: 'inglês', proprio: 'English', bom: [['Perfect!', 'Perfeito!'], ['Spot on!', 'Na mosca!'], ['Nailed it!', 'Mandou bem!']], ok: [['Great job!', 'Muito bom!'], ['Nice!', 'Boa!']], quase: [['Almost there!', 'Quase lá!'], ['So close!', 'Passou perto!']], ruim: [['Try again!', 'Mais uma vez!'], ['Take your time', 'Com calma']] }
};

/* ═══ frases e palavras ═══ */
const RE = /([0-9一-龯々]+)\[([^\]]+)\]|([^\[\]0-9一-龯々]+|[0-9一-龯々]+)/g;
const cache = new Map();
// "私[わたし]は 学生[がくせい]です。" → [{s, k, r:[[base,leitura]]}] ; em inglês, uma palavra por bloco
function tokens(j, l = lang()) {
  const id = l + j; if (cache.has(id)) return cache.get(id);
  const t = j.trim().split(/\s+/).map(tk => {
    if (l !== 'ja') return { s: tk };
    const r = []; let m; RE.lastIndex = 0; while ((m = RE.exec(tk))) r.push(m[1] ? [m[1], m[2]] : [m[3]]);
    return { r, s: r.map(x => x[0]).join(''), k: r.map(x => x[1] || x[0]).join('') };
  });
  cache.set(id, t); return t;
}
const falavel = (j, l = lang()) => tokens(j, l).map(t => t.s).join(l === 'ja' ? '' : ' ');
/* ── montar frase: o texto do bloco não entrega a ordem (sem ponto final nem maiúscula de começo) ── */
const semPonto = t => t.s.replace(/[、。.,!?！？]+$/, '');
const textoBloco = (ts, i, l) => l === 'ja' ? rubi({ r: ts[i].r.map(([b, k]) => [b.replace(/[、。！？]+$/, ''), k]) }, l) : esc(semPonto(ts[i]).toLowerCase() === 'i' ? 'I' : i ? semPonto(ts[i]) : /^(I|I'|[A-Z][a-z]+day)/.test(ts[i].s) ? semPonto(ts[i]) : semPonto(ts[i]).toLowerCase());
/* Em japonês, os blocos com partícula trocam de lugar antes do verbo sem erro. Devolve 'igual', 'vale' (certo, mas menos comum) ou ''.
   A frase é cortada em orações (até て, ので, ば, ことが…) e só grupos inteiros se movem; perguntas, は com が e de…até ficam na ordem normal. */
const ORACAO = /(て|ても|ては|ので|けど|ば|たら|なると|ことが|ことは|ように|ほうが)、?$|から、$|^(はい|いいえ|すみません|ごめん|わかった|いいですね|久しぶり|それ)[、！]/, SOLTO = /(は|が|を|に|で|へ|も|から|まで|より)、?$|、$|^(今|今日|明日|昨日|去年|来年|毎日|毎朝|毎晩|時々|夜|よく|初めて|(友達|家族)と)$/, PRESO = /^(お世話に|楽しみに|自然に|上手に)$/, PERG = /何|誰|どこ|どちら|どれ|どう|いつ|いくら|どんな/;
function ordemServe(ts, idx, l) {
  const s = i => semPonto(ts[i]), alvo = ts.map(semPonto), feito = idx.map(s); if (feito.join('|') === alvo.join('|')) return 'igual'; if (l !== 'ja' || /こと(です|でした)/.test(alvo[alvo.length - 1])) return '';
  let a = 0; for (let b = 0; b < ts.length; b++) {
    if (b < ts.length - 1 && !(ORACAO.test(ts[b].s) && ts[b].s !== '初めて')) continue;
    const gs = []; let g = []; for (let i = a; i < b; i++) { g.push(i); if (SOLTO.test(ts[i].s) && !PRESO.test(ts[i].s)) { gs.push(g); g = []; } } const fim = [...g, b], txt = x => x.map(s).join('|'), fixo = x => PERG.test(txt(x)), f = x => ts[x[x.length - 1]].s;
    const preso = gs.some(x => /は$/.test(f(x))) && gs.some(x => /が$/.test(f(x))) || gs.some(x => /から$/.test(f(x))) && gs.some(x => /まで$/.test(f(x)));
    const parte = feito.slice(a, b + 1); if (parte.join('|') !== txt([...gs.flat(), ...fim])) { if (preso || parte.slice(-fim.length).join('|') !== txt(fim)) return ''; const resto = parte.slice(0, -fim.length), livres = gs.slice(); let p = 0, k = 0; while (p < resto.length) { const q = livres.findIndex(x => resto.slice(p, p + x.length).join('|') === txt(x)); if (q < 0) return ''; const x = livres.splice(q, 1)[0]; if (fixo(x) && gs.indexOf(x) !== k) return ''; p += x.length; k++; } if (livres.length) return ''; }
    a = b + 1;
  }
  return 'vale';
}
// Para a voz, palavra solta vai em kana: 辛い sozinho poderia sair "tsurai"
const falavelTk = (t, l) => l === 'ja' ? t.k.replace(/[、。！？]/g, '') : t.s;
function rubi(t, l) { return l === 'ja' ? t.r.map(([b, k]) => k ? `<ruby>${esc(b)}<rt>${esc(k)}</rt></ruby>` : esc(b)).join('') : esc(t.s); }
function fraseHTML(f, l = lang(), o = {}) {
  const ts = tokens(f.j, l), ro = l === 'ja' ? (f.r || '').split(' ') : ts.map(t => G.Figurada ? Figurada(t.s) : '');
  return `<div class="pf-frase ${l} ${o.classe || ''}">${ts.map((t, i) => `<span class="tk" data-i="${i}"><span class="tx">${rubi(t, l)}</span><span class="ro">${esc(ro[i] || '')}</span></span>`).join('')}</div>`;
}
// Texto do ensino: {japonês} fica clicável, **negrito**
function rico(t, l = lang()) {
  return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\{(.+?)\}/g, (_, j) => { const x = j.replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"'); return `<button class="pf-ex ${l}" data-diz="${esc(x)}">${tokens(x, l).map(k => rubi(k, l)).join(l === 'ja' ? '' : ' ')}</button>`; });
}
const IND = {};
function frase(id, l = lang()) {
  if (!IND[l]) { IND[l] = new Map(); const C = curso(l); C.licoes.forEach(L => L.f.forEach(f => IND[l].set(f.id, { ...f, licao: L.n }))); C.textos.forEach(t => t.f.forEach((f, i) => IND[l].set(t.id + '.' + i, { ...f, id: t.id + '.' + i }))); C.dialogos.forEach(t => t.f.forEach((f, i) => IND[l].set(t.id + '.' + i, { ...f, id: t.id + '.' + i }))); }
  if (id && id.startsWith('x:')) { const x = (Memoria.M(l).extras || {})[id]; return x ? { id, ...x } : null; }      // frase que o professor corrigiu na conversa
  if (id && id.startsWith('w:')) return G.Palavras ? Palavras.comoFrase(id, l) : null;      // palavra dos jogos
  return IND[l].get(id) || (id && id.startsWith('c:') ? cartaoFrase(id, l) : null);
}
// Cartão dos baralhos do app vira frase: c:<pasta>:<frente>
function cartaoFrase(id, l) {
  const [, p, ...r] = id.split(':'), frente = r.join(':'), f = (typeof folders !== 'undefined' ? folders : []).find(x => String(x.id) === p); if (!f) return null;
  const c = f.cards.find(x => x.front === frente); return c ? deCartao(c, id, l) : null;
}
function deCartao(c, id, l) {
  if (l === 'ja') {
    const k = spokenText(c), alts = k.split(/\s*[/、]\s*/).filter(Boolean), pt = c.back.split(/\s*[—–\n]\s*/).filter(x => !JP.test(x.replace(/\([^)]*\)/g, ''))).join(' · ').replace(/\s*\([^)]*[぀-ヿ一-龯][^)]*\)/g, '');
    const kana = JP.test(k) ? alts[0] : romajiToHiragana(k.split('/')[0].trim());
    return { id, j: kana, r: JP.test(c.front) ? '' : c.front.split('/')[0].trim(), p: pt || c.back, a: alts.slice(1), romajiTodo: true };
  }
  const f = c.front.split(/\s*\/\s*/); return { id, j: f[0], p: c.back.split('\n')[0], a: f.slice(1) };
}

/* ═══ avaliação ═══ */
let dic = {};
async function dicionario(l) {
  if (dic[l]) return dic[l];
  return dic[l] = fetch(new URL(l === 'ja' ? 'leituras-ja.txt' : 'fonemas-en.txt', PASTA)).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { if (l === 'ja') return Avaliar.carregarLeituras(t); const n = Avaliar.carregarFonemas(t); if (G.Figurada) Figurada.completar(); return n; }).catch(() => { dic[l] = null; });
}
const PASTA = new URL('.', document.currentScript.src);
function avaliar(l, alvos, alts) { let m = null; alvos.forEach(j => { const r = Avaliar.avaliar(l, typeof j === 'string' ? tokens(j, l) : j, alts); if (!m || r.nota > m.nota) m = { ...r, alvo: j }; }); return m; }
const faixa = n => n >= 95 ? 'bom' : n >= 82 ? 'ok' : n >= 60 ? 'quase' : 'ruim';
const passou = n => n >= 82;

// Quais sons difíceis a frase exercita: acerto também conta para a estatística dos sons fracos
function sonsDa(l, tk) {
  const s = new Set();
  if (l === 'ja') {
    const ms = Avaliar.moras(tk.k || ''); ms.forEach((m, i) => {
      const a = ms[i - 1] || '';
      if (m === 'っ') s.add('ja-tsu-falta'); if (m === 'ん') s.add('ja-n'); if (/^[らりるれろ]/.test(m)) s.add('ja-r'); if (/^[はひへほ]/.test(m) && i < ms.length - 1) s.add('ja-h'); if (m === 'つ') s.add('ja-tsu'); if (m.length > 1) s.add('ja-yoon');
      if (m === 'ー' || (i && /[おこそとのほもよろごぞどぼぽょ]$/.test(a) && m === 'う') || (/[えけせてねへめれげぜでべぺ]$/.test(a) && m === 'い')) s.add('ja-longa-falta'); if (i === ms.length - 1 && /[えけせてねめれげぜでべおことのもよろごどぼ]$/.test(m)) s.add('ja-vogal-fechada');
    });
  } else Avaliar.palavrasEn(tk.s).forEach(w => { const p = Avaliar.sons(Avaliar.pron(w)[0]).join(''), tem = c => p.includes(c);
    if (tem('θ')) s.add('en-th'); if (tem('ð')) s.add('en-dh'); if (tem('ɪ') || tem('i')) s.add('en-i'); if (tem('æ')) s.add('en-ae'); if (tem('ʊ')) s.add('en-u'); if (tem('ʌ')) s.add('en-uh'); if (p[0] === 'h') s.add('en-h'); if (p[0] === 'r') s.add('en-r'); if (/l$/.test(p)) s.add('en-l'); if (/[mnŋ]$/.test(p)) s.add('en-n'); if (tem('v')) s.add('en-v'); if (/ed$/.test(w)) s.add('en-ed'); if (/^s[ptkmnlw]/.test(p)) s.add('en-s-inicial'); if (/[ptkbdg]$/.test(p)) { s.add('en-vogal-extra'); s.add('en-final'); } if (/[sz]$/.test(p)) s.add('en-s-final'); if (/(teen|ty)$/.test(w) && /^(thir|four|fif|six|seven|eigh|nine|for)/.test(w)) s.add('en-tonica'); if (/[ʃC]/.test(p)) s.add('en-sh'); if (/^[td]/.test(p)) s.add('en-t'); if (/[bgvzd]$/.test(p)) s.add('en-voz-final'); if (tem('ɝ')) s.add('en-er'); });
  return s;
}
// Dica no sentido contrário conta no mesmo som (faltou っ / sobrou っ)
const BASE = { 'ja-longa-sobra': 'ja-longa-falta', 'ja-tsu-sobra': 'ja-tsu-falta', 'ja-vogal': 'ja-vogal-fechada', 'en-s-th': 'en-th', 'en-d-dh': 'en-dh', 'en-ch': 'en-t', 'en-y': 'en-vogal-extra', 'en-vogal-inicial': 'en-s-inicial', 'en-ed-sobra': 'en-ed', 'en-h-sobra': 'en-h', 'en-l-sobra': 'en-l' };
function contabilizar(l, f, r) {
  Memoria.marcar({ fala: 1, nota: r.nota }, l);
  if (r.vazio) return; if (r.nota >= 40) r.dicas.forEach(d => { const id = BASE[d.id] || d.id; if (Dicas[id] && Dicas[id].p) Memoria.som(id, false, l); });      // frase toda diferente não diz nada sobre um som
  r.tokens.forEach(t => { if (t.estado === 'certo') sonsDa(l, t).forEach(id => Memoria.som(id, true, l)); });
  if (f && f.id) { if (passou(r.nota)) Memoria.acertou(f.id, l); else Memoria.errou({ id: f.id, nota: r.nota, ouvi: r.ouviu, dica: (r.dicas[0] || {}).id }, l); } Memoria.salvar();
}

/* ═══ diálogo próprio (alert e confirm não existem em página hospedada) ═══ */
function perguntar(titulo, html, botoes = [['Entendi', true]]) {
  return new Promise(ok => {
    const d = el(`<div class="pf-modal" role="dialog" aria-modal="true"><div class="pf-caixa"><h3>${esc(titulo)}</h3><div class="pf-txt">${html}</div><div class="pf-bts"></div></div></div>`);
    botoes.forEach(([t, v], i) => { const b = el(`<button class="pf-bt ${i === botoes.length - 1 ? 'forte' : ''}">${esc(t)}</button>`); b.onclick = () => { d.remove(); ok(v); }; $('.pf-bts', d).append(b); });
    document.body.append(d); $('.pf-bt.forte', d).focus({ preventScroll: true });
  });
}
const aviso = (t, ms = 2600) => { $$('.pf-aviso').forEach(x => x.remove()); const a = el(`<div class="pf-aviso ${document.documentElement.classList.contains('pf-aberto') ? 'cima' : ''}" role="status">${esc(t)}</div>`); document.body.append(a); setTimeout(() => a.remove(), ms); };

/* ═══ microfone ═══ */
const MIC = '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg>';
const AJUDA = {
  permissao: ['O microfone está bloqueado', (G.claude ? '<p><b>Abriu pelo aplicativo do Claude?</b> Lá o microfone não funciona. Abra este mesmo link no Safari ou no Chrome.</p>' : '') + '<p>O navegador não deixou usar o microfone.</p><p><b>No iPhone:</b> toque no botão à esquerda do endereço do site, depois em <b>Ajustes do Site</b>, e deixe <b>Microfone</b> em Permitir. Se não aparecer, abra Ajustes do iPhone, Privacidade e Segurança, Reconhecimento de Fala e ligue o Safari.</p><p>Enquanto isso, dá para falar pelo microfone do teclado.</p>'],
  servico: ['Reconhecimento de voz desligado', '<p><b>No iPhone</b>, abra o app no <b>Safari</b> (Chrome e outros não têm esse recurso) e ligue a <b>Siri</b> ou o <b>Ditado</b>: Ajustes, Geral, Teclado, Ativar Ditado.</p><p>Se você abriu dentro de outro aplicativo, ou por um ícone na Tela de Início, abra o endereço direto no Safari.</p><p>Enquanto isso, dá para falar pelo microfone do teclado.</p>'],
  'sem-suporte': ['Este navegador não reconhece voz', '<p>Abra o app no <b>Safari</b> (iPhone) ou no <b>Chrome</b> (Android e computador).</p><p>Aqui você pode falar pelo microfone do teclado: toque na caixa de texto e no ícone de microfone do teclado.</p>'],
  surdo: ['O microfone do Safari travou', '<p>É um defeito conhecido do iOS: depois de algumas falas, o Safari para de escutar.</p><p>O que resolve:</p><ol><li>Espere 1 minuto e tente de novo; ou</li><li>Feche o Safari por completo (arraste para cima e jogue fora) e abra outra vez.</li></ol><p>Ou siga agora pelo microfone do teclado.</p>'],
  lingua: ['Idioma não instalado', '<p>O reconhecimento deste idioma não está disponível no aparelho. No iPhone, adicione o teclado do idioma em Ajustes, Geral, Teclado, Teclados e ligue o Ditado.</p>'],
  'sem-mic': ['Não achei um microfone', '<p>Confira se o microfone está ligado e se outro aplicativo não está usando.</p>']
};
/* o: {l, alvos:[frase…], pronto(r), ouvir(), devagar(), silencio, teto, longo, livre, dica} */
function doca(onde, o) {
  let vivo = true, ouvindo = false;
  const teclado = () => cfg('entrada') === 'teclado' || (!Voz.temMic && cfg('entrada') !== 'mic');
  let t0 = 0, t1 = 0;      // começo e fim da fala, para a velocidade de leitura
  function concluir(alts) { const r = o.livre ? { livre: true, alts, texto: alts[0] } : avaliar(o.l, o.alvos, alts); r.seg = t1 > t0 ? (t1 - t0) / 1000 : 0; o.pronto(r); }
  function desenhar() {
    const kb = teclado();
    onde.innerHTML = `<div class="pf-parcial" aria-live="polite"></div>` + (kb
      ? `<form class="pf-digita"><input type="text" id="pf-fala" lang="${o.l === 'ja' ? 'ja' : 'en'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${o.l === 'ja' ? 'Teclado japonês: toque no 🎤 e fale' : 'Teclado inglês: toque no 🎤 e fale'}"><button class="pf-bt forte">Conferir</button></form>`
      : '') + `<div class="pf-linha">${o.ouvir ? '<button class="pf-lado" data-a="ouvir"><span>🔊</span>Ouvir</button>' : '<span class="pf-lado"></span>'}${kb ? '' : `<button class="pf-mic" aria-label="Falar">${MIC}</button>`}${o.devagar ? '<button class="pf-lado" data-a="devagar"><span>🐢</span>Devagar</button>' : o.dica ? '<button class="pf-lado" data-a="dica"><span>💡</span>Dica</button>' : '<span class="pf-lado"></span>'}</div>
      ${kb ? '' : '<div class="pf-status">Toque e fale</div>'}<button class="pf-link" data-a="troca">${kb ? (Voz.temMic ? '🎤 Usar o microfone do app' : '') : '⌨️ Falar pelo microfone do teclado'}</button>`;
    const mic = $('.pf-mic', onde); if (mic) mic.onclick = () => ouvindo ? Voz.pararDeOuvir() : escutar();
    const fm = $('.pf-digita', onde); if (fm) fm.onsubmit = e => { e.preventDefault(); const t = $('#pf-fala', onde).value.trim(); if (t) { $('#pf-fala', onde).blur(); concluir([t]); } };
    $$('[data-a]', onde).forEach(b => b.onclick = () => { const a = b.dataset.a; if (a === 'ouvir') o.ouvir(); if (a === 'devagar') o.devagar(); if (a === 'dica') o.dica(); if (a === 'troca') { Voz.cancelar(); ouvindo = false; cfg('entrada', kb ? 'mic' : 'teclado'); desenhar(); if (!kb) $('#pf-fala', onde).focus(); } });
  }
  const estado = (c, t) => { const m = $('.pf-mic', onde), s = $('.pf-status', onde); if (m) m.className = 'pf-mic ' + c; if (s) s.textContent = t; };
  async function escutar() {
    ouvindo = true; estado('abrindo', Voz.iOS ? 'Espere o sinal…' : 'Abrindo…'); $('.pf-parcial', onde).textContent = '';
    dicionario(o.l);
    const tam = o.alvos && o.alvos[0] ? (typeof o.alvos[0] === 'string' ? tokens(o.alvos[0], o.l) : o.alvos[0]).length : 4, calma = +cfg('pausa') || 1;      // frase longa ganha mais tempo de pausa no meio
    const r = await Voz.ouvir({ lang: o.l, silencio: Math.round(((o.silencio || 1300) + Math.min(700, Math.max(0, tam - 2) * 130)) * calma), teto: Math.round((o.teto || 9000) * Math.max(1, calma)), longo: o.longo, abriu: () => { if (!vivo || !ouvindo) return; estado('ouvindo', o.longo ? 'Leia agora' : 'Fale agora'); t0 = t1 = Date.now(); if (o.comecou) o.comecou(); }, parcial: t => { t1 = Date.now(); if (vivo) $('.pf-parcial', onde).textContent = t; } });
    ouvindo = false; if (!vivo || !onde.isConnected) return; estado('', 'Toque e fale');
    if (r.ok) { await Promise.race([dicionario(o.l), Voz.espera(2500)]); if (vivo) concluir(r.alts); return; }
    if (r.motivo === 'silencio' || r.motivo === 'erro') { estado('', 'Não ouvi. Fale logo depois do sinal'); return; }
    if (r.motivo === 'rede') { estado('', 'Sem internet: a voz precisa dela'); return; }
    if (r.motivo === 'surdo' && cfg('som') === 'midia') { cfg('som', 'normal'); Voz.zerarSurdez(); await perguntar('O microfone travou', '<p>Falar com o iPhone no silencioso atrapalhou o microfone, então voltei ao jeito normal.</p><p>Tire o iPhone do silencioso, espere 1 minuto e tente de novo.</p>'); return; }
    if (AJUDA[r.motivo]) { const v = await perguntar(...AJUDA[r.motivo], [['Tentar de novo', 0], ['Falar pelo teclado', 1]]); if (v && vivo) { cfg('entrada', 'teclado'); desenhar(); } if (!v) Voz.zerarSurdez(); }
  }
  desenhar();
  return { fechar() { vivo = false; if (ouvindo) Voz.cancelar(); }, escutar, desenhar };
}

/* ═══ painel de correção ═══ */
function pintar(raiz, r, l) {
  r.tokens.forEach((t, i) => { const e = $(`.tk[data-i="${i}"]`, raiz); if (!e) return; e.classList.remove('certo', 'quase', 'errado'); e.classList.add(t.estado); });
}
function painel(r, l, curto) {
  const fx = faixa(r.nota), [a, b] = um(IDIOMA[l][fx]), longe = r.nota < 40 && r.tokens.length > 1, erradas = longe ? [] : r.tokens.filter(t => t.estado !== 'certo').slice(0, 3);
  const d = longe && !r.vazio ? { t: 'Vamos por partes', x: 'Saiu bem diferente da frase. Toque palavra por palavra para ouvir, repita uma de cada vez e só depois junte tudo.' } : r.dicas.map(x => ({ ...x, ...Dicas[x.id] })).filter(x => x.t)[0];
  if (curto && r.nota >= 95) return `<div class="pf-result ${fx}"><div class="pf-nota"><b>${r.nota}</b><div><span lang="${l}">${esc(a)}</span><small>${esc(b)}</small></div></div></div>`;
  return `<div class="pf-result ${fx}"><div class="pf-nota"><b>${r.nota}</b><div><span lang="${l}">${esc(a)}</span><small>${esc(b)}</small></div></div>
    ${r.vazio ? '' : `<div class="pf-ouvi">O app ouviu: <b lang="${l}">${esc(r.ouviu)}</b></div>`}
    ${r.duvida && passou(r.nota) ? `<div class="pf-ouvi">Entendi, mas com dúvida: também soou como <b lang="${l}">${esc(r.duvida)}</b>.</div>` : ''}
    ${erradas.length && !r.vazio ? `<ul class="pf-erros">${erradas.map(t => `<li><button class="pf-ex ${l}" data-diz="${esc(falavelTk(t, l))}" data-solto="1">${rubi(t, l)}</button> <span>${t.disse ? 'você disse <b>' + esc(t.disse) + '</b>' : 'não apareceu'}</span></li>`).join('')}</ul>` : ''}
    ${d ? `<div class="pf-dica"><b>${esc(d.t)}</b><p>${esc(d.x)}</p>${G.ProfIA && !curto && ProfIA.ligada() ? `<button class="pf-ex" data-explica="${esc(JSON.stringify({ l, certo: r.tokens.map(t => t.s).join(l === 'ja' ? '' : ' '), ouvi: r.ouviu }))}">🧑‍🏫 Explique meu erro</button>` : ''}${d.o ? `<div class="pf-exs">${d.o.map(x => `<button class="pf-ex ${l}" data-diz="${esc(x)}">🔊 ${esc(x)}</button>`).join('')}</div>` : ''}</div>` : ''}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-diz]'); if (b) { e.stopPropagation(); const l = b.classList.contains('en') ? 'en' : 'ja'; Voz.falar(l === 'ja' && !b.dataset.solto ? falavel(b.dataset.diz, l) : b.dataset.diz, l, { vel: .85 }); return; }
  const t = e.target.closest('.pf-frase .tk'); if (t) { const fr = t.closest('.pf-frase'), l = fr.classList.contains('en') ? 'en' : 'ja', j = fr.dataset.j; if (j) Voz.falar(falavelTk(tokens(j, l)[+t.dataset.i], l), l, { vel: .8 }); } });

/* ═══ treino em tela cheia ═══ */
let T = null, micro = null;
const tela = () => $('#pf-treino');
function abrirTela() {
  if (tela()) return; document.body.append(el(`<div id="pf-treino" class="pf-tela"><div class="pf-topo"><button class="pf-x" aria-label="Sair">✕</button><div class="pf-barra"><i></i></div><span class="pf-n"></span></div><div class="pf-corpo"></div><div class="pf-doca"></div></div>`));
  document.documentElement.classList.add('pf-aberto'); $('.pf-x').onclick = sair;
}
async function sair() {
  Voz.cancelar(); if (T && T.i > 0 && T.i < T.passos.length && !T.solto) { const v = await perguntar('Parar agora?', '<p>Seu lugar fica guardado: dá para continuar depois de onde parou.</p>', [['Continuar treino', 0], ['Sair', 1]]); if (!v) return; }
  fechar();
}
function fechar() { if (micro) micro.fechar(); micro = null; Voz.cancelar(); cronometro(); if (tela()) tela().remove(); document.documentElement.classList.remove('pf-aberto'); const f = T && T.aoSair; T = null; if (f) f(); if (G.Prof.atualizar) G.Prof.atualizar(); }
/* t: {titulo, passos, l, i, solto, aoFim(T), aoPasso(T)} */
function treinar(t) { T = { i: 0, notas: [], certas: 0, falas: 0, inicio: Date.now(), l: lang(), voltas: {}, ...t }; T.marca = Date.now(); if (!T.passos.length) { aviso('Nada para treinar aqui ainda.'); T = null; return; } dicionario(T.l); abrirTela(); mostrar(); }
function cronometro() { if (!T) return; const s = Math.min(180, Math.round((Date.now() - T.marca) / 1000)); T.marca = Date.now(); if (s > 1) Memoria.marcar({ seg: s }, T.l); }
function mostrar() {
  if (micro) micro.fechar(); micro = null; Voz.calar(); cronometro();
  const p = T.passos[T.i], c = $('.pf-corpo'), d = $('.pf-doca'); c.innerHTML = ''; d.innerHTML = ''; c.scrollTop = 0; d.className = 'pf-doca';
  $('.pf-barra i').style.width = (T.i / T.passos.length * 100) + '%'; $('.pf-n').textContent = `${T.i + 1}/${T.passos.length}`;
  if (T.aoPasso) T.aoPasso(T); PASSOS[p.t](p, c, d);
}
function avancar(nota) { if (nota != null) T.notas.push(nota); T.i++; if (T.i >= T.passos.length) return concluir(); mostrar(); }
function concluir() { if (micro) micro.fechar(); micro = null; cronometro(); $('.pf-barra i').style.width = '100%'; $('.pf-n').textContent = ''; const f = T.aoFim; if (T.aoPasso) T.aoPasso(T); if (f) f(T); else relatorio(T); }
// Erro volta no fim do treino, para acertar antes de sair (no máximo 2 vezes cada)
function repetirNoFim(p) { const k = p.id || p.f && p.f.id; if (!k || (T.voltas[k] = (T.voltas[k] || 0) + 1) > 2) return; T.passos.splice(Math.min(T.passos.length, T.i + 5), 0, { ...p, volta: true }); }
const botoes = (d, bs) => { d.innerHTML = `<div class="pf-bts">${bs.map(([t], i) => `<button class="pf-bt ${i === bs.length - 1 ? 'forte' : ''}">${t}</button>`).join('')}</div>`; $$('.pf-bt', d).forEach((b, i) => b.onclick = bs[i][1]); };
const rotulo = t => `<div class="pf-rotulo">${esc(t)}</div>`;
const ferramentas = l => `<div class="pf-vista">${l === 'ja' ? `<button data-v="furi" class="${cfg('furi') ? 'on' : ''}">ふりがな</button>` : ''}<button data-v="romaji" class="${cfg('romaji') ? 'on' : ''}">${l === 'ja' ? 'romaji' : 'pronúncia'}</button><button data-v="trad" class="${cfg('trad') ? 'on' : ''}">tradução</button></div>`;
function vista(c) { const ap = () => { c.classList.toggle('sem-furi', !cfg('furi')); c.classList.toggle('sem-romaji', !cfg('romaji')); c.classList.toggle('sem-trad', !cfg('trad')); $$('[data-v]', c).forEach(b => b.classList.toggle('on', !!cfg(b.dataset.v))); }; $$('[data-v]', c).forEach(b => b.onclick = () => { cfg(b.dataset.v, !cfg(b.dataset.v)); ap(); }); ap(); }

const PASSOS = {
  // Explicação da lição
  ensino(p, c, d) {
    const L = curso(T.l).licoes.find(x => x.n === p.n);
    c.innerHTML = `${rotulo('Lição ' + L.n)}<h2 class="pf-h">${esc(L.t)}</h2><div class="pf-papel ensino">${L.e.map(x => `<p>${rico(x, T.l)}</p>`).join('')}</div><p class="pf-sub">Toque nos exemplos para ouvir.</p>`;
    botoes(d, [['Vamos falar', () => avancar()]]);
  },
  // Falar com o texto à vista; m:'lembrar' mostra só o português
  falar(p, c, d) {
    const l = T.l, f = p.f || frase(p.id, l); if (!f) return avancar();
    const lembra = p.m === 'lembrar'; let tent = 0, ajuda = false, melhor = 0;
    c.innerHTML = `${rotulo(lembra ? 'Como se diz?' : p.volta ? 'De novo, sem pressa' : 'Ouça e repita')}<div class="pf-papel ${lembra ? 'oculta' : ''}"><div class="pf-pt grande">${esc(f.p)}</div>${fraseHTML(f, l)}<div class="pf-pt trad">${esc(f.p)}</div>${f.n ? `<div class="pf-nota2">${rico(f.n, l)}</div>` : ''}</div>${ferramentas(l)}<div class="pf-saida"></div>`;
    const papel = $('.pf-papel', c), fr = $('.pf-frase', c); fr.dataset.j = f.j; if (f.romajiTodo) { $$('.ro', fr).forEach((x, i) => x.textContent = i ? '' : f.r); } vista(c);
    const diz = v => Voz.falar(falavel(f.j, l), l, { vel: v });
    const revelar = () => { ajuda = true; papel.classList.remove('oculta'); };
    const alvos = [f.j, ...(f.a || [])];
    function abrir() { micro = doca(d, { l, alvos, pronto, silencio: 1300, teto: 11000, ouvir: lembra && !ajuda ? null : () => diz(1), devagar: lembra && !ajuda ? null : () => diz(.6), dica: lembra && !ajuda ? () => { revelar(); diz(.9); d.innerHTML = ''; abrir(); } : null }); if (lembra && !ajuda) { const b = el('<button class="pf-link">Não lembro</button>'); b.onclick = () => { revelar(); Memoria.registrar(f.id, 1, l); Memoria.errou({ id: f.id, nota: 0, ouvi: '' }, l); p.falhou = true; diz(.85); micro.fechar(); abrir(); }; d.append(b); } }
    function pronto(r) {
      tent++; T.falas++; if (r.nota > melhor) melhor = r.nota; contabilizar(l, f, r); papel.classList.remove('oculta'); pintar(fr, r, l); $('.pf-saida', c).innerHTML = painel(r, l); Voz.bip(faixa(r.nota) === 'ruim' ? 'errado' : passou(r.nota) ? 'certo' : 'quase');
      $('.pf-saida', c).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const ok = passou(r.nota), segue = () => {
        // nota da memória: acertou de primeira e sem ajuda = bom; com ajuda ou repetindo = difícil; não saiu = de novo
        if (f.id && !p.falhou) Memoria.registrar(f.id, passou(melhor) ? (tent === 1 && !ajuda ? (lembra && melhor >= 97 ? 4 : 3) : 2) : 1, l);
        if (!passou(melhor) || p.falhou) repetirNoFim({ t: 'falar', id: f.id, f: p.f, m: 'ver', b: p.b }); avancar(melhor);
      };
      const outra = () => { $$('.tk', fr).forEach(x => x.classList.remove('certo', 'quase', 'errado')); $('.pf-saida', c).innerHTML = ''; ajuda = ajuda || !ok; abrir(); micro.escutar(); };
      micro.fechar(); botoes(d, ok ? [['🎤 De novo', outra], ['Continuar', segue]] : tent >= 3 ? [['🎤 Mais uma', outra], ['Seguir, volto depois', segue]] : [['🔊', () => diz(.7)], ['Pular', segue], ['🎤 De novo', outra]]);
      if (!ok && tent === 1) setTimeout(() => T && diz(.75), 500);
    }
    abrir(); if (!lembra) setTimeout(() => T && c.isConnected && diz(1), 350);
  },
  // Ouvir e escolher o sentido
  ouvir(p, c, d) {
    const l = T.l, f = frase(p.id, l); if (!f) return avancar();
    const outras = mistura([...IND[l].values()].filter(x => x.p !== f.p && x.licao && Math.abs(x.licao - (f.licao || 1)) < 5)).slice(0, 2), ops = mistura([f, ...outras]);
    c.innerHTML = `${rotulo('Ouça: o que significa?')}<button class="pf-alto" aria-label="Ouvir">🔊</button><div class="pf-ops">${ops.map((o, i) => `<button class="pf-op" data-i="${i}">${esc(o.p)}</button>`).join('')}</div><div class="pf-saida"></div>`;
    const diz = v => Voz.falar(falavel(f.j, l), l, { vel: v }); $('.pf-alto', c).onclick = () => diz(1); setTimeout(() => T && diz(1), 300);
    d.innerHTML = '<div class="pf-bts"><button class="pf-bt">🐢 Mais devagar</button></div>'; $('.pf-bt', d).onclick = () => diz(.6);
    $$('.pf-op', c).forEach(b => b.onclick = () => { const ok = ops[+b.dataset.i] === f; $$('.pf-op', c).forEach((x, i) => { x.disabled = true; if (ops[i] === f) x.classList.add('certo'); }); if (!ok) b.classList.add('errado'); Voz.bip(ok ? 'certo' : 'errado');
      $('.pf-saida', c).innerHTML = `<div class="pf-papel menor">${fraseHTML(f, l)}</div>`; $('.pf-saida .pf-frase', c).dataset.j = f.j; vista(c); if (!ok) { Memoria.registrar(f.id, 1, l); repetirNoFim(p); } botoes(d, [['🔊 Ouvir', () => diz(1)], ['Continuar', () => avancar(ok ? 100 : 0)]]); });
  },
  // Montar a frase com blocos
  montar(p, c, d) {
    const l = T.l, f = frase(p.id, l); if (!f) return avancar(); const ts = tokens(f.j, l); if (ts.length < 3) return PASSOS.ouvir(p, c, d);
    const ordem = mistura(ts.map((_, i) => i)); let esc2 = [];
    c.innerHTML = `${rotulo('Monte a frase')}<div class="pf-pt grande">${esc(f.p)}</div><div class="pf-monta" aria-live="polite"></div><div class="pf-blocos"></div><div class="pf-saida"></div>`;
    const bloco = (i, on) => `<button class="pf-bloco ${l}" data-i="${i}" ${on ? '' : 'disabled'}>${textoBloco(ts, i, l)}</button>`;
    function des() { $('.pf-monta', c).innerHTML = esc2.map(i => bloco(i, true)).join('') || '<span>Toque nos blocos na ordem certa</span>'; $('.pf-blocos', c).innerHTML = ordem.map(i => bloco(i, !esc2.includes(i))).join('');
      $$('.pf-monta .pf-bloco', c).forEach(b => b.onclick = () => { esc2 = esc2.filter(x => x !== +b.dataset.i); des(); }); $$('.pf-blocos .pf-bloco', c).forEach(b => b.onclick = () => { esc2.push(+b.dataset.i); Voz.falar(falavelTk(ts[+b.dataset.i], l), l, { vel: .95 }); des(); if (esc2.length === ts.length) conferir(); }); }
    function conferir() { const serve = ordemServe(ts, esc2, l), ok = !!serve; $$('.pf-bloco', c).forEach(b => b.disabled = true); $('.pf-monta', c).classList.add(ok ? 'certo' : 'errado'); Voz.bip(ok ? 'certo' : 'errado'); $('.pf-blocos', c).innerHTML = '';
      $('.pf-saida', c).innerHTML = `<div class="pf-papel menor">${serve === 'vale' ? '<p>A sua ordem também está certa. A mais comum é esta:</p>' : ''}${fraseHTML(f, l)}</div>`; $('.pf-saida .pf-frase', c).dataset.j = f.j; vista(c); setTimeout(() => T && Voz.falar(falavel(f.j, l), l), 350); if (!ok) repetirNoFim(p); botoes(d, [['🔊 Ouvir', () => Voz.falar(falavel(f.j, l), l)], ['Continuar', () => avancar(ok ? 100 : 0)]]); }
    des();
  },
  // Leitura em voz alta, frase por frase
  texto(p, c, d) {
    const l = T.l, X = p.x || curso(l).textos.find(t => t.id === p.id); if (!X) return avancar(); let i = 0, tent = 0; const notas = [];
    c.innerHTML = `${rotulo('Leia em voz alta')}<h2 class="pf-h">${l === 'ja' && X.j ? tokens(X.j, l).map(t => rubi(t, l)).join('') : esc(X.j || X.t)}</h2>${X.j ? `<p class="pf-sub">${esc(X.t)}</p>` : ''}${ferramentas(l)}<div class="pf-papel texto">${X.f.map((f, n) => `<div class="pf-linhat" data-n="${n}">${fraseHTML(f, l)}<div class="pf-pt trad">${esc(f.p)}</div></div>`).join('')}</div><div class="pf-saida"></div>`;
    $$('.pf-frase', c).forEach((e, n) => e.dataset.j = X.f[n].j); vista(c);
    const saida = $('.pf-saida', c), linha = n => $(`.pf-linhat[data-n="${n}"]`, c), diz = v => Voz.falar(falavel(X.f[i].j, l), l, { vel: v });
    function ir() {
      tent = 0; $$('.pf-linhat', c).forEach((e, n) => { e.classList.toggle('atual', n === i); e.classList.toggle('lida', n < i); }); linha(i).scrollIntoView({ behavior: 'smooth', block: 'center' }); $('.pf-saida', c).innerHTML = '';
      d.innerHTML = ''; micro = doca(d, { l, alvos: [X.f[i].j], silencio: 1700, teto: 16000, ouvir: () => diz(1), devagar: () => diz(.6), pronto });
      if (!i && Voz.temVoz) { const b = el('<button class="pf-link">🎶 Acompanhar a voz</button>'); b.onclick = () => { micro.fechar(); junto(); }; d.append(b); }
    }
    function pronto(r) {
      tent++; T.falas++; notas[i] = Math.max(notas[i] || 0, r.nota); contabilizar(l, { ...X.f[i], id: X.id + '.' + i }, r); pintar($('.pf-frase', linha(i)), r, l); Voz.bip(passou(r.nota) ? 'certo' : r.nota >= 60 ? 'quase' : 'errado'); linha(i).after(saida); saida.innerHTML = painel(r, l, true); saida.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const seg = () => { if (++i < X.f.length) return ir(); seguir(); }, outra = () => { saida.innerHTML = ''; d.innerHTML = ''; micro = doca(d, { l, alvos: [X.f[i].j], silencio: 1700, teto: 16000, ouvir: () => diz(1), devagar: () => diz(.6), pronto }); micro.escutar(); };
      micro.fechar(); botoes(d, passou(r.nota) ? [['🎤 De novo', outra], [i < X.f.length - 1 ? 'Próxima frase' : 'Continuar', seg]] : [['🔊', () => diz(.7)], ['Seguir', seg], ['🎤 De novo', outra]]);
    }
    // Karaokê de leitura (shadowing): a voz lê, as palavras acendem e você fala junto
    let cantando = 0;
    async function junto() {
      const eu = ++cantando, vivo = () => T && c.isConnected && eu === cantando; saida.innerHTML = ''; $$('.tk', c).forEach(x => x.classList.remove('certo', 'quase', 'errado')); let vel = cfg('velJunto') || .8;
      const parar = () => { cantando++; Voz.calar(); $$('.canta', c).forEach(x => x.classList.remove('canta')); };
      const barra = () => botoes(d, [['🐢 Lento', () => { cfg('velJunto', Math.max(.5, vel - .1)); parar(); junto(); }], ['🐇 Rápido', () => { cfg('velJunto', Math.min(1.1, vel + .1)); parar(); junto(); }], ['Parar', () => { parar(); if (i >= X.f.length) { i = X.f.length - 1; seguir(); } else ir(); }]]); barra();
      for (let n = 0; n < X.f.length && vivo(); n++) {
        $$('.pf-linhat', c).forEach((e, k) => { e.classList.toggle('atual', k === n); e.classList.toggle('lida', k < n); }); const L = linha(n), tks = $$('.tk', L), ts = tokens(X.f[n].j, l), sep = l === 'ja' ? 0 : 1; L.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const ini = []; ts.reduce((a, t) => { ini.push(a); return a + t.s.length + sep; }, 0); const peso = ts.map(t => l === 'ja' ? Avaliar.moras(t.k).length + (/[、。]$/.test(t.k) ? 1.5 : 0) : t.s.length + 1.5), acende = k => tks.forEach((x, q) => x.classList.toggle('canta', q === k)); let real = false; const rel = [];
        await Voz.falar(falavel(X.f[n].j, l), l, { vel, comeca: () => { let t = 0; peso.forEach((p, k) => { rel.push(setTimeout(() => vivo() && !real && acende(k), t)); t += p * (l === 'ja' ? 145 : 72) / vel; }); }, palavra: ci => { if (!vivo()) return; real = true; let k = 0; while (k + 1 < ini.length && ini[k + 1] <= ci) k++; acende(k); } });
        rel.forEach(clearTimeout); acende(-1); if (vivo()) await Voz.espera(350);
      }
      if (!vivo()) return; Memoria.marcar({ fala: 1 }, l); botoes(d, [['🎶 De novo', junto], i ? ['📜 Agora sozinho', corrida] : ['🎤 Agora sozinho', () => { cantando++; ir(); }]]);
    }
    const seguir = () => { saida.innerHTML = ''; $$('.pf-linhat', c).forEach(e => { e.classList.remove('atual'); e.classList.add('lida'); }); botoes(d, [['🎶 Junto', junto], ['📜 Tudo de uma vez', corrida], ['Terminar', fim]]); };
    // Leitura corrida: o texto inteiro de uma vez, com velocidade
    function corrida() {
      $$('.tk', c).forEach(x => x.classList.remove('certo', 'quase', 'errado')); $$('.pf-linhat', c).forEach(e => { e.classList.add('atual'); e.classList.remove('lida'); }); saida.innerHTML = ''; linha(0).scrollIntoView({ behavior: 'smooth', block: 'center' }); d.innerHTML = '';
      const todos = X.f.flatMap(f => tokens(f.j, l)); let ini = 0;
      micro = doca(d, { l, alvos: [todos], silencio: 3200, teto: 75000, longo: true, ouvir: async () => { for (const f of X.f) { if (!T || !c.isConnected || ini) return; await Voz.falar(falavel(f.j, l), l); } }, comecou: () => { ini = Date.now(); }, pronto(r) {
        const seg = r.seg; T.falas++; notas.push(r.nota); contabilizar(l, null, r); let k = 0; X.f.forEach((f, n) => { const q = tokens(f.j, l).length; pintar($('.pf-frase', linha(n)), { tokens: r.tokens.slice(k, k + q) }, l); k += q; });
        const ritmo = l === 'ja' ? Math.round(todos.reduce((a, t) => a + Avaliar.moras(t.k).length, 0) * (r.nota / 100) / seg * 60) + ' sílabas por minuto (um nativo lê por volta de 400)' : Math.round(todos.length * (r.nota / 100) / seg * 60) + ' palavras por minuto (um nativo lê por volta de 150)';
        linha(X.f.length - 1).after(saida); saida.innerHTML = painel({ ...r, ouviu: '', vazio: true }, l, true) + (seg > 2 ? `<p class="pf-velo">${ritmo}</p>` : ''); saida.scrollIntoView({ behavior: 'smooth', block: 'end' }); Voz.bip(passou(r.nota) ? 'certo' : 'quase'); micro.fechar(); botoes(d, [['🎤 De novo', corrida], ['Terminar', fim]]); } });
    }
    function fim() { const m = Math.round(notas.reduce((a, b) => a + (b || 0), 0) / notas.length); if (X.id) { Memoria.M(l).textos[X.id] = { nota: Math.max(m, (Memoria.M(l).textos[X.id] || {}).nota || 0), d: Memoria.chaveDia() }; Memoria.salvar(); } avancar(m); }
    ir();
  },
  // Interpretação: escolha em português
  pergunta(p, c, d) {
    const [q, certa, ...e] = p.q, ops = mistura([certa, ...e]);
    c.innerHTML = `${rotulo('Interpretação')}<h2 class="pf-h">${esc(q)}</h2><div class="pf-ops">${ops.map(o => `<button class="pf-op">${esc(o)}</button>`).join('')}</div><div class="pf-saida"></div>`;
    $$('.pf-op', c).forEach(b => b.onclick = () => { const ok = b.textContent === certa; $$('.pf-op', c).forEach(x => { x.disabled = true; if (x.textContent === certa) x.classList.add('certo'); }); if (!ok) b.classList.add('errado'); Voz.bip(ok ? 'certo' : 'errado'); botoes(d, [['Continuar', () => avancar(ok ? 100 : 0)]]); });
  },
  // Pergunta na língua, resposta falada (várias respostas valem)
  responder(p, c, d) {
    const l = T.l, f = p.fala; let tent = 0, melhor = 0;
    c.innerHTML = `${rotulo('Responda falando')}<div class="pf-papel">${fraseHTML(f, l)}<div class="pf-pt trad">${esc(f.p)}</div></div>${ferramentas(l)}<div class="pf-saida"></div>`; $('.pf-frase', c).dataset.j = f.j; vista(c);
    const diz = v => Voz.falar(falavel(f.j, l), l, { vel: v });
    function abrir() { d.innerHTML = ''; micro = doca(d, { l, alvos: f.a, silencio: 1500, teto: 12000, ouvir: () => diz(1), devagar: () => diz(.6), pronto }); }
    function pronto(r) { tent++; T.falas++; melhor = Math.max(melhor, r.nota); contabilizar(l, null, r); const ok = passou(r.nota); Voz.bip(ok ? 'certo' : 'errado');
      $('.pf-saida', c).innerHTML = `<div class="pf-result ${ok ? 'bom' : 'quase'}"><div class="pf-ouvi">O app ouviu: <b lang="${l}">${esc(r.ouviu)}</b></div><p>${ok ? 'Resposta certa.' : 'Uma resposta possível:'}</p>${fraseHTML({ j: r.alvo && ok ? r.alvo : f.a[0] }, l)}</div>`; $('.pf-saida .pf-frase', c).dataset.j = ok ? r.alvo : f.a[0]; vista(c);
      micro.fechar(); botoes(d, ok || tent >= 3 ? [['🎤 De novo', () => { $('.pf-saida', c).innerHTML = ''; abrir(); micro.escutar(); }], ['Continuar', () => avancar(melhor)]] : [['Seguir', () => avancar(melhor)], ['🎤 De novo', () => { $('.pf-saida', c).innerHTML = ''; abrir(); micro.escutar(); }]]); }
    abrir(); setTimeout(() => T && c.isConnected && diz(1), 350);
  },
  // Diálogo: o app faz um papel, você faz o outro
  dialogo(p, c, d) {
    const l = T.l, X = p.x || curso(l).dialogos.find(t => t.id === p.id); if (!X) return avancar(); let i = -1; const notas = [], escondido = p.m === 'lembrar';
    c.innerHTML = `${rotulo('Diálogo')}<h2 class="pf-h">${esc(X.t)}</h2><p class="pf-sub">${esc(X.cena)}</p>${ferramentas(l)}<div class="pf-chat"></div><div class="pf-saida"></div>`; vista(c);
    const chat = $('.pf-chat', c);
    async function prox() {
      i++; $('.pf-saida', c).innerHTML = ''; if (i >= X.f.length) { const m = notas.length ? Math.round(notas.reduce((a, b) => a + b, 0) / notas.length) : 100; if (X.id) { Memoria.M(l).dialogos[X.id] = { nota: Math.max(m, (Memoria.M(l).dialogos[X.id] || {}).nota || 0), d: Memoria.chaveDia() }; Memoria.salvar(); } botoes(d, [['Concluir', () => avancar(m)]]); return; }
      const f = X.f[i], b = el(`<div class="pf-balao ${f.q}">${f.q === 'b' && escondido ? `<div class="pf-pt grande">${esc(f.p)}</div>` : ''}<div class="${f.q === 'b' && escondido ? 'some' : ''}">${fraseHTML(f, l)}<div class="pf-pt trad">${esc(f.p)}</div></div></div>`); $('.pf-frase', b).dataset.j = f.j; chat.append(b); b.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (f.q === 'a') { botoes(d, [['🔊 Repetir', () => Voz.falar(falavel(f.j, l), l)], ['Minha vez', prox]]); await Voz.falar(falavel(f.j, l), l); if (T && c.isConnected && T.passos[T.i] === p && X.f[i] === f && X.f[i + 1] && X.f[i + 1].q === 'b') prox(); return; }
      let tent = 0; const diz = v => Voz.falar(falavel(f.j, l), l, { vel: v }), abrir = () => { d.innerHTML = ''; micro = doca(d, { l, alvos: [f.j, ...(f.a || [])], silencio: 1400, teto: 12000, ouvir: () => diz(1), devagar: () => diz(.6), pronto }); setTimeout(() => b.scrollIntoView({ behavior: 'smooth', block: 'end' }), 80); };
      function pronto(r) { tent++; T.falas++; notas[notas.length - (tent > 1 ? 1 : 0)] = r.nota; contabilizar(l, { ...f, id: X.id + '.' + i }, r); const so = $('.some', b); if (so) so.classList.remove('some'); pintar($('.pf-frase', b), r, l); Voz.bip(passou(r.nota) ? 'certo' : 'quase'); micro.fechar();
        if (passou(r.nota)) { d.innerHTML = ''; setTimeout(() => T && c.isConnected && prox(), 650); return; } $('.pf-saida', c).innerHTML = painel(r, l); $('.pf-saida', c).scrollIntoView({ behavior: 'smooth', block: 'nearest' }); botoes(d, [['Seguir', prox], ['🎤 De novo', () => { $('.pf-saida', c).innerHTML = ''; abrir(); micro.escutar(); }]]); }
      abrir();
    }
    prox();
  },
  // Pares difíceis: primeiro o ouvido, depois a boca
  par(p, c, d) {
    const l = T.l, [a, b] = p.par, alvo = p.alvo ? b : a, outro = p.alvo ? a : b;
    if (p.m === 'falar') { const f = { ...alvo, id: null, n: `Não confunda com {${outro.j}}: ${outro.p}.` }; return PASSOS.falar({ t: 'falar', f, m: 'ver' }, c, d); }
    const ord = mistura([alvo, outro]);
    c.innerHTML = `${rotulo('Qual das duas você ouviu?')}<button class="pf-alto" aria-label="Ouvir">🔊</button><div class="pf-ops dois">${ord.map((o, i) => `<button class="pf-op" data-i="${i}">${fraseHTML({ j: o.j, r: o.r }, l)}<small>${esc(o.p)}</small></button>`).join('')}</div><div class="pf-saida"></div>`; vista(c);
    const diz = (x, v) => Voz.falar(l === 'ja' ? tokens(x.j, l).map(t => t.k).join('') : x.j, l, { vel: v || .9 }); $('.pf-alto', c).onclick = () => diz(alvo); setTimeout(() => T && c.isConnected && diz(alvo), 300);
    $$('.pf-op', c).forEach(bt => bt.onclick = () => { const ok = ord[+bt.dataset.i] === alvo; $$('.pf-op', c).forEach((x, i) => { x.disabled = true; if (ord[i] === alvo) x.classList.add('certo'); }); if (!ok) bt.classList.add('errado'); Voz.bip(ok ? 'certo' : 'errado');
      const di = Dicas[p.dica]; $('.pf-saida', c).innerHTML = !ok && di ? `<div class="pf-dica"><b>${esc(di.t)}</b><p>${esc(di.x)}</p></div>` : ''; botoes(d, [['🔊 As duas', async () => { await diz(alvo, .8); await Voz.espera(250); diz(outro, .8); }], ['Continuar', () => avancar(ok ? 100 : 0)]]); });
  },
  // Passo livre, para telas de fora (IA, boletim…)
  livre(p, c, d) { p.abrir(c, d, avancar); }
};
function relatorio(t) {
  const c = $('.pf-corpo'), d = $('.pf-doca'), n = t.notas.length ? Math.round(t.notas.reduce((a, b) => a + b, 0) / t.notas.length) : 0; Voz.bip('fim');
  c.innerHTML = `<div class="pf-fim"><div class="pf-selo">${n >= 90 ? '🏮' : n >= 70 ? '🎌' : '🌱'}</div><h2>${esc(t.titulo || 'Treino')} concluído</h2><div class="pf-nums"><div><b>${n}</b>nota média</div><div><b>${t.falas}</b>falas</div><div><b>${Math.max(1, Math.round((Date.now() - t.inicio) / 60000))}</b>min</div></div></div>`;
  botoes(d, [['Fechar', fechar]]);
}

G.Prof = { PASSOS, repetirNoFim, $, $$, esc, el, mistura, um, S, lang, curso, cfg, IDIOMA, tokens, falavel, rubi, textoBloco, ordemServe, fraseHTML, rico, frase, deCartao, dicionario, avaliar, contabilizar, faixa, passou, perguntar, aviso, doca, painel, pintar, treinar, fechar, avancar, botoes, rotulo, vista, ferramentas, sonsDa, abrirTela, PASTA, AJUDA, MIC, get T() { return T; }, usarMicro: m => { micro = m; } };
})(window);
