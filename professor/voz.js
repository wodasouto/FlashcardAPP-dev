/* Voz: o app falar (síntese) e ouvir (reconhecimento), com as particularidades do iPhone.
   - Safari no iOS quase nunca marca o resultado como final: fecho quando o texto para de mudar.
   - iOS 26/27 (WebKit bug 321436): o reconhecedor fica "surdo" depois da 1ª sessão. O que funciona:
     o app falar algo curto antes de CADA sessão, abrir uma instância nova logo após a fala e não cortar a sessão.
   - Nada de <audio>/<video> no app: tocar mídia deixa o reconhecedor surdo. Gravações tocam por WebAudio. */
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
  const nota = v => (v.name === pref ? 100 : 0) + (/premium|enhanced|aprimorad|natural|siri/i.test(v.name) ? 20 : 0) + (v.lang.replace('_', '-') === L ? 10 : 0) + (/kyoko|o-ren|otoya|samantha|ava|luciana|google/i.test(v.name) ? 5 : 0) + (v.localService ? 1 : 0);
  return c.sort((a, b) => nota(b) - nota(a))[0] || null;
}
const vozesDe = lang => { lerVozes(); return vozes.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang) && !RUINS.test(v.name)); };

let falando = 0;
function calar() { falando++; if (synth && (synth.speaking || synth.pending)) synth.cancel(); }
/* No iOS, cortar uma sessão de escuta pode deixar as próximas surdas. Antes de falar ou de ouvir de novo,
   espero a sessão acabar sozinha por um tempo; se mesmo assim ficar surdo, passo a esperar mais. */
const paciencia = () => (G.Prof && Prof.cfg && Prof.cfg('paciencia')) || 1500;
function maisPaciencia() { if (G.Prof && Prof.cfg) Prof.cfg('paciencia', Math.min(8000, paciencia() * 2)); }
// Promessa que termina quando a fala termina (com rede de segurança: no iOS o "end" às vezes não vem)
async function falar(texto, lang, o = {}) {
  if (!synth || !texto) return false;
  calar(); const eu = ++falando;
  if (iOS && atual && !atual.acabou) { await encerrar(atual, paciencia()); if (eu !== falando) return false; }
  return new Promise(ok => {
    const u = new SpeechSynthesisUtterance(texto); G.__vozViva = u;      // referência viva: o Safari coleta o objeto e perde o evento
    const v = voz(lang); if (v) u.voice = v; u.lang = LANG[lang] || lang; u.rate = (o.vel || 1) * (iOS ? .92 : .95); u.volume = o.volume == null ? 1 : o.volume; u.pitch = 1;
    let fim = false; const acaba = r => { if (fim) return; fim = true; clearTimeout(t); ok(r && eu === falando); };
    if (o.comeca) u.onstart = () => { if (eu === falando) o.comeca(); };
    u.onend = () => acaba(true); u.onerror = () => acaba(false);
    const t = setTimeout(() => acaba(true), 1800 + texto.length * (lang === 'ja' ? 330 : 130) / (o.vel || 1));
    if (o.palavra) u.onboundary = e => { if (eu === falando) o.palavra(e.charIndex || 0); };
    synth.speak(u); if (synth.paused) synth.resume();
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
  if (iOS) { await falar(o.deixa || DEIXA[o.lang] || 'ok', o.lang, { vel: 1.15 }); await espera(120); }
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

// O iPhone só fala e toca som depois de um toque: o primeiro toque em qualquer lugar destrava os dois
function destravar() { removeEventListener('click', destravar, true); try { const c = audio(); if (c.state !== 'running') c.resume(); } catch (e) {} if (iOS && synth && !synth.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; G.__vozViva = u; synth.speak(u); } }
addEventListener('click', destravar, true);

G.Voz = { iOS, temMic: !!Rec, temVoz: !!synth, falar, calar, ouvir, pararDeOuvir, cancelar, gravar, tocar, bip, vozesDe, voz, espera, zerarSurdez: () => { surdas = 0; } };
})(window);
