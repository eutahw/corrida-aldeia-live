'use strict';
/* Corrida na Aldeia — runner 3D leve pra live do TikTok.
 * Personagem: imagem substituível em img/personagem.png (é só trocar o
 * arquivo pela arte nova que o Tahw mandar, mantendo o nome).
 * Percurso alterna estrada de terra da aldeia e mata fechada.
 */
const $ = (id) => document.getElementById(id);
const els = {};
['game','distance','timer','seeds','lives','record','status','status-text','chaos-fill','chaos-pct',
 'effects-list','queue-list','effects-count','banner','toast','start-screen','end-screen','end-title',
 'end-stats','hero-villain','test-panel','test-help','test-harm','account','rain','birds','dark',
 'shield-badge','shield-time','bow-badge','bow-time','gift-ticker-track','rules','sound-toggle'
].forEach((id) => { els[id] = $(id); });

// ------------------------------------------------------------- presentes
// help=true ajuda, false atrapalha. dur = segundos ocupando 1 dos 3 slots.
const GIFTS = {
  gg:           { name:'GG', coins:1, help:true, dur:2, img:'img/gg.png', desc:'+20 sementes', weight:10 },
  candy_cane:   { name:'Bengala Doce', coins:1, help:true, dur:7, emoji:'🍬', desc:'escudo contra tropeço por 7s', weight:10 },
  perfume:      { name:'Perfume', coins:20, help:true, dur:6, emoji:'🌸', desc:'fôlego: velocidade extra sem tropeçar', weight:20 },
  capybara:     { name:'Capivara', coins:30, help:true, dur:10, img:'img/capybara.png', desc:'corre junto e derruba obstáculos', weight:60 },
  heart_me:     { name:'Heart Me', coins:1, help:true, dur:8, emoji:'💗', desc:'lontra traz vida extra e ímã de sementes', weight:50 },
  rose:         { name:'Rosa', coins:1, help:false, dur:5, img:'img/rose.png', desc:'macaco joga cascas de banana na pista', weight:15 },
  love_you:     { name:'Amo você', coins:1, help:false, dur:10, emoji:'💕', desc:'pista escorregadia por 10s', weight:10 },
  heart_hands:  { name:'Mãos fazendo coração', coins:5, help:false, dur:6, emoji:'🫶', desc:'pássaros tampam a visão', weight:25 },
  mini_dino:    { name:'Mini Dino', coins:10, help:false, dur:8, img:'img/mini_dino.png', desc:'dino persegue e faz tropeçar', weight:30 },
  donut:        { name:'Donut', coins:30, help:false, dur:10, img:'img/donut.png', desc:'lama escorregadia na pista', weight:30 },
  mustache:     { name:'Chapéu e Bigode', coins:99, help:false, dur:12, img:'img/mustache.png', desc:'furacão empurra de faixa', weight:50 },
  super_gg:     { name:'Super GG', coins:100, help:false, dur:15, emoji:'🏹', desc:'arco e flecha: toque pra acertar obstáculos', weight:60 },
  coconut_tree: { name:'Coqueiro', coins:199, help:false, dur:20, img:'img/coconut_tree.png', desc:'chuva forte e lama, visão turva', weight:70 },
  piranhas:     { name:'Corgi', coins:299, help:false, dur:9, img:'img/corgi.png', desc:'nave do corgi abduz o corredor', weight:90 },
  galaxy:       { name:'Galáxia', coins:1000, help:false, dur:12, img:'img/galaxy.png', desc:'noite escura na trilha', weight:100 },
  other:        { name:'Presente', coins:1, help:true, dur:2, emoji:'🎁', desc:'+10 sementes', weight:5 }
};
const giftIcon = (g, size) => g.img
  ? '<img src="' + g.img + '" alt="" style="width:' + size + 'px;height:' + size + 'px;object-fit:contain">'
  : '<span style="font-size:' + size + 'px">' + (g.emoji || '🎁') + '</span>';

// ------------------------------------------------------------- estado
const state = {
  running:false, over:false, distance:0, time:0, seeds:0, lives:3,
  speed:0, lane:0, laneX:0, y:0, vy:0, sliding:0, invuln:0, stumble:0,
  record:Number(localStorage.getItem('corrida-aldeia-recorde') || 0),
  chaos:0, invasion:0, invasionKind:0, zone:'estrada', zoneDist:0,
  active:[], queue:[], heroes:{}, villains:{}, sound:localStorage.getItem('corrida-som') !== 'nao',
  abducted:0, bow:0, shield:0, magnet:0, capy:0, slippery:0, rain:0, dark:0, hurricane:0, dino:0
};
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
  ufo:() => tone(520, 1.4, 'sine', 0.13, 1180),
  fanfare:() => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, null, i * 0.11)),
  click:() => tone(700, 0.06, 'sine', 0.08)
};

// ------------------------------------------------------------- three.js
let renderer, scene, camera, runner, runnerSprite, capyMesh, dinoMesh, shipMesh, shipSprite;
let groundMat, roadMat, sun, hemi;
const obstacles = [], seedsArr = [], scenery = [], arrows = [], animals = [];
const clock = { last: performance.now() };
let spawnTimer = 0, seedTimer = 0, sceneryTimer = 0;

function mat(color) { return new THREE.MeshLambertMaterial({ color }); }
function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x || 0, y || 0, z || 0); return m;
}
function cyl(rt, rb, h, color, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 8), mat(color));
  m.position.set(x || 0, y || 0, z || 0); return m;
}
function cone(r, h, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat(color));
  m.position.set(x || 0, y || 0, z || 0); return m;
}
function ball(r, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(color));
  m.position.set(x || 0, y || 0, z || 0); return m;
}

function initThree() {
  renderer = new THREE.WebGLRenderer({ canvas: els.game, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fd3f4);
  scene.fog = new THREE.Fog(0x8fd3f4, 26, 92);
  camera = new THREE.PerspectiveCamera(62, 1, 0.1, 160);
  camera.position.set(0, 5.4, 8.6);
  camera.lookAt(0, 1.4, -8);
  hemi = new THREE.HemisphereLight(0xcfefff, 0x4a7c3a, 0.95); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff2cc, 1.15);
  sun.position.set(6, 14, 4); scene.add(sun);

  // chão de grama + estrada de terra com faixas (textura desenhada)
  groundMat = mat(0x58a447);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 170), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.z = -60; scene.add(ground);

  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#b07a45'; cx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    cx.fillStyle = ['#9c6838', '#c18a52', '#a87440'][i % 3];
    cx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  cx.fillStyle = 'rgba(255,240,200,.75)';
  [62, 190].forEach((x) => { for (let y = 0; y < 256; y += 64) cx.fillRect(x, y, 5, 34); });
  cx.fillStyle = '#8a5a2e'; cx.fillRect(0, 0, 9, 256); cx.fillRect(247, 0, 9, 256);
  const roadTex = new THREE.CanvasTexture(cv);
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 22);
  roadMat = new THREE.MeshLambertMaterial({ map: roadTex });
  roadMat.userData.tex = roadTex;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 170), roadMat);
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -60); scene.add(road);

  // montanhas ao fundo
  for (let i = 0; i < 7; i++) {
    const m = cone(16 + Math.random() * 12, 13 + Math.random() * 9, 0x4e7d5a, -52 + i * 17, 5, -118);
    scene.add(m);
  }
  buildRunner(); buildCompanions();
  for (let i = 0; i < 26; i++) spawnScenery(-8 - i * 4.2);
  resize();
}

function buildRunner() {
  runner = new THREE.Group();
  // Personagem = imagem substituível (img/personagem.png). Trocar o
  // arquivo troca o personagem, sem mexer no código.
  const tex = new THREE.TextureLoader().load('img/personagem.png');
  tex.encoding = THREE.sRGBEncoding;
  runnerSprite = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 2.35),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide })
  );
  runnerSprite.position.y = 1.22;
  runner.add(runnerSprite);
  // sombra simples
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; shadow.name = 'shadow';
  runner.add(shadow);
  scene.add(runner);
}
function buildCompanions() {
  // capivara companheira
  capyMesh = new THREE.Group();
  const body = ball(0.5, 0x8a5a33, 0, 0.5, 0); body.scale.set(1, 0.82, 1.35); capyMesh.add(body);
  capyMesh.add(box(0.55, 0.45, 0.6, 0x9c6a3d, 0, 0.72, -0.72));
  [[-0.3, -0.35], [0.3, -0.35], [-0.3, 0.4], [0.3, 0.4]].forEach((p) => capyMesh.add(cyl(0.09, 0.09, 0.42, 0x6e4525, p[0], 0.2, p[1])));
  capyMesh.visible = false; scene.add(capyMesh);
  // mini dino perseguidor
  dinoMesh = new THREE.Group();
  const db = ball(0.55, 0x3fae5a, 0, 0.85, 0); db.scale.set(0.9, 1, 1.3); dinoMesh.add(db);
  dinoMesh.add(box(0.6, 0.5, 0.85, 0x4cc06a, 0, 1.5, -0.55));
  dinoMesh.add(cone(0.3, 1.3, 0x2f8a45, 0, 0.75, 0.95)).children;
  dinoMesh.children[dinoMesh.children.length - 1].rotation.x = Math.PI / 2.4;
  [[-0.3], [0.3]].forEach((p) => dinoMesh.add(cyl(0.14, 0.17, 0.8, 0x2f8a45, p[0], 0.4, 0.25)));
  dinoMesh.visible = false; scene.add(dinoMesh);
  // nave do corgi (imagem recortada da pesca)
  shipMesh = new THREE.Group();
  const tex = new THREE.TextureLoader().load('img/corgi_nave.png');
  tex.encoding = THREE.sRGBEncoding;
  shipSprite = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.5),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05 }));
  shipMesh.add(shipSprite);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.7, 7, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x8ff7ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = -4.6; beam.name = 'beam'; shipMesh.add(beam);
  shipMesh.visible = false; scene.add(shipMesh);
}

// ------------------------------------------------------------- cenário
function makeTree(big) {
  const g = new THREE.Group();
  const s = big ? 1.5 : 1;
  g.add(cyl(0.16 * s, 0.24 * s, 1.7 * s, 0x6e4525, 0, 0.85 * s, 0));
  g.add(ball(1.05 * s, 0x2e7d32, 0, 2.3 * s, 0));
  g.add(ball(0.75 * s, 0x43a047, 0.6 * s, 1.8 * s, 0.2));
  g.add(ball(0.7 * s, 0x388e3c, -0.6 * s, 1.9 * s, -0.15));
  return g;
}
function makeOca() {
  const g = new THREE.Group();
  g.add(cyl(1.5, 1.7, 1.5, 0xc9a06a, 0, 0.75, 0, 10));
  g.add(cone(2.1, 1.7, 0x9c7434, 0, 2.3, 0));
  g.add(box(0.62, 1.05, 0.1, 0x4a2e12, 0, 0.55, 1.62));
  return g;
}
function spawnScenery(z) {
  const mata = state.zone === 'mata';
  for (const side of [-1, 1]) {
    const r = Math.random();
    let obj;
    if (!mata && r < 0.16) obj = makeOca();
    else obj = makeTree(mata || r > 0.7);
    const dist = mata ? 5.4 + Math.random() * 2.4 : 6.4 + Math.random() * 7;
    obj.position.set(side * dist, 0, z + (Math.random() * 2 - 1));
    obj.rotation.y = Math.random() * Math.PI * 2;
    scene.add(obj); scenery.push(obj);
    if (mata) { // mata fechada: segunda fileira colada
      const extra = makeTree(true);
      extra.position.set(side * (8.6 + Math.random() * 3), 0, z - 2);
      scene.add(extra); scenery.push(extra);
    }
  }
}

// ------------------------------------------------------------- obstáculos
const OBSTACLES = ['log', 'rock', 'branch', 'fence', 'mud'];
function makeObstacle(type) {
  const g = new THREE.Group();
  if (type === 'log') {
    const log = cyl(0.42, 0.42, 2.1, 0x7a4a22, 0, 0.42, 0, 10);
    log.rotation.z = Math.PI / 2; g.add(log);
    const cap = cyl(0.43, 0.43, 0.06, 0xd9b380, -1.06, 0.42, 0, 10); cap.rotation.z = Math.PI / 2; g.add(cap);
    const cap2 = cap.clone(); cap2.position.x = 1.06; g.add(cap2);
  } else if (type === 'rock') {
    const r = ball(0.85, 0x8d9299, 0, 0.62, 0); r.scale.set(1.15, 0.85, 1); g.add(r);
    const r2 = ball(0.5, 0x767c84, 0.55, 0.35, 0.3); g.add(r2);
  } else if (type === 'branch') {
    g.add(cyl(0.09, 0.11, 1.5, 0x6e4525, -1.05, 0.75, 0));
    g.add(cyl(0.09, 0.11, 1.5, 0x6e4525, 1.05, 0.75, 0));
    const bar = cyl(0.13, 0.13, 2.5, 0x7a4a22, 0, 1.45, 0, 8); bar.rotation.z = Math.PI / 2; g.add(bar);
    g.add(ball(0.55, 0x2e7d32, -0.7, 1.75, 0)); g.add(ball(0.6, 0x43a047, 0.4, 1.85, 0));
    g.add(ball(0.45, 0x388e3c, 1.0, 1.7, 0.1));
  } else if (type === 'fence') {
    [-0.9, -0.3, 0.3, 0.9].forEach((x) => g.add(box(0.16, 1.05, 0.1, 0xa9743f, x, 0.52, 0)));
    const rail = box(2.2, 0.14, 0.08, 0x8a5a2e, 0, 0.82, 0.04); g.add(rail);
    const rail2 = box(2.2, 0.14, 0.08, 0x8a5a2e, 0, 0.35, 0.04); g.add(rail2);
  } else if (type === 'mud') {
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.05, 18), mat(0x5d3d1e));
    puddle.rotation.x = -Math.PI / 2; puddle.position.y = 0.045; puddle.scale.set(1, 1.5, 1); g.add(puddle);
    const shine = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14),
      new THREE.MeshBasicMaterial({ color: 0x9fd8ef, transparent: true, opacity: 0.5 }));
    shine.rotation.x = -Math.PI / 2; shine.position.set(0.2, 0.055, 0.3); g.add(shine);
  } else if (type === 'banana') {
    const b = cone(0.32, 0.5, 0xffd93b, 0, 0.18, 0); b.rotation.x = Math.PI; g.add(b);
    g.add(ball(0.16, 0xffe873, 0.22, 0.1, 0.15)); g.add(ball(0.16, 0xffe873, -0.22, 0.1, -0.1));
  } else if (type === 'animal') {
    const kinds = [0x3e6b35, 0xd99a2b, 0x4a7c59]; // jacaré, onça, jiboia
    const c = kinds[state.invasionKind % 3];
    const body = ball(0.5, c, 0, 0.42, 0); body.scale.set(0.85, 0.7, 1.7); g.add(body);
    g.add(box(0.55, 0.4, 0.8, c, 0, 0.5, -0.95));
    g.add(ball(0.09, 0x111111, -0.16, 0.78, -1.05)); g.add(ball(0.09, 0x111111, 0.16, 0.78, -1.05));
    if (state.invasionKind % 3 === 1) for (let i = 0; i < 6; i++)
      g.add(ball(0.09, 0x3a2410, (Math.random() - 0.5) * 0.7, 0.72, (Math.random() - 0.5) * 1.3));
  }
  g.userData.type = type;
  return g;
}
function spawnObstacle(type, lane, z) {
  const o = makeObstacle(type);
  o.position.set(LANES[lane], 0, z === undefined ? -92 : z);
  o.userData.lane = lane; o.userData.hit = false;
  scene.add(o); obstacles.push(o);
  return o;
}
function spawnSeedLine(lane, z, n) {
  for (let i = 0; i < (n || 6); i++) {
    const s = ball(0.24, 0xffc93c, LANES[lane], 0.85, z - i * 2.1);
    s.material = new THREE.MeshBasicMaterial({ color: 0xffc93c });
    const inner = ball(0.13, 0xc1121f, 0, 0, 0); inner.material = new THREE.MeshBasicMaterial({ color: 0xc1121f });
    s.add(inner); s.userData.lane = lane;
    scene.add(s); seedsArr.push(s);
  }
}

// ------------------------------------------------------------- corrida
function fmtDist(m) { return m >= 1000 ? (m / 1000).toFixed(2).replace('.', ',') + ' km' : Math.floor(m) + ' m'; }
function fmtTime(s) { return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }
function updateHUD() {
  els.distance.textContent = fmtDist(state.distance);
  els.timer.textContent = fmtTime(state.time);
  els.seeds.textContent = '🌰 ' + state.seeds;
  els.lives.textContent = '❤️'.repeat(Math.max(0, state.lives)) + '🖤'.repeat(Math.max(0, 3 - state.lives));
  els.record.textContent = fmtDist(Math.max(state.record, state.distance));
  els['chaos-fill'].style.width = state.chaos + '%';
  els['chaos-pct'].textContent = state.chaos + '%';
}
let toastTimer = null;
function toast(msg, ms) {
  els.toast.textContent = msg; els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), ms || 2200);
}
function startRun() {
  ensureAudio();
  state.running = true; state.over = false;
  state.distance = 0; state.time = 0; state.seeds = 0; state.lives = 3;
  state.speed = 13; state.lane = 0; state.laneX = 0; state.y = 0; state.vy = 0;
  state.sliding = 0; state.invuln = 0; state.stumble = 0; state.zone = 'estrada'; state.zoneDist = 0;
  state.heroes = {}; state.villains = {};
  obstacles.splice(0).forEach((o) => scene.remove(o));
  seedsArr.splice(0).forEach((o) => scene.remove(o));
  spawnTimer = 1.2; seedTimer = 0.6;
  els['start-screen'].classList.add('hidden');
  els['end-screen'].classList.add('hidden');
  toast('🏃 Corre, Tahw! Desvia dos troncos!');
  sfx.fanfare(); updateHUD();
  processQueue(); // presentes guardados disparam na nova corrida
}
function endRun() {
  state.running = false; state.over = true;
  const isRecord = state.distance > state.record;
  if (isRecord) {
    state.record = Math.floor(state.distance);
    localStorage.setItem('corrida-aldeia-recorde', String(state.record));
  }
  els['end-title'].textContent = isRecord ? '🏆 NOVO RECORDE!' : 'Fim da corrida!';
  els['end-stats'].innerHTML =
    '<div class="stat"><b>' + fmtDist(state.distance) + '</b><span>DISTÂNCIA</span></div>' +
    '<div class="stat"><b>' + fmtTime(state.time) + '</b><span>TEMPO</span></div>' +
    '<div class="stat"><b>🌰 ' + state.seeds + '</b><span>SEMENTES</span></div>' +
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
  if (!state.running || state.abducted > 0) return;
  let next = Math.max(-1, Math.min(1, state.lane + dir));
  if (state.slippery > 0 && Math.random() < 0.45) // escorregou: vai além
    next = Math.max(-1, Math.min(1, next + dir));
  if (next !== state.lane) { state.lane = next; noise(0.12, 0.05, 900); }
}
function jump() {
  if (!state.running || state.abducted > 0) return;
  if (state.y <= 0.01) { state.vy = 9.2; state.sliding = 0; sfx.jump(); }
}
function slide() {
  if (!state.running || state.abducted > 0) return;
  if (state.y > 0.4) state.vy = Math.min(state.vy, -11);
  state.sliding = 0.72; sfx.slide();
}
function trip(ob) {
  if (state.invuln > 0 || state.abducted > 0) return;
  if (state.shield > 0) {
    state.shield = 0; state.invuln = 1.4; sfx.shield();
    toast('🛡️ A bengala doce te salvou!');
    breakObstacle(ob); return;
  }
  state.lives -= 1; state.invuln = 1.8; state.stumble = 0.7;
  state.speed = Math.max(10, state.speed * 0.55);
  sfx.hit(); if (navigator.vibrate) navigator.vibrate(160);
  updateHUD();
  if (state.lives <= 0) { toast('💥 Tropeçou de vez!'); setTimeout(endRun, 650); }
  else toast('💥 Tropeçou! ' + state.lives + (state.lives === 1 ? ' vida' : ' vidas'));
}
function breakObstacle(ob) {
  ob.userData.hit = true;
  scene.remove(ob);
  const i = obstacles.indexOf(ob); if (i >= 0) obstacles.splice(i, 1);
  sfx.breakIt();
}

// ------------------------------------------------------------- presentes
function showBanner(item, queued) {
  const g = GIFTS[item.key] || GIFTS.other;
  els.banner.innerHTML =
    '<div class="banner-avatar">' + avatarHTML(item, 80) +
    (g.img ? '<img class="banner-gift" src="' + g.img + '" alt="">'
           : '<span class="banner-gift-emoji">' + (g.emoji || '🎁') + '</span>') + '</div>' +
    '<h2>' + escapeHTML(item.from) + ' mandou ' + escapeHTML(g.name) + '!</h2>' +
    '<p>' + (queued ? '⏳ guardado na fila — ' : '') + escapeHTML(g.desc) + '</p>';
  els.banner.classList.remove('hidden');
  clearTimeout(showBanner._t);
  showBanner._t = setTimeout(() => els.banner.classList.add('hidden'), 3400);
}
function receiveGift(ev) {
  const key = GIFTS[ev.giftKey] ? ev.giftKey : 'other';
  const count = Math.max(1, Math.min(30, Number(ev.repeatCount || 1)));
  for (let i = 0; i < count; i++) { // combo conta um por um
    state.queue.push({ key, from: ev.from || 'Visitante', avatar: ev.avatar || null, uniqueId: ev.uniqueId || null });
    state.chaos = Math.min(100, state.chaos + 3);
  }
  if (state.chaos >= 100 && state.invasion <= 0) startInvasion();
  updateHUD(); renderEffects();
  const first = state.queue[state.queue.length - count];
  const willWait = !state.running || state.active.length >= 3 ||
    state.active.some((a) => a.key === key);
  showBanner(first, willWait);
  processQueue();
}
function processQueue() {
  if (!state.running) { renderEffects(); return; }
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
  applyGiftEffect(item.key);
  renderEffects();
}
function applyGiftEffect(key) {
  switch (key) {
    case 'gg': state.seeds += 20; toast('🌰 +20 sementes!'); break;
    case 'other': state.seeds += 10; break;
    case 'candy_cane': state.shield = Math.max(state.shield, 7); toast('🍬 Escudo da bengala doce!'); break;
    case 'perfume': state.speed += 3.5; state.invuln = Math.max(state.invuln, 2); toast('🌸 Fôlego extra!'); break;
    case 'capybara': state.capy = 10; capyMesh.visible = true; toast('🦫 A capivara corre com você!'); break;
    case 'heart_me':
      if (state.lives < 3) { state.lives += 1; toast('🦦 A lontra trouxe uma vida!'); }
      else { state.seeds += 30; toast('🦦 Lontra trouxe 30 sementes!'); }
      state.magnet = 8; break;
    case 'rose':
      for (let i = 0; i < 5; i++) spawnObstacle('banana', Math.floor(Math.random() * 3) - 1, -55 - i * 9);
      toast('🐵 O macaco jogou cascas de banana!'); break;
    case 'love_you': state.slippery = 10; toast('💕 Pista escorregadia!'); break;
    case 'heart_hands': spawnBirds(); break;
    case 'mini_dino': state.dino = 8; dinoMesh.visible = true; sfx.roar(); toast('🦖 O dino tá atrás de você!'); break;
    case 'donut':
      for (let i = 0; i < 4; i++) spawnObstacle('mud', Math.floor(Math.random() * 3) - 1, -50 - i * 13);
      toast('🍩 Lama na pista!'); break;
    case 'mustache': state.hurricane = 12; toast('🌪️ Furacão na trilha!'); break;
    case 'super_gg': state.bow = 15; toast('🏹 Arco e flecha: toque pra atirar!'); break;
    case 'coconut_tree': state.rain = 20; toast('🌴 Chuva forte na mata!'); break;
    case 'piranhas': state.abducted = 9; shipMesh.visible = true; sfx.ufo(); toast('🛸 O corgi te abduziu!'); break;
    case 'galaxy': state.dark = 12; toast('🌌 Noite escura... só as sementes brilham'); break;
  }
  updateHUD();
}
function spawnBirds() {
  for (let i = 0; i < 7; i++) {
    const b = document.createElement('div');
    b.className = 'bird'; b.textContent = '🦜';
    b.style.top = (8 + Math.random() * 45) + '%';
    b.style.animationDelay = (i * 0.35) + 's';
    els.birds.appendChild(b);
    setTimeout(() => b.remove(), 4200);
  }
  toast('🦜 Os pássaros tão tampando a visão!');
}
const INVASIONS = ['🦎 Invasão de jacarés!', '🐆 Invasão de onças pintadas!', '🐍 Invasão de jiboias!'];
function startInvasion() {
  state.invasion = 10;
  toast(INVASIONS[state.invasionKind % 3], 3200);
  sfx.roar();
  for (let i = 0; i < 6; i++)
    setTimeout(() => { if (state.running) spawnObstacle('animal', Math.floor(Math.random() * 3) - 1, -80 - i * 4); }, i * 900);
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
  els['queue-list'].innerHTML = Object.values(grouped).slice(0, 5).map((q) => {
    const g = GIFTS[q.key];
    return '<div class="queue-row">' + avatarHTML(q, 20) + giftIcon(g, 20) +
      '<span>fila: ' + escapeHTML(g.name) + (q.n > 1 ? ' ×' + q.n : '') + '</span></div>';
  }).join('');
}
function shootArrow() {
  if (state.bow <= 0 || !state.running) return;
  const target = obstacles
    .filter((o) => o.position.z < -3 && o.position.z > -70 && o.userData.type !== 'mud')
    .sort((a, b) => b.position.z - a.position.z)[0];
  const arrow = new THREE.Group();
  const shaft = cyl(0.03, 0.03, 1.1, 0x8a5a2e, 0, 0, 0, 6); shaft.rotation.x = Math.PI / 2; arrow.add(shaft);
  const tip = cone(0.09, 0.3, 0xd9d9d9, 0, 0, -0.68); tip.rotation.x = -Math.PI / 2; arrow.add(tip);
  arrow.position.set(state.laneX, 1.5 + state.y, -1);
  arrow.userData.target = target || null;
  scene.add(arrow); arrows.push(arrow);
  sfx.arrow();
}

// ------------------------------------------------------------- zonas
const ZONES = {
  estrada: { sky:new THREE.Color(0x8fd3f4), fog:[26, 92], ground:new THREE.Color(0x58a447), sun:1.15, hemi:0.95, label:'🌤️ Estrada da aldeia' },
  mata:    { sky:new THREE.Color(0x2e5d43), fog:[13, 58], ground:new THREE.Color(0x2f6b35), sun:0.55, hemi:0.6, label:'🌳 Mata fechada!' }
};
function setZone(zone) {
  if (state.zone === zone) return;
  state.zone = zone; state.zoneDist = 0;
  toast(ZONES[zone].label);
}
function blendZone(dt) {
  const z = ZONES[state.zone], k = Math.min(1, dt * 0.9);
  scene.background.lerp(z.sky, k);
  scene.fog.color.copy(scene.background);
  scene.fog.near += (z.fog[0] - scene.fog.near) * k;
  scene.fog.far += (z.fog[1] - scene.fog.far) * k;
  groundMat.color.lerp(z.ground, k);
  sun.intensity += (z.sun - sun.intensity) * k;
  hemi.intensity += (z.hemi - hemi.intensity) * k;
  roadMat.color.lerp(new THREE.Color(state.zone === 'mata' ? 0x9a7a55 : 0xffffff), k);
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
  const dt = Math.min(0.05, (now - clock.last) / 1000);
  clock.last = now;
  const t = now / 1000;
  pollGamepad();

  if (state.running) {
    state.time += dt;
    const abducted = state.abducted > 0;
    if (!abducted) {
      state.speed = Math.min(30, state.speed + dt * 0.16);
      state.distance += state.speed * dt * 0.62; // metros
      state.zoneDist += state.speed * dt * 0.62;
      if (state.zoneDist > 260) setZone(state.zone === 'estrada' ? 'mata' : 'estrada');
    }
    // timers de efeito
    ['shield','magnet','capy','slippery','rain','dark','hurricane','dino','bow','invuln','stumble']
      .forEach((k) => { if (state[k] > 0) state[k] = Math.max(0, state[k] - dt); });
    if (state.abducted > 0) {
      state.abducted -= dt;
      if (state.abducted <= 0) { shipMesh.visible = false; state.invuln = 2; toast('🛸 A nave te devolveu!'); }
    }
    if (state.capy <= 0) capyMesh.visible = false;
    if (state.dino <= 0) dinoMesh.visible = false;
    // efeitos ativos expiram -> abre vaga da fila
    const before = state.active.length;
    state.active = state.active.filter((a) => a.endsAt > state.time);
    if (state.active.length !== before) processQueue(); else if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) renderEffects();
    if (state.invasion > 0) {
      state.invasion -= dt;
      if (state.invasion <= 0) { state.chaos = 0; state.invasionKind += 1; }
    }
    // furacão empurra de faixa
    if (state.hurricane > 0 && Math.random() < dt * 0.55) moveLane(Math.random() < 0.5 ? -1 : 1);
    // dino morde de vez em quando
    if (state.dino > 0 && Math.random() < dt * 0.22 && state.y <= 0.01) trip(null);
    // spawn
    if (!abducted) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = Math.max(0.62, 1.55 - state.speed * 0.028) * (0.8 + Math.random() * 0.5);
        const lanesUsed = new Set();
        const n = state.distance > 700 && Math.random() < 0.4 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          let lane; do { lane = Math.floor(Math.random() * 3) - 1; } while (lanesUsed.has(lane));
          lanesUsed.add(lane);
          spawnObstacle(OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)], lane);
        }
      }
      seedTimer -= dt;
      if (seedTimer <= 0) { seedTimer = 2.6 + Math.random() * 2.4; spawnSeedLine(Math.floor(Math.random() * 3) - 1, -88); }
    }
    updateHUD();
  }

  const move = state.running && state.abducted <= 0 ? state.speed * dt : 0;
  // personagem
  const laneSpeed = state.slippery > 0 ? 7 : 11;
  state.laneX += (LANES[state.lane + 1] - state.laneX) * Math.min(1, dt * laneSpeed);
  if (state.y > 0 || state.vy > 0) {
    state.y += state.vy * dt; state.vy -= 26 * dt;
    if (state.y <= 0) { state.y = 0; state.vy = 0; noise(0.1, 0.05, 500); }
  }
  if (state.sliding > 0) state.sliding -= dt;
  const bob = state.running && state.y === 0 && state.sliding <= 0 ? Math.abs(Math.sin(t * 11)) * 0.14 : 0;
  let liftY = 0;
  if (state.abducted > 0) { // sobe pro feixe, some com a nave, volta
    const p = 1 - state.abducted / 9;
    liftY = p < 0.25 ? (p / 0.25) * 4.6 : p > 0.8 ? ((1 - p) / 0.2) * 4.6 : 4.6;
    shipMesh.position.set(state.laneX, 6.4 + Math.sin(t * 2) * 0.2, -2.5);
    runner.rotation.y += dt * 5;
  } else runner.rotation.y = (LANES[state.lane + 1] - state.laneX) * -0.14;
  runner.position.set(state.laneX, state.y + bob + liftY, 0);
  const slideK = state.sliding > 0 ? 0.52 : 1;
  runnerSprite.scale.set(1, slideK, 1);
  runnerSprite.position.y = 1.22 * slideK;
  runnerSprite.rotation.z = Math.sin(t * 11) * (state.running && state.y === 0 ? 0.045 : 0) +
    (state.stumble > 0 ? Math.sin(t * 30) * 0.16 : 0);
  runner.visible = !(state.invuln > 0 && state.abducted <= 0 && Math.floor(t * 9) % 2 === 0);
  const shadow = runner.getObjectByName('shadow');
  if (shadow) { shadow.position.y = 0.03 - runner.position.y; const s = Math.max(0.4, 1 - state.y * 0.18); shadow.scale.set(s, s, 1); }

  // companheiros
  if (capyMesh.visible) {
    capyMesh.position.set(state.laneX + 1.7, Math.abs(Math.sin(t * 10)) * 0.12, 0.4);
    capyMesh.rotation.y = Math.sin(t * 3) * 0.08;
  }
  if (dinoMesh.visible) dinoMesh.position.set(state.laneX * 0.7, Math.abs(Math.sin(t * 8)) * 0.16, 3.6);

  // mundo andando
  if (move > 0) roadMat.userData.tex.offset.y += move / 7.7;
  sceneryTimer -= move;
  if (move > 0 && sceneryTimer <= 0) { sceneryTimer = 4.2; spawnScenery(-96); }
  for (let i = scenery.length - 1; i >= 0; i--) {
    scenery[i].position.z += move;
    if (scenery[i].position.z > 14) { scene.remove(scenery[i]); scenery.splice(i, 1); }
  }
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.position.z += move;
    if (o.userData.type === 'animal') o.position.y = Math.abs(Math.sin(t * 9 + i)) * 0.12;
    // capivara derruba o que estiver na frente
    if (state.capy > 0 && o.position.z > -7 && o.position.z < -2 &&
        Math.abs(o.position.x - (state.laneX + 1.7)) < 2.6 && o.userData.type !== 'mud') {
      breakObstacle(o); toast('🦫 A capivara derrubou!', 1200); continue;
    }
    if (o.position.z > 7) { scene.remove(o); obstacles.splice(i, 1); continue; }
    if (state.running && !o.userData.hit && Math.abs(o.position.z) < 0.75 &&
        Math.abs(o.position.x - state.laneX) < 0.95 && state.abducted <= 0) {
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
    s.rotation.y += dt * 4;
    if (state.magnet > 0 && s.position.z > -14 && s.position.z < 2) {
      s.position.x += (state.laneX - s.position.x) * dt * 6;
      s.position.y += (1 + state.y - s.position.y) * dt * 6;
    }
    if (state.running && Math.abs(s.position.z) < 0.9 && Math.abs(s.position.x - state.laneX) < 1 &&
        Math.abs(s.position.y - (0.9 + state.y)) < 1.25) {
      state.seeds += 1; sfx.seed(); updateHUD();
      scene.remove(s); seedsArr.splice(i, 1); continue;
    }
    if (s.position.z > 7) { scene.remove(s); seedsArr.splice(i, 1); }
  }
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i], target = a.userData.target;
    if (target && obstacles.includes(target)) {
      const dir = new THREE.Vector3().subVectors(target.position.clone().setY(0.8), a.position);
      if (dir.length() < 1) { breakObstacle(target); scene.remove(a); arrows.splice(i, 1); toast('🏹 Acertou!', 1100); continue; }
      a.position.add(dir.normalize().multiplyScalar(dt * 42));
      a.lookAt(target.position.x, 0.8, target.position.z);
    } else {
      a.position.z -= dt * 42;
      if (a.position.z < -80) { scene.remove(a); arrows.splice(i, 1); }
    }
  }

  // clima / overlays
  els.rain.style.opacity = state.rain > 0 ? '1' : '0';
  els.dark.style.opacity = state.dark > 0 ? '0.82' : '0';
  els['shield-badge'].classList.toggle('hidden', state.shield <= 0);
  if (state.shield > 0) els['shield-time'].textContent = Math.ceil(state.shield) + 's';
  els['bow-badge'].classList.toggle('hidden', state.bow <= 0);
  if (state.bow > 0) els['bow-time'].textContent = Math.ceil(state.bow) + 's';
  blendZone(dt);
  // câmera segue de leve + tremida no furacão/tropeço
  const shake = (state.hurricane > 0 ? 0.09 : 0) + (state.stumble > 0 ? 0.07 : 0);
  camera.position.x = state.laneX * 0.42 + (Math.random() - 0.5) * shake;
  camera.position.y += ((window.innerWidth < window.innerHeight ? 6.1 : 5.2) +
    (Math.random() - 0.5) * shake - camera.position.y) * 0.2;
  camera.lookAt(state.laneX * 0.55, 1.35, -8);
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
  edge('x', pressed(0), () => { ensureAudio(); if (!state.running) startRun(); else if (state.bow > 0) shootArrow(); else jump(); });
  edge('circle', pressed(1), slide);
  edge('square', pressed(2), () => els['test-panel'].classList.toggle('hidden'));
  edge('start', pressed(9), () => { if (!state.running) startRun(); });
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
    return '<div class="ticker-item">' + giftIcon(g, 26) + '<span>' + escapeHTML(g.name) +
      '<small>' + g.coins + ' moedas · ' + escapeHTML(g.desc) + '</small></span></div>';
  };
  const html = keys.map(item).join('');
  els['gift-ticker-track'].innerHTML = html + html;
  els.rules.innerHTML =
    '<h4>💚 Presentes que ajudam</h4>' + keys.filter((k) => GIFTS[k].help).map((k) =>
      '<div class="rule">' + giftIcon(GIFTS[k], 22) + '<span><b>' + GIFTS[k].name + '</b> (' + GIFTS[k].coins + ') — ' + GIFTS[k].desc + '</span></div>').join('') +
    '<h4>😈 Presentes que atrapalham</h4>' + keys.filter((k) => !GIFTS[k].help).map((k) =>
      '<div class="rule">' + giftIcon(GIFTS[k], 22) + '<span><b>' + GIFTS[k].name + '</b> (' + GIFTS[k].coins + ') — ' + GIFTS[k].desc + '</span></div>').join('');
  const btn = (k) => '<button data-gift="' + k + '">' + giftIcon(GIFTS[k], 28) +
    '<span>' + GIFTS[k].name + '<br><small>' + GIFTS[k].coins + ' moedas</small></span></button>';
  els['test-help'].innerHTML = keys.filter((k) => GIFTS[k].help).map(btn).join('');
  els['test-harm'].innerHTML = keys.filter((k) => !GIFTS[k].help).map(btn).join('');
  els['test-panel'].querySelectorAll('[data-gift]').forEach((b) =>
    b.addEventListener('click', () => {
      ensureAudio();
      if (!state.running) startRun();
      receiveGift({ giftKey: b.dataset.gift, from: 'Teste', repeatCount: 1 });
    }));
}
$('start-btn').addEventListener('click', startRun);
$('again-btn').addEventListener('click', startRun);
$('fullscreen').addEventListener('click', () => {
  const el = document.documentElement;
  if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
});
function refreshSoundBtn() { els['sound-toggle'].textContent = 'Som: ' + (state.sound ? 'sim' : 'não'); }
els['sound-toggle'].addEventListener('click', () => {
  state.sound = !state.sound;
  localStorage.setItem('corrida-som', state.sound ? 'sim' : 'nao');
  refreshSoundBtn(); ensureAudio(); sfx.click();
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
    else if (data.type === 'follow') {
      showBanner({ key: 'heart_me', from: data.from, avatar: data.avatar }, false);
      els.banner.querySelector('p').textContent = '💚 novo seguidor na aldeia!';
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
