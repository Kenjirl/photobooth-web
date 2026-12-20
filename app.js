'use strict';

// pad 0 = edge to edge. lead = a blank paper column on the left with one small photo centred in it.
const LAYOUTS = {
  strip4:        { label: 'Strip',        cols: 1, rows: 4, cellW: 560, cellH: 420 },
  'strip4-tall': { label: 'Tall strip',   cols: 1, rows: 4, cellW: 420, cellH: 560 },
  'strip4-bleed':{ label: 'Edge to edge', cols: 1, rows: 4, cellW: 420, cellH: 560, pad: 0, gap: 6 },
  grid4:         { label: 'Grid',         cols: 2, rows: 2, cellW: 480, cellH: 600 },
  'grid4-bleed': { label: 'Edge to edge', cols: 2, rows: 2, cellW: 480, cellH: 600, pad: 0, gap: 6 },
  'grid4-wide':  { label: 'Wide border',  cols: 2, rows: 2, cellW: 420, cellH: 525, pad: 100 },
  strip3:        { label: 'Strip',        cols: 1, rows: 3, cellW: 560, cellH: 420 },
  'strip3-bleed':{ label: 'Edge to edge', cols: 1, rows: 3, cellW: 560, cellH: 420, pad: 0, gap: 6 },
  row3:          { label: 'Row',          cols: 3, rows: 1, cellW: 400, cellH: 500 },
  strip2:        { label: 'Strip',        cols: 1, rows: 2, cellW: 480, cellH: 640 },
  row2:          { label: 'Side by side', cols: 2, rows: 1, cellW: 480, cellH: 640 },
  duo:           { label: 'Big + small',  cols: 1, rows: 1, cellW: 600, cellH: 800, pad: 0, gap: 0, lead: 600 },
  grid6:         { label: 'Grid',         cols: 2, rows: 3, cellW: 480, cellH: 360 },
  'grid6-square':{ label: 'Square grid',  cols: 2, rows: 3, cellW: 440, cellH: 440 },
  mosaic5:       { label: 'Big + grid',   cols: 2, rows: 2, cellW: 320, cellH: 426, pad: 0, gap: 6, lead: 640 },
  grid9:         { label: 'Grid',         cols: 3, rows: 3, cellW: 360, cellH: 480, pad: 20, gap: 10 },
  single:        { label: 'Polaroid',     cols: 1, rows: 1, cellW: 800, cellH: 800 },
};
const MAX_SHOTS = 9;
const PAD = 40, GAP = 20, FOOTER = 150;

const FILTERS = {
  Normal:  'none',
  'B&W':   'grayscale(1) contrast(1.1)',
  Vintage: 'sepia(.45) contrast(.95) brightness(1.05) saturate(.85)',
  Warm:    'saturate(1.25) hue-rotate(-8deg) brightness(1.05)',
  Cool:    'saturate(.9) hue-rotate(12deg) brightness(1.03)',
  Fade:    'contrast(.82) brightness(1.12) saturate(.7)',
};

const solid = c => ({ swatch: c, paint: (x, W, H) => { x.fillStyle = c; x.fillRect(0, 0, W, H); } });
const TEMPLATES = {
  White: solid('#ffffff'),
  Black: solid('#141414'),
  Blush: solid('#f7d6de'),
  Sky:   solid('#cfe3f5'),
  Sage:  solid('#d5e4cf'),
  Sunset: {
    swatch: 'linear-gradient(160deg,#ffb88c,#de6262)',
    paint(x, W, H) {
      const g = x.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#ffb88c'); g.addColorStop(1, '#de6262');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    },
  },
  Dots: {
    swatch: 'radial-gradient(#fff 25%, transparent 26%) 0 0/10px 10px, #f49ac1',
    paint(x, W, H) {
      x.fillStyle = '#f49ac1'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#fff';
      for (let y = 0; y < H; y += 36) for (let i = (y / 36) % 2 * 18; i < W; i += 36) {
        x.beginPath(); x.arc(i, y, 6, 0, Math.PI * 2); x.fill();
      }
    },
  },
  Checker: {
    swatch: 'repeating-conic-gradient(#222 0 25%, #fff 0 50%) 0 0/12px 12px',
    paint(x, W, H) {
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#222';
      for (let y = 0; y < H; y += 40) for (let i = (y / 40) % 2 * 40; i < W; i += 80) x.fillRect(i, y, 40, 40);
    },
  },
};

const $ = id => document.getElementById(id);
const video = $('video'), out = $('out'), tray = $('tray');

const state = {
  layout: 'strip4',
  filter: 'Normal',
  template: 'White',
  customColor: null,   // set when the colour picker is used
  bgImage: null,       // ImageBitmap when an own image is uploaded
  shots: Array(MAX_SHOTS).fill(null), // kept at MAX so switching layouts never drops photos
  selected: 0,
  busy: false,
  timer: 3,
  mode: 'shoot', // shoot | edit
  tab: 'shots',
};

const count = () => geometry(LAYOUTS[state.layout]).cells.length;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function geometry(l) {
  const pad = l.pad ?? PAD, gap = l.gap ?? GAP, lead = l.lead ?? 0;
  const gridX = pad + (lead && lead + gap);
  const gridH = l.rows * l.cellH + (l.rows - 1) * gap;
  const W = gridX + l.cols * l.cellW + (l.cols - 1) * gap + pad;
  const H = pad * 2 + gridH + FOOTER;
  const cells = [];
  if (lead) {
    const w = lead * 0.3, h = w * l.cellH / l.cellW;
    cells.push({ x: pad + (lead - w) / 2, y: pad + (gridH - h) / 2, w, h });
  }
  for (let r = 0; r < l.rows; r++) for (let c = 0; c < l.cols; c++)
    cells.push({ x: gridX + c * (l.cellW + gap), y: pad + r * (l.cellH + gap), w: l.cellW, h: l.cellH });
  return { W, H, pad, cells };
}

function move(arr, from, to) {
  const [item] = arr.splice(from, 1);
  arr.splice(to, 0, item);
  return arr;
}

function drawCover(x, img, dx, dy, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s, sh = h / s;
  x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, w, h);
}

// Dark text on light backgrounds, light text on dark ones.
function inkFor(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255);
  return lum > 150 ? '#222' : '#fff';
}

function paintBackground(x, W, H) {
  if (state.template === 'Image' && state.bgImage) { drawCover(x, state.bgImage, 0, 0, W, H); return '#fff'; }
  if (state.template === 'Custom') { solid(state.customColor).paint(x, W, H); return inkFor(state.customColor); }
  const t = TEMPLATES[state.template];
  t.paint(x, W, H);
  return t.swatch.startsWith('#') ? inkFor(t.swatch) : '#fff';
}

function render() {
  const { W, H, pad, cells } = geometry(LAYOUTS[state.layout]);
  out.width = W; out.height = H;
  const x = out.getContext('2d');
  const ink = paintBackground(x, W, H);

  cells.forEach((c, i) => {
    x.save();
    x.beginPath(); x.roundRect(c.x, c.y, c.w, c.h, pad ? 10 : 0); x.clip();
    const shot = state.shots[i];
    if (shot) {
      x.filter = FILTERS[state.filter];
      drawCover(x, shot, c.x, c.y, c.w, c.h);
    } else {
      x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(c.x, c.y, c.w, c.h);
      x.fillStyle = 'rgba(0,0,0,.35)'; x.font = '600 64px system-ui, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(i + 1, c.x + c.w / 2, c.y + c.h / 2);
    }
    x.restore();
  });

  const footerMid = H - pad - FOOTER / 2;
  const showDate = $('showDate').checked;
  x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (ink === '#fff') { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; } // legible on patterns/photos
  x.font = `400 ${W < 700 ? 56 : 64}px 'Delicious Handrawn', cursive`;
  x.fillText($('caption').value, W / 2, footerMid - (showDate ? 18 : 0), W - PAD * 2);
  if (showDate) {
    x.font = "600 24px 'Mali', system-ui, sans-serif";
    x.fillText(new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }), W / 2, footerMid + 34);
  }

  const filled = state.shots.slice(0, count()).filter(Boolean).length;
  $('download').disabled = filled < count();
  $('dlLabel').textContent = filled < count() ? `Download PNG (${filled}/${count()} photos)` : 'Download PNG';
}

function thumbCanvas(shot, w, h, filter) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.filter = FILTERS[filter];
  if (shot) drawCover(x, shot, 0, 0, w, h);
  else { // no photo yet: a warm sample so the filter still shows a difference
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#e9c9b4'); g.addColorStop(.5, '#7f96ad'); g.addColorStop(1, '#f0c6c0');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  return c;
}

// One builder for the camera tray and the Shots tab, so they never disagree.
function slotItem(i, n, inTab) {
  const shot = state.shots[i];
  const li = document.createElement('li');
  li.className = 'slot' + (i === state.selected ? ' selected' : '');
  li.dataset.i = i;

  const pick = document.createElement(inTab ? 'div' : 'button');
  pick.className = 'thumb';
  if (inTab) {
    pick.setAttribute('role', 'img');
    pick.setAttribute('aria-label', `Photo ${i + 1}${shot ? '' : ' (empty)'}`);
  } else {
    li.draggable = !!shot;
    pick.setAttribute('aria-label', `Photo ${i + 1}${shot ? '' : ' (empty)'}`);
    pick.setAttribute('aria-pressed', i === state.selected);
    pick.onclick = () => { state.selected = i; renderTray(); };
  }
  if (shot) pick.append(thumbCanvas(shot, 160, 120, state.filter));
  else pick.append(i + 1);
  const num = document.createElement('span');
  num.className = 'num'; num.textContent = i + 1; num.setAttribute('aria-hidden', 'true');
  if (shot) pick.append(num);

  const tools = document.createElement('div');
  tools.className = 'slot-tools';
  tools.append(
    tool('←', `Move photo ${i + 1} earlier`, i === 0, () => reorder(i, i - 1)),
    tool('✕', `Delete photo ${i + 1}`, !shot, () => { state.shots[i] = null; update(); }),
    tool('→', `Move photo ${i + 1} later`, i === n - 1, () => reorder(i, i + 1)),
  );
  li.append(pick, tools);
  if (inTab) {
    const r = tool(shot ? 'Retake' : 'Take this one', `Retake photo ${i + 1} with the camera`, false, () => retakeFrom(i));
    r.className = 'retake';
    li.append(r);
  }
  return li;
}

function renderTray() {
  const n = count();
  if (state.selected >= n) state.selected = 0;
  tray.replaceChildren(...[...Array(n).keys()].map(i => slotItem(i, n, false)));
  $('shotList').replaceChildren(...[...Array(n).keys()].map(i => slotItem(i, n, true)));
  $('retake').textContent = `Retake #${state.selected + 1}`;
  $('start').setAttribute('aria-label', `Take ${n} photo${n > 1 ? 's' : ''}`);
  $('startLabel').textContent = `Take ${n}`;
  const l = LAYOUTS[state.layout];
  $('layoutBtnLabel').textContent = `${l.label} · ${n}`;
  $('layoutBtn').setAttribute('aria-label', `Layout: ${l.label}, ${n} photo${n > 1 ? 's' : ''}. Change layout`);
  $('shotBadge').textContent = `Shot ${state.selected + 1} of ${n}`;
  renderFilters();
}

// Filter tiles preview the selected photo (or the first one taken).
function renderFilters() {
  const shot = state.shots[state.selected] || state.shots.slice(0, count()).find(Boolean);
  $('filters').replaceChildren(...Object.keys(FILTERS).map(name => {
    const b = document.createElement('button');
    b.className = 'choice';
    b.setAttribute('aria-pressed', state.filter === name);
    b.append(thumbCanvas(shot, 240, 180, name), name);
    b.onclick = () => { state.filter = name; video.style.filter = FILTERS[name]; update(); };
    return b;
  }));
}

function tool(label, aria, disabled, fn) {
  const b = document.createElement('button');
  b.textContent = label; b.setAttribute('aria-label', aria); b.disabled = disabled || state.busy;
  b.onclick = fn;
  return b;
}

function reorder(from, to) {
  move(state.shots, from, to);
  state.selected = to;
  update();
}

function update() { renderTray(); render(); }

// Drag & drop reorder within the tray.
let dragFrom = null;
tray.addEventListener('dragstart', e => { dragFrom = +e.target.closest('.slot').dataset.i; e.dataTransfer.effectAllowed = 'move'; });
tray.addEventListener('dragover', e => { if (dragFrom !== null) e.preventDefault(); });
tray.addEventListener('drop', e => {
  e.preventDefault();
  const slot = e.target.closest('.slot');
  if (slot && dragFrom !== null) reorder(dragFrom, +slot.dataset.i);
  dragFrom = null;
});
tray.addEventListener('dragend', () => { dragFrom = null; });

// ---------- Camera ----------
let cameraOk = false;
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false,
    });
    video.srcObject = stream;
    cameraOk = true;
  } catch (err) {
    $('camMsg').hidden = false;
    $('camMsg').textContent = `Camera unavailable (${err.name}). You can still upload photos.`;
  }
  setBusy(false);
}

function grab() {
  const c = document.createElement('canvas');
  c.width = video.videoWidth; c.height = video.videoHeight;
  const x = c.getContext('2d');
  x.translate(c.width, 0); x.scale(-1, 1); // keep the mirrored selfie view people posed with
  x.drawImage(video, 0, 0);
  return c;
}

async function shoot(slots) {
  setBusy(true);
  const timer = state.timer;
  for (const i of slots) {
    state.selected = i; renderTray();
    for (let s = timer; s > 0; s--) { $('count').textContent = s; await sleep(1000); }
    $('count').textContent = '';
    state.shots[i] = grab();
    $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
    update();
    await sleep(500);
  }
  setBusy(false);
}

function setBusy(b) {
  state.busy = b;
  $('start').disabled = $('retake').disabled = b || !cameraOk;
  $('upload').disabled = b;
  renderTray();
}

$('start').onclick = () => {
  const n = count();
  if (state.shots.slice(0, n).some(Boolean) && !confirm('Replace all photos in this layout?')) return;
  shoot([...Array(n).keys()]);
};
$('retake').onclick = () => shoot([state.selected]);

// One file replaces the selected slot; several fill empty slots in order.
$('upload').onchange = async e => {
  const files = [...e.target.files];
  e.target.value = '';
  for (const f of files) {
    let bmp;
    try { bmp = await createImageBitmap(f); } catch { alert(`Could not read ${f.name}`); continue; }
    let i = state.selected;
    if (files.length > 1) {
      i = state.shots.slice(0, count()).findIndex(s => !s);
      if (i < 0) break;
    }
    state.shots[i] = bmp;
  }
  update();
};

// ---------- Editor controls ----------
function choiceButtons(container, items, key, makeContent) {
  container.innerHTML = '';
  for (const [name, item] of Object.entries(items)) {
    const b = document.createElement('button');
    b.className = 'choice';
    b.setAttribute('aria-pressed', state[key] === name);
    b.title = item.label || name;
    makeContent(b, name, item);
    b.onclick = () => { state[key] = name; buildControls(); update(); };
    container.append(b);
  }
}

function buildControls() {
  choiceButtons($('layouts'), LAYOUTS, 'layout', (b, name, l) => {
    const { W, H, cells } = geometry(l);
    const mini = document.createElement('canvas'), k = 72 / Math.max(W, H);
    mini.className = 'mini';
    mini.width = W * k * 2; mini.height = H * k * 2; // 2× for sharp edges
    mini.style.width = `${W * k}px`; mini.style.height = `${H * k}px`;
    const x = mini.getContext('2d');
    x.scale(k * 2, k * 2);
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#b8aea5'; cells.forEach(c => x.fillRect(c.x, c.y, c.w, c.h));
    const tile = document.createElement('span');
    tile.className = 'tile'; tile.append(mini);
    const label = document.createElement('b');
    label.textContent = l.label;
    const n = document.createElement('small');
    n.textContent = `${cells.length} photo${cells.length > 1 ? 's' : ''}`;
    b.append(tile, label, n);
  });
  choiceButtons($('templates'), TEMPLATES, 'template', (b, name, t) => {
    const sw = document.createElement('span');
    sw.className = 'sw'; sw.style.background = t.swatch;
    b.append(sw, name);
  });
  if (state.selected >= count()) state.selected = 0;
}

$('bgColor').oninput = e => { state.customColor = e.target.value; state.template = 'Custom'; buildControls(); render(); };
$('bgImage').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try { state.bgImage = await createImageBitmap(f); } catch { alert(`Could not read ${f.name}`); return; }
  state.template = 'Image'; buildControls(); render();
};
$('caption').oninput = () => { $('capCount').textContent = `${$('caption').value.length} / 40`; render(); };
$('showDate').onchange = render;
$('download').onclick = () => out.toBlob(blob => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fotobut-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}, 'image/png');

// ---------- Timer ----------
$('timers').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  state.timer = +b.dataset.t;
  $('timers').querySelectorAll('button').forEach(t => t.setAttribute('aria-pressed', t === b));
};

// ---------- Mode: camera view ↔ edit view ----------
function setMode(m, focus = true) {
  state.mode = m;
  document.body.dataset.mode = m;
  $('mode').setAttribute('aria-expanded', m === 'edit');
  $('modeLabel').textContent = m === 'edit' ? 'Back to camera' : 'Edit';
  renderTray();
  if (focus) $('mode').focus({ preventScroll: true });
}
$('mode').onclick = () => setMode(state.mode === 'edit' ? 'shoot' : 'edit');

function retakeFrom(i) {
  state.selected = i;
  setMode('shoot');
}

// ---------- Tabs (ARIA tabs pattern, vertical) ----------
const tabs = [...document.querySelectorAll('[role=tab]')];
function setTab(tab, focus) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  });
  state.tab = tab.id.slice(4);
  if (focus) tab.focus({ preventScroll: true });
}
tabs.forEach((t, i) => {
  t.onclick = () => setTab(t);
  t.onkeydown = e => {
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setTab(tabs[(to + tabs.length) % tabs.length], true);
  };
});

// Shortcut from the camera view straight to the Layout tab.
$('layoutBtn').onclick = () => { setMode('edit', false); setTab($('tab-layout'), true); };

// Self-check for the layout math and reorder.
console.assert(geometry(LAYOUTS.grid4).cells[3].x === PAD + 480 + GAP, 'grid4 cell 4 x');
console.assert(geometry(LAYOUTS.strip4).H === PAD * 2 + 4 * 420 + 3 * GAP + FOOTER, 'strip4 height');
console.assert(geometry(LAYOUTS.mosaic5).cells.length === 5 && geometry(LAYOUTS.duo).cells.length === 2, 'feature counts');
console.assert(geometry(LAYOUTS.mosaic5).cells[1].x === 640 + 6, 'mosaic grid starts after lead column');
console.assert(Object.values(LAYOUTS).every(l => geometry(l).cells.length <= MAX_SHOTS), 'fits MAX_SHOTS');
console.assert(move(['a', 'b', 'c'], 0, 2).join('') === 'bca', 'move forward');
console.assert(move(['a', 'b', 'c'], 2, 0).join('') === 'cab', 'move back');

// Self-check: switching mode keeps photos and selection; Retake from the Shots tab lands on the camera at that slot.
{
  const fake = document.createElement('canvas'); fake.width = 4; fake.height = 3;
  state.shots[2] = fake; state.selected = 2;
  setMode('edit', false); setMode('shoot', false);
  console.assert(state.shots[2] === fake && state.selected === 2, 'mode switch keeps photos and selection');
  setMode('edit', false); retakeFrom(1);
  console.assert(state.mode === 'shoot' && state.selected === 1 && document.body.dataset.mode === 'shoot', 'retake from Shots tab');
  state.shots[2] = null; state.selected = 0; $('mode').blur();
}

buildControls();
update();
// Wait for the handwritten font, or the first PNG can come out in a fallback font.
document.fonts.load("64px 'Delicious Handrawn'").then(render, () => {});
document.fonts.load("600 24px 'Mali'").then(render, () => {});
startCamera();
