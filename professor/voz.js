/* Voz: o app falar (síntese) e ouvir (reconhecimento), com as particularidades do iPhone.
   - Safari no iOS quase nunca marca o resultado como final: fecho quando o texto para de mudar.
   - iOS 26/27 (WebKit bug 321436): o reconhecedor fica "surdo" depois da 1ª sessão. O que funciona:
     o app falar algo curto antes de CADA sessão, abrir uma instância nova logo após a fala e não cortar a sessão.
   - Tocar <audio>/<video> pode deixar o reconhecedor surdo: gravações tocam por WebAudio, e o <audio> mudo do
     jeito 'midia' só entra se a pessoa não me ouvir no teste de som. */
(function (G) {
'use strict';
const ua = navigator.userAgent;
const iOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const Rec = G.SpeechRecognition || G.webkitSpeechRecognition || null;
const synth = G.speechSynthesis || null;
const LANG = { ja: 'ja-JP', en: 'en-US', pt: 'pt-BR' };
const espera = ms => new Promise(r => setTimeout(r, ms));

/* ── falar ── */
let vozes = [];
function lerVozes() { if (synth) vozes = synth.getVoices(); }
if (synth) { lerVozes(); synth.addEventListener && synth.addEventListener('voiceschanged', lerVozes); }
// Prefere a voz natural do aparelho; evita as "de brincadeira" do iOS (Eddy, Flo, Grandma…)
const RUINS = /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|bells|zarvox|trinoids|whisper|albert|bad news|good news|jester|superstar|bubbles|boing|cellos|organ|wobble|fred|junior|ralph|kathy/i;
function voz(lang) {
  const L = LANG[lang] || lang, pref = G.Prof && Prof.cfg && Prof.cfg('voz-' + lang);
  if (!vozes.length) lerVozes();
  const c = vozes.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang) && !RUINS.test(v.name));
  const nota = v => (v.name === pref ? 100 : 0) + (/premium|enhanced|aprimorad|natural/i.test(v.name) ? 20 : 0) + (v.lang.replace('_', '-') === L ? 10 : 0) + (/kyoko|samantha|luciana|google/i.test(v.name) ? 8 : /otoya|ava|daniel|joana/i.test(v.name) ? 5 : 0) + (v.localService ? 1 : 0);
  return c.sort((a, b) => nota(b) - nota(a))[0] || null;
}
const vozesDe = lang => { lerVozes(); return vozes.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang) && !RUINS.test(v.name)); };

/* Regras do Safari para a voz sair:
   1. a primeira fala da página tem que acontecer na hora do toque, sem esperar nada antes;
   2. cancelar e falar no mesmo instante perde a fala nova sem avisar, e o Safari segue dizendo que está falando:
      só cancelo se houver algo na fila, e aí espero um pouco. Evito também cortar uma fala que ainda nem começou
      (a primeira demora a carregar) e nunca uso fala vazia para "acordar" a voz;
   3. a língua da fala tem que ser a da voz escolhida;
   4. no modo silencioso o iPhone corta a voz da página. O jeito 'midia' passa por cima, mas pode atrapalhar o
      microfone: só uso se a pessoa não me ouvir do jeito normal. */
let falando = 0, ultimoCorte = -1e9, mudas = 0, avisa = false, sopro = null, nova = null;      // avisa: este navegador conta quando começa a falar; sopro: a sílaba muda do primeiro toque; nova: a fala que ainda vai começar
const registro = [], ganchos = { aoTocar: null, aoFalhar: null };
const SAFARI = iOS || /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua), FOLGA = SAFARI ? 180 : 40;
const ocupada = () => synth.speaking || synth.pending;
function cortar() { nova = null; if (synth && !sopro && ocupada()) { synth.cancel(); ultimoCorte = performance.now(); } }
function calar() { falando++; cortar(); }
const jeitoDaVoz = () => (G.Prof && Prof.cfg && Prof.cfg('som')) || 'normal';      // o que funcionou no teste de som

const sessaoAudio = tipo => { try { if (navigator.audioSession && navigator.audioSession.type !== tipo) navigator.audioSession.type = tipo; } catch (e) {} };
// Sessão "playback" mais meio décimo de segundo de silêncio num <audio>: o iPhone passa a tratar a fala como mídia
let mudo = null;
function wavMudo() {
  const n = 400, b = new DataView(new ArrayBuffer(44 + n)), txt = (p, t) => { for (let k = 0; k < t.length; k++) b.setUint8(p + k, t.charCodeAt(k)); };
  txt(0, 'RIFF'); b.setUint32(4, 36 + n, true); txt(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); txt(36, 'data'); b.setUint32(40, n, true);
  for (let k = 0; k < n; k++) b.setUint8(44 + k, 128); return new Blob([b.buffer], { type: 'audio/wav' });
}
function abrirMidia() {
  if (!iOS) return; sessaoAudio('playback');
  try { if (!mudo) { mudo = new Audio(URL.createObjectURL(wavMudo())); mudo.setAttribute('playsinline', ''); } try { mudo.currentTime = 0; } catch (e) {} const p = mudo.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
function fecharMidia() { if (!iOS) return; try { if (mudo) mudo.pause(); } catch (e) {} sessaoAudio('auto'); }      // em "playback" o microfone só recebe silêncio

/* No iOS, cortar uma sessão de escuta pode deixar as próximas surdas. Antes de falar ou de ouvir de novo,
   espero a sessão acabar sozinha por um tempo; se mesmo assim ficar surdo, passo a esperar mais. */
const paciencia = () => (G.Prof && Prof.cfg && Prof.cfg('paciencia')) || 1500;
function maisPaciencia() { if (G.Prof && Prof.cfg) Prof.cfg('paciencia', Math.min(8000, paciencia() * 2)); }
// Promessa que termina quando a fala termina: true se foi até o fim
function falar(texto, lang, o = {}) {
  if (!synth || !texto) return Promise.resolve(false);
  // tocou de novo na mesma frase antes de ela começar: deixa a primeira sair, em vez de recomeçar
  const chave = [texto, lang, o.vel || 1, o.jeito || ''].join('|'); if (nova && nova.chave === chave && nova.eu === falando && !nova.saiu && performance.now() - nova.t < 2000) return nova.p;
  const n = { chave, eu: falando + 1, t: performance.now(), saiu: false }, p = n.p = comecarFala(texto, lang, o, n); if (ganchos.aoTocar && !o.jeito && G.event && G.event.type === 'click') ganchos.aoTocar(p); return p;
}
function comecarFala(texto, lang, o, n) {
  const eu = ++falando; if (sopro) { nova = n; return sopro.then(() => { if (eu !== falando) return false; falando--; return comecarFala(texto, lang, o, n); }); }
  cortar(); nova = n; const falta = FOLGA - (performance.now() - ultimoCorte), escutando = iOS && atual && !atual.acabou;
  if (falta <= 0 && !escutando) return dizer(texto, lang, o, eu, n);      // fila livre: fala já, ainda dentro do toque
  return (async () => { if (falta > 0) await espera(falta); if (escutando) await encerrar(atual, paciencia()); return eu === falando ? dizer(texto, lang, o, eu, n) : false; })();
}
function dizer(texto, lang, o, eu, n, segunda) {
  return new Promise(ok => {
    const jeito = segunda ? 'semvoz' : o.jeito || jeitoDaVoz(), v = jeito === 'semvoz' ? null : voz(lang), u = new SpeechSynthesisUtterance(texto), t0 = performance.now(), ms = () => Math.round(performance.now() - t0);
    G.__vozViva = u;      // referência viva: o Safari descarta o objeto no meio da fala e perde os avisos
    if (v) u.voice = v; u.lang = v ? v.lang.replace('_', '-') : LANG[lang] || lang; u.rate = (o.vel || 1) * (iOS ? .92 : .95); u.volume = 1; u.pitch = 1;
    const reg = { jeito, voz: v ? v.name : '', letras: texto.length, comecou: null, acabou: null, erro: '' }; registro.push(reg); if (registro.length > 12) registro.shift();
    let fim = false; const acaba = r => { if (fim) return; fim = true; clearTimeout(teto); clearTimeout(vigia); ok(r && eu === falando); };
    const vivo = () => { avisa = n.saiu = true; mudas = 0; if (reg.comecou == null) reg.comecou = ms(); };
    // Travou ou deu erro antes de sair som: limpa e tenta mais uma vez, com a voz padrão do aparelho
    const denovo = async () => { if (fim) return; if (segunda) { mudas++; acaba(false); if (ganchos.aoFalhar) ganchos.aoFalhar(); return; } fim = true; clearTimeout(teto); clearTimeout(vigia); synth.cancel(); await espera(FOLGA + 80); ok(eu === falando ? await dizer(texto, lang, o, eu, n, true) : false); };
    u.onstart = () => { vivo(); if (o.comeca && eu === falando) o.comeca(); }; u.onend = () => { vivo(); reg.acabou = ms(); acaba(true); };
    u.onboundary = e => { vivo(); if (o.palavra && eu === falando) o.palavra(e.charIndex || 0); };
    u.onerror = e => { reg.erro = (e && e.error) || 'erro'; if (eu === falando && reg.comecou == null && !/cancel|interrup|not-allowed/.test(reg.erro)) denovo(); else acaba(false); };
    // no iOS o aviso de fim às vezes não vem
    const teto = setTimeout(() => acaba(true), 1800 + texto.length * (lang === 'ja' ? 330 : 130) / (o.vel || 1));
    // só desconfio do silêncio se este navegador costuma avisar que começou; senão cortaria uma fala que está saindo
    const vigia = setTimeout(() => { if (avisa && reg.comecou == null && eu === falando) denovo(); }, 2500);
    if (jeito === 'midia') abrirMidia(); synth.speak(u); if (synth.paused) synth.resume();
  });
}

/* ── ouvir ── */
let atual = null, surdas = 0;
const DEIXA = { ja: 'どうぞ', en: 'Go!' };           // a "deixa" falada que destrava o microfone do iPhone
function motivoErro(e) {
  return { 'not-allowed': 'permissao', 'service-not-allowed': 'servico', 'audio-capture': 'sem-mic', network: 'rede', 'no-speech': 'silencio', aborted: 'cancelado', 'language-not-supported': 'lingua' }[e] || 'erro';
}
// Encerra a sessão anterior. No iOS tenta deixar acabar sozinha antes de cortar.
async function encerrar(s, paciencia) {
  if (!s || s.acabou) return;
  s.ignorar = true;
  const fim = Promise.race([s.fim, espera(paciencia)]);
  await fim; if (s.acabou) return;
  s.cortada = true; try { s.rec.stop(); } catch (e) {} await Promise.race([s.fim, espera(900)]);
  if (!s.acabou) { try { s.rec.abort(); } catch (e) {} await Promise.race([s.fim, espera(400)]); s.acabou = true; }
}
/* o: {lang, parcial(texto), abriu(), silencio(ms), teto(ms), longo} → {ok, alts:[…], motivo} */
async function ouvir(o) {
  if (!Rec) return { ok: false, motivo: 'sem-suporte' };
  const eu = {}; ouvir.vez = eu;
  const antes = atual; await encerrar(atual, iOS ? paciencia() : 0);
  if (iOS) fecharMidia();
  if (iOS && mudas < 2) { await falar(o.deixa || DEIXA[o.lang] || 'ok', o.lang, { vel: 1.15, jeito: jeitoDaVoz() === 'semvoz' ? 'semvoz' : 'normal' }); await espera(120); }
  else if (synth && synth.speaking) { calar(); await espera(150); }
  if (ouvir.vez !== eu) return { ok: false, motivo: 'cancelado' };
  return new Promise(resolver => {
    const rec = new Rec(), s = { rec, acabou: false, ignorar: false }; atual = s;
    s.fim = new Promise(r => { s.marcaFim = r; });
    rec.lang = LANG[o.lang] || o.lang; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = !iOS && !!o.longo;
    let alts = [], ultimo = '', feito = false, tSil = null, tTeto = null, ouviuAlgo = false, erro = '';
    const responde = r => { if (feito) return; feito = true; if (iOS && !r.ok && !ouviuAlgo && antes && antes.cortada && r.motivo !== 'cancelado') maisPaciencia(); clearTimeout(tSil); clearTimeout(tTeto); eu.parar = null; if (!s.ignorar || r.motivo === 'cancelado') resolver(r); else resolver({ ok: false, motivo: 'cancelado' }); };
    const pronto = () => { if (feito) return; surdas = 0; responde({ ok: true, alts, motivo: 'ok' }); if (!iOS) { try { rec.stop(); } catch (e) {} } };
    const armar = ms => { clearTimeout(tSil); tSil = setTimeout(pronto, ms); };
    eu.parar = () => { if (alts.length) pronto(); else { responde({ ok: false, motivo: 'cancelado' }); encerrar(s, 0); } };
    rec.onstart = () => { o.abriu && setTimeout(() => !feito && o.abriu(), iOS ? 250 : 0); };
    rec.onspeechstart = () => { ouviuAlgo = true; };
    rec.onresult = ev => {
      if (feito || s.ignorar) return; ouviuAlgo = true;
      // junta todos os trechos (no Chrome vêm em pedaços; no iOS vem um só que cresce)
      const n = Math.max(...Array.from(ev.results, r => r.length)), novo = []; let tudoFinal = true;
      for (let a = 0; a < Math.min(n, 5); a++) { let t = ''; for (let i = 0; i < ev.results.length; i++) { const r = ev.results[i]; t += (o.lang === 'en' && t ? ' ' : '') + (r[a] || r[0]).transcript.trim(); if (!r.isFinal) tudoFinal = false; } if (t && !novo.includes(t)) novo.push(t); }
      // Android/Chrome: resultado final vazio depois do parcial não apaga o que já veio
      if (novo.length) alts = novo; const t = alts[0] || '';
      if (t !== ultimo) { ultimo = t; o.parcial && o.parcial(t); }
      armar(tudoFinal && !o.longo ? 250 : (o.silencio || 1300));
    };
    rec.onerror = ev => { erro = motivoErro(ev.error); if (erro !== 'cancelado' && erro !== 'silencio') { responde({ ok: false, motivo: erro }); } };
    rec.onend = () => { s.acabou = true; s.marcaFim(); if (feito) return; if (alts.length) return pronto(); surdas++; responde({ ok: false, motivo: surdas >= 2 && !ouviuAlgo ? 'surdo' : (erro || 'silencio') }); };
    tTeto = setTimeout(() => { if (feito) return; if (alts.length) return pronto(); surdas++; responde({ ok: false, motivo: surdas >= 2 && !ouviuAlgo ? 'surdo' : 'silencio' }); if (!iOS) { try { rec.stop(); } catch (e) {} } }, o.teto || 9000);
    try { rec.start(); } catch (e) { s.acabou = true; s.marcaFim(); responde({ ok: false, motivo: 'erro' }); }
  });
}
function pararDeOuvir() { if (ouvir.vez && ouvir.vez.parar) ouvir.vez.parar(); }
function cancelar() { const v = ouvir.vez; ouvir.vez = null; if (v && v.parar) { const s = atual; if (s) s.ignorar = true; v.parar(); } calar(); }

/* ── gravar e tocar a própria voz (WebAudio, sem <audio>) ── */
let ctx = null; const audio = () => (ctx = ctx || new (G.AudioContext || G.webkitAudioContext)());
async function gravar(ms, nivel) {
  const fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const c = audio(); if (c.state !== 'running') await c.resume();
  const src = c.createMediaStreamSource(fluxo), no = c.createScriptProcessor(4096, 1, 1), partes = []; let parar;
  const fim = new Promise(r => { parar = r; });
  no.onaudioprocess = e => { const d = e.inputBuffer.getChannelData(0); partes.push(new Float32Array(d)); if (nivel) { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); nivel(m); } };
  const mudo = c.createGain(); mudo.gain.value = 0; src.connect(no); no.connect(mudo); mudo.connect(c.destination);
  const t = setTimeout(parar, ms || 8000);
  const ctl = { parar: () => { clearTimeout(t); parar(); } };
  ctl.pronto = fim.then(() => { no.disconnect(); src.disconnect(); fluxo.getTracks().forEach(x => x.stop()); const n = partes.reduce((a, p) => a + p.length, 0), o = new Float32Array(n); let i = 0; partes.forEach(p => { o.set(p, i); i += p.length; }); return { dados: o, taxa: c.sampleRate }; });
  return ctl;
}
function tocar(g, vel) { return new Promise(ok => { const c = audio(), b = c.createBuffer(1, Math.max(1, g.dados.length), g.taxa); b.getChannelData(0).set(g.dados); const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = vel || 1; s.connect(c.destination); s.onended = ok; s.start(); }); }
// Efeito curto (acerto/erro) sintetizado
function bip(tipo) {
  try { const c = audio(); if (c.state !== 'running') c.resume(); const t = c.currentTime, notas = { certo: [660, 880], quase: [520, 580], errado: [240, 200], fim: [523, 659, 784, 1046], abre: [740] }[tipo] || [500];
    notas.forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.type = 'sine'; const a = t + i * .1; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.12, a + .015); g.gain.exponentialRampToValueAtTime(.001, a + .16); o.connect(g); g.connect(c.destination); o.start(a); o.stop(a + .18); }); } catch (e) {}
}

/* Primeiro toque: libera os efeitos sonoros e, se ele mesmo não fez o app falar, diz uma sílaba sem volume,
   porque o Safari só aceita falas automáticas depois de uma dita durante um toque. Roda depois do botão tocado. */
function destravar() {
  removeEventListener('click', destravar); try { const c = audio(); if (c.state !== 'running') c.resume(); } catch (e) {}
  if (!iOS || !synth || registro.length || ocupada()) return;
  const l = G.Prof && Prof.lang ? Prof.lang() : 'ja', u = new SpeechSynthesisUtterance(l === 'ja' ? 'あ' : 'a'), v = voz(l); if (v) u.voice = v; u.lang = v ? v.lang.replace('_', '-') : LANG[l]; u.volume = 0; u.rate = 1.6; G.__vozMuda = u;
  sopro = new Promise(r => { u.onend = u.onerror = r; setTimeout(r, 1500); }).then(() => { sopro = null; }); synth.speak(u);      // ninguém corta: a próxima fala espera ela acabar
  if (!ocupada()) sopro = null;      // o navegador recusou: não há o que esperar
}
addEventListener('click', destravar);
// Sair do app no meio de uma fala deixa o sintetizador preso: calo ao sair e solto ao voltar
document.addEventListener('visibilitychange', () => { if (!synth) return; if (document.hidden) calar(); else if (synth.paused) synth.resume(); });

G.Voz = { audio, iOS, temMic: !!Rec, temVoz: !!synth, falar, calar, ouvir, pararDeOuvir, cancelar, gravar, tocar, bip, vozesDe, voz, espera, registro, ganchos, zerarSurdez: () => { surdas = 0; }, zerarMudez: () => { mudas = 0; } };
})(window);
