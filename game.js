/* =========================================================
   Abra o Cofre — joguinho para apresentar lógica de programação
   ========================================================= */
(() => {
  'use strict';

  // ---------- Constantes ----------
  const W = 960, H = 540, FLOOR = 440;
  const SPEED = 280;               // px por segundo
  const MINX = 60, MAXX = 900;
  const $ = (s) => document.querySelector(s);
  const el = (id) => document.getElementById(id);

  // ---------- Elementos ----------
  const svg = $('#game');
  const scenesLayer = $('#scenes');
  const robot = $('#robot'), rFlip = $('#rFlip'), rBody = $('#rBody');
  const legL = $('#legL'), legR = $('#legR'), armF = $('#armF'), armB = $('#armB');
  const rEyes = $('#rEyes'), rMouth = $('#rMouth');
  const bubble = $('#bubble'), tip = $('#tip'), fadeEl = $('#fade'), noteEl = $('#note');

  // ---------- Esconderijos possíveis da senha (no quarto) ----------
  const SPOTS = {
    travesseiro:  { x: 110, label: 'Travesseiro',            tipY: 300, nome: 'travesseiro', note: [70, 318],
                    enigma: 'Onde você deita a cabeça para sonhar... 🛏️' },
    quadro:       { x: 175, label: 'Quadro do planeta',      tipY: 96,  nome: 'quadro',      note: [204, 222],
                    enigma: 'Atrás do planeta que nunca sai da parede... 🪐' },
    gaveta:       { x: 338, label: 'Gaveta do criado-mudo',  tipY: 296, nome: 'gaveta',      note: [322, 380],
                    enigma: 'Bem ao lado da luz que te ajuda a dormir... 💡' },
    tapeteQuarto: { x: 545, label: 'Tapete do quarto',       tipY: 452, nome: 'tapete',      note: [598, 474],
                    enigma: 'Embaixo daquilo que todo mundo pisa... 👣' },
    prateleira:   { x: 610, label: 'Prateleira de livros',   tipY: 160, nome: 'prateleira',  note: [592, 198],
                    enigma: 'No meio dos livros coloridos... 📚' },
  };

  // ---------- Estado ----------
  const state = {
    scene: 'quarto', x: 220, y: 0, scale: 1, opacity: 1, facing: 1, squash: 0,
    target: null, onArrive: null, walkT: 0,
    busy: true, started: false, won: false, armLock: false,
    acoes: 0, tentativas: 0, t0: 0, tEnd: 0,
    keys: { left: false, right: false },
    near: null,
    // progresso
    saiuQuarto: false, hasKey: false, salaAberta: false, quartoAberto: false,
    dica: null, spot: null, senha: '', senhaFound: false,
    keypadOpen: false,
    nome: '',
  };

  // =========================================================
  //  DESENHO DOS CENÁRIOS (SVG gerado por funções)
  // =========================================================
  function padlock(cx, cy) {
    return `<g class="lock"><g transform="translate(${cx},${cy})">
      <path d="M-7 0v-6a7 7 0 0 1 14 0v6" fill="none" stroke="#9e9e9e" stroke-width="3.5"/>
      <rect x="-11" y="-1" width="22" height="17" rx="4" fill="#ffb300" stroke="#8d6e00" stroke-width="1.5"/>
      <circle cy="6" r="2.6" fill="#5d4037"/><rect x="-1" y="7" width="2" height="5" fill="#5d4037"/>
    </g></g>`;
  }

  function door({ id, x, y = 210, w = 110, h = 230, color = '#a1887f', inside = '#1b1b2f', lock = false, plate = null, hs = true }) {
    const pw = plate ? Math.max(132, plate.length * 15 + 26) : 0;
    const plateSvg = plate ? `
      <g transform="translate(${w / 2},-44)">
        <line x1="-40" y1="-20" x2="0" y2="-44" stroke="#5d4037" stroke-width="2"/>
        <line x1="40" y1="-20" x2="0" y2="-44" stroke="#5d4037" stroke-width="2"/>
        <circle cy="-44" r="3" fill="#8d6e63"/>
        <rect x="${-pw / 2}" y="-21" width="${pw}" height="40" rx="9" fill="#3e2723" stroke="#ffca28" stroke-width="3"/>
        <text y="7" text-anchor="middle" class="plate">${plate}</text>
      </g>` : '';
    return `<g transform="translate(${x},${y})">
      ${plateSvg}
      <g id="${id}" class="${hs ? 'hs ' : ''}door" ${hs ? `data-hs="${id}"` : ''}>
        <rect x="-9" y="-9" width="${w + 18}" height="${h + 9}" rx="4" fill="#5d4037"/>
        <rect x="0" y="0" width="${w}" height="${h}" fill="${inside}"/>
        <rect x="0" y="${h - 30}" width="${w}" height="30" fill="rgba(0,0,0,.2)"/>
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

  const bilhete = `<g id="bilhete" style="display:none"><g transform="rotate(-12)">
      <rect width="30" height="22" rx="2" fill="#fffde7" stroke="#bcaaa4" stroke-width="1.5"/>
      <path d="M5 7H25M5 12H25M5 17H18" stroke="#ef5350" stroke-width="2"/></g></g>`;

  const SCENE_SVG = {
    quarto: `
      <rect width="960" height="440" fill="#b39ddb"/>
      <rect width="960" height="440" fill="url(#stripes)" opacity=".18"/>
      <rect y="424" width="960" height="16" fill="#7e57c2"/>
      <rect y="440" width="960" height="100" fill="url(#wood)"/>
      <g id="tapeteQuarto" class="hs" data-hs="tapeteQuarto"><ellipse cx="575" cy="488" rx="150" ry="24" fill="#7e57c2" opacity=".6"/>
        <ellipse cx="575" cy="488" rx="120" ry="16" fill="none" stroke="#b39ddb" stroke-width="3" stroke-dasharray="8 6"/></g>
      <!-- quadro -->
      <g id="quadro" class="hs" data-hs="quadro">
        <rect x="112" y="110" width="116" height="120" rx="6" fill="#ffd54f"/>
        <rect x="122" y="120" width="96" height="100" fill="#1a237e"/>
        <circle cx="170" cy="172" r="24" fill="#ff7043"/><ellipse cx="170" cy="172" rx="40" ry="8" fill="none" stroke="#ffcc80" stroke-width="3"/>
        <circle cx="140" cy="136" r="2" fill="#fff"/><circle cx="200" cy="140" r="2" fill="#fff"/><circle cx="205" cy="205" r="2" fill="#fff"/>
      </g>
      <!-- cama -->
      <rect x="40" y="268" width="30" height="172" rx="6" fill="#8d5a3b"/>
      <rect x="40" y="370" width="252" height="44" rx="6" fill="#a0693f"/>
      <rect x="48" y="408" width="14" height="32" fill="#6d4128"/><rect x="272" y="408" width="14" height="32" fill="#6d4128"/>
      <rect x="54" y="338" width="234" height="40" rx="12" fill="#fff"/>
      <rect x="112" y="334" width="180" height="48" rx="12" fill="#ff8a80"/>
      <path d="M112 350 H292" stroke="#ff6e60" stroke-width="3"/>
      <g id="travesseiro" class="hs" data-hs="travesseiro"><ellipse cx="88" cy="338" rx="32" ry="15" fill="#fffde7" stroke="#ffe082" stroke-width="2"/></g>
      <!-- criado-mudo + abajur -->
      <g id="gaveta" class="hs" data-hs="gaveta">
        <rect x="306" y="372" width="64" height="68" rx="5" fill="#8d6e63"/>
        <rect x="312" y="380" width="52" height="24" rx="3" fill="#a1887f" stroke="#6d4c41" stroke-width="2"/>
        <circle cx="338" cy="392" r="3.5" fill="#ffca28"/>
      </g>
      <rect x="334" y="336" width="6" height="36" fill="#5d4037"/>
      <path d="M318 338 L356 338 L348 312 L326 312Z" fill="#ffcc80"/>
      <path d="M318 338 L356 338 L380 420 L294 420Z" fill="url(#lampGlow)" pointer-events="none"/>
      <!-- prateleira -->
      <g id="prateleira" class="hs" data-hs="prateleira">
        <rect x="548" y="214" width="110" height="8" rx="3" fill="#6d4c41"/>
        <rect x="556" y="180" width="14" height="34" fill="#ef5350"/><rect x="572" y="186" width="12" height="28" fill="#42a5f5"/><rect x="586" y="176" width="16" height="38" fill="#66bb6a"/>
        <rect x="604" y="184" width="10" height="30" fill="#ffca28"/>
        <circle cx="636" cy="200" r="13" fill="#ffca28"/>
      </g>
      ${door({ id: 'portaQuarto', x: 420, color: '#a1887f', inside: '#ffe0b2', lock: true })}
      ${janela({ id: 'janelaQuarto', x: 690, y: 140, w: 160, h: 140, curtain: '#ff8a80' })}
      ${bilhete}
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
      <rect x="397" y="150" width="76" height="30" rx="7" fill="#5d4037"/>
      <text x="435" y="171" text-anchor="middle" font-family="Fredoka" font-size="16" fill="#ffe082" font-weight="700">SALA</text>
      ${door({ id: 'portaSala', x: 380, color: '#8d6e63', inside: '#ffe0b2', lock: true })}
      ${janela({ id: 'janelaSala', x: 640, y: 180, w: 170, h: 140 })}
      <ellipse cx="300" cy="432" rx="46" ry="26" fill="#43a047"/><ellipse cx="335" cy="428" rx="30" ry="22" fill="#4caf50"/>
      <ellipse cx="570" cy="434" rx="44" ry="22" fill="#43a047"/>
      <ellipse cx="880" cy="430" rx="50" ry="28" fill="#43a047"/><ellipse cx="918" cy="424" rx="32" ry="24" fill="#4caf50"/>
      <circle cx="292" cy="420" r="5" fill="#ff4081"/><circle cx="320" cy="414" r="5" fill="#ffeb3b"/><circle cx="575" cy="424" r="5" fill="#ff4081"/>
      <rect y="440" width="960" height="22" fill="#bdbdbd"/>
      <rect y="462" width="960" height="78" fill="#7cb342"/>
      <path d="M0 470 H960" stroke="#8bc34a" stroke-width="6" stroke-dasharray="10 14"/>
      <!-- tapete da porta (com a chave embaixo) -->
      <g id="tapeteSala" class="hs" data-hs="tapeteSala">
        <rect x="356" y="430" width="160" height="44" fill="transparent"/>
        <g id="chave" opacity="0"><g transform="translate(424,454)">
          <circle r="6" fill="none" stroke="#ffb300" stroke-width="3.5"/>
          <path d="M6 0H24M18 0V5M22 0V5" stroke="#ffb300" stroke-width="3.5" stroke-linecap="round"/></g></g>
        <g id="mat">
          <path d="M378 444 H492 L502 462 H368Z" fill="#a1887f" stroke="#6d4c41" stroke-width="2"/>
          <text x="435" y="457" text-anchor="middle" font-size="10" font-weight="700" fill="#4e342e" font-family="Fredoka">BEM-VINDO</text>
        </g>
      </g>
    `,
    sala: `
      <rect width="960" height="440" fill="#ffe0b2"/>
      <rect width="960" height="440" fill="url(#dots)" opacity=".5"/>
      <rect y="424" width="960" height="16" fill="#e0a060"/>
      <rect y="440" width="960" height="100" fill="url(#woodDark)"/>
      <!-- sofá -->
      <rect x="22" y="330" width="150" height="56" rx="16" fill="#2bbbad"/>
      <rect x="22" y="368" width="150" height="56" rx="12" fill="#26a69a"/>
      <rect x="12" y="352" width="24" height="76" rx="10" fill="#00897b"/><rect x="160" y="352" width="24" height="76" rx="10" fill="#00897b"/>
      <rect x="42" y="346" width="52" height="30" rx="8" fill="#ffca28"/><rect x="102" y="346" width="52" height="30" rx="8" fill="#ff7043"/>
      <rect x="30" y="424" width="10" height="16" fill="#5d4037"/><rect x="156" y="424" width="10" height="16" fill="#5d4037"/>
      <!-- quadro acima do sofá -->
      <rect x="44" y="196" width="112" height="84" rx="4" fill="#6d4c41"/><rect x="52" y="204" width="96" height="68" fill="#ffecb3"/>
      <circle cx="122" cy="224" r="10" fill="#ffb300"/><path d="M52 272 L84 236 L104 256 L118 244 L148 272Z" fill="#7cb342"/>
      <!-- relógio de parede -->
      <circle cx="372" cy="250" r="22" fill="#fff" stroke="#6d4c41" stroke-width="5"/>
      <line x1="372" y1="250" x2="372" y2="236" stroke="#3e2723" stroke-width="3" stroke-linecap="round"/>
      <line x1="372" y1="250" x2="382" y2="255" stroke="#3e2723" stroke-width="2.5" stroke-linecap="round"/>
      <!-- o gato preto 🐈‍⬛ (dá pra fazer carinho!) -->
      <g id="gato" class="hs" data-hs="gato">
        <rect x="44" y="292" width="122" height="82" fill="transparent"/>
        <g id="gatoRabo"><path d="M64 366 C38 364 30 340 46 322" stroke="#1c1c24" stroke-width="9" fill="none" stroke-linecap="round"/></g>
        <ellipse cx="94" cy="352" rx="36" ry="20" fill="#1c1c24"/>
        <ellipse cx="112" cy="370" rx="9" ry="5" fill="#2a2a35"/><ellipse cx="129" cy="370" rx="9" ry="5" fill="#2a2a35"/>
        <path d="M110 322 L112 300 L126 315Z" fill="#1c1c24"/><path d="M142 322 L140 300 L126 315Z" fill="#1c1c24"/>
        <path d="M113 318 L114 307 L121 315Z" fill="#f48fb1"/><path d="M139 318 L138 307 L131 315Z" fill="#f48fb1"/>
        <circle cx="126" cy="332" r="18" fill="#1c1c24"/>
        <g id="gatoOlhos">
          <ellipse cx="119" cy="330" rx="4.5" ry="5.5" fill="#c6ff00"/><ellipse cx="133" cy="330" rx="4.5" ry="5.5" fill="#c6ff00"/>
          <ellipse cx="119" cy="330" rx="1.3" ry="4.4" fill="#111"/><ellipse cx="133" cy="330" rx="1.3" ry="4.4" fill="#111"/>
        </g>
        <g id="gatoFeliz" style="display:none" stroke="#c6ff00" stroke-width="2.4" fill="none" stroke-linecap="round">
          <path d="M115 331 Q119 326 123 331"/><path d="M129 331 Q133 326 137 331"/>
        </g>
        <path d="M124 337 L128 337 L126 340Z" fill="#f48fb1"/>
        <path d="M116 339 L100 336 M116 341 L100 344 M136 339 L152 336 M136 341 L152 344" stroke="#d7d7e0" stroke-width="1"/>
        <path d="M112 346 Q126 353 140 346" stroke="#e53935" stroke-width="4" fill="none"/>
        <circle cx="126" cy="351" r="3.2" fill="#ffca28"/>
      </g>
      <!-- planta -->
      <rect x="352" y="396" width="34" height="44" rx="4" fill="#d84315"/>
      <path d="M369 396 C354 360 334 360 339 340 M369 396 C374 350 384 345 396 338 M369 396 C368 370 364 350 370 330" stroke="#2e7d32" stroke-width="7" fill="none" stroke-linecap="round"/>
      <!-- luminária -->
      <rect x="582" y="300" width="6" height="140" fill="#455a64"/><rect x="568" y="434" width="34" height="6" rx="3" fill="#455a64"/>
      <path d="M562 304 L608 304 L598 270 L572 270Z" fill="#ffcc80"/>
      ${door({ id: 'portaQ', x: 215, color: '#a1887f', inside: '#b39ddb', plate: 'QUARTO' })}
      ${door({ id: 'portaBan', x: 425, color: '#90a4ae', inside: '#b3e5fc', plate: 'BANHEIRO' })}
      ${door({ id: 'portaC', x: 635, color: '#a1887f', inside: '#c8e6c9', plate: 'COZINHA' })}
      ${door({ id: 'portaEntrada', x: 830, color: '#8d6e63', inside: '#81c784', hs: false })}
      <!-- aparador com flores -->
      <rect x="760" y="384" width="54" height="8" rx="3" fill="#6d4c41"/><rect x="766" y="392" width="42" height="48" fill="#8d6e63"/>
      <rect x="772" y="400" width="30" height="4" rx="2" fill="#ffca28"/>
      <path d="M780 384 Q776 366 787 360 Q798 366 794 384Z" fill="#4fc3f7"/>
      <path d="M787 360 V340 M787 356 L776 344 M787 354 L798 342" stroke="#388e3c" stroke-width="3"/>
      <circle cx="787" cy="338" r="6" fill="#ff4081"/><circle cx="775" cy="342" r="5" fill="#ffeb3b"/><circle cx="799" cy="340" r="5" fill="#e040fb"/>
      <ellipse cx="480" cy="490" rx="210" ry="22" fill="#ff8a65" opacity=".45"/>
      <!-- mesinha de centro -->
      <rect x="60" y="486" width="180" height="12" rx="5" fill="#8d6e63"/>
      <rect x="72" y="498" width="10" height="30" fill="#6d4c41"/><rect x="218" y="498" width="10" height="30" fill="#6d4c41"/>
      <rect x="96" y="474" width="40" height="12" rx="2" fill="#42a5f5"/><rect x="100" y="468" width="34" height="7" rx="2" fill="#ef5350"/>
      <path d="M178 486 V470 H196 V486Z" fill="#fff" stroke="#bdbdbd"/><path d="M196 474 q8 0 8 6 q0 5 -8 5" stroke="#bdbdbd" stroke-width="2.5" fill="none"/>
      <!-- pufe -->
      <ellipse cx="880" cy="520" rx="44" ry="12" fill="#7e57c2"/><rect x="836" y="494" width="88" height="26" fill="#9575cd"/>
      <ellipse cx="880" cy="494" rx="44" ry="12" fill="#b39ddb"/>
    `,
    banheiro: `
      <rect width="960" height="440" fill="#e1f5fe"/>
      <rect y="230" width="960" height="194" fill="url(#tilesBlue)"/>
      <rect y="424" width="960" height="16" fill="#4fc3f7"/>
      <rect y="440" width="960" height="100" fill="url(#checkerBlue)"/>
      ${door({ id: 'portaBanSala', x: 30, color: '#90a4ae', inside: '#ffe0b2' })}
      <!-- vaso sanitário -->
      <rect x="238" y="300" width="64" height="72" rx="8" fill="#fff" stroke="#b0bec5" stroke-width="3"/>
      <rect x="262" y="310" width="16" height="6" rx="3" fill="#b0bec5"/>
      <path d="M226 384 H314 Q312 420 284 424 L282 440 H258 L256 424 Q228 420 226 384Z" fill="#fff" stroke="#b0bec5" stroke-width="3"/>
      <ellipse cx="270" cy="384" rx="46" ry="10" fill="#eceff1" stroke="#b0bec5" stroke-width="3"/>
      <!-- pia e espelho -->
      <ellipse cx="420" cy="200" rx="44" ry="58" fill="#b3e5fc" stroke="#90a4ae" stroke-width="6"/>
      <path d="M396 176 L418 154 M402 196 L432 166" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      <rect x="378" y="328" width="84" height="18" rx="7" fill="#fff" stroke="#b0bec5" stroke-width="3"/>
      <rect x="408" y="346" width="24" height="94" fill="#fff" stroke="#b0bec5" stroke-width="3"/>
      <path d="M420 328 V312 H434" stroke="#90a4ae" stroke-width="5" fill="none"/>
      <!-- toalha -->
      <rect x="490" y="250" width="70" height="6" rx="3" fill="#78909c"/>
      <rect x="500" y="254" width="50" height="78" rx="4" fill="#f48fb1"/><rect x="500" y="312" width="50" height="6" fill="#f06292"/>
      <!-- banheira -->
      <rect x="800" y="352" width="160" height="80" rx="22" fill="#fff" stroke="#b0bec5" stroke-width="3"/>
      <rect x="816" y="430" width="10" height="10" fill="#b0bec5"/><rect x="930" y="430" width="10" height="10" fill="#b0bec5"/>
      <circle cx="840" cy="350" r="12" fill="#fff" stroke="#b3e5fc" stroke-width="2"/><circle cx="862" cy="342" r="9" fill="#fff" stroke="#b3e5fc" stroke-width="2"/><circle cx="884" cy="350" r="11" fill="#fff" stroke="#b3e5fc" stroke-width="2"/>
      <!-- a bruxa -->
      <g id="bruxa" class="hs" data-hs="bruxa"><g transform="translate(700,440)">
        <ellipse cx="0" cy="2" rx="46" ry="8" fill="rgba(0,0,0,.2)"/>
        <line x1="60" y1="-160" x2="46" y2="-20" stroke="#8d6e63" stroke-width="6" stroke-linecap="round"/>
        <path d="M34 -30 L58 -30 L68 0 L24 0Z" fill="#ffb300" stroke="#e69100" stroke-width="2"/>
        <path d="M-46 0 L-30 -105 Q0 -118 30 -105 L46 0 Z" fill="#7b1fa2"/>
        <path d="M-46 0 L-42 -14 L-30 -4 L-18 -14 L-6 -4 L6 -14 L18 -4 L30 -14 L42 -4 L46 0Z" fill="#4a148c"/>
        <rect x="-36" y="-72" width="72" height="9" fill="#ffca28"/>
        <path d="M24 -100 Q48 -90 52 -76" stroke="#7b1fa2" stroke-width="16" fill="none" stroke-linecap="round"/>
        <circle cx="54" cy="-74" r="8" fill="#9ccc65"/>
        <path d="M-24 -100 Q-46 -84 -44 -62" stroke="#7b1fa2" stroke-width="16" fill="none" stroke-linecap="round"/>
        <circle cx="-44" cy="-58" r="8" fill="#9ccc65"/>
        <path d="M-28 -146 Q-44 -104 -30 -92 L-20 -124Z" fill="#ff7043"/>
        <path d="M28 -146 Q44 -104 30 -92 L20 -124Z" fill="#ff7043"/>
        <circle cx="0" cy="-132" r="25" fill="#9ccc65"/>
        <circle cx="-9" cy="-136" r="3.4" fill="#212121"/><circle cx="10" cy="-136" r="3.4" fill="#212121"/>
        <path d="M-15 -144 L-4 -142 M4 -142 L15 -144" stroke="#33691e" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="-15" cy="-125" r="4" fill="#f48fb1" opacity=".7"/><circle cx="16" cy="-125" r="4" fill="#f48fb1" opacity=".7"/>
        <path d="M0 -134 L9 -123 L0 -124Z" fill="#7cb342"/><circle cx="6" cy="-127" r="1.6" fill="#558b2f"/>
        <path d="M-9 -118 Q0 -110 10 -118" stroke="#33691e" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="0" cy="-153" rx="50" ry="10" fill="#4a148c"/>
        <path d="M-28 -156 Q-10 -200 8 -238 Q16 -248 32 -236 Q14 -228 14 -200 L28 -156Z" fill="#4a148c"/>
        <path d="M-27 -170 L27 -170 L26 -160 L-27 -160Z" fill="#ffca28"/>
        <path d="M0 -172 l2.5 5 5.5 .8 -4 3.9 1 5.5 -5 -2.6 -5 2.6 1 -5.5 -4 -3.9 5.5 -.8Z" fill="#fff59d"/>
        <path class="spark" d="M-70 -170 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill="#ffeb3b"/>
        <path class="spark" style="animation-delay:-.5s" d="M76 -200 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#e1bee7"/>
        <path class="spark" style="animation-delay:-1s" d="M-60 -90 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#b388ff"/>
      </g></g>
    `,
    cozinha: `
      <rect width="960" height="440" fill="#c8e6c9"/>
      <rect y="250" width="960" height="174" fill="url(#tiles)"/>
      <rect y="424" width="960" height="16" fill="#80cbc4"/>
      <rect y="440" width="960" height="100" fill="url(#checker)"/>
      ${door({ id: 'portaCozSala', x: 30, color: '#a1887f', inside: '#ffe0b2' })}
      <circle cx="470" cy="120" r="32" fill="#fff" stroke="#546e7a" stroke-width="5"/>
      <line x1="470" y1="120" x2="470" y2="98" stroke="#263238" stroke-width="4" stroke-linecap="round"/>
      <line x1="470" y1="120" x2="486" y2="128" stroke="#263238" stroke-width="3" stroke-linecap="round"/>
      <rect x="290" y="196" width="116" height="244" rx="12" fill="#eceff1" stroke="#b0bec5" stroke-width="3"/>
      <line x1="290" y1="286" x2="406" y2="286" stroke="#b0bec5" stroke-width="3"/>
      <rect x="390" y="222" width="7" height="40" rx="3" fill="#90a4ae"/><rect x="390" y="300" width="7" height="60" rx="3" fill="#90a4ae"/>
      <circle cx="318" cy="230" r="8" fill="#ef5350"/><rect x="330" y="312" width="22" height="22" rx="3" fill="#ffca28" transform="rotate(-8 341 323)"/>
      <rect x="540" y="110" width="380" height="96" rx="8" fill="#a1887f"/>
      <line x1="667" y1="114" x2="667" y2="202" stroke="#795548" stroke-width="3"/><line x1="794" y1="114" x2="794" y2="202" stroke="#795548" stroke-width="3"/>
      <circle cx="652" cy="186" r="4" fill="#ffca28"/><circle cx="682" cy="186" r="4" fill="#ffca28"/><circle cx="808" cy="186" r="4" fill="#ffca28"/>
      <rect x="530" y="344" width="400" height="96" fill="#8d6e63"/>
      <line x1="663" y1="350" x2="663" y2="440" stroke="#6d4c41" stroke-width="3"/><line x1="796" y1="350" x2="796" y2="440" stroke="#6d4c41" stroke-width="3"/>
      <rect x="590" y="384" width="40" height="5" rx="2" fill="#ffca28"/><rect x="710" y="384" width="40" height="5" rx="2" fill="#ffca28"/><rect x="840" y="384" width="40" height="5" rx="2" fill="#ffca28"/>
      <rect x="520" y="330" width="420" height="16" rx="4" fill="#d7ccc8"/>
      <rect x="566" y="330" width="74" height="8" fill="#90a4ae"/>
      <path d="M600 330 V300 Q600 290 612 290 H624 V298" stroke="#90a4ae" stroke-width="6" fill="none"/>
      <!-- cofre com teclado de senha -->
      <g id="cofre" class="hs" data-hs="cofre">
        <rect x="644" y="324" width="16" height="8" rx="2" fill="#263238"/><rect x="732" y="324" width="16" height="8" rx="2" fill="#263238"/>
        <rect x="636" y="206" width="120" height="122" rx="10" fill="#546e7a" stroke="#37474f" stroke-width="3"/>
        <rect x="648" y="218" width="96" height="98" rx="5" fill="#1c2a33"/>
        <rect x="648" y="286" width="96" height="4" fill="#455a64"/>
        <g id="choco">
          <rect x="656" y="293" width="50" height="21" rx="2" fill="#5d4037"/>
          <path d="M684 293V314M695 293V314M676 303.5H706" stroke="#3e2723" stroke-width="1.5"/>
          <rect x="656" y="293" width="20" height="21" rx="2" fill="#e53935"/>
          <path d="M660 300H672M660 306H670" stroke="#ffcdd2" stroke-width="2"/>
        </g>
        <g id="notaCofre"><g transform="translate(712,250)">
          <rect width="22" height="30" rx="2" fill="#fffde7" stroke="#bcaaa4" stroke-width="1.5"/>
          <rect y="12" width="22" height="5" fill="#e53935"/>
        </g></g>
        <g class="safe-door">
          <rect x="644" y="214" width="104" height="106" rx="7" fill="#78909c" stroke="#455a64" stroke-width="3"/>
          <rect x="652" y="222" width="88" height="90" rx="5" fill="none" stroke="#90a4ae" stroke-width="2"/>
          <rect x="660" y="228" width="44" height="16" rx="3" fill="#263238"/>
          <g fill="#80cbc4"><circle cx="668" cy="236" r="2"/><circle cx="676" cy="236" r="2"/><circle cx="684" cy="236" r="2"/><circle cx="692" cy="236" r="2"/></g>
          <circle id="led" cx="724" cy="236" r="5" fill="#ef5350" stroke="#fff" stroke-width="1.5"/>
          <circle cx="684" cy="272" r="20" fill="#cfd8dc" stroke="#455a64" stroke-width="3"/>
          <path d="M684 254V259M684 285V290M666 272H671M697 272H702M671 259L674 262M697 259L694 262" stroke="#455a64" stroke-width="2"/>
          <circle cx="684" cy="272" r="6" fill="#455a64"/>
          <rect x="720" y="254" width="9" height="34" rx="4" fill="#b0bec5" stroke="#455a64" stroke-width="2"/>
          <text x="696" y="308" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="11" fill="#eceff1" letter-spacing="2">COFRE</text>
        </g>
      </g>
    `,
  };

  // =========================================================
  //  CENAS: posição inicial, objetivo e pontos interativos
  // =========================================================
  const spotHotspots = Object.fromEntries(Object.entries(SPOTS).map(([id, s]) =>
    [id, { x: s.x, label: s.label, tipY: s.tipY, enabled: () => !!state.dica, act: () => searchSpot(id) }]));

  const SCENES = {
    quarto: {
      nome: 'Quarto', start: 220,
      hotspots: {
        ...spotHotspots,
        portaQuarto: { x: 475, tipY: 190, label: 'Porta (ir para a sala)', enabled: () => state.quartoAberto,
          act: () => goThroughDoor('portaQuarto', 'sala', '🛋️ Sala', 270, 'portaQ') },
        janelaQuarto: { x: 770, label: 'Janela do quarto', tipY: 112, act: () => jumpWindow() },
      },
    },
    fora: {
      nome: 'Lado de fora', start: 150,
      hotspots: {
        tapeteSala: { x: 330, label: 'Tapete da porta', tipY: 425, act: () => liftMat() },
        portaSala: { x: 470, label: 'Porta da sala', tipY: 140, act: () => salaDoor() },
        janelaSala: { x: 725, label: 'Janela da sala', tipY: 160, act: () => closedWindow() },
      },
    },
    sala: {
      nome: 'Sala', start: 800,
      hotspots: {
        gato: { x: 195, label: 'Gato preto (fazer carinho)', tipY: 282, act: () => petCat() },
        portaQ: { x: 270, label: 'Porta "QUARTO"', tipY: 110, act: () => goThroughDoor('portaQ', 'quarto', '🛏️ Quarto', 475, 'portaQuarto') },
        portaBan: { x: 480, label: 'Porta "BANHEIRO"', tipY: 110, act: () => goThroughDoor('portaBan', 'banheiro', '🚿 Banheiro', 85, 'portaBanSala') },
        portaC: { x: 690, label: 'Porta "COZINHA"', tipY: 110, act: () => goThroughDoor('portaC', 'cozinha', '🍳 Cozinha', 85, 'portaCozSala') },
      },
    },
    banheiro: {
      nome: 'Banheiro', start: 85,
      hotspots: {
        portaBanSala: { x: 85, label: 'Porta (voltar para a sala)', tipY: 190, act: () => goThroughDoor('portaBanSala', 'sala', '🛋️ Sala', 480, 'portaBan') },
        bruxa: { x: 610, label: 'Bruxa', tipY: 180, act: () => talkWitch() },
      },
    },
    cozinha: {
      nome: 'Cozinha', start: 85,
      hotspots: {
        portaCozSala: { x: 85, label: 'Porta (voltar para a sala)', tipY: 190, act: () => goThroughDoor('portaCozSala', 'sala', '🛋️ Sala', 690, 'portaC') },
        cofre: { x: 590, label: 'Cofre (pede senha)', tipY: 186, act: () => useCofre() },
      },
    },
  };
  const labelOf = (hs) => (typeof hs.label === 'function' ? hs.label() : hs.label);
  const isOn = (hs) => !hs.enabled || hs.enabled();
  // Liga/desliga os objetos clicáveis da cena atual
  function updateHotspots() {
    for (const [id, hs] of Object.entries(SCENES[state.scene].hotspots)) {
      const e = el(id); if (e) e.classList.toggle('off', !isOn(hs));
    }
  }

  function objetivo() {
    const s = state, dicaTxt = s.dica ? ` 🧙 Dica da bruxa: "${SPOTS[s.spot].enigma}"` : '';
    switch (s.scene) {
      case 'quarto':
        if (!s.saiuQuarto) return '🎯 Objetivo: sair do quarto. A porta está trancada... o único jeito é a janela!';
        if (s.senhaFound) return '📝 Senha guardada! Volte pela porta e vá até a cozinha.';
        return s.dica ? '🔍 Procure a senha aqui no quarto!' + dicaTxt : '🤔 Ainda não sei o que procurar aqui... será que alguém na casa pode ajudar?';
      case 'fora':
        return s.hasKey ? '🔑 Você tem a chave! Abra a porta da sala.' : '🎯 Entre na sala. A porta está trancada... será que tem uma chave por perto?';
      case 'sala':
        if (s.senhaFound) return '📝 Você tem a senha! Vá até a cozinha abrir o cofre.';
        if (s.dica) return '🎯 Volte ao quarto e procure a senha.' + dicaTxt;
        return '🎯 Três portas! Explore a casa: a cozinha fica por aqui... e quem está no banheiro? 🤔';
      case 'banheiro':
        return s.dica ? '🧙 A bruxa já deu a dica:' + dicaTxt.replace(' 🧙 Dica da bruxa:', '') : '🧙 Uma bruxa no banheiro?! Fale com ela.';
      case 'cozinha':
        return s.senhaFound ? `🔐 Digite a senha ${s.senha} no cofre!` : '🔐 O cofre pede uma senha de 3 dígitos... onde será que ela está?';
    }
    return '';
  }
  const refreshObjective = () => { $('#objective').textContent = objetivo(); };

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
    'algoritmo "AbrirCofre"',
    'inicio',
    '  local <- "quarto"',
    '  se portaQuarto.trancada entao',
    '    pularJanela("quarto")',
    '  fimse',
    '  se portaSala.trancada entao',
    '    chave <- procurar("tapete")',
    '    abrir(portaSala, chave)',
    '  fimse',
    '  dica <- falarCom("bruxa")',
    '  senha <- procurar(dica)',
    '  local <- "cozinha"',
    '  repita',
    '    tentativa <- digitar()',
    '  ate tentativa = senha',
    '  abrirCofre()',
    'fim',
  ];
  const L = {
    inicio: 1, local: 2, ifQuarto: 3, pulaQuarto: 4, ifSala: 6, chave: 7, abrir: 8,
    dica: 10, senha: 11, cozinha: 12, repita: 13, digitar: 14, ate: 15, abreCofre: 16, fim: 17,
  };

  function highlightCode(src) {
    const esc = src.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return esc.replace(/("[^"]*")|(\/\/.*$)|(&lt;-)|\b(algoritmo|inicio|fimse|fim|senao|se|entao|repita|ate)\b|(\w+)(?=\()/g,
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
  codeEl.innerHTML = CODE.map((line, i) =>
    `<li data-l="${i}"><span class="ln">${i + 1}</span><code>${highlightCode(line)}</code><span class="badge"></span></li>`).join('');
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

  function setVar(id, val) {
    const e = $(id);
    if (e.textContent === String(val)) return;
    e.textContent = val;
    e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash');
  }

  const logEl = $('#log');
  function log(txt, kind = '') {
    const li = document.createElement('li');
    li.className = kind; li.innerHTML = txt;
    logEl.prepend(li);
    while (logEl.children.length > 40) logEl.lastChild.remove();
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
      key() { tone(880, 0.05, 'square', 0.04); },
      locked() { tone(150, 0.12, 'square', 0.07); tone(120, 0.16, 'square', 0.07, 0, 0.14); },
      nada() { tone(220, 0.15, 'triangle', 0.08, 0.7); },
      open() { tone(260, 0.3, 'triangle', 0.08, 1.8); },
      jump() { tone(240, 0.38, 'sine', 0.14, 3); },
      land() { tone(110, 0.14, 'sine', 0.18, 0.5); },
      wrong() { [330, 247].forEach((f, i) => tone(f, 0.2, 'sawtooth', 0.06, 0, i * 0.15)); },
      good() { [660, 880, 1175].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, 0, i * 0.1)); },
      purr() { for (let i = 0; i < 12; i++) tone(48 + (i % 2) * 6, 0.11, 'sawtooth', 0.05, 0, i * 0.1); },
      meow() { tone(700, 0.35, 'triangle', 0.08, 0.6, 0.05); },
      magic() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'sine', 0.07, 1.02, i * 0.09)); },
      safe() { tone(140, 0.15, 'square', 0.08); tone(70, 0.45, 'sawtooth', 0.06, 1.5, 0.18); },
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
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // Balão de fala (do robô ou da bruxa)
  let bubbleTimer = null, bubbleAnchor = null;
  function say(text, ms = 2600, anchor = null, waitAll = false) {
    clearTimeout(bubbleTimer);
    bubbleAnchor = anchor;
    bubble.innerHTML = text;
    bubble.classList.toggle('witch', !!anchor);
    bubble.classList.add('show');
    positionBubble();
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms);
    return sleep(waitAll ? ms : Math.min(ms, 1400));
  }
  function positionBubble() {
    if (bubbleAnchor) {
      bubble.style.left = pct(clamp(bubbleAnchor.x, 240, 720), W);
      bubble.style.top = pct(bubbleAnchor.top, H);
      return;
    }
    bubble.style.left = pct(clamp(state.x, 240, 720), W);
    bubble.style.top = pct(FLOOR + state.y - 190 * state.scale, H);
  }
  const WITCH = { x: 700, top: 186 };

  function showTip(id, withKey) {
    const hs = SCENES[state.scene].hotspots[id];
    if (!hs || !isOn(hs)) return;
    tip.innerHTML = labelOf(hs) + (withKey ? ' <kbd>Espaço</kbd>' : '');
    tip.style.left = pct(clamp(hs.x, 150, 810), W);
    tip.style.top = pct(hs.tipY, H);
    tip.classList.add('show');
  }
  function hideTip() { tip.classList.remove('show'); }

  async function fadeTo(sceneName, label) {
    fadeEl.querySelector('span').textContent = label || SCENES[sceneName].nome;
    fadeEl.classList.add('show');
    await sleep(600);
    showScene(sceneName);
    await sleep(400);
    fadeEl.classList.remove('show');
    await sleep(250);
  }

  function showScene(name) {
    document.querySelectorAll('.scene').forEach((g) => (g.style.display = 'none'));
    $('#scene-' + name).style.display = '';
    state.scene = name;
    state.x = SCENES[name].start;
    state.y = 0; state.scale = 1; state.opacity = 1;
    $('#hudRoom').textContent = '📍 ' + SCENES[name].nome;
    setVar('#vLocal', `"${name}"`);
    if (state.near && el(state.near)) el(state.near).classList.remove('near');
    state.near = null;
    updateHotspots();
    refreshObjective();
    hideTip();
  }

  function restartAnim(id, cls, ms) {
    const e = el(id); if (!e) return;
    e.classList.remove(cls); void e.getBBox(); e.classList.add(cls);
    setTimeout(() => e.classList.remove(cls), ms);
  }
  const shake = (id) => restartAnim(id, 'shake', 600);
  const glow = (id) => restartAnim(id, 'hint-glow', 3200);

  function showItem(id) { el(id).classList.add('show'); }

  // =========================================================
  //  AÇÕES DO JOGO
  // =========================================================

  // --- Quarto ---
  async function jumpWindow() {
    hl(L.ifQuarto); badge(L.ifQuarto, 'trancada = verdadeiro ✔', 't');
    await sleep(300);
    hl(L.pulaQuarto);
    state.facing = 1;
    el('janelaQuarto').classList.add('open'); sfx.open();
    await sleep(450);
    await tween(160, (t) => { state.squash = t; });
    sfx.jump();
    const x0 = state.x, y1 = 286 - FLOOR;
    await tween(620, (t) => {
      state.squash = 0;
      state.x = x0 + (770 - x0) * t;
      state.y = y1 * t - Math.sin(Math.PI * t) * 90;
    }, easeInOut);
    await tween(320, (t) => { state.scale = 1 - 0.55 * t; state.opacity = 1 - t; state.y = y1 - 25 * t; });
    log('🪟 Pulou a <b>janela do quarto</b>', 'warn');
    state.saiuQuarto = true;
    await fadeTo('fora', '🌳 Lado de fora');
    hl(L.ifSala);
    await appearFrom(125, 300 - FLOOR, 160);
    if (!state.salaAberta) await say('Ufa, saí do quarto! Agora preciso entrar na sala. 🏠');
  }

  async function searchSpot(id) {
    const s = SPOTS[id];
    hl(L.senha);
    shake(id);
    if (id === state.spot && !state.senhaFound) {
      state.senhaFound = true;
      const b = el('bilhete');
      b.setAttribute('transform', `translate(${s.note[0]},${s.note[1]})`);
      b.style.display = '';
      sfx.good();
      setVar('#vSenha', `"${state.senha}"`);
      badge(L.senha, `senha = ${state.senha} ✔`, 't');
      $('#noteCode').textContent = state.senha;
      noteEl.classList.add('show');
      $('#invPassCode').textContent = state.senha;
      showItem('invPass');
      log(`📝 Achou um bilhete no(a) <b>${s.nome}</b>: senha <b>${state.senha}</b>`, 'good');
      await sleep(2600);
      noteEl.classList.remove('show');
      await say('Achei a senha! 📝 Agora é só ir até a cozinha!', 2600);
      refreshObjective();
    } else if (id === state.spot) {
      await say('Já peguei o bilhete daqui! 📝');
    } else {
      sfx.nada();
      log(`🔍 Procurou no(a) <b>${s.nome}</b>: nada`);
      await say(['Nada aqui... 🤔', 'Hmm, vazio. 🧐', 'Não está aqui... 🙃'][(Math.random() * 3) | 0]);
    }
  }

  // --- Lado de fora ---
  async function salaDoor() {
    if (state.salaAberta) {
      return goThroughDoor('portaSala', 'sala', '🛋️ Sala', 885, 'portaEntrada');
    }
    hl(L.ifSala); badge(L.ifSala, 'trancada = verdadeiro ✔', 't');
    if (!state.hasKey) {
      sfx.locked(); shake('portaSala');
      log('🚪 Tentou a <b>porta da sala</b>: trancada!', 'bad');
      await say('Trancada! 🔒 Será que tem uma chave escondida por aqui?', 2800);
      glow('tapeteSala');
      return;
    }
    await sleep(300);
    hl(L.abrir);
    sfx.key();
    el('portaSala').classList.add('unlocked');
    state.salaAberta = true;
    log('🔓 Abriu a <b>porta da sala</b> com a chave', 'good');
    await say('Click! 🔓 Abriu!', 1200);
    await goThroughDoor('portaSala', 'sala', '🛋️ Sala', 885, 'portaEntrada');
    await say('Três portas! A cozinha é por aqui... mas quem será que está no banheiro? 🤔', 3200);
  }

  async function liftMat() {
    state.facing = 1;
    if (state.hasKey) { await say('Só tem poeira aqui agora. 🧹'); return; }
    hl(L.chave);
    el('mat').classList.add('lifted');
    await sleep(450);
    const chave = el('chave');
    chave.setAttribute('opacity', 1);
    sfx.good();
    await sleep(650);
    // a chave "voa" para o robô
    await tween(450, (t) => {
      chave.setAttribute('transform', `translate(${(state.x - 424) * t},${-90 * t})`);
      chave.setAttribute('opacity', 1 - t * 0.9);
    }, easeInOut);
    chave.setAttribute('opacity', 0);
    el('mat').classList.remove('lifted');
    state.hasKey = true;
    setVar('#vChave', 'verdadeiro');
    badge(L.chave, 'chave encontrada ✔', 't');
    showItem('invKey');
    log('🔑 Achou a <b>chave</b> embaixo do tapete!', 'good');
    refreshObjective();
    await say('Uma chave embaixo do tapete! 🔑', 2400);
    glow('portaSala');
  }

  async function closedWindow() {
    sfx.locked(); shake('janelaSala');
    log('🪟 <b>Janela da sala</b>: fechada por dentro', 'bad');
    await say('Essa janela está fechada por dentro! 🔒', 2400);
  }

  // --- Portas entre cômodos ---
  async function goThroughDoor(doorId, toScene, label, arriveX, arriveDoorId) {
    el(doorId).classList.add('open'); sfx.open();
    await sleep(450);
    state.facing = 1;
    await tween(330, (t) => { state.scale = 1 - 0.18 * t; state.opacity = 1 - t; state.y = -6 * t; });
    if (toScene === 'quarto') {
      state.quartoAberto = true;
      el('portaQuarto').classList.add('unlocked');
    }
    await fadeTo(toScene, label);
    el(doorId).classList.remove('open');
    state.x = arriveX; state.opacity = 0; state.scale = 0.85;
    if (arriveDoorId) el(arriveDoorId).classList.add('open');
    await tween(380, (t) => { state.opacity = t; state.scale = 0.85 + 0.15 * t; state.y = 0; });
    if (arriveDoorId) setTimeout(() => el(arriveDoorId).classList.remove('open'), 250);
    log(`🚶 Foi para: <b>${SCENES[toScene].nome}</b>`);
    if (toScene === 'cozinha') { hl(L.cozinha); if (!state.senhaFound) say('Cheguei na cozinha! O cofre está ali. 🔐'); }
    if (toScene === 'banheiro' && !state.dica) {
      state.facing = 1;
      await say('Uma BRUXA no banheiro?! 😱', 2000);
    }
    if (toScene === 'quarto' && state.dica && !state.senhaFound) await say('A bruxa disse: ' + SPOTS[state.spot].enigma, 3000);
  }

  async function appearFrom(x0, y0, xEnd) {
    state.x = x0; state.y = y0; state.scale = 0.5; state.opacity = 0;
    state.facing = xEnd >= x0 ? 1 : -1;
    await tween(520, (t) => {
      state.opacity = Math.min(1, t * 3);
      state.scale = 0.5 + 0.5 * t;
      state.x = x0 + (xEnd - x0) * t;
      state.y = y0 * (1 - t) - Math.sin(Math.PI * t) * 60;
    });
    state.y = 0; state.scale = 1; state.opacity = 1;
    sfx.land();
    await tween(180, (t) => { state.squash = Math.sin(Math.PI * t); });
    state.squash = 0;
  }

  // --- Sala: o gato preto ---
  const CAT = { x: 126, top: 292 };
  let carinhos = 0;
  function hearts(x, y, n = 4) {
    const layer = el('scene-' + state.scene);
    for (let i = 0; i < n; i++) {
      const h = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      h.setAttribute('d', 'M0 4 C-8 -4 -4 -10 0 -5 C4 -10 8 -4 0 4Z');
      h.setAttribute('fill', ['#ff5c7a', '#ff80ab', '#e040fb'][i % 3]);
      layer.appendChild(h);
      const dx = -20 + Math.random() * 40, delay = i * 180;
      setTimeout(() => tween(1100, (t) => {
        h.setAttribute('transform', `translate(${x + dx * t},${y - 60 * t}) scale(${1 + t * 0.6})`);
        h.setAttribute('opacity', 1 - t);
      }).then(() => h.remove()), delay);
    }
  }
  async function petCat() {
    state.facing = -1;
    state.armLock = true;
    el('gatoOlhos').style.display = 'none';
    el('gatoFeliz').style.display = '';
    sfx.purr();
    hearts(126, 300, 5);
    const falas = ['Purrrr... 😻', 'Miau! 💜', 'Mrrrrow~ 😽', 'Prrr prrr... 🐾'];
    say(falas[carinhos % falas.length], 2000, CAT);
    await tween(1300, (t) => {
      armF.setAttribute('transform', `rotate(${-110 + Math.sin(t * Math.PI * 6) * 10} 40 -84)`);
    });
    carinhos++;
    state.armLock = false;
    el('gatoFeliz').style.display = 'none';
    el('gatoOlhos').style.display = '';
    log(`🐈‍⬛ Fez carinho no gato (${carinhos}x)`);
    if (carinhos === 3) { sfx.meow(); await say('O gato gostou de você! 🖤', 1800); }
  }

  // --- Banheiro: a bruxa ---
  async function talkWitch() {
    state.facing = 1;
    hl(L.dica);
    const s = SPOTS[state.spot];
    sfx.magic();
    if (!state.dica) {
      await say(`Hihihi! Olá, ${esc(state.nome)}... quer abrir o cofre, é? 🧙‍♀️`, 2600, WITCH, true);
      await say('O cofre da cozinha só abre com uma <b>senha de 3 dígitos</b>...', 3200, WITCH, true);
      await say(`Ela está escondida no seu <b>quarto</b>: <i>${s.enigma}</i>`, 4200, WITCH, true);
      state.dica = s.nome;
      setVar('#vDica', `"${s.nome}"`);
      badge(L.dica, 'dica recebida ✔', 't');
      log(`🧙 A bruxa deu a dica: <i>${s.enigma}</i>`, 'warn');
      log('🔓 Objetos do <b>quarto</b> liberados para procurar!', 'good');
      updateHotspots();
      refreshObjective();
      await say('Obrigado, bruxa! Vou procurar no quarto! 🙏', 2200);
    } else {
      await say(`De novo? Hihihi... <i>${s.enigma}</i>`, 3200, WITCH, true);
    }
  }

  // --- Cozinha: cofre com senha ---
  async function useCofre() {
    state.facing = 1;
    hl(L.repita);
    if (!state.senhaFound) await say('Hmm, pede uma senha de 3 dígitos... 🤔', 1800);
    const ok = await openKeypad();
    if (ok) await openSafe();
    else if (!state.senhaFound) await say('Preciso descobrir essa senha... alguém na casa deve saber! 🕵️', 2800);
  }

  // Teclado numérico
  const kp = { digits: [], resolve: null };
  const kpGrid = $('#kpGrid'), kpDisp = $('#kpDisplay'), kpMsg = $('#kpMsg');
  kpGrid.innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✔']
    .map((k) => `<button type="button" data-k="${k}" class="${k === '✔' ? 'ok' : ''}">${k}</button>`).join('');
  function kpRender() {
    [...kpDisp.children].forEach((sp, i) => (sp.textContent = kp.digits[i] ?? ''));
  }
  function openKeypad() {
    kp.digits = []; kpRender();
    kpDisp.className = 'kp-display';
    kpMsg.className = ''; kpMsg.textContent = 'Digite a senha de 3 dígitos';
    $('#keypad').classList.add('show');
    state.keypadOpen = true;
    hl(L.digitar);
    return new Promise((r) => (kp.resolve = r));
  }
  function closeKeypad(result) {
    $('#keypad').classList.remove('show');
    state.keypadOpen = false;
    const r = kp.resolve; kp.resolve = null; r && r(result);
  }
  async function kpPress(k) {
    if (!state.keypadOpen || kpDisp.classList.contains('ok')) return;
    if (/^\d$/.test(k)) { if (kp.digits.length < 3) { kp.digits.push(k); sfx.key(); } kpDisp.className = 'kp-display'; }
    else if (k === '⌫') { kp.digits.pop(); sfx.click(); }
    else if (k === '✔') {
      if (kp.digits.length < 3) { kpMsg.className = 'bad'; kpMsg.textContent = 'A senha tem 3 dígitos!'; return; }
      const tentativa = kp.digits.join('');
      state.tentativas++;
      setVar('#vTent', `"${tentativa}"`);
      hl(L.ate);
      if (tentativa === state.senha) {
        badge(L.ate, 'verdadeiro ✔', 't');
        kpDisp.className = 'kp-display ok';
        kpMsg.className = 'good'; kpMsg.textContent = 'Senha correta! 🔓';
        el('led').setAttribute('fill', '#66bb6a');
        sfx.good();
        log(`✅ Digitou <b>${tentativa}</b>: senha correta!`, 'good');
        await sleep(900);
        closeKeypad(true);
      } else {
        badge(L.ate, 'falso ✘ → repita', 'f');
        kpDisp.className = 'kp-display err';
        kpMsg.className = 'bad'; kpMsg.textContent = 'Senha incorreta! Tente de novo.';
        sfx.wrong();
        log(`❌ Digitou <b>${tentativa}</b>: senha errada`, 'bad');
        await sleep(700);
        kp.digits = []; kpRender();
        hl(L.digitar);
      }
    }
    kpRender();
  }
  kpGrid.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) kpPress(b.dataset.k); });
  $('#kpClose').addEventListener('click', () => closeKeypad(false));

  async function openSafe() {
    hl(L.abreCofre);
    state.facing = 1;
    state.armLock = true;
    armF.setAttribute('transform', 'rotate(-80 40 -84)');
    sfx.safe();
    await sleep(350);
    el('cofre').classList.add('open');
    await sleep(900);
    state.armLock = false;
    sfx.good();
    log('🔓 <b>Cofre aberto!</b> Dentro tinha um bilhete e um chocolate 🍫', 'good');
    hl(L.fim);
    // o bilhete sai do cofre
    const nota = el('notaCofre');
    await tween(900, (t) => {
      const dx = (480 - 723) * t, dy = (190 - 265) * t - Math.sin(Math.PI * t) * 60, k = 1 + 2 * t;
      nota.setAttribute('transform', `translate(${dx},${dy}) translate(723,265) scale(${k}) rotate(${-10 * t}) translate(-723,-265)`);
    }, easeInOut);
    for (let i = 0; i < 2; i++) await tween(380, (t) => { state.y = -Math.sin(Math.PI * t) * 50; });
    state.y = 0;
    await say('O cofre abriu! Tem um bilhete... e um chocolate! 🍫', 2000);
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
    $('#stAcoes').textContent = state.acoes;
    $('#stTent').textContent = state.tentativas;
    $('#winLetter').textContent = `Parabéns ${state.nome}, por toda a dedicação. Aprecie o seu chocolate`;
    $('#winMsg').innerHTML = state.tentativas === 1
      ? 'Senha certa <b>de primeira</b>! 🎯'
      : `Senha certa na <b>${state.tentativas}ª tentativa</b>! 💪`;
    setTimeout(() => $('#win').classList.add('show'), 900);
  }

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
    if (!hs || !isOn(hs)) return;
    state.busy = true;
    hideTip();
    sfx.click();
    state.acoes++; setVar('#vAcoes', state.acoes);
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
    state.target = clamp(svgPoint(e).x, MINX, MAXX); state.onArrive = null;
  });
  svg.addEventListener('mouseover', (e) => {
    const hsEl = e.target.closest('[data-hs]');
    if (hsEl && hsEl.dataset.hs && !state.busy) showTip(hsEl.dataset.hs, false);
  });
  svg.addEventListener('mouseout', (e) => {
    const hsEl = e.target.closest('[data-hs]');
    if (hsEl && !(e.relatedTarget && hsEl.contains(e.relatedTarget)) && !state.near) hideTip();
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (e.target && e.target.tagName === 'INPUT') return;
    if (state.keypadOpen) {
      if (/^\d$/.test(k)) kpPress(k);
      else if (k === 'Backspace') kpPress('⌫');
      else if (k === 'Enter') kpPress('✔');
      else if (k === 'Escape') closeKeypad(false);
      e.preventDefault();
      return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' ', 'Enter'].includes(k) && state.started) e.preventDefault();
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') state.keys.left = true;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') state.keys.right = true;
    if ((k === ' ' || k === 'Enter' || k === 'ArrowUp' || k === 'w' || k === 'W') && !e.repeat) {
      if (!state.started) { if ($('#intro').classList.contains('show')) { e.preventDefault(); begin(); } return; }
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

    if (moving) state.walkT += dt * 11; else state.walkT = 0;
    const s = Math.sin(state.walkT);
    const bob = moving ? -Math.abs(s) * 5 : Math.sin(now / 500) * 1.5;
    const sq = state.squash || 0;
    rBody.setAttribute('transform', `translate(0,${bob}) scale(${1 + sq * 0.08},${1 - sq * 0.12})`);
    legL.setAttribute('transform', `translate(0,${moving ? -Math.max(0, s) * 7 : 0})`);
    legR.setAttribute('transform', `translate(0,${moving ? -Math.max(0, -s) * 7 : 0})`);
    if (!state.armLock) {
      if (moving) {
        armF.setAttribute('transform', `rotate(${s * 28} 40 -84)`);
        armB.setAttribute('transform', `rotate(${-s * 28} -40 -84)`);
      } else {
        armF.removeAttribute('transform');
        armB.removeAttribute('transform');
      }
    }
    blinkT += dt;
    const blink = blinkT % 3.4 > 3.25 ? 0.15 : 1;
    rEyes.setAttribute('transform', `translate(0,-126) scale(1,${blink}) translate(0,126)`);

    robot.setAttribute('transform', `translate(${state.x},${FLOOR + state.y}) scale(${state.scale})`);
    robot.style.opacity = state.opacity;
    rFlip.setAttribute('transform', `scale(${state.facing},1)`);

    if (bubble.classList.contains('show')) positionBubble();

    // hotspot mais próximo (para o teclado)
    let near = null;
    if (!state.busy && state.started && !state.won) {
      let best = 60;
      for (const [id, hs] of Object.entries(SCENES[state.scene].hotspots)) {
        if (!isOn(hs)) continue;
        const d = Math.abs(hs.x - state.x);
        if (d < best) { best = d; near = id; }
      }
    }
    if (near !== state.near) {
      if (state.near && el(state.near)) el(state.near).classList.remove('near');
      state.near = near;
      if (near) { el(near).classList.add('near'); showTip(near, true); } else hideTip();
    }

    if (state.started && !state.won) $('#hudTime').textContent = '⏱ ' + fmtTime(now - state.t0);
    requestAnimationFrame(loop);
  }

  // =========================================================
  //  INÍCIO / REINÍCIO
  // =========================================================
  function resetAll() {
    carinhos = 0;
    Object.assign(state, {
      acoes: 0, tentativas: 0, won: false, armLock: false,
      saiuQuarto: false, hasKey: false, salaAberta: false, quartoAberto: false,
      dica: null, senhaFound: false, keypadOpen: false,
    });
    // sorteia a senha e o esconderijo a cada partida
    state.senha = String(100 + Math.floor(Math.random() * 900));
    const ids = Object.keys(SPOTS);
    state.spot = ids[Math.floor(Math.random() * ids.length)];

    $('#keypad').classList.remove('show');
    document.querySelectorAll('.door.open, .win.open').forEach((e) => { if (!e.id.endsWith('Fora')) e.classList.remove('open'); });
    document.querySelectorAll('.unlocked').forEach((e) => e.classList.remove('unlocked'));
    el('bilhete').style.display = 'none';
    el('chave').setAttribute('opacity', 0); el('chave').removeAttribute('transform');
    el('mat').classList.remove('lifted');
    el('cofre').classList.remove('open');
    el('notaCofre').removeAttribute('transform');
    el('led').setAttribute('fill', '#ef5350');
    armF.removeAttribute('transform');
    ['invKey', 'invPass'].forEach((id) => el(id).classList.remove('show'));
    noteEl.classList.remove('show');
    resetCode();
    logEl.innerHTML = '';
    setVar('#vChave', 'falso'); setVar('#vDica', 'nulo'); setVar('#vSenha', 'nulo');
    setVar('#vTent', 'nulo'); setVar('#vAcoes', 0);
    $('#hudTime').textContent = '⏱ 00:00';
    const c = el('confetti'); if (c) c.remove();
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
    await say(`Oi, ${esc(state.nome)}! 👋 Preciso abrir o cofre que fica na cozinha!`, 3000);
    state.busy = false;
  }

  // Pede o nome antes de começar
  const nomeInput = $('#nomeInput'), nomeErr = $('#nomeErr');
  function begin() {
    const nome = nomeInput.value.trim().replace(/\s+/g, ' ');
    if (!nome) {
      nomeErr.textContent = 'Digite seu nome para começar 🙂';
      nomeInput.classList.remove('shake-input'); void nomeInput.offsetWidth; nomeInput.classList.add('shake-input');
      nomeInput.focus();
      return;
    }
    nomeErr.textContent = '';
    state.nome = nome;
    nomeInput.blur();
    startGame();
  }
  nomeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); begin(); } });
  $('#btnStart').addEventListener('click', begin);
  $('#btnAgain').addEventListener('click', startGame);
  $('#btnRestart').addEventListener('click', () => {
    if (state.busy && state.started && !state.won && !state.keypadOpen) return;
    if (state.keypadOpen) closeKeypad(false);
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
  showScene('quarto');
  requestAnimationFrame(loop);
})();
