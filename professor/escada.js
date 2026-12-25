/* Escada: a mesma frase em três degraus, com o olho para espiar a resposta.
     japonês: romaji → hiragana → fala      inglês: ditado → escrever de memória → fala
   Relâmpago: 60 segundos de microfone aberto, quantas frases você consegue. */
(function (G) {
'use strict';
const { $, $$, esc, el, mistura, lang, curso, cfg, tokens, falavel, fraseHTML, frase, avancar, botoes, rotulo, vista, painel, pintar, passou, doca, contabilizar, usarMicro, treinar, fechar, aviso } = Prof;
const DEG = {
  ja: [['Romaji', 'Escreva em romaji', 'com as nossas letras'], ['Hiragana', 'Agora em hiragana', 'toque nos blocos'], ['Fala', 'Agora fale']],
  en: [['Ditado', 'Ouça e escreva em inglês', 'escreva o que ouvir'], ['Memória', 'Escreva de cabeça, sem ouvir', 'em inglês'], ['Fala', 'Agora fale']]
};
Prof.PASSOS.escada = function (p, c, d) {
  const l = Prof.T.l, f = frase(p.id, l); if (!f) return avancar();
  const ts = tokens(f.j, l), alvos = [f.j, ...(f.a || [])], diz = v => Voz.falar(falavel(f.j, l), l, { vel: v }); let g = 0, espiou = false, tropecos = 0, ultima = 100;
  c.innerHTML = `${rotulo('Escada')}<ol class="pf-degraus">${DEG[l].map(([t]) => `<li>${t}</li>`).join('')}</ol><div class="pf-pt grande esc">${esc(f.p)}</div><h2 class="pf-h2"></h2><div class="pf-cola pf-papel menor" hidden>${fraseHTML(f, l)}</div><div class="pf-saida"></div>`; $('.pf-cola .pf-frase', c).dataset.j = f.j;
  const cola = $('.pf-cola', c), saida = $('.pf-saida', c);
  const mostraCola = on => { cola.hidden = !on; cola.classList.toggle('so-kana', l === 'ja' && g < 2); };
  const espiar = b => { espiou = true; const abre = cola.hidden; mostraCola(abre); b.classList.toggle('on', abre); };
  function degrau() {
    $$('.pf-degraus li', c).forEach((x, i) => { x.className = i < g ? 'ok' : i === g ? 'on' : ''; }); $('.pf-h2', c).textContent = DEG[l][g][1]; saida.innerHTML = ''; mostraCola(false); d.innerHTML = ''; c.scrollTop = 0;
    $('.esc', c).style.display = l === 'en' && g === 0 ? 'none' : '';      // no ditado, só o ouvido
    if (g === 2) return falar(); escrever();
  }
  function escrever() {
    const kana = l === 'ja' && g === 1, som = l === 'en' && g === 0;
    d.innerHTML = `${kana ? '<div class="pf-kana"></div>' : ''}<form class="pf-digita"><input type="text" id="pf-escreve" lang="${kana ? 'ja' : 'en'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${DEG[l][g][2]}"><button class="pf-bt forte">Conferir</button></form><div class="pf-bts">${som ? '<button class="pf-bt" data-a="ouvir">🔊 Ouvir</button><button class="pf-bt" data-a="lento">🐢</button>' : ''}<button class="pf-bt" data-a="olho">👁 Espiar</button></div>`;
    const cx = $('#pf-escreve', d);
    if (kana) { // blocos de hiragana: os da frase e alguns intrusos
      const certos = ts.flatMap(t => Avaliar.moras(t.k)), extra = mistura([...'さきぬめろるわれねはほちらつし']).filter(k => !certos.includes(k)).slice(0, 4), K = $('.pf-kana', d); K.innerHTML = mistura([...certos, ...extra]).map(k => `<button type="button" class="pf-bloco ja">${k}</button>`).join('') + '<button type="button" class="pf-bloco apaga" aria-label="Apagar">⌫</button>';
      const usados = []; $$('.pf-bloco', K).forEach(b => b.onclick = () => { if (b.classList.contains('apaga')) { const u = usados.pop(); if (u) { u.disabled = false; if (cx.value.endsWith(u.textContent)) cx.value = cx.value.slice(0, -u.textContent.length); } else cx.value = cx.value.slice(0, -1); return; } cx.value += b.textContent; b.disabled = true; usados.push(b); });
    } else if (matchMedia('(pointer:fine)').matches) cx.focus();
    $('[data-a="olho"]', d).onclick = e => espiar(e.currentTarget); const o = $('[data-a="ouvir"]', d), t = $('[data-a="lento"]', d); if (o) { o.onclick = () => diz(1); t.onclick = () => diz(.55); setTimeout(() => Prof.T && c.isConnected && g === 0 && diz(.9), 350); }
    $('.pf-digita', d).onsubmit = e => { e.preventDefault(); const txt = cx.value.trim(); if (!txt) return; if (kana && /[a-z]/i.test(txt)) return aviso('Agora é em hiragana: toque nos blocos.'); conferir(txt); };
  }
  function conferir(txt) {
    let r = null; alvos.forEach(j => { const x = Avaliar.escrita(l, tokens(j, l), txt, romajiToHiragana); if (!r || x.nota > r.nota) r = { ...x, alvo: j }; });
    const ok = r.nota >= 98; Voz.bip(ok ? 'certo' : 'quase'); const cx = $('#pf-escreve', d); if (cx) cx.blur();
    if (ok) { saida.innerHTML = `<div class="pf-result bom"><div class="pf-nota"><b>✓</b><div><span>${g ? 'Isso mesmo' : 'Certo'}</span><small>${esc(txt)}</small></div></div></div>`; const v = g; setTimeout(() => { if (Prof.T && c.isConnected && g === v) { g++; degrau(); } }, 900); return; }
    // mostra só o que acertou; o resto fica coberto, para você tentar de novo
    tropecos++; const rom = (r.alvo === f.j && f.r || '').split(' '); saida.innerHTML = `<div class="pf-result quase"><div class="pf-ouvi">Você escreveu: <b lang="${l}">${esc(txt)}</b></div><div class="pf-pista">${r.tokens.map((t, i) => `<span class="${t.estado}">${t.estado === 'certo' ? esc(l === 'ja' ? (g === 0 ? rom[i] || t.k : t.k) : t.s) : '●'.repeat(Math.min(6, l === 'ja' ? Avaliar.moras(t.k).length : t.s.replace(/\W/g, '').length || 1))}</span>`).join(' ')}</div><p class="pf-sub">${tropecos > 1 ? 'Toque no olho para espiar a resposta.' : 'Falta acertar o que está coberto.'}</p></div>`; saida.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function falar() {
    const fr = $('.pf-frase', cola); let tent = 0;
    const abrir = () => { d.innerHTML = ''; const m = doca(d, { l, alvos, silencio: 1300, teto: 11000, dica: () => { espiou = true; mostraCola(true); diz(.9); }, pronto(r) { tent++; Prof.T.falas++; ultima = r.nota; contabilizar(l, f, r); mostraCola(true); pintar(fr, r, l); saida.innerHTML = painel(r, l, true); Voz.bip(passou(r.nota) ? 'certo' : 'quase'); m.fechar(); const ok = passou(r.nota);
      botoes(d, ok || tent >= 3 ? [['🎤 De novo', outra], ['Continuar', fim]] : [['🔊', () => diz(.7)], ['Seguir', fim], ['🎤 De novo', outra]]); } }); usarMicro(m); return m; };
    const outra = () => { $$('.tk', fr).forEach(x => x.classList.remove('certo', 'quase', 'errado')); saida.innerHTML = ''; abrir().escutar(); }, fim = () => { const ok = passou(ultima); Memoria.registrar(f.id, !ok ? 1 : espiou || tropecos > 1 ? 2 : tropecos ? 3 : 4, l); if (!ok) Prof.repetirNoFim({ t: 'falar', id: f.id, m: 'ver', b: p.b }); avancar(Math.max(0, Math.round(ultima - tropecos * 5 - (espiou ? 5 : 0)))); };
    abrir();
  }
  Prof.dicionario(l); degrau();
};

/* frases que você já viu, ou as da lição atual se ainda for o começo */
function conhecidas(l, min) { const m = Memoria.M(l), C = curso(l), v = Object.keys(m.itens).filter(id => (frase(id, l) || {}).licao); return v.length >= min ? v : [...new Set([...v, ...C.licoes.slice(0, Math.max(1, Math.min(m.licao, C.licoes.length))).flatMap(x => x.f.map(f => f.id))])]; }
function escada() { const l = lang(), m = Memoria.M(l), er = m.erros.map(e => e.id).filter(id => (frase(id, l) || {}).licao).slice(0, 2), ids = [...new Set([...er, ...mistura(conhecidas(l, 5))])].filter(id => tokens(frase(id, l).j, l).length > 1).slice(0, 5); treinar({ titulo: 'Escada', passos: ids.map(id => ({ t: 'escada', id })) }); }

/* ── relâmpago ── */
function relampago() {
  const l = lang(), m = Memoria.M(l), fila = mistura(conhecidas(l, 12)).map(id => frase(id, l)), LIM = 60; let n = 0, k = 0, usado = 0, t0 = 0, rel = null;
  treinar({ titulo: 'Relâmpago', solto: 1, l, aoSair: () => clearInterval(rel), passos: [{ t: 'livre', abrir(c, d) {
    c.innerHTML = `${rotulo('Relâmpago')}<h2 class="pf-h">60 segundos de fala</h2><p class="pf-sub">Leia em voz alta quantas frases conseguir. O relógio só anda com o microfone aberto.${m.recorde ? ` Seu recorde: ${m.recorde}.` : ''}</p>`; botoes(d, [['Valendo!', valendo]]);
    const resta = () => Math.max(0, LIM - usado - (t0 ? (Date.now() - t0) / 1000 : 0));
    function valendo() { c.innerHTML = `<div class="pf-placar"><b class="t">60</b><b class="n">0</b><small>segundos</small><small>frases</small></div><div class="pf-papel"></div><div class="pf-saida"></div>`; rel = setInterval(() => { const x = $('.pf-placar .t', c); if (x) x.textContent = Math.ceil(resta()); }, 200); proxima(); }
    function proxima() {
      if (!Prof.T || !c.isConnected) return; if (resta() <= 0) return acabou(); const f = fila[k++ % fila.length]; $('.pf-papel', c).innerHTML = fraseHTML(f, l) + `<div class="pf-pt trad">${esc(f.p)}</div>`; $('.pf-papel .pf-frase', c).dataset.j = f.j; vista(c); d.innerHTML = '';
      const micro = doca(d, { l, alvos: [f.j, ...(f.a || [])], silencio: 900, teto: Math.max(3000, resta() * 1000), comecou: () => { t0 = Date.now(); }, pronto(r) { para(); micro.fechar(); const ok = passou(r.nota); Prof.T.falas++; contabilizar(l, f, r); pintar(c, r, l); if (ok) n++; $('.pf-placar .n', c).textContent = n; Voz.bip(ok ? 'certo' : 'errado'); d.innerHTML = ''; setTimeout(proxima, ok ? 350 : 900); } }); usarMicro(micro);
      const para = () => { if (t0) usado += (Date.now() - t0) / 1000; t0 = 0; }; const b = el('<button class="pf-link">Pular frase</button>'); b.onclick = () => { para(); micro.fechar(); proxima(); }; d.append(b); micro.escutar();
    }
    function acabou() { clearInterval(rel); const novo = n > (m.recorde || 0); if (novo) m.recorde = n; Memoria.salvar(); Voz.bip('fim'); c.innerHTML = `<div class="pf-fim"><div class="pf-selo">⚡</div><h2>${n} ${n === 1 ? 'frase' : 'frases'} em 60 segundos</h2><p class="pf-sub">${novo ? 'Novo recorde!' : `Recorde: ${m.recorde || 0}.`}</p></div>`; botoes(d, [['Fechar', fechar], ['De novo', () => { n = k = usado = 0; valendo(); }]]); }
  } }] });
}

/* ── nivelamento: frases cada vez mais difíceis, ditas de memória; para quando duas seguidas do mesmo nível não saem ── */
function nivelar() {
  const l = lang(), m = Memoria.M(l), C = curso(l), NV = [1, 3, 5, 8, 11, 14, 17, 20, 23].filter(n => n <= C.licoes.length); let v = 0, q = 0, ok = 0, fs = [];
  treinar({ titulo: 'Nivelamento', solto: 1, l, passos: [{ t: 'livre', abrir(c, d) {
    c.innerHTML = `${rotulo('Nivelamento')}<h2 class="pf-h">Vamos achar a sua lição</h2><p class="pf-sub">Mostro uma frase em português e você diz em ${Prof.IDIOMA[l].nome}, de memória. Começa fácil e vai subindo. Leva uns dois minutos.</p>`; botoes(d, [['Começar', nivel]]);
    function nivel() { fs = mistura(C.licoes[NV[v] - 1].f).slice(0, 2); q = ok = 0; frasezinha(); }
    function frasezinha() {
      if (!Prof.T || !c.isConnected) return; const f = fs[q]; c.innerHTML = `${rotulo(`Nível ${v + 1} de ${NV.length}`)}<p class="pf-sub">Diga em ${Prof.IDIOMA[l].nome}:</p><div class="pf-pt grande">${esc(f.p)}</div><div class="pf-saida"></div>`; d.innerHTML = '';
      const k = doca(d, { l, alvos: [f.j, ...(f.a || [])], silencio: 1600, teto: 12000, pronto(r) { k.fechar(); fecha(r.nota >= 75, r); } }); usarMicro(k); const b = el('<button class="pf-link">Não sei</button>'); b.onclick = () => { k.fechar(); fecha(false); }; d.append(b);
      function fecha(certo, r) { if (certo) { ok++; Memoria.registrar(f.id, 3, l); } Prof.T.falas++; Voz.bip(certo ? 'certo' : 'quase'); $('.pf-saida', c).innerHTML = `<div class="pf-papel menor">${fraseHTML(f, l)}</div>`; $('.pf-saida .pf-frase', c).dataset.j = f.j; if (r) pintar($('.pf-saida', c), r, l); vista(c);
        botoes(d, [['🔊 Ouvir', () => Voz.falar(falavel(f.j, l), l)], ['Continuar', () => { if (++q < fs.length && !(ok && q)) return frasezinha(); if (!ok || v + 1 >= NV.length) return resultado(); v++; nivel(); }]]); }
    }
    function resultado() { const n = ok ? C.licoes.length : NV[v]; m.licao = n; m.parte = 0; m.hoje = null; Memoria.salvar(); Voz.bip('fim'); const L = C.licoes[n - 1]; c.innerHTML = `<div class="pf-fim"><div class="pf-selo">🎯</div><h2>Você começa na lição ${n}</h2><p class="pf-sub">${esc(L.t)}. ${n > 1 ? 'As anteriores ficam abertas em Praticar, se quiser rever.' : 'Do começo, com base firme.'}</p></div>`; botoes(d, [['Ver o treino de hoje', () => { fechar(); Prof.ir('hoje'); }]]); }
  } }] });
}
G.Oficina = { escada, relampago, nivelar, conhecidas };
})(window);
