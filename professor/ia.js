/* Professor com IA (Claude): conversa livre com correção, textos sob medida e "explique meu erro".
   Três caminhos: 1) app aberto dentro do Claude, sem chave; 2) chave de API sua, guardada só neste aparelho;
   3) nenhum dos dois: abre o Claude com o pedido pronto, para conversar por voz lá. */
(function (G) {
'use strict';
const { $, $$, esc, el, cfg, lang, curso, tokens, falavel, fraseHTML, frase, treinar, fechar, botoes, rotulo, vista, aviso, perguntar, IDIOMA, passou, painel, pintar } = Prof;
const M = l => Memoria.M(l), MODELOS = [['claude-haiku-5-5', 'rápido e barato'], ['claude-sonnet-5-6', 'melhor professor'], ['claude-opus-5-6', 'o mais capaz']];
let sample = null; const pronta = (async () => { try { if (G.claude && claude.use) sample = await claude.use('sample'); } catch (e) {} if (sample && Prof.atualizar) Prof.atualizar(); })();
const ligada = () => !!sample || !!cfg('chave');

/* ── pedido ── */
const ERROS = { 401: 'A chave de API não foi aceita. Confira em Progresso.', 403: 'Essa chave não tem acesso ao modelo escolhido.', 429: 'Muitos pedidos seguidos ou limite de gasto atingido. Espere um pouco.', 400: 'O pedido foi recusado. Se for falta de crédito, veja o saldo no console da Anthropic.', 529: 'O Claude está sobrecarregado agora. Tente em instantes.' };
async function pedir(sistema, msgs, max = 1200) {
  if (sample) try { return (await sample([{ role: 'user', content: sistema }, ...msgs], { modelTier: 'default', effort: 'low', cache: false })).text; } catch (e) { throw new Error({ not_granted: 'O Claude não foi autorizado nesta página. Recarregue e toque em Permitir.', sampling_disabled: 'O Claude não está disponível nesta conta.', rate_limited: 'Você chegou ao limite de uso por agora. Tente mais tarde.', session_expired: 'Entre de novo na sua conta do Claude.', refused: 'O Claude preferiu não responder a isso. Tente outra frase.' }[e && e.code] || 'O Claude não respondeu. Tente de novo.'); }
  // o modelo pensa antes de responder e isso conta no limite: folga no max_tokens e esforço baixo, para responder logo
  const chamar = extra => fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': cfg('chave'), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: cfg('modelo') || MODELOS[0][0], max_tokens: max + 3000, system: sistema, messages: msgs, ...extra }) });
  let r; try { r = await chamar({ output_config: { effort: 'low' } }); if (r.status === 400) r = await chamar({}); } catch (e) { throw new Error('Sem conexão com o Claude. Confira a internet.'); }
  if (!r.ok) throw new Error(ERROS[r.status] || 'O Claude devolveu o erro ' + r.status + '.');
  return ((await r.json()).content || []).filter(x => x.type === 'text').map(x => x.text).join('');
}
function lerJSON(t) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('Resposta fora do formato. Tente de novo.'); try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { throw new Error('Resposta fora do formato. Tente de novo.'); } }
const emJSON = async (s, m, max) => { try { return lerJSON(await pedir(s, m, max)); } catch (e) { if (!/formato/.test(e.message)) throw e; return lerJSON(await pedir(s + '\nResponda somente com o JSON, sem comentários.', m, max)); } };

/* ── perfil do aluno que o professor recebe ── */
const FORMATO = { ja: 'Japonês anotado: todo kanji leva a leitura em hiragana entre colchetes logo depois, e um espaço separa cada bloco (palavra com sua partícula). Exemplo: 私[わたし]は 学生[がくせい]です。 Nunca escreva kanji sem leitura nem romaji.', en: 'Inglês americano natural, sem marcação especial.' };
function perfil(l) {
  const m = M(l), C = curso(l), vistas = Object.keys(m.itens).map(id => frase(id, l)).filter(Boolean).slice(-14).map(f => falavel(f.j, l)), er = m.erros.slice(0, 5).map(e => frase(e.id, l)).filter(Boolean).map(f => falavel(f.j, l)), sons = Memoria.sonsFracos(l).slice(0, 3).map(x => (Dicas[x.id] || {}).t);
  return `Aluno: adulto brasileiro, estuda ${IDIOMA[l].nome} por conta própria. Está na lição ${Math.min(m.licao, C.licoes.length)} de ${C.licoes.length} (${l === 'ja' ? 'do zero ao N4' : 'do básico ao intermediário'}).${vistas.length ? ' Frases que já treinou: ' + vistas.join(' / ') + '.' : ''}${er.length ? ' Frases em que errou: ' + er.join(' / ') + '.' : ''}${sons.length ? ' Dificuldades de som: ' + sons.join(', ') + '.' : ''}`;
}
const sistemaConversa = (l, cena) => `Você é o professor particular de ${IDIOMA[l].nome} deste aluno. ${perfil(l)}
Cena: ${cena}
Regras: fale em ${IDIOMA[l].nome} simples, no nível dele, uma ou duas frases curtas por vez, e termine sempre com algo que o faça falar. Puxe palavras que ele já estudou. Se ele travar ou falar português, ajude e siga.
O que ele diz chega por reconhecimento de voz: ignore pontuação, maiúsculas e palavras de mesmo som escritas de outro jeito. Corrija só erro real (palavra, partícula, conjugação, ordem, algo que soe estranho), nunca invente erro.
${FORMATO[l]}
Responda SÓ com um JSON: {"correcao": null ou {"certo": "a frase dele corrigida", "traducao": "em português", "porque": "explicação curta em português"}, "fala": "sua próxima fala", "traducao": "tradução da sua fala em português"}`;

const CENAS = {
  ja: [['Conversa livre', 'conversa leve sobre o dia, gostos e planos dele'], ['Restaurante', 'você é o atendente de um restaurante no Japão e ele é o cliente'], ['Karaokê', 'vocês estão num karaokê escolhendo músicas; fale de gostos musicais sem citar letras'], ['Na rua', 'ele está perdido em Tóquio e pede informação; você é um morador'], ['Primeiro encontro', 'vocês acabaram de se conhecer numa festa da comunidade japonesa'], ['No trabalho', 'você é um colega japonês numa reunião rápida']],
  en: [['Conversa livre', 'conversa leve sobre o dia, gostos e planos dele'], ['Reunião', 'você é um cliente estrangeiro numa reunião sobre prazo e entrega de uma obra'], ['Aeroporto e hotel', 'você faz os atendentes: imigração, check-in e recepção'], ['Entrevista', 'você é o entrevistador de uma vaga; perguntas simples, uma por vez'], ['Restaurante', 'você é o garçom e ele é o cliente'], ['Ligação', 'você liga para ele para resolver um problema de um pedido']]
};
const pedidoClaude = l => `Quero praticar ${IDIOMA[l].nome} falando com você, por voz. Seja meu professor particular: fale em ${IDIOMA[l].nome} simples, uma ou duas frases por vez, e sempre me faça uma pergunta. Quando eu errar, me corrija na hora em português, em uma frase, e peça para eu repetir certo. ${perfil(l)} Comece agora, com um cumprimento e uma pergunta fácil.`;

/* ── tela ── */
function abrir(c) {
  const l = lang();
  c.innerHTML = `<button class="pf-volta">← Praticar</button><h1 class="pf-t">Conversar com o professor</h1>${ligada() ? `<p class="pf-sub">Escolha a cena. Fale à vontade: ele responde em ${IDIOMA[l].nome} e corrige em português.</p><div class="pf-lista">${CENAS[l].map(([t, s], i) => `<button data-c="${i}"><div><b>${esc(t)}</b><small>${esc(s.split(';')[0])}</small></div></button>`).join('')}</div><section class="pf-cartao"><h2>Texto sob medida</h2><p class="pf-sub">Peça um assunto e ele escreve um texto curto no seu nível, com perguntas.</p><form class="pf-digita" id="pf-tema"><input class="pf-campo" placeholder="viagem, futebol, uma obra…" maxlength="80"><button class="pf-bt forte">Criar</button></form></section>`
    : `<section class="pf-cartao"><h2>Pelo app do Claude, por voz</h2><p class="pf-sub">Abre o Claude com o pedido pronto: seu nível, suas frases e seus erros. É só enviar e ligar o modo de voz.</p><a class="pf-bt forte grande" id="pf-abre" target="_blank" rel="noopener" href="https://claude.ai/new?q=${encodeURIComponent(pedidoClaude(l))}">Abrir o Claude</a></section><section class="pf-cartao"><h2>Aqui dentro</h2><p class="pf-sub">Para conversar sem sair do app, cole uma chave de API da Anthropic em Progresso. O uso é cobrado à parte da sua assinatura, por mensagem.</p><button class="pf-bt" id="pf-chave">Configurar</button></section>`}
    <section class="pf-cartao"><h2>Ler um texto seu</h2><p class="pf-sub">Cole um texto curto em ${IDIOMA[l].nome} (uma notícia, uma mensagem, um trecho de música) e leia em voz alta com correção.</p><textarea class="pf-campo" id="pf-meu" rows="4" style="width:100%" lang="${l}"></textarea><button class="pf-bt" id="pf-lermeu" style="margin-top:10px">Ler em voz alta</button></section>`;
  $('.pf-volta', c).onclick = () => Prof.ir('praticar'); $$('[data-c]', c).forEach(b => b.onclick = () => conversar(...CENAS[l][+b.dataset.c]));
  const t = $('#pf-tema', c); if (t) t.onsubmit = e => { e.preventDefault(); criarTexto($('input', t).value.trim() || 'dia a dia'); };
  const a = $('#pf-abre', c); if (a) a.onclick = () => { try { navigator.clipboard.writeText(pedidoClaude(l)).then(() => aviso('Pedido copiado: se a caixa vier vazia, é só colar.'), () => {}); } catch (e) {} };
  const k = $('#pf-chave', c); if (k) k.onclick = () => { Prof.ir('progresso'); setTimeout(() => { const x = $('#pf-ia'); if (x) x.scrollIntoView({ behavior: 'smooth' }); }, 80); };
  $('#pf-lermeu', c).onclick = () => lerMeu($('#pf-meu', c).value.trim()); window.scrollTo(0, 0);
}
const esperando = t => `<div class="pf-audio"><div>${esc(t)}</div><small>alguns segundos</small></div>`;

/* ── conversa ── */
function conversar(nome, cena) {
  const l = lang(), hist = []; let turnos = 0; const acertos = [];
  treinar({ titulo: nome, solto: 1, l, aoSair: () => { if (acertos.length) aviso(`${acertos.length} ${acertos.length === 1 ? 'correção foi' : 'correções foram'} para a sua revisão.`); }, passos: [{ t: 'livre', abrir(c, d) {
    c.innerHTML = `${rotulo(nome)}${Prof.ferramentas(l)}<div class="pf-chat"></div>`; vista(c); const chat = $('.pf-chat', c), vivo = () => Prof.T && c.isConnected && chat.isConnected;
    const balao = (q, html, j) => { const b = el(`<div class="pf-balao ${q}">${html}</div>`); chat.append(b); $$('.pf-frase', b).forEach(f => { if (!f.dataset.j) f.dataset.j = j || ''; }); setTimeout(() => b.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60); return b; };
    async function professor(texto) {
      if (texto) hist.push({ role: 'user', content: texto }); else hist.push({ role: 'user', content: 'Comece a cena com a sua primeira fala. "correcao" deve ser null.' });
      d.innerHTML = '<div class="pf-status">O professor está pensando…</div>'; let r;
      try { r = await emJSON(sistemaConversa(l, cena), hist.slice(-1 - 14).filter((m, i, a) => i || m.role === 'user')); } catch (e) { hist.pop(); if (!vivo()) return; d.innerHTML = ''; botoes(d, [['Sair', fechar], ['Tentar de novo', () => professor(texto)]]); balao('a', `<p>${esc(e.message)}</p>`); return; }
      if (!vivo()) return; hist.push({ role: 'assistant', content: JSON.stringify(r) });
      if (r.correcao && r.correcao.certo && turnos) correcao(r.correcao);
      balao('a', `${fraseHTML({ j: String(r.fala || '') }, l)}<div class="pf-pt trad">${esc(r.traducao || '')}</div>`, String(r.fala || '')); minhaVez(r); await Voz.falar(falavel(String(r.fala || ''), l), l);
    }
    function correcao(k) {
      const j = String(k.certo), b = balao('a', `<div class="pf-dica" style="margin:0"><b>Correção</b>${fraseHTML({ j }, l)}<div class="pf-pt trad">${esc(k.traducao || '')}</div><p>${esc(k.porque || '')}</p><button class="pf-ex" data-rep>🎤 Repetir certo</button><div class="pf-saida"></div></div>`, j);
      const id = 'x:' + Date.now(); (M(l).extras = M(l).extras || {})[id] = { j, p: String(k.traducao || k.porque || ''), n: String(k.porque || '') }; Memoria.registrar(id, 1, l); acertos.push(id);
      $('[data-rep]', b).onclick = () => { d.innerHTML = ''; const m = Prof.doca(d, { l, alvos: [j], silencio: 1400, teto: 12000, ouvir: () => Voz.falar(falavel(j, l), l), devagar: () => Voz.falar(falavel(j, l), l, { vel: .6 }), pronto(r) { m.fechar(); Prof.contabilizar(l, null, r); pintar(b, r, l); $('.pf-saida', b).innerHTML = painel(r, l, true); Voz.bip(passou(r.nota) ? 'certo' : 'quase'); if (passou(r.nota)) Memoria.registrar(id, 2, l); botoes(d, [['🎤 De novo', () => $('[data-rep]', b).onclick()], ['Continuar a conversa', () => minhaVez()]]); } }); Prof.usarMicro(m); m.escutar(); };
    }
    function minhaVez() {
      d.innerHTML = ''; const m = Prof.doca(d, { l, livre: true, silencio: 1800, teto: 25000, longo: true, ouvir: () => { const u = [...hist].reverse().find(x => x.role === 'assistant'); if (u) Voz.falar(falavel(String(lerJSON(u.content).fala || ''), l), l, { vel: .8 }); }, pronto(r) { m.fechar(); turnos++; Prof.T.falas++; Memoria.marcar({ fala: 1 }, l); balao('b', `<div class="pf-frase ${l}"><span class="tx">${esc(r.texto)}</span></div>`); const dup = r.alts.slice(1, 3).join(' | '); professor(r.texto + (dup ? `\n(o reconhecedor também cogitou: ${dup})` : '')); } });
      Prof.usarMicro(m); const b = el('<button class="pf-link">Encerrar</button>'); b.onclick = fechar; d.append(b);
    }
    professor();
  } }] });
}

/* ── textos ── */
async function criarTexto(tema) {
  const l = lang(), sis = `Você escreve textos de leitura para este aluno de ${IDIOMA[l].nome}. ${perfil(l)}\n${FORMATO[l]}\nResponda SÓ com um JSON: {"t": "título em português", "j": "título em ${IDIOMA[l].nome}", "f": [{"j": "frase", "p": "tradução em português"}] com 5 a 7 frases curtas que contem uma pequena história, "q": [["pergunta de interpretação em português", "resposta certa", "errada", "errada"]] com 2 perguntas, "fala": {"j": "pergunta sobre o texto em ${IDIOMA[l].nome}", "p": "tradução", "a": ["resposta curta esperada", "outra forma aceita"]}}`;
  treinar({ titulo: 'Texto sob medida', solto: 1, l, passos: [{ t: 'livre', abrir(c, d) { c.innerHTML = rotulo('Texto sob medida') + esperando('Escrevendo sobre ' + tema + '…'); emJSON(sis, [{ role: 'user', content: 'Tema: ' + tema }], 2000).then(X => { if (!Prof.T || !c.isConnected) return; if (!Array.isArray(X.f) || !X.f.length) throw new Error('O texto veio incompleto. Tente de novo.'); treinar({ titulo: X.t || 'Texto', l, passos: [{ t: 'texto', x: X }, ...(X.q || []).filter(q => q.length === 4).map(q => ({ t: 'pergunta', q })), ...(X.fala && X.fala.a ? [{ t: 'responder', fala: X.fala }] : [])] }); }).catch(e => { if (c.isConnected) { c.innerHTML = `<p class="pf-sub">${esc(e.message)}</p>`; botoes(d, [['Fechar', fechar]]); } }); } }] });
}
async function lerMeu(t) {
  const l = lang(); if (t.length < 2) return aviso('Cole o texto primeiro.'); if (t.length > 1500) return aviso('Texto longo demais. Use até uns 1.500 caracteres.');
  const frases = (t.match(l === 'ja' ? /[^。！？!?\n]+[。！？!?]*/g : /(?:\b(?:Mr|Mrs|Ms|Dr|St)\.|[^.!?\n]|\.(?=\d))+[.!?]*/g) || []).map(x => x.trim()).filter(Boolean).slice(0, 24);
  if (l === 'en') return treinar({ titulo: 'Meu texto', passos: [{ t: 'texto', x: { t: 'Meu texto', f: frases.map(j => ({ j, p: '' })) } }] });
  await Prof.dicionario('ja');
  if (ligada()) { treinar({ titulo: 'Meu texto', solto: 1, l, passos: [{ t: 'livre', abrir(c, d) { c.innerHTML = rotulo('Meu texto') + esperando('Colocando as leituras…'); emJSON(`${FORMATO.ja}\nAnote o texto do aluno, sem mudar nenhuma palavra. Responda SÓ com um JSON: {"f": [{"j": "frase anotada", "p": "tradução em português"}]}, uma entrada por linha recebida.`, [{ role: 'user', content: frases.join('\n') }], 4000).then(X => { if (Prof.T && c.isConnected) treinar({ titulo: 'Meu texto', l, passos: [{ t: 'texto', x: { t: 'Meu texto', f: X.f } }] }); }).catch(e => { if (c.isConnected) { c.innerHTML = `<p class="pf-sub">${esc(e.message)}</p>`; botoes(d, [['Fechar', fechar]]); } }); } }] }); return; }
  aviso('Leituras automáticas: um ou outro kanji pode sair errado.', 3500); treinar({ titulo: 'Meu texto', passos: [{ t: 'texto', x: { t: 'Meu texto', f: frases.map(j => ({ j: Avaliar.anotar(j), p: '' })) } }] });
}
document.addEventListener('click', async e => { const b = e.target.closest('[data-explica]'); if (!b) return; const x = JSON.parse(b.dataset.explica), o = el('<p class="pf-explica">O professor está olhando…</p>'); b.replaceWith(o);
  try { o.textContent = (await pedir(`Você é professor de ${IDIOMA[x.l].nome} de um brasileiro. Explique em português, em até três frases simples, a diferença entre o que ele devia dizer e o que o reconhecedor de voz ouviu, e como posicionar a boca ou o ritmo para acertar. Sem markdown.`, [{ role: 'user', content: `Devia dizer: ${x.certo}\nO reconhecedor ouviu: ${x.ouvi}` }], 400)).trim(); } catch (er) { o.textContent = er.message; } });

/* ── ajustes ── */
function ajustes() {
  if (sample) return '<section class="pf-cartao" id="pf-ia"><h2>Professor com IA</h2><p class="pf-sub">Ligado pela sua conta do Claude. Não precisa de chave.</p></section>';
  return `<section class="pf-cartao" id="pf-ia"><h2>Professor com IA</h2><p class="pf-sub">Opcional. Cole uma chave de API da Anthropic para conversar com o professor aqui dentro. Ela fica só neste aparelho e não vai no backup. Defina um limite de gasto no console antes de usar.</p><label class="pf-op2">Chave de API<input type="password" id="pf-k" autocomplete="off" placeholder="${cfg('chave') ? 'guardada neste aparelho' : 'sk-ant-…'}"></label><label class="pf-op2">Modelo<select id="pf-m">${MODELOS.map(([v, t]) => `<option value="${v}" ${(cfg('modelo') || MODELOS[0][0]) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><div class="pf-bts"><button class="pf-bt" id="pf-ksai">Apagar chave</button><button class="pf-bt forte" id="pf-kok">Guardar e testar</button></div></section>`;
}
function ligarAjustes(c) {
  const ok = $('#pf-kok', c); if (!ok) return; $('#pf-m', c).onchange = e => cfg('modelo', e.target.value);
  ok.onclick = async () => { const v = $('#pf-k', c).value.trim(); if (v) cfg('chave', v); if (!cfg('chave')) return aviso('Cole a chave primeiro.'); ok.textContent = 'Testando…'; try { await pedir('Responda só: ok', [{ role: 'user', content: 'teste' }], 10); aviso('Funcionou. O professor está pronto.'); } catch (e) { perguntar('Não deu certo', esc(e.message)); } Prof.atualizar(); };
  $('#pf-ksai', c).onclick = () => { delete Memoria.S.cfg.chave; Memoria.salvar(); aviso('Chave apagada deste aparelho.'); Prof.atualizar(); };
}
G.ProfIA = { abrir, ligada, ajustes, ligarAjustes, pronta, conversar, criarTexto, lerMeu };
})(window);
