'use strict';
/* Smoke test: sobe o servidor sem conectar no TikTok e confere
 * página, /health, demo de presente e que conta/sala não vazam. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..');
const game = fs.readFileSync(path.join(root, 'public/game.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'public/style.css'), 'utf8');
const serverSrc = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

// estrutura do jogo
assert(game.includes('img/personagem.png'), 'personagem substituível por imagem');
assert(fs.existsSync(path.join(root, 'public/img/personagem.png')), 'personagem.png existe');
assert(game.includes("zone === 'mata'") && game.includes('Mata fechada'), 'trecho de mata fechada');
assert(game.includes('Estrada da aldeia'), 'trecho de estrada da aldeia');
assert(game.includes('corrida-aldeia-recorde'), 'recorde salvo');
assert(game.includes('state.lives = 3'), '3 vidas');
['gg','candy_cane','perfume','capybara','heart_me','rose','love_you','heart_hands',
 'fireworks','mini_dino','hood','donut','mustache','super_gg','coconut_tree','piranhas','galaxy']
 .forEach((k) => assert(game.includes(k + ':'), 'presente ' + k));
assert(game.includes('state.active.length < 3'), 'máx 3 efeitos ativos');
// pulo com mortal: giro completo alternando costas/lado/frente
assert(game.includes('personagem_frente.png') && game.includes('personagem_lado.png') &&
  fs.existsSync(path.join(root, 'public/img/personagem_frente.png')) &&
  fs.existsSync(path.join(root, 'public/img/personagem_lado.png')),
  'artes de frente e lado do mortal existem');
assert(game.includes('state.flip = 0.0001') && game.includes('flipGroup.rotation.x') &&
  game.includes("deg < 135 ? 'lado'"), 'mortal gira e alterna as artes no ar');
// capuz do bem: chão de lava por 9s, pedras compridas, pisar queima
assert(game.includes("hood:") && game.includes('dur:9') && game.includes('startLava') &&
  game.includes('spawnLavaStone') && game.includes('Pisou na lava'),
  'capuz do bem vira lava por 9s com pedras pra pular');
assert(serverSrc.includes("'capuz do bem'") && serverSrc.includes('hood: 10'),
  'servidor mapeia capuz do bem/hood, 10 moedas');
assert(game.includes('state.chaos + 3'), 'caos enche 3% por presente');
assert(game.includes('function spawnCrossingAnimal') && game.includes('crossVx'),
  'invasão: bichos atravessam a pista de um lado pro outro');
assert(game.includes('state.invasionSpawn = 1.15') && game.includes('state.invasionSide = -side'),
  'invasão espaçada e alternando o lado, sempre dá pra desviar');
assert(game.includes("spawnObstacle('animal', lane, z)") &&
  game.includes('o.userData.baseX += o.userData.crossVx * dt'),
  'bicho da invasão é obstáculo móvel nas faixas (tropeça ao encostar)');
assert(game.includes('snake-seg-') && game.includes('cristas nas costas'),
  'modelos de jacaré/onça/jiboia da invasão');
assert(game.includes('avatarHTML'), 'fotinha em círculo');
assert(html.includes('three.min.js'), 'Three.js via CDN');
assert(!html.includes('eutahw') && !html.includes('cortes_ptx13'), 'handles fora da tela');
assert(serverSrc.includes("setStatus('online', 'AO VIVO')"), 'status só AO VIVO');
// AO VIVO só com evidência real da sala, não só connect() resolver
assert(serverSrc.includes('function noteLiveEvent') &&
  serverSrc.includes('connectionEventAt') &&
  serverSrc.includes('Conectou, confirmando se a live está no ar...') &&
  serverSrc.includes('EVIDENCE_TIMEOUT_MS'),
  'connect sem evento da sala não vira AO VIVO; reconecta no prazo');
assert(serverSrc.includes('WebcastEvent.ROOM_USER') &&
  serverSrc.includes('WebcastEvent.MEMBER') &&
  serverSrc.includes('noteLiveEvent(gen)'),
  'roomUser/chat/gift/member contam como evidência de sala viva');
assert(serverSrc.includes('SILENCE_TIMEOUT_MS') &&
  serverSrc.includes('silêncio longo sem evento da sala; reconectando') &&
  serverSrc.includes('function forceReconnect'),
  'online sem evento por muito tempo reconecta sozinho');
assert(serverSrc.includes('Digitar o mesmo @ de novo força reconexão limpa') &&
  serverSrc.includes('switchUsername(next);') &&
  !serverSrc.includes('if (next !== username) switchUsername(next);'),
  'mesmo @ digitado de novo força reconexão');
assert(serverSrc.includes('lastEventSecondsAgo'),
  '/health mostra há quanto tempo foi o último evento, sem conta/sala');
// curvas, texturas e rampa de velocidade
assert(game.includes('function curveOffset') && game.includes('function updateCurve'), 'curvas na pista');
assert(game.includes('curveLean'), 'personagem inclina na curva');
assert(game.includes('bendGround'), 'chão/estrada dobram na curva');
assert(game.includes('placeOnTrack'), 'obstáculos/mangas/cenário acompanham a curva');
['TEX.grass','TEX.road','TEX.bark','TEX.rings','TEX.stone','TEX.leaf','TEX.thatch','TEX.ocaWall','TEX.cloud']
 .forEach((t) => assert(game.includes(t), 'textura ' + t));
assert(game.includes('shadowMap.enabled'), 'sombras ligadas');
assert(game.includes('1 - Math.exp(-state.distance / 2900)'), 'velocidade sobe com a distância');
assert(game.includes('Math.min(42,'), 'teto de velocidade');
assert(game.includes('targetFov'), 'FOV abre com a velocidade');
// onça perseguidora
assert(game.includes('function buildJaguar') && game.includes('TEX.jaguar'), 'onça com textura de rosetas');
assert(game.includes('function startJaguarIntro') && game.includes('startJaguarIntro(); // deitada dormindo'),
  'largada: onça deitada dormindo, tapa e perseguição');
assert(game.includes('INTRO_SLAP_AT') && game.includes('sfx.slap()') &&
  game.includes('lieK'), 'tapa com som, onça acorda assustada e levanta');
assert(game.includes('tapa na onça deitada: braço direito arma'),
  'braço do corredor anima o tapa na largada');
assert(game.includes('jaguarAppear(3.8, true)'), 'tropeço traz a onça de volta colada');
assert(game.includes('state.jaguarThreat && state.jaguar > 0'), 'tropeçar de novo com ela colada = pega');
assert(game.includes('function catchByJaguar') && game.includes('A onça te pegou'), 'bote final da onça');
assert(game.includes('sfx.jaguarRoar'), 'rugido da onça');
assert(html.includes('A onça tá atrás de você'), 'tela inicial conta da onça');
// pernas e braços animados (recortes da arte)
assert(game.includes('runnerParts') && game.includes('destination-out'), 'personagem recortado em partes');
assert(game.includes('const strideFreq = 8.2 + state.speed * 0.4') &&
  game.includes('runPhase += dt * strideFreq'), 'frequência da passada/braços acompanha a velocidade');
assert(game.includes('legLX = sw * 0.98') && game.includes('armLX = sw2 * 1.02') &&
  game.includes('armRX = sw * 1.02'),
  'braços bem marcados, na mesma fase/frequência das pernas e em oposição');
assert(game.includes('const W = 2.14, H = 2.6, CY = 1.35'),
  'personagem maior e mais encorpado, sem tampar a pista');
assert(game.includes('runnerParts.body.rotation.y = Math.sin(runPhase) * 0.085'),
  'tronco gira contra o quadril a cada passada');
assert(game.includes('armLScale = 1 - Math.max(0, sw2) * 0.14'),
  'braço encolhe vindo pra frente (cotovelo dobrando na passada)');
// capivara de montaria
assert(game.includes('monta na capivara por 10s'), 'capivara é montaria por 10s');
assert(game.includes('mountK') && game.includes('capyParts.legs'), 'montaria com galope animado');
assert(game.includes("state.capy > 0 && state.macaw <= 0 && o.position.z > -8"), 'capivara derruba tudo na faixa (fora do voo da arara)');
assert(game.includes('montado na capivara: ela derruba e protege'), 'montado não tropeça');
// janela de resgate com Heart Me
assert(game.includes('function startRescue') && game.includes('state.rescue = 10'), 'janela de resgate de 10s');
assert(game.includes("state.rescue > 0 && !state.paused && key === 'heart_me'"), 'Heart Me salva na janela (no pause espera na fila)');
assert(game.includes('function rescueWithHeartMe') && game.includes('state.lives = 1'), 'resgate dá vida extra');
assert(game.includes('function rescueExpired') && game.includes('catchByJaguar(); // bote final'), 'sem Heart Me, onça pega');
assert(html.includes('Manda um Heart Me pra salvar!') && html.includes('rescue-count'), 'contagem do resgate na tela');
// durações pedidas: Amo você e Heart Me (efeito) por 5s; resgate continua 10s
assert(game.includes("love_you:     { name:'Amo você', coins:1, help:false, dur:5") &&
  game.includes("desc:'pista escorregadia por 5s'") &&
  game.includes('state.slippery = 5'),
  'Amo você dura 5s (slot e pista escorregadia)');
assert(game.includes("heart_me:     { name:'Heart Me', coins:1, help:true, dur:5") &&
  game.includes("desc:'lontra traz vida extra e ímã de mangas por 5s · salva no resgate'") &&
  game.includes('state.magnet = 5'),
  'Heart Me dura 5s (slot e ímã da lontra)');
assert(game.includes('state.rescue = 10'), 'janela de resgate continua 10s');
// correções: obstáculo nas 3 faixas, sem aviso da onça no início, grama rolando
assert(game.includes('LANES[lane + 1]') && !game.includes('LANES[lane]'),
  'spawn usa LANES[lane + 1] (faixa direita recebe obstáculo/manga)');
assert(!game.includes("toast('🐆 A onça tá atrás"), 'sem frase da onça no começo da corrida');
assert(game.includes('TEX.grass.offset.y += move * 30 / 180'), 'grama rola junto com o cenário');
assert(game.includes('TEX.road.offset.y += move * 22 / 180'), 'estrada rola na velocidade do mundo');
// mensagem de presente: quadradinho fosco ao lado da pista, com foto e nome
assert(css.includes('#banner{position:absolute;left:auto;right:10px;top:15%'),
  'banner de presente encostado na borda direita, fora da pista');
assert(css.includes('backdrop-filter:blur(16px)') &&
  css.includes('-webkit-backdrop-filter:blur(16px)'),
  'banner de presente tem fundo desfocado (vidro fosco)');
assert(css.includes('rgba(43,26,12,.46)'), 'fundo do banner é translúcido');
assert(game.includes('avatarHTML(item, 64)') &&
  game.includes("'<div class=\"banner-text\"><h2>' + escapeHTML(item.from)"),
  'banner mostra foto circular e nome de quem mandou');
assert(game.includes("queued ? '⏳ guardado na fila — '"),
  'banner de fila usa o mesmo quadradinho fosco');
// fila de exibição: cada mensagem de presente fica 5s, uma de cada vez
assert(game.includes('const BANNER_MS = 5000') && game.includes('bannerQueue.push'),
  'mensagem de presente entra na fila de exibição de 5s');
assert(game.includes('function processBannerQueue') && game.includes('if (bannerShowing) return;'),
  'banner seguinte só entra depois que o anterior sai');
assert(!game.includes('clearTimeout(showBanner._t)'),
  'presente novo não apaga o banner anterior');
assert(game.includes("showBanner(item, false, '💗 SALVOU!") &&
  game.includes("'💚 novo seguidor na aldeia!'"),
  'resgate e seguidor novo também passam pela fila de exibição');
// avisos do jogo no mesmo quadradinho fosco, do ladinho e em fila
assert(css.includes('#toast{position:absolute;left:auto;right:10px;top:15%'),
  'aviso do jogo na borda direita, fora da pista e do macaco da esquerda');
assert(css.includes('#toast{') && css.includes('backdrop-filter:blur(16px) saturate(1.35)'),
  'aviso do jogo tem fundo fosco desfocado igual ao presente');
assert(game.includes('toastQueue.push') && game.includes('function processToastQueue') &&
  game.includes('if (toastShowing) return;'),
  'avisos do jogo aparecem um de cada vez, em fila');
assert(game.includes('function placeToast') &&
  game.includes('els.banner.offsetTop + els.banner.offsetHeight + 10'),
  'aviso desce pra baixo do banner de presente, sem sobrepor');
// corgi: nave leva de volta pro início, corrida recomeça do zero
assert(game.includes("desc:'nave do corgi te leva de volta pro início'"),
  'descrição do corgi é voltar pro início');
assert(game.includes('function startCorgiReturn') && game.includes('function resetRunToStart') &&
  game.includes('function finishCorgiReturn'), 'sequência de retorno do corgi');
assert(game.includes('state.distance = 0; state.time = 0; state.seeds = 0; state.lives = 3;'),
  'corgi zera distância, tempo, mangas e vidas');
assert(game.includes('startJaguarIntro(); // largada de novo'),
  'largada de novo repete onça deitada + tapa + perseguição');
assert(!game.includes('abduz') && !game.includes('abduziu'),
  'efeito antigo de abdução saiu');
// coqueiro: sem chuva, agora é terremoto/tremedeira de 15s
assert(game.includes("desc:'terremoto: a tela treme por 15s'") &&
  game.includes('dur:15, img:\'img/coconut_tree.png\''),
  'descrição e duração do coqueiro são terremoto de 15s');
assert(game.includes('state.quake = 15') && game.includes('sfx.quake()'),
  'coqueiro dispara a tremedeira com estrondo');
assert(game.includes('const quakeK') && game.includes('quakeX') && game.includes('quakeY'),
  'câmera treme no terremoto');
assert(!game.includes('state.rain') && !html.includes('id="rain"') &&
  !css.includes('#rain') && !game.includes('Chuva forte'),
  'chuva do coqueiro saiu de vez');
// nuvens em parallax: vêm contra o jogador, perto rápido e longe devagar
assert(game.includes('const CLOUD_LAYERS') &&
  game.includes('parallax: [0.16, 0.24]') &&
  game.includes('parallax: [0.34, 0.46]') &&
  game.includes('parallax: [0.62, 0.82]'),
  'nuvens em 3 camadas de parallax (longe devagar, perto rápido)');
assert(game.includes('c.position.z += move * u.parallax'),
  'nuvem anda contra o jogador no ritmo da camada');
assert(game.includes('if (c.position.z > L.endZ) placeCloud(c)'),
  'nuvem que passou recicla lá no fundo');
assert(game.includes('sideOnly: true') && game.includes('passa por cima'),
  'camada perto nasce dos lados e passa por cima da câmera');
assert(game.includes('c.material.opacity = u.baseOpacity * Math.min(fadeIn, fadeOut)'),
  'nuvem entra e sai com fade, sem aparecer do nada');
assert(game.includes('mountains.push(m)') && game.includes('updateClouds(dt, move)'),
  'montanha é horizonte separado e nuvem atualiza no loop');
// horizonte fechado: montanhas ao fundo + mata/árvores distantes 2D leves
assert(game.includes('TEX.mountainRange') && game.includes('TEX.distantForest') &&
  game.includes('TEX.treeClump'),
  'texturas desenhadas de cordilheira, mata distante e árvore fictícia 2D');
assert(game.includes('function buildHorizon') && game.includes('function updateHorizon(move, t)') &&
  game.includes('updateHorizon(move, t);'),
  'horizonte monta e atualiza no loop');
assert(game.includes("kind: 'mountain', w: 300, h: 46, y: 16.5, z: -132") &&
  game.includes("kind: 'forest', w: 224, h: 15, y: 4.8, z: -94"),
  'cordilheira lá ao fundo e faixa de mata fechando o fundo da pista');
assert(game.includes('depthWrite: !!cutout, fog: false') &&
  game.includes('a névoa já está pintada na textura'),
  'horizonte sem fog (não some igual os cones antigos)');
assert(game.includes('distantTrees.push(m)') &&
  game.includes('m.position.z += move * u.parallax') &&
  game.includes('if (m.position.z > 14) { m.position.z -= u.span; placeDistantTree(m); }'),
  'árvores distantes 2D dos dois lados reciclando em parallax');
assert(game.includes('parallax: 0.86') && game.includes('parallax: 0.68') &&
  game.includes('xMin: 23, xMax: 31'),
  'fileiras de mata distante entre as árvores 3D e as montanhas');
assert(game.includes('hm.mat.color.lerp(hm.tmp.copy(hm.base).multiply(z[hm.kind]), k)'),
  'horizonte escurece junto na mata fechada');

// coletável voltou a ser manga (ele viu e achou mais bonitinho), sem lojinha
assert(game.includes('TEX.mango') && game.includes('function makeMango') &&
  game.includes('function spawnMangoLine'),
  'manga coletável com textura própria');
assert(game.includes("g.addColorStop(0.52, '#ffcf56')") &&
  game.includes("g.addColorStop(0.9, '#c1121f')"),
  'casca da manga é amarelo-alaranjada com bochecha vermelha');
assert(game.includes('cabinho marrom') && game.includes('folhinha verde inclinada') &&
  game.includes('nervura da folha') && game.includes('leve curvatura de manga'),
  'manga tem formato, cabinho e folhinha');
assert(game.includes('manga flutuando: sobe e desce de leve') &&
  game.includes('s.userData.leaf.rotation.z'),
  'manga flutua girando e balança a folhinha');
assert(html.includes('>MANGAS</span>') && html.includes('🥭 0') &&
  game.includes("hudSet('seeds', els.seeds, '🥭 ' + state.seeds)") &&
  game.includes('<span>MANGAS</span>'),
  'HUD e tela de fim contam mangas');
assert(!game.includes("desc:'+20 mangas'") && !game.includes("toast('🥭 +20 mangas!')") &&
  game.includes('Lontra trouxe 30 mangas!') &&
  game.includes('só as mangas brilham'),
  'GG não dá mais manga; outros avisos falam mangas');
assert(!game.includes('semente vermelha') && !html.includes('SEMENTES') &&
  !game.includes('borda preta') && !game.includes('lojinha'),
  'semente vermelha/borda preta/lojinha fora do jogo');

// rosa: macaco aparece e joga as cascas (não caem do nada)
assert(game.includes('macaco da rosa: aparece no cipó') &&
  game.includes('function startMonkeyThrow') && game.includes('function updateMonkey'),
  'macaco 3D aparece na animação da rosa');
assert(game.includes('monkeyParts.throwArm') && game.includes('monkeyParts.heldPeel') &&
  game.includes('armAngle = lerp(-0.22, -2.35') &&
  game.includes('armAngle = lerp(-2.35, 1.15'),
  'braço do macaco prepara com a casca na mão e arremessa');
assert(game.includes('function throwBananaPeel') &&
  game.includes('o.userData.flying') &&
  game.includes('casca/pedra voando da mão do macaco/preguiça') &&
  game.includes('Math.sin(k * Math.PI) * 2.1'),
  'casca voa em arco da mão do macaco até a pista');
assert(game.includes('pousou na pista: agora sim derruba') &&
  game.includes('o.userData.hit = false'),
  'casca só vira obstáculo depois de pousar');
assert(game.includes('x: -7.4, y: 3.7, z: -21') &&
  game.includes('let x = lerp(-7.4, -4.05, enterK)') &&
  game.includes('x = lerp(x, -7.7, exitK)') &&
  game.includes('const fromX = monkeyAnim.x + 0.55'),
  'macaco aparece do lado esquerdo, oposto à notificação da direita');
assert(game.includes("case 'rose':\n      startMonkeyThrow();") &&
  !game.includes("for (let i = 0; i < 5; i++) spawnObstacle('banana'"),
  'rosa dispara o macaco em vez de spawnar cascas do nada');

// listinha de presentes no canto: bem maior pra ler na live, velocidade normal
assert(css.includes('#gift-ticker{position:absolute;right:10px;top:19%;height:clamp(300px,54vh,368px);width:clamp(184px,26vw,220px)'),
  'listinha de presentes bem maior, continuando no canto direito sem tampar o centro');
assert(css.includes('#gift-ticker-track{animation:ticker 42s linear infinite}'),
  'volta mais lenta compensa os itens maiores: subida em velocidade normal');
assert(css.includes('font-size:17px') && css.includes('.ticker-item small{') &&
  css.includes('font-size:14.5px;line-height:1.28'),
  'nome e descrição dos presentes bem maiores na listinha');
assert(game.includes("'<div class=\"ticker-item\">' + giftIcon(g, 50)") &&
  css.includes('.ticker-item img{width:50px;height:50px'),
  'ícones dos presentes bem maiores na listinha');
assert(!css.includes('#gift-ticker{display:none}') &&
  css.includes('#gift-ticker{right:6px;top:22%;height:min(320px,44vh);width:min(156px,39vw)}') &&
  css.includes('#gift-ticker{right:8px;top:30%;height:min(258px,56vh);width:clamp(176px,25vw,212px)}'),
  'listinha visível e legível no retrato estreito e na paisagem baixa');
// banner de presente/aviso na mesma coluna: listinha some com fade e
// volta quando o último quadradinho sai, sem parar a rolagem
assert(game.includes("'gift-ticker','gift-ticker-track'") &&
  game.includes('function syncGiftTickerVisibility') &&
  game.includes("(bannerShowing && !els.banner.classList.contains('hidden'))") &&
  game.includes("(toastShowing && !els.toast.classList.contains('hidden'))") &&
  game.includes("els['gift-ticker'].classList.toggle('ticker-hidden', overlayVisible)"),
  'listinha acompanha banner de presente e aviso do jogo');
assert((game.match(/syncGiftTickerVisibility\(\);/g) || []).length >= 4,
  'listinha sincroniza ao entrar e sair de cada fila de mensagens');
assert(css.includes('transition:opacity .35s ease,visibility 0s linear 0s') &&
  css.includes('#gift-ticker.ticker-hidden{opacity:0;visibility:hidden;transition:opacity .35s ease,visibility 0s linear .35s}') &&
  css.includes('#gift-ticker-track{animation:ticker 42s linear infinite}'),
  'fade suave da listinha sem travar a rolagem');

// compartilhar a live: arara azul puxa o corredor pra voar pegando mangas no céu
assert(serverSrc.includes('WebcastEvent.SHARE') &&
  serverSrc.includes("broadcast({ type: 'share', from: userNameOf(data),") &&
  serverSrc.includes('avatar: avatarOf(data), uniqueId: uniqueIdOf(data)'),
  'servidor repassa share com nome, avatar e uniqueId');
assert(game.includes("else if (data.type === 'share') receiveShare(data);"),
  'jogo escuta o evento de compartilhar');
assert(game.includes('function receiveShare') && game.includes('function startMacawFlight') &&
  game.includes('const MACAW_DUR = 7'),
  'compartilhar chama a arara por 7s de voo');
assert(game.includes('arara do compartilhar: azul com vermelho e verde') &&
  game.includes('0x1464d2') && game.includes('0xe63946') && game.includes('0x2fbf71') &&
  game.includes('macawParts.wings') && game.includes('bico curvo de arara') &&
  game.includes('rabo longo de arara'),
  'arara 3D azul/vermelha/verde com asas batendo, rabo longo e bico curvo');
assert(game.includes('function drawMacawTag') && game.includes('plaquinha com nome') &&
  game.includes("'compartilhou a live! 🦜'") &&
  game.includes('fotinha em círculo'),
  'plaquinha com nome e fotinha de quem compartilhou junto da arara');
assert(game.includes('function spawnSkyMangoes') && game.includes('trilha de mangas no céu') &&
  game.includes('m.userData.baseY = 4.05') && game.includes('m.userData.sky = true'),
  'trilha de mangas no céu durante o voo');
assert(game.includes('function macawLift') && game.includes('runnerLiftY = macawLift()') &&
  game.includes('pendurado na arara: braços pra cima segurando, pernas balançando'),
  'arara puxa o corredor pra cima, pendurado de pernas balançando');
assert(game.includes('Math.abs(s.position.y - (0.9 + state.y + runnerLiftY)) < 1.25'),
  'coleta de manga considera a altura do voo');
assert(game.includes('voando com a arara: invencível, obstáculos passam embaixo') &&
  game.includes('state.macaw <= 0) { // voando com a arara, o obstáculo passa embaixo'),
  'invencível voando: obstáculo passa embaixo sem derrubar');
assert(game.includes('state.macawQueue.push(person)') &&
  game.includes('function processMacawQueue') &&
  game.includes('próximo compartilhamento da fila já entra'),
  'compartilhou voando: espera na fila e entra depois');
assert(game.includes('const MACAW_COOLDOWN_MS = 2 * 60 * 1000') &&
  game.includes('const macawLastShareAt = new Map()') &&
  game.includes('String(person.uniqueId || person.from).trim().toLowerCase()') &&
  game.includes('if (!isTest && macawLastShareAt.has(shareId)) return; // spam: ignora calado, sem banner') &&
  game.includes('if (!isTest) macawLastShareAt.set(shareId, now)'),
  'anti-spam: mesma pessoa só chama arara 1x a cada 2min, repetição ignorada sem mensagem');
assert(game.includes('const MACAW_QUEUE_MAX = 3') &&
  game.includes('if (state.macawQueue.length >= MACAW_QUEUE_MAX) return;') &&
  !game.includes('state.macawQueue.length < 20'),
  'fila de araras no máximo 3; fila cheia ignora sem gastar o cooldown');
assert(game.includes('1x a cada 2 min por pessoa') &&
  game.includes('test: true'),
  'listinha/regras avisam o limite por pessoa; botão de teste fora da trava');
assert(game.includes("item.key === 'share'") &&
  game.includes("'compartilhou a live! 🦜'") &&
  game.includes('a arara azul te puxou pra voar e pegar mangas no céu!'),
  'banner fosco avisa quem compartilhou e a arara puxando');
assert(game.includes('data-share="1"') && game.includes('arara te puxa pra voar') &&
  game.includes("receiveShare({ from: 'Teste'"),
  'botão de compartilhar no painel de teste escondido');
assert(game.includes('<h4>🦜 Compartilhar a live</h4>') &&
  html.includes('Quem compartilhar a live chama a arara azul'),
  'tela inicial/regras mencionam compartilhar = arara');


// mãos fazendo coração: câmera em primeira pessoa por 11s (sem pássaros)
assert(game.includes("heart_hands:  { name:'Mãos fazendo coração', coins:5, help:false, dur:11") &&
  game.includes("desc:'câmera em primeira pessoa por 11s'"),
  'mãos fazendo coração dura 11s no slot, descrição de primeira pessoa');
assert(game.includes('state.firstPerson = 11') &&
  game.includes("'boost','firstPerson','cheer']"),
  'efeito de primeira pessoa dispara e o timer conta os 11s');
assert(game.includes('let firstPersonK = 0') &&
  game.includes('firstPersonTarget - firstPersonK') &&
  game.includes('dt / 0.65') &&
  game.includes('const fpBlend = firstPersonK * firstPersonK * (3 - 2 * firstPersonK)'),
  'transição suave de câmera entrando e saindo, sem corte seco');
assert(game.includes('const eyeX =') && game.includes('const eyeLookX =') &&
  game.includes('camX + (eyeX - camX) * fpBlend') &&
  game.includes('-8 + (-20 + 8) * fpBlend'),
  'câmera mistura posição atrás dele com os olhos do corredor');
assert(game.includes('function buildFirstPersonOverlay') &&
  game.includes('camera.add(fpOverlay)') &&
  game.includes('pulseira de sementes vermelhas e pretas') &&
  game.includes('pontas das penas do cocar azul') &&
  game.includes('function updateFirstPersonOverlay'),
  'braços balançando e cocar azul nas bordas da primeira pessoa');
assert(game.includes('part.material.opacity = 1 - firstPersonK') &&
  game.includes('runner.visible = firstPersonK < 0.98'),
  'corpo some conforme a câmera entra nos olhos dele');
assert(game.includes('state.rescue <= 0 && !state.caught && state.corgiReturn <= 0') &&
  game.includes('state.macaw <= 0 ? 1 : 0'),
  'resgate/bote/corgi/arara puxam a câmera de volta pra trás dele');
assert(!game.includes('spawnBirds') && !game.includes('pássaros tampam') &&
  !html.includes('id="birds"') && !css.includes('#birds') && !css.includes('.bird'),
  'pássaros tampando a visão saíram de vez');


// mini dino: corre na frente com nome/foto de quem mandou, comendo as mangas
assert(game.includes("mini_dino:    { name:'Mini Dino', coins:10, help:false, dur:10") &&
  game.includes("desc:'dino com nome/foto corre na frente comendo suas mangas por 10s'"),
  'mini dino dura 10s no slot, descrição do dino comilão');
assert(game.includes('function startDino(person)') &&
  game.includes("case 'mini_dino': startDino(item);") &&
  game.includes('applyGiftEffect(item.key, item)'),
  'presente dispara o dino com a pessoa que mandou');
assert(game.includes('function drawDinoTag') &&
  game.includes("'tá comendo suas mangas! 🦖'") &&
  game.includes('Object.assign(dinoParts, makeNameTag(2.75))') &&
  game.includes('function makeNameTag') && game.includes('function drawNameTag'),
  'plaquinha com nome e fotinha em círculo junto do dino, igual a arara');
assert(game.includes('mini dino comilão: passa correndo na frente do corredor comendo') &&
  game.includes('let z = lerp(5.2, -6.5, enterK)') &&
  game.includes('z = lerp(z, -21, exitK)'),
  'dino ultrapassa o corredor, corre na frente e sai acelerando');
assert(game.includes('function updateDino(dt, t)') &&
  game.includes('updateDino(dt, t);') &&
  game.includes('caça a manga do chão mais perto dele'),
  'dino caça as mangas da pista trocando de faixa');
assert(game.includes('come as mangas que alcança na frente do corredor: somem da pista') &&
  game.includes('state.dinoEaten += 1; dinoChew = 0.5; sfx.chomp();') &&
  game.includes('if (m.userData.sky) continue;'),
  'manga alcançada some (corredor perde), com mastigada; manga do céu não');
assert(game.includes('dinoParts.jaw') && game.includes('mastigando') &&
  game.includes('dinoParts.legs') && game.includes('rabo comprido balançando atrás'),
  'dino animado: pernas correndo, rabo balançando e boca mastigando');
assert(game.includes("toast('🦖 O dino de ' + person.from + ' tá comendo suas mangas!'") &&
  game.includes('spawnMangoLine(laneA, -36, 6)'),
  'aviso com o nome de quem mandou e mangas na pista pra disputar');
assert(game.includes('if (state.dino <= 0 && state.dinoPerson) cancelDino();') &&
  game.includes('function cancelDino()'),
  'acabou os 10s o dino some (e limpa em nova corrida/corgi/fim)');

// GG: preguiça pendurada jogando pedras na faixa do jogador por 8s
assert(game.includes("gg:           { name:'GG', coins:1, help:false, dur:8") &&
  game.includes("desc:'preguiça pendurada joga pedras na sua faixa por 8s'"),
  'GG 1 moeda atrapalha, ocupa o slot por 8s, descrição da preguiça');
assert(game.includes("case 'gg': startSloth(item);") &&
  game.includes('function startSloth(person)') &&
  game.includes('state.sloth = 8; state.slothPerson = person;'),
  'presente dispara a preguiça com a pessoa que mandou');
assert(game.includes('function drawSlothTag') &&
  game.includes("'tá jogando pedras na sua faixa! 🦥'") &&
  game.includes('Object.assign(slothParts, makeNameTag(4.55))'),
  'plaquinha com nome e fotinha em círculo junto da preguiça');
assert(game.includes('preguiça pendurada num galho na beira esquerda da pista') &&
  game.includes('slothParts.throwArm') && game.includes('slothParts.heldRock'),
  'preguiça pendurada no galho, braço de arremesso com pedra na mão');
assert(game.includes('function throwSlothRock()') &&
  game.includes('const lane = state.lane; // mira a faixa em que ele estiver AGORA') &&
  game.includes("spawnObstacle('sloth_rock', lane, z)"),
  'cada pedra mira a faixa atual do jogador');
assert(game.includes('slothAnim.nextThrow += 0.95') &&
  game.includes('at < 7.55'),
  'pedras uma por vez durante os 8s (combo conta um por um na fila)');
assert(game.includes("type === 'sloth_rock'") &&
  game.includes('o.userData.flying') &&
  game.includes('sfx.rockLand()'),
  'pedra voa em arco, pousa virando obstáculo com baque');
assert(game.includes('function updateSloth(dt, t)') &&
  game.includes('updateSloth(dt, t);') &&
  game.includes("'sloth','lava','bow'"),
  'preguiça anima no loop e o relógio dela anda com os timers');
assert(game.includes('if (state.sloth <= 0 && state.slothPerson) cancelSloth();') &&
  game.includes('function cancelSloth(removeRocks)') &&
  game.includes('cancelSloth(true)'),
  'acabou os 8s ela some; limpa em nova corrida/corgi/fim');
assert(game.includes("toast('🦥 A preguiça de ' + person.from + ' tá jogando pedras na sua faixa!'"),
  'aviso no quadradinho fosco com o nome de quem mandou');
assert(game.includes('sloth:() =>') && game.includes('throwRock:() =>'),
  'sons da preguiça e da pedra cortando o ar');

assert(!game.includes('dino persegue e faz tropeçar') &&
  !game.includes('dino morde de vez em quando') &&
  !game.includes("toast('🦖 O dino tá atrás de você!')"),
  'efeito antigo do dino (perseguir atrás e morder) saiu de vez');

// fogos de artifício: explosão na frente empurra 500m pra trás
assert(game.includes("fireworks:    { name:'Fogos de Artifício', coins:5, help:false, dur:2") &&
  game.includes("desc:'explosão de fogos te empurra 500m pra trás'") &&
  game.includes('weight:15'),
  'fogos 5 moedas, atrapalha, vilão leve, descrição dos 500m');
assert(game.includes("case 'fireworks': startFireworks(item);") &&
  game.includes('function startFireworks(item)') &&
  game.includes('state.pushback += 500'),
  'presente dispara os fogos e agenda o empurrão de 500m');
assert(game.includes('state.distance = Math.max(0, state.distance - step)') &&
  game.includes('if (state.distance <= 0) state.pushback = 0;'),
  'distância diminui animado sem ficar negativa (para na largada)');
assert(game.includes('function spawnFireworkBurst') &&
  game.includes('THREE.AdditiveBlending') &&
  game.includes('function updateFireworks(dt)') &&
  game.includes('updateFireworks(dt);'),
  'explosões coloridas de partículas na frente do corredor');
assert(game.includes('fireworks:() =>') && game.includes('explosão de fogos: estouro grave'),
  'som de explosão dos fogos');
assert(game.includes("toast(back >= 500") &&
  game.includes('Voltou 500m pra trás!') &&
  game.includes('Voltou até a largada!'),
  'aviso no quadradinho fosco com o nome de quem mandou');
assert(game.includes('fireworkPush * 0.85') &&
  game.includes('state.stumble = Math.max(state.stumble, 0.9)'),
  'corredor tropeça e é jogado pra trás com a explosão');
assert(serverSrc.includes("{ key: 'fireworks'") &&
  serverSrc.includes("'fogos de artificio'") &&
  serverSrc.includes("fireworks: 'Fogos de Artifício'") &&
  serverSrc.includes('fireworks: 5'),
  'servidor mapeia fireworks/fogos de artificio, demo de 5 moedas');
assert(game.includes('function cancelFireworks()'),
  'fogos limpam em nova corrida, corgi e fim de jogo');

// curtidas: a cada 100 a torcida levanta a plaquinha e ele fica rapidão
assert(game.includes('const LIKE_GOAL = 100') &&
  game.includes('likes:0, cheer:0, cheerQueue:0'),
  'meta de 100 curtidas no estado, sem ocupar slot de presente');
assert(game.includes("else if (data.type === 'like') receiveLikes(data);") &&
  serverSrc.includes("broadcast({ type: 'like', from: userNameOf(data), count:"),
  'servidor repassa like com count e o jogo escuta');
assert(game.includes('function receiveLikes(ev)') &&
  game.includes('while (state.likes >= LIKE_GOAL)') &&
  game.includes('state.likes -= LIKE_GOAL'),
  'barrinha zera e repete a cada meta (meta dupla conta)');
assert(html.includes('id="likes-fill"') && html.includes('id="likes-count">0/100') &&
  css.includes('#likes{') && css.includes('#likes-fill{'),
  'barrinha de curtidas visível na tela (❤️ 0/100)');
assert(game.includes("hudSet('likesC', els['likes-count'], state.likes + '/' + LIKE_GOAL)"),
  'contador da barrinha atualiza (ex.: 37/100)');
assert(game.includes('function startCheer()') &&
  game.includes('state.boost = Math.max(state.boost, 5)') &&
  game.includes('rapidão por 5s'),
  'bateu a meta: fôlego de velocidade por 5 segundos');
assert(game.includes("cx.fillText('VAI, TAHW!', 256, 128)") &&
  game.includes('function spawnCheerSign()') &&
  game.includes('updateCheerSigns(dt, move, t)'),
  'plaquinha VAI, TAHW! do torcedor na beira da pista');
assert(game.includes('cheer:() =>') && game.includes('torcida: grito da galera'),
  'som de torcida ao bater a meta');
assert(game.includes("toast('❤️ 100 curtidas! VAI, TAHW! Fôlego por 5s!'"),
  'aviso no quadradinho fosco ao bater a meta');
assert(game.includes('data-likes="1"') && game.includes('receiveLikes({ count: 100 })'),
  'botão de simular curtidas no painel de teste');
assert(game.includes('a cada 100 a torcida levanta a plaquinha VAI, TAHW!') &&
  html.includes('A cada 100 curtidas'),
  'listinha, regras e tela inicial explicam as curtidas');
assert(game.includes('function cancelCheerSigns()') &&
  game.includes('processCheerQueue(); // meta de curtidas guardada'),
  'plaquinha limpa em nova corrida/corgi/fim e meta guardada dispara depois');

// música do Tahw em loop baixinho + mata WebAudio bem baixinha por baixo
assert(game.includes("new Audio('audio/rios-de-ouro.mp3')") &&
  game.includes('musicEl.loop = true') &&
  game.includes('const MUSIC_VOL = 0.16'),
  'música Rios de Ouro em loop com volume baixo');
assert(fs.existsSync(path.join(root, 'public/audio/rios-de-ouro.mp3')),
  'arquivo da música existe em public/audio/');
assert(game.includes('function buildAmbient()') &&
  game.includes('function updateAmbient(dt)') &&
  game.includes('updateAmbient(dt); // música do Tahw + mata baixinha'),
  'ambiente da mata gerado por WebAudio e atualizado no loop');
assert(game.includes('function birdChirp()') && game.includes('passarinho: motivo curto'),
  'passarinhos cantando de vez em quando');
assert(game.includes("layer(1, 'bandpass', 760") && game.includes('riozinho correndo') &&
  game.includes('vento nas folhas'),
  'riozinho e vento suaves em loop ao fundo');
assert(game.includes('sem tamborzinho: quem marca o ritmo agora é a música'),
  'tamborzinho saiu pra não brigar com a música');
assert(game.includes("state.zone === 'mata' ? 1350 : 5200") &&
  game.includes('mata fechada = som abafado/fechado'),
  'na mata fechada o filtro fecha (abafado); na estrada abre');
assert(game.includes('function stopAmbient()') &&
  game.includes('stopAmbient(); // tela de fim: o ambiente para') &&
  game.includes('if (!state.sound) stopAmbient()'),
  'ambiente para na tela de fim e respeita o botão Som: sim/não');
assert(game.includes('ducked ? 0.1 : 0.32'),
  'mata bem baixinha por baixo da música e abaixa no resgate/bote/nave');

// pause: botão no canto, P/Esc, Start do controle; tudo congela e
// presente que chega no pause entra na fila, só dispara ao despausar
assert(html.includes('id="pause-btn"') && html.includes('id="pause-screen"') &&
  html.includes('PAUSADO') && html.includes('id="resume-btn"') &&
  html.includes('CONTINUAR'), 'botão de pause + tela PAUSADO com continuar');
assert(css.includes('#pause-btn{') && css.includes('bottom:') &&
  css.includes('body.paused #gift-ticker-track{animation-play-state:paused}'),
  'botão de pause discreto no canto; listinha congela no pause');
assert(game.includes('paused:false') && game.includes('function setPaused(on)') &&
  game.includes('function togglePause()') && game.includes('function syncPauseUI()'),
  'estado e funções do pause');
assert(game.includes("e.key === 'p'") && game.includes("e.key === 'Escape'"),
  'tecla P/Esc pausa e continua');
assert(game.includes("edge('start', pressed(9)") &&
  game.includes('if (state.running) togglePause(); else startRun();'),
  'botão Start do controle pausa/continuam (e começa fora da corrida)');
assert(game.includes("els['pause-btn'].addEventListener('click', () => setPaused(true))") &&
  game.includes("els['resume-btn'].addEventListener('click', () => setPaused(false))"),
  'botão ⏸ pausa e CONTINUAR despausa');
assert(game.includes('if (state.paused) {') &&
  game.includes('tudo congelado: só redesenha o mesmo quadro'),
  'tick congela corrida/efeitos/relógios no pause');
assert(game.includes('!state.paused && state.sound && AC') &&
  game.includes('musicEl.pause(); // música congela onde tá'),
  'música e ambiente congelam no pause');
assert(game.includes('function freezeMessageTimers()') &&
  game.includes('function resumeMessageTimers()') &&
  game.includes('scheduleBannerHide(BANNER_MS)') &&
  game.includes('scheduleToastHide(next.ms)'),
  'relógios das mensagens (banner/aviso) congelam no pause');
assert(game.includes('!state.running || state.paused || state.rescue > 0') &&
  game.includes('const willWait = !state.running || state.paused ||'),
  'presente no pause entra na fila e só dispara ao despausar');
assert(game.includes('!state.paused && state.macaw <= 0') &&
  game.includes('!state.paused && state.rescue <= 0'),
  'compartilhar/curtidas no pause esperam na fila');
assert(game.includes("state.queue.findIndex((q) => q.key === 'heart_me')") &&
  game.includes('Heart Me que chegou no pause salva na hora ao despausar'),
  'Heart Me guardado no pause salva ao despausar no resgate');
assert(game.includes('processQueue(); processMacawQueue(); processCheerQueue();'),
  'despausar dispara as filas guardadas');
assert(game.includes('visibilitychange') && game.includes('trocou de app: pausa sozinho'),
  'trocou de app/aba: pausa sozinho');
assert(game.includes('state.paused = false; syncPauseUI();'),
  'começar/terminar corrida limpa o pause e o botão');

// performance pra transmissão: 30 FPS constantes, pixel ratio 1.5,
// sombra PCF comum, menos partículas e loop sem alocação por quadro
assert(game.includes('const TARGET_FPS = 30') &&
  game.includes('const FRAME_MS = 1000 / TARGET_FPS') &&
  game.includes('now - clock.last < FRAME_MS - 1'),
  'teto de 30 FPS: quadro constante pro encoder da live');
assert(game.includes('Math.min(window.devicePixelRatio || 1, 1.5)'),
  'pixel ratio no máximo 1.5');
assert(game.includes('THREE.PCFShadowMap') && !game.includes('PCFSoftShadowMap'),
  'sombra PCF comum, sem a soft cara por pixel');
assert(game.includes('const n = 60; // faísca um pouquinho maior') &&
  game.includes('const vel = new Float32Array(n * 3)'),
  'fogos com menos partículas e velocidade em array, sem objeto por faísca');
assert(game.includes('const matCache = new Map(), geoCache = new Map()') &&
  game.includes('function sharedGeo'),
  'materiais/geometrias das primitivas compartilhados entre spawns');
assert(game.includes('mesh.userData.bentCurve') &&
  game.includes('Math.abs(mesh.userData.bentCurve - state.curve) < 0.0004'),
  'chão/estrada só dobram de novo quando a curva muda');
assert(game.includes('const hudCache = {}') && game.includes('function hudSet'),
  'HUD só escreve no DOM quando o valor muda');
assert(!game.includes('state.active = state.active.filter') &&
  game.includes('compacta no lugar, sem array novo por quadro'),
  'efeitos ativos expiram sem array novo por quadro');
assert(game.includes('arrowGoal') && game.includes('arrowDir.subVectors') &&
  !game.includes('const goal = new THREE.Vector3'),
  'flecha reaproveita vetores, sem Vector3 novo por quadro');
assert(game.includes('ROAD_TINT[state.zone]') &&
  !game.includes('roadMat.color.lerp(new THREE.Color'),
  'blendZone sem Color novo por quadro');

// visual mais vivo sem pesar: céu em degradê, vegetação balançando,
// poeira/folhas e passarinhos — mantendo o teto de 30 FPS
assert(game.includes('TEX.sky') && game.includes('céu em degradê atrás de tudo'),
  'céu em degradê com sol atrás do horizonte');
assert(game.includes('ACESFilmicToneMapping') && game.includes('toneMappingExposure = 1.09'),
  'cor mais viva com exposição ajustada');
assert(game.includes('swayParts') && game.includes('vegetação viva: copa balança com o vento'),
  'copas das árvores balançam com o vento da corrida');
assert(game.includes('function buildSkyLife') && game.includes('function updateSkyLife') &&
  game.includes('new THREE.Points('),
  'poeira/folhinhas no ar num Points só, reaproveitado');
assert(game.includes('skyBirds') && game.includes('passarinhos longe cruzando o céu'),
  'passarinhos cruzando o céu ao longe');
assert(game.includes('updateSkyLife(dt, move, t)'),
  'vida no ar atualiza no loop, sem alocar por quadro');
// diorama fofo da referência: flores/tufos nas bordas, bambuzal, placa,
// luz suave de manhã e desfoque de fundo barato (sem pós-processamento)
assert(game.includes('TEX.flowerBed') && game.includes('TEX.grassTuft') &&
  game.includes('edgeDecor') && game.includes('TEX.flowerBed.offset.y'),
  'canteiros de flores e tufos de grama fofa nas bordas, rolando com o cenário');
assert(game.includes('function makeBamboo') && game.includes('TEX.bamboo') &&
  game.includes('sceneryCount % 7'),
  'bambuzal ocasional na beira da pista');
assert(game.includes('function makeSign') && game.includes('TEX.sign') &&
  game.includes('sceneryCount % 9'),
  'placa de madeira ocasional na beira da pista');
assert(game.includes('luz suave de manhã') && game.includes('0xffdfae'),
  'luz suave e quente de manhã');
assert(game.includes('desfoque de fundo barato') &&
  game.includes('new THREE.Fog(0xcdeef2, 26, 92)'),
  'fundo desfocado com névoa clarinha, pista/personagem nítidos');
assert(css.includes('profundidade de campo barata') && css.includes('blur(26px)') &&
  css.includes('#vignette::before'),
  'flores desfocadas nos cantos via CSS, sem pós-processamento');

const PORT = 3457;
const child = spawn('node', ['server.js'], {
  cwd: root,
  env: { ...process.env, PORT: String(PORT), DISABLE_TIKTOK_CONNECT: '1' },
  stdio: ['ignore', 'pipe', 'pipe']
});
let out = '';
child.stdout.on('data', (d) => { out += d; });
child.stderr.on('data', (d) => { out += d; });

async function main() {
  const base = 'http://127.0.0.1:' + PORT;
  let health = null;
  for (let i = 0; i < 40 && !health; i++) {
    try { const r = await fetch(base + '/health'); if (r.ok) health = await r.json(); } catch (e) {}
    if (!health) await new Promise((r) => setTimeout(r, 250));
  }
  assert(health && health.ok, '/health responde');
  assert(!JSON.stringify(health).includes('eutahw'), '/health não expõe a conta');
  assert('lastEventSecondsAgo' in health && health.lastEventSecondsAgo === null,
    '/health traz lastEventSecondsAgo (null sem evento, modo teste)');
  assert(health.status.state !== 'online', 'modo teste não finge AO VIVO');

  const page = await (await fetch(base + '/')).text();
  assert(page.includes('Corrida na Aldeia'), 'página do jogo');
  const js = await (await fetch(base + '/game.js')).text();
  assert(js.includes('GIFTS'), 'game.js servido');
  const img = await fetch(base + '/img/personagem.png');
  assert(img.ok && (img.headers.get('content-type') || '').includes('png'), 'personagem.png servido');

  const demo = await (await fetch(base + '/api/demo', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gift: 'galaxy', from: 'Teste' })
  })).json();
  assert(demo.ok && demo.event.giftKey === 'galaxy', 'demo de presente');
  const demoShare = await (await fetch(base + '/api/demo', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ share: true, from: 'Teste' })
  })).json();
  assert(demoShare.ok && demoShare.event.type === 'share' &&
    demoShare.event.from === 'Teste', 'demo de compartilhar (arara)');
  const demoFireworks = await (await fetch(base + '/api/demo', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gift: 'Fireworks', from: 'Teste' })
  })).json();
  assert(demoFireworks.ok && demoFireworks.event.giftKey === 'fireworks' &&
    demoFireworks.event.diamonds === 5, 'demo de fogos pelo nome em inglês, 5 moedas');
  const demoHood = await (await fetch(base + '/api/demo', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gift: 'Capuz do Bem', from: 'Teste' })
  })).json();
  assert(demoHood.ok && demoHood.event.giftKey === 'hood' &&
    demoHood.event.diamonds === 10, 'demo do capuz do bem pelo nome, 10 moedas');
  assert(!out.includes('@eutahw'), 'log não expõe a conta');
  console.log('smoke ok: servidor, página, imagem, demo e privacidade');
}
main().then(() => { child.kill(); process.exit(0); })
  .catch((err) => { console.error(err); child.kill(); process.exit(1); });
