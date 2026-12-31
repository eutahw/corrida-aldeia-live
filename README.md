# Corrida na Aldeia — jogo da live

Runner 3D leve estilo Subway Surfers, versão indígena: o personagem corre
pela trilha da aldeia, desvia de troncos, pedras, galhos e lama, coleta
mangas e bate o próprio recorde. A galera da live manda presentes que
ajudam ou atrapalham.

## Como é o jogo

- **3 faixas**: deslizar pros lados troca de faixa, pra cima pula, pra
  baixo abaixa. Teclado (setas/WASD) e controle Bluetooth estilo
  PlayStation também funcionam (analógico/D-pad, X azul pula, quadrado
  rosa abre o painel de teste — sem guia de controles na tela).
- **Pause**: botão **⏸ discreto no canto inferior direito**, tecla
  **P/Esc** ou botão **Start do controle** pausam e continuam (X azul
  e Espaço/Enter também continuam). Pausado, a tela mostra **PAUSADO**
  com botão **▶ CONTINUAR** e **tudo congela**: corrida, efeitos,
  relógios (inclusive resgate e mensagens) e a música/ambiente.
  Presente, compartilhar e curtidas que chegarem no pause **entram na
  fila e só disparam depois de despausar** (Heart Me guardado salva ao
  despausar se a janela de resgate estiver aberta). Trocou de app/aba,
  o jogo pausa sozinho.
- **Cenário alterna**: trechos de **estrada de terra da aldeia** (ocas,
  céu aberto) e trechos de **mata fechada** (trilha entre árvores,
  neblina e luz mais escura), trocando a cada ~260 m.
- **Obstáculos da mata**: tronco e cerca (pular), pedra (pular/desviar),
  galho baixo (abaixar), poça de lama (escorrega e freia).
- **3 vidas + janela de resgate**: tropeçou, perde uma. Acabaram as
  vidas, o jogo **não acaba na hora**: abre uma janela de **10 segundos**
  com contagem na tela ("Manda um Heart Me pra salvar!") e a onça
  segurando ele. Se alguém mandar **Heart Me** nesse tempo, ele ganha
  vida extra, a onça recua e a corrida continua de onde parou. Se
  ninguém mandar, a onça pega e aí sim fim de jogo.
- **A onça persegue**: igual o guarda do Subway Surfers — na largada ela
  está **deitada dormindo do ladinho da pista**, o corredor chega, **dá
  um tapa nela** (braço animado, som de tapa), ela acorda assustada
  rugindo e sai correndo atrás dele por uns segundos antes de ficar pra
  trás (animação curta, sem frase na tela e sem travar o jogo); a cada tropeço (perda de vida) ela volta a encostar,
  ameaçadora; tropeçar de novo com ela ainda colada, ou acabar as vidas,
  e ela alcança — bote final e fim de jogo com ela na tela. Modelo 3D de
  primitivas com textura de rosetas desenhada em canvas, galopando e
  inclinando nas curvas junto com o corredor.
- **Distância, tempo e recorde**: cronômetro e metros/km na tela,
  recorde salvo no aparelho, mangas coletadas no caminho.
- **Curvas na estrada**: a pista faz curvas suaves pra esquerda e pra
  direita durante a corrida (o mundo dobra, o personagem e a câmera
  inclinam pra dentro da curva), sem mudar as 3 faixas nem as colisões.
- **Velocidade acelera de verdade com a distância**: começa tranquilo
  (~12,5), ~17 aos 500 m, ~20 em 1 km, ~26 em 2 km, ~32 em 3,5 km e
  teto de 42 bem longe — rápido e tenso, mas ainda dá pra desviar
  (espaçamento dos obstáculos é em metros e a troca de faixa acelera
  junto). O campo de visão abre com a velocidade pra dar a sensação.
- **Visual mais vivo, estilo diorama fofo** (referência que o Tahw
  mandou): **luz suave de manhã** (sol quentinho, céu pastel em
  degradê com sol e clarão no horizonte, exposição ACES sem estourar),
  **canteiros de flores rosas/amarelas nas bordas da pista** e
  **tufos de grama fofa** logo atrás (4 faixas longas desenhadas em
  canvas que rolam com o cenário e dobram nas curvas — flores sem
  centenas de objetos), **bambuzais ocasionais** e **placas de
  madeira** com florzinha/grafismo na beira, **copas balançando com
  o vento**, frutinhas/flores nas copas, **poeira e folhinhas** no ar
  (um `Points` só) e **passarinhos** ao longe. **Profundidade de
  campo barata**: névoa clarinha desfaz montanhas/mata distante e um
  véu com **flores rosas desfocadas nos cantos** da tela (CSS, sem
  pós-processamento) — fundo desfocado, pista e personagem nítidos.
  Tudo leve, mantendo o **teto de 30 FPS** da transmissão. Na mata
  fechada o céu e a luz escurecem junto, como antes.
- **Texturas desenhadas por código** (canvas, sem arquivo pesado):
  estrada de terra com trilhas, pedrinhas e rachaduras; grama com
  fiozinhos e florzinhas; casca e anéis nos troncos; pedra com musgo;
  folhas e frutinhas nas árvores; palha e grafismo nas ocas; luz do
  sol e sombras suaves.
- **Nuvens em parallax**: vêm contra o jogador acompanhando o cenário,
  em três camadas — longe passam devagar, perto passam rápido por cima
  e dos lados, dando dimensão de movimento. Entram e saem com fade e
  reciclam lá no fundo (14 planos com a mesma textura, sem pesar); na
  mata fechada elas escurecem junto com o céu.
- **Música ambiente do Tahw** ("Rios de Ouro", arquivo que ele mandou,
  em `public/audio/rios-de-ouro.mp3`, otimizado pra ~128 kbps): toca
  **em loop durante a corrida com volume bem baixo**, pra não
  atrapalhar os sons dos presentes nem a live, com **fade in/out**
  suave. Por baixo dela fica o **som da mata bem baixinho** (gerado
  por WebAudio): **passarinhos cantando de vez em quando** e
  **riozinho/vento nas folhas** — o tamborzinho saiu pra não brigar
  com a música. Na **mata fechada** a mata fica **abafada** (filtro
  lowpass); na **estrada da aldeia** abre de novo. Respeita o botão
  **Som: sim/não**, destrava no primeiro toque, abaixa na janela de
  resgate/bote da onça/nave do corgi e **para com fade na tela de
  fim**.
- **Performance pra transmissão**: o jogo roda com **teto de 30 FPS**
  (quadro constante pro encoder da live, mesmo em tela de 60/90/120 Hz),
  **pixel ratio no máximo 1.5**, sombra **PCF comum** (não a "soft",
  bem mais cara por pixel) e fogos com **menos partículas** um
  pouquinho maiores (mesmo brilho). Materiais/geometrias das
  primitivas são **compartilhados** entre spawns, o chão só dobra de
  novo quando a curva muda, o HUD só escreve no DOM quando o valor
  muda e o loop não aloca objeto/array novo por quadro — tudo pra
  acabar com as travadinhas pro público sem mudar o visual.
- **Horizonte fechado**: cordilheira de **montanhas lá ao fundo** (dois
  planos desenhados em canvas, cristas azuladas com névoa pintada) +
  faixa de mata em silhueta fechando o fundo da pista + fileiras de
  **árvores distantes fictícias 2D** (billboards com textura em canvas,
  espelhados e reciclando em parallax) dos dois lados, entre as árvores
  3D de perto e as montanhas. Poucos planos com textura compartilhada,
  sem pesar no celular; nas curvas o horizonte acompanha (montanha
  quase nada, mata de perto dobra mais) e na mata fechada tudo escurece
  junto com o céu.

## Personagem (imagem substituível)

O personagem é a imagem **`public/img/personagem.png`** (a arte de
costas que o Tahw mandou), exibida **maior e mais encorpada** (mais
presença na tela, sem tampar a pista — as faixas ficam a 2,2 de
distância). O jogo recorta a arte em partes por máscara
(corpo, braços e pernas) e anima a corrida de verdade: **braços e
pernas na mesma frequência da passada** (a frequência sobe com a
velocidade), braço em oposição à perna do mesmo lado, abrindo de leve
pro lado e encolhendo quando vem pra frente (cotovelo dobrando),
tronco girando contra o quadril a cada passada e corpo quicando no
ritmo — com pose de deslize, tropeço e montaria. **No pulo ele dá um mortal completo no ar**, girando e alternando as artes que o Tahw mandou (costas → lado → frente → lado, em `img/personagem.png`, `img/personagem_lado.png` e `img/personagem_frente.png`), pousando de pé pra continuar correndo. Pra trocar pela arte nova, é só substituir
esse arquivo mantendo o nome e proporções parecidas (PNG com fundo
transparente funciona melhor).

## Presentes da live

Mesmo sistema do jogo de pesca: **máx. 3 efeitos ativos**, fila visível,
combo conta **um por um** (cada um só começa quando o anterior acaba),
presente guardado continua na próxima corrida e tela de fim com
**herói x vilão** (top 5 de quem ajudou e de quem atrapalhou). A
mensagem do presente (disparando ou na fila) aparece num quadradinho
de vidro fosco **encostado na borda direita da tela, fora da pista de
corrida** (não tampa o corredor no centro nem o macaco da rosa, que
fica na esquerda), com fundo translúcido
e desfocado, fotinha circular e nome de quem mandou por cima. Tem fila
de exibição: cada mensagem fica 5 segundos e a próxima só entra depois,
em sequência, sem sobrepor nem apagar a anterior. Os avisos do jogo
(tropeçou, escorregou na lama, curva, marco de velocidade...) usam o
mesmo quadradinho fosco na borda direita, também um de cada vez em
fila, e descem pra baixo do banner de presente quando os dois
aparecem juntos.

**Ajudam:** Bengala Doce (escudo 7s) · Perfume
(fôlego/velocidade) · Capivara (**ele monta na capivara por 10s**:
galopando com ele em cima, ela derruba tudo na faixa e protege do
tropeço) · Heart Me (lontra traz vida extra + ímã de mangas por 5s;
na janela de resgate de 10s, salva a corrida).

**Atrapalham:** GG (1 moeda: **uma preguiça aparece pendurada num galho
na beira da pista, com plaquinha do nome e fotinha de quem mandou, e
por 8s joga pedras mirando a faixa em que o jogador estiver** — a
pedra voa em arco e vira obstáculo ao pousar: encostar tropeça, então
tem que trocar de faixa ou pular) · Rosa (o macaco aparece pendurado no cipó do lado esquerdo da pista — a notificação do presente fica à direita — e joga cascas de banana na pista, uma por uma) · Amo você (pista
escorregadia por 5s) · Mãos fazendo coração (**câmera em primeira pessoa por 11s**: visão pelos olhos do corredor, braços balançando e pontas do cocar azul nas bordas da tela, transição suave entrando e saindo; troca de faixa, pulo e deslize continuam funcionando) · Fogos de Artifício (5 moedas: **explosão de fogos
coloridos na frente do corredor empurra ele 500 metros pra trás** — a
distância diminui animado, sem passar da largada; combo conta um por
um, cada um volta mais 500m) · Mini
Dino (**o dinossauro aparece com plaquinha do nome e fotinha de quem
mandou, passa correndo pelo corredor e fica na frente dele por 10s
caçando e comendo as mangas da pista**, mastigando — as que ele come o
corredor perde; depois acelera e some) · Capuz do Bem (10 moedas: **o chão vira lava por 9s** — a pista borbulha e ele tem que ir **pulando de pedra comprida em pedra comprida** nas faixas pra não queimar; pisar na lava perde vida, respeitando escudo da bengala, capivara montada e voo da arara) · Donut (lama na pista) · Chapéu e
Bigode (furacão empurra de faixa) · Super GG (arco e flecha: toque pra
acertar obstáculos) · Coqueiro (terremoto: a tela treme por 15s, difícil de desviar) · Corgi (a nave
levanta o corredor, leva ele de volta e solta na largada: distância,
tempo, mangas e vidas recomeçam do zero, com a onça atrás de novo) ·
Galáxia (noite escura).

**Compartilhar a live = arara azul:** quem compartilha chama uma
**arara azul com vermelho e verde** (modelo 3D leve de primitivas,
asas batendo, rabo longo, bico curvo), com **plaquinha do nome e
fotinha em círculo** de quem compartilhou. Ela entra voando, puxa o
corredor pra cima e ele **voa por uns 7 segundos pegando mangas no
céu** (trilha de mangas na altura do voo, troca de faixa continua
valendo), **invencível** — os obstáculos passam embaixo. Depois desce
suave e a corrida continua sem perder distância nem tempo.
Compartilhou de novo voando (ou fora da corrida): entra na **fila**
(no máximo **3 araras esperando**) e a próxima só vem quando o voo
anterior acaba. **Trava anti-spam:** a mesma pessoa só chama arara
**1 vez a cada 2 minutos** — compartilhar de novo nesse tempo é
ignorado, sem mensagem repetida e sem renovar o tempo; pessoas
diferentes continuam valendo normal, e fila cheia também ignora sem
gastar o cooldown da pessoa. A mensagem aparece
no mesmo quadradinho fosco ("fulano compartilhou a live!"), quem
compartilha pontua como herói, e tem botão **Compartilhar** no painel
de teste escondido pra testar sem live. O servidor repassa o evento
`share` do TikTok com nome, avatar e uniqueId de quem compartilhou.

**Curtidas da live = torcida:** barrinha ❤️ visível na tela enchendo
até **100** (ex.: 37/100). Bateu a meta, um torcedor levanta a
plaquinha **"VAI, TAHW!"** na beira da pista, com som de torcida, e o
corredor fica **rapidão (fôlego) por 5 segundos** — sem ocupar nenhum
dos 3 slots de presente. A barrinha zera e repete a cada 100; meta
batida fora da corrida espera e dispara na próxima. Tem botão
**Curtidas +100** no painel de teste escondido. O servidor repassa o
evento `like` do TikTok com a contagem.

**Caos da Mata:** medidor enche 3% por presente; em 100%, invasão de
jacarés, depois onças pintadas, depois jiboias **atravessando a pista
de um lado pro outro** como obstáculos móveis nas faixas — encostar
tropeça (escudo da bengala, capivara montada e invencibilidade
protegem; dá pra pular por cima ou trocar de faixa). Entram um de cada
vez, espaçados e alternando o lado, sempre deixando caminho pra
desviar.

## Segurança

Na tela só aparece **AO VIVO** quando chega evento de verdade da sala
(chat, presente, espectadores...) — abrir o socket não basta, senão uma
conexão zumbi finge que está ao vivo sem presente ativar. Sem evento em
30s após conectar, ou silêncio de 90s já conectado, o servidor reconecta
sozinho; digitar o mesmo @ de novo também força reconexão limpa. Nunca
aparece o @ da conta nem a sala, e o `/health` só diz há quantos segundos
foi o último evento (`lastEventSecondsAgo`). O campo de trocar a conta limpa depois de usar, e os botões
rápidos são só "Conta principal" e "Conta de teste".

## Rodar localmente

```bash
npm install
npm start          # http://localhost:3000
npm test           # smoke test (não conecta no TikTok)
```

Painel de teste escondido: segurar o canto superior esquerdo por ~1,2s
(ou quadrado rosa no controle) pra disparar presentes de mentira.

Variáveis: `PORT`, `TIKTOK_USERNAME` (conta inicial),
`SIGN_API_KEY` (opcional, Euler Stream),
`DISABLE_TIKTOK_CONNECT=1` (modo teste, sem live).

## Deploy (quando for a hora)

Mesmo caminho do jogo de pesca: repositório no GitHub + Web Service
gratuito no Render (`render.yaml` pronto, plano free, sem cartão).
Servidor free dorme parado: abrir o link uns minutos antes da live.
