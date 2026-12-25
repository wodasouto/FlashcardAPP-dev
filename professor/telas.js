/* Telas do professor: Hoje (treino do dia e cobrança), Praticar e Progresso. */
(function (G) {
'use strict';
const { $, $$, esc, el, mistura, um, S, lang, curso, cfg, IDIOMA, tokens, falavel, rubi, fraseHTML, rico, frase, perguntar, aviso, treinar, fechar, botoes, rotulo, vista } = Prof;
const M = l => Memoria.M(l);

/* ═══ o daruma: um olho quando o treino começa, o outro quando termina ═══ */
function daruma(olhos = 0, humor = '', tam = 96) {
  const sob = { bravo: 'M32 40 52 49M88 40 68 49', feliz: 'M33 46q9-10 19-4M87 46q-9-10-19-4' }[humor] || 'M33 45q9-7 19-1M87 45q-9-7-19-1';
  const boca = { bravo: 'M50 79q10-7 20 0', feliz: 'M47 74q13 13 26 0' }[humor] || 'M50 76q10 5 20 0';
  const olho = (x, on) => `<circle cx="${x}" cy="60" r="9.5" fill="#fff" stroke="#2c2c2c" stroke-width="2"/>${on ? `<circle class="pup" cx="${x}" cy="60" r="5" fill="#1a1a2e"/>` : ''}`;
  return `<svg class="daruma" viewBox="0 0 120 130" width="${tam}" height="${tam * 1.083 | 0}" role="img" aria-label="Daruma com ${olhos} de 2 olhos pintados"><path d="M60 5c35 0 53 24 53 59 0 37-21 61-53 61S7 101 7 64C7 29 25 5 60 5z" fill="#c0392b"/><path d="M24 26c8-11 20-16 36-16" stroke="#e8806f" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/><path d="M60 26c23 0 36 12 36 31S83 90 60 90 24 76 24 57s13-31 36-31z" fill="#f7ead3"/><path d="${sob}" stroke="#2c2c2c" stroke-width="5.5" stroke-linecap="round" fill="none"/>${olho(43, olhos > 1)}${olho(77, olhos > 0)}<path d="M57 66q3 3 6 0M${boca.slice(1)}" stroke="#2c2c2c" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M30 68q2 12 12 15M90 68q-2 12-12 15" stroke="#2c2c2c" stroke-width="3" fill="none" stroke-linecap="round"/><text x="60" y="115" text-anchor="middle" font-size="19" font-weight="600" fill="#f0c674" font-family="'Noto Sans JP',sans-serif">福</text></svg>`;
}

/* ═══ falas do treinador, em três tons ═══ */
const FALAS = {
  leve: { novo: ['Vamos começar? Pinto o primeiro olho junto com você.'], antes: ['Que bom ver você. Hoje são uns {min} minutos.', 'Um passo por dia. Bora?'], meio: ['Falta pouquinho para o segundo olho.'], voltou: ['Senti sua falta. Foram {n} dias, mas a gente retoma hoje.'], perigo: ['Ainda dá tempo de manter seus {seq} dias seguidos.'], feito: ['Dois olhos pintados. Descanse, você merece.', 'Lindo treino. Até amanhã!'] },
  firme: { novo: ['Meus olhos estão em branco. Comece o treino e eu ganho o primeiro.'], antes: ['Ontem você veio. Hoje também. São {min} minutos.', 'Fale em voz alta. Pensar não treina a boca.', 'O treino de hoje está pronto. E você?'], meio: ['Você me deixou com um olho só. Termine o que começou.'], voltou: ['{n} dias sem treinar. Eu contei. Hoje tem recuperação.', 'Caiu? Levanta. {n} dias parado já deu.'], perigo: ['Sua sequência de {seq} dias acaba à meia-noite. São {min} minutos.'], feito: ['Treino cumprido. Amanhã, de novo.', 'Dois olhos pintados. Foi assim que a gente combinou.'] },
  sargento: { novo: ['Sem olho, sem conversa. Aperte o botão.'], antes: ['Microfone na mão. Agora.', '{min} minutos. Você gasta mais que isso escolhendo vídeo.', 'Não vim até aqui para ver você adiar.'], meio: ['Um olho? Quem para no meio não chega. Termina.'], voltou: ['{n} dias! O japonês não vai entrar sozinho na sua cabeça.', '{n} dias sumido. Hoje você paga com revisão.'], perigo: ['{seq} dias de esforço e vai jogar fora hoje à noite? Anda.'], feito: ['Aceitável. Amanhã quero melhor.', 'Dispensado. Amanhã no mesmo horário.'] }
};
function situacao() {
  const d = S().dias[Memoria.chaveDia()] || {}, l = lang(), seq = Memoria.sequencia(), par = Memoria.parado(), h = new Date().getHours(), feitoL = d[l] && d[l].feito, meio = M().hoje && M().hoje.d === Memoria.chaveDia() && M().hoje.i > 0 && !feitoL;
  const sit = feitoL ? 'feito' : meio ? 'meio' : par === -1 ? 'novo' : par > 0 ? 'voltou' : h >= 19 && seq > 1 && !d.feito ? 'perigo' : 'antes';
  return { sit, seq, par, feitoL, meio, olhos: feitoL ? 2 : meio ? 1 : 0, humor: feitoL ? 'feliz' : sit === 'voltou' || sit === 'perigo' ? 'bravo' : '' };
}
function falaTreinador(x) { const lista = FALAS[cfg('tom')][x.sit]; let t = lista[(Memoria.hojeN() + x.seq) % lista.length]; if (lang() === 'en') t = t.replace('O japonês', 'O inglês'); return t.replace('{min}', cfg('meta')).replace('{n}', x.par).replace('{seq}', x.seq).replace(/^1 dias|\b1 dias/g, '1 dia'); }

/* ═══ montagem do treino do dia ═══ */
const TAM = { 8: { rev: 4, novas: 3 }, 12: { rev: 7, novas: 4 }, 20: { rev: 12, novas: 6 } };
const menosFeito = (lista, reg) => [...lista].sort((a, b) => ((reg[a.id] || {}).d || '').localeCompare((reg[b.id] || {}).d || '') || b.de - a.de)[0];
function passosSom(id, l, n = 3) {
  const C = curso(l), dica = Dicas[id], P = C.pares.find(x => x.id === (dica && dica.p)) || C.pares.find(x => x.id === id); if (!P) return [];
  const chave = Object.keys(Dicas).find(k => Dicas[k].p === P.id), xs = mistura(P.x).slice(0, n), p = [];
  xs.forEach(par => p.push({ t: 'par', par, alvo: Math.random() < .5 ? 1 : 0, dica: chave }));
  xs.slice(0, 2).forEach(par => { p.push({ t: 'par', par, alvo: 0, m: 'falar', dica: chave }); p.push({ t: 'par', par, alvo: 1, m: 'falar', dica: chave }); });
  return p;
}
function montar(l) {
  const m = M(l), C = curso(l), T = TAM[cfg('meta')] || TAM[12], p = [], par = Memoria.parado();
  // 1. aquecimento: o que está vencendo, falado de memória
  const venc = Memoria.vencidos(l).filter(id => frase(id, l)).slice(0, T.rev + (par > 1 ? 4 : 0));
  venc.forEach((id, i) => p.push({ t: i % 5 === 4 ? 'ouvir' : 'falar', id, m: 'lembrar', b: 'rev' }));
  // 2. conteúdo novo, ou a prova no fim de cada unidade
  const un = (m.licao - 1) / 6; let avanco = null;
  if (m.licao > 1 && Number.isInteger(un) && !m.parte && !(m.provas || {})[un]) {
    const fs = mistura(C.licoes.slice((un - 1) * 6, un * 6).flatMap(x => x.f)).slice(0, 10); fs.forEach(f => p.push({ t: 'falar', id: f.id, m: 'lembrar', b: 'prova' })); avanco = { prova: un };
  } else if (m.licao <= C.licoes.length) {
    const L = C.licoes[m.licao - 1], fs = L.f.slice(m.parte, m.parte + T.novas); if (!m.parte) p.push({ t: 'ensino', n: L.n, b: 'nova' });
    fs.forEach((f, i) => { p.push({ t: 'falar', id: f.id, m: 'ver', b: 'nova' }); if (i % 2) p.push({ t: 'falar', id: fs[i - 1].id, m: 'lembrar', b: 'nova' }); });
    if (fs.length) { p.push({ t: 'falar', id: fs[fs.length - 1].id, m: 'lembrar', b: 'nova' }); p.push({ t: 'montar', id: um(fs).id, b: 'nova' }); }
    avanco = { licao: L.n, parte: m.parte + fs.length };
  }
  // 3. rodízio: ler um texto, fazer um diálogo, treinar o som mais fraco
  const ate = Math.max(1, m.licao - (m.parte ? 0 : 1)), tx = C.textos.filter(t => t.de <= ate), dg = C.dialogos.filter(t => t.de <= ate), fr = Memoria.sonsFracos(l)[0];
  const ops = { texto: () => { const t = menosFeito(tx, m.textos); return t && [{ t: 'texto', id: t.id, b: 'texto' }, ...t.q.map(q => ({ t: 'pergunta', q, b: 'texto' })), { t: 'responder', fala: t.fala, b: 'texto' }]; }, dialogo: () => { const t = menosFeito(dg, m.dialogos); return t && [{ t: 'dialogo', id: t.id, m: m.dialogos[t.id] ? 'lembrar' : '', b: 'dialogo' }]; }, som: () => passosSom(fr ? fr.id : C.pares.length ? C.pares[(m.treinos || 0) % C.pares.length].id : '', l, 2).map(x => ({ ...x, b: 'som' })), escada: () => mistura(Object.keys(m.itens).filter(id => (frase(id, l) || {}).licao && tokens(frase(id, l).j, l).length > 1)).slice(0, T.rev > 9 ? 3 : 2).map(id => ({ t: 'escada', id, b: 'escada' })) };
  const ordem = ['texto', 'dialogo', 'som', 'escada'], ini = (m.treinos || 0) % 4; let extra = null; for (let i = 0; i < 4 && !(extra && extra.length); i++) extra = ops[ordem[(ini + i) % 4]](); if (extra) p.push(...extra);
  // 4. fecha com o ouvido
  mistura(Object.keys(m.itens).filter(id => frase(id, l) && frase(id, l).licao)).slice(0, 2).forEach(id => p.push({ t: 'ouvir', id, b: 'fim' }));
  return { d: Memoria.chaveDia(), passos: p, i: 0, avanco };
}
const BLOCOS = { rev: ['🔥', 'Aquecimento', 'revisão falada'], nova: ['✨', 'Novidade', ''], prova: ['🎓', 'Prova da unidade', 'dez frases de memória'], texto: ['📖', 'Leitura em voz alta', 'e interpretação'], dialogo: ['💬', 'Diálogo', 'você faz um papel'], som: ['👂', 'Som difícil', 'ouvir e falar'], escada: ['🪜', 'Escada', 'escrever, escrever e falar'], fim: ['🎧', 'Ouvido', 'entender sem ler'] };
function treinoDoDia() { const m = M(); if (!m.hoje || m.hoje.d !== Memoria.chaveDia() || !m.hoje.passos.length) { m.hoje = montar(lang()); Memoria.salvar(); } return m.hoje; }
function comecar() {
  const l = lang(), m = M(l), H = treinoDoDia(); Memoria.marcar({ ini: 1 }, l); Voz.bip('abre'); if (!('entrada' in S().cfg) && !Voz.temMic) cfg('entrada', 'teclado'); const x0 = G.Heroi && Heroi.R().tipo >= 0 ? Heroi.marco() : null;
  treinar({ titulo: 'Treino de hoje', l, passos: H.passos, i: H.i, aoPasso: T => { H.i = T.i; Memoria.salvar(); }, aoFim: T => {
    if (H.avanco && !H.pronto) { if (H.avanco.prova) { m.provas = m.provas || {}; m.provas[H.avanco.prova] = Math.round(T.notas.reduce((a, b) => a + b, 0) / Math.max(1, T.notas.length)); } else if (m.licao === H.avanco.licao) { const L = curso(l).licoes[m.licao - 1]; if (H.avanco.parte >= L.f.length) { m.licao++; m.parte = 0; } else m.parte = H.avanco.parte; } }
    H.pronto = 1; m.treinos = (m.treinos || 0) + 1; Memoria.marcar({ feito: 1 }, l); if (x0) T.ganho = Heroi.desde(x0); boletim(T);
  } });
}
/* ═══ boletim: o segundo olho e a correção do professor ═══ */
function boletim(T) {
  const l = T.l, c = $('.pf-corpo'), d = $('.pf-doca'), seq = Memoria.sequencia(), n = T.notas.length ? Math.round(T.notas.reduce((a, b) => a + b, 0) / T.notas.length) : 0, hj = Memoria.chaveDia(), erros = M(l).erros.filter(e => e.d === hj && frase(e.id, l)).slice(0, 4), fr = Memoria.sonsFracos(l)[0], L = curso(l).licoes[M(l).licao - 1], marco = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365].includes(seq);
  $('.pf-n').textContent = ''; c.innerHTML = `<div class="pf-fim"><div class="pf-pinta">${daruma(1, 'feliz', 150)}</div><h2>${marco ? `${seq} dias seguidos!` : 'Treino cumprido!'}</h2><p class="pf-sub">${esc(falaTreinador({ sit: 'feito', seq, par: 0 }))}</p>
    <div class="pf-nums"><div><b>${n}</b>nota do dia</div><div><b>${T.falas}</b>falas</div><div><b>${seq}</b>${seq === 1 ? 'dia seguido' : 'dias seguidos'}</div></div>${T.ganho ? Heroi.barraGanho(T.ganho) : ''}
    ${erros.length ? `<div class="pf-papel menor esq"><b>Para acertar amanhã</b>${erros.map(e => { const f = frase(e.id, l); return `<div class="pf-linhae">${fraseHTML(f, l)}<small>${esc(f.p)}${e.ouvi ? ` · o app ouviu <b>${esc(e.ouvi)}</b>` : ''}</small></div>`; }).join('')}</div>` : '<p class="pf-sub">Nenhum erro ficou para trás.</p>'}
    ${fr && Dicas[fr.id] ? `<div class="pf-dica"><b>Seu som mais difícil hoje: ${esc(Dicas[fr.id].t)}</b><p>${esc(Dicas[fr.id].x)}</p></div>` : ''}
    ${L ? `<p class="pf-sub">Amanhã: lição ${L.n}, ${esc(L.t.toLowerCase())}.</p>` : ''}</div>`;
  $$('.pf-frase', c).forEach((e, i) => e.dataset.j = frase(erros[i].id, l).j); c.classList.add('sem-romaji'); setTimeout(() => { const x = $('.pf-pinta', c); if (x) { x.innerHTML = daruma(2, 'feliz', 150); x.classList.add('ok'); Voz.bip('fim'); } }, 700);
  botoes(d, [['Fechar', () => { c.classList.remove('sem-romaji'); fechar(); }]]);
}

/* ═══ HOJE ═══ */
const SEM = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
function semana() { const h = new Date(), hj = Memoria.chaveDia(); return Array.from({ length: 7 }, (_, i) => { const k = Memoria.maisDias(hj, i - h.getDay()), d = S().dias[k] || {}; return `<div class="${k === hj ? 'hoje' : ''} ${k > hj ? 'fut' : ''}">${daruma(d.feito ? 2 : d.ini ? 1 : 0, '', 30)}<small>${SEM[i]}</small></div>`; }).join(''); }
function hoje(c) {
  if (!cfg('pronto')) return boasVindas(c);
  const l = lang(), C = curso(l); if (!C.licoes.length) { c.innerHTML = `<div class="pf-cartao">O curso de ${IDIOMA[l].nome} ainda não chegou.</div>`; return; }
  const x = situacao(), H = treinoDoDia(), m = M(l), blocos = [...new Set(H.passos.map(p => p.b))].filter(b => BLOCOS[b]), L = C.licoes[m.licao - 1], venc = Memoria.vencidos(l).length, d = (S().dias[Memoria.chaveDia()] || {})[l] || { s: 0 };
  c.innerHTML = `<section class="pf-mestre ${x.humor}"><div class="pf-boneco">${daruma(x.olhos, x.humor, 104)}</div><div class="pf-fala"><p>${esc(falaTreinador(x))}</p></div></section>${Voz.temVoz && !cfg('som') ? '<button class="pf-aviso-som" id="pf-som0"><i>🔊</i><span><b>Teste o som deste aparelho</b>Dez segundos, para garantir que você me ouve.</span></button>' : ''}
    <div class="pf-semana">${semana()}</div>${G.Heroi ? Heroi.faixa() : ''}
    <section class="pf-cartao pf-hoje"><header><h2>${x.feitoL ? 'Treino de hoje cumprido' : 'Treino de hoje'}</h2><span>${x.seq ? `🔥 ${x.seq} ${x.seq === 1 ? 'dia' : 'dias'}` : ''}</span></header>
      <ol class="pf-plano">${blocos.map(b => { const ps = H.passos.map((p, i) => [p, i]).filter(([p]) => p.b === b), ult = ps[ps.length - 1][1], ok = x.feitoL || H.i > ult; let sub = BLOCOS[b][2]; if (b === 'nova') sub = `lição ${H.avanco.licao}: ${C.licoes[H.avanco.licao - 1].t.toLowerCase()}`; if (b === 'texto') { const t = C.textos.find(t => t.id === ps[0][0].id); sub = t.t; } if (b === 'dialogo') sub = C.dialogos.find(t => t.id === ps[0][0].id).t; if (b === 'rev') sub = `${ps.length} ${ps.length === 1 ? 'frase' : 'frases'} de memória`; return `<li class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : BLOCOS[b][0]}</i><div><b>${BLOCOS[b][1]}</b><small>${esc(sub)}</small></div></li>`; }).join('')}</ol>
      <button class="pf-bt forte grande" id="pf-comecar">${x.feitoL ? 'Treinar mais um pouco' : x.meio ? 'Continuar o treino' : `Começar (${cfg('meta')} min)`}</button>${m.licao === 1 && !m.parte && !m.total ? '<button class="pf-link" id="pf-nivel">🎯 Já sei um pouco: descobrir meu nível</button>' : ''}</section>
    <div class="pf-resumo"><button data-ir="erros"><b>${m.erros.length}</b>para corrigir</button><button data-ir="rev"><b>${venc}</b>para revisar</button><button data-ir="prog"><b>${Object.values(m.itens).filter(i => i[0] >= 21).length}</b>já firmes</button></div>
    <section class="pf-cartao pf-dia">${fraseDoDia(l)}</section>`;
  $('#pf-comecar', c).onclick = () => x.feitoL ? ir('praticar') : comecar(); const sm = $('#pf-som0', c); if (sm) sm.onclick = () => testeSom({ depois: aposSom }); const nv = $('#pf-nivel', c); if (nv) nv.onclick = () => Oficina.nivelar();
  const hf = $('[data-heroi]', c); if (hf) hf.onclick = () => Jornada.abrir();
  $$('[data-ir]', c).forEach(b => b.onclick = () => b.dataset.ir === 'erros' ? treinarErros() : b.dataset.ir === 'rev' ? treinarRevisao() : ir('progresso'));
  const fr = $('.pf-dia .pf-frase', c); if (fr) fr.dataset.j = fr.dataset.jj;
}
function fraseDoDia(l) { const fs = curso(l).licoes.flatMap(x => x.f), f = fs[(Memoria.hojeN() * 37) % fs.length]; return `<small class="pf-rotulo">Frase do dia</small>${fraseHTML(f, l).replace('class="pf-frase', `data-jj="${esc(f.j)}" class="pf-frase`)}<div class="pf-pt">${esc(f.p)}</div><div class="pf-exs"><button class="pf-ex ${l}" data-diz="${esc(f.j)}">🔊 Ouvir</button><button class="pf-ex" data-falar="${esc(f.id)}">🎤 Falar</button></div>`; }
document.addEventListener('click', e => { const b = e.target.closest('[data-falar]'); if (b) treinar({ titulo: 'Frase do dia', solto: 1, passos: [{ t: 'falar', id: b.dataset.falar, m: 'ver' }] }); });

/* ═══ primeira vez ═══ */
function boasVindas(c) {
  let meta = 12, tom = 'firme';
  const des = () => { c.innerHTML = `<section class="pf-mestre"><div class="pf-boneco">${daruma(0, '', 120)}</div><div class="pf-fala"><p>Sou o daruma, seu treinador. Cumpra o treino e pinte meus olhos: um quando começa, outro quando termina. Todo dia tem um novo.</p></div></section>
    <section class="pf-cartao"><h2>Quanto tempo por dia?</h2><div class="pf-esc">${[[8, 'Curto'], [12, 'Bom ritmo'], [20, 'Puxado']].map(([v, t]) => `<button data-m="${v}" class="${meta === v ? 'on' : ''}"><b>${v} min</b>${t}</button>`).join('')}</div>
    <h2>Como devo cobrar?</h2><div class="pf-esc">${[['leve', 'Leve', 'com carinho'], ['firme', 'Firme', 'sem rodeio'], ['sargento', 'Sargento', 'sem dó']].map(([v, t, s]) => `<button data-t="${v}" class="${tom === v ? 'on' : ''}"><b>${t}</b>${s}</button>`).join('')}</div>
    <button class="pf-bt forte grande" id="pf-ok">Combinado</button><p class="pf-sub">Dá para mudar tudo depois em Progresso.</p></section>`;
    $$('[data-m]', c).forEach(b => b.onclick = () => { meta = +b.dataset.m; des(); }); $$('[data-t]', c).forEach(b => b.onclick = () => { tom = b.dataset.t; des(); });
    $('#pf-ok', c).onclick = () => { cfg('meta', meta); cfg('tom', tom); cfg('pronto', 1); Voz.bip('abre'); testeSom({ depois: () => testeMic(() => atualizar()) }); }; };
  des();
}
/* Teste de som: fala de um jeito por vez, pergunta se saiu e guarda o que funcionou neste aparelho.
   É uma janela, para abrir em qualquer tela, até no meio do treino. o: {falhou, depois()} */
function testeSom(o = {}) {
  if ($('#pf-teste-som')) return;
  const l = lang(), [fala, sig] = l === 'ja' ? ['こんにちは', 'olá'] : ['Good morning', 'bom dia'], passos = [
    ['normal', 'Vamos ver se você me ouve', `<p>Aumente o volume e toque em Tocar. Eu vou dizer <b lang="${l}">${fala}</b>, que é "${sig}".</p>`],
    ...(Voz.iOS ? [['normal', 'Tire o iPhone do silencioso', '<p>No modo silencioso, o iPhone corta a minha voz. Desligue na lateral do aparelho ou na Central de Controle, aumente o volume e toque de novo.</p>'], ['midia', 'Vou por outro caminho', '<p>Agora eu peço ao iPhone que trate a minha voz como música.</p>']] : []),
    ['semvoz', 'Mais uma tentativa', '<p>Agora com a voz padrão do aparelho.</p>']];
  const d = el('<div class="pf-modal" id="pf-teste-som" role="dialog" aria-modal="true"><div class="pf-caixa"><h3></h3><div class="pf-txt"></div><div class="pf-bts"></div></div></div>'), h = $('h3', d), t = $('.pf-txt', d), b = $('.pf-bts', d); let n = o.falhou ? 1 : 0;
  const por = bs => { b.innerHTML = ''; bs.forEach(([x, f, nome], i) => { const e = el(`<button class="pf-bt ${i === bs.length - 1 ? 'forte' : ''}" ${nome ? `aria-label="${nome}"` : ''}>${x}</button>`); e.onclick = f; b.append(e); }); if (d.isConnected) b.lastChild.focus({ preventScroll: true }); };
  const sair = () => { Voz.calar(); d.remove(); if (o.depois) o.depois(); };
  // fica junto do progresso (só na área da própria pessoa): serve para investigar se um dia a voz falhar
  const guardar = ok => cfg('somTeste', { dia: Memoria.chaveDia(), ok, jeito: ok ? passos[n][0] : '', ios: (navigator.userAgent.match(/OS (\d+[_.]\d+)/) || [])[1] || '', fala: Voz.registro.slice(-6) });
  const pinta = () => { h.textContent = passos[n][1]; t.innerHTML = passos[n][2]; por([['Depois', sair], ['🔊 Tocar', tocar]]); };
  const tocar = () => { Voz.zerarMudez(); Voz.falar(fala, l, { jeito: passos[n][0] }); h.textContent = 'Você ouviu?'; por([['Não ouvi', nao], ['🔊', tocar, 'Tocar de novo'], ['Ouvi', sim]]); };
  const sim = () => { cfg('som', passos[n][0]); guardar(1); if (passos[n][0] !== 'midia') { sair(); aviso('Som conferido'); return; } h.textContent = 'Deu certo'; t.innerHTML = '<p>Daqui em diante eu falo assim, mesmo no silencioso.</p><p>Se o microfone parar de te ouvir, tire o iPhone do silencioso e refaça este teste.</p>'; por([['Entendi', sair]]); };
  const nao = () => { if (n + 1 < passos.length) { n++; pinta(); return; } guardar(0); const r = Voz.registro[Voz.registro.length - 1] || {}, s = x => (x / 1000).toFixed(1).replace('.', ',') + ' s';
    h.textContent = 'Ainda sem som'; t.innerHTML = `<ol class="pf-passos">${Voz.iOS ? '<li><b>Modo silencioso:</b> desligue na lateral ou na Central de Controle.</li>' : ''}<li><b>Volume:</b> aumente enquanto a frase toca.</li><li><b>Fone ou caixa Bluetooth:</b> desconecte, o som pode estar indo para lá.</li>${Voz.iOS ? `<li><b>Voz em ${IDIOMA[l].nome}:</b> em Ajustes, procure "Conteúdo Falado", abra Vozes e baixe uma.</li><li><b>Safari:</b> feche por completo e abra de novo.</li>` : ''}</ol><small>Dados do teste: voz ${esc(r.voz || 'padrão')}, ${r.comecou == null ? 'o navegador não avisou que começou' : `começou em ${s(r.comecou)}`}${r.acabou == null ? '' : ` e terminou em ${s(r.acabou)}`}${r.erro ? `, erro ${esc(r.erro)}` : ''}.</small>`;
    por([['Fechar', sair], ['Testar de novo', () => { n = 0; pinta(); }]]); };
  document.body.append(d); pinta();
}
/* Na primeira vez que um toque me faz falar neste aparelho, confirmo se o som saiu */
let vezSom = 0, confirmei = false, falhei = false; const aposSom = () => { if (!Prof.T) atualizar(); };
Voz.ganchos.aoTocar = async p => {
  if (confirmei || cfg('som')) return; const eu = ++vezSom, foi = await p; await Voz.espera(300);
  if (!foi || eu !== vezSom || confirmei || cfg('som') || $('.pf-modal') || $('.pf-mic.ouvindo, .pf-mic.abrindo')) return; confirmei = true;
  if (await Prof.perguntar('Você me ouviu?', '<p>Pergunto só uma vez neste aparelho.</p>', [['Não ouvi', 0], ['Ouvi', 1]])) { cfg('som', 'normal'); aposSom(); } else testeSom({ falhou: 1, depois: aposSom });
};
Voz.ganchos.aoFalhar = async () => { if (falhei || $('.pf-modal')) return; falhei = true; if (await Prof.perguntar('Estou sem voz', '<p>Tentei falar e o navegador não respondeu. O teste de som descobre o motivo.</p>', [['Agora não', 0], ['Testar o som', 1]])) testeSom({ depois: aposSom }); };
/* Teste do microfone: descobre já na primeira vez se o aparelho escuta */
function testeMic(depois) {
  const l = lang(), f = l === 'ja' ? { j: 'こんにちは', r: 'konnichiwa', p: 'Olá' } : { j: 'Good morning', p: 'Bom dia' };
  treinar({ titulo: 'Teste do microfone', solto: 1, aoSair: depois, passos: [{ t: 'livre', abrir(c, d) {
    c.innerHTML = `${rotulo('Teste do microfone')}<h2 class="pf-h">Vamos ver se eu te ouço</h2><div class="pf-papel">${fraseHTML(f, l)}<div class="pf-pt">${f.p}</div></div><p class="pf-sub">${Voz.iOS ? 'Toque no microfone. Eu digo uma palavrinha, e logo depois você fala. O iPhone vai pedir permissão: toque em Permitir.' : 'Toque no microfone e leia a frase. O navegador vai pedir permissão.'}</p><div class="pf-saida"></div>`; $('.pf-frase', c).dataset.j = f.j; Prof.dicionario(l);
    const abrir = () => { d.innerHTML = ''; const k = Prof.doca(d, { l, alvos: [f.j], silencio: 1300, teto: 9000, ouvir: () => Voz.falar(f.j, l), devagar: () => Voz.falar(f.j, l, { vel: .6 }), pronto(r) { Voz.bip(Prof.passou(r.nota) ? 'certo' : 'quase'); Prof.pintar(c, r, l); $('.pf-saida', c).innerHTML = Prof.painel(r, l) + '<p class="pf-sub">Funcionou: é assim que eu vou te corrigir.</p>'; k.fechar(); botoes(d, [['De novo', () => { $('.pf-saida', c).innerHTML = ''; abrir(); }], ['Pronto', fechar]]); } }); Prof.usarMicro(k); const b = el('<button class="pf-link">Pular o teste</button>'); b.onclick = fechar; d.append(b); };
    abrir(); } }] });
}

/* ═══ PRATICAR ═══ */
function cartoesModo() {
  const l = lang(), m = M(l), n = m.erros.length;
  return [['frases', '🎤', 'Falar frases', 'escolha uma lição'], ['textos', '📖', 'Ler em voz alta', 'textos curtos e perguntas'], ['dialogos', '💬', 'Diálogos', 'você faz um papel'], ['sons', '👂', 'Sons difíceis', 'pares que enganam o ouvido'], ['baralhos', '🃏', 'Meus baralhos', 'fale os seus cartões'], ['ditado', '🎧', 'Ouvido', 'entender sem ler'], ['escada', '🪜', 'Escada', l === 'ja' ? 'romaji, hiragana e fala' : 'ditado, memória e fala'], ['relampago', '⚡', 'Relâmpago', m.recorde ? `60 segundos, recorde ${m.recorde}` : '60 segundos de fala'], ['aula', '🚗', 'Aula em áudio', 'sem olhar a tela'], ['erros', '🩹', 'Meus erros', n ? `${n} para corrigir` : 'nada pendente'], ['ia', '🧑‍🏫', 'Conversar com o professor', 'conversa livre com correção']];
}
function praticar(c) {
  c.innerHTML = `<h1 class="pf-t">Praticar ${IDIOMA[lang()].nome}</h1><div class="pf-modos">${cartoesModo().map(([id, i, t, s]) => `<button data-modo="${id}"><i>${i}</i><b>${t}</b><small>${s}</small></button>`).join('')}</div>`;
  $$('[data-modo]', c).forEach(b => b.onclick = () => MODOS[b.dataset.modo](c));
}
const lista = (c, titulo, itens, volta = 'praticar') => { c.innerHTML = `<button class="pf-volta">← ${volta === 'praticar' ? 'Praticar' : 'Progresso'}</button><h1 class="pf-t">${titulo}</h1><div class="pf-lista">${itens.map((x, i) => `<button data-i="${i}"><div><b>${x.html || esc(x.t)}</b><small>${esc(x.s || '')}</small></div><span>${x.d || ''}</span></button>`).join('') || '<p class="pf-sub">Nada por aqui ainda.</p>'}</div>`; $('.pf-volta', c).onclick = () => ir(volta); $$('[data-i]', c).forEach(b => b.onclick = itens[+b.dataset.i].f); window.scrollTo(0, 0); };
const treinarLicao = n => { const L = curso().licoes.find(x => x.n === n), p = [{ t: 'ensino', n }]; L.f.forEach((f, i) => { p.push({ t: 'falar', id: f.id, m: 'ver' }); if (i % 2) p.push({ t: 'falar', id: L.f[i - 1].id, m: 'lembrar' }); }); p.push({ t: 'montar', id: um(L.f).id }, { t: 'ouvir', id: um(L.f).id }); treinar({ titulo: 'Lição ' + n, passos: p }); };
const treinarTexto = t => treinar({ titulo: t.t, passos: [{ t: 'texto', id: t.id }, ...t.q.map(q => ({ t: 'pergunta', q })), { t: 'responder', fala: t.fala }] });
function treinarErros() { const l = lang(), ids = M(l).erros.map(e => e.id).filter(id => frase(id, l)).slice(0, 10); if (!ids.length) return aviso('Nenhum erro pendente. Bom sinal!'); treinar({ titulo: 'Correção', passos: ids.map(id => ({ t: 'falar', id, m: 'ver' })) }); }
function treinarRevisao() { const l = lang(), ids = Memoria.vencidos(l).filter(id => frase(id, l)).slice(0, 15); if (!ids.length) return aviso('Nada para revisar agora. Volte amanhã.'); treinar({ titulo: 'Revisão', passos: ids.map(id => ({ t: 'falar', id, m: 'lembrar' })) }); }
const notaDe = r => r ? `<em class="${Prof.faixa(r.nota)}">${r.nota}</em>` : '';
const MODOS = {
  frases(c) { const m = M(); lista(c, 'Lições', curso().licoes.map(L => { const f = L.f.filter(x => m.itens[x.id]).length; return { t: `${L.n}. ${L.t}`, s: f ? `${f} de ${L.f.length} frases vistas` : `${L.f.length} frases`, d: L.n === m.licao ? '<em class="ok">agora</em>' : f === L.f.length ? '✓' : '', f: () => treinarLicao(L.n) }; })); },
  textos(c) { const m = M(), l = lang(); lista(c, 'Ler em voz alta', curso().textos.map(t => ({ html: (l === 'ja' ? tokens(t.j, l).map(k => rubi(k, l)).join('') : esc(t.j)) + ` <small>${esc(t.t)}</small>`, s: `${t.f.length} frases, ${t.q.length + 1} perguntas`, d: notaDe(m.textos[t.id]), f: () => treinarTexto(t) }))); },
  dialogos(c) { const m = M(); lista(c, 'Diálogos', curso().dialogos.map(t => ({ t: t.t, s: m.dialogos[t.id] ? 'agora sem ver a sua fala' : t.cena, d: notaDe(m.dialogos[t.id]), f: () => treinar({ titulo: t.t, passos: [{ t: 'dialogo', id: t.id, m: m.dialogos[t.id] ? 'lembrar' : '' }] }) }))); },
  sons(c) { const fr = Memoria.sonsFracos(); lista(c, 'Sons difíceis', curso().pares.map(P => { const f = fr.find(x => (Dicas[x.id] || {}).p === P.id); return { t: P.t, s: P.x.slice(0, 2).map(([a, b]) => tokens(a.j).map(t => t.s).join(' ') + ' × ' + tokens(b.j).map(t => t.s).join(' ')).join(', '), d: f ? `<em class="${f.erro > .4 ? 'ruim' : 'quase'}">${Math.round(100 - f.erro * 100)}%</em>` : '', f: () => treinar({ titulo: P.t, passos: passosSom(P.id, lang(), 4) }) }; })); },
  baralhos(c) { const l = lang(), fs = (typeof folders === 'undefined' ? [] : folders).filter(f => folderLang(f) === l); lista(c, 'Fale os seus cartões', fs.map(f => ({ t: deckTitle(f.name), s: `${f.cards.length} cartões`, f: () => { const cs = mistura(f.cards).slice(0, 12); treinar({ titulo: deckTitle(f.name), passos: cs.map((k, i) => ({ t: 'falar', id: `c:${f.id}:${k.front}`, m: i % 2 ? 'lembrar' : 'ver' })) }); } }))); if (!fs.length) $('.pf-lista', c).innerHTML = '<p class="pf-sub">Importe um baralho na aba Cartões e ele aparece aqui.</p>'; },
  ditado() { const l = lang(), m = M(l), C = curso(l); let ids = Object.keys(m.itens).filter(id => (frase(id, l) || {}).licao); if (ids.length < 6) ids = C.licoes.slice(0, 2).flatMap(x => x.f.map(f => f.id)); treinar({ titulo: 'Ouvido', passos: mistura(ids).slice(0, 10).map((id, i) => ({ t: i % 3 === 2 ? 'montar' : 'ouvir', id })) }); },
  escada: () => Oficina.escada(),
  relampago: () => Oficina.relampago(),
  aula: () => aulaAudio(),
  erros: () => treinarErros(),
  ia: c => G.ProfIA ? ProfIA.abrir(c) : aviso('Em construção.')
};

/* ═══ aula em áudio: pergunta em português, pausa para você falar, resposta duas vezes; cada frase volta em intervalos crescentes ═══ */
function aulaAudio() {
  const l = lang(), m = M(l), C = curso(l); let ids = [...new Set([...Memoria.vencidos(l), ...m.erros.map(e => e.id)])].filter(id => (frase(id, l) || {}).licao); if (ids.length < 8) ids = [...new Set([...ids, ...C.licoes[Math.min(m.licao, C.licoes.length) - 1].f.map(f => f.id)])]; ids = ids.slice(0, 8);
  const fila = []; ids.forEach((id, i) => { [0, 2, 5, 11].forEach((d, v) => fila.push([i * 3 + d + v * .1, id, v])); }); fila.sort((a, b) => a[0] - b[0]);
  let i = 0, toca = true, vez = 0, trava = null; const vela = async () => { try { trava = await navigator.wakeLock.request('screen'); } catch (e) {} };
  treinar({ titulo: 'Aula em áudio', solto: 1, aoSair: () => { toca = false; vez++; try { trava && trava.release(); } catch (e) {} aviso('Aula encerrada.'); }, passos: [{ t: 'livre', abrir(c, d) {
    vela(); const mostra = (a, b, x) => { c.innerHTML = `${rotulo(`Aula em áudio · ${i + 1} de ${fila.length}`)}<div class="pf-audio ${x || ''}"><small>${a}</small><div>${b}</div></div><p class="pf-sub">Deixe o celular com a tela ligada e responda em voz alta na pausa.</p>`; };
    async function rodar() { const eu = ++vez, vivo = () => toca && eu === vez && Prof.T && c.isConnected;
      while (vivo() && i < fila.length) { const [, id, v] = fila[i], f = frase(id, l), t = falavel(f.j, l), pausa = 1400 + t.length * (l === 'ja' ? 210 : 75) * (v ? 1 : 1.25);
        mostra(v ? 'Como se diz?' : 'Frase nova', esc(f.p), 'pt'); await Voz.falar(v ? f.p : f.p, 'pt'); if (!vivo()) return;
        if (!v) { mostra('Ouça', fraseHTML(f, l), 'lingua'); await Voz.falar(t, l, { vel: .75 }); await Voz.espera(400); if (!vivo()) return; }
        mostra('Sua vez', esc(f.p), 'vez'); await Voz.espera(pausa); if (!vivo()) return; mostra('Confira', fraseHTML(f, l), 'lingua'); await Voz.falar(t, l); await Voz.espera(pausa * .8); if (!vivo()) return; await Voz.falar(t, l, { vel: .85 }); await Voz.espera(700); if (!vivo()) return; Memoria.marcar({ fala: 1 }, l); i++; }
      if (vivo()) { mostra('Fim', 'Boa aula!'); Voz.bip('fim'); botoes(d, [['Fechar', fechar]]); } }
    const bt = () => { botoes(d, [['⏮ Voltar', () => { i = Math.max(0, i - 1); toca = true; rodar(); bt(); }], [toca ? '⏸ Pausar' : '▶ Continuar', () => { toca = !toca; if (toca) rodar(); else { vez++; Voz.calar(); } bt(); }]]); }; bt(); rodar(); } }] });
}

/* ═══ PROGRESSO ═══ */
function progresso(c) {
  const l = lang(), m = M(l), hj = Memoria.chaveDia(), dias = Array.from({ length: 28 }, (_, i) => Memoria.maisDias(hj, i - 27)), seq = Memoria.sequencia(), fr = Memoria.sonsFracos(l).slice(0, 5), C = curso(l), tot = C.licoes.reduce((a, x) => a + x.f.length, 0), vistas = Object.keys(m.itens).filter(id => (frase(id, l) || {}).licao).length, firmes = Object.values(m.itens).filter(i => i[0] >= 21).length, notas = dias.slice(-14).map(k => { const d = (S().dias[k] || {})[l]; return d && d.n ? Math.round(d.soma / d.n) : null; }), min = Math.round(dias.slice(-7).reduce((a, k) => a + (((S().dias[k] || {})[l] || {}).s || 0), 0) / 60);
  c.innerHTML = `<h1 class="pf-t">Progresso em ${IDIOMA[l].nome}</h1>
    <section class="pf-cartao"><header><h2>Seus darumas</h2><span>🔥 ${seq} · recorde ${S().melhor}</span></header><div class="pf-estante">${dias.map(k => { const d = S().dias[k] || {}; return `<div class="${S().dias[k] ? '' : 'vazio'}" title="${k.split('-').reverse().join('/')}">${daruma(d.feito ? 2 : d.ini ? 1 : 0, '', 34)}</div>`; }).join('')}</div></section>
    <div class="pf-resumo quatro"><div><b>${min}</b>min em 7 dias</div><div><b>${m.total}</b>falas</div><div><b>${vistas}</b>de ${tot} frases</div><div><b>${firmes}</b>já firmes</div></div>
    ${notas.some(x => x != null) ? `<section class="pf-cartao"><h2>Pronúncia, últimos 14 dias</h2><div class="pf-graf">${notas.map(n => `<i style="height:${n == null ? 0 : Math.max(6, n)}%" class="${n == null ? 'nada' : Prof.faixa(n)}">${n == null ? '' : `<b>${n}</b>`}</i>`).join('')}</div></section>` : ''}
    ${fr.length ? `<section class="pf-cartao"><h2>Sons para treinar</h2>${fr.map(x => `<button class="pf-som" data-som="${x.id}"><span>${esc(Dicas[x.id].t)}</span><i><u style="width:${Math.round(100 - x.erro * 100)}%"></u></i><small>${Math.round(100 - x.erro * 100)}%</small></button>`).join('')}</section>` : ''}
    <section class="pf-cartao"><h2>Treinador</h2><label class="pf-op2">Meta por dia<select data-c="meta">${[8, 12, 20].map(v => `<option value="${v}" ${cfg('meta') === v ? 'selected' : ''}>${v} minutos</option>`).join('')}</select></label><label class="pf-op2">Jeito de cobrar<select data-c="tom">${[['leve', 'Leve'], ['firme', 'Firme'], ['sargento', 'Sargento']].map(([v, t]) => `<option value="${v}" ${cfg('tom') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="pf-op2">Lição atual<select data-c="licao">${C.licoes.map(L => `<option value="${L.n}" ${L.n === m.licao ? 'selected' : ''}>${L.n}. ${esc(L.t)}</option>`).join('')}</select></label><button class="pf-bt" id="pf-nivel" style="margin-bottom:14px">🎯 Descobrir meu nível</button>
      <label class="pf-op2">Lembrete diário<select id="pf-hora"><option value="">escolha a hora</option>${Array.from({ length: 18 }, (_, i) => i + 5).map(h => `<option value="${h}">${h}:00</option>`).join('')}</select></label><p class="pf-sub">O lembrete entra no calendário do celular e toca todo dia.</p></section>
    <section class="pf-cartao"><h2>Voz e microfone</h2>${['ja', 'en', 'pt'].filter(x => x === l || x === 'pt').map(x => `<label class="pf-op2">Voz em ${{ ja: 'japonês', en: 'inglês', pt: 'português' }[x]}<select data-voz="${x}"><option value="">automática</option>${Voz.vozesDe(x).map(v => `<option ${cfg('voz-' + x) === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>`).join('')}<label class="pf-op2">Microfone do<select data-c="entrada"><option value="mic" ${cfg('entrada') !== 'teclado' ? 'selected' : ''}>app</option><option value="teclado" ${cfg('entrada') === 'teclado' ? 'selected' : ''}>teclado</option></select></label><label class="pf-op2">Espera no fim da fala<select data-c="pausa">${[[.75, 'curta'], [1, 'normal'], [1.6, 'longa']].map(([v, t]) => `<option value="${v}" ${(+cfg('pausa') || 1) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="pf-op2">Efeitos dos jogos<select data-c="efeitos"><option value="1">ligados</option><option value="0" ${cfg('efeitos') === 0 ? 'selected' : ''}>desligados</option></select></label><div class="pf-bts"><button class="pf-bt" id="pf-som">🔊 Testar o som</button><button class="pf-bt" id="pf-teste">🎤 Testar a fala</button></div></section>
    ${G.ProfIA ? ProfIA.ajustes() : ''}
    <p class="pf-sub">O progresso fica neste aparelho. Para guardar uma cópia, use Salvar backup na aba Cartões.</p>`;
  $$('[data-som]', c).forEach(b => b.onclick = () => treinar({ titulo: Dicas[b.dataset.som].t, passos: passosSom(b.dataset.som, l, 4) }));
  $$('[data-c]', c).forEach(s => s.onchange = () => { const k = s.dataset.c, v = isNaN(+s.value) || s.value === '' ? s.value : +s.value; if (k === 'licao') { m.licao = v; m.parte = 0; } else cfg(k, v); if (!['entrada', 'pausa', 'efeitos'].includes(k) && !(m.hoje && m.hoje.i > 0)) m.hoje = null; Memoria.salvar(); aviso('Combinado.'); });
  $$('[data-voz]', c).forEach(s => s.onchange = () => { cfg('voz-' + s.dataset.voz, s.value); Voz.falar({ ja: 'こんにちは。この声で話します。', en: 'Hello! I will speak with this voice.', pt: 'Olá! Vou falar com esta voz.' }[s.dataset.voz], s.dataset.voz); });
  $('#pf-hora', c).onchange = e => { const h = e.target.value; if (!h) return; e.target.value = ''; lembrete(+h); }; $('#pf-teste', c).onclick = () => testeMic(); $('#pf-som', c).onclick = () => testeSom({ depois: aposSom }); $('#pf-nivel', c).onclick = () => Oficina.nivelar(); if (G.ProfIA) ProfIA.ligarAjustes(c);
}
// Arquivo de calendário com alarme diário: no iPhone abre direto em "Adicionar ao Calendário"
function lembrete(h) {
  const hh = String(h).padStart(2, '0');
  if (G.ProfNuvem && ProfNuvem.noClaude) { const d = Memoria.chaveDia().replace(/-/g, ''), t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FlashcardAPP//Professor//PT', 'BEGIN:VEVENT', 'UID:professor-' + hh + '@flashcardapp', 'DTSTAMP:' + d + 'T000000Z', 'DTSTART:' + d + 'T' + hh + '0000', 'DURATION:PT15M', 'RRULE:FREQ=DAILY', 'SUMMARY:Treino com o professor', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hora do treino', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'); if (!ProfNuvem.baixar('treino-diario.ics', new Blob([t], { type: 'text/calendar' }))) aviso('Aqui não dá para criar o lembrete.'); return; }
  perguntar('Lembrete diário às ' + h + ':00', `<p>Toque em <b>Abrir</b> e depois em <b>Adicionar</b>. O calendário avisa todo dia nesse horário.</p><p><a class="pf-bt forte" href="${new URL(`lembretes/${hh}h.ics`, Prof.PASTA)}" target="_blank" rel="noopener">Abrir</a></p>`, [['Fechar', 1]]);
}

/* ═══ navegação ═══ */
const ABAS = { hoje, praticar, jogos: c => Jogos.tela(c), progresso }; let aba = 'hoje';
function ir(a) {
  aba = a; Voz.cancelar(); if (G.CartaoFala) CartaoFala.fechar(); const ant = a === 'cartoes'; $$('#pf-nav button').forEach(b => b.classList.toggle('on', b.dataset.aba === a)); $('#pf-tela').style.display = ant ? 'none' : 'block'; document.body.classList.toggle('aba-cartoes', ant);
  if (ant) { showScreen('screen-library'); renderLibrary(); } else { ['screen-study', 'screen-games', 'screen-game'].forEach(i => document.getElementById(i).classList.remove('visible')); document.getElementById('screen-library').style.display = 'none'; ABAS[a]($('#pf-tela')); window.scrollTo(0, 0); }
  pendencia();
}
function atualizar() { if (aba !== 'cartoes') ABAS[aba]($('#pf-tela')); pendencia(); }
// Enquanto o treino do dia não sai, o app lembra em toda parte
function pendencia() { const f = Memoria.feito(Memoria.chaveDia()), b = $('#pf-nav [data-aba="hoje"]'); if (b) b.classList.toggle('pend', !f && !!cfg('pronto')); document.title = (f || !cfg('pronto') ? '' : '● ') + 'Flashcards — ウィリアム'; try { if (navigator.setAppBadge) f ? navigator.clearAppBadge() : navigator.setAppBadge(1); } catch (e) {} const av = $('#pf-cobra'); if (av) { av.style.display = !f && cfg('pronto') ? '' : 'none'; } }
function trocarLingua(l) { if (l === lang()) return; S().lang = l; Memoria.salvar(); marcarLingua(); if (aba === 'cartoes') { renderLibrary(); if (G.updateCloudStatus) updateCloudStatus(); } else ABAS[aba]($('#pf-tela')); }
function marcarLingua() { $$('#pf-lingua button').forEach(b => { b.classList.toggle('on', b.dataset.l === lang()); b.setAttribute('aria-pressed', b.dataset.l === lang()); }); document.body.dataset.lingua = lang(); }
function iniciar() {
  $$('#pf-nav button').forEach(b => b.onclick = () => ir(b.dataset.aba)); $$('#pf-lingua button').forEach(b => b.onclick = () => trocarLingua(b.dataset.l)); const cb = $('#pf-cobra'); if (cb) cb.onclick = () => ir('hoje');
  marcarLingua(); ir('hoje'); setTimeout(() => Prof.dicionario(lang()), 1500);
  // virou o dia com o app aberto: treino novo
  let dia = Memoria.chaveDia(); document.addEventListener('visibilitychange', () => { if (document.hidden) { Voz.cancelar(); return; } if (Memoria.chaveDia() !== dia && !Prof.T) { dia = Memoria.chaveDia(); atualizar(); } });
}
Object.assign(Prof, { ir, atualizar, daruma, passosSom, treinarTexto, montar, comecar, testeMic, testeSom, iniciar, treinoDoDia, situacao, lista });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})(window);
