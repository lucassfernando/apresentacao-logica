/* =========================================================
   Missão Água — joguinho para apresentar lógica de programação
   ========================================================= */
(() => {
  'use strict';

  // ---------- Constantes ----------
  const W = 960, H = 540, FLOOR = 440;
  const SPEED = 280;               // px por segundo
  const MINX = 60, MAXX = 900;
  const $ = (s) => document.querySelector(s);

  // ---------- Elementos ----------
  const svg = $('#game');
  const scenesLayer = $('#scenes');
  const robot = $('#robot'), rFlip = $('#rFlip'), rBody = $('#rBody');
  const legL = $('#legL'), legR = $('#legR'), armF = $('#armF'), armB = $('#armB');
  const rEyes = $('#rEyes'), rMouth = $('#rMouth');
  const bubble = $('#bubble'), tip = $('#tip'), banner = $('#banner'), fadeEl = $('#fade');

  // ---------- Estado ----------
  const state = {
    scene: 'quarto', x: 220, y: 0, scale: 1, opacity: 1, facing: 1,
    target: null, onArrive: null, walkT: 0,
    busy: true, started: false, won: false,
    voltas: 0, acoes: 0, t0: 0, tEnd: 0,
    keys: { left: false, right: false },
    near: null, triedQuarto: false, triedSala: false,
  };

  // =========================================================
  //  DESENHO DOS CENÁRIOS (SVG gerado por funções)
  // =========================================================
  function padlock(cx, cy) {
    return `<g transform="translate(${cx},${cy})">
      <path d="M-7 0v-6a7 7 0 0 1 14 0v6" fill="none" stroke="#9e9e9e" stroke-width="3.5"/>
      <rect x="-11" y="-1" width="22" height="17" rx="4" fill="#ffb300" stroke="#8d6e00" stroke-width="1.5"/>
      <circle cy="6" r="2.6" fill="#5d4037"/><rect x="-1" y="7" width="2" height="5" fill="#5d4037"/>
    </g>`;
  }

  function door({ id, x, y = 210, w = 110, h = 230, color = '#a1887f', inside = '#1b1b2f', lock = false, plate = null, hs = true, open = false }) {
    const plateSvg = plate ? `
      <g transform="translate(${w / 2},-44)">
        <line x1="-40" y1="-20" x2="0" y2="-44" stroke="#5d4037" stroke-width="2"/>
        <line x1="40" y1="-20" x2="0" y2="-44" stroke="#5d4037" stroke-width="2"/>
        <circle cy="-44" r="3" fill="#8d6e63"/>
        <rect x="-66" y="-21" width="132" height="40" rx="9" fill="#3e2723" stroke="#ffca28" stroke-width="3"/>
        <text y="7" text-anchor="middle" class="plate">${plate}</text>
      </g>` : '';
    return `<g transform="translate(${x},${y})">
      ${plateSvg}
      <g id="${id}" class="${hs ? 'hs ' : ''}door${open ? ' open' : ''}" ${hs ? `data-hs="${id}"` : ''}>
        <rect x="-9" y="-9" width="${w + 18}" height="${h + 9}" rx="4" fill="#5d4037"/>
        <rect x="0" y="0" width="${w}" height="${h}" fill="${inside}"/>
        <rect x="0" y="${h - 30}" width="${w}" height="30" fill="rgba(0,0,0,.25)"/>
        <g class="door-panel">
          <rect width="${w}" height="${h}" fill="${color}" stroke="#4e342e" stroke-width="2"/>
          <rect x="14" y="16" width="${w - 28}" height="${h * 0.36}" rx="5" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/>
          <rect x="14" y="${h * 0.48}" width="${w - 28}" height="${h * 0.44}" rx="5" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/>
          <circle cx="${w - 16}" cy="${h * 0.47}" r="6.5" fill="#ffca28" stroke="#c49000" stroke-width="2"/>
          ${lock ? padlock(w - 16, h * 0.47 + 26) : ''}
        </g>
      </g>
    </g>`;
  }

  function janela({ id, x, y, w, h, open = false, hs = true, curtain = null }) {
    const hw = w / 2;
    const curt = curtain ? `
      <path d="M-26 -14 H${hw * 0.55} Q${hw * 0.15} ${h * 0.45} ${hw * 0.35} ${h + 14} H-26Z" fill="${curtain}" opacity=".95"/>
      <path d="M${w + 26} -14 H${w - hw * 0.55} Q${w - hw * 0.15} ${h * 0.45} ${w - hw * 0.35} ${h + 14} H${w + 26}Z" fill="${curtain}" opacity=".95"/>
      <rect x="-34" y="-22" width="${w + 68}" height="8" rx="4" fill="#6d4c41"/>` : '';
    return `<g transform="translate(${x},${y})">
      <g id="${id}" class="${hs ? 'hs ' : ''}win${open ? ' open' : ''}" ${hs ? `data-hs="${id}"` : ''}>
        <rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" rx="6" fill="#fafafa" stroke="#90a4ae" stroke-width="2"/>
        <rect width="${w}" height="${h}" fill="url(#skyIn)"/>
        <circle cx="${w * 0.74}" cy="${h * 0.3}" r="${h * 0.12}" fill="#fff59d"/>
        <ellipse cx="${w * 0.3}" cy="${h * 0.28}" rx="${w * 0.14}" ry="${h * 0.06}" fill="#fff" opacity=".9"/>
        <rect y="${h * 0.76}" width="${w}" height="${h * 0.24}" fill="#81c784"/>
        <g class="pane pane-l">
          <rect width="${hw}" height="${h}" fill="rgba(225,245,254,.42)" stroke="#fafafa" stroke-width="6"/>
          <line x1="0" y1="${h / 2}" x2="${hw}" y2="${h / 2}" stroke="#fafafa" stroke-width="4"/>
          <path d="M10 ${h * 0.22} l18 -18" stroke="rgba(255,255,255,.85)" stroke-width="4" stroke-linecap="round"/>
        </g>
        <g class="pane pane-r">
          <rect x="${hw}" width="${hw}" height="${h}" fill="rgba(225,245,254,.42)" stroke="#fafafa" stroke-width="6"/>
          <line x1="${hw}" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="#fafafa" stroke-width="4"/>
        </g>
        <rect x="-22" y="${h + 6}" width="${w + 44}" height="12" rx="3" fill="#eceff1" stroke="#90a4ae"/>
      </g>
      ${curt}
    </g>`;
  }

  const SCENE_SVG = {
    quarto: `
      <rect width="960" height="440" fill="#b39ddb"/>
      <rect width="960" height="440" fill="url(#stripes)" opacity=".18"/>
      <rect y="424" width="960" height="16" fill="#7e57c2"/>
      <rect y="440" width="960" height="100" fill="url(#wood)"/>
      <!-- quadro -->
      <rect x="112" y="110" width="116" height="120" rx="6" fill="#ffd54f"/>
      <rect x="122" y="120" width="96" height="100" fill="#1a237e"/>
      <circle cx="170" cy="172" r="24" fill="#ff7043"/><ellipse cx="170" cy="172" rx="40" ry="8" fill="none" stroke="#ffcc80" stroke-width="3"/>
      <circle cx="140" cy="136" r="2" fill="#fff"/><circle cx="200" cy="140" r="2" fill="#fff"/><circle cx="205" cy="205" r="2" fill="#fff"/>
      <!-- cama -->
      <rect x="40" y="268" width="30" height="172" rx="6" fill="#8d5a3b"/>
      <rect x="40" y="370" width="252" height="44" rx="6" fill="#a0693f"/>
      <rect x="48" y="408" width="14" height="32" fill="#6d4128"/><rect x="272" y="408" width="14" height="32" fill="#6d4128"/>
      <rect x="54" y="338" width="234" height="40" rx="12" fill="#fff"/>
      <rect x="112" y="334" width="180" height="48" rx="12" fill="#ff8a80"/>
      <path d="M112 350 H292" stroke="#ff6e60" stroke-width="3"/>
      <ellipse cx="88" cy="338" rx="30" ry="14" fill="#fffde7"/>
      <!-- criado-mudo + abajur -->
      <rect x="306" y="372" width="64" height="68" rx="5" fill="#8d6e63"/>
      <rect x="314" y="392" width="48" height="4" fill="#6d4c41"/>
      <rect x="334" y="336" width="6" height="36" fill="#5d4037"/>
      <path d="M318 338 L356 338 L348 312 L326 312Z" fill="#ffcc80"/>
      <path d="M318 338 L356 338 L380 420 L294 420Z" fill="url(#lampGlow)"/>
      <!-- prateleira -->
      <rect x="548" y="214" width="110" height="8" rx="3" fill="#6d4c41"/>
      <rect x="556" y="180" width="14" height="34" fill="#ef5350"/><rect x="572" y="186" width="12" height="28" fill="#42a5f5"/><rect x="586" y="176" width="16" height="38" fill="#66bb6a"/>
      <circle cx="630" cy="200" r="13" fill="#ffca28"/>
      <ellipse cx="575" cy="488" rx="150" ry="24" fill="#7e57c2" opacity=".55"/>
      ${door({ id: 'portaQuarto', x: 420, color: '#a1887f', lock: true })}
      ${janela({ id: 'janelaQuarto', x: 690, y: 140, w: 160, h: 140, curtain: '#ff8a80' })}
    `,
    fora: `
      <rect width="960" height="440" fill="url(#skyOut)"/>
      <circle cx="880" cy="70" r="42" fill="#ffeb3b" opacity=".95"/>
      <g class="cloud"><ellipse cx="0" cy="60" rx="50" ry="18" fill="#fff"/><ellipse cx="30" cy="48" rx="34" ry="18" fill="#fff"/></g>
      <g class="cloud" style="animation-delay:-20s"><ellipse cx="0" cy="100" rx="44" ry="14" fill="#fff" opacity=".9"/><ellipse cx="-24" cy="92" rx="26" ry="14" fill="#fff" opacity=".9"/></g>
      <polygon points="-20,150 480,52 980,150" fill="#d84315"/>
      <polygon points="-20,150 480,52 980,150" fill="none" stroke="#bf360c" stroke-width="6"/>
      <rect x="-10" y="146" width="980" height="294" fill="url(#siding)"/>
      <rect x="262" y="146" width="10" height="294" fill="#f2ab5c"/>
      <text x="128" y="182" text-anchor="middle" font-family="Fredoka" font-size="14" fill="#a0522d" font-weight="600">quarto</text>
      ${janela({ id: 'janelaQuartoFora', x: 60, y: 196, w: 130, h: 104, open: true, hs: false })}
      <!-- placa SALA -->
      <rect x="397" y="150" width="76" height="30" rx="7" fill="#5d4037"/>
      <text x="435" y="171" text-anchor="middle" font-family="Fredoka" font-size="16" fill="#ffe082" font-weight="700">SALA</text>
      ${door({ id: 'portaSala', x: 380, color: '#8d6e63', lock: true })}
      ${janela({ id: 'janelaSala', x: 640, y: 180, w: 170, h: 140 })}
      <!-- arbustos -->
      <ellipse cx="300" cy="432" rx="46" ry="26" fill="#43a047"/><ellipse cx="335" cy="428" rx="30" ry="22" fill="#4caf50"/>
      <ellipse cx="570" cy="434" rx="44" ry="22" fill="#43a047"/>
      <ellipse cx="880" cy="430" rx="50" ry="28" fill="#43a047"/><ellipse cx="918" cy="424" rx="32" ry="24" fill="#4caf50"/>
      <circle cx="292" cy="420" r="5" fill="#ff4081"/><circle cx="320" cy="414" r="5" fill="#ffeb3b"/><circle cx="575" cy="424" r="5" fill="#ff4081"/>
      <rect y="440" width="960" height="22" fill="#bdbdbd"/>
      <rect y="462" width="960" height="78" fill="#7cb342"/>
      <path d="M0 470 H960" stroke="#8bc34a" stroke-width="6" stroke-dasharray="10 14"/>
    `,
    sala: `
      <rect width="960" height="440" fill="#ffe0b2"/>
      <rect width="960" height="440" fill="url(#dots)" opacity=".5"/>
      <rect y="424" width="960" height="16" fill="#e0a060"/>
      <rect y="440" width="960" height="100" fill="url(#woodDark)"/>
      <!-- sofá -->
      <rect x="22" y="330" width="176" height="56" rx="16" fill="#2bbbad"/>
      <rect x="22" y="368" width="176" height="56" rx="12" fill="#26a69a"/>
      <rect x="12" y="352" width="26" height="76" rx="10" fill="#00897b"/><rect x="182" y="352" width="26" height="76" rx="10" fill="#00897b"/>
      <rect x="48" y="346" width="58" height="30" rx="8" fill="#ffca28"/><rect x="116" y="346" width="58" height="30" rx="8" fill="#ff7043"/>
      <rect x="30" y="424" width="10" height="16" fill="#5d4037"/><rect x="180" y="424" width="10" height="16" fill="#5d4037"/>
      <!-- quadro e planta entre portas -->
      <rect x="388" y="196" width="94" height="72" rx="4" fill="#6d4c41"/><rect x="396" y="204" width="78" height="56" fill="#81d4fa"/>
      <path d="M396 260 L426 226 L446 246 L458 234 L474 260Z" fill="#66bb6a"/>
      <rect x="418" y="396" width="34" height="44" rx="4" fill="#d84315"/>
      <path d="M435 396 C420 360 400 360 405 340 M435 396 C440 350 450 345 462 338 M435 396 C434 370 430 350 436 330" stroke="#2e7d32" stroke-width="7" fill="none" stroke-linecap="round"/>
      <!-- luminária -->
      <rect x="704" y="300" width="6" height="140" fill="#455a64"/><rect x="690" y="434" width="34" height="6" rx="3" fill="#455a64"/>
      <path d="M684 304 L730 304 L720 270 L694 270Z" fill="#ffcc80"/>
      ${door({ id: 'portaA', x: 230, color: '#a1887f', inside: '#80cbc4', plate: 'QUARTO' })}
      ${door({ id: 'portaB', x: 530, color: '#a1887f', inside: '#b39ddb', plate: 'COZINHA' })}
      ${janela({ id: 'janelaSalaDentro', x: 772, y: 150, w: 156, h: 140, open: true, hs: false, curtain: '#4db6ac' })}
      <ellipse cx="435" cy="490" rx="190" ry="22" fill="#ff8a65" opacity=".45"/>
    `,
    cozinha: `
      <rect width="960" height="440" fill="#c8e6c9"/>
      <rect y="250" width="960" height="174" fill="url(#tiles)"/>
      <rect y="424" width="960" height="16" fill="#80cbc4"/>
      <rect y="440" width="960" height="100" fill="url(#checker)"/>
      ${door({ id: 'portaCoz', x: 30, color: '#a1887f', inside: '#ffe0b2', hs: false, open: true })}
      <!-- relógio -->
      <circle cx="470" cy="120" r="32" fill="#fff" stroke="#546e7a" stroke-width="5"/>
      <line x1="470" y1="120" x2="470" y2="98" stroke="#263238" stroke-width="4" stroke-linecap="round"/>
      <line x1="470" y1="120" x2="486" y2="128" stroke="#263238" stroke-width="3" stroke-linecap="round"/>
      <!-- geladeira -->
      <rect x="290" y="196" width="116" height="244" rx="12" fill="#eceff1" stroke="#b0bec5" stroke-width="3"/>
      <line x1="290" y1="286" x2="406" y2="286" stroke="#b0bec5" stroke-width="3"/>
      <rect x="390" y="222" width="7" height="40" rx="3" fill="#90a4ae"/><rect x="390" y="300" width="7" height="60" rx="3" fill="#90a4ae"/>
      <circle cx="318" cy="230" r="8" fill="#ef5350"/><rect x="330" y="312" width="22" height="22" rx="3" fill="#ffca28" transform="rotate(-8 341 323)"/>
      <!-- armários -->
      <rect x="540" y="110" width="380" height="96" rx="8" fill="#a1887f"/>
      <line x1="667" y1="114" x2="667" y2="202" stroke="#795548" stroke-width="3"/><line x1="794" y1="114" x2="794" y2="202" stroke="#795548" stroke-width="3"/>
      <circle cx="652" cy="186" r="4" fill="#ffca28"/><circle cx="682" cy="186" r="4" fill="#ffca28"/><circle cx="808" cy="186" r="4" fill="#ffca28"/>
      <!-- bancada -->
      <rect x="530" y="344" width="400" height="96" fill="#8d6e63"/>
      <line x1="663" y1="350" x2="663" y2="440" stroke="#6d4c41" stroke-width="3"/><line x1="796" y1="350" x2="796" y2="440" stroke="#6d4c41" stroke-width="3"/>
      <rect x="590" y="384" width="40" height="5" rx="2" fill="#ffca28"/><rect x="710" y="384" width="40" height="5" rx="2" fill="#ffca28"/><rect x="840" y="384" width="40" height="5" rx="2" fill="#ffca28"/>
      <rect x="520" y="330" width="420" height="16" rx="4" fill="#d7ccc8"/>
      <!-- pia -->
      <rect x="566" y="330" width="74" height="8" fill="#90a4ae"/>
      <path d="M600 330 V300 Q600 290 612 290 H624 V298" stroke="#90a4ae" stroke-width="6" fill="none"/>
      <!-- filtro de água + copo -->
      <g id="filtro" class="hs" data-hs="filtro">
        <rect x="655" y="300" width="80" height="30" rx="6" fill="#eceff1" stroke="#b0bec5" stroke-width="2"/>
        <rect x="737" y="306" width="16" height="7" rx="2" fill="#78909c"/>
        <rect x="684" y="292" width="22" height="10" fill="#4fc3f7"/>
        <g clip-path="url(#galaoClip)"><rect x="665" y="210" width="60" height="100" fill="#4fc3f7" opacity=".7"/></g>
        <rect x="665" y="196" width="60" height="104" rx="18" fill="rgba(179,229,252,.35)" stroke="#29b6f6" stroke-width="3"/>
        <rect x="671" y="236" width="48" height="22" rx="5" fill="#fff" opacity=".9"/>
        <text x="695" y="252" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="13" fill="#0277bd">ÁGUA</text>
        <circle cx="680" cy="280" r="4" fill="#e1f5fe" opacity=".8" class="bub"/><circle cx="708" cy="270" r="3" fill="#e1f5fe" opacity=".8"/>
        <path d="M676 206 Q674 224 678 230" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
        <g id="copo" transform="translate(760,296)">
          <g clip-path="url(#copoClip)"><rect id="aguaCopo" x="0" y="8" width="26" height="30" fill="#4fc3f7"/></g>
          <path d="M0 0L26 0L22 34L4 34Z" fill="rgba(225,245,254,.35)" stroke="#78909c" stroke-width="2"/>
        </g>
      </g>
    `,
  };

  // Configuração de cada cena: posição inicial e pontos interativos (hotspots)
  const SCENES = {
    quarto: {
      nome: 'Quarto', start: 220,
      objetivo: '🎯 Objetivo: sair do quarto. Tente a porta... ou procure outra saída.',
      hotspots: {
        portaQuarto: { x: 475, label: 'Porta do quarto', tipY: 190, act: () => lockedDoor('portaQuarto') },
        janelaQuarto: { x: 770, label: 'Janela do quarto', tipY: 112, act: () => jumpWindow('quarto') },
      },
    },
    fora: {
      nome: 'Lado de fora', start: 150,
      objetivo: '🎯 Você está do lado de fora! Agora entre na sala.',
      hotspots: {
        portaSala: { x: 435, label: 'Porta da sala', tipY: 140, act: () => lockedDoor('portaSala') },
        janelaSala: { x: 725, label: 'Janela da sala', tipY: 160, act: () => jumpWindow('sala') },
      },
    },
    sala: {
      nome: 'Sala', start: 830,
      objetivo: '🎯 Duas portas! Escolha a que leva até a cozinha.',
      hotspots: {
        portaA: { x: 285, label: 'Porta "QUARTO"', tipY: 112, act: () => chooseDoor('Quarto') },
        portaB: { x: 585, label: 'Porta "COZINHA"', tipY: 112, act: () => chooseDoor('Cozinha') },
      },
    },
    cozinha: {
      nome: 'Cozinha', start: 170,
      objetivo: '🎯 Chegou na cozinha! A água está no filtro. 💧',
      hotspots: {
        filtro: { x: 690, label: 'Filtro de água', tipY: 186, act: () => drinkWater() },
      },
    },
  };

  // Monta as cenas uma única vez
  for (const [name, markup] of Object.entries(SCENE_SVG)) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('id', 'scene-' + name);
    g.setAttribute('class', 'scene');
    g.innerHTML = markup;
    g.style.display = 'none';
    scenesLayer.appendChild(g);
  }

  // =========================================================
  //  PAINEL DE LÓGICA (pseudocódigo em Portugol)
  // =========================================================
  const CODE = [
    'algoritmo "BeberAgua"',
    'inicio',
    '  local <- "quarto"',
    '  se portaQuarto.trancada entao',
    '    pularJanela("quarto")',
    '  fimse',
    '  se portaSala.trancada entao',
    '    pularJanela("sala")',
    '  fimse',
    '  porta <- escolherPorta()',
    '  se porta = "Quarto" entao',
    '    local <- "cozinha"',
    '    beberAgua()',
    '  senao',
    '    local <- "quarto"',
    '    voltarAoInicio()  // volta p/ linha 3',
    '  fimse',
    'fim',
  ];
  const L = { // atalhos para as linhas
    inicio: 1, local: 2, ifQuarto: 3, pulaQuarto: 4, ifSala: 6, pulaSala: 7,
    escolher: 9, ifPorta: 10, cozinha: 11, beber: 12, senao: 13, volta: 14, voltaInicio: 15, fim: 17,
  };

  function highlightCode(src) {
    const esc = src.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return esc.replace(/("[^"]*")|(\/\/.*$)|(&lt;-)|\b(algoritmo|inicio|fimse|fim|senao|se|entao)\b|(\w+)(?=\()/g,
      (m, str, cm, op, kw, fn) => {
        if (str) return `<span class="str">${str}</span>`;
        if (cm) return `<span class="cm">${cm}</span>`;
        if (op) return `<span class="op">${op}</span>`;
        if (kw) return `<span class="kw">${kw}</span>`;
        if (fn) return `<span class="fn">${fn}</span>`;
        return m;
      });
  }
  const codeEl = $('#code');
  codeEl.innerHTML = CODE.map((line, i) => {
    let html = highlightCode(line);
    if (i === L.ifPorta) html += '<span class="cm trick">  // a placa mente! 😏</span>';
    return `<li data-l="${i}"><span class="ln">${i + 1}</span><code>${html}</code><span class="badge"></span></li>`;
  }).join('');
  const lines = [...codeEl.children];

  function hl(i) {
    lines.forEach((li) => li.classList.remove('active'));
    if (i == null) return;
    lines[i].classList.add('active', 'ran');
  }
  function badge(i, txt, kind) {
    const b = lines[i].querySelector('.badge');
    b.textContent = txt; b.className = 'badge ' + (kind || '');
  }
  function resetCode() {
    lines.forEach((li) => { li.classList.remove('active', 'ran'); badge(+li.dataset.l, '', ''); });
  }
  function revealTrick() { codeEl.querySelector('.trick').classList.add('reveal'); }

  // Variáveis
  function setVar(id, val) {
    const el = $(id);
    if (el.textContent === String(val)) return;
    el.textContent = val;
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  function syncVars(localName) {
    if (localName) setVar('#vLocal', `"${localName}"`);
    setVar('#vVoltas', state.voltas);
    setVar('#vAcoes', state.acoes);
  }

  // Log de execução
  const logEl = $('#log');
  function log(txt, kind = '') {
    const li = document.createElement('li');
    li.className = kind; li.innerHTML = txt;
    logEl.prepend(li);
    while (logEl.children.length > 30) logEl.lastChild.remove();
  }

  // =========================================================
  //  SONS (WebAudio, sem arquivos externos)
  // =========================================================
  const sfx = (() => {
    let ctx = null, muted = false;
    function tone(f, d, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
      if (muted) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        const t = ctx.currentTime + delay;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t);
        if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.03);
      } catch (e) { /* sem áudio */ }
    }
    return {
      click() { tone(700, 0.05, 'square', 0.04); },
      locked() { tone(150, 0.12, 'square', 0.07); tone(120, 0.16, 'square', 0.07, 0, 0.14); },
      open() { tone(260, 0.3, 'triangle', 0.08, 1.8); },
      jump() { tone(240, 0.38, 'sine', 0.14, 3); },
      land() { tone(110, 0.14, 'sine', 0.18, 0.5); },
      wrong() { [523, 415, 330, 247].forEach((f, i) => tone(f, 0.24, 'sawtooth', 0.05, 0, i * 0.17)); },
      good() { [660, 880].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, 0, i * 0.1)); },
      drink() { for (let i = 0; i < 7; i++) tone(380 + Math.random() * 500, 0.08, 'sine', 0.08, 1.6, i * 0.13); },
      win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.26, 'triangle', 0.11, 0, i * 0.12)); },
      toggle() { muted = !muted; return muted; },
    };
  })();

  // =========================================================
  //  UTILITÁRIOS
  // =========================================================
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  function tween(ms, fn, ease = (t) => t) {
    return new Promise((res) => {
      const s = performance.now();
      function f(n) {
        const t = Math.min(1, (n - s) / ms);
        fn(ease(t));
        if (t < 1) requestAnimationFrame(f); else res();
      }
      requestAnimationFrame(f);
    });
  }
  function walkTo(x) {
    return new Promise((r) => { state.target = clamp(x, MINX, MAXX); state.onArrive = r; });
  }
  const pct = (v, total) => (v / total) * 100 + '%';

  // Balão de fala
  let bubbleTimer = null;
  function say(text, ms = 2600) {
    clearTimeout(bubbleTimer);
    bubble.innerHTML = text;
    bubble.classList.add('show');
    positionBubble();
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms);
    return sleep(Math.min(ms, 1400));
  }
  function positionBubble() {
    const x = clamp(state.x, 240, 720);
    bubble.style.left = pct(x, W);
    bubble.style.top = pct(FLOOR + state.y - 190 * state.scale, H);
  }

  // Tooltip
  function showTip(id, withKey) {
    const hs = SCENES[state.scene].hotspots[id];
    if (!hs) return;
    tip.innerHTML = hs.label + (withKey ? ' <kbd>Espaço</kbd>' : '');
    tip.style.left = pct(hs.x, W);
    tip.style.top = pct(hs.tipY, H);
    tip.classList.add('show');
  }
  function hideTip() { tip.classList.remove('show'); }

  // Banner grande
  async function showBanner(html, ms = 2200) {
    banner.innerHTML = html;
    banner.classList.add('show');
    await sleep(ms);
    banner.classList.remove('show');
    await sleep(300);
  }

  // Transição entre cômodos
  async function fadeTo(sceneName, label) {
    fadeEl.querySelector('span').textContent = label || SCENES[sceneName].nome;
    fadeEl.classList.add('show');
    await sleep(650);
    showScene(sceneName);
    await sleep(450);
    fadeEl.classList.remove('show');
    await sleep(300);
  }

  function showScene(name) {
    document.querySelectorAll('.scene').forEach((g) => (g.style.display = 'none'));
    $('#scene-' + name).style.display = '';
    state.scene = name;
    state.x = SCENES[name].start;
    state.y = 0; state.scale = 1; state.opacity = 1;
    $('#hudRoom').textContent = '📍 ' + SCENES[name].nome;
    let obj = SCENES[name].objetivo;
    if (name === 'sala' && state.voltas > 0) obj = '🎯 Escolha a porta que leva até a cozinha... lembre-se do que aconteceu antes! 😉';
    $('#objective').textContent = obj;
    hideTip();
  }

  function el(id) { return document.getElementById(id); }
  function flashEl(id, cls) {
    const e = el(id); if (!e) return;
    e.classList.remove(cls); void e.getBBox(); e.classList.add(cls);
    setTimeout(() => e.classList.remove(cls), 3200);
  }

  // =========================================================
  //  AÇÕES DO JOGO (a "lógica" acontecendo)
  // =========================================================
  async function lockedDoor(id) {
    const isQuarto = id === 'portaQuarto';
    const line = isQuarto ? L.ifQuarto : L.ifSala;
    hl(line); badge(line, 'trancada = verdadeiro ✔', 't');
    sfx.locked();
    el(id).classList.remove('shake'); void el(id).getBBox(); el(id).classList.add('shake');
    setTimeout(() => el(id).classList.remove('shake'), 600);
    log(`🚪 Tentou a <b>porta ${isQuarto ? 'do quarto' : 'da sala'}</b>: trancada!`, 'bad');
    if (isQuarto) state.triedQuarto = true; else state.triedSala = true;
    await say(isQuarto ? 'Trancada! 🔒 Preciso de outra saída...' : 'Essa também está trancada! 🔒');
    flashEl(isQuarto ? 'janelaQuarto' : 'janelaSala', 'hint-glow');
  }

  async function jumpWindow(from) {
    const isQuarto = from === 'quarto';
    const condLine = isQuarto ? L.ifQuarto : L.ifSala;
    const jumpLine = isQuarto ? L.pulaQuarto : L.pulaSala;
    hl(condLine); badge(condLine, 'trancada = verdadeiro ✔', 't');
    await sleep(350);
    hl(jumpLine);
    const winId = isQuarto ? 'janelaQuarto' : 'janelaSala';
    const winCenter = isQuarto ? 770 : 725;
    const sillY = isQuarto ? 286 : 326;

    state.facing = 1;
    el(winId).classList.add('open'); sfx.open();
    await sleep(450);
    // agacha
    await tween(160, (t) => { state.squash = t; });
    sfx.jump();
    const x0 = state.x, y1 = sillY - FLOOR;
    await tween(620, (t) => {
      state.squash = 0;
      state.x = x0 + (winCenter - x0) * t;
      state.y = y1 * t - Math.sin(Math.PI * t) * 90;
    }, easeInOut);
    await tween(320, (t) => { state.scale = 1 - 0.55 * t; state.opacity = 1 - t; state.y = y1 - 25 * t; });
    log(`🪟 Pulou a <b>janela ${isQuarto ? 'do quarto' : 'da sala'}</b>`, 'warn');

    if (isQuarto) {
      await fadeTo('fora', '🌳 Lado de fora');
      setVar('#vLocal', '"fora"');
      hl(L.ifSala);
      await appearFrom(125, 300 - FLOOR, 160);
      await say('Ufa! Saí do quarto! Agora preciso entrar na sala. 🏠');
    } else {
      await fadeTo('sala', '🛋️ Sala');
      setVar('#vLocal', '"sala"');
      hl(L.escolher);
      await appearFrom(850, 290 - FLOOR, 820);
      state.facing = -1;
      await say(state.voltas > 0 ? 'De novo essas duas portas... 🤔' : 'Duas portas! Qual delas vai para a cozinha? 🤔', 3000);
    }
  }

  // Robô "entra" na cena pulando de uma janela
  async function appearFrom(x0, y0, xEnd) {
    state.x = x0; state.y = y0; state.scale = 0.5; state.opacity = 0;
    state.facing = xEnd >= x0 ? 1 : -1;
    await tween(520, (t) => {
      state.opacity = Math.min(1, t * 3);
      state.scale = 0.5 + 0.5 * t;
      state.x = x0 + (xEnd - x0) * t;
      state.y = y0 * (1 - t) - Math.sin(Math.PI * t) * 60;
    }, (t) => t);
    state.y = 0; state.scale = 1; state.opacity = 1;
    sfx.land();
    await tween(180, (t) => { state.squash = Math.sin(Math.PI * t); });
    state.squash = 0;
  }

  async function chooseDoor(label) {
    // label = o que está ESCRITO na placa
    const doorId = label === 'Quarto' ? 'portaA' : 'portaB';
    const center = label === 'Quarto' ? 285 : 585;
    hl(L.escolher);
    setVar('#vPorta', `"${label}"`);
    log(`👉 Escolheu a porta com a placa <b>"${label.toUpperCase()}"</b>`);
    await sleep(500);
    hl(L.ifPorta);
    const ok = label === 'Quarto';
    badge(L.ifPorta, ok ? 'verdadeiro ✔' : 'falso ✘', ok ? 't' : 'f');
    await sleep(450);

    el(doorId).classList.add('open'); sfx.open();
    await sleep(500);
    // entra pela porta
    state.facing = 1;
    await tween(380, (t) => { state.x = center + 0 * t; state.scale = 1 - 0.18 * t; state.opacity = 1 - t; state.y = -6 * t; });

    if (ok) {
      hl(L.cozinha);
      await fadeTo('cozinha', '🍳 ???');
      el('portaA').classList.remove('open');
      setVar('#vLocal', '"cozinha"');
      revealTrick();
      state.x = 90; state.opacity = 0; state.scale = 0.85;
      await tween(500, (t) => { state.opacity = t; state.scale = 0.85 + 0.15 * t; state.x = 90 + 80 * t; });
      sfx.good();
      log('😮 A placa dizia <b>QUARTO</b>... mas é a <b>COZINHA</b>!', 'good');
      await say('Ué?! A placa dizia QUARTO... mas aqui é a COZINHA! 😄', 3200);
      hl(L.beber);
    } else {
      sfx.wrong();
      hl(L.senao);
      revealTrick();
      await showBanner('PEGADINHA! 😜<small>A porta "COZINHA" leva ao QUARTO!</small>', 2300);
      hl(L.volta);
      await sleep(350);
      hl(L.voltaInicio);
      state.voltas++;
      $('#hudVoltas').textContent = `↺ ${state.voltas} ${state.voltas === 1 ? 'volta' : 'voltas'}`;
      $('#hudVoltas').classList.remove('pulse'); void $('#hudVoltas').offsetWidth; $('#hudVoltas').classList.add('pulse');
      log(`↺ Voltou para o <b>início</b> (volta nº ${state.voltas})`, 'bad');
      await sleep(400);
      // reinicia o "programa": fecha as janelas, volta ao quarto
      ['janelaQuarto', 'janelaSala'].forEach((id) => el(id).classList.remove('open'));
      await fadeTo('quarto', '🛏️ De volta ao Quarto...');
      ['portaA', 'portaB'].forEach((id) => el(id).classList.remove('open'));
      resetCode();
      hl(L.local);
      setVar('#vLocal', '"quarto"'); setVar('#vPorta', 'nulo'); syncVars();
      state.opacity = 0;
      await tween(400, (t) => { state.opacity = t; });
      await say('Nãão! De volta ao quarto... Lá vou eu pela janela de novo! 😩', 3200);
      flashEl('janelaQuarto', 'hint-glow');
    }
  }

  async function drinkWater() {
    hl(L.beber);
    state.facing = 1;
    const copo = el('copo'), agua = el('aguaCopo');
    // copo vai até a "boca" do robô
    const gx0 = 760, gy0 = 296;
    const gx1 = state.x + 26, gy1 = FLOOR - 128;
    state.drinking = true;
    armF.setAttribute('transform', 'rotate(-70 40 -84)');
    await tween(500, (t) => {
      copo.setAttribute('transform', `translate(${gx0 + (gx1 - gx0) * t},${gy0 + (gy1 - gy0) * t}) rotate(${-25 * t} 13 17)`);
    }, easeInOut);
    sfx.drink();
    rMouth.setAttribute('d', 'M-4 -114 Q3 -104 10 -114 Z');
    await tween(1100, (t) => { agua.setAttribute('y', 8 + 30 * t); });
    rMouth.setAttribute('d', 'M-6 -113 Q3 -107 12 -113');
    await tween(400, (t) => {
      copo.setAttribute('transform', `translate(${gx1 + (gx0 - gx1) * t},${gy1 + (gy0 - gy1) * t}) rotate(${-25 * (1 - t)} 13 17)`);
    });
    state.drinking = false;
    log('💧 <b>Bebeu água!</b> Missão cumprida!', 'good');
    hl(L.fim);
    // pulinhos de alegria
    for (let i = 0; i < 2; i++) await tween(380, (t) => { state.y = -Math.sin(Math.PI * t) * 50; });
    state.y = 0;
    await say('Ahhh! Que água geladinha! 💧😋', 2000);
    win();
  }

  function fmtTime(ms) {
    const s = Math.floor(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function win() {
    state.won = true;
    state.tEnd = performance.now();
    sfx.win();
    confetti();
    $('#stTime').textContent = fmtTime(state.tEnd - state.t0);
    $('#stVoltas').textContent = state.voltas;
    $('#stAcoes').textContent = state.acoes;
    $('#winMsg').innerHTML = state.voltas === 0
      ? 'De primeira! Você <b>desconfiou da placa</b>? 🕵️ Muito bem!'
      : `O robô caiu na pegadinha <b>${state.voltas}x</b> 😜 — mas no fim a lógica venceu!`;
    setTimeout(() => $('#win').classList.add('show'), 900);
  }

  // Confete de gotinhas
  function confetti() {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('id', 'confetti');
    svg.appendChild(g);
    const colors = ['#4fc3f7', '#64ffda', '#ffca28', '#ff5c7a', '#b388ff', '#fff'];
    const parts = Array.from({ length: 90 }, () => ({
      x: Math.random() * W, y: -20 - Math.random() * 300, vy: 120 + Math.random() * 200,
      vx: -40 + Math.random() * 80, r: Math.random() * 360, vr: -200 + Math.random() * 400,
      c: colors[(Math.random() * colors.length) | 0], s: 5 + Math.random() * 7,
    }));
    parts.forEach((p) => {
      const e = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      e.setAttribute('d', `M0 ${-p.s} C${p.s * 0.7} 0 ${p.s * 0.7} ${p.s} 0 ${p.s} C${-p.s * 0.7} ${p.s} ${-p.s * 0.7} 0 0 ${-p.s}Z`);
      e.setAttribute('fill', p.c); p.el = e; g.appendChild(e);
    });
    let last = performance.now(); const t0 = last;
    function step(n) {
      const dt = (n - last) / 1000; last = n;
      parts.forEach((p) => {
        p.y += p.vy * dt; p.x += p.vx * dt; p.r += p.vr * dt;
        p.el.setAttribute('transform', `translate(${p.x},${p.y}) rotate(${p.r})`);
      });
      if (n - t0 < 4500 && document.getElementById('confetti')) requestAnimationFrame(step); else g.remove();
    }
    requestAnimationFrame(step);
  }

  // =========================================================
  //  INTERAÇÃO
  // =========================================================
  async function interact(id) {
    if (state.busy || !state.started || state.won) return;
    const hs = SCENES[state.scene].hotspots[id];
    if (!hs) return;
    state.busy = true;
    hideTip();
    sfx.click();
    state.acoes++; syncVars();
    try {
      await walkTo(hs.x);
      await hs.act();
    } finally {
      state.busy = false;
    }
  }

  function svgPoint(evt) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  svg.addEventListener('click', (e) => {
    const hsEl = e.target.closest('[data-hs]');
    if (hsEl && hsEl.dataset.hs) { interact(hsEl.dataset.hs); return; }
    if (state.busy || !state.started || state.won) return;
    const p = svgPoint(e);
    state.target = clamp(p.x, MINX, MAXX); state.onArrive = null;
  });
  svg.addEventListener('mouseover', (e) => {
    const hsEl = e.target.closest('[data-hs]');
    if (hsEl && hsEl.dataset.hs && !state.busy) showTip(hsEl.dataset.hs, false);
  });
  svg.addEventListener('mouseout', (e) => {
    const hsEl = e.target.closest('[data-hs]');
    if (hsEl && !(e.relatedTarget && hsEl.contains(e.relatedTarget))) { if (!state.near) hideTip(); }
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' ', 'Enter'].includes(k) && state.started) e.preventDefault();
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') state.keys.left = true;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') state.keys.right = true;
    if ((k === ' ' || k === 'Enter' || k === 'ArrowUp' || k === 'w' || k === 'W') && !e.repeat) {
      if (!state.started) { if ($('#intro').classList.contains('show')) startGame(); return; }
      if (state.near) interact(state.near);
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') state.keys.left = false;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') state.keys.right = false;
  });
  window.addEventListener('blur', () => { state.keys.left = state.keys.right = false; });

  // =========================================================
  //  LOOP PRINCIPAL (animação do robô)
  // =========================================================
  let last = performance.now();
  let blinkT = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let moving = false;

    if (state.target !== null) {
      const d = state.target - state.x, step = SPEED * dt;
      if (Math.abs(d) <= step) {
        state.x = state.target; state.target = null;
        const cb = state.onArrive; state.onArrive = null; cb && cb();
      } else { state.x += Math.sign(d) * step; state.facing = Math.sign(d); moving = true; }
    } else if (!state.busy && state.started && !state.won) {
      const dir = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
      if (dir) { state.x = clamp(state.x + dir * SPEED * dt, MINX, MAXX); state.facing = dir; moving = true; }
    }

    // animação de andar
    if (moving) state.walkT += dt * 11; else state.walkT = 0;
    const s = Math.sin(state.walkT);
    const bob = moving ? -Math.abs(s) * 5 : Math.sin(now / 500) * 1.5;
    const sq = state.squash || 0;
    rBody.setAttribute('transform', `translate(0,${bob}) scale(${1 + sq * 0.08},${1 - sq * 0.12})`);
    legL.setAttribute('transform', `translate(0,${moving ? -Math.max(0, s) * 7 : 0})`);
    legR.setAttribute('transform', `translate(0,${moving ? -Math.max(0, -s) * 7 : 0})`);
    if (!state.drinking) {
      if (moving) {
        armF.setAttribute('transform', `rotate(${s * 28} 40 -84)`);
        armB.setAttribute('transform', `rotate(${-s * 28} -40 -84)`);
      } else {
        armF.removeAttribute('transform');
        armB.removeAttribute('transform');
      }
    }
    // piscar
    blinkT += dt;
    const blink = blinkT % 3.4 > 3.25 ? 0.15 : 1;
    rEyes.setAttribute('transform', `translate(0,-126) scale(1,${blink}) translate(0,126)`);

    robot.setAttribute('transform', `translate(${state.x},${FLOOR + state.y}) scale(${state.scale})`);
    robot.style.opacity = state.opacity;
    rFlip.setAttribute('transform', `scale(${state.facing},1)`);

    if (bubble.classList.contains('show')) positionBubble();

    // hotspot próximo (teclado)
    let near = null;
    if (!state.busy && state.started && !state.won) {
      let best = 75;
      for (const [id, hs] of Object.entries(SCENES[state.scene].hotspots)) {
        const d = Math.abs(hs.x - state.x);
        if (d < best) { best = d; near = id; }
      }
    }
    if (near !== state.near) {
      if (state.near && el(state.near)) el(state.near).classList.remove('near');
      state.near = near;
      if (near) { el(near).classList.add('near'); showTip(near, true); } else hideTip();
    }

    // cronômetro
    if (state.started && !state.won) $('#hudTime').textContent = '⏱ ' + fmtTime(now - state.t0);

    requestAnimationFrame(loop);
  }

  // =========================================================
  //  INÍCIO / REINÍCIO
  // =========================================================
  function resetAll() {
    state.voltas = 0; state.acoes = 0; state.won = false;
    state.triedQuarto = state.triedSala = false;
    ['janelaQuarto', 'janelaSala'].forEach((id) => el(id).classList.remove('open'));
    ['portaA', 'portaB'].forEach((id) => el(id).classList.remove('open'));
    const copo = el('copo'); copo.setAttribute('transform', 'translate(760,296)');
    el('aguaCopo').setAttribute('y', 8);
    armF.removeAttribute('transform');
    codeEl.querySelector('.trick').classList.remove('reveal');
    resetCode();
    logEl.innerHTML = '';
    setVar('#vPorta', 'nulo');
    syncVars('quarto');
    $('#hudVoltas').textContent = '↺ 0 voltas';
    $('#hudTime').textContent = '⏱ 00:00';
    const c = document.getElementById('confetti'); if (c) c.remove();
    showScene('quarto');
    state.facing = 1;
    hl(null);
  }

  async function startGame() {
    $('#intro').classList.remove('show');
    $('#win').classList.remove('show');
    resetAll();
    state.started = true;
    state.busy = true;
    state.t0 = performance.now();
    hl(L.inicio);
    log('▶ Programa iniciado');
    await sleep(500);
    hl(L.local);
    log('📍 local ← <b>"quarto"</b>');
    await say('Que sede! 🥵 Preciso chegar na cozinha pra beber água!', 3000);
    state.busy = false;
  }

  $('#btnStart').addEventListener('click', startGame);
  $('#btnAgain').addEventListener('click', startGame);
  $('#btnRestart').addEventListener('click', () => {
    if (state.busy && state.started && !state.won) return;
    startGame();
  });
  $('#btnSound').addEventListener('click', (e) => {
    const m = sfx.toggle(); e.currentTarget.textContent = m ? '🔇' : '🔊';
  });
  $('#btnLogic').addEventListener('click', (e) => {
    const lay = $('#layout');
    lay.classList.toggle('no-logic');
    e.currentTarget.textContent = lay.classList.contains('no-logic') ? '🧠 Mostrar lógica' : '🧠 Ocultar lógica';
  });

  window.__estado = state; // útil para depurar no console
  // estado inicial (por trás da tela de introdução)
  showScene('quarto');
  requestAnimationFrame(loop);
})();
