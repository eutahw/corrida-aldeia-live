'use strict';
/* Corrida na Aldeia — runner 3D leve pra live do TikTok.
 * Personagem: imagem substituível em img/personagem.png (é só trocar o
 * arquivo pela arte nova que o Tahw mandar, mantendo o nome).
 * Percurso alterna estrada de terra da aldeia e mata fechada.
 */
const $ = (id) => document.getElementById(id);
const els = {};
['game','distance','timer','seeds','lives','record','status','status-text','chaos-fill','chaos-pct',
 'effects-list','queue-list','effects-count','banner','toast','start-screen','end-screen','end-title','likes-fill','likes-count',
 'end-stats','hero-villain','test-panel','test-help','test-harm','account','dark',
 'shield-badge','shield-time','bow-badge','bow-time','gift-ticker','gift-ticker-track','rules','sound-toggle',
 'rescue','rescue-count','pause-btn','pause-screen','resume-btn'
].forEach((id) => { els[id] = $(id); });

// ------------------------------------------------------------- presentes
// help=true ajuda, false atrapalha. dur = segundos ocupando 1 dos 3 slots.
const GIFTS = {
  gg:           { name:'GG', coins:1, help:false, dur:8, img:'img/gg.png', desc:'preguiça pendurada joga pedras na sua faixa por 8s', weight:15 },
  candy_cane:   { name:'Bengala Doce', coins:1, help:true, dur:7, emoji:'🍬', desc:'escudo contra tropeço por 7s', weight:10 },
  perfume:      { name:'Perfume', coins:20, help:true, dur:6, emoji:'🌸', desc:'fôlego: velocidade extra sem tropeçar', weight:20 },
  capybara:     { name:'Capivara', coins:30, help:true, dur:10, img:'img/capybara.png', desc:'monta na capivara por 10s: ela derruba tudo', weight:60 },
  heart_me:     { name:'Heart Me', coins:1, help:true, dur:5, emoji:'💗', desc:'lontra traz vida extra e ímã de mangas por 5s · salva no resgate', weight:50 },
  rose:         { name:'Rosa', coins:1, help:false, dur:5, img:'img/rose.png', desc:'macaco joga cascas de banana na pista', weight:15 },
  love_you:     { name:'Amo você', coins:1, help:false, dur:5, emoji:'💕', desc:'pista escorregadia por 5s', weight:10 },
  heart_hands:  { name:'Mãos fazendo coração', coins:5, help:false, dur:11, emoji:'🫶', desc:'câmera em primeira pessoa por 11s', weight:25 },
  fireworks:    { name:'Fogos de Artifício', coins:5, help:false, dur:2, emoji:'🎆', desc:'explosão de fogos te empurra 500m pra trás', weight:15 },
  mini_dino:    { name:'Mini Dino', coins:10, help:false, dur:10, img:'img/mini_dino.png', desc:'dino com nome/foto corre na frente comendo suas mangas por 10s', weight:30 },
  hood:         { name:'Capuz do Bem', coins:10, help:false, dur:9, emoji:'🌋', desc:'o chão vira lava por 9s: pula de pedra em pedra!', weight:35 },
  donut:        { name:'Donut', coins:30, help:false, dur:10, img:'img/donut.png', desc:'lama escorregadia na pista', weight:30 },
  mustache:     { name:'Chapéu e Bigode', coins:99, help:false, dur:12, img:'img/mustache.png', desc:'furacão empurra de faixa', weight:50 },
  super_gg:     { name:'Super GG', coins:100, help:false, dur:15, emoji:'🏹', desc:'arco e flecha: toque pra acertar obstáculos', weight:60 },
  coconut_tree: { name:'Coqueiro', coins:199, help:false, dur:15, img:'img/coconut_tree.png', desc:'terremoto: a tela treme por 15s', weight:70 },
  piranhas:     { name:'Corgi', coins:299, help:false, dur:5, img:'img/corgi.png', desc:'nave do corgi te leva de volta pro início', weight:90 },
  galaxy:       { name:'Galáxia', coins:1000, help:false, dur:12, img:'img/galaxy.png', desc:'noite escura na trilha', weight:100 },
  other:        { name:'Presente', coins:1, help:true, dur:2, emoji:'🎁', desc:'+10 mangas', weight:5 }
};
const giftIcon = (g, size) => g.img
  ? '<img src="' + g.img + '" alt="" style="width:' + size + 'px;height:' + size + 'px;object-fit:contain">'
  : '<span style="font-size:' + size + 'px">' + (g.emoji || '🎁') + '</span>';

// ------------------------------------------------------------- estado
const state = {
  running:false, over:false, paused:false, distance:0, time:0, seeds:0, lives:3,
  speed:0, lane:0, laneX:0, y:0, vy:0, sliding:0, invuln:0, stumble:0,
  record:Number(localStorage.getItem('corrida-aldeia-recorde') || 0),
  chaos:0, invasion:0, invasionKind:0, zone:'estrada', zoneDist:0,
  active:[], queue:[], heroes:{}, villains:{}, sound:localStorage.getItem('corrida-som') !== 'nao',
  corgiReturn:0, corgiResetDone:false, bow:0, shield:0, magnet:0, capy:0, slippery:0, quake:0, dark:0, hurricane:0, dino:0, sloth:0, lava:0,
  curve:0, curveTarget:0, curveDist:0, boost:0, speedMark:0,
  // onça perseguidora: jaguar = segundos visível atrás, jaguarThreat =
  // perseguição causada por tropeço (tropeçar de novo com ela colada = pega)
  jaguar:0, jaguarDur:0, jaguarThreat:false, jaguarRoar:0,
  caught:false, jaguarCatch:0, lastTripAt:-99,
  // largada: onça deitada dormindo, ele dá um tapa e sai correndo
  startIntro:0, introSlapped:false,
  // invasão: bichos atravessando a pista, um de cada vez com espaço
  invasionSpawn:0, invasionLeft:0, invasionSide:1,
  // resgate: vidas acabaram -> 10s de espera por um Heart Me da live
  rescue:0,
  // compartilhar a live: arara azul puxa o corredor pra voar por 7s
  // pegando mangas no céu; compartilhou voando, espera na fila
  macaw:0, macawQueue:[], macawPerson:null,
  // mini dino: corre na frente com plaquinha de quem mandou, comendo mangas
  dinoPerson:null, dinoEaten:0,
  // GG: preguiça pendurada no galho jogando pedras na faixa do jogador
  slothPerson:null,
  // mãos fazendo coração: câmera em primeira pessoa por 11s
  firstPerson:0,
  // fogos de artifício: metros que ainda faltam empurrar pra trás
  pushback:0,
  // curtidas da live: barrinha até 100; bateu a meta, torcida levanta a
  // plaquinha "VAI, TAHW!" e ele fica rapidão por 5s (sem ocupar slot)
  likes:0, cheer:0, cheerQueue:0,
  // pulo com mortal: giro completo no ar, alternando costas/lado/frente
  flip:0
};
const LIKE_GOAL = 100; // curtidas pra torcida entrar em ação
const MACAW_DUR = 7; // segundos de voo da arara do compartilhar
const MACAW_COOLDOWN_MS = 2 * 60 * 1000; // anti-spam: mesma pessoa, 1 arara a cada 2min
const MACAW_QUEUE_MAX = 3; // fila de araras esperando: no máximo 3
const macawLastShareAt = new Map(); // pessoa -> quando chamou a arara (relógio real, vale entre corridas)
const LANES = [-2.2, 0, 2.2];
let ws = null;

// ------------------------------------------------------------- áudio
let AC = null, master = null;
function ensureAudio() {
  if (!state.sound) return;
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain(); master.gain.value = 0.85;
      const comp = AC.createDynamicsCompressor();
      master.connect(comp); comp.connect(AC.destination);
    }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { /* sem áudio */ }
}
function tone(freq, dur, type, vol, slideTo, delay) {
  if (!AC || !state.sound) return;
  const t = AC.currentTime + (delay || 0);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol || 0.15, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, freq, delay) {
  if (!AC || !state.sound) return;
  const t = AC.currentTime + (delay || 0);
  const len = Math.floor(AC.sampleRate * dur);
  const buf = AC.createBuffer(1, len, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(); src.buffer = buf;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 800;
  const g = AC.createGain();
  g.gain.setValueAtTime(vol || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
// ---- som ambiente marcante da mata (WebAudio, sem arquivo externo):
// passarinhos cantando de vez em quando, riozinho/vento suave em loop e
// tamborzinho leve marcando o ritmo da corrida (acelera com a velocidade).
// Na mata fechada um filtro lowpass fecha o som (abafado); na estrada abre.
// Volume baixo de propósito, pra não tampar os sons dos presentes.
const amb = {
  built:false, gain:null, filter:null, birdTimer:2.2, drumTimer:0.4,
  beat:0, refresh:0
};
// ---- música ambiente do Tahw ("Rios de Ouro", arquivo que ele mandou):
// toca em loop durante a corrida com volume BAIXO, pra não atrapalhar os
// sons dos presentes nem a live. Fade in/out suave; respeita Som sim/não.
const MUSIC_VOL = 0.16; // teto do volume da música (bem baixinho)
let musicEl = null, musicVol = 0;
function ensureMusic() {
  if (musicEl) return musicEl;
  try {
    musicEl = new Audio('audio/rios-de-ouro.mp3');
    musicEl.loop = true; musicEl.preload = 'auto'; musicEl.volume = 0;
  } catch (e) { musicEl = null; }
  return musicEl;
}
function updateMusic(dt) {
  const playing = state.running && !state.over && !state.paused && state.sound && AC;
  const ducked = state.rescue > 0 || state.caught || state.corgiReturn > 0;
  const target = !playing ? 0 : ducked ? MUSIC_VOL * 0.35 : MUSIC_VOL;
  musicVol += (target - musicVol) * Math.min(1, dt * 1.6); // fade suave
  if (musicVol < 0.001 && target === 0) musicVol = 0;
  if (target > 0) {
    const el = ensureMusic();
    if (el && el.paused) { const p = el.play(); if (p && p.catch) p.catch(() => {}); }
  }
  if (musicEl) {
    musicEl.volume = Math.max(0, Math.min(1, musicVol));
    if (musicVol === 0 && !musicEl.paused) musicEl.pause();
  }
}
function buildAmbient() {
  if (!AC || amb.built) return;
  amb.built = true;
  amb.filter = AC.createBiquadFilter();
  amb.filter.type = 'lowpass'; amb.filter.frequency.value = 5200; amb.filter.Q.value = 0.4;
  amb.gain = AC.createGain(); amb.gain.gain.value = 0; // nasce mudo; updateAmbient abre
  amb.filter.connect(amb.gain); amb.gain.connect(master);
  // ruído marrom/rosa em loop: base do riozinho e do vento (sem arquivo)
  const len = AC.sampleRate * 4;
  const buf = AC.createBuffer(1, len, AC.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // integra o ruído branco = som de água/vento
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    d[i] = last * 3.2;
  }
  const layer = (rate, type, freq, q, vol, lfoHz, lfoAmt) => {
    const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
    src.playbackRate.value = rate;
    const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = AC.createGain(); g.gain.value = vol;
    const lfo = AC.createOscillator(); lfo.frequency.value = lfoHz; // respiro lento
    const lfoGain = AC.createGain(); lfoGain.gain.value = lfoAmt;
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(amb.filter);
    src.start(); lfo.start();
  };
  layer(1, 'bandpass', 760, 0.45, 0.055, 0.07, 0.016);  // riozinho correndo
  layer(0.62, 'lowpass', 380, 0.3, 0.075, 0.045, 0.03); // vento nas folhas
}
function ambTone(freq, dur, type, vol, slideTo, delay, pan) {
  if (!AC || !amb.built) return;
  const t = AC.currentTime + (delay || 0);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  if (pan && AC.createStereoPanner) {
    const p = AC.createStereoPanner(); p.pan.value = pan;
    g.connect(p); p.connect(amb.filter);
  } else g.connect(amb.filter);
  o.start(t); o.stop(t + dur + 0.03);
}
function ambNoiseHit(dur, vol, freq, delay) { // chocalhozinho do tambor
  if (!AC || !amb.built) return;
  const t = AC.currentTime + (delay || 0);
  const len = Math.floor(AC.sampleRate * dur);
  const buf = AC.createBuffer(1, len, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = AC.createBufferSource(); src.buffer = buf;
  const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = freq;
  const g = AC.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(amb.filter); src.start(t);
}
function birdChirp() { // passarinho: motivo curto de 2-5 notas, cada vez um
  const base = 2400 + Math.random() * 1800;
  const pan = Math.random() * 1.4 - 0.7; // canta de um lado ou do outro
  const notes = 2 + Math.floor(Math.random() * 4);
  let at = 0;
  for (let i = 0; i < notes; i++) {
    const f = base * (0.9 + Math.random() * 0.35);
    ambTone(f, 0.09 + Math.random() * 0.08, 'sine', 0.028,
      f * (Math.random() < 0.5 ? 1.35 : 0.72), at, pan);
    at += 0.11 + Math.random() * 0.1;
  }
}
function drumBeat() { // tamborzinho: tum grave no tempo, tá agudo e chocalho
  const step = amb.beat % 4; amb.beat += 1;
  if (step === 0) ambTone(98, 0.24, 'sine', 0.16, 52);            // TUM (marcante)
  else if (step === 2) ambTone(196, 0.15, 'triangle', 0.075, 118); // tá
  else ambTone(82, 0.16, 'sine', 0.07, 50);                        // tum baixinho
  if (step % 2 === 1) ambNoiseHit(0.05, 0.016, 5200);              // chocalho de sementes
}
function stopAmbient() { // telas de fim/início e botão Som: não -> silêncio suave
  if (!AC || !amb.built) return;
  amb.gain.gain.setTargetAtTime(0, AC.currentTime, 0.25);
}
function updateAmbient(dt) {
  updateMusic(dt); // música do Tahw em loop baixinho (fade in/out)
  if (!state.sound) { stopAmbient(); return; }
  if (!AC) return; // destrava no primeiro toque (ensureAudio), como os outros
  buildAmbient();
  const playing = state.running && !state.over && !state.paused;
  const ducked = state.rescue > 0 || state.caught || state.corgiReturn > 0;
  amb.refresh -= dt;
  if (amb.refresh <= 0) { // volume/filtro suaves, sem encher a automação
    amb.refresh = 0.25;
    // mata bem baixinha por baixo da música; abaixa mais no resgate/bote/nave
    const target = !playing ? 0 : ducked ? 0.1 : 0.32;
    amb.gain.gain.setTargetAtTime(target, AC.currentTime, 0.4);
    // mata fechada = som abafado/fechado; estrada da aldeia = som aberto
    amb.filter.frequency.setTargetAtTime(
      state.zone === 'mata' ? 1350 : 5200, AC.currentTime, 0.8);
  }
  if (!playing || ducked) return; // sem passarinho/tambor fora da corrida
  amb.birdTimer -= dt;
  if (amb.birdTimer <= 0) {
    birdChirp();
    amb.birdTimer = state.zone === 'mata'
      ? 2.4 + Math.random() * 3.6   // na mata canta mais seguido (e abafado)
      : 3.5 + Math.random() * 4.5;
  }
  // sem tamborzinho: quem marca o ritmo agora é a música do Tahw,
  // o tambor brigava com ela. Ficam passarinhos + riozinho bem baixinhos.
}

const sfx = {
  jump:() => tone(320, 0.18, 'sine', 0.12, 640),
  slide:() => noise(0.25, 0.08, 600),
  seed:() => { tone(1180, 0.09, 'sine', 0.1); tone(1560, 0.12, 'sine', 0.09, null, 0.05); },
  hit:() => { tone(160, 0.3, 'sawtooth', 0.16, 70); noise(0.25, 0.14, 500); },
  shield:() => tone(880, 0.25, 'triangle', 0.14, 1320),
  arrow:() => noise(0.18, 0.1, 2400),
  breakIt:() => { noise(0.3, 0.16, 900); tone(220, 0.2, 'square', 0.08, 90); },
  gift:(help) => help
    ? [660, 880, 1100].forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, null, i * 0.07))
    : [440, 349, 262].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, null, i * 0.08)),
  roar:() => { tone(90, 0.8, 'sawtooth', 0.2, 55); noise(0.7, 0.12, 400); },
  jaguarRoar:() => { // rugido da onça: grave, áspero, em duas ondas
    tone(72, 0.95, 'sawtooth', 0.26, 48); tone(108, 0.8, 'square', 0.1, 64);
    noise(0.85, 0.16, 520); tone(58, 0.6, 'sawtooth', 0.2, 42, 0.42); noise(0.5, 0.1, 380, 0.42);
  },
  slap:() => { // tapa na onça deitada: estalo seco + baque
    noise(0.09, 0.24, 2600); tone(420, 0.12, 'square', 0.12, 130);
    noise(0.16, 0.13, 700, 0.03);
  },
  quake:() => { // terremoto: estrondo grave e longo, com réplicas
    tone(46, 2.4, 'sawtooth', 0.24, 30); noise(2.2, 0.2, 240);
    tone(38, 1.8, 'sine', 0.22, 26, 0.5); noise(1.6, 0.14, 180, 1.1);
  },
  ufo:() => tone(520, 1.4, 'sine', 0.13, 1180),
  fanfare:() => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, null, i * 0.11)),
  click:() => tone(700, 0.06, 'sine', 0.08),
  monkey:() => { // tagarelice do macaco da rosa
    [880, 1170, 930, 1320].forEach((f, i) => tone(f, 0.09, 'square', 0.055, f * 0.72, i * 0.09));
  },
  throwBanana:() => noise(0.22, 0.07, 1800),
  sloth:() => { // preguiça acordando devagar: grunhido grave e arrastado
    tone(210, 0.55, 'triangle', 0.1, 130); tone(160, 0.6, 'sine', 0.09, 105, 0.28);
    noise(0.4, 0.04, 700, 0.1);
  },
  throwRock:() => noise(0.26, 0.08, 1300), // pedra cortando o ar
  rockLand:() => { noise(0.18, 0.16, 420); tone(95, 0.22, 'sine', 0.14, 55); },
  macaw:() => { // gritinho de arara: áspero, subindo e descendo
    tone(1450, 0.22, 'sawtooth', 0.07, 2100); tone(1900, 0.28, 'sawtooth', 0.06, 1100, 0.16);
    noise(0.3, 0.045, 3200);
  },
  firstPerson:() => { // mergulho da câmera pros olhos do corredor
    noise(0.55, 0.07, 1600); tone(520, 0.5, 'sine', 0.07, 980);
  },
  chomp:() => { // dino mastigando manga: mordida + mastigada
    noise(0.09, 0.12, 900); tone(300, 0.1, 'square', 0.06, 170);
    noise(0.08, 0.09, 700, 0.13); tone(260, 0.09, 'square', 0.05, 150, 0.15);
  },
  cheer:() => { // torcida: grito da galera + apitos de festa
    noise(1.1, 0.13, 1400); noise(0.9, 0.09, 2200, 0.15);
    [1560, 1760, 2090].forEach((f, i) => tone(f, 0.32, 'sine', 0.055, f * 1.12, i * 0.16));
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, null, 0.1 + i * 0.1));
  },
  lava:() => { // lava borbulhando: grave + borbulhas subindo
    noise(1.2, 0.16, 300); tone(58, 1.1, 'sawtooth', 0.16, 40);
    [0.15, 0.4, 0.7].forEach((d) => tone(180 + Math.random() * 160, 0.18, 'sine', 0.08, 420, d));
  },
  burn:() => { noise(0.4, 0.18, 3200); tone(700, 0.3, 'sawtooth', 0.1, 240); }, // chiado do pé na lava
  flip:() => noise(0.4, 0.06, 1900), // vento do mortal no ar
  fireworks:() => { // explosão de fogos: estouro grave + estalinhos caindo
    tone(64, 0.7, 'sawtooth', 0.22, 34); noise(0.55, 0.22, 420);
    noise(0.35, 0.14, 2600, 0.08); noise(0.3, 0.1, 3200, 0.3);
    [0.45, 0.62, 0.8, 1.0].forEach((d) => noise(0.07, 0.07, 3800, d));
    tone(92, 0.5, 'sine', 0.16, 44, 0.36); noise(0.4, 0.13, 500, 0.36);
  }
};

// ------------------------------------------------------------- three.js
let renderer, scene, camera, runner, runnerPose, capyMesh, dinoMesh, shipMesh, shipSprite;
let monkeyMesh = null; const monkeyParts = {}; let monkeyAnim = null;
let slothMesh = null; const slothParts = {}; let slothAnim = null;
let macawMesh = null; const macawParts = { wings: [], tail: [] };
const dinoParts = { legs: [], arms: [], spikes: [] };
let dinoX = 0, dinoZ = -6.5, dinoPhase = 0, dinoChew = 0;
let flyK = 0, runnerLiftY = 0; // voo da arara: pose + altura do corredor
let fpOverlay = null; const fpParts = { arms: [], feathers: [], mats: [] };
let firstPersonK = 0; // 0 = câmera atrás dele, 1 = primeira pessoa (transição suave)
const runnerParts = {}; const capyParts = { legs: [] };
let runPhase = 0, capyPhase = 0, runAmp = 0, airK = 0, slideK = 0, mountK = 0, lastCapyToast = -9;
let jaguarMesh = null; const jaguarParts = { legs: [] };
let jaguarPhase = 0, jaguarX = 0;
let camY = 6.1; // altura suave da câmera (o tremor entra por cima, sem acumular)
let groundMat, roadMat, sun, hemi, groundMesh, roadMesh;
const edgeDecor = []; // faixas de flores/tufos das bordas (4 planos)
const obstacles = [], seedsArr = [], scenery = [], arrows = [], animals = [], clouds = [], mountains = [], distantTrees = [], horizonMats = [];
const fireworkBursts = [], fireworkQueue = []; // explosões coloridas dos fogos
const cheerSigns = []; let cheerTex = null; // plaquinhas da torcida das curtidas
let ambientParticles = null; const skyBirds = []; // poeira/folhas no ar + passarinhos longe
let fireworkPush = 0;
let flipGroup = null; const flipMeshes = {}; // mortal: artes costas/lado/frente
const lavaStones = []; let lavaSpawnZ = 0, lavaLastLane = 0, lavaBubbleAt = 0; // empurrão visual do corredor pra trás (1 -> 0)

// ---- texturas desenhadas em canvas (bonito sem pesar: nada de arquivo)
let _seed = 7;
function rnd() { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; }
function canvasTex(w, h, painter, rx, ry) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  painter(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx || 1, ry || 1);
  tex.anisotropy = 4;
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function speckle(cx, w, h, colors, n, sMin, sMax) {
  for (let i = 0; i < n; i++) {
    cx.fillStyle = colors[Math.floor(rnd() * colors.length)];
    const sz = sMin + rnd() * (sMax - sMin);
    cx.beginPath(); cx.ellipse(rnd() * w, rnd() * h, sz, sz * (0.5 + rnd() * 0.7), rnd() * 3, 0, 7); cx.fill();
  }
}
const TEX = {};
function buildTextures() {
  TEX.grass = canvasTex(256, 256, (cx, w, h) => {
    cx.fillStyle = '#5dbb4a'; // verde fofo de manhã cx.fillRect(0, 0, w, h);
    speckle(cx, w, h, ['#77cc5c', '#4da63e', '#93dd72', '#3f9440', '#b5e98d'], 340, 7, 27);
    for (let i = 0; i < 2400; i++) { // fiozinhos de grama
      cx.strokeStyle = ['#6fc258', '#3f8a33', '#83cc6a', '#35702a'][i % 4];
      cx.lineWidth = 1.4;
      const x = rnd() * w, y = rnd() * h;
      cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + (rnd() - 0.5) * 5, y - 4 - rnd() * 6); cx.stroke();
    }
    speckle(cx, w, h, ['#ffd93b', '#ffffff', '#ff9ec4', '#ffb3d1'], 90, 1.2, 3); // florzinhas rosas/amarelas
  }, 16, 30);
  TEX.road = canvasTex(256, 256, (cx, w, h) => {
    cx.fillStyle = '#d29a5b'; // terra clara e quente cx.fillRect(0, 0, w, h);
    speckle(cx, w, h, ['#ad7438', '#d79a55', '#9a6535', '#e8b06e'], 340, 5, 20);
    // trilhas gastas onde o povo passa (duas faixas escuras)
    [52, 204].forEach((x) => {
      const g = cx.createLinearGradient(x - 34, 0, x + 34, 0);
      g.addColorStop(0, 'rgba(120,78,40,0)'); g.addColorStop(0.5, 'rgba(120,78,40,.5)');
      g.addColorStop(1, 'rgba(120,78,40,0)');
      cx.fillStyle = g; cx.fillRect(x - 34, 0, 68, h);
    });
    speckle(cx, w, h, ['#8a5a2e', '#d9b380', '#7c7c7c', '#e6c491'], 700, 0.8, 2.6); // pedrinhas
    cx.strokeStyle = 'rgba(90,58,28,.55)'; cx.lineWidth = 1.3; // rachaduras
    for (let i = 0; i < 14; i++) {
      let x = rnd() * w, y = rnd() * h; cx.beginPath(); cx.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += (rnd() - 0.5) * 26; y += rnd() * 18; cx.lineTo(x, y); }
      cx.stroke();
    }
    // divisórias das faixas, gastas
    cx.fillStyle = 'rgba(255,242,205,.8)';
    [84, 168].forEach((x) => { for (let y = 6; y < h; y += 64) cx.fillRect(x, y, 5, 34); });
    speckle(cx, w, h, ['rgba(181,126,73,.8)'], 160, 1, 3);
    // bordas: terra escura + matinhos
    cx.fillStyle = '#7e5227'; cx.fillRect(0, 0, 8, h); cx.fillRect(w - 8, 0, 8, h);
    for (let i = 0; i < 260; i++) {
      cx.strokeStyle = ['#57a845', '#6fc258', '#438a34'][i % 3]; cx.lineWidth = 1.6;
      const x = rnd() < 0.5 ? rnd() * 16 : w - rnd() * 16, y = rnd() * h;
      cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + (rnd() - 0.5) * 6, y - 5 - rnd() * 7); cx.stroke();
    }
  }, 1, 22);
  TEX.lava = canvasTex(256, 256, (cx, w, h) => { // chão de lava borbulhando
    const g = cx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#d63c00'); g.addColorStop(0.5, '#f26200'); g.addColorStop(1, '#c22e00');
    cx.fillStyle = g; cx.fillRect(0, 0, w, h);
    speckle(cx, w, h, ['#ff8a00', '#ffb300', '#ff6a00', '#e64a00'], 260, 6, 26);
    speckle(cx, w, h, ['#ffd54d', '#fff3b0'], 90, 2, 7); // borbulhas claras
    speckle(cx, w, h, ['#7a1a00', '#5c1200'], 70, 4, 14); // crosta escura
    cx.strokeStyle = 'rgba(255,213,77,.85)'; cx.lineWidth = 2.4; // rachaduras brilhando
    for (let i = 0; i < 16; i++) {
      let x = rnd() * w, y = rnd() * h; cx.beginPath(); cx.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += (rnd() - 0.5) * 34; y += rnd() * 22; cx.lineTo(x, y); }
      cx.stroke();
    }
    cx.fillStyle = '#4a0e00'; cx.fillRect(0, 0, 8, h); cx.fillRect(w - 8, 0, 8, h); // bordas
  }, 1, 22);
  TEX.bark = canvasTex(128, 256, (cx, w, h) => {
    cx.fillStyle = '#6e4525'; cx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { // sulcos verticais da casca
      cx.strokeStyle = ['#59371c', '#7f5430', '#4c2e16', '#8a6038'][i % 4];
      cx.lineWidth = 1.5 + rnd() * 3;
      let x = rnd() * w; cx.beginPath(); cx.moveTo(x, -6);
      for (let y = 0; y <= h; y += 32) { x += (rnd() - 0.5) * 7; cx.lineTo(x, y); }
      cx.stroke();
    }
    speckle(cx, w, h, ['#4c2e16', '#8a6038'], 120, 1, 3.4);
  }, 2, 1);
  TEX.rings = canvasTex(128, 128, (cx, w, h) => {
    cx.fillStyle = '#d9b380'; cx.fillRect(0, 0, w, h);
    for (let r = 58; r > 4; r -= 6 + rnd() * 5) {
      cx.strokeStyle = r % 12 < 6 ? '#b98d55' : '#c9a06a'; cx.lineWidth = 2.4;
      cx.beginPath(); cx.arc(w / 2, h / 2, r, 0, 7); cx.stroke();
    }
    cx.fillStyle = '#8a5a2e'; cx.beginPath(); cx.arc(w / 2, h / 2, 4, 0, 7); cx.fill();
  });
  TEX.stone = canvasTex(192, 192, (cx, w, h) => {
    cx.fillStyle = '#8d9299'; cx.fillRect(0, 0, w, h);
    speckle(cx, w, h, ['#7a8087', '#9aa0a6', '#6e747b', '#a8adb3'], 240, 5, 20);
    speckle(cx, w, h, ['#5d646b', '#c2c7cc'], 500, 0.7, 2.2);
    cx.strokeStyle = 'rgba(70,76,82,.7)'; cx.lineWidth = 1.4;
    for (let i = 0; i < 10; i++) {
      let x = rnd() * w, y = rnd() * h; cx.beginPath(); cx.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; cx.lineTo(x, y); }
      cx.stroke();
    }
    speckle(cx, w, h, ['rgba(87,138,62,.75)', 'rgba(63,110,46,.8)'], 60, 2, 6); // musgo
  }, 1, 1);
  TEX.leaf = canvasTex(192, 192, (cx, w, h) => {
    cx.fillStyle = '#1f7d2e'; cx.fillRect(0, 0, w, h);
    speckle(cx, w, h, ['#2da33e', '#1c6b29', '#43b84b', '#155c22', '#63cc55'], 230, 8, 26);
    for (let i = 0; i < 900; i++) { // folhinhas
      cx.save(); cx.translate(rnd() * w, rnd() * h); cx.rotate(rnd() * 6.3);
      cx.fillStyle = ['#43c653', '#73d95f', '#238a35', '#9be15d', '#2da33e'][i % 5];
      cx.beginPath(); cx.ellipse(0, 0, 5 + rnd() * 4, 2.4 + rnd() * 2, 0, 0, 7); cx.fill(); cx.restore();
    }
    speckle(cx, w, h, ['#c1121f', '#e63946'], 22, 1.2, 2.4); // frutinhas vermelhas
  }, 2, 2);
  TEX.thatch = canvasTex(192, 192, (cx, w, h) => {
    cx.fillStyle = '#a87c3a'; cx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { // palha do telhado da oca
      cx.strokeStyle = ['#c49a4e', '#8f6628', '#dbb266', '#7c571f'][i % 4];
      cx.lineWidth = 1.5;
      const x = rnd() * w, y = rnd() * h;
      cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + (rnd() - 0.5) * 7, y + 14 + rnd() * 16); cx.stroke();
    }
    cx.fillStyle = 'rgba(90,60,20,.35)';
    for (let y = 30; y < h; y += 42) cx.fillRect(0, y, w, 5); // fiadas da palha
  }, 3, 2);
  TEX.ocaWall = canvasTex(256, 128, (cx, w, h) => {
    cx.fillStyle = '#c9a06a'; cx.fillRect(0, 0, w, h);
    speckle(cx, w, h, ['#b98d55', '#d9b380', '#a87c4a'], 220, 4, 14);
    cx.fillStyle = 'rgba(122,74,34,.5)';
    for (let y = 20; y < h; y += 26) cx.fillRect(0, y, w, 3); // taipa
    // grafismo pintado na parede
    cx.strokeStyle = '#8f2d1e'; cx.lineWidth = 4;
    for (let x = 16; x < w; x += 42) {
      cx.beginPath();
      cx.moveTo(x, 58); cx.lineTo(x + 13, 40); cx.lineTo(x + 26, 58); cx.lineTo(x + 13, 76);
      cx.closePath(); cx.stroke();
      cx.beginPath(); cx.moveTo(x + 6, 58); cx.lineTo(x + 20, 58); cx.stroke();
    }
  }, 2, 1);
  TEX.plank = canvasTex(128, 128, (cx, w, h) => {
    cx.fillStyle = '#a9743f'; cx.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      cx.strokeStyle = ['#8f5f30', '#bd8550', '#7c4f26'][i % 3]; cx.lineWidth = 1.3;
      const y = rnd() * h; cx.beginPath(); cx.moveTo(0, y);
      cx.bezierCurveTo(w * 0.3, y + (rnd() - 0.5) * 8, w * 0.7, y + (rnd() - 0.5) * 8, w, y); cx.stroke();
    }
    speckle(cx, w, h, ['#6e4525'], 26, 1.4, 3); // nós da madeira
  }, 1, 1);
  TEX.jaguar = canvasTex(256, 256, (cx, w, h) => { // pelo da onça pintada
    const g = cx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e39a2e'); g.addColorStop(0.55, '#eda83f'); g.addColorStop(1, '#f2bc63');
    cx.fillStyle = g; cx.fillRect(0, 0, w, h);
    speckle(cx, w, h, ['#d98c26', '#f6c873', '#e8a83e'], 220, 4, 14);
    // rosetas: anel de manchas escuras com miolo mais escuro que o pelo
    for (let i = 0; i < 110; i++) {
      const x = rnd() * w, y = rnd() * h, r = 5 + rnd() * 8;
      cx.fillStyle = 'rgba(146,84,18,.85)';
      cx.beginPath(); cx.arc(x, y, r * 0.55, 0, 7); cx.fill();
      const blobs = 5 + Math.floor(rnd() * 3);
      for (let j = 0; j < blobs; j++) {
        const a = (j / blobs) * Math.PI * 2 + rnd() * 0.5;
        cx.fillStyle = '#2e1c0c';
        cx.beginPath();
        cx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.42, r * 0.3, a, 0, 7);
        cx.fill();
      }
      if (rnd() < 0.6) { cx.fillStyle = '#2e1c0c'; cx.beginPath(); cx.arc(x, y, r * 0.2, 0, 7); cx.fill(); }
    }
    speckle(cx, w, h, ['#2e1c0c'], 160, 0.8, 2); // pintinhas soltas
  }, 2, 2);
  TEX.capybara = canvasTex(192, 192, (cx, w, h) => { // pelo áspero da capivara
    cx.fillStyle = '#8a5a33'; cx.fillRect(0, 0, w, h);
    speckle(cx, w, h, ['#7a4e2a', '#9c6a3d', '#6e4525', '#a87c4a'], 240, 5, 16);
    for (let i = 0; i < 2600; i++) {
      cx.strokeStyle = ['#5d3d1e', '#b98d55', '#7a4e2a', '#c9a06a'][i % 4];
      cx.lineWidth = 1.3;
      const x = rnd() * w, y = rnd() * h;
      cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + (rnd() - 0.5) * 6, y + 7 + rnd() * 9); cx.stroke();
    }
  }, 2, 2);
  TEX.blanket = canvasTex(128, 128, (cx, w, h) => { // manta da bolsa listrada
    const stripes = ['#c1121f', '#1c1c1c', '#f4ead5', '#c1121f', '#1c1c1c', '#f4ead5'];
    stripes.forEach((c, i) => { cx.fillStyle = c; cx.fillRect(0, i * h / stripes.length, w, h / stripes.length + 1); });
    cx.strokeStyle = '#ffd166'; cx.lineWidth = 5; cx.strokeRect(3, 3, w - 6, h - 6);
  });
  TEX.mango = canvasTex(192, 192, (cx, w, h) => { // casca da manga
    // amarelo vivo -> laranja -> bochecha avermelhada (começo e fim na
    // mesma cor pra emenda da esfera não aparecer), brilho quente pra
    // continuar visível inclusive na noite da Galáxia
    const g = cx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#ffb703'); g.addColorStop(0.3, '#fb8500');
    g.addColorStop(0.52, '#ffcf56'); g.addColorStop(0.74, '#e36414');
    g.addColorStop(0.9, '#c1121f'); g.addColorStop(1, '#ffb703');
    cx.fillStyle = g; cx.fillRect(0, 0, w, h);
    const gv = cx.createLinearGradient(0, 0, 0, h); // topo mais claro
    gv.addColorStop(0, 'rgba(255,244,190,.55)');
    gv.addColorStop(0.45, 'rgba(255,244,190,0)');
    gv.addColorStop(1, 'rgba(120,45,0,.3)');
    cx.fillStyle = gv; cx.fillRect(0, 0, w, h);
    speckle(cx, w, h, ['rgba(255,238,170,.75)', 'rgba(150,60,0,.42)',
      'rgba(255,120,60,.55)'], 220, 0.8, 2.4); // pintinhas da casca
  });
  TEX.mango.wrapT = THREE.ClampToEdgeWrapping;
  TEX.cloud = canvasTex(256, 128, (cx, w, h) => {
    cx.clearRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = 34 + rnd() * (w - 68), y = 46 + rnd() * 36, r = 17 + rnd() * 26;
      const g = cx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.95)');
      g.addColorStop(0.65, 'rgba(255,255,255,.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
    }
  });
  TEX.cloud.wrapS = TEX.cloud.wrapT = THREE.ClampToEdgeWrapping;
  // céu em degradê (azul vivo no topo, clarão quente no horizonte) com
  // o sol desenhado: um plano lá atrás, sem custo por quadro
  TEX.sky = canvasTex(512, 256, (cx, w, h) => {
    const g = cx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#57b6ec'); g.addColorStop(0.42, '#8fd4f5');
    g.addColorStop(0.72, '#cdeef2'); g.addColorStop(1, '#ffe8bd'); // manhã pastel
    cx.fillStyle = g; cx.fillRect(0, 0, w, h);
    const sunX = w * 0.72, sunY = h * 0.3;
    const glow = cx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 92);
    glow.addColorStop(0, 'rgba(255,252,214,.98)');
    glow.addColorStop(0.22, 'rgba(255,236,150,.82)');
    glow.addColorStop(0.58, 'rgba(255,214,110,.28)');
    glow.addColorStop(1, 'rgba(255,214,110,0)');
    cx.fillStyle = glow; cx.fillRect(0, 0, w, h);
    cx.fillStyle = '#fff8cf'; cx.beginPath(); cx.arc(sunX, sunY, 25, 0, 7); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.34)'; // véu de luz no horizonte
    cx.fillRect(0, h * 0.82, w, h * 0.18);
  });
  TEX.sky.wrapS = TEX.sky.wrapT = THREE.ClampToEdgeWrapping;
  // cordilheira ao fundo: três cristas desenhadas (longe azulada e com
  // névoa, perto verde-escura) num plano só — fecha o horizonte sem 3D.
  // Sem fog no material: a névoa já está pintada na textura, senão a
  // montanha some no fog igual os cones antigos sumiam.
  TEX.mountainRange = canvasTex(1024, 320, (cx, w, h) => {
    cx.clearRect(0, 0, w, h);
    const ridge = (peakMin, peakMax, top, bottom, alpha) => {
      const pts = []; let x = -50;
      while (x < w + 50) { pts.push([x, peakMin + rnd() * (peakMax - peakMin)]); x += 55 + rnd() * 78; }
      const g = cx.createLinearGradient(0, peakMin, 0, h);
      g.addColorStop(0, top); g.addColorStop(1, bottom);
      cx.globalAlpha = alpha; cx.fillStyle = g;
      cx.beginPath(); cx.moveTo(-50, h);
      pts.forEach((pt) => cx.lineTo(pt[0], pt[1]));
      cx.lineTo(w + 50, h); cx.closePath(); cx.fill();
      // facetas de luz/sombra nas encostas
      for (let i = 0; i + 1 < pts.length; i++) {
        cx.fillStyle = i % 2 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.09)';
        cx.beginPath();
        cx.moveTo(pts[i][0], pts[i][1]); cx.lineTo(pts[i + 1][0], pts[i + 1][1]);
        cx.lineTo((pts[i][0] + pts[i + 1][0]) / 2, h); cx.closePath(); cx.fill();
      }
      cx.globalAlpha = 1;
    };
    ridge(52, 138, '#8db2bc', '#5d8a7d', 0.82);   // crista longe, azulada
    ridge(112, 205, '#55836b', '#38634e', 0.93);  // crista do meio
    ridge(184, 262, '#356347', '#21452f', 1);     // crista perto, verde
    for (let i = 0; i < 900; i++) { // mata salpicada nas encostas baixas
      cx.fillStyle = ['rgba(24,64,36,.55)', 'rgba(46,104,58,.5)', 'rgba(90,140,84,.45)'][i % 3];
      const y = 185 + Math.pow(rnd(), 0.65) * (h - 190);
      cx.beginPath(); cx.ellipse(rnd() * w, y, 3 + rnd() * 7, 2 + rnd() * 4, 0, 0, 7); cx.fill();
    }
    [168, 228].forEach((y) => { // faixas de névoa entre as cristas
      const g = cx.createLinearGradient(0, y - 16, 0, y + 16);
      g.addColorStop(0, 'rgba(235,246,250,0)'); g.addColorStop(0.5, 'rgba(235,246,250,.34)');
      g.addColorStop(1, 'rgba(235,246,250,0)');
      cx.fillStyle = g; cx.fillRect(0, y - 16, w, 32);
    });
  });
  TEX.mountainRange.wrapS = TEX.mountainRange.wrapT = THREE.ClampToEdgeWrapping;
  // faixa de mata distante (silhueta): fileiras de copas em três tons,
  // a de trás mais azulada de névoa. Um plano fecha o fundo da pista.
  TEX.distantForest = canvasTex(1024, 256, (cx, w, h) => {
    cx.clearRect(0, 0, w, h);
    const row = (baseY, rMin, rMax, step, canopy, trunk, alpha) => {
      cx.globalAlpha = alpha;
      for (let x = -30; x < w + 30; x += step * (0.75 + rnd() * 0.5)) {
        const r = rMin + rnd() * (rMax - rMin), cy = baseY - r * 0.62;
        cx.fillStyle = trunk; cx.fillRect(x - 3, cy, 6, h - cy);
        cx.fillStyle = canopy;
        for (let j = 0; j < 6; j++) {
          cx.beginPath();
          cx.arc(x + (rnd() - 0.5) * r * 1.25, cy + (rnd() - 0.5) * r * 0.55,
            r * (0.42 + rnd() * 0.3), 0, 7);
          cx.fill();
        }
      }
      cx.globalAlpha = 1;
    };
    row(150, 25, 43, 34, '#719b7e', '#5b7a63', 0.78); // longe, com névoa
    row(190, 33, 55, 42, '#477a52', '#3c5a3e', 0.92); // meio
    const g = cx.createLinearGradient(0, 205, 0, h);   // mato fechado embaixo
    g.addColorStop(0, 'rgba(32,74,42,0)'); g.addColorStop(0.45, 'rgba(32,74,42,.92)');
    g.addColorStop(1, '#1e4628');
    cx.fillStyle = g; cx.fillRect(0, 205, w, h - 205);
    row(230, 41, 67, 52, '#2c5a38', '#2e4a2c', 1);     // perto, escura
  });
  TEX.distantForest.wrapS = TEX.distantForest.wrapT = THREE.ClampToEdgeWrapping;
  // moita de árvores fictícias 2D (billboard): copas desenhadas com
  // troncos e mato embaixo; a mesma textura serve pros dois lados da
  // pista, espelhada e com tons variados — leve, sem árvore 3D longe.
  TEX.treeClump = canvasTex(512, 320, (cx, w, h) => {
    cx.clearRect(0, 0, w, h);
    const greens = ['#2e6b34', '#3c7f3e', '#4c9448', '#27602e', '#5da653'];
    [[78, 302, 148], [168, 308, 205], [262, 302, 238], [358, 308, 192], [448, 302, 146]]
      .forEach((tree) => {
        const tx = tree[0], base = tree[1], th = tree[2], topY = base - th;
        cx.fillStyle = '#5d3d1e'; // tronco afunilando
        cx.beginPath();
        cx.moveTo(tx - 8, base); cx.lineTo(tx - 3, topY + th * 0.42);
        cx.lineTo(tx + 3, topY + th * 0.42); cx.lineTo(tx + 8, base);
        cx.closePath(); cx.fill();
        cx.strokeStyle = '#5d3d1e'; cx.lineWidth = 6; cx.lineCap = 'round';
        [[-0.34, 0.3], [0.34, 0.26], [-0.2, 0.16], [0.22, 0.12]].forEach((br) => {
          cx.beginPath(); cx.moveTo(tx, topY + th * 0.44);
          cx.lineTo(tx + br[0] * th * 0.55, topY + th * br[1]); cx.stroke();
        });
        for (let j = 0; j < 30; j++) { // copa em bolotas de folha
          const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.6);
          const bx = tx + Math.cos(a) * d * th * 0.34;
          const by = topY + th * 0.2 + Math.sin(a) * d * th * 0.2;
          cx.fillStyle = greens[Math.floor(rnd() * greens.length)];
          cx.beginPath(); cx.arc(bx, by, th * (0.09 + rnd() * 0.075), 0, 7); cx.fill();
        }
        for (let j = 0; j < 12; j++) { // brilho do sol no topo da copa
          cx.fillStyle = 'rgba(150,214,120,.55)';
          cx.beginPath();
          cx.arc(tx + (rnd() - 0.5) * th * 0.5, topY + th * (0.02 + rnd() * 0.16),
            th * (0.035 + rnd() * 0.04), 0, 7);
          cx.fill();
        }
      });
    for (let x = 6; x < w; x += 17) { // mato fechado no pé das árvores
      cx.fillStyle = greens[Math.floor(rnd() * greens.length)];
      cx.beginPath(); cx.ellipse(x, h - 12 - rnd() * 12, 22 + rnd() * 16, 15 + rnd() * 9, 0, 0, 7); cx.fill();
    }
  });
  TEX.treeClump.wrapS = TEX.treeClump.wrapT = THREE.ClampToEdgeWrapping;
  // canteiro de flores das bordas: moitas rosas/amarelas/brancas sobre
  // folhas, fundo transparente — vai numa faixa longa de cada lado da
  // pista (2 planos no total), rolando com o cenário, sem pesar
  TEX.flowerBed = canvasTex(256, 256, (cx, w, h) => {
    cx.clearRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) { // folhas fofas por baixo
      cx.fillStyle = ['#3f9440', '#57b84b', '#77cc5c', '#2f7d35'][i % 4];
      cx.beginPath(); cx.ellipse(rnd() * w, rnd() * h, 9 + rnd() * 15, 5 + rnd() * 8, rnd() * 3, 0, 7); cx.fill();
    }
    const petals = ['#ff8fb8', '#ffb3d1', '#ff6fa5', '#ffd93b', '#fff6ec', '#ffab7a'];
    for (let i = 0; i < 210; i++) { // florzinhas em cachos
      const x = rnd() * w, y = rnd() * h, r = 3.4 + rnd() * 5.2, c = petals[i % petals.length];
      cx.fillStyle = c;
      for (let j = 0; j < 5; j++) {
        const a = j / 5 * Math.PI * 2;
        cx.beginPath(); cx.arc(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.62, 0, 7); cx.fill();
      }
      cx.fillStyle = '#ffdf6b'; cx.beginPath(); cx.arc(x, y, r * 0.42, 0, 7); cx.fill();
    }
  }, 1, 26);
  TEX.flowerBed.wrapS = THREE.ClampToEdgeWrapping;
  // tufos de grama fofa: lâminas pastel com florzinhas, transparente
  TEX.grassTuft = canvasTex(256, 256, (cx, w, h) => {
    cx.clearRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const bx = rnd() * w, by = rnd() * h;
      for (let j = 0; j < 9; j++) {
        cx.strokeStyle = ['#77cc5c', '#93dd72', '#57b84b', '#b5e98d'][j % 4];
        cx.lineWidth = 2.6; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(bx, by);
        cx.quadraticCurveTo(bx + (rnd() - 0.5) * 12, by - 13 - rnd() * 10,
          bx + (rnd() - 0.5) * 22, by - 20 - rnd() * 15); cx.stroke();
      }
      if (i % 3 === 0) { cx.fillStyle = ['#ff9ec4', '#ffffff', '#ffd93b'][i % 3];
        cx.beginPath(); cx.arc(bx, by - 16, 3.6, 0, 7); cx.fill(); }
    }
  }, 1, 26);
  TEX.grassTuft.wrapS = THREE.ClampToEdgeWrapping;
  // bambuzal: colmos verdes com nós e folhas, transparente (1 plano)
  TEX.bamboo = canvasTex(256, 384, (cx, w, h) => {
    cx.clearRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const x = 18 + i * 27 + rnd() * 10, top = rnd() * 46, lean = (rnd() - 0.5) * 22;
      const g = cx.createLinearGradient(x - 7, 0, x + 7, 0);
      g.addColorStop(0, '#2f7d35'); g.addColorStop(0.45, '#63c74d'); g.addColorStop(1, '#2c6e30');
      cx.fillStyle = g;
      cx.beginPath(); cx.moveTo(x - 6, h); cx.lineTo(x + lean - 5, top);
      cx.lineTo(x + lean + 5, top); cx.lineTo(x + 6, h); cx.closePath(); cx.fill();
      cx.fillStyle = 'rgba(235,255,205,.75)'; // nós do bambu
      for (let y = top + 34; y < h; y += 42) cx.fillRect(x + lean * (1 - y / h) - 6, y, 12, 3.4);
      for (let j = 0; j < 15; j++) { // folhas fininhas
        const ly = top + rnd() * h * 0.55, dir = rnd() < 0.5 ? -1 : 1;
        cx.strokeStyle = ['#57b84b', '#77cc5c', '#3f9440'][j % 3]; cx.lineWidth = 3.4; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(x + lean * (1 - ly / h), ly);
        cx.quadraticCurveTo(x + dir * 22, ly - 8, x + dir * (34 + rnd() * 22), ly + 7 + rnd() * 12); cx.stroke();
      }
    }
  });
  TEX.bamboo.wrapS = TEX.bamboo.wrapT = THREE.ClampToEdgeWrapping;
  // placa de madeira com florzinha e grafismo (sem texto)
  TEX.sign = canvasTex(192, 128, (cx, w, h) => {
    cx.fillStyle = '#c98d4e'; cx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { cx.strokeStyle = ['#a9743f', '#e0aa66'][i % 2]; cx.lineWidth = 1.6;
      const y = rnd() * h; cx.beginPath(); cx.moveTo(0, y); cx.lineTo(w, y + (rnd() - 0.5) * 7); cx.stroke(); }
    cx.strokeStyle = '#8a5a2e'; cx.lineWidth = 7; cx.strokeRect(4, 4, w - 8, h - 8);
    cx.fillStyle = '#ff8fb8';
    for (let j = 0; j < 5; j++) { const a = j / 5 * Math.PI * 2;
      cx.beginPath(); cx.arc(38 + Math.cos(a) * 11, 38 + Math.sin(a) * 11, 10, 0, 7); cx.fill(); }
    cx.fillStyle = '#ffdf6b'; cx.beginPath(); cx.arc(38, 38, 8, 0, 7); cx.fill();
    cx.strokeStyle = '#8f2d1e'; cx.lineWidth = 5; // grafismo
    cx.beginPath(); cx.moveTo(78, 88); cx.lineTo(104, 52); cx.lineTo(130, 88); cx.lineTo(104, 104); cx.closePath(); cx.stroke();
    cx.beginPath(); cx.moveTo(142, 66); cx.lineTo(172, 66); cx.moveTo(160, 50); cx.lineTo(176, 66); cx.lineTo(160, 82); cx.stroke();
  });
  TEX.sign.wrapS = TEX.sign.wrapT = THREE.ClampToEdgeWrapping;
}
function texMat(tex, color) {
  return new THREE.MeshLambertMaterial({ map: tex, color: color === undefined ? 0xffffff : color });
}

// ---- curvas da pista: o mundo dobra conforme a distância
// curve em [-1,1]; deslocamento quadrático com a distância à frente,
// então perto do corredor é reto e longe a estrada vira de verdade.
function curveOffset(z) {
  const ahead = Math.max(0, Math.min(115, -z));
  return state.curve * ahead * ahead * 0.00155;
}
function curveYaw(z) {
  const ahead = Math.max(0, Math.min(115, -z));
  return -Math.atan(2 * state.curve * 0.00155 * ahead);
}
function placeOnTrack(obj) { // posição lógica -> posição visual na curva
  const baseX = obj.userData.baseX === undefined ? obj.position.x : obj.userData.baseX;
  obj.position.x = baseX + curveOffset(obj.position.z);
  obj.rotation.y = (obj.userData.baseRotY || 0) + curveYaw(obj.position.z);
}
function bendGround(mesh) { // dobra os vértices do chão/estrada
  // a curva muda devagar: sem mudança visível, não reescreve os vértices
  // nem reenvia o buffer pra GPU (menos trabalho por quadro na live)
  if (mesh.userData.bentCurve !== undefined &&
      Math.abs(mesh.userData.bentCurve - state.curve) < 0.0004) return;
  mesh.userData.bentCurve = state.curve;
  const pos = mesh.geometry.attributes.position;
  const arr = pos.array, base = mesh.userData.basePos, mz = mesh.position.z;
  for (let i = 0; i < pos.count; i++)
    arr[i * 3] = base[i * 3] + curveOffset(base[i * 3 + 2] + mz);
  pos.needsUpdate = true;
}
function updateCurve(dt) {
  if (state.running && state.corgiReturn <= 0 && state.rescue <= 0) {
    state.curveDist += state.speed * dt * 0.62;
    if (state.curveDist > 190 + Math.random() * 130) {
      state.curveDist = 0;
      const options = [-1, -0.6, -0.3, 0, 0.3, 0.6, 1]
        .filter((v) => Math.abs(v - state.curveTarget) > 0.25);
      state.curveTarget = options[Math.floor(Math.random() * options.length)];
      if (state.curveTarget >= 0.6) toast('↪️ Curva pra direita!', 1500);
      else if (state.curveTarget <= -0.6) toast('↩️ Curva pra esquerda!', 1500);
    }
  }
  // entra na curva devagar, sem tranco
  state.curve += (state.curveTarget - state.curve) * Math.min(1, dt * 0.22);
}

// ---- nuvens em parallax: vêm CONTRA o jogador, acompanhando o cenário
// (antes ficavam paradas lá na frente, só derivando de ladinho).
// Três camadas: longe passa devagar, perto passa rápido por cima e dos
// lados, dando dimensão de movimento. Cada camada anda uma fração do
// movimento do mundo (parallax), some com fade e recicla lá no fundo.
// São 14 planos com a mesma textura desenhada em canvas: não pesa.
const CLOUD_LAYERS = [
  // longe: devagar, grande e suave; dissolve antes de ficar gigante
  { count: 5, parallax: [0.16, 0.24], x: 52, y: [22, 34], w: [24, 38],
    opacity: [0.5, 0.78], spawnZ: [-134, -120], startZ: [-126, -62],
    fadeIn: [-134, -112], fadeOutZ: -68, endZ: -48 },
  // meio: ritmo médio, atravessa o céu acompanhando a corrida
  { count: 5, parallax: [0.34, 0.46], x: 38, y: [18, 28], w: [18, 28],
    opacity: [0.72, 0.92], spawnZ: [-114, -100], startZ: [-98, -36],
    fadeIn: [-114, -92], fadeOutZ: -42, endZ: -24 },
  // perto: rápido, nasce dos lados e passa por cima da câmera
  { count: 4, parallax: [0.62, 0.82], x: [9, 24], sideOnly: true, y: [14, 22], w: [12, 20],
    opacity: [0.88, 1], spawnZ: [-92, -76], startZ: [-72, -12],
    fadeIn: [-92, -72], fadeOutZ: -18, endZ: 5 }
];
function cloudRand(range) { return range[0] + Math.random() * (range[1] - range[0]); }
function placeCloud(c, initialZ) { // (re)nasce lá no fundo, sorteando tudo
  const L = c.userData.layer;
  c.position.z = initialZ === undefined ? cloudRand(L.spawnZ) : initialZ;
  c.userData.side = Math.random() < 0.5 ? -1 : 1;
  c.userData.baseX = L.sideOnly
    ? c.userData.side * cloudRand(L.x)
    : (Math.random() * 2 - 1) * L.x;
  c.userData.baseY = cloudRand(L.y);
  const w = cloudRand(L.w);
  c.scale.set(w, w * (0.38 + Math.random() * 0.12), 1);
  c.userData.parallax = cloudRand(L.parallax);
  c.userData.baseOpacity = cloudRand(L.opacity);
  c.userData.drift = (0.18 + Math.random() * 0.42) * (Math.random() < 0.5 ? -1 : 1);
  c.rotation.z = (Math.random() - 0.5) * 0.06;
}
function updateClouds(dt, move) {
  for (const c of clouds) {
    const u = c.userData, L = u.layer;
    u.baseX += u.drift * dt; // ventinho de lado, mesmo parado no menu
    if (u.baseX > 74) u.baseX = -74; else if (u.baseX < -74) u.baseX = 74;
    c.position.z += move * u.parallax; // contra o jogador, no ritmo da camada
    if (c.position.z > L.endZ) placeCloud(c); // passou: recicla lá no fundo
    // chegando perto, sobe e abre pros lados: passa por cima, não na cara
    const passRaw = Math.max(0, Math.min(1, (c.position.z + 35) / 40));
    const passK = passRaw * passRaw * (3 - 2 * passRaw);
    c.position.x = u.baseX + curveOffset(c.position.z) * (0.45 + u.parallax * 0.45) +
      u.side * passK * (2 + u.parallax * 5);
    c.position.y = u.baseY + passK * (1.5 + u.parallax * 4.5);
    const fadeIn = Math.max(0, Math.min(1,
      (c.position.z - L.fadeIn[0]) / (L.fadeIn[1] - L.fadeIn[0])));
    const fadeOut = Math.max(0, Math.min(1,
      (L.endZ - c.position.z) / (L.endZ - L.fadeOutZ)));
    c.material.opacity = u.baseOpacity * Math.min(fadeIn, fadeOut);
    c.visible = c.material.opacity > 0.01;
  }
}
// ---- horizonte fechado: montanhas lá ao fundo + mata distante
// O campo de visão ficava aberto/vazio lá longe. Agora: cordilheira em
// dois planos desenhados, faixa de mata em silhueta fechando o fundo da
// pista e fileiras de árvores fictícias 2D (billboards com textura em
// canvas) dos dois lados, entre as árvores 3D de perto e as montanhas.
// Poucos planos com textura compartilhada: não pesa no celular. Tudo
// acompanha a curva (perto dobra mais, montanha quase nada) e escurece
// junto na mata fechada (blendZone tinge os materiais do horizonte).
function horizonMat(tex, kind, opacity, cutout) {
  const m = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: opacity === undefined ? 1 : opacity,
    depthWrite: !!cutout, fog: false, side: THREE.DoubleSide
  });
  if (cutout) m.alphaTest = 0.06;
  horizonMats.push({ mat: m, kind, base: m.color.clone(), tmp: new THREE.Color() });
  return m;
}
function placeDistantTree(m, z) { // (re)nasce lá no fundo, sorteando tamanho/lado
  const u = m.userData;
  if (z !== undefined) m.position.z = z;
  u.absX = u.xMin + Math.random() * (u.xMax - u.xMin);
  const w = u.wMin + Math.random() * (u.wMax - u.wMin);
  const h = u.hMin + Math.random() * (u.hMax - u.hMin);
  u.flip = Math.random() < 0.5 ? -1 : 1; // mesma textura, espelhada
  m.scale.set(w * u.flip, h, 1);
  m.position.y = h / 2 - 0.4;
}
function buildHorizon() {
  // céu em degradê atrás de tudo (tinge junto na mata fechada)
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(360, 132),
    horizonMat(TEX.sky, 'cloud', 1, false));
  sky.position.set(0, 34, -146);
  sky.renderOrder = -6;
  sky.userData.curve = 0.14;
  scene.add(sky); mountains.push(sky);
  const layers = [
    // cordilheira longe e perto (a perto espelhada, pra não repetir)
    { tex: TEX.mountainRange, kind: 'mountain', w: 300, h: 46, y: 16.5, z: -132, flip: 1, opacity: 0.86, curve: 0.26, order: -4 },
    { tex: TEX.mountainRange, kind: 'mountain', w: 262, h: 34, y: 12, z: -116, flip: -1, opacity: 0.9, curve: 0.36, order: -3 },
    // faixa de mata fechando o fundo, em duas profundidades
    { tex: TEX.distantForest, kind: 'forest', w: 244, h: 20, y: 6.8, z: -102, flip: 1, opacity: 0.9, curve: 0.48, order: -2 },
    { tex: TEX.distantForest, kind: 'forest', w: 224, h: 15, y: 4.8, z: -94, flip: -1, opacity: 1, curve: 0.58, order: -1 }
  ];
  layers.forEach((L) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w, L.h),
      horizonMat(L.tex, L.kind, L.opacity, false));
    m.scale.x = L.flip;
    m.position.set(0, L.y, L.z);
    m.renderOrder = L.order; // atrás das nuvens e do cenário
    m.userData.curve = L.curve;
    scene.add(m); mountains.push(m);
  });
  // árvores distantes 2D dos dois lados: fileira de dentro e de fora,
  // reciclando com o movimento em parallax (longe anda mais devagar).
  // As árvores 3D continuam só perto da pista, como já estavam.
  const clumpGeo = new THREE.PlaneGeometry(1, 1); // tamanho vem do scale
  const clumpMats = [0xffffff, 0xdcefd2, 0xbcd8ae].map((tint) => {
    const m = horizonMat(TEX.treeClump, 'forest', 1, true);
    m.color.set(tint);
    horizonMats[horizonMats.length - 1].base.set(tint); // tom próprio da fileira
    return m;
  });
  const rows = [
    { count: 8, step: 16, xMin: 14.5, xMax: 19, wMin: 11, wMax: 15, hMin: 7, hMax: 9.5, parallax: 0.86, startZ: 8 },
    { count: 7, step: 19, xMin: 23, xMax: 31, wMin: 15, wMax: 21, hMin: 9, hMax: 13, parallax: 0.68, startZ: 4 }
  ];
  rows.forEach((row, ri) => {
    for (const side of [-1, 1]) {
      for (let i = 0; i < row.count; i++) {
        const m = new THREE.Mesh(clumpGeo, clumpMats[(i + ri + (side > 0 ? 1 : 0)) % clumpMats.length]);
        m.userData = { side, xMin: row.xMin, xMax: row.xMax, wMin: row.wMin, wMax: row.wMax,
          hMin: row.hMin, hMax: row.hMax, parallax: row.parallax, span: row.count * row.step };
        placeDistantTree(m, row.startZ - i * row.step - Math.random() * 5);
        scene.add(m); distantTrees.push(m);
      }
    }
  });
  updateHorizon(0); // posição certa já no primeiro quadro
}
function updateHorizon(move, t) {
  for (const m of mountains) // montanha/mata do fundo: só acompanha a curva
    m.position.x = curveOffset(m.position.z) * m.userData.curve;
  for (const m of distantTrees) {
    const u = m.userData;
    m.position.z += move * u.parallax; // vem contra, no ritmo da fileira
    if (m.position.z > 14) { m.position.z -= u.span; placeDistantTree(m); } // recicla lá no fundo
    m.position.x = u.side * u.absX + curveOffset(m.position.z) * 0.82;
    m.rotation.z = Math.sin((t || 0) * 0.9 + m.position.z * 0.12 + u.side) * 0.009; // mata distante balançando
  }
}
// ---- vida no ar: poeira da estrada + folhinhas voando + passarinhos
// Um Points só (110 pontinhos reaproveitados, sem alocar por quadro) e
// 6 passarinhos de duas asinhas: bonito e leve pra transmissão a 30 FPS.
function buildSkyLife() {
  const N = 110;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const seeds = new Float32Array(N * 2);
  const dust = [[0.92, 0.76, 0.5], [0.85, 0.66, 0.4], [0.98, 0.85, 0.6]];
  const leaves = [[0.35, 0.85, 0.3], [0.98, 0.82, 0.2], [1, 0.45, 0.6], [0.55, 0.95, 0.4]];
  for (let i = 0; i < N; i++) {
    const isDust = i < 55;
    pos[i * 3] = (Math.random() * 2 - 1) * (isDust ? 4.6 : 8.5);
    pos[i * 3 + 1] = isDust ? 0.12 + Math.random() * 0.85 : 0.7 + Math.random() * 3.4;
    pos[i * 3 + 2] = 6 - Math.random() * 52;
    const c = (isDust ? dust : leaves)[i % (isDust ? dust.length : leaves.length)];
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    seeds[i * 2] = Math.random() * Math.PI * 2;
    seeds[i * 2 + 1] = 0.5 + Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  ambientParticles = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.17, map: TEX.cloud, vertexColors: true, transparent: true,
    opacity: 0.78, depthWrite: false, sizeAttenuation: true
  }));
  ambientParticles.userData.seeds = seeds;
  ambientParticles.frustumCulled = false;
  scene.add(ambientParticles);
  // passarinhos longe cruzando o céu, asinhas batendo
  for (let i = 0; i < 6; i++) {
    const bird = new THREE.Group();
    const wingMat = new THREE.MeshBasicMaterial({ color: 0x1d4e6b, fog: false });
    [-1, 1].forEach((side) => {
      const pivot = new THREE.Group();
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.07, 0.22), wingMat);
      wing.position.x = side * 0.42;
      pivot.add(wing); pivot.userData.side = side;
      bird.add(pivot);
    });
    bird.position.set(-38 + i * 13, 17 + (i % 3) * 3.2, -78 - (i % 2) * 14);
    bird.userData.phase = i * 1.73;
    bird.userData.speed = 1.5 + (i % 3) * 0.45;
    scene.add(bird); skyBirds.push(bird);
  }
}
function updateSkyLife(dt, move, t) {
  if (ambientParticles) {
    const pos = ambientParticles.geometry.attributes.position;
    const arr = pos.array, seeds = ambientParticles.userData.seeds;
    for (let i = 0; i < pos.count; i++) {
      const ph = seeds[i * 2], sp = seeds[i * 2 + 1];
      arr[i * 3 + 2] += move * 0.96 + dt * sp * 0.55; // vem contra, com o vento
      arr[i * 3] += Math.sin(t * 2.1 + ph) * dt * 0.42; // folhinha dançando
      arr[i * 3 + 1] += Math.cos(t * 1.7 + ph * 1.3) * dt * 0.22;
      if (arr[i * 3 + 1] < 0.08) arr[i * 3 + 1] = 0.08;
      if (arr[i * 3 + 2] > 7) { // passou da câmera: recicla lá na frente
        arr[i * 3 + 2] -= 53;
        arr[i * 3] = (Math.random() * 2 - 1) * (i < 55 ? 4.6 : 8.5);
        arr[i * 3 + 1] = i < 55 ? 0.12 + Math.random() * 0.85 : 0.7 + Math.random() * 3.4;
      }
    }
    pos.needsUpdate = true;
  }
  for (const bird of skyBirds) {
    bird.position.x += dt * bird.userData.speed;
    bird.position.y += Math.sin(t * 2.4 + bird.userData.phase) * dt * 0.35;
    if (bird.position.x > 44) bird.position.x = -44;
    const flap = Math.sin(t * 9 + bird.userData.phase) * 0.55;
    bird.children.forEach((pivot) => { pivot.rotation.z = pivot.userData.side * flap; });
  }
}
const clock = { last: 0 };
const arrowGoal = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
const arrowDir = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
// Teto de 30 FPS: quadro constante pro encoder da live (a tela pode ser
// 60/90/120Hz, mas o jogo atualiza e desenha a 30 — metade do trabalho
// de GPU/CPU e ritmo estável pra transmissão, sem travadinha pro público)
const TARGET_FPS = 30;
const FRAME_MS = 1000 / TARGET_FPS;
let spawnTimer = 0, seedTimer = 0, sceneryTimer = 0, sceneryCount = 0;

// materiais e geometrias das primitivas são COMPARTILHADOS (cache):
// nascer obstáculo/cenário/bicho não aloca material nem geometria nova
// a cada spawn — menos lixo pro coletor e menos engasgo durante a live
const matCache = new Map(), geoCache = new Map();
function mat(color, map) {
  if (map) return new THREE.MeshLambertMaterial({ color, map });
  let m = matCache.get(color);
  if (!m) { m = new THREE.MeshLambertMaterial({ color }); matCache.set(color, m); }
  return m;
}
function sharedGeo(key, make) {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}
function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(sharedGeo('b' + w + ',' + h + ',' + d,
    () => new THREE.BoxGeometry(w, h, d)), mat(color));
  m.position.set(x || 0, y || 0, z || 0); return m;
}
function cyl(rt, rb, h, color, x, y, z, seg) {
  const sg = seg || 8;
  const m = new THREE.Mesh(sharedGeo('c' + rt + ',' + rb + ',' + h + ',' + sg,
    () => new THREE.CylinderGeometry(rt, rb, h, sg)), mat(color));
  m.position.set(x || 0, y || 0, z || 0); return m;
}
function cone(r, h, color, x, y, z) {
  const m = new THREE.Mesh(sharedGeo('k' + r + ',' + h,
    () => new THREE.ConeGeometry(r, h, 8)), mat(color));
  m.position.set(x || 0, y || 0, z || 0); return m;
}
function ball(r, color, x, y, z) {
  const m = new THREE.Mesh(sharedGeo('s' + r,
    () => new THREE.SphereGeometry(r, 10, 8)), mat(color));
  m.position.set(x || 0, y || 0, z || 0); return m;
}

function initThree() {
  renderer = new THREE.WebGLRenderer({ canvas: els.game, antialias: true,
    stencil: false, powerPreference: 'high-performance' });
  // teto de 1.5 no pixel ratio: tela retina não desenha pixel demais
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  // PCF comum (o "soft" custa bem mais por pixel e a diferença some na
  // transmissão; as sombrinhas redondas dos personagens continuam)
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  if ('toneMapping' in renderer && THREE.ACESFilmicToneMapping !== undefined) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping; // cor mais viva, sem estourar
    renderer.toneMappingExposure = 1.09; // luz suave de manhã, sem estourar
  }
  buildTextures();
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fd4f5);
  scene.fog = new THREE.Fog(0xcdeef2, 26, 92); // desfoque de fundo barato: névoa clarinha desfaz o longe, pista/personagem nítidos
  camera = new THREE.PerspectiveCamera(62, 1, 0.1, 160);
  camera.position.set(0, 5.4, 8.6);
  camera.lookAt(0, 1.4, -8);
  scene.add(camera); // pra pendurar braços/cocar da primeira pessoa nela
  hemi = new THREE.HemisphereLight(0xfff2d8, 0x6fbf57, 1.16); // céu creme + grama fofa scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffdfae, 1.42); // sol quentinho e suave
  sun.position.set(11, 19, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -20;
  sun.shadow.camera.near = 2; sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0006;
  scene.add(sun); scene.add(sun.target);

  // chão de grama + estrada de terra, segmentados pra dobrar nas curvas
  groundMat = texMat(TEX.grass);
  const groundGeo = new THREE.PlaneGeometry(110, 180, 6, 60);
  groundGeo.rotateX(-Math.PI / 2);
  groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.z = -62;
  groundMesh.receiveShadow = true;
  groundMesh.userData.basePos = groundGeo.attributes.position.array.slice();
  scene.add(groundMesh);

  roadMat = texMat(TEX.road);
  roadMat.userData.tex = TEX.road;
  const roadGeo = new THREE.PlaneGeometry(8.6, 180, 2, 72);
  roadGeo.rotateX(-Math.PI / 2);
  roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, 0.02, -62);
  roadMesh.receiveShadow = true;
  roadMesh.userData.basePos = roadGeo.attributes.position.array.slice();
  scene.add(roadMesh);

  // bordas vivas estilo diorama: canteiro de flores rosas colado na
  // pista + faixa de tufos de grama fofa logo atrás, dos dois lados.
  // São 4 planos longos segmentados (dobram na curva e rolam com a
  // textura junto do cenário): flores sem centenas de objetos.
  [[-4.95, TEX.flowerBed, 1.7, 0.045], [4.95, TEX.flowerBed, 1.7, 0.045],
   [-6.35, TEX.grassTuft, 2.3, 0.035], [6.35, TEX.grassTuft, 2.3, 0.035]
  ].forEach(([x, tex, wdt, y]) => {
    const geo = new THREE.PlaneGeometry(wdt, 180, 1, 72);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
      map: tex, transparent: true, alphaTest: 0.04, depthWrite: false
    }));
    m.position.set(x, y, -62);
    m.renderOrder = 1;
    m.userData.basePos = geo.attributes.position.array.slice();
    scene.add(m); edgeDecor.push(m);
  });

  // horizonte fechado (montanhas + mata distante 2D) + nuvens em parallax
  buildHorizon();
  const cloudGeo = new THREE.PlaneGeometry(1, 1); // tamanho vem do scale
  CLOUD_LAYERS.forEach((layer, li) => {
    for (let i = 0; i < layer.count; i++) {
      // material próprio por nuvem pro fade de entrada/saída (textura é a mesma)
      const c = new THREE.Mesh(cloudGeo, new THREE.MeshBasicMaterial({
        map: TEX.cloud, transparent: true, depthWrite: false, fog: false
      }));
      c.userData.layer = layer;
      c.renderOrder = li + 1; // camada perto desenha por cima da longe
      // já nasce espalhada pela pista, pra ter nuvem passando desde o começo
      const startZ = layer.startZ[0] +
        ((i + 0.15 + Math.random() * 0.7) / layer.count) * (layer.startZ[1] - layer.startZ[0]);
      placeCloud(c, startZ);
      scene.add(c); clouds.push(c);
    }
  });
  updateClouds(0, 0); // posiciona/opacidade certa já no primeiro quadro
  buildSkyLife();
  buildRunner(); buildCompanions(); buildJaguar(); buildFirstPersonOverlay();
  for (let i = 0; i < 26; i++) spawnScenery(-8 - i * 4.2);
  resize();
}

function buildRunner() {
  runner = new THREE.Group();
  runnerPose = new THREE.Group(); runner.add(runnerPose);
  // Personagem = imagem substituível (img/personagem.png), recortada em
  // partes por máscara (corpo, braços e pernas) pra animar a corrida de
  // verdade: perna pra frente/braço contrário, no ritmo da velocidade.
  // Trocar o arquivo troca o personagem; os recortes seguem as proporções
  // da arte de costas (ombros ~37% da altura, quadril ~74%).
  const mirror = (poly) => poly.map((pt) => [1 - pt[0], pt[1]]);
  const armL = [[0.404,0.368],[0.378,0.357],[0.331,0.412],[0.269,0.522],[0.218,0.588],
    [0.205,0.647],[0.233,0.660],[0.260,0.632],[0.276,0.588],[0.336,0.512],[0.373,0.459],[0.391,0.409]];
  const legL = [[0.407,0.743],[0.487,0.743],[0.484,0.882],[0.476,0.963],[0.487,0.997],
    [0.364,1.0],[0.373,0.971],[0.415,0.941],[0.411,0.853]];
  const PARTS = [
    // nome, junta [x,y] na imagem, polígono do recorte, z (ordem de desenho)
    ['legL', [0.447, 0.735], legL, 0],
    ['legR', [0.553, 0.735], mirror(legL), 0],
    ['body', [0.5, 0.72], null, 0.012],
    ['armL', [0.385, 0.375], armL, 0.024],
    ['armR', [0.615, 0.375], mirror(armL), 0.024]
  ];
  const W = 2.14, H = 2.6, CY = 1.35; // mais encorpado: presença sem tampar a pista (faixas a 2,2)
  // mortal no pulo: pivô no centro do corpo; durante o giro as partes
  // somem e entram as artes inteiras (costas/lado/frente) alternando
  flipGroup = new THREE.Group(); flipGroup.position.y = CY; runnerPose.add(flipGroup);
  [['costas', 'img/personagem.png', 2.1], ['frente', 'img/personagem_frente.png', 1.52],
   ['lado', 'img/personagem_lado.png', 0.55]].forEach(([name, src, wdt]) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wdt, H),
      new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.08,
        side: THREE.DoubleSide, visible: false }));
    mesh.castShadow = true; mesh.visible = false;
    flipGroup.add(mesh); flipMeshes[name] = mesh;
    new THREE.TextureLoader().load(src, (tex) => {
      if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
      mesh.material.map = tex; mesh.material.visible = true; mesh.material.needsUpdate = true;
    });
  });
  PARTS.forEach(([name, joint, poly, z]) => {
    const jx = (joint[0] - 0.5) * W, jy = CY + (0.5 - joint[1]) * H;
    const geo = new THREE.PlaneGeometry(W, H);
    geo.translate(-jx, CY - jy, 0); // pivô na junta (ombro/quadril/cintura)
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, visible: false
    }));
    mesh.position.set(jx, jy - CY, z); // dentro do pivô do mortal
    mesh.castShadow = true;
    mesh.userData.poly = poly;
    flipGroup.add(mesh);
    runnerParts[name] = mesh;
  });
  const tracePoly = (cx, poly, w, h) => {
    cx.beginPath();
    poly.forEach((pt, i) => i ? cx.lineTo(pt[0] * w, pt[1] * h) : cx.moveTo(pt[0] * w, pt[1] * h));
    cx.closePath();
  };
  new THREE.TextureLoader().load('img/personagem.png', (tex) => {
    const img = tex.image, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    PARTS.forEach(([name, , poly]) => {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d');
      if (poly) { tracePoly(cx, poly, w, h); cx.clip(); cx.drawImage(img, 0, 0); }
      else { // corpo = arte inteira menos braços e pernas
        cx.drawImage(img, 0, 0);
        cx.globalCompositeOperation = 'destination-out';
        [armL, mirror(armL), legL, mirror(legL)].forEach((p) => { tracePoly(cx, p, w, h); cx.fill(); });
      }
      const partTex = new THREE.CanvasTexture(cv);
      if ('colorSpace' in partTex) partTex.colorSpace = THREE.SRGBColorSpace;
      const mesh = runnerParts[name];
      mesh.material.map = partTex; mesh.material.visible = true; mesh.material.needsUpdate = true;
      mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking, map: partTex, alphaTest: 0.08
      });
    });
  });
  // sombra simples
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.66, 18),
    new THREE.MeshBasicMaterial({ color: 0x14300f, transparent: true, opacity: 0.34 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; shadow.name = 'shadow';
  shadow.scale.set(1.18, 0.82, 1); // sombra mais larga, acompanha o corpo
  runner.add(shadow);
  scene.add(runner);
}

// Primeira pessoa (mãos fazendo coração): braços balançando nas bordas
// de baixo da tela e pontas das penas do cocar azul nas bordas de cima,
// pendurados na câmera. Só aparecem na transição, sem tampar o centro.
function buildFirstPersonOverlay() {
  fpOverlay = new THREE.Group();
  fpOverlay.position.set(0, 0, -0.62);
  fpOverlay.visible = false;
  const fpMat = (color) => {
    const m = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0, depthTest: false, depthWrite: false
    });
    fpParts.mats.push(m); return m;
  };
  const skin = fpMat(0x9a5a33), skinDark = fpMat(0x7c4525);
  const seedRed = fpMat(0xd62828), seedBlack = fpMat(0x241611);
  const featherMats = [fpMat(0x123f8f), fpMat(0x1769c9), fpMat(0x35a7e8)];
  [-1, 1].forEach((side) => {
    // braço vindo do canto de baixo, mão balançando no ritmo da passada
    const arm = new THREE.Group();
    arm.userData.side = side;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.062, 0.46, 10), skin);
    forearm.position.set(-side * 0.07, 0.1, 0);
    forearm.rotation.z = side * 0.62; // diagonal, do canto pra dentro
    arm.add(forearm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 9), skinDark);
    hand.position.set(-side * 0.2, 0.28, -0.015);
    hand.scale.set(0.88, 1.12, 0.62);
    arm.add(hand);
    // dedinhos enrolados de quem corre de punho fechado
    for (let i = 0; i < 3; i++) {
      const finger = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), skin);
      finger.position.set(-side * (0.23 - i * 0.035), 0.345 - Math.abs(i - 1) * 0.012, -0.045);
      arm.add(finger);
    }
    // pulseira de sementes vermelhas e pretas no pulso
    for (let i = 0; i < 7; i++) {
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6),
        i % 2 ? seedBlack : seedRed);
      const a = (i / 7) * Math.PI * 2;
      seed.position.set(-side * 0.145 + Math.cos(a) * 0.052,
        0.205 + Math.sin(a) * 0.052, -0.01 + Math.sin(a) * 0.018);
      arm.add(seed);
    }
    fpOverlay.add(arm); fpParts.arms.push(arm);
    // pontas das penas do cocar azul descendo dos cantos de cima
    const fan = new THREE.Group(); fan.userData.side = side;
    for (let i = 0; i < 4; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(side * i * 0.045, 0.055 - i * 0.018, 0.01 * i);
      const feather = new THREE.Mesh(
        new THREE.ConeGeometry(0.038 - i * 0.004, 0.34 - i * 0.035, 8),
        featherMats[i % featherMats.length]);
      feather.scale.z = 0.34;
      feather.position.y = -0.13;
      feather.rotation.x = Math.PI; // ponta pra baixo, entrando na tela
      pivot.add(feather);
      pivot.rotation.z = side * (0.52 - i * 0.24); // leque abrindo pro canto
      pivot.userData.baseRotZ = pivot.rotation.z;
      pivot.userData.phase = i * 0.7 + (side > 0 ? 1.4 : 0);
      fan.add(pivot); fpParts.feathers.push(pivot);
    }
    fpOverlay.add(fan);
    if (side < 0) fpParts.fanL = fan; else fpParts.fanR = fan;
  });
  fpOverlay.traverse((o) => { if (o.isMesh) o.renderOrder = 30; });
  camera.add(fpOverlay);
}
// Posiciona/anima braços e cocar conforme a tela (retrato x paisagem)
// e a passada; opacidade acompanha a transição da câmera.
function updateFirstPersonOverlay(t) {
  if (!fpOverlay) return;
  const aspect = camera.aspect || 1;
  const edgeX = Math.min(0.62, 0.34 * aspect + 0.02); // canto sem sair da tela
  const scale = aspect < 0.8 ? 0.62 : aspect < 1.2 ? 0.85 : 1; // retrato: braço menor, mão não vai pro meio
  fpOverlay.visible = firstPersonK > 0.02;
  if (!fpOverlay.visible) return;
  fpParts.mats.forEach((m) => { m.opacity = Math.min(1, firstPersonK * 1.25); });
  fpParts.arms.forEach((arm) => {
    const side = arm.userData.side;
    const swing = Math.sin(runPhase + (side < 0 ? Math.PI : 0)) * runAmp; // mesma fase da passada
    arm.scale.setScalar(scale);
    arm.position.set(
      side * edgeX * (1 - mountK * 0.28), // montado: mãos mais juntas, segurando
      -0.37 + swing * 0.045 + airK * 0.13 - slideK * 0.07 - mountK * 0.03,
      0);
    arm.rotation.z = side * (0.08 + swing * 0.21) - slideK * side * 0.22;
    arm.rotation.x = -airK * 0.25 + slideK * 0.3;
  });
  [fpParts.fanL, fpParts.fanR].forEach((fan) => {
    if (!fan) return;
    const side = fan.userData.side;
    fan.scale.setScalar(scale);
    fan.position.set(side * edgeX * 0.96,
      0.39 + Math.abs(Math.sin(runPhase)) * 0.018 * runAmp - slideK * 0.05, 0);
    fan.rotation.z = side * Math.sin(t * 2.3) * 0.025;
  });
  fpParts.feathers.forEach((pivot) => {
    pivot.rotation.z = pivot.userData.baseRotZ +
      Math.sin(t * 5.2 + pivot.userData.phase) * 0.035 * (0.4 + runAmp);
  });
}

function buildCompanions() {
  // capivara de montaria (presente Capivara: ele monta nela por 10s)
  capyMesh = new THREE.Group();
  const capyBody = new THREE.Group(); capyParts.body = capyBody; capyMesh.add(capyBody);
  const fur = texMat(TEX.capybara), furDark = texMat(TEX.capybara, 0xcbb59a);
  const torso = ball(0.56, 0xffffff, 0, 0.74, 0.08); torso.material = fur; torso.scale.set(0.95, 0.85, 1.65); capyBody.add(torso);
  const rump = ball(0.5, 0xffffff, 0, 0.76, 0.72); rump.material = furDark; rump.scale.set(0.95, 0.9, 0.95); capyBody.add(rump);
  const chest = ball(0.48, 0xffffff, 0, 0.74, -0.62); chest.material = fur; chest.scale.set(0.92, 0.9, 1); capyBody.add(chest);
  // manta listrada nas costas, onde ele senta
  const blanket = box(1.02, 0.13, 1.0, 0xffffff, 0, 1.17, 0.12);
  blanket.material = texMat(TEX.blanket); blanket.rotation.x = 0.04; capyBody.add(blanket);
  // cabeça: focinho quadrado de capivara, orelhinhas e olhos dos lados
  const head = new THREE.Group(); head.position.set(0, 0.94, -1.12); capyParts.head = head; capyBody.add(head);
  const skull = ball(0.34, 0xffffff, 0, 0, 0.08); skull.material = fur; skull.scale.set(0.92, 0.95, 1.15); head.add(skull);
  const snout = box(0.46, 0.42, 0.55, 0xffffff, 0, -0.1, -0.34); snout.material = furDark; head.add(snout);
  head.add(box(0.3, 0.14, 0.08, 0x4a2f1a, 0, 0.02, -0.64)); // focinho
  head.add(box(0.16, 0.12, 0.05, 0xffffff, 0, -0.32, -0.6)); // dentinhos
  [-1, 1].forEach((sd) => {
    head.add(ball(0.055, 0x140b04, sd * 0.29, 0.14, -0.18));
    const ear = ball(0.11, 0xffffff, sd * 0.22, 0.34, 0.16); ear.material = furDark; ear.scale.set(1, 1, 0.45); head.add(ear);
  });
  capyBody.add(ball(0.1, 0x6e4525, 0, 0.78, 1.18)); // rabinho
  // patas articuladas pro galope
  [[-0.34, -0.62, 0], [0.34, -0.62, 0.4], [-0.36, 0.68, Math.PI], [0.36, 0.68, Math.PI + 0.4]]
    .forEach(([x, z, phase]) => {
      const pivot = new THREE.Group(); pivot.position.set(x, 0.56, z); capyBody.add(pivot);
      const upper = cyl(0.13, 0.1, 0.4, 0xffffff, 0, -0.18, 0); upper.material = fur; pivot.add(upper);
      const lower = new THREE.Group(); lower.position.set(0, -0.36, 0); pivot.add(lower);
      const shin = cyl(0.09, 0.075, 0.3, 0xffffff, 0, -0.14, 0); shin.material = furDark; lower.add(shin);
      const paw = ball(0.11, 0x5d3d1e, 0, -0.3, -0.04); paw.scale.set(1, 0.6, 1.4); lower.add(paw);
      capyParts.legs.push({ pivot, lower, phase });
    });
  capyMesh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const capyShadow = new THREE.Mesh(new THREE.CircleGeometry(0.72, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26 }));
  capyShadow.rotation.x = -Math.PI / 2; capyShadow.position.y = 0.03; capyShadow.scale.set(1, 1.8, 1);
  capyShadow.name = 'capy-shadow'; capyMesh.add(capyShadow);
  capyMesh.visible = false; scene.add(capyMesh);

  // macaco da rosa: aparece no cipó do lado ESQUERDO da pista (a
  // notificação do presente fica à direita, então ele não some atrás
  // das palavras) e joga as cascas com o braço voltado pra pista
  monkeyMesh = new THREE.Group();
  const branch = cyl(0.13, 0.18, 3.6, 0xffffff, -1.35, 0, -0.18);
  branch.material = texMat(TEX.bark); branch.rotation.z = -(Math.PI / 2 - 0.08);
  monkeyMesh.add(branch);
  const vine = cyl(0.045, 0.06, 6.4, 0x3e7d3a, -0.62, 3.25, -0.22);
  vine.rotation.z = -0.07; monkeyMesh.add(vine);
  [[-2.35, 0.28, -0.2, 0.62], [-2.85, 0.05, -0.3, 0.78], [-0.78, 3.7, -0.2, 0.42],
   [-0.42, 4.65, -0.24, 0.5]].forEach((p) => {
    const leafBall = ball(p[3], 0xffffff, p[0], p[1], p[2]);
    leafBall.material = texMat(TEX.leaf); leafBall.scale.y = 0.72;
    monkeyMesh.add(leafBall);
  });
  const monkeyBody = new THREE.Group();
  monkeyBody.position.y = 0.12; monkeyParts.body = monkeyBody; monkeyMesh.add(monkeyBody);
  const monkeyFur = mat(0x7a4a28), monkeyDark = mat(0x5d371d), monkeyTan = mat(0xe8bd8a);
  const mTorso = ball(0.52, 0x7a4a28, 0, 0.72, 0);
  mTorso.material = monkeyFur; mTorso.scale.set(0.9, 1.05, 0.78); monkeyBody.add(mTorso);
  const mBelly = ball(0.38, 0xe8bd8a, 0, 0.66, 0.31);
  mBelly.material = monkeyTan; mBelly.scale.set(0.78, 0.98, 0.48); monkeyBody.add(mBelly);
  const mHead = new THREE.Group();
  mHead.position.set(0, 1.55, 0.03); monkeyParts.head = mHead; monkeyBody.add(mHead);
  const mSkull = ball(0.43, 0x7a4a28, 0, 0, 0);
  mSkull.material = monkeyFur; mSkull.scale.set(0.96, 0.92, 0.9); mHead.add(mSkull);
  const mFace = ball(0.34, 0xe8bd8a, 0, -0.03, 0.27);
  mFace.material = monkeyTan; mFace.scale.set(0.9, 0.82, 0.55); mHead.add(mFace);
  const mMuzzle = ball(0.22, 0xf2d2a4, 0, -0.17, 0.45);
  mMuzzle.scale.set(1.18, 0.66, 0.66); mHead.add(mMuzzle);
  [-1, 1].forEach((sd) => {
    const ear = ball(0.19, 0x7a4a28, sd * 0.43, 0.08, 0.02);
    ear.material = monkeyFur; ear.scale.set(0.55, 1, 0.8); mHead.add(ear);
    const innerEar = ball(0.11, 0xe8bd8a, sd * 0.5, 0.08, 0.08);
    innerEar.material = monkeyTan; innerEar.scale.set(0.35, 0.85, 0.65); mHead.add(innerEar);
    mHead.add(ball(0.105, 0xffffff, sd * 0.16, 0.12, 0.43));
    mHead.add(ball(0.055, 0x140b04, sd * 0.16, 0.12, 0.52));
    const brow = box(0.2, 0.045, 0.04, 0x3a2410, sd * 0.17, 0.27, 0.46);
    brow.rotation.z = sd * -0.28; mHead.add(brow); // cara de travesso
    mHead.add(ball(0.035, 0x8a5a35, sd * 0.07, -0.1, 0.62)); // narina
  });
  const mouth = box(0.3, 0.055, 0.04, 0x5d2f1d, 0, -0.29, 0.59);
  mouth.rotation.z = 0.08; mHead.add(mouth);
  mHead.add(box(0.2, 0.055, 0.035, 0xffffff, 0, -0.335, 0.585)); // dentinhos
  // braço esquerdo segurando o cipó; direito (pra pista) arremessa
  const holdArm = new THREE.Group(); holdArm.position.set(-0.48, 1.12, 0.05); monkeyBody.add(holdArm);
  const holdUpper = cyl(0.11, 0.09, 1.0, 0x7a4a28, -0.1, 0.46, 0);
  holdUpper.material = monkeyFur; holdUpper.rotation.z = 0.22; holdArm.add(holdUpper);
  holdArm.add(ball(0.14, 0xe8bd8a, -0.21, 0.96, 0.02));
  const throwArm = new THREE.Group();
  throwArm.position.set(0.5, 1.15, 0.14); monkeyParts.throwArm = throwArm; monkeyBody.add(throwArm);
  const throwUpper = cyl(0.11, 0.09, 0.72, 0x7a4a28, 0, -0.34, 0);
  throwUpper.material = monkeyFur; throwArm.add(throwUpper);
  const throwFore = new THREE.Group(); throwFore.position.y = -0.66; throwArm.add(throwFore);
  const foreMesh = cyl(0.09, 0.075, 0.56, 0x6b3f22, 0, -0.26, 0);
  foreMesh.material = monkeyDark; throwFore.add(foreMesh);
  throwFore.add(ball(0.14, 0xe8bd8a, 0, -0.56, 0.02)); // mão
  const heldPeel = makeBananaPeel();
  heldPeel.scale.setScalar(0.82); heldPeel.position.set(0, -0.68, 0.1);
  heldPeel.rotation.x = 0.5; monkeyParts.heldPeel = heldPeel; throwFore.add(heldPeel);
  [-1, 1].forEach((sd) => { // perninhas penduradas do tronco
    const legPivot = new THREE.Group(); legPivot.position.set(sd * 0.3, 0.3, 0.08); monkeyBody.add(legPivot);
    const thigh = cyl(0.13, 0.1, 0.58, 0x7a4a28, sd * 0.08, -0.24, 0.05);
    thigh.material = monkeyFur; thigh.rotation.z = sd * 0.28; legPivot.add(thigh);
    const shin = cyl(0.09, 0.075, 0.5, 0x6b3f22, sd * 0.2, -0.62, 0.12);
    shin.material = monkeyDark; shin.rotation.x = -0.25; legPivot.add(shin);
    const foot = ball(0.13, 0xe8bd8a, sd * 0.22, -0.9, 0.24);
    foot.scale.set(0.85, 0.55, 1.45); legPivot.add(foot);
  });
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.28, 0.42, -0.34), new THREE.Vector3(-0.78, 0.28, -0.48),
    new THREE.Vector3(-1.02, 0.72, -0.42), new THREE.Vector3(-0.82, 1.12, -0.3)
  ]);
  const monkeyTail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.065, 7), monkeyDark);
  monkeyParts.tail = monkeyTail; monkeyBody.add(monkeyTail);
  monkeyMesh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const monkeyShadow = new THREE.Mesh(new THREE.CircleGeometry(0.62, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.24 }));
  monkeyShadow.rotation.x = -Math.PI / 2; monkeyShadow.position.y = -1.18;
  monkeyShadow.name = 'monkey-shadow'; monkeyMesh.add(monkeyShadow);
  monkeyMesh.visible = false; scene.add(monkeyMesh);

  // GG: preguiça pendurada num galho na beira esquerda da pista (a
  // notificação fica à direita), um pouco mais ao fundo que o macaco
  // da rosa pra os dois poderem aparecer juntos sem se tampar. Ela
  // fica pendurada pelos braços compridos e joga pedras com o braço
  // voltado pra pista, mirando a faixa em que o jogador estiver.
  slothMesh = new THREE.Group();
  const slothTrunk = cyl(0.3, 0.42, 7.4, 0xffffff, -2.15, 2.1, -0.25);
  slothTrunk.material = texMat(TEX.bark); slothMesh.add(slothTrunk);
  const slothBranch = cyl(0.13, 0.19, 4.6, 0xffffff, -0.25, 3.48, -0.18);
  slothBranch.material = texMat(TEX.bark);
  slothBranch.rotation.z = Math.PI / 2 - 0.05; slothMesh.add(slothBranch);
  [[-2.5, 5.15, -0.3, 0.95], [-1.55, 5.5, -0.35, 0.8], [1.55, 3.85, -0.3, 0.55],
   [-2.9, 4.1, -0.2, 0.7]].forEach((p) => {
    const leafBall = ball(p[3], 0xffffff, p[0], p[1], p[2]);
    leafBall.material = texMat(TEX.leaf); leafBall.scale.y = 0.72;
    slothMesh.add(leafBall);
  });
  const slothBody = new THREE.Group();
  slothBody.position.set(0, 0, 0); slothParts.body = slothBody; slothMesh.add(slothBody);
  const slothFur = mat(0x8a7a63), slothDark = mat(0x6b5b45), slothCream = mat(0xe9dcc3);
  const sTorso = ball(0.58, 0x8a7a63, 0, 1.92, 0);
  sTorso.material = slothFur; sTorso.scale.set(0.92, 1.18, 0.8); slothBody.add(sTorso);
  const sBelly = ball(0.42, 0xe9dcc3, 0, 1.82, 0.34);
  sBelly.material = slothCream; sBelly.scale.set(0.8, 1.05, 0.5); slothBody.add(sBelly);
  const sHead = new THREE.Group();
  sHead.position.set(0, 2.78, 0.08); slothParts.head = sHead; slothBody.add(sHead);
  const sSkull = ball(0.44, 0x8a7a63, 0, 0, 0);
  sSkull.material = slothFur; sSkull.scale.set(0.98, 0.92, 0.9); sHead.add(sSkull);
  const sFace = ball(0.36, 0xe9dcc3, 0, -0.03, 0.28);
  sFace.material = slothCream; sFace.scale.set(0.92, 0.84, 0.55); sHead.add(sFace);
  [-1, 1].forEach((sd) => { // máscara escura inclinada em volta dos olhos
    const patch = ball(0.15, 0x4a3a28, sd * 0.18, 0.1, 0.46);
    patch.scale.set(0.75, 1.35, 0.4); patch.rotation.z = sd * -0.5; sHead.add(patch);
    sHead.add(ball(0.055, 0x140b04, sd * 0.17, 0.12, 0.56));
    sHead.add(ball(0.02, 0xffffff, sd * 0.15, 0.16, 0.6));
  });
  sHead.add(ball(0.09, 0x3a2c1c, 0, -0.12, 0.58)); // focinho
  const sMouth = box(0.26, 0.045, 0.04, 0x5d4630, 0, -0.3, 0.55);
  sMouth.rotation.z = 0.1; sHead.add(sMouth); // sorrisinho sonolento
  // braço esquerdo comprido segurando o galho (ela vive pendurada)
  const slothHold = new THREE.Group(); slothHold.position.set(-0.5, 2.55, 0.05); slothBody.add(slothHold);
  const holdUpperS = cyl(0.11, 0.09, 1.05, 0x8a7a63, -0.08, 0.48, 0);
  holdUpperS.material = slothFur; holdUpperS.rotation.z = 0.16; slothHold.add(holdUpperS);
  slothHold.add(ball(0.15, 0x6b5b45, -0.16, 1.02, 0.02)); // garra no galho
  // braço direito (pra pista) arremessa as pedras: nasce apontando pra
  // cima segurando o galho e gira pra baixo no arremesso
  const slothThrow = new THREE.Group();
  slothThrow.position.set(0.52, 2.55, 0.12); slothParts.throwArm = slothThrow; slothBody.add(slothThrow);
  const throwUpperS = cyl(0.11, 0.09, 0.85, 0x8a7a63, 0, 0.4, 0);
  throwUpperS.material = slothFur; slothThrow.add(throwUpperS);
  const slothFore = new THREE.Group(); slothFore.position.y = 0.82; slothThrow.add(slothFore);
  const foreMeshS = cyl(0.09, 0.075, 0.6, 0x6b5b45, 0, 0.28, 0);
  foreMeshS.material = slothDark; slothFore.add(foreMeshS);
  slothFore.add(ball(0.14, 0xe9dcc3, 0, 0.62, 0.02)); // mão
  const heldRock = ball(0.24, 0xffffff, 0, 0.82, 0.06);
  heldRock.material = texMat(TEX.stone); heldRock.scale.set(1.1, 0.85, 1);
  slothParts.heldRock = heldRock; slothFore.add(heldRock);
  [-1, 1].forEach((sd) => { // perninhas penduradas, balançando devagar
    const legPivot = new THREE.Group(); legPivot.position.set(sd * 0.32, 1.35, 0.08);
    slothBody.add(legPivot);
    if (!slothParts.legs) slothParts.legs = [];
    slothParts.legs.push({ pivot: legPivot, side: sd });
    const thigh = cyl(0.14, 0.11, 0.6, 0x8a7a63, sd * 0.06, -0.28, 0.04);
    thigh.material = slothFur; thigh.rotation.z = sd * 0.2; legPivot.add(thigh);
    const foot = ball(0.14, 0xe9dcc3, sd * 0.16, -0.66, 0.18);
    foot.scale.set(0.85, 0.55, 1.4); legPivot.add(foot);
  });
  // plaquinha com nome (e fotinha em círculo) de quem mandou o GG
  Object.assign(slothParts, makeNameTag(4.55));
  slothMesh.add(slothParts.tag);
  slothMesh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const slothShadow = new THREE.Mesh(new THREE.CircleGeometry(0.75, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 }));
  slothShadow.rotation.x = -Math.PI / 2; slothShadow.position.y = 0.03;
  slothShadow.name = 'sloth-shadow'; slothMesh.add(slothShadow);
  slothMesh.visible = false; scene.add(slothMesh);
  // mini dino comilão: passa correndo na frente do corredor comendo
  // as mangas da pista, com plaquinha do nome/foto de quem mandou
  dinoMesh = new THREE.Group();
  const dinoBody = new THREE.Group(); dinoParts.body = dinoBody; dinoMesh.add(dinoBody);
  const dGreen = mat(0x3fae5a), dLight = mat(0x6fce7e), dDark = mat(0x2f8a45),
    dBelly = mat(0xf3e5b8), dSpike = mat(0xffd166);
  const db = ball(0.56, 0x3fae5a, 0, 0.88, 0.05); db.material = dGreen;
  db.scale.set(0.88, 0.98, 1.35); dinoBody.add(db);
  const dBel = ball(0.42, 0xf3e5b8, 0, 0.66, -0.18); dBel.material = dBelly;
  dBel.scale.set(0.72, 0.78, 1.05); dinoBody.add(dBel); // barriguinha clara
  // cabeça grande virada pra frente da pista (-z), boca que mastiga
  const dHead = new THREE.Group(); dHead.position.set(0, 1.42, -0.72);
  dinoParts.head = dHead; dinoBody.add(dHead);
  const dSkull = ball(0.42, 0x6fce7e, 0, 0.08, 0.02); dSkull.material = dLight;
  dSkull.scale.set(0.92, 0.9, 1.05); dHead.add(dSkull);
  const dSnout = ball(0.3, 0x6fce7e, 0, -0.06, -0.42); dSnout.material = dLight;
  dSnout.scale.set(0.95, 0.66, 1.15); dHead.add(dSnout); // focinho
  [-1, 1].forEach((sd) => { // olhos esbugalhados + narina
    const eyeW = ball(0.13, 0xffffff, sd * 0.24, 0.34, -0.22); dHead.add(eyeW);
    dHead.add(ball(0.062, 0x140b04, sd * 0.27, 0.36, -0.33));
    dHead.add(ball(0.035, 0x1e6b2e, sd * 0.13, 0.04, -0.72));
  });
  const dJaw = new THREE.Group(); dJaw.position.set(0, -0.24, -0.08);
  dinoParts.jaw = dJaw; dHead.add(dJaw);
  const jawMesh = ball(0.28, 0x3fae5a, 0, -0.06, -0.34); jawMesh.material = dGreen;
  jawMesh.scale.set(0.9, 0.45, 1.2); dJaw.add(jawMesh);
  const tongue = ball(0.16, 0xe63946, 0, 0.02, -0.42);
  tongue.scale.set(0.8, 0.3, 1.2); dJaw.add(tongue);
  for (let i = -2; i <= 2; i++) { // dentinhos de cima e de baixo
    const tooth = cone(0.04, 0.15, 0xffffff, i * 0.13, -0.26, -0.62);
    tooth.rotation.x = Math.PI; dHead.add(tooth);
    const toothLow = cone(0.035, 0.12, 0xffffff, i * 0.12, 0.06, -0.6);
    dJaw.add(toothLow);
  }
  // espinhos amarelos nas costas, da cabeça até o rabo
  [[0, 1.86, -0.55, 0.3], [0, 1.58, -0.18, 0.36], [0, 1.5, 0.24, 0.38],
   [0, 1.36, 0.62, 0.32], [0, 1.14, 0.95, 0.26]].forEach(([x, y, z, h]) => {
    const spike = cone(0.13, h, 0xffd166, x, y, z); spike.material = dSpike;
    spike.rotation.x = 0.35; dinoBody.add(spike); dinoParts.spikes.push(spike);
  });
  // bracinhos curtos balançando
  [-1, 1].forEach((sd) => {
    const arm = new THREE.Group(); arm.position.set(sd * 0.44, 1.08, -0.42);
    dinoBody.add(arm); dinoParts.arms.push({ pivot: arm, side: sd });
    const upper = cyl(0.09, 0.075, 0.44, 0x3fae5a, sd * 0.05, -0.2, -0.04);
    upper.material = dGreen; upper.rotation.z = sd * 0.25; arm.add(upper);
    const hand = ball(0.11, 0x6fce7e, sd * 0.12, -0.44, -0.1);
    hand.material = dLight; hand.scale.set(0.85, 0.7, 1.25); arm.add(hand);
  });
  // pernas fortes correndo, com pezão e garra
  [-1, 1].forEach((sd) => {
    const leg = new THREE.Group(); leg.position.set(sd * 0.3, 0.62, 0.22);
    dinoBody.add(leg); dinoParts.legs.push({ pivot: leg, side: sd });
    const thigh = ball(0.26, 0x3fae5a, 0, -0.18, 0.02); thigh.material = dGreen;
    thigh.scale.set(0.75, 1.15, 1.05); leg.add(thigh);
    const shin = cyl(0.11, 0.09, 0.5, 0x2f8a45, 0, -0.48, -0.02);
    shin.material = dDark; leg.add(shin);
    const foot = ball(0.16, 0x6fce7e, 0, -0.72, -0.16); foot.material = dLight;
    foot.scale.set(0.95, 0.45, 1.7); leg.add(foot);
    for (let i = -1; i <= 1; i++) {
      const claw = cone(0.04, 0.16, 0xffffff, i * 0.11, -0.74, -0.42);
      claw.rotation.x = -Math.PI / 2; leg.add(claw);
    }
  });
  // rabo comprido balançando atrás
  const dTail = new THREE.Group(); dTail.position.set(0, 0.92, 0.72);
  dinoParts.tail = dTail; dinoBody.add(dTail);
  const tailMesh = cone(0.3, 1.7, 0x2f8a45, 0, -0.08, 0.78); tailMesh.material = dDark;
  tailMesh.rotation.x = Math.PI / 2 + 0.18; dTail.add(tailMesh);
  const tailTip = cone(0.12, 0.5, 0xffd166, 0, -0.24, 1.62); tailTip.material = dSpike;
  tailTip.rotation.x = Math.PI / 2 + 0.18; dTail.add(tailTip);
  // plaquinha com nome (e fotinha em círculo) de quem mandou o dino:
  // sprite sempre de frente pra câmera, por cima dele
  Object.assign(dinoParts, makeNameTag(2.75));
  dinoMesh.add(dinoParts.tag);
  dinoMesh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const dinoShadow = new THREE.Mesh(new THREE.CircleGeometry(0.72, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.24 }));
  dinoShadow.rotation.x = -Math.PI / 2; dinoShadow.position.y = 0.03;
  dinoShadow.name = 'dino-shadow'; dinoMesh.add(dinoShadow);
  dinoMesh.visible = false; scene.add(dinoMesh);
  // nave do corgi: leva o corredor de volta pra largada (imagem da pesca)
  shipMesh = new THREE.Group();
  const tex = new THREE.TextureLoader().load('img/corgi_nave.png');
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  shipSprite = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.5),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05 }));
  shipMesh.add(shipSprite);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.7, 7, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x8ff7ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = -4.6; beam.name = 'beam'; shipMesh.add(beam);
  shipMesh.visible = false; scene.add(shipMesh);

  // arara do compartilhar: azul com vermelho e verde, asas batendo,
  // rabo longo e plaquinha com nome/fotinha de quem compartilhou.
  // Ela puxa o corredor pra cima e ele voa pegando mangas no céu.
  macawMesh = new THREE.Group();
  const macawBody = new THREE.Group(); macawParts.body = macawBody; macawMesh.add(macawBody);
  const blue = mat(0x1464d2), blueLight = mat(0x2f9be8), red = mat(0xe63946),
    green = mat(0x2fbf71), cream = mat(0xfff3d6), beakMat = mat(0x3a3f4a);
  const aBody = ball(0.42, 0x1464d2, 0, 0, 0.1); aBody.material = blue;
  aBody.scale.set(0.82, 0.78, 1.55); macawBody.add(aBody);
  const aChest = ball(0.34, 0xe63946, 0, -0.14, -0.38); aChest.material = red;
  aChest.scale.set(0.78, 0.72, 1.05); macawBody.add(aChest); // peito vermelho
  const aHead = new THREE.Group(); aHead.position.set(0, 0.3, -0.72);
  macawParts.head = aHead; macawBody.add(aHead);
  const aSkull = ball(0.3, 0x2f9be8, 0, 0, 0); aSkull.material = blueLight;
  aSkull.scale.set(0.92, 0.95, 1.05); aHead.add(aSkull);
  [-1, 1].forEach((sd) => { // bochecha clarinha + olho
    const cheek = ball(0.17, 0xfff3d6, sd * 0.2, -0.04, -0.16); cheek.material = cream;
    cheek.scale.set(0.55, 0.9, 0.95); aHead.add(cheek);
    aHead.add(ball(0.05, 0x140b04, sd * 0.24, 0.08, -0.2));
  });
  // bico curvo de arara: parte de cima em gancho + parte de baixo
  const beakTop = cone(0.17, 0.52, 0x3a3f4a, 0, -0.08, -0.42);
  beakTop.material = beakMat; beakTop.rotation.x = -Math.PI / 2 + 0.55; aHead.add(beakTop);
  const beakHook = cone(0.1, 0.34, 0x3a3f4a, 0, -0.3, -0.52);
  beakHook.material = beakMat; beakHook.rotation.x = Math.PI - 0.25; aHead.add(beakHook);
  const beakLow = cone(0.12, 0.3, 0x565d6b, 0, -0.3, -0.34);
  beakLow.rotation.x = -Math.PI / 2 + 0.25; aHead.add(beakLow);
  const crest = cone(0.14, 0.42, 0xe63946, 0, 0.38, 0.08); crest.material = red;
  crest.rotation.x = 0.7; aHead.add(crest); // topetinho vermelho
  // asas: pivô no ombro, penas em camadas azul/vermelho/verde
  [-1, 1].forEach((sd) => {
    const wing = new THREE.Group(); wing.position.set(sd * 0.3, 0.18, -0.12);
    macawBody.add(wing); macawParts.wings.push({ pivot: wing, side: sd });
    const feather = (len, wid, color, x, z, rz, ry) => {
      const f = ball(0.5, color, x, 0, z);
      f.material = color === 0x1464d2 ? blue : color === 0xe63946 ? red : green;
      f.scale.set(len, 0.09, wid); f.rotation.z = rz; f.rotation.y = ry;
      wing.add(f); return f;
    };
    feather(1.5, 0.62, 0x1464d2, sd * 0.78, 0.02, sd * -0.06, sd * -0.1); // asa azul
    feather(1.15, 0.5, 0xe63946, sd * 0.66, 0.16, sd * -0.03, sd * -0.16); // faixa vermelha
    feather(0.82, 0.4, 0x2fbf71, sd * 0.5, 0.28, 0, sd * -0.22); // faixa verde
    feather(0.9, 0.3, 0x1464d2, sd * 1.35, 0.3, sd * 0.1, sd * -0.42); // ponta da asa
  });
  // rabo longo de arara: penas compridas azul no meio, vermelha e verde dos lados
  [[0, 0x1464d2, 1.9, 0], [-0.16, 0xe63946, 1.55, 0.16], [0.16, 0x2fbf71, 1.55, -0.16],
   [-0.3, 0x2f9be8, 1.25, 0.3], [0.3, 0x1464d2, 1.25, -0.3]].forEach(([x, color, len, ry]) => {
    const pivot = new THREE.Group(); pivot.position.set(x, -0.02, 0.62); macawBody.add(pivot);
    const f = ball(0.5, color, 0, -0.06, len / 2);
    f.material = color === 0xe63946 ? red : color === 0x2fbf71 ? green : blue;
    f.scale.set(0.2, 0.07, len); pivot.add(f);
    pivot.rotation.y = ry; pivot.rotation.x = 0.12;
    macawParts.tail.push(pivot);
  });
  // pezinhos/garras pra baixo, onde o corredor segura
  [-1, 1].forEach((sd) => {
    const leg = cyl(0.05, 0.045, 0.42, 0x8a8f9a, sd * 0.18, -0.48, -0.05, 6);
    macawBody.add(leg);
    for (let i = -1; i <= 1; i++) {
      const toe = cone(0.045, 0.24, 0x3a3f4a, sd * 0.18 + i * 0.09, -0.74, -0.12);
      toe.material = beakMat; toe.rotation.x = -Math.PI / 2 + 0.5; toe.rotation.z = i * 0.35;
      macawBody.add(toe);
    }
  });
  // plaquinha com nome (e fotinha em círculo) de quem compartilhou:
  // sprite sempre de frente pra câmera, por cima da arara
  Object.assign(macawParts, makeNameTag(1.25));
  macawMesh.add(macawParts.tag);
  macawMesh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  macawMesh.visible = false; scene.add(macawMesh);
}
// Plaquinha com nome e fotinha em círculo (arara do compartilhar e
// dino comilão): sprite sempre de frente pra câmera, por cima do bicho.
function makeNameTag(y) {
  const tagCanvas = document.createElement('canvas');
  tagCanvas.width = 512; tagCanvas.height = 128;
  const tagTex = new THREE.CanvasTexture(tagCanvas);
  if ('colorSpace' in tagTex) tagTex.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tagTex, transparent: true, depthWrite: false
  }));
  tag.scale.set(3.4, 0.85, 1); tag.position.set(0, y, 0); tag.renderOrder = 5;
  return { tagCanvas, tagTex, tag };
}
function drawNameTag(parts, person, subtitle, fallbackColor, stillCurrent) {
  if (!parts.tagCanvas) return;
  const cv = parts.tagCanvas, cx = cv.getContext('2d');
  const name = String((person && person.from) || 'Visitante').slice(0, 22);
  const paint = (img) => {
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.fillStyle = 'rgba(24,16,8,.72)';
    cx.beginPath();
    if (cx.roundRect) cx.roundRect(6, 14, cv.width - 12, cv.height - 28, 48); else cx.rect(6, 14, cv.width - 12, cv.height - 28);
    cx.fill();
    cx.strokeStyle = '#ffd166'; cx.lineWidth = 5; cx.stroke();
    // fotinha em círculo
    cx.save();
    cx.beginPath(); cx.arc(64, 64, 42, 0, 7); cx.clip();
    if (img) cx.drawImage(img, 22, 22, 84, 84);
    else {
      cx.fillStyle = fallbackColor; cx.fillRect(22, 22, 84, 84);
      cx.fillStyle = '#fff'; cx.font = 'bold 52px system-ui, sans-serif';
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(name.trim().charAt(0).toUpperCase() || '?', 64, 68);
    }
    cx.restore();
    cx.beginPath(); cx.arc(64, 64, 42, 0, 7);
    cx.strokeStyle = '#ffd166'; cx.lineWidth = 5; cx.stroke();
    cx.fillStyle = '#fff'; cx.textAlign = 'left'; cx.textBaseline = 'middle';
    cx.font = 'bold 44px system-ui, sans-serif';
    cx.fillText(name, 124, 50, cv.width - 140);
    cx.font = '600 30px system-ui, sans-serif'; cx.fillStyle = '#ffd166';
    cx.fillText(subtitle, 124, 92, cv.width - 140);
    parts.tagTex.needsUpdate = true;
  };
  paint(null); // já aparece com a inicial; a foto entra quando carregar
  const url = person && person.avatar;
  if (url && /^https:\/\//i.test(url)) {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // sem CORS a foto não entra (canvas protegido)
    img.onload = () => { if (stillCurrent()) paint(img); };
    img.src = url;
  }
}
// Desenha a plaquinha da arara: fundo fosco, fotinha em círculo (ou a
// inicial do nome) e o nome de quem compartilhou bem visível.
function drawMacawTag(person) {
  drawNameTag(macawParts, person, 'compartilhou a live! 🦜', '#1464d2',
    () => state.macawPerson === person);
}
// Plaquinha da preguiça: nome e fotinha de quem mandou o GG.
function drawSlothTag(person) {
  drawNameTag(slothParts, person, 'tá jogando pedras na sua faixa! 🦥', '#6b5b45',
    () => state.slothPerson === person);
}
// Plaquinha do dino: nome e fotinha de quem mandou o Mini Dino.
function drawDinoTag(person) {
  drawNameTag(dinoParts, person, 'tá comendo suas mangas! 🦖', '#2f8a45',
    () => state.dinoPerson === person);
}

// ------------------------------------------------------------- onça
// A onça pintada que persegue o corredor (o "guarda" da aldeia).
// Modelo de primitivas com textura de rosetas desenhada em canvas,
// virada pra frente da pista (-z): a câmera vê ela de costas, galopando.
function buildJaguar() {
  jaguarMesh = new THREE.Group();
  const fur = texMat(TEX.jaguar);
  const furDark = texMat(TEX.jaguar, 0xd8c2a8);
  const cream = mat(0xf7e3c0), dark = mat(0x2e1c0c);
  const body = new THREE.Group(); jaguarParts.body = body; jaguarMesh.add(body);
  const torso = ball(0.52, 0xffffff, 0, 0.8, 0.08); torso.material = fur; torso.scale.set(0.84, 0.8, 1.55); body.add(torso);
  const chest = ball(0.47, 0xffffff, 0, 0.84, -0.52); chest.material = fur; chest.scale.set(0.88, 0.92, 1); body.add(chest);
  const hips = ball(0.48, 0xffffff, 0, 0.82, 0.6); hips.material = furDark; hips.scale.set(0.9, 0.92, 1); body.add(hips);
  const belly = ball(0.44, 0xf7e3c0, 0, 0.58, 0.02); belly.material = cream; belly.scale.set(0.72, 0.55, 1.35); body.add(belly);
  const neck = cyl(0.24, 0.32, 0.55, 0xffffff, 0, 1.02, -0.88); neck.material = fur; neck.rotation.x = 0.75; body.add(neck);
  // cabeça (grupo pra virar/abrir a boca no rugido)
  const head = new THREE.Group(); head.position.set(0, 1.2, -1.16); jaguarParts.head = head; body.add(head);
  const skull = ball(0.35, 0xffffff, 0, 0, 0); skull.material = fur; skull.scale.set(0.96, 0.9, 1.02); head.add(skull);
  const muzzle = ball(0.2, 0xf7e3c0, 0, -0.1, -0.3); muzzle.material = cream; muzzle.scale.set(1.05, 0.72, 1.1); head.add(muzzle);
  head.add(box(0.16, 0.09, 0.08, 0x8a3b46, 0, -0.02, -0.5)); // focinho
  [-1, 1].forEach((s) => {
    const eye = ball(0.062, 0xd98c1e, s * 0.17, 0.09, -0.29); head.add(eye);
    head.add(ball(0.03, 0x140b04, s * 0.18, 0.09, -0.345));
    const ear = ball(0.14, 0xffffff, s * 0.25, 0.31, 0.1); ear.material = furDark; ear.scale.set(1, 1, 0.45); head.add(ear);
    const inner = ball(0.085, 0xf7e3c0, s * 0.25, 0.3, 0.03); inner.material = cream; inner.scale.set(1, 1, 0.4); head.add(inner);
    const fang = cone(0.035, 0.16, 0xffffff, s * 0.13, -0.26, -0.42); fang.rotation.x = Math.PI; head.add(fang);
  });
  const jaw = new THREE.Group(); jaw.position.set(0, -0.2, -0.02); jaguarParts.jaw = jaw; head.add(jaw);
  const jawMesh = box(0.34, 0.11, 0.52, 0xf7e3c0, 0, -0.03, -0.2); jawMesh.material = cream; jaw.add(jawMesh);
  jaw.add(box(0.2, 0.045, 0.34, 0xc95d6a, 0, 0.035, -0.24)); // língua
  // patas com articulação (galope)
  const leg = (x, z, front, phase) => {
    const pivot = new THREE.Group(); pivot.position.set(x, 0.78, z); body.add(pivot);
    if (!front) { const thigh = ball(0.27, 0xffffff, 0, -0.14, 0.04); thigh.material = furDark; thigh.scale.set(0.72, 1.25, 1.05); pivot.add(thigh); }
    const upper = cyl(0.13, 0.095, 0.44, 0xffffff, 0, -0.2, 0); upper.material = fur; pivot.add(upper);
    const lower = new THREE.Group(); lower.position.set(0, -0.4, 0); pivot.add(lower);
    const shin = cyl(0.085, 0.07, 0.36, 0xffffff, 0, -0.17, 0); shin.material = furDark; lower.add(shin);
    const paw = ball(0.115, 0xf7e3c0, 0, -0.36, -0.05); paw.material = cream; paw.scale.set(1, 0.62, 1.35); lower.add(paw);
    jaguarParts.legs.push({ pivot, lower, front, phase });
  };
  leg(-0.3, -0.55, true, 0); leg(0.3, -0.55, true, 0.35);
  leg(-0.32, 0.62, false, Math.PI); leg(0.32, 0.62, false, Math.PI + 0.35);
  // rabo comprido curvando pra cima, ponta escura
  const tail = new THREE.Group(); tail.position.set(0, 0.95, 1.02); jaguarParts.tail = tail; body.add(tail);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.05, 0.42),
    new THREE.Vector3(0.06, 0.34, 0.68), new THREE.Vector3(0.2, 0.66, 0.74)
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.085, 7), fur);
  tail.add(tailMesh);
  tail.add(ball(0.11, 0x2e1c0c, 0.2, 0.68, 0.74));
  jaguarMesh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.72, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; shadow.scale.set(1, 1.7, 1);
  shadow.name = 'jaguar-shadow'; jaguarMesh.add(shadow);
  jaguarMesh.visible = false;
  scene.add(jaguarMesh);
}
function jaguarAppear(dur, threat) {
  state.jaguar = dur; state.jaguarDur = dur; state.jaguarThreat = threat;
  state.jaguarRoar = 0.9;
  if (jaguarMesh) jaguarMesh.visible = true;
  sfx.jaguarRoar();
}
// Largada (animação de saída, ~2,7s, sem frase na tela): a onça começa
// DEITADA dormindo do ladinho da pista, o corredor chega, dá um TAPA
// nela, ela acorda assustada rugindo e sai correndo atrás dele — depois
// fica pra trás como sempre. Não trava o jogo: ele já sai correndo.
const INTRO_DUR = 2.7, INTRO_SLAP_AT = 1.15;
function startJaguarIntro() {
  state.startIntro = INTRO_DUR; state.introSlapped = false;
  state.jaguar = 0; state.jaguarDur = 0; state.jaguarThreat = false;
  state.jaguarRoar = 0;
  jaguarX = 1.35;
  if (jaguarMesh) jaguarMesh.visible = true;
}
function catchByJaguar() {
  if (state.caught) return;
  state.caught = true; state.jaguarCatch = 1.15;
  state.jaguar = 0; state.jaguarThreat = false; state.jaguarRoar = 1.1;
  state.stumble = 1.15;
  if (jaguarMesh) jaguarMesh.visible = true;
  sfx.jaguarRoar();
  if (navigator.vibrate) navigator.vibrate([200, 80, 260]);
  toast('🐆 A onça te pegou!', 2600);
}
function updateJaguar(dt, t) {
  if (!jaguarMesh) return;
  if (state.jaguarRoar > 0) state.jaguarRoar = Math.max(0, state.jaguarRoar - dt);
  const intro = state.startIntro > 0 && state.running && !state.over &&
    state.rescue <= 0 && !state.caught && state.corgiReturn <= 0;
  const visible = intro || state.jaguar > 0 || state.caught || state.rescue > 0;
  jaguarMesh.visible = visible;
  if (!visible) return;
  const galloping = state.running && !state.over && state.rescue <= 0 &&
    (!intro || state.introSlapped);
  if (galloping) jaguarPhase += dt * (5.5 + state.speed * 0.5);
  // proximidade: 1 = colada atrás, 0 = ficou pra trás (sai por baixo da tela)
  let near = state.jaguarDur > 0 ? Math.pow(Math.max(0, Math.min(1, state.jaguar / state.jaguarDur)), 0.7) : 0;
  let targetX = state.laneX * 0.55 + 0.95; // do ladinho, pra cabeça aparecer
  let z = 6.9 - near * 4.1, y = -0.85 * (1 - near), scale = 0.78 + 0.22 * near;
  let lieK = 0; // 1 = deitada dormindo, 0 = de pé galopando
  if (intro) {
    const e = INTRO_DUR - state.startIntro; // segundos desde a largada
    const clamp01 = (x) => Math.max(0, Math.min(1, x));
    const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
    const lerp = (a, b, k) => a + (b - a) * k;
    if (!state.introSlapped && e >= INTRO_SLAP_AT) {
      state.introSlapped = true;
      sfx.slap(); // tapa!
      state.jaguarRoar = 0.95;
      sfx.jaguarRoar(); // acorda assustada, rugindo
      if (navigator.vibrate) navigator.vibrate(70);
    }
    // ela vem deitada na frente, do lado direito dele; o tapa é quando
    // ela passa do ladinho (z ~ -0,6); depois pula pra trás dele e galopa
    const approachK = smooth(0, INTRO_SLAP_AT, e);
    const leapK = smooth(INTRO_SLAP_AT, INTRO_SLAP_AT + 0.55, e);
    const chaseK = smooth(INTRO_SLAP_AT + 0.55, INTRO_DUR, e);
    targetX = lerp(state.laneX + 1.35, state.laneX + 1.5, approachK);
    z = lerp(-5.2, -0.6, approachK);
    lieK = 1 - leapK;
    y = Math.sin(leapK * Math.PI) * 0.55; // pulinho do susto
    targetX = lerp(targetX, state.laneX * 0.55 + 0.95, chaseK);
    z = lerp(z, 3.1, Math.max(leapK * 0.45, chaseK));
    scale = lerp(0.94, 1.02, chaseK);
  }
  if (state.rescue > 0) { // janela de resgate: ela segura ele, colada do lado
    targetX = state.laneX + 1.25; z = 1.9; y = 0; scale = 1.05;
  } else if (state.caught && state.jaguarCatch > 0) { // bote final
    const p = 1 - state.jaguarCatch / 1.15;
    targetX = state.laneX; z = 2.8 - p * 1.65;
    y = Math.sin(p * Math.PI) * 0.55; scale = 1 + p * 0.18;
  } else if (state.over) { // fim de jogo: ela fica na tela, do lado dele
    targetX = state.laneX + 1.35; z = 1.7; y = 0;
  }
  jaguarX += (targetX - jaguarX) * Math.min(1, dt * (state.caught ? 7 : 4.5));
  jaguarMesh.position.set(jaguarX, y, z);
  jaguarMesh.scale.setScalar(scale);
  // acompanha a curva igual ao corredor: inclina e gira com a pista
  jaguarMesh.rotation.y = curveYaw(-6) + (targetX - jaguarX) * -0.12 +
    (state.caught ? -0.4 : 0);
  jaguarMesh.rotation.z = -state.curve * 0.16 * Math.min(1, state.speed / 24);
  const body = jaguarParts.body;
  const bob = galloping ? Math.abs(Math.sin(jaguarPhase)) * 0.13 : Math.sin(t * 2.2) * 0.02;
  // deitada: corpo baixo no chão, respirando devagar; levanta no susto
  body.position.y = bob * (1 - lieK) - lieK * 0.42 +
    lieK * Math.sin(t * 1.6) * 0.025;
  body.rotation.x = (galloping ? Math.sin(jaguarPhase) * 0.07 : 0) * (1 - lieK) + lieK * 0.06;
  body.rotation.z = lieK * 0.16; // tombada de lado, dormindo
  jaguarParts.legs.forEach((l) => {
    if (galloping) {
      const gx = Math.sin(jaguarPhase + l.phase) * (l.front ? 0.85 : 0.95);
      const gl = Math.max(0, Math.sin(jaguarPhase + l.phase + 0.9)) * 0.9;
      // patas dobradas embaixo do corpo enquanto deitada
      l.pivot.rotation.x = gx * (1 - lieK) + lieK * (l.front ? 1.25 : -1.15);
      l.lower.rotation.x = gl * (1 - lieK) + lieK * 1.5;
    } else if (lieK > 0) {
      l.pivot.rotation.x = l.front ? 1.25 : -1.15;
      l.lower.rotation.x = 1.5;
    } else { l.pivot.rotation.x *= 0.9; l.lower.rotation.x *= 0.9; }
  });
  jaguarParts.tail.rotation.y = Math.sin(t * 3.4) * 0.35;
  jaguarParts.tail.rotation.z = Math.sin(t * 2.3) * 0.14;
  jaguarParts.head.rotation.x = (galloping ? Math.sin(jaguarPhase + 0.6) * 0.08
    : Math.sin(t * 1.7) * 0.05) * (1 - lieK) + lieK * 0.55; // cabeça baixa, dormindo
  jaguarParts.head.rotation.y = ((state.caught || state.rescue > 0) ? 0.55
    : Math.sin(t * 1.3) * 0.1) * (1 - lieK) + lieK * 0.35;
  // boca abre no rugido
  const roarK = state.jaguarRoar > 0 ? Math.min(1, state.jaguarRoar / 0.35) : 0;
  jaguarParts.jaw.rotation.x = roarK * 0.62;
  const shadow = jaguarMesh.getObjectByName('jaguar-shadow');
  if (shadow) shadow.position.y = 0.03 - y;
}

// ------------------------------------------------------------- cenário
function makeTree(big) {
  const g = new THREE.Group();
  const s = big ? 1.5 : 1;
  const trunk = cyl(0.16 * s, 0.26 * s, 1.9 * s, 0xffffff, 0, 0.95 * s, 0);
  trunk.material = texMat(TEX.bark); g.add(trunk);
  const leafMats = [texMat(TEX.leaf), texMat(TEX.leaf, 0xd8ffd0), texMat(TEX.leaf, 0xbfe8b8)];
  g.userData.swayParts = [];
  [[1.08, 0, 2.45, 0], [0.78, 0.62, 1.95, 0.2], [0.72, -0.62, 2.05, -0.15], [0.6, 0.1, 3.05, -0.25]]
    .forEach((p, i) => {
      const b = ball(p[0] * s, 0xffffff, p[1] * s, p[2] * s, p[3] * s);
      b.material = leafMats[i % leafMats.length];
      b.scale.y = 0.88;
      b.userData.baseX = b.position.x; b.userData.baseY = b.position.y;
      b.userData.swayPhase = i * 1.37;
      g.add(b); g.userData.swayParts.push(b); // copa balança com o vento
    });
  // frutinhas/flores na copa: pontinhos de cor viva sem pesar
  [[0.55, 2.75, 0.72, 0xffd93b], [-0.72, 2.35, 0.55, 0xff5d8f], [0.15, 3.35, 0.42, 0xff8c42]]
    .forEach((p) => {
      const f = ball(0.11 * s, p[3], p[0] * s, p[1] * s, p[2] * s);
      f.userData.baseX = f.position.x; f.userData.baseY = f.position.y;
      f.userData.swayPhase = p[0] * 3;
      g.add(f); g.userData.swayParts.push(f);
    });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function makeOca() {
  const g = new THREE.Group();
  const wall = cyl(1.5, 1.7, 1.5, 0xffffff, 0, 0.75, 0, 12);
  wall.material = texMat(TEX.ocaWall); g.add(wall);
  const roof = cone(2.15, 1.85, 0xffffff, 0, 2.38, 0);
  roof.material = texMat(TEX.thatch); g.add(roof);
  const door = box(0.62, 1.05, 0.1, 0xffffff, 0, 0.55, 1.62);
  door.material = texMat(TEX.plank, 0x9a6a42); g.add(door);
  const postL = cyl(0.07, 0.07, 1.25, 0xffffff, -0.45, 0.62, 1.66);
  postL.material = texMat(TEX.bark); g.add(postL);
  const postR = postL.clone(); postR.position.x = 0.45; g.add(postR);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function makeBamboo() { // bambuzal ocasional: 2 planos cruzados, barato
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ map: TEX.bamboo, transparent: true,
    alphaTest: 0.05, side: THREE.DoubleSide, depthWrite: false });
  [0, Math.PI / 2.6].forEach((ry) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 6.4), m);
    p.position.y = 3.1; p.rotation.y = ry; g.add(p);
  });
  g.userData.swayParts = [];
  g.children.forEach((p, i) => { p.userData.baseX = 0; p.userData.baseY = 3.1;
    p.userData.swayPhase = i * 1.9; g.userData.swayParts.push(p); });
  return g;
}
function makeSign(side) { // placa de madeira na beira, virada pra pista
  const g = new THREE.Group();
  const post = cyl(0.09, 0.11, 1.9, 0xffffff, 0, 0.95, 0);
  post.material = texMat(TEX.bark); g.add(post);
  const board = box(1.55, 1.0, 0.09, 0xffffff, 0, 1.95, 0);
  board.material = texMat(TEX.sign); board.rotation.z = -0.04; g.add(board);
  const arrow = box(1.15, 0.3, 0.08, 0xffffff, -side * 0.18, 1.22, 0);
  arrow.material = texMat(TEX.plank, 0xe8c493); arrow.rotation.z = side * 0.1; g.add(arrow);
  const flower = ball(0.16, 0xff8fb8, 0.62, 2.5, 0.08); g.add(flower);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function spawnScenery(z) {
  const mata = state.zone === 'mata';
  sceneryCount += 1;
  for (const side of [-1, 1]) {
    const r = Math.random();
    let obj;
    // de vez em quando: bambuzal de um lado, placa de madeira do outro
    if (sceneryCount % 7 === 3 && side === (sceneryCount % 14 === 3 ? -1 : 1)) obj = makeBamboo();
    else if (!mata && sceneryCount % 9 === 5 && side === (sceneryCount % 18 === 5 ? 1 : -1)) obj = makeSign(side);
    else if (!mata && r < 0.16) obj = makeOca();
    else obj = makeTree(mata || r > 0.7);
    const dist = obj && obj.children.length && obj.children[0].material && obj.children[0].material.map === TEX.bamboo
      ? 7.2 + Math.random() * 2.5
      : mata ? 5.4 + Math.random() * 2.4 : 6.4 + Math.random() * 7;
    const isSign = obj.children.some((c) => c.material && c.material.map === TEX.sign);
    obj.position.set(side * (isSign ? 5.1 : dist), 0, z + (Math.random() * 2 - 1));
    obj.userData.baseX = obj.position.x;
    obj.userData.baseRotY = isSign ? -side * 0.35 : Math.random() * Math.PI * 2;
    obj.userData.swayPhase = Math.random() * Math.PI * 2;
    placeOnTrack(obj);
    scene.add(obj); scenery.push(obj);
    if (mata) { // mata fechada: segunda fileira colada
      const extra = makeTree(true);
      extra.position.set(side * (8.6 + Math.random() * 3), 0, z - 2);
      extra.userData.baseX = extra.position.x;
      extra.userData.baseRotY = Math.random() * Math.PI * 2;
      extra.userData.swayPhase = Math.random() * Math.PI * 2;
      placeOnTrack(extra);
      scene.add(extra); scenery.push(extra);
    }
  }
}

// ------------------------------------------------------------- obstáculos
const OBSTACLES = ['log', 'rock', 'branch', 'fence', 'mud'];
function makeBananaPeel() { // casca aberta, tiras amarelas pra cima
  const g = new THREE.Group();
  const center = ball(0.17, 0xf2c230, 0, 0.1, 0);
  center.scale.set(1, 0.55, 1); g.add(center);
  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.y = i * Math.PI / 2 + 0.4;
    const strip = cone(0.14, 0.58, 0xffd93b, 0.2, 0.24, 0);
    strip.rotation.z = -0.88; pivot.add(strip);
    const inner = cone(0.085, 0.44, 0xfff3b0, 0.17, 0.22, 0.035);
    inner.rotation.z = -0.88; pivot.add(inner);
    g.add(pivot);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function makeObstacle(type) {
  const g = new THREE.Group();
  if (type === 'log') {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.1, 12),
      [texMat(TEX.bark), texMat(TEX.rings), texMat(TEX.rings)]);
    log.rotation.z = Math.PI / 2; log.position.y = 0.42; g.add(log);
    const branchStub = cyl(0.09, 0.13, 0.55, 0xffffff, 0.45, 0.85, 0.1);
    branchStub.material = texMat(TEX.bark); branchStub.rotation.z = -0.5; g.add(branchStub);
    const moss = ball(0.3, 0xffffff, -0.55, 0.78, 0.12);
    moss.material = texMat(TEX.leaf); moss.scale.set(1.4, 0.4, 0.9); g.add(moss);
  } else if (type === 'rock') {
    const r = ball(0.85, 0xffffff, 0, 0.62, 0);
    r.material = texMat(TEX.stone); r.scale.set(1.15, 0.85, 1); r.rotation.y = Math.random() * 3; g.add(r);
    const r2 = ball(0.5, 0xffffff, 0.55, 0.35, 0.3);
    r2.material = texMat(TEX.stone, 0xcfd4d9); g.add(r2);
    const r3 = ball(0.34, 0xffffff, -0.62, 0.22, 0.42);
    r3.material = texMat(TEX.stone, 0xb9bfc6); g.add(r3);
  } else if (type === 'branch') {
    [-1.05, 1.05].forEach((x) => {
      const post = cyl(0.09, 0.12, 1.5, 0xffffff, x, 0.75, 0);
      post.material = texMat(TEX.bark); g.add(post);
    });
    const bar = cyl(0.13, 0.15, 2.5, 0xffffff, 0, 1.45, 0, 9);
    bar.material = texMat(TEX.bark); bar.rotation.z = Math.PI / 2; g.add(bar);
    [[0.58, -0.7, 1.78, 0], [0.64, 0.4, 1.88, 0], [0.48, 1.0, 1.72, 0.1]].forEach((p) => {
      const b = ball(p[0], 0xffffff, p[1], p[2], p[3]);
      b.material = texMat(TEX.leaf); g.add(b);
    });
  } else if (type === 'fence') {
    [-0.9, -0.3, 0.3, 0.9].forEach((x, i) => {
      const plank = box(0.2, 1.05 + (i % 2) * 0.12, 0.09, 0xffffff, x, 0.55, 0);
      plank.material = texMat(TEX.plank); plank.rotation.z = (i - 1.5) * 0.03; g.add(plank);
    });
    [0.82, 0.35].forEach((y) => {
      const rail = box(2.2, 0.15, 0.07, 0xffffff, 0, y, 0.05);
      rail.material = texMat(TEX.plank, 0xd8b28a); g.add(rail);
    });
  } else if (type === 'mud') {
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.05, 18), mat(0x5d3d1e));
    puddle.rotation.x = -Math.PI / 2; puddle.position.y = 0.045; puddle.scale.set(1, 1.5, 1); g.add(puddle);
    const shine = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14),
      new THREE.MeshBasicMaterial({ color: 0x9fd8ef, transparent: true, opacity: 0.5 }));
    shine.rotation.x = -Math.PI / 2; shine.position.set(0.2, 0.055, 0.3); g.add(shine);
  } else if (type === 'banana') {
    g.add(makeBananaPeel());
  } else if (type === 'sloth_rock') {
    // pedra da preguiça: bloco de pedra menor que a pedra da pista,
    // mas grande o bastante pra derrubar quem ficar na faixa
    const r = ball(0.52, 0xffffff, 0, 0.42, 0);
    r.material = texMat(TEX.stone); r.scale.set(1.12, 0.85, 1); r.rotation.y = Math.random() * 3; g.add(r);
    const r2 = ball(0.3, 0xffffff, 0.42, 0.22, 0.26);
    r2.material = texMat(TEX.stone, 0xcfd4d9); g.add(r2);
    const r3 = ball(0.22, 0xffffff, -0.45, 0.16, 0.3);
    r3.material = texMat(TEX.stone, 0xb9bfc6); g.add(r3);
  } else if (type === 'animal') {
    // bicho da invasão do Caos: jacaré, onça ou jiboia, virado pra
    // frente (-z); ao atravessar, o grupo gira pro lado do movimento
    const kind = state.invasionKind % 3;
    g.userData.kind = kind;
    if (kind === 0) { // jacaré: corpo comprido, focinho largo, rabo e cristas
      const c = 0x3e6b35, dark = 0x2c4f26;
      const body = ball(0.5, c, 0, 0.38, 0.15); body.scale.set(0.8, 0.58, 1.9); g.add(body);
      const snout = box(0.52, 0.26, 0.95, c, 0, 0.34, -0.95); g.add(snout);
      g.add(box(0.56, 0.1, 0.9, dark, 0, 0.2, -0.95)); // mandíbula
      [-1, 1].forEach((sd) => {
        g.add(ball(0.11, dark, sd * 0.2, 0.62, -0.62)); // olhos saltados
        g.add(ball(0.055, 0x111111, sd * 0.2, 0.68, -0.66));
        g.add(ball(0.05, 0xffffff, sd * 0.22, 0.24, -1.3)); // dentinho
        [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.65], [0.45, 0.65]].forEach((lp) => {
          const leg = cyl(0.09, 0.07, 0.42, dark, lp[0], 0.2, lp[1]);
          leg.rotation.z = lp[0] > 0 ? -0.7 : 0.7; g.add(leg);
        });
      });
      for (let i = 0; i < 5; i++) { // cristas nas costas
        const ridge = cone(0.11, 0.24, dark, 0, 0.68, -0.35 + i * 0.34);
        g.add(ridge);
      }
      const tail = cone(0.3, 1.5, c, 0, 0.34, 1.55);
      tail.rotation.x = Math.PI / 2 - 0.12; tail.scale.x = 0.55; g.add(tail);
    } else if (kind === 1) { // onça pintada: corpo, cabeça, patas e rabo
      const c = 0xd99a2b;
      const body = ball(0.5, 0xffffff, 0, 0.62, 0.05);
      body.material = texMat(TEX.jaguar); body.scale.set(0.82, 0.78, 1.55); g.add(body);
      const head = ball(0.34, 0xffffff, 0, 0.92, -0.88);
      head.material = texMat(TEX.jaguar); g.add(head);
      g.add(ball(0.19, 0xf7e3c0, 0, 0.8, -1.14)); // focinho claro
      [-1, 1].forEach((sd) => {
        g.add(ball(0.06, 0x140b04, sd * 0.15, 0.98, -1.16)); // olhos
        const ear = ball(0.13, c, sd * 0.23, 1.2, -0.78); ear.scale.z = 0.45; g.add(ear);
        [[-0.28, -0.45], [0.28, -0.45], [-0.3, 0.55], [0.3, 0.55]].forEach((lp) => {
          g.add(cyl(0.1, 0.08, 0.62, c, lp[0], 0.31, lp[1]));
        });
      });
      const tail = cyl(0.07, 0.05, 1.1, c, 0.12, 0.85, 1.05);
      tail.rotation.x = 0.9; g.add(tail);
      g.add(ball(0.1, 0x2e1c0c, 0.2, 1.18, 1.42)); // ponta do rabo
    } else { // jiboia: segmentos ondulando, cabeça e língua
      const c = 0x4a7c59, dark = 0x2f5238;
      for (let i = 0; i < 7; i++) {
        const seg = ball(0.34 - i * 0.028, i % 2 ? dark : c,
          Math.sin(i * 1.15) * 0.22, 0.3, -0.75 + i * 0.42);
        seg.scale.set(1, 0.72, 1.25); seg.name = 'snake-seg-' + i; g.add(seg);
      }
      const head = ball(0.3, c, 0, 0.42, -1.2); head.scale.set(0.9, 0.7, 1.25); g.add(head);
      [-1, 1].forEach((sd) => g.add(ball(0.055, 0x111111, sd * 0.15, 0.55, -1.38)));
      const tongue = box(0.05, 0.03, 0.42, 0xc1121f, 0, 0.36, -1.62); g.add(tongue);
    }
  }
  g.userData.type = type;
  if (type !== 'mud') g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function spawnObstacle(type, lane, z) {
  // lane vem em -1/0/1 (esquerda/meio/direita); LANES é indexado 0/1/2.
  // Sem o +1, a faixa direita nunca recebia obstáculo e a esquerda nascia NaN.
  const o = makeObstacle(type);
  o.position.set(LANES[lane + 1], 0, z === undefined ? -92 : z);
  o.userData.lane = lane; o.userData.hit = false;
  o.userData.baseX = LANES[lane + 1]; o.userData.baseRotY = 0;
  placeOnTrack(o);
  scene.add(o); obstacles.push(o);
  return o;
}
// Rosa: o macaco aparece pendurado no cipó do lado esquerdo da pista
// (oposto à notificação do presente, que fica à direita), mira e
// joga 5 cascas de banana uma por uma. Cada casca voa em arco da mão
// dele até a faixa sorteada e só vira obstáculo quando pousa na pista.
function startMonkeyThrow() {
  if (!monkeyMesh) return;
  const targets = [];
  for (let i = 0; i < 5; i++) targets.push({
    lane: Math.floor(Math.random() * 3) - 1,
    z: -(38 + state.speed * 0.45) - i * 8,
    at: 0.72 + i * 0.58
  });
  monkeyAnim = { t: 0, next: 0, targets, x: -7.4, y: 3.7, z: -21 }; // lado esquerdo
  monkeyMesh.visible = true;
  if (monkeyParts.heldPeel) monkeyParts.heldPeel.visible = true; // já entra com casca na mão
  sfx.monkey();
}
function cancelMonkeyThrow() {
  monkeyAnim = null;
  if (monkeyMesh) monkeyMesh.visible = false;
}
function throwBananaPeel(target) {
  const o = spawnObstacle('banana', target.lane, target.z);
  const fromX = monkeyAnim.x + 0.55, fromY = monkeyAnim.y + 1.0, fromZ = monkeyAnim.z + 0.35;
  o.userData.hit = true; // voando ainda não derruba ninguém
  o.userData.flying = {
    t: 0, dur: 0.62, fromX, fromY, fromZ,
    toX: LANES[target.lane + 1], toZ: target.z
  };
  o.userData.baseX = fromX;
  o.position.set(fromX, fromY, fromZ);
  placeOnTrack(o);
  sfx.throwBanana();
}
function updateMonkey(dt, t) {
  if (!monkeyMesh || !monkeyAnim) return;
  if (!state.running || state.over) { cancelMonkeyThrow(); return; }
  if (state.corgiReturn > 0) return; // congela enquanto a nave leva ele
  monkeyAnim.t += dt;
  const at = monkeyAnim.t;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const enterK = smooth(0, 0.65, at), exitK = smooth(4.15, 4.85, at);
  let x = lerp(-7.4, -4.05, enterK), y = lerp(3.7, 1.2, enterK), z = lerp(-21, -19.5, enterK);
  x = lerp(x, -7.7, exitK); y = lerp(y, 4.1, exitK); z = lerp(z, -21, exitK);
  if (at > 0.65 && at < 4.15) y += Math.abs(Math.sin(at * 7)) * 0.055; // pulinhos de travesso
  monkeyAnim.x = x; monkeyAnim.y = y; monkeyAnim.z = z;
  monkeyMesh.position.set(x + curveOffset(z), y, z);
  monkeyMesh.rotation.y = curveYaw(z) + 0.16; // de frente pra câmera/corredor
  monkeyMesh.rotation.z = -(Math.sin(at * 5.2) * 0.15 * (1 - enterK) +
    Math.sin(at * 4.4) * 0.1 * exitK + Math.sin(t * 3.1) * 0.025);
  if (monkeyParts.body) monkeyParts.body.rotation.z = -Math.sin(at * 6.2) * 0.045;
  if (monkeyParts.head) {
    monkeyParts.head.rotation.z = -Math.sin(at * 5.4) * 0.09;
    monkeyParts.head.rotation.y = -Math.sin(at * 2.7) * 0.12 + 0.08;
  }
  if (monkeyParts.tail) monkeyParts.tail.rotation.y = Math.sin(t * 4.2) * 0.16;
  // braço de arremesso: prepara pra trás com a casca na mão, solta no
  // instante do alvo e volta pra pegar a próxima
  let armAngle = -0.22, held = true; // casca na mão até o arremesso
  for (const target of monkeyAnim.targets) {
    if (at >= target.at - 0.38 && at < target.at) {
      const k = clamp01((at - (target.at - 0.38)) / 0.38);
      armAngle = lerp(-0.22, -2.35, k * k); held = true;
    } else if (at >= target.at && at < target.at + 0.22) {
      const k = clamp01((at - target.at) / 0.22);
      armAngle = lerp(-2.35, 1.15, 1 - (1 - k) * (1 - k)); held = false;
    } else if (at >= target.at + 0.22 && at < target.at + 0.5) {
      const k = clamp01((at - (target.at + 0.22)) / 0.28);
      armAngle = lerp(1.15, -0.22, k * k * (3 - 2 * k)); held = false;
    }
  }
  if (monkeyParts.throwArm) monkeyParts.throwArm.rotation.z = armAngle;
  if (monkeyParts.heldPeel) monkeyParts.heldPeel.visible = held;
  while (monkeyAnim.next < monkeyAnim.targets.length &&
         at >= monkeyAnim.targets[monkeyAnim.next].at) {
    throwBananaPeel(monkeyAnim.targets[monkeyAnim.next]);
    monkeyAnim.next += 1;
  }
  if (at >= 4.9) cancelMonkeyThrow();
}


// GG (1 moeda): a preguiça aparece pendurada no galho da beira da
// pista, com a plaquinha do nome/foto de quem mandou, e por 8s joga
// pedras mirando a faixa em que o jogador estiver a cada arremesso.
// A pedra voa em arco da mão dela e só vira obstáculo quando pousa:
// encostar tropeça (escudo/capivara/invencibilidade/voo protegem,
// igual aos outros obstáculos), então tem que trocar de faixa/pular.
function startSloth(person) {
  state.sloth = 8; state.slothPerson = person;
  slothAnim = { nextThrow: 0.85, lastThrow: -9, thrown: 0, x: -7.6, z: -24 };
  if (slothMesh) slothMesh.visible = true;
  if (slothParts.heldRock) slothParts.heldRock.visible = true;
  drawSlothTag(person);
  sfx.sloth();
  toast('🦥 A preguiça de ' + person.from + ' tá jogando pedras na sua faixa!', 2800);
}
function cancelSloth(removeRocks) {
  state.sloth = 0; state.slothPerson = null; slothAnim = null;
  if (slothMesh) slothMesh.visible = false;
  if (removeRocks) { // nova corrida/corgi/fim: pedra voando não continua
    for (let i = obstacles.length - 1; i >= 0; i--) {
      if (obstacles[i].userData.type === 'sloth_rock') {
        scene.remove(obstacles[i]); obstacles.splice(i, 1);
      }
    }
  }
}
function throwSlothRock() {
  if (!slothAnim) return;
  const lane = state.lane; // mira a faixa em que ele estiver AGORA
  const z = -(30 + state.speed * 0.45);
  const o = spawnObstacle('sloth_rock', lane, z);
  const fromX = slothAnim.x + 0.85, fromY = 3.55, fromZ = slothAnim.z + 0.35;
  o.userData.hit = true; // voando ainda não derruba ninguém
  o.userData.flying = {
    t: 0, dur: 0.7, fromX, fromY, fromZ,
    toX: LANES[lane + 1], toZ: z
  };
  o.userData.baseX = fromX;
  o.position.set(fromX, fromY, fromZ);
  placeOnTrack(o);
  sfx.throwRock();
}
function updateSloth(dt, t) {
  if (!slothMesh) return;
  const active = state.sloth > 0 && state.running && !!slothAnim;
  slothMesh.visible = active;
  if (!active) return;
  if (state.rescue > 0 || state.caught || state.corgiReturn > 0) return; // congela
  const at = 8 - state.sloth;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  // entra balançando do fundo da mata, fica pendurada e sai no fim
  const enterK = smooth(0, 0.7, at), exitK = smooth(7.25, 8, at);
  let x = lerp(-7.6, -4.35, enterK);
  x = lerp(x, -7.8, exitK);
  const z = -24;
  slothAnim.x = x; slothAnim.z = z;
  slothMesh.position.set(x + curveOffset(z), Math.sin(t * 1.7) * 0.05, z);
  slothMesh.rotation.y = curveYaw(z) + 0.14; // de frente pra câmera/corredor
  slothMesh.rotation.z = Math.sin(t * 1.7) * 0.035; // balanço preguiçoso
  if (slothParts.body) slothParts.body.rotation.z = Math.sin(t * 1.7 + 0.6) * 0.04;
  if (slothParts.head) { // olha pra faixa do jogador, devagarinho
    slothParts.head.rotation.y = lerp(slothParts.head.rotation.y || 0,
      state.lane * 0.32 + 0.1, Math.min(1, dt * 2.2));
    slothParts.head.rotation.z = Math.sin(t * 1.3) * 0.06;
  }
  if (slothParts.legs) slothParts.legs.forEach((l) => {
    l.pivot.rotation.x = Math.sin(t * 1.9 + (l.side > 0 ? Math.PI : 0)) * 0.14;
  });
  // arremessa mirando a faixa atual, um por vez, até o fim dos 8s
  while (at >= slothAnim.nextThrow && at < 7.55) {
    throwSlothRock();
    slothAnim.lastThrow = slothAnim.nextThrow;
    slothAnim.thrown += 1;
    slothAnim.nextThrow += 0.95;
  }
  // braço: segura o galho com a pedra na mão, arma pra trás devagar
  // (preguiça!) e solta de uma vez no arremesso
  let armAngle = 0.12, held = true;
  const sinceThrow = at - slothAnim.lastThrow;
  const untilThrow = slothAnim.nextThrow - at;
  if (untilThrow > 0 && untilThrow < 0.5 && at < 7.55) {
    const k = clamp01(1 - untilThrow / 0.5);
    armAngle = lerp(0.12, 1.15, k * k); held = true; // armando pra trás, longe da pista
  } else if (sinceThrow >= 0 && sinceThrow < 0.24) {
    const k = clamp01(sinceThrow / 0.24);
    armAngle = lerp(1.15, -1.5, 1 - (1 - k) * (1 - k)); held = false; // soltou pra pista!
  } else if (sinceThrow >= 0.24 && sinceThrow < 0.75) {
    const k = clamp01((sinceThrow - 0.24) / 0.51);
    armAngle = lerp(-1.5, 0.12, k * k * (3 - 2 * k)); held = false; // volta pro galho
  }
  if (slothParts.throwArm) slothParts.throwArm.rotation.z = armAngle;
  if (slothParts.heldRock) slothParts.heldRock.visible = held;
}

// manga coletável: corpo oval bojudinho de esfera deformada, textura
// amarelo-alaranjada com bochecha vermelha, cabinho marrom e folhinha
// verde balançando. Geometria e materiais compartilhados pra não pesar.
let mangoAssets = null;
function getMangoAssets() {
  if (mangoAssets) return mangoAssets;
  const bodyGeo = new THREE.SphereGeometry(0.34, 20, 16);
  const pos = bodyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ny = y / 0.34; // -1 embaixo, +1 no topo
    const width = 1.04 - 0.3 * Math.max(0, ny) + 0.06 * Math.max(0, -ny);
    const bend = 0.055 * ny; // leve curvatura de manga
    pos.setXYZ(i, x * width + bend, y * 1.22, z * 0.8);
  }
  bodyGeo.computeVertexNormals();
  mangoAssets = {
    bodyGeo,
    bodyMat: new THREE.MeshLambertMaterial({
      map: TEX.mango, emissive: 0x5a2600, emissiveIntensity: 0.42 }),
    stemGeo: new THREE.CylinderGeometry(0.035, 0.055, 0.3, 8),
    stemMat: mat(0x6b4423),
    leafGeo: new THREE.SphereGeometry(0.17, 12, 8),
    leafMat: mat(0x2f9e44),
    veinGeo: new THREE.BoxGeometry(0.34, 0.018, 0.026),
    veinMat: mat(0x1e6b2e)
  };
  return mangoAssets;
}
function makeMango() {
  const a = getMangoAssets();
  const g = new THREE.Group();
  const body = new THREE.Mesh(a.bodyGeo, a.bodyMat);
  body.castShadow = true; g.add(body);
  const stem = new THREE.Mesh(a.stemGeo, a.stemMat); // cabinho marrom
  stem.position.set(0.1, 0.5, 0); stem.rotation.z = -0.38; stem.castShadow = true;
  g.add(stem);
  const leafPivot = new THREE.Group(); // folhinha verde inclinada no topo
  leafPivot.position.set(0.16, 0.62, 0);
  const leaf = new THREE.Mesh(a.leafGeo, a.leafMat);
  leaf.scale.set(1.75, 0.38, 0.72); leaf.position.set(0.2, 0.04, 0);
  leaf.rotation.z = 0.34; leaf.castShadow = true; leafPivot.add(leaf);
  const vein = new THREE.Mesh(a.veinGeo, a.veinMat); // nervura da folha
  vein.position.set(0.2, 0.085, 0.105); vein.rotation.z = 0.34; leafPivot.add(vein);
  g.add(leafPivot);
  g.userData.leaf = leafPivot;
  return g;
}
function spawnMangoLine(lane, z, n) { // fileira de mangas pra coletar
  for (let i = 0; i < (n || 6); i++) {
    const s = makeMango();
    s.position.set(LANES[lane + 1], 0.9, z - i * 2.1);
    s.userData.lane = lane; s.userData.baseX = LANES[lane + 1];
    s.userData.baseY = 0.9; s.userData.bobPhase = Math.random() * 6.28;
    placeOnTrack(s);
    scene.add(s); seedsArr.push(s);
  }
}

function spawnSkyMangoes() { // trilha de mangas no céu pro voo da arara
  const pattern = [0, -1, 0, 1, 0, -1, -1, 0, 1, 1, 0, -1, 0, 1, 0, 0, -1, 0, 1, 0, -1, 0, 1, 0];
  pattern.forEach((lane, i) => {
    const m = makeMango();
    m.scale.setScalar(1.25); // um pouquinho maior, pra ver de longe no céu
    m.position.set(LANES[lane + 1], 4.05, -17 - i * 3.4);
    m.userData.lane = lane; m.userData.baseX = LANES[lane + 1];
    m.userData.baseY = 4.05; m.userData.bobPhase = i * 0.7; m.userData.sky = true;
    placeOnTrack(m);
    scene.add(m); seedsArr.push(m);
  });
}

// ------------------------------------------------------------- mini dino
// Mini Dino: o dinossauro aparece com a plaquinha do nome/foto de quem
// mandou, passa correndo pelo corredor, fica NA FRENTE dele por 10s
// caçando as mangas da pista e comendo uma por uma (mastigando), depois
// acelera e some. As mangas que ele come o corredor perde.
function startDino(person) {
  state.dino = 10; state.dinoPerson = person; state.dinoEaten = 0;
  dinoX = state.laneX - 3.4; dinoZ = 5.2; dinoChew = 0; // entra por trás, ultrapassando
  if (dinoMesh) dinoMesh.visible = true;
  drawDinoTag(person);
  // garante manga na pista pra ele caçar (e pra você disputar com ele)
  const laneA = Math.floor(Math.random() * 3) - 1;
  spawnMangoLine(laneA, -36, 6);
  spawnMangoLine(laneA === 1 ? -1 : laneA + 1, -64, 6);
  spawnMangoLine(laneA, -92, 6); // 10s de dino: manga pra caçar até o fim
  sfx.roar();
  toast('🦖 O dino de ' + person.from + ' tá comendo suas mangas!', 2800);
}
function cancelDino() {
  state.dino = 0; state.dinoPerson = null; dinoChew = 0;
  if (dinoMesh) dinoMesh.visible = false;
}
function updateDino(dt, t) {
  if (!dinoMesh) return;
  const active = state.dino > 0 && state.running;
  dinoMesh.visible = active;
  if (!active) return;
  const at = 10 - state.dino;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const frozen = state.rescue > 0 || state.caught; // relógio do efeito congela
  // caça a manga do chão mais perto dele: troca de faixa pra alinhar e comer
  let target = null;
  for (const m of seedsArr) {
    if (m.userData.sky) continue; // manga do céu é do voo da arara
    if (m.position.z < -46 || m.position.z > dinoZ + 1.2) continue;
    if (!target || m.position.z > target.position.z) target = m;
  }
  const wantX = target ? target.userData.baseX
    : LANES[Math.floor(t / 1.7) % 3]; // sem manga à vista: passeia pelas faixas
  if (!frozen) {
    const dx = wantX - dinoX;
    dinoX += Math.max(-dt * 4.2, Math.min(dt * 4.2, dx)); // corre de faixa em faixa
    dinoPhase += dt * (9 + state.speed * 0.3);
    if (dinoChew > 0) dinoChew -= dt;
    // come as mangas que alcança na frente do corredor: somem da pista
    if (at > 0.9 && at < 9.2) {
      for (let i = seedsArr.length - 1; i >= 0; i--) {
        const m = seedsArr[i];
        if (m.userData.sky) continue;
        if (Math.abs(m.position.z - dinoZ) < 1.05 &&
            Math.abs(m.userData.baseX - dinoX) < 1.05) {
          scene.remove(m); seedsArr.splice(i, 1);
          state.dinoEaten += 1; dinoChew = 0.5; sfx.chomp();
        }
      }
    }
  }
  // entra ultrapassando por trás, corre na frente e sai acelerando
  const enterK = smooth(0, 1.15, at), exitK = smooth(9.1, 10, at);
  let x = lerp(state.laneX - 3.4, dinoX, enterK);
  let z = lerp(5.2, -6.5, enterK);
  x = lerp(x, dinoX + 3.6, exitK); z = lerp(z, -21, exitK);
  dinoZ = z;
  const bob = Math.abs(Math.sin(dinoPhase)) * 0.13;
  dinoMesh.position.set(x + curveOffset(z), bob, z);
  dinoMesh.rotation.y = curveYaw(z) + (wantX - dinoX) * -0.1;
  dinoMesh.rotation.z = Math.sin(dinoPhase) * 0.035 - state.curve * 0.12;
  // pernas e bracinhos correndo, rabo balançando
  dinoParts.legs.forEach((l) => {
    l.pivot.rotation.x = Math.sin(dinoPhase + (l.side > 0 ? Math.PI : 0)) * 0.85;
  });
  dinoParts.arms.forEach((a) => {
    a.pivot.rotation.x = Math.sin(dinoPhase + (a.side > 0 ? 0 : Math.PI)) * 0.7 - 0.25;
  });
  if (dinoParts.tail) dinoParts.tail.rotation.y = Math.sin(dinoPhase * 0.55) * 0.3;
  if (dinoParts.body) {
    dinoParts.body.position.y = bob * 0.55;
    dinoParts.body.rotation.x = Math.sin(dinoPhase) * 0.04 + exitK * -0.12;
  }
  // cabeça abaixa pra manga e a boca mastiga quando come
  const chewK = dinoChew > 0 ? Math.min(1, dinoChew / 0.18) : 0;
  if (dinoParts.head) {
    dinoParts.head.rotation.x = 0.14 + chewK * 0.3 + Math.sin(dinoPhase * 0.5) * 0.05;
    dinoParts.head.rotation.y = Math.max(-0.4, Math.min(0.4, (wantX - dinoX) * 0.22));
  }
  if (dinoParts.jaw)
    dinoParts.jaw.rotation.x = chewK > 0
      ? Math.abs(Math.sin(t * 22)) * 0.5 * chewK // mastigando
      : 0.1 + Math.sin(dinoPhase * 0.5) * 0.05; // boca entreaberta correndo
}

// ------------------------------------------------------------- compartilhar
// Quem compartilha a live chama a arara: ela entra voando com a
// plaquinha do nome, puxa o corredor pra cima e ele voa uns 7s
// pegando mangas no céu, invencível, e desce de volta pra pista.
// Compartilhou voando (ou fora da corrida): espera na fila (máx. 3).
// Trava anti-spam: a mesma pessoa só chama arara 1 vez a cada 2min —
// compartilhar de novo nesse tempo é ignorado, sem mensagem repetida
// e sem renovar o tempo. Pessoas diferentes valem normal.
function canMacawFly() {
  return state.running && !state.over && !state.paused && state.macaw <= 0 &&
    state.rescue <= 0 && !state.caught && state.corgiReturn <= 0;
}
function receiveShare(ev) {
  const person = { key: 'share', from: (ev && ev.from) || 'Visitante',
    avatar: (ev && ev.avatar) || null, uniqueId: (ev && ev.uniqueId) || null };
  const isTest = !!(ev && ev.test); // botão do painel escondido: teste não entra na trava
  const now = Date.now();
  for (const [id, at] of macawLastShareAt)
    if (now - at >= MACAW_COOLDOWN_MS) macawLastShareAt.delete(id); // limpa quem já liberou
  const shareId = String(person.uniqueId || person.from).trim().toLowerCase();
  if (!isTest && macawLastShareAt.has(shareId)) return; // spam: ignora calado, sem banner
  processMacawQueue(); // quem já esperava na fila voa primeiro, sem furar a vez
  if (canMacawFly()) {
    showBanner(person, false);
    startMacawFlight(person);
  } else {
    if (state.macawQueue.length >= MACAW_QUEUE_MAX) return; // fila cheia: ignora sem gastar o cooldown
    state.macawQueue.push(person);
    showBanner(person, true); // guardado na fila, no quadradinho fosco
  }
  if (!isTest) macawLastShareAt.set(shareId, now); // só conta quando a arara é chamada de verdade
  renderEffects();
}
function startMacawFlight(person) {
  state.macaw = MACAW_DUR;
  state.macawPerson = person;
  state.sliding = 0; state.vy = 0; // sai do chão pendurado na arara
  if (macawMesh) macawMesh.visible = true;
  drawMacawTag(person);
  spawnSkyMangoes();
  score(state.heroes, person, 25); // compartilhar ajuda: herói da corrida
  sfx.macaw();
  toast('🦜 A arara de ' + person.from + ' te puxou pra voar!', 2600);
  renderEffects();
}
function finishMacawFlight() {
  state.macaw = 0; state.macawPerson = null;
  if (macawMesh) macawMesh.visible = false;
  state.invuln = Math.max(state.invuln, 1); // pouso protegido
  toast('🦜 Pousou! Continua a corrida!', 1800);
  processMacawQueue(); // próximo compartilhamento da fila já entra
  renderEffects();
}
function cancelMacawFlight() {
  state.macaw = 0; state.macawPerson = null; flyK = 0; runnerLiftY = 0;
  if (macawMesh) macawMesh.visible = false;
}
function processMacawQueue() {
  if (!canMacawFly() || !state.macawQueue.length) { renderEffects(); return; }
  startMacawFlight(state.macawQueue.shift());
}
// Altura do corredor no voo: sobe quando a arara agarra, cruza o céu
// balançando e desce suave no final. 0 fora do voo.
function macawLift() {
  if (state.macaw <= 0) return 0;
  const at = MACAW_DUR - state.macaw;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const up = smooth(0.85, 1.7, at), down = smooth(5.3, 6.35, at);
  return up * (1 - down) * 3.15;
}
function updateMacaw(dt, t) {
  if (!macawMesh) return;
  const flying = state.macaw > 0;
  macawMesh.visible = flying;
  flyK += ((flying ? 1 : 0) - flyK) * Math.min(1, dt * 5);
  if (!flying) { if (flyK < 0.02) flyK = 0; return; }
  const at = MACAW_DUR - state.macaw;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  // entra voando da esquerda/frente, agarra ele, cruza o céu e sai voando
  const enterK = smooth(0, 0.95, at), exitK = smooth(6.3, 7, at);
  let x = lerp(-7.5, state.laneX, enterK);
  let y = lerp(7.6, runnerLiftY + 2.62, enterK);
  let z = lerp(-15, -1.15, enterK);
  x = lerp(x, state.laneX - 6.5, exitK);
  y = lerp(y, 7.8, exitK); z = lerp(z, -13, exitK);
  if (enterK >= 1 && exitK <= 0) { // cruzeiro: acompanha a faixa dele
    x = state.laneX + Math.sin(t * 1.7) * 0.16;
    y = runnerLiftY + 2.62 + Math.sin(t * 5.2) * 0.09;
    z = -1.15;
  }
  macawMesh.position.set(x + curveOffset(z), y, z);
  macawMesh.rotation.y = curveYaw(z) + (enterK < 1 ? (1 - enterK) * 0.5 : exitK * -0.5);
  macawMesh.rotation.z = Math.sin(t * 2.1) * 0.07 - state.curve * 0.18;
  macawMesh.rotation.x = enterK < 1 ? (1 - enterK) * 0.35 : exitK * -0.2;
  // asas batendo: mais forte subindo/descendo, deslizando no cruzeiro
  const effort = enterK < 1 || at > 5.3 ? 1 : 0.55;
  const flap = Math.sin(t * (7 + effort * 5)) * (0.35 + effort * 0.45);
  macawParts.wings.forEach((w) => { w.pivot.rotation.z = w.side * flap; });
  macawParts.tail.forEach((tail, i) => {
    tail.rotation.x = 0.12 + Math.sin(t * 4.4 + i * 0.5) * 0.06;
  });
  if (macawParts.head) {
    macawParts.head.rotation.x = Math.sin(t * 5.2) * 0.07;
    macawParts.head.rotation.y = Math.sin(t * 1.9) * 0.14;
  }
  if (macawParts.body) macawParts.body.position.y = Math.sin(t * 5.2) * 0.05;
}


// ------------------------------------------------------------- curtidas
// A cada 100 curtidas da live a torcida levanta a plaquinha "VAI, TAHW!"
// na beira da pista e o corredor fica rapidão (fôlego) por 5 segundos.
// Não ocupa nenhum dos 3 slots de presente; a barrinha ❤️ zera e repete.
// Meta batida fora da corrida (ou no resgate/bote/corgi) espera na fila
// e dispara quando a corrida voltar.
function canCheer() {
  return state.running && !state.over && !state.paused && state.rescue <= 0 &&
    !state.caught && state.corgiReturn <= 0;
}
function receiveLikes(ev) {
  const n = Math.max(1, Math.min(1000, Math.floor(Number(ev && ev.count) || 1)));
  state.likes += n;
  while (state.likes >= LIKE_GOAL) {
    state.likes -= LIKE_GOAL;
    state.cheerQueue += 1;
  }
  updateHUD();
  processCheerQueue();
}
function processCheerQueue() {
  if (!canCheer() || state.cheerQueue <= 0) return;
  state.cheerQueue -= 1;
  startCheer();
  // meta dupla (200+ curtidas de uma vez): a próxima entra em seguida,
  // renovando o fôlego e levantando outra plaquinha
  if (state.cheerQueue > 0) setTimeout(processCheerQueue, 1200);
}
function startCheer() {
  state.cheer = 5;
  state.boost = Math.max(state.boost, 5); // rapidão por 5s
  spawnCheerSign();
  sfx.cheer();
  if (navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 120]);
  toast('❤️ 100 curtidas! VAI, TAHW! Fôlego por 5s!', 2800);
  renderEffects();
}
function cheerSignTexture() {
  if (cheerTex) return cheerTex;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#fff8e7'; cx.fillRect(0, 0, 512, 256);
  cx.strokeStyle = '#c9184a'; cx.lineWidth = 22; cx.strokeRect(11, 11, 490, 234);
  cx.fillStyle = '#c9184a'; cx.textAlign = 'center';
  cx.font = '900 92px system-ui, sans-serif';
  cx.fillText('VAI, TAHW!', 256, 128);
  cx.font = '64px system-ui, sans-serif';
  cx.fillText('❤️ ❤️ ❤️', 256, 212);
  cheerTex = new THREE.CanvasTexture(cv);
  if ('colorSpace' in cheerTex) cheerTex.colorSpace = THREE.SRGBColorSpace;
  return cheerTex;
}
function spawnCheerSign() {
  if (!scene || typeof THREE === 'undefined') return;
  const sign = new THREE.Group();
  // torcedorzinho segurando a plaquinha na beira da pista, pulando
  const fan = new THREE.Group();
  const body = cyl(0.22, 0.3, 0.75, 0x2a9d3f, 0, 0.55, 0, 10); fan.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mat(0xc68642));
  head.position.y = 1.18; fan.add(head);
  [-1, 1].forEach((side) => { // bracinhos pra cima segurando a placa
    const arm = cyl(0.06, 0.06, 0.75, 0xc68642, side * 0.34, 1.25, 0, 6);
    arm.rotation.z = side * -0.5; fan.add(arm);
  });
  sign.add(fan);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 1.65),
    new THREE.MeshBasicMaterial({ map: cheerSignTexture(), side: THREE.DoubleSide }));
  board.position.y = 2.35; sign.add(board);
  const back = box(3.42, 1.77, 0.06, 0x8a5a2e, 0, 2.35, -0.05); sign.add(back);
  const side = cheerSigns.length % 2 ? -1 : 1; // alterna o lado da pista
  sign.userData = { baseX: side * 4.6, z: -30, phase: Math.random() * 6 };
  sign.position.set(sign.userData.baseX + curveOffset(-30), 0, -30);
  scene.add(sign);
  cheerSigns.push(sign);
}
function updateCheerSigns(dt, move, t) {
  for (let i = cheerSigns.length - 1; i >= 0; i--) {
    const sign = cheerSigns[i];
    sign.userData.z += move; // fica no caminho: o corredor passa por ele
    const z = sign.userData.z;
    sign.position.set(sign.userData.baseX + curveOffset(z),
      Math.abs(Math.sin(t * 6 + sign.userData.phase)) * 0.22, z); // pulando de torcida
    sign.rotation.y = curveYaw(z) + Math.sin(t * 3 + sign.userData.phase) * 0.12;
    sign.rotation.z = Math.sin(t * 6 + sign.userData.phase) * 0.06;
    if (z > 9) { scene.remove(sign); cheerSigns.splice(i, 1); }
  }
}
function cancelCheerSigns() {
  for (const sign of cheerSigns) scene.remove(sign);
  cheerSigns.length = 0;
  state.cheer = 0;
}

// ------------------------------------------------------------- corrida
function fmtDist(m) { return m >= 1000 ? (m / 1000).toFixed(2).replace('.', ',') + ' km' : Math.floor(m) + ' m'; }
function fmtTime(s) { return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }
const hudCache = {}; // último valor escrito em cada cantinho do HUD
function hudSet(key, el, value, isWidth) {
  if (hudCache[key] === value) return; // igual ao quadro passado: não toca no DOM
  hudCache[key] = value;
  if (isWidth) el.style.width = value; else el.textContent = value;
}
function updateHUD() {
  hudSet('dist', els.distance, fmtDist(state.distance));
  hudSet('time', els.timer, fmtTime(state.time));
  hudSet('seeds', els.seeds, '🥭 ' + state.seeds);
  hudSet('lives', els.lives,
    '❤️'.repeat(Math.max(0, state.lives)) + '🖤'.repeat(Math.max(0, 3 - state.lives)));
  hudSet('record', els.record, fmtDist(Math.max(state.record, state.distance)));
  hudSet('chaosW', els['chaos-fill'], state.chaos + '%', true);
  hudSet('chaosP', els['chaos-pct'], state.chaos + '%');
  hudSet('likesW', els['likes-fill'], Math.min(100, state.likes) + '%', true);
  hudSet('likesC', els['likes-count'], state.likes + '/' + LIKE_GOAL);
}
// Filas de exibição dos quadradinhos foscos do ladinho da pista:
// presente fica 5s; aviso do jogo fica o tempo dele. Um de cada vez em
// cada fila, em sequência — nada sobrepõe nem apaga a mensagem anterior.
// O aviso desce pra baixo do banner de presente quando os dois aparecem.
// Enquanto qualquer quadradinho estiver na tela, a listinha rolando de
// presentes some com fade (sem parar a rolagem) pra não ficar um por
// cima do outro; quando o último sai, ela volta com fade.
const BANNER_MS = 5000;
const bannerQueue = [];
let bannerShowing = false;
const toastQueue = [];
let toastShowing = false;
// relógios das mensagens também congelam no pause: guarda quanto falta
// de cada quadradinho e só agenda a saída quando despausar
let bannerTimer = null, bannerEndsAt = 0, bannerRemaining = 0;
let toastTimer = null, toastEndsAt = 0, toastRemaining = 0;
function scheduleBannerHide(ms) {
  bannerRemaining = ms;
  if (state.paused) return;
  bannerEndsAt = Date.now() + ms;
  bannerTimer = setTimeout(() => {
    bannerTimer = null; bannerShowing = false;
    processBannerQueue(); // próximo da fila entra, ou o quadradinho some
  }, ms);
}
function scheduleToastHide(ms) {
  toastRemaining = ms;
  if (state.paused) return;
  toastEndsAt = Date.now() + ms;
  toastTimer = setTimeout(() => {
    toastTimer = null; toastShowing = false;
    processToastQueue();
  }, ms);
}
function freezeMessageTimers() {
  if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null;
    bannerRemaining = Math.max(0, bannerEndsAt - Date.now()); }
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null;
    toastRemaining = Math.max(0, toastEndsAt - Date.now()); }
}
function resumeMessageTimers() {
  if (bannerShowing && !bannerTimer) scheduleBannerHide(bannerRemaining || BANNER_MS);
  if (toastShowing && !toastTimer) scheduleToastHide(toastRemaining || 2200);
}
function syncGiftTickerVisibility() {
  const overlayVisible =
    (bannerShowing && !els.banner.classList.contains('hidden')) ||
    (toastShowing && !els.toast.classList.contains('hidden'));
  els['gift-ticker'].classList.toggle('ticker-hidden', overlayVisible);
}
function placeToast() {
  if (els.toast.classList.contains('hidden')) return;
  const landscape = window.innerWidth > window.innerHeight && window.innerHeight <= 520;
  const baseTop = Math.round(window.innerHeight *
    (landscape ? 0.14 : window.innerWidth <= 640 ? 0.155 : 0.15));
  const bannerVisible = bannerShowing && !els.banner.classList.contains('hidden');
  els.toast.style.top = (bannerVisible
    ? Math.max(baseTop, els.banner.offsetTop + els.banner.offsetHeight + 10)
    : baseTop) + 'px';
}
window.addEventListener('resize', placeToast);
function toast(msg, ms) {
  toastQueue.push({ msg: String(msg), ms: ms || 2200 });
  processToastQueue();
}
function processToastQueue() {
  if (toastShowing) return;
  const next = toastQueue.shift();
  if (!next) {
    els.toast.classList.add('hidden');
    syncGiftTickerVisibility(); // listinha volta se não há banner
    return;
  }
  toastShowing = true;
  els.toast.classList.add('hidden');
  els.toast.textContent = next.msg;
  void els.toast.offsetWidth; // reinicia a animação de entrada
  els.toast.classList.remove('hidden');
  placeToast();
  syncGiftTickerVisibility(); // listinha some atrás do aviso
  scheduleToastHide(next.ms);
}
// ------------------------------------------------------------- pause
// Pausou: corrida, efeitos, relógios, mensagens e música congelam.
// Presente/compartilhar/curtida que chegar no pause entra na fila e
// só dispara depois de despausar. Botão discreto no canto, tecla
// P/Esc e botão Start do controle pausam/continuam.
function syncPauseUI() {
  els['pause-screen'].classList.toggle('hidden', !state.paused);
  els['pause-btn'].classList.toggle('hidden', !state.running || state.paused);
  document.body.classList.toggle('paused', state.paused);
}
function setPaused(on) {
  if (!state.running || state.over || state.paused === !!on) { syncPauseUI(); return; }
  state.paused = !!on;
  if (state.paused) {
    freezeMessageTimers();
    if (musicEl && !musicEl.paused) musicEl.pause(); // música congela onde tá
    musicVol = 0; stopAmbient();
    sfx.click();
  } else {
    resumeMessageTimers();
    // Heart Me que chegou no pause salva na hora ao despausar, se a
    // janela de resgate ainda estiver aberta
    if (state.rescue > 0) {
      const hi = state.queue.findIndex((q) => q.key === 'heart_me');
      if (hi >= 0) rescueWithHeartMe(state.queue.splice(hi, 1)[0]);
    }
    if (state.chaos >= 100 && state.invasion <= 0 && state.rescue <= 0 &&
        state.corgiReturn <= 0) startInvasion();
    processQueue(); processMacawQueue(); processCheerQueue();
    sfx.click();
  }
  syncPauseUI(); renderEffects();
}
function togglePause() { if (state.running && !state.over) setPaused(!state.paused); }
function startRun() {
  ensureAudio(); // destrava o áudio; o ambiente da mata entra no loop
  state.running = true; state.over = false; state.paused = false; syncPauseUI();
  state.distance = 0; state.time = 0; state.seeds = 0; state.lives = 3;
  state.speed = 12.5; state.boost = 0; state.speedMark = 0;
  state.curve = 0; state.curveTarget = 0; state.curveDist = 0;
  state.lane = 0; state.laneX = 0; state.y = 0; state.vy = 0;
  state.sliding = 0; state.invuln = 0; state.stumble = 0; state.zone = 'estrada'; state.zoneDist = 0;
  state.caught = false; state.jaguarCatch = 0; state.lastTripAt = -99; jaguarX = 0.95;
  state.corgiReturn = 0; state.corgiResetDone = false;
  if (shipMesh) shipMesh.visible = false;
  cancelMonkeyThrow();
  cancelDino();
  cancelSloth(true);
  cancelFireworks();
  endLava(); state.flip = 0;
  state.firstPerson = 0; firstPersonK = 0; // começa sempre atrás dele
  cancelMacawFlight(); // voo anterior não continua; a fila espera a nova corrida
  cancelCheerSigns(); // plaquinha da corrida anterior sai; meta guardada dispara
  state.rescue = 0; els.rescue.classList.add('hidden');
  runPhase = 0; mountK = 0; airK = 0; slideK = 0;
  state.heroes = {}; state.villains = {};
  obstacles.splice(0).forEach((o) => scene.remove(o));
  seedsArr.splice(0).forEach((o) => scene.remove(o));
  spawnTimer = 1.2; seedTimer = 0.6;
  els['start-screen'].classList.add('hidden');
  els['end-screen'].classList.add('hidden');
  // sem frase na tela: onça deitada, tapa, susto e perseguição dizem tudo
  startJaguarIntro(); // deitada dormindo -> tapa -> acorda e corre atrás
  updateHUD();
  processQueue(); // presentes guardados disparam na nova corrida
  processMacawQueue(); // compartilhamento guardado chama a arara
  processCheerQueue(); // meta de curtidas guardada levanta a torcida
}
// Corgi (299): a nave levanta o corredor, leva ele de volta e solta na
// largada — distância, tempo, mangas e vidas zeram/recomeçam, a onça
// volta a perseguir atrás. Fila/efeitos da live e herói x vilão continuam.
function startCorgiReturn() {
  cancelMonkeyThrow();
  cancelDino(); // a nave leva o corredor: o dino fica pra trás
  cancelSloth(true); // e a preguiça também fica pra trás
  cancelFireworks();
  endLava(); state.flip = 0;
  state.firstPerson = 0; // a nave pega ele: câmera volta pra trás dele
  cancelMacawFlight(); // a nave pega ele: a arara solta e vai embora
  cancelCheerSigns();
  state.corgiReturn = GIFTS.piranhas.dur;
  state.corgiResetDone = false;
  if (shipMesh) shipMesh.visible = true;
  sfx.ufo();
  toast('🛸 O corgi te pegou pra voltar pro início!', 2800);
}
function resetRunToStart() {
  // a distância que ele já correu conta pro recorde antes de zerar
  if (state.distance > state.record) {
    state.record = Math.floor(state.distance);
    localStorage.setItem('corrida-aldeia-recorde', String(state.record));
  }
  // relógio da corrida volta a zero sem encurtar os efeitos ativos:
  // desloca o fim de cada um pelo tempo já corrido
  const elapsed = state.time;
  state.active.forEach((a) => { a.endsAt -= elapsed; });
  state.distance = 0; state.time = 0; state.seeds = 0; state.lives = 3;
  state.speed = 12.5; state.speedMark = 0;
  state.curve = 0; state.curveTarget = 0; state.curveDist = 0;
  state.lane = 0; state.laneX = 0; state.y = 0; state.vy = 0;
  state.sliding = 0; state.invuln = 0; state.stumble = 0;
  state.zone = 'estrada'; state.zoneDist = 0;
  state.caught = false; state.jaguarCatch = 0; state.lastTripAt = -99; jaguarX = 0.95;
  state.jaguar = 0; state.jaguarDur = 0; state.jaguarThreat = false; state.jaguarRoar = 0;
  state.startIntro = 0; state.introSlapped = false;
  if (jaguarMesh) jaguarMesh.visible = false;
  runPhase = 0; mountK = 0; airK = 0; slideK = 0;
  obstacles.splice(0).forEach((o) => scene.remove(o));
  seedsArr.splice(0).forEach((o) => scene.remove(o));
  arrows.splice(0).forEach((o) => scene.remove(o));
  spawnTimer = 1.2; seedTimer = 0.6;
  updateHUD(); renderEffects();
}
function finishCorgiReturn() {
  state.corgiReturn = 0;
  if (shipMesh) shipMesh.visible = false;
  state.invuln = 2;
  startJaguarIntro(); // largada de novo: onça deitada, tapa e perseguição
  toast('🏁 De volta à largada — distância zerada!', 2800);
  updateHUD();
  if (state.chaos >= 100 && state.invasion <= 0) startInvasion();
  processQueue();
  processMacawQueue();
  processCheerQueue();
}
function endRun(caughtByJaguar) {
  stopAmbient(); // tela de fim: o ambiente para (fade suave)
  state.startIntro = 0; state.introSlapped = false;
  cancelMonkeyThrow();
  cancelDino();
  cancelSloth(true);
  cancelFireworks();
  state.firstPerson = 0; // sai da primeira pessoa com transição suave
  cancelMacawFlight();
  cancelCheerSigns();
  state.running = false; state.over = true; state.paused = false; syncPauseUI();
  state.corgiReturn = 0; state.corgiResetDone = false;
  if (shipMesh) shipMesh.visible = false;
  state.rescue = 0; els.rescue.classList.add('hidden');
  const isRecord = state.distance > state.record;
  if (isRecord) {
    state.record = Math.floor(state.distance);
    localStorage.setItem('corrida-aldeia-recorde', String(state.record));
  }
  els['end-title'].textContent = caughtByJaguar
    ? (isRecord ? '🐆 A onça te pegou... mas é NOVO RECORDE!' : '🐆 A onça te pegou!')
    : isRecord ? '🏆 NOVO RECORDE!' : 'Fim da corrida!';
  els['end-stats'].innerHTML =
    '<div class="stat"><b>' + fmtDist(state.distance) + '</b><span>DISTÂNCIA</span></div>' +
    '<div class="stat"><b>' + fmtTime(state.time) + '</b><span>TEMPO</span></div>' +
    '<div class="stat"><b>🥭 ' + state.seeds + '</b><span>MANGAS</span></div>' +
    '<div class="stat"><b>' + fmtDist(state.record) + '</b><span>RECORDE</span></div>';
  els['hero-villain'].innerHTML =
    '<div><h3>🦸 Herói da corrida</h3>' + rankHTML(state.heroes) + '</div>' +
    '<div class="divider"></div>' +
    '<div><h3>😈 Vilão da corrida</h3>' + rankHTML(state.villains) + '</div>';
  els['end-screen'].classList.remove('hidden');
  if (isRecord) sfx.fanfare();
}
function rankHTML(map) {
  const rows = Object.values(map).sort((a, b) => b.pts - a.pts).slice(0, 5);
  if (!rows.length) return '<p class="rank-empty">ninguém ainda</p>';
  return rows.map((r, i) =>
    '<div class="rank-row"><span>' + (i + 1) + 'º</span>' + avatarHTML(r, 34) +
    '<span>' + escapeHTML(r.from) + '</span><span class="pts">' + r.pts + ' pts</span></div>').join('');
}
function escapeHTML(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}
function avatarHTML(person, size) {
  const name = (person && person.from) || '?';
  const url = person && person.avatar;
  if (url && /^https:\/\//i.test(url))
    return '<img class="avatar" style="width:' + size + 'px;height:' + size + 'px" src="' + escapeHTML(url) +
      '" alt="" onerror="this.outerHTML=window.__avatarFallback(\'' + escapeHTML(name).replace(/'/g, '') + '\',' + size + ')">';
  return window.__avatarFallback(name, size);
}
window.__avatarFallback = function (name, size) {
  const colors = ['#e63946', '#2a9d8f', '#f4a261', '#4361ee', '#9b5de5', '#00a896'];
  let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % colors.length;
  return '<span class="avatar avatar-fallback" style="width:' + size + 'px;height:' + size +
    'px;background:' + colors[h] + ';font-size:' + Math.round(size * 0.45) + 'px">' +
    escapeHTML(String(name).trim().charAt(0).toUpperCase() || '?') + '</span>';
};

function moveLane(dir) {
  if (!state.running || state.paused || state.corgiReturn > 0 || state.caught || state.rescue > 0) return;
  let next = Math.max(-1, Math.min(1, state.lane + dir));
  if (state.slippery > 0 && Math.random() < 0.45) // escorregou: vai além
    next = Math.max(-1, Math.min(1, next + dir));
  if (next !== state.lane) { state.lane = next; noise(0.12, 0.05, 900); }
}
function jump() {
  if (!state.running || state.paused || state.corgiReturn > 0 || state.caught || state.rescue > 0 || state.macaw > 0) return;
  if (state.y <= 0.01) { state.vy = 9.2; state.sliding = 0; state.flip = 0.0001; sfx.jump(); sfx.flip(); }
}
function slide() {
  if (!state.running || state.paused || state.corgiReturn > 0 || state.caught || state.rescue > 0 || state.macaw > 0) return;
  if (state.y > 0.4) state.vy = Math.min(state.vy, -11);
  state.sliding = 0.72; sfx.slide();
}
function trip(ob) {
  if (state.invuln > 0 || state.corgiReturn > 0 || state.caught || state.rescue > 0) return;
  if (state.macaw > 0) return; // voando com a arara: invencível, obstáculos passam embaixo
  if (state.capy > 0) { // montado na capivara: ela derruba e protege
    if (ob) breakObstacle(ob);
    return;
  }
  if (state.shield > 0) {
    state.shield = 0; state.invuln = 1.4; sfx.shield();
    toast('🛡️ A bengala doce te salvou!');
    if (ob) breakObstacle(ob); return;
  }
  state.startIntro = 0; state.introSlapped = false; // tropeço cancela a largada
  // tropeçou de novo com a onça ainda colada atrás = ela alcança
  const chained = state.jaguarThreat && state.jaguar > 0;
  state.lives -= 1; state.invuln = 1.8; state.stumble = 0.7;
  state.speed = Math.max(10, state.speed * 0.55);
  state.lastTripAt = state.time;
  sfx.hit(); if (navigator.vibrate) navigator.vibrate(160);
  updateHUD();
  if (state.lives <= 0) { startRescue(); return; } // janela de espera pelo Heart Me
  if (chained) { catchByJaguar(); return; }
  // perdeu vida: a onça volta a encostar, ameaçadora, por uns segundos
  jaguarAppear(3.8, true);
  toast('💥 Tropeçou! ' + state.lives + (state.lives === 1 ? ' vida' : ' vidas') +
    ' — a onça encostou, não tropeça de novo!', 2600);
}
function breakObstacle(ob) {
  ob.userData.hit = true;
  scene.remove(ob);
  const i = obstacles.indexOf(ob); if (i >= 0) obstacles.splice(i, 1);
  sfx.breakIt();
}

// ------------------------------------------------------------- resgate
// Acabaram as 3 vidas: NÃO acaba na hora. Abre janela de 10s com contagem
// na tela — Heart Me da live salva (vida extra, onça recua, continua de
// onde parou). Ninguém mandou: a onça pega e aí sim fim de jogo.
function startRescue() {
  state.rescue = 10;
  state.jaguarThreat = false;
  state.speed = Math.min(state.speed, 6);
  if (jaguarMesh) jaguarMesh.visible = true;
  state.jaguarRoar = 0.9;
  sfx.jaguarRoar();
  if (navigator.vibrate) navigator.vibrate([160, 70, 160]);
  els.rescue.classList.remove('hidden');
  els['rescue-count'].textContent = '10';
  toast('💗 Manda um Heart Me pra salvar!', 3200);
}
function rescueWithHeartMe(item) {
  state.rescue = 0;
  els.rescue.classList.add('hidden');
  state.lives = 1; // vida extra: continua correndo de onde parou
  state.invuln = 2.5; state.stumble = 0;
  state.speed = Math.max(state.speed, 9.5);
  // a onça recua: fica pra trás ao longo dos próximos segundos
  state.jaguar = 2.4; state.jaguarDur = 3.8; state.jaguarThreat = false;
  score(state.heroes, item, GIFTS.heart_me.weight);
  sfx.fanfare();
  showBanner(item, false, '💗 SALVOU! Vida extra — corre, Tahw!');
  toast('💗 Heart Me salvou! +1 vida', 3000);
  updateHUD(); renderEffects(); processQueue(); processMacawQueue();
}
function rescueExpired() {
  state.rescue = 0;
  els.rescue.classList.add('hidden');
  catchByJaguar(); // bote final e fim de jogo
}

// ------------------------------------------------------------- presentes
// Fila de EXIBIÇÃO do quadradinho fosco: cada mensagem de presente fica
// 5 segundos na tela e a próxima só entra depois, em sequência — presente
// que chega no mesmo segundo espera, sem sobrepor nem apagar o anterior.
// Vale pro banner de disparo, pro de fila, pro resgate e pro seguidor novo.
function showBanner(item, queued, message) {
  bannerQueue.push({ item: { ...item }, queued: !!queued, message: message || null });
  processBannerQueue();
}
function processBannerQueue() {
  if (bannerShowing) return;
  const next = bannerQueue.shift();
  if (!next) {
    els.banner.classList.add('hidden');
    placeToast();
    syncGiftTickerVisibility(); // listinha volta se não há aviso
    return;
  }
  bannerShowing = true;
  const item = next.item;
  const g = item.key === 'share'
    ? { name: 'compartilhou a live', emoji: '🦜', desc: 'a arara azul te puxou pra voar e pegar mangas no céu!' }
    : (GIFTS[item.key] || GIFTS.other);
  els.banner.classList.add('hidden');
  els.banner.innerHTML =
    '<div class="banner-avatar">' + avatarHTML(item, 64) +
    (g.img ? '<img class="banner-gift" src="' + g.img + '" alt="">'
           : '<span class="banner-gift-emoji">' + (g.emoji || '🎁') + '</span>') + '</div>' +
    '<div class="banner-text"><h2>' + escapeHTML(item.from) + '</h2>' +
    '<div class="banner-gift-name">' +
    (item.key === 'share' ? 'compartilhou a live! 🦜' : 'mandou ' + escapeHTML(g.name) + '!') + '</div>' +
    '<p>' + escapeHTML(next.message ||
      ((next.queued ? '⏳ guardado na fila — ' : '') + g.desc)) + '</p></div>';
  void els.banner.offsetWidth; // reinicia a animação de entrada a cada mensagem
  els.banner.classList.remove('hidden');
  placeToast(); // aviso do jogo desce pra não ficar embaixo do banner
  syncGiftTickerVisibility(); // listinha some atrás do presente mandado
  scheduleBannerHide(BANNER_MS);
}
function receiveGift(ev) {
  const key = GIFTS[ev.giftKey] ? ev.giftKey : 'other';
  let count = Math.max(1, Math.min(30, Number(ev.repeatCount || 1)));
  let rescued = false;
  if (state.rescue > 0 && !state.paused && key === 'heart_me') {
    // janela de resgate: o primeiro Heart Me salva na hora, fora da fila;
    // o resto do combo entra normal (efeito de sempre da lontra)
    count -= 1; rescued = true;
    state.chaos = Math.min(100, state.chaos + 3);
    rescueWithHeartMe({ key, from: ev.from || 'Visitante', avatar: ev.avatar || null, uniqueId: ev.uniqueId || null });
    if (count <= 0) { updateHUD(); renderEffects(); return; }
  }
  for (let i = 0; i < count; i++) { // combo conta um por um
    state.queue.push({ key, from: ev.from || 'Visitante', avatar: ev.avatar || null, uniqueId: ev.uniqueId || null });
    state.chaos = Math.min(100, state.chaos + 3);
  }
  if (state.chaos >= 100 && state.invasion <= 0 && state.rescue <= 0 &&
      state.corgiReturn <= 0 && !state.paused) startInvasion();
  updateHUD(); renderEffects();
  if (!rescued) {
    const first = state.queue[state.queue.length - count];
    const willWait = !state.running || state.paused || state.rescue > 0 || state.corgiReturn > 0 ||
      state.caught || state.active.length >= 3 ||
      state.active.some((a) => a.key === key);
    showBanner(first, willWait);
  }
  processQueue();
}
function processQueue() {
  // durante o resgate, o bote da onça ou o retorno do corgi, presente
  // novo espera na fila e só dispara quando a corrida volta
  if (!state.running || state.paused || state.rescue > 0 || state.caught || state.corgiReturn > 0) {
    renderEffects(); return;
  }
  let progressed = true;
  while (progressed && state.active.length < 3) {
    progressed = false;
    const idx = state.queue.findIndex((q) => !state.active.some((a) => a.key === q.key));
    if (idx >= 0) {
      const item = state.queue.splice(idx, 1)[0];
      activateGift(item); progressed = true;
    }
  }
  renderEffects();
}
function score(map, item, pts) {
  const id = item.uniqueId || item.from;
  if (!map[id]) map[id] = { from: item.from, avatar: item.avatar, pts: 0 };
  map[id].pts += pts; if (item.avatar) map[id].avatar = item.avatar;
}
function activateGift(item) {
  const g = GIFTS[item.key];
  const entry = { ...item, endsAt: state.time + g.dur, dur: g.dur };
  state.active.push(entry);
  score(g.help ? state.heroes : state.villains, item, g.weight);
  sfx.gift(g.help);
  applyGiftEffect(item.key, item);
  renderEffects();
}
function applyGiftEffect(key, item) {
  switch (key) {
    case 'gg': startSloth(item); break; // preguiça jogando pedras na faixa dele
    case 'other': state.seeds += 10; break;
    case 'candy_cane': state.shield = Math.max(state.shield, 7); toast('🍬 Escudo da bengala doce!'); break;
    case 'perfume': state.boost = 6; state.invuln = Math.max(state.invuln, 2); toast('🌸 Fôlego extra!'); break;
    case 'capybara': state.capy = 10; capyMesh.visible = true; toast('🦫 Monta na capivara! Ela derruba tudo por 10s'); break;
    case 'heart_me':
      if (state.lives < 3) { state.lives += 1; toast('🦦 A lontra trouxe uma vida!'); }
      else { state.seeds += 30; toast('🦦 Lontra trouxe 30 mangas!'); }
      state.magnet = 5; break;
    case 'rose':
      startMonkeyThrow(); // macaco aparece e joga as cascas, uma por uma
      toast('🐵 O macaco apareceu e tá jogando cascas de banana!'); break;
    case 'love_you': state.slippery = 5; toast('💕 Pista escorregadia por 5s!'); break;
    case 'heart_hands':
      state.firstPerson = 11; sfx.firstPerson();
      toast('🫶 Câmera em primeira pessoa por 11s!', 2600); break;
    case 'fireworks': startFireworks(item); break; // fogos empurram 500m pra trás
    case 'mini_dino': startDino(item); break; // dino na frente comendo as mangas
    case 'hood': startLava(item); break; // capuz do bem: chão vira lava por 9s
    case 'donut':
      for (let i = 0; i < 4; i++) spawnObstacle('mud', Math.floor(Math.random() * 3) - 1, -50 - i * 13);
      toast('🍩 Lama na pista!'); break;
    case 'mustache': state.hurricane = 12; toast('🌪️ Furacão na trilha!'); break;
    case 'super_gg': state.bow = 15; toast('🏹 Arco e flecha: toque pra atirar!'); break;
    case 'coconut_tree':
      state.quake = 15; sfx.quake();
      if (navigator.vibrate) navigator.vibrate([220, 90, 220, 90, 320]);
      toast('🌴 Terremoto! A tela tá tremendo!', 2600); break;
    case 'piranhas': startCorgiReturn(); break;
    case 'galaxy': state.dark = 12; toast('🌌 Noite escura... só as mangas brilham'); break;
  }
  updateHUD();
}
// Capuz do Bem (10 moedas): o chão vira LAVA por 9 segundos. A pista
// borbulha e só dá pra correr pulando de pedra comprida em pedra comprida
// (plataformas nas faixas, sempre alcançáveis: a próxima fica no máximo
// 1 faixa pro lado). Pisou na lava = queimou (tropeça/perde vida),
// respeitando escudo da bengala, capivara montada e voo da arara.
function startLava(item) {
  state.lava = 9;
  if (roadMat && TEX.lava) { roadMat.map = TEX.lava; roadMat.needsUpdate = true; }
  lavaStones.splice(0).forEach((st) => scene.remove(st.mesh));
  lavaLastLane = state.lane;
  lavaSpawnZ = 6; // primeira pedra já embaixo dele: dá tempo de reagir
  spawnLavaStone(state.lane, 2, 12);
  lavaSpawnZ = -4;
  sfx.lava();
  if (navigator.vibrate) navigator.vibrate([100, 60, 100]);
  toast('🌋 Capuz de ' + item.from + ': O CHÃO É LAVA! Pula de pedra em pedra!', 3000);
}
function spawnLavaStone(lane, z, len) {
  const mesh = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, len),
    new THREE.MeshLambertMaterial({ map: TEX.stone }));
  top.position.y = 0.1; top.castShadow = true; top.receiveShadow = true;
  mesh.add(top);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, len + 0.15),
    new THREE.MeshBasicMaterial({ color: 0xff6a00 })); // borda brilhando de calor
  rim.position.y = 0.05; mesh.add(rim);
  mesh.userData.baseX = LANES[lane + 1];
  mesh.position.z = z;
  placeOnTrack(mesh);
  scene.add(mesh);
  lavaStones.push({ mesh, lane, z, len });
}
function endLava() {
  state.lava = 0;
  if (roadMat && TEX.road) { roadMat.map = TEX.road; roadMat.needsUpdate = true; }
  lavaStones.splice(0).forEach((st) => scene.remove(st.mesh));
}
function updateLava(dt, move, t) {
  if (state.lava <= 0) return;
  // borbulha de vez em quando + textura da lava rolando com a pista
  if (t > lavaBubbleAt) { lavaBubbleAt = t + 0.5 + Math.random() * 0.7; noise(0.22, 0.045, 420); }
  if (move > 0 && TEX.lava) TEX.lava.offset.y += move * 22 / 180;
  for (let i = lavaStones.length - 1; i >= 0; i--) {
    const st = lavaStones[i];
    st.z += move; st.mesh.position.z = st.z;
    placeOnTrack(st.mesh);
    if (st.z - st.len / 2 > 9) { scene.remove(st.mesh); lavaStones.splice(i, 1); }
  }
  lavaSpawnZ += move;
  while (lavaSpawnZ > -96) { // pedras compridas com vão pulável entre elas
    const len = 6.5 + Math.random() * 3;
    const lane = Math.max(-1, Math.min(1,
      lavaLastLane + Math.floor(Math.random() * 3) - 1));
    lavaLastLane = lane;
    const z = lavaSpawnZ - len / 2;
    spawnLavaStone(lane, z, len);
    lavaSpawnZ = z - len / 2 - (3.6 + Math.random() * 1.8); // vão de lava
  }
  // pisou na lava? (no chão, fora de pedra, sem voar/montado protegido)
  if (state.running && state.y <= 0.05 && state.macaw <= 0 &&
      state.corgiReturn <= 0 && state.rescue <= 0 && !state.caught) {
    const onStone = lavaStones.some((st) =>
      Math.abs(st.mesh.userData.baseX - state.laneX) < 1.05 &&
      Math.abs(st.z) < st.len / 2 + 0.3);
    if (!onStone && state.invuln <= 0) {
      sfx.burn();
      toast('🔥 Pisou na lava!', 1600);
      trip(null); // escudo/capivara protegem dentro do trip
    }
  }
}
// Fogos de Artifício (5 moedas): explosão colorida na frente do corredor
// empurra ele 500 metros pra trás (a distância diminui animado, sem ficar
// negativa — a menos de 500m da largada, volta só até o começo). Combo
// conta um por um: cada presente que dispara volta mais 500m.
function startFireworks(item) {
  const back = Math.min(500, Math.floor(state.distance));
  state.pushback += 500; // o tick desconta animado e para no zero
  state.stumble = Math.max(state.stumble, 0.9); // tropeça com o susto
  state.speed = Math.max(7, state.speed * 0.55);
  fireworkPush = 1;
  sfx.fireworks();
  if (navigator.vibrate) navigator.vibrate([120, 50, 180]);
  const colors = [0xff4757, 0xffa502, 0x2ed573, 0x1e90ff, 0xeccc68, 0xff6b81];
  const spots = [[0, 4.6, -8], [-2.5, 5.6, -10], [2.5, 5.2, -9.5], [-1.3, 3.9, -7.5], [1.4, 6.2, -11]];
  spots.forEach((s, i) => fireworkQueue.push({
    delay: i * 0.19,
    x: state.laneX + s[0], y: s[1], z: s[2],
    color: colors[(i + Math.floor(Math.random() * colors.length)) % colors.length]
  }));
  toast(back >= 500
    ? '🎆 Fogos de ' + item.from + '! Voltou 500m pra trás!'
    : '🎆 Fogos de ' + item.from + '! Voltou até a largada!', 2800);
}
function spawnFireworkBurst(x, y, z, color) {
  const n = 60; // faísca um pouquinho maior compensa: mesmo brilho, menos partícula
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const vel = new Float32Array(n * 3); // velocidade em array, sem objeto por faísca
  const br = ((color >> 16) & 255) / 255, bg = ((color >> 8) & 255) / 255,
    bb = (color & 255) / 255, ox = x + curveOffset(z);
  for (let i = 0; i < n; i++) {
    // faíscas saindo em esfera, umas mais rápidas que outras
    const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    const sp = 2.6 + Math.random() * 3.4, j = i * 3;
    vel[j] = Math.sin(ph) * Math.cos(th) * sp;
    vel[j + 1] = Math.cos(ph) * sp * 0.82;
    vel[j + 2] = Math.sin(ph) * Math.sin(th) * sp * 0.55;
    pos[j] = ox; pos[j + 1] = y; pos[j + 2] = z;
    const w = Math.random() * 0.45; // mistura com branco, sem alocar Color
    col[j] = br + (1 - br) * w; col[j + 1] = bg + (1 - bg) * w;
    col[j + 2] = bb + (1 - bb) * w;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.2, vertexColors: true, transparent: true, opacity: 1,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  const points = new THREE.Points(geo, mat);
  // clarão no centro da explosão, some rapidinho
  const flash = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 8, 6),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75,
      depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.position.set(x + curveOffset(z), y, z);
  scene.add(points); scene.add(flash);
  fireworkBursts.push({ points, flash, vel, age: 0, life: 1.45 });
}
function updateFireworks(dt) {
  for (let i = fireworkQueue.length - 1; i >= 0; i--) {
    fireworkQueue[i].delay -= dt;
    if (fireworkQueue[i].delay <= 0) {
      const f = fireworkQueue.splice(i, 1)[0];
      spawnFireworkBurst(f.x, f.y, f.z, f.color);
    }
  }
  for (let i = fireworkBursts.length - 1; i >= 0; i--) {
    const b = fireworkBursts[i];
    b.age += dt;
    const p = b.points.geometry.attributes.position, pa = p.array, vel = b.vel;
    const drag = 1 - dt * 0.9; // perde força no ar
    for (let j = 0; j < vel.length; j += 3) {
      vel[j + 1] -= 3.4 * dt; // faísca cai devagar, igual fogo de verdade
      vel[j] *= drag; vel[j + 1] *= drag; vel[j + 2] *= drag;
      pa[j] += vel[j] * dt; pa[j + 1] += vel[j + 1] * dt; pa[j + 2] += vel[j + 2] * dt;
    }
    p.needsUpdate = true;
    const k = Math.max(0, 1 - b.age / b.life);
    b.points.material.opacity = k;
    b.flash.material.opacity = 0.75 * Math.max(0, 1 - b.age / 0.28);
    b.flash.scale.setScalar(1 + b.age * 3.2);
    if (b.age >= b.life) {
      scene.remove(b.points); scene.remove(b.flash);
      b.points.geometry.dispose(); b.points.material.dispose();
      b.flash.geometry.dispose(); b.flash.material.dispose();
      fireworkBursts.splice(i, 1);
    }
  }
}
function cancelFireworks() {
  fireworkQueue.length = 0;
  state.pushback = 0; fireworkPush = 0;
  for (const b of fireworkBursts) {
    scene.remove(b.points); scene.remove(b.flash);
    b.points.geometry.dispose(); b.points.material.dispose();
    b.flash.geometry.dispose(); b.flash.material.dispose();
  }
  fireworkBursts.length = 0;
}
const INVASIONS = ['🦎 Invasão de jacarés!', '🐆 Invasão de onças pintadas!', '🐍 Invasão de jiboias!'];
function startInvasion() {
  state.invasion = 10;
  state.invasionLeft = 7; // bichos que ainda vão atravessar
  state.invasionSpawn = 0; // primeiro entra já
  state.invasionSide = Math.random() < 0.5 ? -1 : 1;
  toast(INVASIONS[state.invasionKind % 3], 3200);
  sfx.roar();
}
// Bicho da invasão ATRAVESSA a pista de um lado pro outro, virando
// obstáculo móvel nas faixas: encostar tropeça (escudo/capivara/
// invencibilidade protegem, igual aos outros obstáculos; dá pra pular
// por cima ou trocar de faixa). Um de cada vez, espaçados no tempo e
// alternando o lado de entrada — sempre sobra caminho pra desviar.
function spawnCrossingAnimal() {
  const side = state.invasionSide;
  state.invasionSide = -side;
  const lane = Math.floor(Math.random() * 3) - 1; // faixa onde ele chega no corredor
  const z = -72;
  const o = spawnObstacle('animal', lane, z);
  const startX = side * 6.4, endX = LANES[lane + 1];
  const travel = Math.abs(z) / Math.max(8, state.speed); // tempo até o corredor
  o.userData.baseX = startX;
  o.userData.crossVx = (endX - startX) / travel; // atravessa e chega na faixa
  o.userData.baseRotY = side < 0 ? -Math.PI / 2 : Math.PI / 2; // focinho pro movimento
  o.userData.crossPhase = Math.random() * 6;
  placeOnTrack(o);
  return o;
}
function renderEffects() {
  els['effects-count'].textContent = state.active.length + '/3';
  els['effects-list'].innerHTML = state.active.map((a) => {
    const g = GIFTS[a.key];
    const left = Math.max(0, Math.ceil(a.endsAt - state.time));
    return '<div class="effect-row">' + avatarHTML(a, 20) + giftIcon(g, 20) +
      '<span>' + escapeHTML(g.name) + ' · ' + left + 's</span></div>';
  }).join('') || '<div class="effect-row" style="opacity:.7">nenhum efeito agora</div>';
  const grouped = {};
  state.queue.forEach((q) => {
    const id = q.key + '|' + (q.uniqueId || q.from);
    if (!grouped[id]) grouped[id] = { ...q, n: 0 };
    grouped[id].n += 1;
  });
  const macawRows =
    (state.macaw > 0 && state.macawPerson
      ? '<div class="queue-row">' + avatarHTML(state.macawPerson, 20) +
        '<span>🦜 voando com a arara · ' + Math.ceil(state.macaw) + 's</span></div>' : '') +
    state.macawQueue.slice(0, 3).map((person) =>
      '<div class="queue-row">' + avatarHTML(person, 20) +
      '<span>fila: 🦜 arara de ' + escapeHTML(person.from) + '</span></div>').join('');
  const cheerRows =
    (state.cheer > 0
      ? '<div class="queue-row"><span>❤️ torcida: VAI, TAHW! · ' + Math.ceil(state.cheer) + 's</span></div>' : '') +
    (state.cheerQueue > 0
      ? '<div class="queue-row"><span>fila: ❤️ torcida ×' + state.cheerQueue + '</span></div>' : '');
  els['queue-list'].innerHTML = cheerRows + macawRows + Object.values(grouped).slice(0, 5).map((q) => {
    const g = GIFTS[q.key];
    return '<div class="queue-row">' + avatarHTML(q, 20) + giftIcon(g, 20) +
      '<span>fila: ' + escapeHTML(g.name) + (q.n > 1 ? ' ×' + q.n : '') + '</span></div>';
  }).join('');
}
function shootArrow() {
  if (state.bow <= 0 || !state.running || state.paused || state.rescue > 0 || state.corgiReturn > 0 || state.macaw > 0) return;
  const target = obstacles
    .filter((o) => o.position.z < -3 && o.position.z > -70 && o.userData.type !== 'mud')
    .sort((a, b) => b.position.z - a.position.z)[0];
  const arrow = new THREE.Group();
  const shaft = cyl(0.03, 0.03, 1.1, 0x8a5a2e, 0, 0, 0, 6); shaft.rotation.x = Math.PI / 2; arrow.add(shaft);
  const tip = cone(0.09, 0.3, 0xd9d9d9, 0, 0, -0.68); tip.rotation.x = -Math.PI / 2; arrow.add(tip);
  arrow.position.set(state.laneX, 1.5 + state.y, -1);
  arrow.userData.pos = arrow.position.clone();
  arrow.userData.target = target || null;
  scene.add(arrow); arrows.push(arrow);
  sfx.arrow();
}

// ------------------------------------------------------------- zonas
const ZONES = {
  estrada: { sky:new THREE.Color(0x8fd4f5), fog:[26, 92], ground:new THREE.Color(0xffffff), cloud:new THREE.Color(0xffffff), mountain:new THREE.Color(0xffffff), forest:new THREE.Color(0xffffff), sun:1.42, hemi:1.16, label:'🌤️ Estrada da aldeia' },
  mata:    { sky:new THREE.Color(0x2e6b4a), fog:[14, 62], ground:new THREE.Color(0xb7d8a4), cloud:new THREE.Color(0x729e82), mountain:new THREE.Color(0x7d9a8c), forest:new THREE.Color(0x86a98f), sun:0.78, hemi:0.72, label:'🌳 Mata fechada!' }
};
function setZone(zone) {
  if (state.zone === zone) return;
  state.zone = zone; state.zoneDist = 0;
  toast(ZONES[zone].label);
}
const ROAD_TINT = { estrada: new THREE.Color(0xffffff), mata: new THREE.Color(0x9a7a55) };
function blendZone(dt) {
  const z = ZONES[state.zone], k = Math.min(1, dt * 0.9);
  scene.background.lerp(z.sky, k);
  scene.fog.color.copy(scene.background);
  scene.fog.near += (z.fog[0] - scene.fog.near) * k;
  scene.fog.far += (z.fog[1] - scene.fog.far) * k;
  groundMat.color.lerp(z.ground, k);
  for (const c of clouds) c.material.color.lerp(z.cloud, k); // nuvem escurece na mata
  for (const hm of horizonMats) // horizonte escurece junto, sem perder o tom próprio
    hm.mat.color.lerp(hm.tmp.copy(hm.base).multiply(z[hm.kind]), k);
  sun.intensity += (z.sun - sun.intensity) * k;
  hemi.intensity += (z.hemi - hemi.intensity) * k;
  roadMat.color.lerp(ROAD_TINT[state.zone], k); // cor pronta, sem alocar por quadro
}

// ------------------------------------------------------------- loop
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.y = w < h ? 6.1 : 5.2;
  camera.position.z = w < h ? 9.6 : 8.4;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

function tick(now) {
  requestAnimationFrame(tick);
  pollGamepad(); // Start do controle despausa mesmo com o jogo congelado
  // teto de 30 FPS: quadro que chegou cedo demais espera o próximo —
  // ritmo constante pro encoder da live e metade do trabalho por segundo
  if (clock.last && now - clock.last < FRAME_MS - 1) return;
  const dt = clock.last ? Math.min(0.05, (now - clock.last) / 1000) : 1 / TARGET_FPS;
  clock.last = now;
  const t = now / 1000;
  if (state.paused) {
    // tudo congelado: só redesenha o mesmo quadro (resize não quebra)
    if (renderer && scene && camera) renderer.render(scene, camera);
    return;
  }
  updateAmbient(dt); // música do Tahw + mata baixinha (passarinhos/riozinho)
  // terremoto do coqueiro: intensidade da tremedeira (suaviza no finalzinho)
  const quakeK = state.quake > 0 && state.running && state.rescue <= 0
    ? Math.min(1, state.quake / 1.6) : 0;
  // primeira pessoa: entra/sai com transição suave (~0,65s), sem corte
  // seco. Resgate, bote, nave do corgi e voo da arara puxam a câmera de
  // volta pra trás dele enquanto duram; o relógio do efeito segue as
  // regras de sempre (congela no resgate, igual aos outros timers).
  const firstPersonTarget = state.firstPerson > 0 && state.running &&
    state.rescue <= 0 && !state.caught && state.corgiReturn <= 0 &&
    state.macaw <= 0 ? 1 : 0;
  firstPersonK += Math.max(-dt / 0.65,
    Math.min(dt / 0.65, firstPersonTarget - firstPersonK));
  firstPersonK = Math.max(0, Math.min(1, firstPersonK));

  if (state.running) {
    if (state.rescue <= 0) state.time += dt; // relógio para na janela de resgate
    const returning = state.corgiReturn > 0;
    if (state.rescue > 0) { // janela de espera: mundo freia, contagem na tela
      state.speed = Math.max(0, state.speed - dt * 14);
      state.distance += state.speed * dt * 0.62;
      state.rescue -= dt;
      const left = Math.max(0, Math.ceil(state.rescue));
      if (els['rescue-count'].textContent !== String(left)) {
        els['rescue-count'].textContent = String(left);
        if (left > 0 && left <= 3) tone(520, 0.16, 'sine', 0.16, 380); // coração apertando
      }
      if (state.rescue <= 0) rescueExpired();
    } else if (state.caught) { // bote da onça: corrida freia até parar
      state.speed = Math.max(0, state.speed - dt * 16);
      state.distance += state.speed * dt * 0.62;
      if (state.jaguarCatch > 0) {
        state.jaguarCatch -= dt;
        if (state.jaguarCatch <= 0) { state.jaguarCatch = 0; endRun(true); }
      }
    } else if (!returning) {
      // rampa de velocidade: tranquilo no começo, rápido e tenso longe.
      // 0m≈12,5 · 500m≈17 · 1km≈20 · 2km≈26 · 3,5km≈32 · teto 42
      const targetSpeed = Math.min(42, 12.5 + 30 * (1 - Math.exp(-state.distance / 2900))) +
        (state.boost > 0 ? 3.5 : 0);
      const accel = targetSpeed > state.speed ? 0.85 : 2.6; // sobe firme, freia rápido no tropeço
      state.speed += Math.max(-accel * dt, Math.min(accel * dt, targetSpeed - state.speed));
      const mark = [500, 1000, 2000, 3500, 5500][state.speedMark];
      if (mark && state.distance >= mark) {
        state.speedMark += 1;
        toast('⚡ ' + fmtDist(mark) + ' — a corrida acelerou!', 1800);
      }
      state.distance += state.speed * dt * 0.62; // metros
      state.zoneDist += state.speed * dt * 0.62;
      if (state.zoneDist > 260) setZone(state.zone === 'estrada' ? 'mata' : 'estrada');
    }
    // fogos: desconta os 500m animado, sem passar da largada (distância
    // nunca fica negativa; chegou no zero, o resto do empurrão se perde)
    if (state.pushback > 0 && state.rescue <= 0 && !state.caught && state.corgiReturn <= 0) {
      const step = Math.min(state.pushback, dt * 170); // 500m em ~3s
      state.pushback -= step;
      state.distance = Math.max(0, state.distance - step);
      if (state.distance <= 0) state.pushback = 0;
      const marks = [500, 1000, 2000, 3500, 5500];
      while (state.speedMark > 0 && state.distance < marks[state.speedMark - 1])
        state.speedMark -= 1; // voltou pra trás do marco: ele pode disparar de novo
    }
    // timers de efeito (congelam na janela de resgate)
    if (state.rescue <= 0)
      ['shield','magnet','capy','slippery','quake','dark','hurricane','dino','sloth','lava','bow','invuln','stumble','boost','firstPerson','cheer']
        .forEach((k) => { if (state[k] > 0) state[k] = Math.max(0, state[k] - dt); });
    if (state.macaw > 0 && state.rescue <= 0 && !state.caught) {
      state.macaw -= dt;
      if (state.macaw <= 0) finishMacawFlight(); // desceu: próximo da fila entra
    }
    if (state.corgiReturn > 0) {
      state.corgiReturn -= dt;
      // no meio da viagem a corrida zera: ele já está a caminho da largada
      if (!state.corgiResetDone && state.corgiReturn <= GIFTS.piranhas.dur / 2) {
        state.corgiResetDone = true;
        resetRunToStart();
      }
      if (state.corgiReturn <= 0) finishCorgiReturn();
    }
    if (state.dino <= 0 && state.dinoPerson) cancelDino(); // acabou os 10s: ele some
    if (state.sloth <= 0 && state.slothPerson) cancelSloth(); // acabou os 8s: ela some (pedra pousada fica)
    if (state.lava <= 0 && lavaStones.length) endLava(); // acabou os 9s: pista volta ao normal
    // animação de largada: tapa na onça deitada, depois perseguição normal
    if (state.startIntro > 0 && !returning && !state.caught && state.rescue <= 0) {
      state.startIntro -= dt;
      if (state.startIntro <= 0) {
        state.startIntro = 0;
        // ela já tá galopando atrás: entra no relógio normal de ficar pra trás
        state.jaguar = 3.4; state.jaguarDur = 4.2; state.jaguarThreat = false;
      }
    }
    // onça fica pra trás com o tempo (pausa se a nave do corgi levou ele)
    if (state.jaguar > 0 && !returning && !state.caught && state.rescue <= 0) {
      state.jaguar -= dt;
      if (state.jaguar <= 0) { state.jaguar = 0; state.jaguarThreat = false; }
    }
    // efeitos ativos expiram -> abre vaga da fila
    let expired = false; // compacta no lugar, sem array novo por quadro
    for (let i = state.active.length - 1; i >= 0; i--)
      if (state.active[i].endsAt <= state.time) { state.active.splice(i, 1); expired = true; }
    if (expired) processQueue(); else if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) renderEffects();
    if (state.invasion > 0 && state.rescue <= 0 && !returning) {
      state.invasion -= dt;
      if (state.invasionLeft > 0 && !state.caught) {
        state.invasionSpawn -= dt;
        if (state.invasionSpawn <= 0) {
          state.invasionSpawn = 1.15; // espaçados: sempre dá pra desviar
          state.invasionLeft -= 1;
          spawnCrossingAnimal();
        }
      }
      if (state.invasion <= 0) { state.chaos = 0; state.invasionKind += 1; }
    }
    // furacão empurra de faixa
    if (state.hurricane > 0 && !state.caught && state.rescue <= 0 && state.macaw <= 0 && Math.random() < dt * 0.55) moveLane(Math.random() < 0.5 ? -1 : 1);
    // spawn
    if (!returning && !state.caught && state.rescue <= 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0 && state.lava > 0) spawnTimer = 0.4; // na lava, o desafio é a pedra
      else if (spawnTimer <= 0) {
        // espaçamento em metros: continua justo mesmo correndo muito
        spawnTimer = (17 + Math.random() * 5) / state.speed;
        const lanesUsed = new Set();
        const doubleChance = state.distance > 1800 ? 0.55 : state.distance > 500 ? 0.38 : 0.12;
        const n = Math.random() < doubleChance ? 2 : 1;
        for (let i = 0; i < n; i++) {
          let lane; do { lane = Math.floor(Math.random() * 3) - 1; } while (lanesUsed.has(lane));
          lanesUsed.add(lane);
          spawnObstacle(OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)], lane);
        }
      }
      seedTimer -= dt;
      if (seedTimer <= 0) { seedTimer = 2.6 + Math.random() * 2.4; spawnMangoLine(Math.floor(Math.random() * 3) - 1, -88); }
    }
    updateHUD();
  }

  updateCurve(dt);
  const move = state.running && state.corgiReturn <= 0 ? state.speed * dt : 0;
  if (groundMesh) { bendGround(groundMesh); bendGround(roadMesh); for (const m of edgeDecor) bendGround(m); }
  updateClouds(dt, move); // nuvens vêm contra, em parallax com o cenário
  updateHorizon(move, t); // montanhas acompanham a curva; mata 2D recicla dos lados
  updateSkyLife(dt, move, t); // poeira/folhas no ar + passarinhos no céu
  // personagem: pernas e braços animados de verdade (recortes da arte)
  const laneSpeed = (state.slippery > 0 ? 7 : 11) + Math.max(0, state.speed - 16) * 0.14;
  state.laneX += (LANES[state.lane + 1] - state.laneX) * Math.min(1, dt * laneSpeed);
  if (state.y > 0 || state.vy > 0) {
    state.y += state.vy * dt; state.vy -= 26 * dt;
    if (state.y <= 0) { state.y = 0; state.vy = 0; state.flip = 0; noise(0.1, 0.05, 500); }
  }
  // mortal: giro completo durante o tempo de ar do pulo (~0,71s);
  // deslizar no ar acelera o giro pra pousar de pé
  if (state.flip > 0 && state.y > 0)
    state.flip = Math.min(1, state.flip + dt / (state.vy < -6 ? 0.34 : 0.71));
  if (state.sliding > 0) state.sliding -= dt;
  runnerLiftY = macawLift(); // arara puxando ele pro céu
  let liftY = runnerLiftY, returnX = state.laneX, returnZ = 0;
  if (state.corgiReturn > 0) {
    // nave desce, levanta ele no feixe, volta com ele pra trás (a corrida
    // zera no meio da viagem), retorna e solta ele na largada
    const p = 1 - state.corgiReturn / GIFTS.piranhas.dur;
    const smoothstep = (a, b, x) => {
      const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    const liftK = smoothstep(0, 0.24, p) * (1 - smoothstep(0.76, 1, p));
    const travelK = smoothstep(0.24, 0.5, p) * (1 - smoothstep(0.5, 0.76, p));
    liftY = liftK * 4.6 + travelK * 1.1;
    returnX = state.laneX * (1 - travelK);
    returnZ = travelK * 2.3;
    shipMesh.position.set(returnX + curveOffset(-2.5 + returnZ),
      8.1 - liftK * 1.7 + travelK * 1.1 + Math.sin(t * 2) * 0.15, -2.5 + returnZ);
    runner.rotation.y += dt * 5;
  } else runner.rotation.y = (LANES[state.lane + 1] - state.laneX) * -0.14 + curveYaw(-6);
  if (fireworkPush > 0) fireworkPush = Math.max(0, fireworkPush - dt * 1.5);
  runner.position.set(returnX, state.y + liftY,
    returnZ + (state.corgiReturn > 0 ? 0 : fireworkPush * 0.85)); // fogos jogam ele pra trás

  // ritmo da passada acompanha a velocidade (mais rápido = passada mais
  // rápida); braços e pernas usam a MESMA fase, então o braço mexe
  // exatamente na frequência da corrida, em oposição à perna do mesmo lado
  const grounded = state.y <= 0.01;
  const runningNow = state.running && grounded && state.sliding <= 0 &&
    state.corgiReturn <= 0 && !state.caught && state.rescue <= 0 && state.macaw <= 0;
  const strideFreq = 8.2 + state.speed * 0.4; // frequência da passada/braços
  if (runningNow) runPhase += dt * strideFreq;
  const smooth = (cur, target, rate) => cur + (target - cur) * Math.min(1, dt * rate);
  runAmp = smooth(runAmp, runningNow ? 1 : 0, 7);
  airK = smooth(airK, grounded ? 0 : 1, 11);
  slideK = smooth(slideK, state.sliding > 0 && grounded ? 1 : 0, 13);
  // montaria: sobe na capivara e desce com transição suave
  const mountTarget = state.capy > 0 && state.corgiReturn <= 0 && !state.caught && state.rescue <= 0 && state.macaw <= 0 ? 1 : 0;
  mountK = smooth(mountK, mountTarget, 3.6);
  if (mountK < 0.02 && mountTarget === 0) mountK = 0;
  if (capyMesh.visible || mountK > 0) capyPhase += dt * (5.5 + state.speed * 0.42);
  const lerp = (a, b, k) => a + (b - a) * k;
  const sw = Math.sin(runPhase) * runAmp, sw2 = Math.sin(runPhase + Math.PI) * runAmp;
  // corrida: perna pra frente, braço do mesmo lado pra trás (e vice-versa)
  let legLX = sw * 0.98, legRX = sw2 * 0.98;
  // braço bem marcado na passada: vai pra frente/trás junto com a perna
  // contrária, abre de leve pro lado e encolhe quando vem pra frente
  // (cotovelo dobrando), tudo na mesma frequência das pernas
  let armLX = sw2 * 1.02, armRX = sw * 1.02;
  let legLZ = 0.03, legRZ = -0.03;
  let armLZ = -0.17 - sw2 * 0.16 + Math.sin(t * 1.8) * 0.03 * (1 - runAmp);
  let armRZ = 0.17 + sw * 0.16 - Math.sin(t * 1.8) * 0.03 * (1 - runAmp);
  let legLScale = 1 - Math.max(0, sw) * 0.16, legRScale = 1 - Math.max(0, sw2) * 0.16;
  let armLScale = 1 - Math.max(0, sw2) * 0.14, armRScale = 1 - Math.max(0, sw) * 0.14;
  // pulo: uma perna recolhida pra frente, outra esticada atrás, braços pra cima
  const rising = state.vy > 0;
  legLX = lerp(legLX, rising ? 1.0 : 0.5, airK);
  legRX = lerp(legRX, rising ? -0.55 : 0.25, airK);
  legLScale = lerp(legLScale, 0.78, airK); legRScale = lerp(legRScale, 0.94, airK);
  armLX = lerp(armLX, 0.35, airK); armRX = lerp(armRX, 0.35, airK);
  armLScale = lerp(armLScale, 1, airK); armRScale = lerp(armRScale, 1, airK);
  armLZ = lerp(armLZ, -0.85, airK); armRZ = lerp(armRZ, 0.85, airK);
  // deslize: pernas esticadas pra frente, corpo reclinado, braços pra trás
  legLX = lerp(legLX, 0.65, slideK); legRX = lerp(legRX, 0.55, slideK);
  armLX = lerp(armLX, -0.75, slideK); armRX = lerp(armRX, -0.75, slideK);
  armLZ = lerp(armLZ, -0.4, slideK); armRZ = lerp(armRZ, 0.4, slideK);
  // montado na capivara: pernas abertas balançando dos lados, mãos segurando
  legLX = lerp(legLX, Math.sin(capyPhase) * 0.16, mountK);
  legRX = lerp(legRX, Math.sin(capyPhase + Math.PI) * 0.16, mountK);
  legLZ = lerp(legLZ, 0.7, mountK); legRZ = lerp(legRZ, -0.7, mountK);
  legLScale = lerp(legLScale, 0.92, mountK); legRScale = lerp(legRScale, 0.92, mountK);
  armLX = lerp(armLX, 0.62, mountK); armRX = lerp(armRX, 0.62, mountK);
  armLScale = lerp(armLScale, 0.96, mountK); armRScale = lerp(armRScale, 0.96, mountK);
  armLZ = lerp(armLZ, 0.2, mountK); armRZ = lerp(armRZ, -0.2, mountK);
  // resgate/bote/nave do corgi: braços pra cima, pernas chutando
  const panicK = state.rescue > 0 || state.caught || state.corgiReturn > 0 ? 1 : 0;
  if (panicK) {
    armLZ = -1.15 + Math.sin(t * 13) * 0.3; armRZ = 1.15 - Math.sin(t * 13) * 0.3;
    armLX = 0.25; armRX = 0.25;
    legLX = Math.sin(t * 15) * 0.45; legRX = Math.sin(t * 15 + Math.PI) * 0.45;
  }
  if (flyK > 0) { // pendurado na arara: braços pra cima segurando, pernas balançando
    armLZ = lerp(armLZ, -0.95, flyK); armRZ = lerp(armRZ, 0.95, flyK);
    armLX = lerp(armLX, 0.3, flyK); armRX = lerp(armRX, 0.3, flyK);
    legLX = lerp(legLX, Math.sin(t * 6.2) * 0.38, flyK);
    legRX = lerp(legRX, Math.sin(t * 6.2 + Math.PI) * 0.38, flyK);
    legLZ = lerp(legLZ, 0.14, flyK); legRZ = lerp(legRZ, -0.14, flyK);
  }
  if (state.startIntro > 0 && !panicK) {
    // tapa na onça deitada: braço direito arma pra trás e desce no tapa
    const e = INTRO_DUR - state.startIntro;
    const clamp01 = (x) => Math.max(0, Math.min(1, x));
    const windK = clamp01((e - (INTRO_SLAP_AT - 0.38)) / 0.3); // arma
    const slapK = clamp01((e - INTRO_SLAP_AT) / 0.14); // desce de uma vez
    const recoverK = clamp01((e - INTRO_SLAP_AT - 0.3) / 0.45); // volta a correr
    const slapPose = Math.max(windK * (1 - slapK), slapK) * (1 - recoverK);
    if (slapPose > 0) {
      armRX = armRX * (1 - slapPose) +
        (-1.5 * windK * (1 - slapK) + 0.95 * slapK) * slapPose;
      armRZ = armRZ * (1 - slapPose) + 0.9 * slapPose; // braço pro lado dela (direita)
      armLX = armLX * (1 - slapPose) + 0.7 * slapPose;
    }
  }
  if (state.stumble > 0 && !panicK) { // tropeço: braços se debatendo
    armLZ += Math.sin(t * 26) * 0.4; armRZ -= Math.sin(t * 26) * 0.4;
  }
  // mortal no ar: gira o pivô e alterna costas -> lado -> frente -> lado
  const flipping = state.flip > 0 && state.y > 0.02 && state.macaw <= 0 &&
    state.corgiReturn <= 0 && firstPersonK < 0.5;
  if (flipGroup) {
    flipGroup.rotation.x = flipping ? -state.flip * Math.PI * 2 : 0;
    const deg = state.flip * 360;
    const view = !flipping ? null
      : deg < 45 || deg >= 315 ? 'costas'
      : deg < 135 ? 'lado' : deg < 225 ? 'frente' : 'lado';
    Object.keys(flipMeshes).forEach((k) => {
      flipMeshes[k].visible = flipping && k === view;
      if (k === 'lado') flipMeshes[k].scale.x = deg >= 225 && deg < 315 ? -1 : 1;
      flipMeshes[k].material.opacity = 1 - firstPersonK;
    });
    Object.values(runnerParts).forEach((part) => { part.visible = !flipping; });
  }
  if (runnerParts.legL) {
    runnerParts.legL.rotation.set(legLX, 0, legLZ); runnerParts.legL.scale.y = legLScale;
    runnerParts.legR.rotation.set(legRX, 0, legRZ); runnerParts.legR.scale.y = legRScale;
    runnerParts.armL.rotation.set(armLX, 0, armLZ);
    runnerParts.armR.rotation.set(armRX, 0, armRZ);
    runnerParts.armL.scale.y = armLScale; runnerParts.armR.scale.y = armRScale;
    // tronco gira contra o quadril a cada passada (ombro contra perna),
    // que é o que faz a corrida parecer viva de costas
    runnerParts.body.rotation.y = Math.sin(runPhase) * 0.085 * runAmp;
    runnerParts.body.rotation.z = Math.sin(runPhase) * 0.052 * runAmp;
    runnerParts.body.rotation.x = -0.07 * runAmp + mountK * Math.sin(capyPhase) * 0.04;
  }
  // corpo: quica no ritmo da passada, inclina na curva e pra frente
  const curveLean = state.curve * 0.24 * Math.min(1, state.speed / 24);
  const gallopBob = Math.abs(Math.sin(capyPhase)) * 0.07 * mountK;
  runnerPose.position.y = Math.abs(Math.sin(runPhase)) * 0.115 * runAmp * (1 - mountK) +
    mountK * 0.68 + Math.sin(mountK * Math.PI) * 0.16 + gallopBob - slideK * 0.34;
  runnerPose.rotation.z = Math.sin(runPhase) * 0.055 * runAmp - curveLean +
    (state.stumble > 0 ? Math.sin(t * 30) * 0.13 : 0) +
    Math.sin(t * 39) * 0.07 * quakeK; // desequilibra na tremedeira
  runnerPose.rotation.x = -0.11 * runAmp - airK * 0.06 + slideK * 0.78 + mountK * 0.04 +
    fireworkPush * 0.38 + // explosão dos fogos joga o corpo pra trás
    flyK * (0.1 + Math.sin(t * 3.4) * 0.05); // balança pendurado no voo
  runner.visible = firstPersonK < 0.98 && !(state.invuln > 0 && state.corgiReturn <= 0 && !state.caught &&
    state.rescue <= 0 && state.macaw <= 0 && Math.floor(t * 9) % 2 === 0);
  // o corpo some conforme a câmera entra nos olhos dele (braços/cocar
  // do overlay assumem nas bordas); a sombra no chão continua
  Object.values(runnerParts).forEach((part) => {
    if (part.material) part.material.opacity = 1 - firstPersonK;
  });
  const shadow = runner.getObjectByName('shadow');
  if (shadow) {
    shadow.position.y = 0.03 - runner.position.y;
    const s = Math.max(0.4, 1 - (state.y + runnerLiftY) * 0.14) * (1 + mountK * 0.7);
    shadow.scale.set(s * 1.18, s * 0.82 * (1 + mountK * 0.8), 1); // larga, acompanha o corpo
  }

  // capivara de montaria: entra galopando, ele monta, ela derruba tudo;
  // no fim dos 10s ela sai de lado e ele desce correndo
  capyMesh.visible = mountK > 0.02;
  if (capyMesh.visible) {
    const enter = 1 - mountK;
    capyMesh.position.set(state.laneX + enter * 2.6,
      state.y * 0.92 + Math.abs(Math.sin(capyPhase)) * 0.06, 0.25 + enter * 3.2);
    capyMesh.rotation.y = curveYaw(-6) + enter * -0.35;
    capyMesh.rotation.z = -state.curve * 0.14 * Math.min(1, state.speed / 24);
    capyParts.body.position.y = Math.abs(Math.sin(capyPhase)) * 0.07;
    capyParts.body.rotation.x = Math.sin(capyPhase) * 0.045 - slideK * 0.25;
    capyParts.body.scale.y = 1 - slideK * 0.35;
    capyParts.head.rotation.x = Math.sin(capyPhase + 0.7) * 0.09;
    capyParts.head.rotation.y = Math.sin(t * 1.6) * 0.08;
    capyParts.legs.forEach((l) => {
      l.pivot.rotation.x = Math.sin(capyPhase + l.phase) * 0.8;
      l.lower.rotation.x = Math.max(0, Math.sin(capyPhase + l.phase + 0.9)) * 0.85;
    });
    const capyShadow = capyMesh.getObjectByName('capy-shadow');
    if (capyShadow) capyShadow.position.y = 0.03 - capyMesh.position.y;
  }
  updateFireworks(dt); // fogos coloridos estourando na frente dele
  updateDino(dt, t); // dino comilão correndo na frente, plaquinha de quem mandou
  updateJaguar(dt, t);
  updateMonkey(dt, t); // macaco da rosa jogando as cascas
  updateSloth(dt, t); // preguiça do GG jogando pedras na faixa dele
  updateMacaw(dt, t); // arara do compartilhar voando com ele
  updateCheerSigns(dt, move, t); // plaquinha da torcida passando na beira da pista
  updateLava(dt, move, t); // chão de lava do Capuz do Bem + pedras compridas

  // mundo andando: estrada E grama rolam na mesma velocidade do cenário
  // (antes só a estrada rolava e a grama ficava parada, dessincronizada).
  // offset = move * repetições / comprimento do plano (180), pra textura
  // acompanhar exatamente árvores/obstáculos, nas curvas e nos dois cenários.
  if (move > 0) {
    TEX.road.offset.y += move * 22 / 180;
    TEX.grass.offset.y += move * 30 / 180;
    TEX.flowerBed.offset.y += move * 26 / 180; // flores/tufos rolam junto
    TEX.grassTuft.offset.y += move * 26 / 180;
  }
  sceneryTimer -= move;
  if (move > 0 && sceneryTimer <= 0) { sceneryTimer = 4.2; spawnScenery(-96); }
  for (let i = scenery.length - 1; i >= 0; i--) {
    scenery[i].position.z += move;
    placeOnTrack(scenery[i]);
    const swayParts = scenery[i].userData.swayParts;
    if (swayParts) { // vegetação viva: copa balança com o vento da corrida
      const basePh = scenery[i].userData.swayPhase || 0;
      const wind = 1 + Math.min(1.6, state.speed / 22);
      for (const part of swayParts) {
        const ph = basePh + (part.userData.swayPhase || 0);
        part.rotation.z = Math.sin(t * 1.65 * wind + ph) * 0.038;
        part.position.x = part.userData.baseX + Math.sin(t * 1.65 * wind + ph) * 0.05;
        part.position.y = part.userData.baseY + Math.cos(t * 2.1 * wind + ph) * 0.028;
      }
    }
    if (scenery[i].position.z > 14) { scene.remove(scenery[i]); scenery.splice(i, 1); }
  }
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    if (o.userData.flying) { // casca/pedra voando da mão do macaco/preguiça
      const f = o.userData.flying;
      f.t += dt; f.toZ += move; // alvo anda com a pista enquanto ela voa
      const k = Math.min(1, f.t / f.dur);
      o.userData.baseX = f.fromX + (f.toX - f.fromX) * k;
      o.position.z = f.fromZ + (f.toZ - f.fromZ) * k;
      o.position.y = f.fromY * (1 - k) + Math.sin(k * Math.PI) * 2.1;
      o.rotation.x += dt * 10; o.rotation.z += dt * 7;
      placeOnTrack(o);
      if (k >= 1) { // pousou na pista: agora sim derruba
        delete o.userData.flying;
        o.userData.baseX = f.toX; o.position.z = f.toZ; o.position.y = 0;
        o.rotation.x = 0; o.rotation.z = 0; o.userData.hit = false;
        placeOnTrack(o);
        if (o.userData.type === 'sloth_rock') sfx.rockLand(); // pedra pousou: baque
        else noise(0.12, 0.05, 700);
      }
      continue;
    }
    o.position.z += move;
    if (o.userData.type === 'animal' && o.userData.crossVx) {
      // atravessando a pista de um lado pro outro enquanto vem
      o.userData.baseX += o.userData.crossVx * dt;
      const ph = t * 8 + (o.userData.crossPhase || 0);
      o.position.y = Math.abs(Math.sin(ph)) * 0.09; // passinhos/ondulação
      o.rotation.z = Math.sin(ph) * 0.05;
      if (o.userData.kind === 2) // jiboia ondula os segmentos
        o.children.forEach((seg, si) => {
          if (seg.name && seg.name.indexOf('snake-seg-') === 0)
            seg.position.x = Math.sin(si * 1.15 + t * 7) * 0.24;
        });
    }
    placeOnTrack(o);
    // montado na capivara: ela derruba TUDO na faixa dele (tronco, pedra,
    // galho, lama, banana e até bicho da invasão) e protege do tropeço
    if (state.capy > 0 && state.macaw <= 0 && o.position.z > -8 && o.position.z < 0.9 &&
        Math.abs(o.userData.baseX - state.laneX) < 1.25) {
      breakObstacle(o);
      if (t - lastCapyToast > 2.5) { lastCapyToast = t; toast('🦫 A capivara derrubou tudo!', 1300); }
      continue;
    }
    if (o.position.z > 7) { scene.remove(o); obstacles.splice(i, 1); continue; }
    if (state.running && !o.userData.hit && Math.abs(o.position.z) < 0.75 &&
        Math.abs(o.userData.baseX - state.laneX) < 0.95 && state.corgiReturn <= 0 &&
        state.macaw <= 0) { // voando com a arara, o obstáculo passa embaixo
      const type = o.userData.type;
      const jumping = state.y > 0.75, sliding = state.sliding > 0;
      if (type === 'branch') { if (!sliding) { o.userData.hit = true; trip(o); } }
      else if (type === 'mud' || type === 'banana') {
        if (state.y <= 0.05) {
          o.userData.hit = true;
          if (type === 'banana') trip(o);
          else { state.speed = Math.max(9, state.speed * 0.6); state.slippery = Math.max(state.slippery, 2.5); noise(0.3, 0.1, 350); toast('🟤 Escorregou na lama!', 1300); }
        }
      } else if (!jumping) { o.userData.hit = true; trip(o); }
    }
  }
  for (let i = seedsArr.length - 1; i >= 0; i--) {
    const s = seedsArr[i];
    s.position.z += move;
    s.userData.baseRotY = (s.userData.baseRotY || 0) + dt * 4; // gira seguindo a curva
    if (state.magnet > 0 && s.position.z > -14 && s.position.z < 2) {
      s.userData.baseX += (state.laneX - s.userData.baseX) * dt * 6;
      s.position.y += (1 + state.y + runnerLiftY - s.position.y) * dt * 6;
    } else { // manga flutuando: sobe e desce de leve, girando e balançando a folhinha
      s.position.y = (s.userData.baseY || 0.85) +
        Math.sin(t * 3.2 + (s.userData.bobPhase || 0)) * 0.07;
      s.rotation.z = Math.sin(t * 2.4 + (s.userData.bobPhase || 0)) * 0.12;
      if (s.userData.leaf) s.userData.leaf.rotation.z =
        Math.sin(t * 3.6 + (s.userData.bobPhase || 0)) * 0.2;
    }
    placeOnTrack(s);
    if (state.running && Math.abs(s.position.z) < 0.9 && Math.abs(s.userData.baseX - state.laneX) < 1 &&
        Math.abs(s.position.y - (0.9 + state.y + runnerLiftY)) < 1.25) {
      state.seeds += 1; sfx.seed(); updateHUD();
      scene.remove(s); seedsArr.splice(i, 1); continue;
    }
    if (s.position.z > 7) { scene.remove(s); seedsArr.splice(i, 1); }
  }
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i], target = a.userData.target;
    const logical = a.userData.pos || a.position;
    if (target && obstacles.includes(target)) {
      arrowGoal.set(target.userData.baseX, 0.8, target.position.z);
      arrowDir.subVectors(arrowGoal, logical); // vetores reaproveitados, sem alocar
      if (arrowDir.length() < 1) { breakObstacle(target); scene.remove(a); arrows.splice(i, 1); toast('🏹 Acertou!', 1100); continue; }
      logical.add(arrowDir.normalize().multiplyScalar(dt * 42));
      a.position.set(logical.x + curveOffset(logical.z), logical.y, logical.z);
      a.lookAt(arrowGoal.x + curveOffset(arrowGoal.z), 0.8, arrowGoal.z);
    } else {
      logical.z -= dt * 42;
      a.position.set(logical.x + curveOffset(logical.z), logical.y, logical.z);
      if (logical.z < -80) { scene.remove(a); arrows.splice(i, 1); }
    }
  }

  // clima / overlays (DOM só quando o valor muda)
  const darkOp = state.dark > 0 ? '0.82' : '0';
  if (hudCache.dark !== darkOp) { hudCache.dark = darkOp; els.dark.style.opacity = darkOp; }
  const shieldOn = state.shield > 0;
  if (hudCache.shieldOn !== shieldOn) {
    hudCache.shieldOn = shieldOn;
    els['shield-badge'].classList.toggle('hidden', !shieldOn);
  }
  if (shieldOn) hudSet('shieldT', els['shield-time'], Math.ceil(state.shield) + 's');
  const bowOn = state.bow > 0;
  if (hudCache.bowOn !== bowOn) {
    hudCache.bowOn = bowOn;
    els['bow-badge'].classList.toggle('hidden', !bowOn);
  }
  if (bowOn) hudSet('bowT', els['bow-time'], Math.ceil(state.bow) + 's');
  blendZone(dt);
  // câmera segue de leve + tremida no furacão/tropeço; no terremoto do
  // coqueiro a tela toda treme forte por 15s (suaviza só no finalzinho),
  // difícil de enxergar o obstáculo e desviar na hora certa
  const shake = (state.hurricane > 0 ? 0.09 : 0) + (state.stumble > 0 ? 0.07 : 0);
  const quakeX = (Math.sin(t * 43) + Math.sin(t * 61 + 1.7) * 0.7) * 0.16 * quakeK;
  const quakeY = (Math.sin(t * 53 + 0.6) + Math.sin(t * 71) * 0.6) * 0.13 * quakeK;
  // câmera normal atrás dele x primeira pessoa nos olhos dele: mistura
  // as duas posições/olhares com o firstPersonK (transição suave).
  // Troca de faixa, pulo e deslize continuam iguais — só muda o olho:
  // a pista vem de frente e o obstáculo chega bem mais emocionante.
  const portrait = window.innerWidth < window.innerHeight;
  // suavização por tempo (igual a 0.2/quadro a 60 FPS, certa a 30 FPS)
  camY += (((portrait ? 6.1 : 5.2) + flyK * 1.15) - camY) *
    (1 - Math.pow(0.8, dt * 60));
  const fpBlend = firstPersonK * firstPersonK * (3 - 2 * firstPersonK);
  const headY = 2.18 + state.y + liftY + mountK * 0.68 - slideK * 0.72 +
    Math.abs(Math.sin(runPhase)) * 0.07 * runAmp; // cabeça quicando na passada
  // câmera normal x olhos dele, só com números (sem objeto novo por quadro)
  const camX = state.laneX * 0.42 + (Math.random() - 0.5) * shake + quakeX;
  const camPosY = camY + (Math.random() - 0.5) * shake + quakeY;
  const camZ = portrait ? 9.6 : 8.4;
  const eyeX = returnX + (Math.random() - 0.5) * shake * 0.6 + quakeX * 0.8;
  const eyeY = headY + (Math.random() - 0.5) * shake * 0.6 + quakeY * 0.8;
  const eyeZ = returnZ + 0.18;
  camera.position.set(
    camX + (eyeX - camX) * fpBlend,
    camPosY + (eyeY - camPosY) * fpBlend,
    camZ + (eyeZ - camZ) * fpBlend);
  const lookX = state.laneX * 0.55 + curveOffset(-26) * 0.35 + quakeX * 0.6;
  const lookY = 1.45 + flyK * 1.5 + quakeY * 0.5; // olhar sobe junto no voo da arara
  const eyeLookX = state.laneX + curveOffset(-20) * 0.85 + quakeX * 0.6;
  const eyeLookY = headY - 0.34 - slideK * 0.08 + quakeY * 0.5;
  camera.lookAt(
    lookX + (eyeLookX - lookX) * fpBlend,
    lookY + (eyeLookY - lookY) * fpBlend,
    -8 + (-20 + 8) * fpBlend);
  camera.rotation.z += state.curve * 0.045 + Math.sin(t * 47) * 0.028 * quakeK + // inclina na curva + balança no terremoto
    fpBlend * (-(LANES[state.lane + 1] - state.laneX) * 0.045 +
      Math.sin(runPhase) * 0.016 * runAmp); // cabeça inclinando na troca de faixa
  updateFirstPersonOverlay(t); // braços/cocar nas bordas da primeira pessoa
  // campo de visão abre com a velocidade: sensação de correr muito
  // (em primeira pessoa abre um pouco mais, pra pista vir com tudo)
  const targetFov = 62 + Math.max(0, Math.min(11, (state.speed - 12.5) * 0.38)) +
    fpBlend * 7;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 2.2);
    camera.updateProjectionMatrix();
  }
  renderer.render(scene, camera);
}

// ------------------------------------------------------------- controles
let touchStart = null;
els.game.addEventListener('touchstart', (e) => {
  ensureAudio();
  const t = e.changedTouches[0];
  touchStart = { x: t.clientX, y: t.clientY, at: performance.now() };
}, { passive: true });
els.game.addEventListener('touchend', (e) => {
  if (!touchStart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStart.x, dy = t.clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) { // toque
    if (state.bow > 0) shootArrow(); else jump();
    return;
  }
  if (Math.abs(dx) > Math.abs(dy)) moveLane(dx > 0 ? 1 : -1);
  else if (dy < 0) jump(); else slide();
}, { passive: true });
els.game.addEventListener('mousedown', () => { ensureAudio(); if (state.bow > 0) shootArrow(); });
window.addEventListener('keydown', (e) => {
  if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') &&
      !(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'))) {
    togglePause(); return;
  }
  if (state.paused) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setPaused(false); }
    return; // pausado: setas/WASD não mexem no corredor
  }
  ensureAudio();
  if (e.key === 'ArrowLeft' || e.key === 'a') moveLane(-1);
  else if (e.key === 'ArrowRight' || e.key === 'd') moveLane(1);
  else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') { e.preventDefault(); if (!state.running) startRun(); else jump(); }
  else if (e.key === 'ArrowDown' || e.key === 's') slide();
  else if (e.key === 'f') shootArrow();
});
// controle Bluetooth estilo PlayStation: analógico/D-pad move, X azul
// pula/começa, quadrado rosa abre o painel de teste (sem guia na tela).
const padPrev = {};
let padAxisAt = 0;
function pollGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = pads && [...pads].find(Boolean);
  if (!pad) return;
  const pressed = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
  const edge = (name, down, fn) => { if (down && !padPrev[name]) fn(); padPrev[name] = down; };
  edge('left', pressed(14), () => moveLane(-1));
  edge('right', pressed(15), () => moveLane(1));
  edge('up', pressed(12), jump);
  edge('down', pressed(13), slide);
  edge('x', pressed(0), () => { ensureAudio(); if (state.paused) setPaused(false); else if (!state.running) startRun(); else if (state.bow > 0) shootArrow(); else jump(); });
  edge('circle', pressed(1), slide);
  edge('square', pressed(2), () => els['test-panel'].classList.toggle('hidden'));
  edge('start', pressed(9), () => { ensureAudio(); if (state.running) togglePause(); else startRun(); });
  const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0, now = performance.now();
  if (now - padAxisAt > 260) {
    if (ax < -0.55) { moveLane(-1); padAxisAt = now; }
    else if (ax > 0.55) { moveLane(1); padAxisAt = now; }
    else if (ay < -0.6) { jump(); padAxisAt = now; }
    else if (ay > 0.6) { slide(); padAxisAt = now; }
  }
}
// painel escondido: segurar o canto superior esquerdo
let holdTimer = null;
$('hold-zone').addEventListener('touchstart', () => {
  holdTimer = setTimeout(() => els['test-panel'].classList.toggle('hidden'), 1200);
}, { passive: true });
$('hold-zone').addEventListener('touchend', () => clearTimeout(holdTimer));
$('test-close').addEventListener('click', () => els['test-panel'].classList.add('hidden'));

// ------------------------------------------------------------- interface
function buildGiftUI() {
  const keys = Object.keys(GIFTS).filter((k) => k !== 'other');
  const item = (k) => {
    const g = GIFTS[k];
    return '<div class="ticker-item">' + giftIcon(g, 50) + '<span>' + escapeHTML(g.name) +
      '<small>' + g.coins + ' moedas · ' + escapeHTML(g.desc) + '</small></span></div>';
  };
  const shareItem = '<div class="ticker-item"><span style="font-size:50px">🦜</span><span>Compartilhar' +
    '<small>grátis · arara azul te puxa pra voar e pegar mangas no céu · 1x a cada 2 min por pessoa</small></span></div>';
  const likesItem = '<div class="ticker-item"><span style="font-size:50px">❤️</span><span>Curtidas' +
    '<small>grátis · a cada 100 a torcida levanta a plaquinha VAI, TAHW! e ele fica rapidão por 5s</small></span></div>';
  const html = shareItem + likesItem + keys.map(item).join('');
  els['gift-ticker-track'].innerHTML = html + html;
  els.rules.innerHTML =
    '<h4>🦜 Compartilhar a live</h4>' +
    '<div class="rule"><span style="font-size:22px">🦜</span><span><b>Compartilhar</b> (grátis) — ' +
    'a arara azul com o nome de quem compartilhou te puxa pra voar por 7s pegando mangas no céu ' +
    '(1x a cada 2 min por pessoa)</span></div>' +
    '<div class="rule"><span style="font-size:22px">❤️</span><span><b>Curtidas</b> (grátis) — ' +
    'a cada 100 curtidas a torcida levanta a plaquinha “VAI, TAHW!” e ele fica rapidão por 5s</span></div>' +
    '<h4>💚 Presentes que ajudam</h4>' + keys.filter((k) => GIFTS[k].help).map((k) =>
      '<div class="rule">' + giftIcon(GIFTS[k], 22) + '<span><b>' + GIFTS[k].name + '</b> (' + GIFTS[k].coins + ') — ' + GIFTS[k].desc + '</span></div>').join('') +
    '<h4>😈 Presentes que atrapalham</h4>' + keys.filter((k) => !GIFTS[k].help).map((k) =>
      '<div class="rule">' + giftIcon(GIFTS[k], 22) + '<span><b>' + GIFTS[k].name + '</b> (' + GIFTS[k].coins + ') — ' + GIFTS[k].desc + '</span></div>').join('');
  const btn = (k) => '<button data-gift="' + k + '">' + giftIcon(GIFTS[k], 28) +
    '<span>' + GIFTS[k].name + '<br><small>' + GIFTS[k].coins + ' moedas</small></span></button>';
  els['test-help'].innerHTML =
    '<button data-likes="1"><span style="font-size:28px">❤️</span>' +
    '<span>Curtidas +100<br><small>torcida: VAI, TAHW!</small></span></button>' +
    '<button data-share="1"><span style="font-size:28px">🦜</span>' +
    '<span>Compartilhar<br><small>arara te puxa pra voar</small></span></button>' +
    keys.filter((k) => GIFTS[k].help).map(btn).join('');
  els['test-harm'].innerHTML = keys.filter((k) => !GIFTS[k].help).map(btn).join('');
  els['test-panel'].querySelectorAll('[data-gift]').forEach((b) =>
    b.addEventListener('click', () => {
      ensureAudio();
      if (!state.running) startRun();
      receiveGift({ giftKey: b.dataset.gift, from: 'Teste', repeatCount: 1 });
    }));
  const likesBtn = els['test-panel'].querySelector('[data-likes]');
  if (likesBtn) likesBtn.addEventListener('click', () => {
    ensureAudio();
    if (!state.running) startRun();
    receiveLikes({ count: 100 });
  });
  const shareBtn = els['test-panel'].querySelector('[data-share]');
  if (shareBtn) shareBtn.addEventListener('click', () => {
    ensureAudio();
    if (!state.running) startRun();
    receiveShare({ from: 'Teste', avatar: null, uniqueId: null, test: true });
  });
}
$('start-btn').addEventListener('click', startRun);
els['pause-btn'].addEventListener('click', () => setPaused(true));
els['resume-btn'].addEventListener('click', () => setPaused(false));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.running && !state.over) setPaused(true); // trocou de app: pausa sozinho
});
$('again-btn').addEventListener('click', startRun);
$('fullscreen').addEventListener('click', () => {
  const el = document.documentElement;
  if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
});
function refreshSoundBtn() { els['sound-toggle'].textContent = 'Som: ' + (state.sound ? 'sim' : 'não'); }
els['sound-toggle'].addEventListener('click', () => {
  state.sound = !state.sound;
  localStorage.setItem('corrida-som', state.sound ? 'sim' : 'nao');
  refreshSoundBtn();
  if (!state.sound) stopAmbient(); // Som: não cala também o ambiente
  ensureAudio(); sfx.click(); // Som: sim: o loop religa o ambiente se correndo
});

// ------------------------------------------------------------- live
function setStatusUI(stateName, message) {
  // Segurança: na tela só "AO VIVO", nunca conta nem sala.
  const clean = stateName === 'online' ? 'AO VIVO'
    : String(message || 'Procurando a live...').replace(/@[A-Za-z0-9._]+/g, '').replace(/\s+/g, ' ').trim();
  els['status-text'].textContent = clean || 'Procurando a live...';
  els.status.classList.toggle('online', stateName === 'online');
}
function connectWS() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(proto + '//' + location.host);
  ws.onmessage = (msg) => {
    let data; try { data = JSON.parse(msg.data); } catch (e) { return; }
    if (data.type === 'status') setStatusUI(data.state, data.error || data.message);
    else if (data.type === 'gift') receiveGift(data);
    else if (data.type === 'share') receiveShare(data);
    else if (data.type === 'like') receiveLikes(data);
    else if (data.type === 'follow') {
      showBanner({ key: 'heart_me', from: data.from, avatar: data.avatar }, false,
        '💚 novo seguidor na aldeia!');
    }
  };
  ws.onclose = () => setTimeout(connectWS, 3000);
  ws.onerror = () => { try { ws.close(); } catch (e) {} };
}
function sendAccount(username) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'setUsername', username }));
  setStatusUI('conectando', 'Procurando a live...');
}
$('account-use').addEventListener('click', () => {
  const value = els.account.value.trim().replace(/^@/, '').toLowerCase();
  if (/^[a-z0-9._]{2,24}$/.test(value)) { sendAccount(value); els.account.value = ''; }
  else toast('Confere o @ digitado');
});
$('account-main').addEventListener('click', () => sendAccount('eutahw'));
$('account-test').addEventListener('click', () => sendAccount('cortes_ptx13'));
document.addEventListener('pointerdown', ensureAudio, { once: false });

// ------------------------------------------------------------- início
buildGiftUI();
refreshSoundBtn();
updateHUD();
renderEffects();
if (window.THREE) { initThree(); requestAnimationFrame(tick); }
else toast('Não carregou o 3D — confere a internet e recarrega', 6000);
connectWS();
