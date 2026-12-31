/* Shiva Dubey · engineering reel
   One requestAnimationFrame loop reads the scroll position once per frame and drives
   everything from it: the swarm, the monitors, the captions, the HUD and the counters.
   Nothing listens to wheel events; scrolling stays native and smooth.                  */
(() => {
'use strict'
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches
const INK = '#ece6d9', INK2 = '#bab3a3', MUTE = '#7c776b', SIG = '#ff5a1f', LIME = '#c6f24e', BG = '#0d0d0b', PANEL = '#121210'
const LINE = 'rgba(236,230,217,.16)', LINE2 = 'rgba(236,230,217,.3)'
const TAU = Math.PI * 2, PHI = 0.6180339887
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
const lerp = (a, b, t) => a + (b - a) * t
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
const eo = t => 1 - Math.pow(1 - t, 3)
const seg = (p, a, b) => clamp((p - a) / (b - a))
const frac = x => x - Math.floor(x)
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296 } }

/* ─── canvas helpers ─── */
const MONO = '"IBM Plex Mono", ui-monospace, Consolas, monospace'
const SERIF = '"Instrument Serif", Georgia, serif'
const FS = 1.32 // canvas type scale
function T(c, s, x, y, o = {}) {
  c.font = (o.it ? 'italic ' : '') + (o.w || 500) + ' ' + ((o.s || 13) * FS).toFixed(1) + 'px ' + (o.f || MONO)
  c.fillStyle = o.c || INK; c.textAlign = o.a || 'left'; c.textBaseline = o.b || 'alphabetic'
  c.globalAlpha = o.al == null ? 1 : o.al
  c.fillText(s, x, y); c.globalAlpha = 1
}
function R(c, x, y, w, h, stroke, fill, lw = 1) {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h) }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x + .5, y + .5, w - 1, h - 1) }
}
function L(c, x1, y1, x2, y2, col, w = 1, dash) {
  c.strokeStyle = col; c.lineWidth = w; if (dash) c.setLineDash(dash)
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); if (dash) c.setLineDash([])
}
function D(c, x, y, r, col, al = 1) { c.globalAlpha = al; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1 }
function node(c, x, y, w, h, label, on, sub) {
  R(c, x, y, w, h, on ? SIG : LINE2, on ? 'rgba(255,90,31,.12)' : PANEL)
  const fit = (txt, s) => { c.font = '500 ' + (s * FS).toFixed(1) + 'px ' + MONO; const m = c.measureText(txt).width; return m > w - 10 ? s * (w - 10) / m : s }
  T(c, label, x + w / 2, y + h / 2 + (sub ? -2 : 4.5), { a: 'center', s: fit(label, 12.5), c: on ? INK : INK2 })
  if (sub) T(c, sub, x + w / 2, y + h / 2 + 13, { a: 'center', s: fit(sub, 10), c: MUTE })
}
function packet(c, x1, y1, x2, y2, f, col = SIG) { if (f <= 0 || f >= 1) return; D(c, lerp(x1, x2, f), lerp(y1, y2, f), 4, col) }

/* ─── layout state: every chapter is a fixed layer; scrolling is only the timeline ─── */
let vw = 0, vh = 0, dpr = 1, desk = true, docH = 1, Y = 0, TR = 600
let heroRight = 0
const SLOW = 4 // scroll distance multiplier: higher = slower story
const scenes = $$('[data-scene]').map(el => ({
  el, stage: $(':scope > .stage', el), swarm: el.dataset.swarm, ch: el.dataset.ch, name: el.dataset.name,
  a: 0, b: 1, d0: 0, d1: 1, p: 0, enter: 0, exit: 0, vis: null,
  narr: $$('[data-narr] p', el), canvas: $('canvas[data-draw]', el)
}))
const story = scenes.find(s => s.el.id === 'story')
const drawCanvases = scenes.filter(s => s.canvas).map(s => ({ s, el: s.canvas, c: s.canvas.getContext('2d'), key: s.canvas.dataset.draw }))
const minis = $$('canvas[data-mini]').map(el => ({ el, c: el.getContext('2d'), key: el.dataset.mini, s: null }))

// Wave containers: items emerge from the centre of the screen, a few at a time.
const waveSets = $$('[data-waves]').map(el => ({ el, items: [...el.children].map(it => ({ el: it, dx: 0, dy: 0, seen: false })), perDesk: +el.dataset.perDesk, per: 1, n: 1, s: null }))

function sizeCanvas(el, w, h) {
  const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr))
  if (el.width !== W || el.height !== H) { el.width = W; el.height = H }
}

// Scroll length of each chapter, in viewport heights.
function lengthOf(s, i) {
  const id = s.el.id
  if (s.el.classList.contains('scene')) return 6.5
  const ws = waveSets.find(w => s.el.contains(w.el) && w.perDesk !== 0)
  if (ws) return ws.n * 1.6 + 1.4
  return id === 'top' ? 2.2 : id === 'contact' ? 2.6 : 2.4
}

function measure() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1)
  desk = matchMedia('(min-width: 901px) and (min-height: 561px)').matches
  TR = vh * 1.5 * SLOW
  for (const s of scenes) { s.stage.style.transform = 'none'; s.stage.style.visibility = 'hidden'; s.vis = null }
  for (const ws of waveSets) {
    ws.s = scenes.find(s => s.el.contains(ws.el))
    ws.per = ws.perDesk === 0 ? (desk ? 0 : 1) : (desk ? ws.perDesk : 1)
    ws.el.classList.toggle('waving', ws.per > 0)
    ws.el.style.setProperty('--per', Math.max(1, ws.per))
    ws.n = ws.per ? Math.ceil(ws.items.length / ws.per) : 1
    ws.items.forEach((it, i) => {
      it.el.style.transform = ''; it.el.style.opacity = ''; it.el.style.visibility = ''
      it.el.style.gridColumn = ws.per ? String(i % ws.per + 1) : ''; it.el.style.gridRow = ws.per ? '1' : ''
    })
  }
  scenes.forEach((s, i) => { s.el.style.height = Math.round(lengthOf(s, i) * vh * SLOW + (i === scenes.length - 1 ? vh : 0)) + 'px' })
  docH = Math.max(1, document.documentElement.scrollHeight - vh)
  scenes.forEach((s, i) => {
    s.a = s.el.offsetTop; s.b = i < scenes.length - 1 ? scenes[i + 1].el.offsetTop : docH
    s.d0 = i === 0 ? 0 : s.a + TR / 2; s.d1 = i === scenes.length - 1 ? docH : s.b - TR / 2
  })
  for (const ws of waveSets) for (const it of ws.items) {
    const r = it.el.getBoundingClientRect()
    it.dx = vw / 2 - (r.left + r.width / 2); it.dy = vh / 2 - (r.top + r.height / 2)
  }
  heroRight = $('.hero-in').getBoundingClientRect().right
  sizeCanvas(swarmEl, vw, vh)
  for (const d of drawCanvases) sizeCanvas(d.el, d.el.clientWidth, d.el.clientHeight)
  for (const m of minis) { sizeCanvas(m.el, m.el.clientWidth, m.el.clientHeight); m.s = scenes.find(s => s.el.contains(m.el)) }
  initSwarm()
  buildTicks()
}

// Where to land when jumping to a chapter (or to one card inside it).
function landing(s, item) {
  let y = s === scenes[0] ? 0 : s.a + TR / 2 + 2
  if (item) {
    const ws = waveSets.find(w => w.items.some(it => it.el === item))
    if (ws && ws.per) { const k = Math.floor(ws.items.findIndex(it => it.el === item) / ws.per); y = s.d0 + (s.d1 - s.d0) * clamp(k / ws.n + .02) }
  }
  return y
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return
  const target = document.getElementById(a.getAttribute('href').slice(1)); if (!target) return
  const s = scenes.find(s => s.el === target || s.el.contains(target)); if (!s) return
  e.preventDefault()
  scrollTo({ top: landing(s, s.el === target ? null : target.closest('[data-waves] > *')), behavior: RM ? 'auto' : 'smooth' })
})

/* ─── HUD + chapter scrubber ─── */
const tc = $('#tc'), chNum = $('#chNum'), chName = $('#chName'), fill = $('#scrubFill'), ticks = $('#ticks')
let hudKey = ''
function buildTicks() {
  ticks.innerHTML = ''
  for (const s of scenes) {
    const b = document.createElement('button')
    b.style.left = (clamp(s.a / docH) * 100) + '%'
    b.setAttribute('aria-label', s.ch + ' ' + s.name)
    b.innerHTML = '<span>' + s.ch + ' · ' + s.name + '</span>'
    b.onclick = () => scrollTo({ top: landing(s), behavior: RM ? 'auto' : 'smooth' })
    s.tick = b; ticks.append(b)
  }
}
function timecode(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60), f = Math.floor((sec % 1) * 24)
  return [m, s, f].map(n => String(n).padStart(2, '0')).join(':')
}

/* ─── The swarm ─── */
const swarmEl = $('#swarm'), sc = swarmEl.getContext('2d')
let N = 0, PX, PY, TX, TY, R1, R2, R3, R4, HOT
let sAlpha = 0, sAlphaT = .8, sSize = 2, current = null, lcmPhaseText = ''
const lcmBox = $('#lcmBox'), lcmPhase = $('#lcmPhase'), converge = $('#converge')
function initSwarm() {
  const want = vw < 720 ? 520 : vw < 1200 ? 900 : 1200
  if (want === N) return
  N = want
  PX = new Float32Array(N); PY = new Float32Array(N); TX = new Float32Array(N); TY = new Float32Array(N)
  R1 = new Float32Array(N); R2 = new Float32Array(N); R3 = new Float32Array(N); R4 = new Float32Array(N); HOT = new Uint8Array(N)
  const r = rng(2152)
  for (let i = 0; i < N; i++) {
    R1[i] = r(); R2[i] = frac(i * PHI); R3[i] = r(); R4[i] = r()
    PX[i] = r() * vw; PY[i] = r() * vh
  }
  const foot = $('.m-foot'); if (foot) foot.textContent = vw < 720 ? N + ' robots · illustrative' : 'In-page swarm: ' + N.toLocaleString('en-US') + ' robots, illustrative. The real simulator runs 10,000.'
}

const formations = {
  ring(t, p) {
    // desktop: the ring lives only in the free space right of the name block, never under it
    const free = vw - heroRight, cx = desk ? heroRight + free / 2 : vw * .5, cy = vh * (desk ? .52 : .5)
    const R = (desk ? Math.max(36, Math.min((free / 2 - 40) / 1.45, vh * .24)) : Math.min(vw, vh) * .4) * (1 + p * .5)
    for (let i = 0; i < N; i++) {
      const g = R1[i]; let a, rad
      if (g < .6) { a = R2[i] * TAU + t * .05; rad = R * (1 + Math.sin(a * 5 + t * .7) * .022) }
      else if (g < .82) { a = R2[i] * TAU - t * .08; rad = R * .64 }
      else if (g < .9) { a = R2[i] * TAU + t * .16; rad = R * .3 }
      else { a = R2[i] * TAU + t * .02; rad = R * (1.1 + R3[i] * (desk ? .18 : .7)) }
      TX[i] = cx + Math.cos(a) * rad; TY[i] = cy + Math.sin(a) * rad
      HOT[i] = g > .965 ? 1 : 0
    }
    return { alpha: desk ? .9 : .38, size: desk ? 2 : 1.6 }
  },
  trail(t, p) {
    const head = lerp(.04, 1, p)
    const cx = u => vw * (.03 + .94 * u), cy = u => vh * (.9 - .55 * Math.pow(u, 1.5)) + Math.sin(u * 9 + t * .5) * vh * .012
    const hx = cx(head), hy = cy(head)
    for (let i = 0; i < N; i++) {
      const u = R2[i]
      if (u <= head) { TX[i] = cx(u) + (R3[i] - .5) * 10; TY[i] = cy(u) + (R4[i] - .5) * 22; HOT[i] = head - u < .025 ? 1 : 0 }
      else { const a = R1[i] * TAU + t * (1 + R3[i]), r = 4 + R3[i] * R3[i] * 40; TX[i] = hx + Math.cos(a) * r; TY[i] = hy + Math.sin(a) * r; HOT[i] = R4[i] < .25 ? 1 : 0 }
    }
    return { alpha: .5, size: 1.8 }
  },
  drift(t) {
    for (let i = 0; i < N; i++) {
      TX[i] = R1[i] * vw + Math.sin(t * .13 + R3[i] * TAU) * 34
      TY[i] = R4[i] * vh + Math.cos(t * .11 + R1[i] * TAU) * 34
      HOT[i] = R3[i] > .985 ? 1 : 0
    }
    return { alpha: .2, size: 1.6 }
  },
  lcm(t, p, box) {
    const m = Math.min(box.width, box.height) * .1
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2, cr = Math.min(box.width, box.height) * .36
    const f1 = seg(p, .1, .46), f2 = seg(p, .56, .92)
    for (let i = 0; i < N; i++) {
      const sx = box.left + m + R1[i] * (box.width - 2 * m), sy = box.top + m + R4[i] * (box.height - 2 * m)
      const a = R2[i] * TAU, ox = cx + Math.cos(a) * cr, oy = cy + Math.sin(a) * cr
      const l1 = clamp((f1 - R3[i] * .6) / .4), l2 = clamp((f2 - frac(R3[i] * 7.31) * .6) / .4)
      const gr = R1[i] * 3.5, gx = cx + Math.cos(a) * gr, gy = cy + Math.sin(a) * gr
      const e1 = eio(l1), e2 = eio(l2)
      TX[i] = lerp(lerp(sx, ox, e1), gx, e2); TY[i] = lerp(lerp(sy, oy, e1), gy, e2)
      HOT[i] = (l1 > 0 && l1 < 1) || (l2 > 0 && l2 < 1) ? 1 : 0
    }
    const ph = p < .1 ? 'scatter · async scheduler' : p < .47 ? 'uniform circle formation' : p < .56 ? 'formed · all robots idle' : p < .93 ? 'gathering · center of gravity' : 'gathered · one point'
    if (ph !== lcmPhaseText) { lcmPhaseText = ph; lcmPhase.textContent = ph }
    return { alpha: 1, size: desk ? 2.4 : 2, guide: { cx, cy, cr, f1, f2 } }
  },
  lattice(t) {
    const cols = Math.round(Math.sqrt(N * vw / vh)), rows = Math.ceil(N / cols), gx = vw / cols, gy = vh / rows
    const scan = (t * 5) % (cols + 8) - 4
    for (let i = 0; i < N; i++) {
      const col = i % cols, row = Math.floor(i / cols)
      TX[i] = (col + .5) * gx; TY[i] = (row + .5) * gy + Math.sin(t * .6 + col * .35) * 3
      HOT[i] = Math.abs(col - scan) < .6 ? 1 : 0
    }
    return { alpha: .17, size: 1.6 }
  },
  gather(t, p, box) {
    const ax = box.left + box.width / 2, ay = box.top + box.height / 2
    const k = eo(seg(p, .15, .75)), far = Math.max(vw, vh) * .6
    for (let i = 0; i < N; i++) {
      const a = R2[i] * TAU + t * .22 * (1 - k * .85)
      const r = lerp(far * (.55 + .45 * R3[i]), 3 + R1[i] * R1[i] * 30, k)
      TX[i] = ax + Math.cos(a) * r; TY[i] = ay + Math.sin(a) * r * (desk ? .9 : 1)
      HOT[i] = R1[i] < .08 ? 1 : 0
    }
    return { alpha: .9, size: desk ? 2 : 1.7 }
  }
}

function stepSwarm(t, active, boxes) {
  const f = formations[active.swarm] || formations.drift
  const o = f(t, active.p, active.swarm === 'lcm' ? boxes.lcm : boxes.gather)
  sAlphaT = o.alpha; sSize = lerp(sSize, o.size, .08)
  sAlpha += (sAlphaT - sAlpha) * (RM ? 1 : .06)
  const k = RM ? 1 : .07
  for (let i = 0; i < N; i++) {
    const kk = k * (.55 + .9 * R4[i])
    PX[i] += (TX[i] - PX[i]) * kk; PY[i] += (TY[i] - PY[i]) * kk
  }
  sc.setTransform(dpr, 0, 0, dpr, 0, 0); sc.clearRect(0, 0, vw, vh)
  if (o.guide && sAlpha > .5) { // faint geometry behind the LCM demo
    const g = o.guide
    sc.globalAlpha = .35 * (1 - g.f2)
    sc.strokeStyle = MUTE; sc.lineWidth = 1; sc.setLineDash([3, 5]); sc.beginPath(); sc.arc(g.cx, g.cy, g.cr, 0, TAU); sc.stroke(); sc.setLineDash([])
    sc.globalAlpha = .8 * g.f2
    sc.strokeStyle = LIME; sc.beginPath(); sc.moveTo(g.cx - 14, g.cy); sc.lineTo(g.cx + 14, g.cy); sc.moveTo(g.cx, g.cy - 14); sc.lineTo(g.cx, g.cy + 14); sc.stroke()
  }
  const s = sSize, h = s / 2
  sc.globalAlpha = sAlpha; sc.fillStyle = INK
  for (let i = 0; i < N; i++) if (!HOT[i]) sc.fillRect(PX[i] - h, PY[i] - h, s, s)
  sc.globalAlpha = Math.min(1, sAlpha * 1.25); sc.fillStyle = SIG
  const s2 = s * 1.35, h2 = s2 / 2
  for (let i = 0; i < N; i++) if (HOT[i]) sc.fillRect(PX[i] - h2, PY[i] - h2, s2, s2)
  sc.globalAlpha = 1
}

/* ─── Monitor scenes (virtual 800 × 500, scrubbed by p) ─── */
const DD_PATHS = (() => { const r = rng(7), out = []; for (let k = 0; k < 70; k++) { let v = 0, pts = []; for (let j = 0; j <= 30; j++) { pts.push(v); v += (r() - .47) * 7 + .4 } out.push(pts) } return out })()
const DD_MED = DD_PATHS[0].map((_, j) => { const col = DD_PATHS.map(p => p[j]).sort((a, b) => a - b); return col[col.length >> 1] })
const scenesDraw = {
  dd(c, p, t) {
    // The real LangGraph: 7 nodes, two parallel stages, fan-out then fan-in.
    const N = {
      ing: [64, 54, 150, 46, 'ingestion', 'SEC EDGAR · XBRL'], mi: [64, 150, 150, 46, 'market_intel', 'agent · MCP tools'],
      qw: [290, 18, 150, 44, 'quant_web', 'NetworkX graph'], nar: [290, 102, 150, 44, 'narrative', 'filings text'], ana: [290, 186, 150, 44, 'analysis', 'Tier-1 formulas'],
      risk: [500, 102, 140, 44, 'risk_flagging', 'fan-in'], rep: [662, 102, 118, 44, 'report', '.docx · .xlsx']
    }
    const s1 = seg(p, 0, .14), s2 = seg(p, .14, .36), s3 = seg(p, .36, .74), s4 = seg(p, .74, 1)
    const out = k => [N[k][0] + N[k][2], N[k][1] + N[k][3] / 2], inn = k => [N[k][0], N[k][1] + N[k][3] / 2]
    const edge = (a, b, f, on) => { const [x1, y1] = a, [x2, y2] = b; L(c, x1, y1, x2, y2, on ? 'rgba(255,90,31,.55)' : LINE, 1); packet(c, x1, y1, x2, y2, f) }
    D(c, 24, 125, 6, s1 > 0 ? SIG : MUTE); T(c, 'START', 24, 108, { s: 9.5, c: MUTE, a: 'center' })
    ;['ing', 'mi'].forEach(k => edge([30, 125], inn(k), s1, s1 > 0))
    ;['ing', 'mi'].forEach(a => ['qw', 'nar', 'ana'].forEach(b => edge(out(a), inn(b), seg(s2, .1, .9), s2 > 0)))
    ;['qw', 'nar', 'ana'].forEach(a => edge(out(a), inn('risk'), seg(s4, 0, .45), s4 > 0))
    edge(out('risk'), inn('rep'), seg(s4, .5, .85), s4 > .5)
    T(c, '‖ parallel', 139, 122, { s: 9.5, c: s1 > 0 ? SIG : MUTE, a: 'center' }); T(c, '‖ parallel', 365, 82, { s: 9.5, c: s2 > 0 ? SIG : MUTE, a: 'center' })
    const live = { ing: s1 > .4 && s2 < 1, mi: s1 > .4 && s2 < 1, qw: s2 > .6 && s4 < .2, nar: s2 > .6 && s4 < .2, ana: s2 > .6 && s4 < .2, risk: s4 > .35 && s4 < .7, rep: s4 > .8 }
    for (const k in N) { const [x, y, w, h, n, sub] = N[k]; node(c, x, y, w, h, n, live[k], sub) }
    if (s4 > .9) { D(c, 790, 125, 5, LIME); T(c, 'END', 790, 150, { s: 9.5, c: LIME, a: 'center' }) }
    L(c, 365, 230, 365, 268, s3 > 0 ? SIG : LINE, 1, [3, 3])
    // Deterministic zone: numbers never come from the model.
    R(c, 20, 268, 470, 214, s3 > 0 ? 'rgba(198,242,78,.55)' : LINE, 'rgba(198,242,78,.03)')
    T(c, 'DETERMINISTIC · PYTHON / NUMPY · NO LLM', 32, 288, { s: 10, c: s3 > 0 ? LIME : MUTE })
    const m = Math.floor(seg(s3, 0, .55) * DD_PATHS.length), gx = 32, gy = 302, gw = 250, gh = 150
    R(c, gx, gy, gw, gh, LINE, null)
    c.save(); c.beginPath(); c.rect(gx, gy, gw, gh); c.clip()
    for (let k = 0; k < m; k++) {
      const pts = DD_PATHS[k]; c.strokeStyle = SIG; c.globalAlpha = .2; c.lineWidth = 1; c.beginPath()
      pts.forEach((v, j) => { const x = gx + j / 30 * gw, y = gy + gh * .8 - v * 2; j ? c.lineTo(x, y) : c.moveTo(x, y) }); c.stroke()
    }
    c.globalAlpha = 1
    if (m > 50) {
      const last = DD_PATHS.map(q => q[30]).sort((a, b) => a - b), q = f => last[Math.floor(f * (last.length - 1))]
      ;[['p90', .9], ['p50', .5], ['p10', .1]].forEach(([n, f]) => { const y = gy + gh * .8 - q(f) * 2; L(c, gx + gw - 30, y, gx + gw, y, n === 'p50' ? INK : LIME, 2); T(c, n, gx + gw - 34, y + 4, { s: 9.5, c: n === 'p50' ? INK : LIME, a: 'right' }) })
    }
    c.restore()
    T(c, 'Monte Carlo DCF · ' + Math.round(m / DD_PATHS.length * 10000).toLocaleString('en-US') + ' / 10,000 trials · seed 42069', gx, gy + gh + 20, { s: 9.5, c: INK2 })
    ;['Piotroski F', 'Beneish M', 'Ohlson O', 'Merton DD'].forEach((n, j) => {
      const on = seg(s3, .3, .7) > j / 4, y = 302 + j * 38
      R(c, 298, y, 180, 30, on ? LIME : LINE, PANEL); T(c, n, 306, y + 19, { s: 10, c: on ? INK : MUTE }); T(c, on ? '✓ isolated' : '…', 472, y + 19, { s: 8.5, c: on ? LIME : MUTE, a: 'right' })
    })
    // The boundary, and the model on the other side of it.
    const b = seg(s3, .6, 1)
    L(c, 506, 268, 506, 482, SIG, 1.5, [5, 4]); T(c, 'boundary', 506, 262, { s: 9.5, c: SIG, a: 'center' })
    R(c, 522, 268, 258, 214, b > 0 ? LINE2 : LINE, PANEL)
    T(c, 'LLM · reads, never computes', 534, 288, { s: 10, c: b > 0 ? INK : MUTE })
    for (let k = 0; k < 3; k++) packet(c, 478, 320 + k * 38, 534, 320 + k * 38, frac(b * 2.2 - k * .2) * (b > 0 && b < 1 ? 1 : 0), LIME)
    const lines = [['in ', 'facts, read-only', INK2], ['out', 'narrative · risk judgement', INK2], ['✕  ', 'arithmetic', SIG]]
    lines.forEach(([a, z, col], k) => { if (b > .25 + k * .2) { T(c, a, 534, 330 + k * 38, { s: 11, c: k === 2 ? SIG : LIME }); T(c, z, 568, 330 + k * 38, { s: 11, c: col }) } })
    if (b > .85) L(c, 568, 402, 568 + c.measureText('arithmetic').width, 402, SIG, 1.5)
    if (s4 > .85) { R(c, 534, 430, 110, 34, SIG, 'rgba(255,90,31,.12)'); T(c, '.docx report', 544, 452, { s: 11, c: SIG }); R(c, 656, 430, 112, 34, SIG, 'rgba(255,90,31,.12)'); T(c, '.xlsx model', 666, 452, { s: 11, c: SIG }) }
  },
  josh(c, p, t) {
    const specs = ['JEE Advanced', 'JEE Mains', 'Institute', 'Placement', 'JoSAA Rules', 'Image Search', 'Web Search'], pick = [0, 2, 4]
    const s1 = seg(p, 0, .16), s2 = seg(p, .16, .42), s3 = seg(p, .42, .72), s4 = seg(p, .72, 1)
    node(c, 24, 150, 92, 40, 'Student', s1 > 0 && s1 < 1 || s4 > .9)
    node(c, 150, 150, 120, 40, 'Orchestrator', s1 >= 1 && s3 < .1)
    specs.forEach((n, k) => {
      const y = 22 + k * 44, sel = pick.includes(k) && s2 > .15
      L(c, 270, 170, 320, y + 15, sel ? SIG : LINE, 1)
      node(c, 320, y, 128, 30, n, sel)
      if (sel) { const f = s2 < .55 ? seg(s2, .15, .55) : 1 - seg(s2, .6, 1); packet(c, 270, 170, 320, y + 15, f) }
    })
    L(c, 116, 170, 150, 170, s1 > 0 ? SIG : LINE); packet(c, 116, 170, 150, 170, s1)
    // tool log
    R(c, 480, 22, 300, 100, LINE, PANEL); T(c, 'TOOL LOG', 492, 40, { s: 10, c: MUTE })
    const logs = ['jee_adv.cutoffs("EE") → 12', 'institute.ranks("IDR") → 4', 'josaa_rules.search() → 3']
    logs.forEach((l, k) => { if (s2 > .35 + k * .18) T(c, '#' + (k + 1) + ' ' + l, 492, 62 + k * 20, { s: 10.5, c: INK2 }) })
    node(c, 500, 150, 120, 40, 'Verifier', s3 > 0 && s3 < 1)
    node(c, 660, 150, 120, 40, 'Formatter', s4 > 0 && s4 < .9)
    L(c, 270, 175, 500, 175, s3 > 0 ? SIG : LINE, 1, [4, 4]); packet(c, 270, 175, 500, 175, seg(s3, 0, .25))
    L(c, 620, 170, 660, 170, s4 > 0 ? SIG : LINE); packet(c, 620, 170, 660, 170, seg(s4, 0, .3))
    // claims
    R(c, 24, 330, 756, 148, LINE, PANEL)
    if (s3 <= 0) { T(c, 'draft answer pending…', 40, 360, { s: 12, c: MUTE }); return }
    T(c, 'DRAFT → VERIFIER', 40, 352, { s: 10, c: MUTE })
    const claims = [['Closing ranks for EE at IIT Indore, by round', 'matches #1, #2', true], ['Number of JoSAA rounds and what changes in each', 'matches #3', true], ['“At this rank a seat is guaranteed”', 'no tool result supports this', false]]
    claims.forEach(([cl, why, ok], k) => {
      const y = 378 + k * 30, shown = s3 > .2 + k * .12, judged = s3 > .32 + k * .14
      if (!shown) return
      T(c, cl, 40, y, { s: 12.5, c: judged && !ok ? MUTE : INK })
      if (judged && !ok) L(c, 40, y - 4, 40 + c.measureText(cl).width, y - 4, SIG, 1.5)
      if (judged) T(c, (ok ? '✓ ' : '✕ ') + why, 764, y, { s: 11, c: ok ? LIME : SIG, a: 'right' })
    })
    if (s4 > .3) {
      const msg = 'Answer streamed · 2 claims verified · 1 removed'
      R(c, 24, 300, 400, 24, null, BG)
      T(c, msg.slice(0, Math.floor(seg(s4, .3, .85) * msg.length)) + (s4 < .85 ? '▍' : ''), 24, 318, { s: 12, c: LIME })
    }
  },

  atlas(c, p, t) {
    atlasAssets()
    const s1 = seg(p, .08, .44), s2 = seg(p, .44, .72), s3 = seg(p, .72, 1)
    T(c, 'LWIR FRAME · 1 of 1', 30, 76, { s: 10.5, c: MUTE })
    c.imageSmoothingEnabled = true
    c.drawImage(ATLAS.thermal, 30, 88, 200, 200); R(c, 30, 88, 200, 200, LINE2)
    T(c, 'no GNSS · no metadata trust', 30, 306, { s: 10.5, c: INK2 })
    T(c, 'PANCHROMATIC SATELLITE MAP', 300, 44, { s: 10.5, c: MUTE })
    c.drawImage(ATLAS.map, 300, 56, 460, 320); R(c, 300, 56, 460, 320, LINE2)
    const cand = ATLAS.cands
    cand.forEach((q, k) => {
      const show = s1 > k / cand.length * .8, x = 300 + q[0] * 460 - 46, y = 56 + q[1] * 460 - 46
      if (!show) return
      const real = k === ATLAS.trueIdx, dead = s2 > .35 && !real
      c.globalAlpha = dead ? .3 : 1
      R(c, x, y, 92, 92, real && s3 > 0 ? LIME : SIG, null, 1.5)
      T(c, '#' + (k + 1), x + 4, y + 14, { s: 11, c: SIG })
      if (dead) T(c, '✕', x + 46, y + 54, { s: 22, c: SIG, a: 'center' })
      c.globalAlpha = 1
    })
    if (s1 > 0 && s1 < 1) { // scanning cursor
      const k = Math.floor(s1 * cand.length * 1.5) % cand.length, q = cand[k]
      R(c, 300 + q[0] * 460 - 50, 56 + q[1] * 460 - 50, 100, 100, INK, null, 1)
    }
    if (s2 > 0) { // correspondences
      const n = Math.floor(ATLAS.corr.length * seg(s2, 0, .8))
      c.globalAlpha = .7 * (1 - s3 * .6)
      for (let k = 0; k < n; k++) { const [a, b] = ATLAS.corr[k]; L(c, a[0], a[1], b[0], b[1], LIME, 1); D(c, a[0], a[1], 2.5, LIME); D(c, b[0], b[1], 2.5, LIME) }
      c.globalAlpha = 1
      T(c, 'verified · ' + n + ' inliers', 30, 330, { s: 11, c: LIME })
    }
    if (s3 > 0) {
      const q = cand[ATLAS.trueIdx], x = 300 + q[0] * 460, y = 56 + q[1] * 460
      c.save(); c.translate(x, y); c.rotate(ATLAS.theta); R(c, -46, -46, 92, 92, LIME, null, 2); c.restore()
      const r = 10 + Math.sin(t * 5) * 3
      c.strokeStyle = LIME; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke()
      L(c, x - 22, y, x + 22, y, LIME); L(c, x, y - 22, x, y + 22, LIME)
      R(c, x - 70, y + 58, 150, 40, null, 'rgba(13,13,11,.82)'); T(c, 'FIX · position', x - 62, y + 75, { s: 12, c: LIME }); T(c, '6.2 m median error', x - 62, y + 91, { s: 10, c: INK2 })
      const k = eo(seg(s3, .2, 1))
      T(c, 'MEAN LATENCY · JETSON ORIN NX · 15 W', 30, 400, { s: 10.5, c: MUTE })
      R(c, 30, 412, 730 * k, 18, null, 'rgba(236,230,217,.18)'); T(c, 'ATLAS  19.59 s', 36, 425, { s: 11, c: INK2, al: k })
      R(c, 30, 440, 730 * (4.56 / 19.59) * k, 18, null, SIG); T(c, 'ATLAS-X  4.56 s', 30 + 730 * (4.56 / 19.59) * k + 10, 453, { s: 11, c: SIG, al: k })
    }
  },

  cuda(c, p, t) {
    const s0 = seg(p, 0, .3)
    T(c, 'ONE DECODE STEP', 30, 40, { s: 10.5, c: MUTE })
    T(c, 'eager', 30, 74, { s: 12, c: INK2 }); T(c, 'CUDA graph', 30, 124, { s: 12, c: SIG })
    const play = frac(t / 3)
    let x = 130
    for (let k = 0; k < 14; k++) { // eager: launch gap + kernel
      const gap = 14, w = 18; if ((x + gap - 130) / 640 > s0 * 1.4) break
      R(c, x, 62, gap - 2, 18, null, 'rgba(236,230,217,.08)'); R(c, x + gap, 62, w, 18, null, INK2); x += gap + w + 2
    }
    if (s0 > .3) {
      R(c, 130, 112, 22, 18, null, 'rgba(255,90,31,.35)'); T(c, 'replay', 132, 148, { s: 9.5, c: MUTE })
      const w = 14 * 20 * eo(seg(s0, .3, 1)); for (let k = 0; k * 20 < w; k++) R(c, 154 + k * 20, 112, 18, 18, null, SIG)
    }
    if (s0 >= 1) { const px = 130 + play * 470; L(c, px, 54, px, 136, INK, 1); T(c, 'launch overhead removed', 600, 124, { s: 11, c: INK2 }) }
    L(c, 30, 172, 770, 172, LINE)
    const engines = [['Static CUDA graph', 'mine', 28.72, SIG], ['vLLM', 'compiled CUDA graphs', 30.15, INK], ['llama.cpp', 'GGUF · BF16', 29.51, INK2]]
    const tau = seg(p, .3, .88) * 4.2
    T(c, 'TOKENS GENERATED · t = ' + tau.toFixed(2) + ' s', 30, 200, { s: 10.5, c: MUTE })
    engines.forEach(([n, sub, rate, col], j) => {
      const y = 222 + j * 78, tok = Math.min(128, Math.floor(tau * rate))
      T(c, n, 30, y + 16, { s: 13, c: col }); T(c, sub, 30, y + 34, { s: 10, c: MUTE })
      for (let i = 0; i < 128; i++) {
        const cx = 200 + (i % 32) * 12, cy = y + Math.floor(i / 32) * 12
        R(c, cx, cy, 9, 9, null, i < tok ? col : 'rgba(236,230,217,.07)')
      }
      T(c, p > .88 ? rate.toFixed(2) : tau > 0 ? (tok / Math.max(.01, tau)).toFixed(2) : '—', 640, y + 26, { s: 26, f: SERIF, w: 400, c: col })
      T(c, 'tok/s', 640, y + 44, { s: 10, c: MUTE })
    })
    if (p > .9) {
      const k = eo(seg(p, .9, 1)); c.globalAlpha = k
      L(c, 730, 240, 750, 240, SIG); L(c, 750, 240, 750, 318, SIG); L(c, 730, 318, 750, 318, SIG)
      T(c, '−4.7%', 758, 284, { s: 11, c: SIG }); c.globalAlpha = 1
    }
  },

  pcb(c, p, t) {
    pcbAssets()
    const B = PCB, bx = 30, by = 40, bw = 480, bh = 330
    c.drawImage(B.img, bx, by, bw, bh); R(c, bx, by, bw, bh, LINE2)
    T(c, 'BOARD · 1 image · ' + B.tiles.length + ' overlapping tiles', bx, by - 12, { s: 10.5, c: MUTE })
    const idx = Math.min(B.tiles.length, Math.floor(seg(p, .1, .78) * (B.tiles.length + .999)))
    B.tiles.forEach((q, k) => {
      if (k < idx) { c.fillStyle = 'rgba(13,13,11,.22)'; c.fillRect(bx + q.x, by + q.y, q.w, q.h) }
    })
    const cur = B.tiles[Math.min(idx, B.tiles.length - 1)]
    if (p > .08 && idx < B.tiles.length) R(c, bx + cur.x, by + cur.y, cur.w, cur.h, SIG, null, 2)
    const found = B.defects.filter(d => d.tile < idx)
    found.forEach(d => { R(c, bx + d.x - 12, by + d.y - 12, 24, 24, LIME, null, 1.5); T(c, d.type, bx + d.x + 15, by + d.y - 8, { s: 10, c: LIME }) })
    // zoomed inset
    const ix = 540, iy = 40, iw = 230, ih = 210
    T(c, 'TILE ' + (Math.min(idx, B.tiles.length - 1) + 1) + ' · full resolution', ix, iy - 12, { s: 10.5, c: MUTE })
    const sx = cur.x / bw * B.img.width, sy = cur.y / bh * B.img.height, sw = cur.w / bw * B.img.width, sh = cur.h / bh * B.img.height
    c.drawImage(B.img, sx, sy, sw, sh, ix, iy, iw, ih); R(c, ix, iy, iw, ih, SIG)
    B.defects.forEach(d => {
      if (d.x < cur.x || d.x > cur.x + cur.w || d.y < cur.y || d.y > cur.y + cur.h || p < .1) return
      const zx = ix + (d.x - cur.x) / cur.w * iw, zy = iy + (d.y - cur.y) / cur.h * ih
      R(c, zx - 22, zy - 22, 44, 44, LIME, null, 2); T(c, d.type + ' · ' + d.conf, zx - 22, zy - 28, { s: 10.5, c: LIME })
    })
    // VLM
    const v = seg(p, .8, 1)
    R(c, 540, 270, 230, 100, v > 0 ? LINE2 : LINE, PANEL)
    T(c, 'VLM ›', 552, 290, { s: 10.5, c: v > 0 ? SIG : MUTE })
    const msg = 'Thin copper spur off a signal trace. It could bridge to a neighbour under stress; flag for rework.'
    const shown = msg.slice(0, Math.floor(v * msg.length))
    wrap(c, shown + (v > 0 && v < 1 ? '▍' : ''), 552, 310, 206, 15, { s: 11, c: INK })
    T(c, 'detections ' + found.length + ' / ' + B.defects.length + '   ·   merged to board coordinates', 30, 400, { s: 11, c: found.length ? LIME : MUTE })
    T(c, 'YOLO per tile → NMS across overlaps → VLM description', 30, 424, { s: 11, c: INK2 })
  }
}
function wrap(c, s, x, y, w, lh, o) {
  c.font = (o.w || 500) + ' ' + ((o.s || 12) * FS).toFixed(1) + 'px ' + MONO
  let line = '', yy = y
  for (const word of s.split(' ')) {
    const test = line ? line + ' ' + word : word
    if (c.measureText(test).width > w && line) { T(c, line, x, yy, o); line = word; yy += lh } else line = test
  }
  if (line) T(c, line, x, yy, o)
}

/* ATLAS assets: one procedural landscape, seen as a satellite map and as a thermal crop */
let ATLAS = null
function atlasAssets() {
  if (ATLAS) return
  const hash = (x, y) => frac(Math.sin(x * 127.1 + y * 311.7) * 43758.5453)
  const field = (x, y) => {
    let v = .5 + .16 * Math.sin(x * 9 + Math.sin(y * 5) * 1.5) * Math.cos(y * 7 - x * 2) + .07 * Math.sin(x * 37 + y * 17) * Math.sin(y * 29 - x * 11)
    const fx = Math.floor(x * 11 + Math.sin(y * 4) * .6), fy = Math.floor(y * 11 + Math.sin(x * 3) * .5)
    v += (hash(fx, fy) - .5) * .32
    const road = Math.min(Math.abs(y - .18 - .3 * x - .03 * Math.sin(x * 8)), Math.abs(x - .55 - .08 * Math.sin(y * 6)), Math.abs(y - .55 + .12 * x))
    if (road < .006) v = .97; else if (road < .011) v *= .55
    if (Math.abs(y - .4 - .08 * Math.sin(x * 7 + 1)) < .014) v = .1
    return clamp(v)
  }
  const mk = (w, h) => { const el = document.createElement('canvas'); el.width = w; el.height = h; return el }
  const map = mk(345, 240), mc = map.getContext('2d'), mi = mc.createImageData(345, 240)
  for (let j = 0; j < 240; j++) for (let i = 0; i < 345; i++) {
    const v = field(i / 345, j / 345), o = (j * 345 + i) * 4
    mi.data[o] = v * 228; mi.data[o + 1] = v * 222; mi.data[o + 2] = v * 206; mi.data[o + 3] = 255
  }
  mc.putImageData(mi, 0, 0)
  const theta = .42, L0 = [.7, .3], hs = .1
  const th = mk(120, 120), tc2 = th.getContext('2d'), ti = tc2.createImageData(120, 120)
  const ramp = [[13, 13, 11], [70, 22, 10], [255, 90, 31], [255, 196, 140], [245, 238, 225]]
  for (let j = 0; j < 120; j++) for (let i = 0; i < 120; i++) {
    const u = (i / 119 * 2 - 1) * hs, w = (j / 119 * 2 - 1) * hs
    const x = L0[0] + u * Math.cos(theta) - w * Math.sin(theta), y = L0[1] + u * Math.sin(theta) + w * Math.cos(theta)
    let v = clamp(1.05 - field(x, y) * .85 + .06 * Math.sin(i * .3) * Math.cos(j * .25))
    const f = v * 3.999, k = Math.floor(f), r = f - k, a = ramp[k], b = ramp[k + 1], o = (j * 120 + i) * 4
    ti.data[o] = lerp(a[0], b[0], r); ti.data[o + 1] = lerp(a[1], b[1], r); ti.data[o + 2] = lerp(a[2], b[2], r); ti.data[o + 3] = 255
  }
  tc2.putImageData(ti, 0, 0)
  const cands = [[.2, .2], [.42, .52], [.7, .3], [.86, .52], [.32, .38]]
  const r = rng(11), corr = []
  for (let k = 0; k < 16; k++) {
    const u = (r() * 2 - 1) * .85, w = (r() * 2 - 1) * .85
    const a = [30 + (u + 1) / 2 * 200, 88 + (w + 1) / 2 * 200]
    const x = L0[0] + u * hs * Math.cos(theta) - w * hs * Math.sin(theta), y = L0[1] + u * hs * Math.sin(theta) + w * hs * Math.cos(theta)
    corr.push([a, [300 + x * 460, 56 + y * 460]])
  }
  ATLAS = { map, thermal: th, cands, trueIdx: 2, theta, corr }
}

/* PCB assets: a procedural board with four planted defects */
let PCB = null
function pcbAssets() {
  if (PCB) return
  const W = 960, H = 660, s = 2, el = document.createElement('canvas'); el.width = W; el.height = H
  const c = el.getContext('2d'), r = rng(42), CU = '#c07a3c', CUD = '#7d4a22'
  c.fillStyle = '#171a12'; c.fillRect(0, 0, W, H)
  c.strokeStyle = 'rgba(198,242,78,.05)'; c.lineWidth = 1
  for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke() }
  c.lineCap = 'round'; c.lineJoin = 'round'
  for (let k = 0; k < 46; k++) { // orthogonal traces
    let x = Math.round(r() * 40) * 24, y = Math.round(r() * 27) * 24
    c.strokeStyle = CU; c.lineWidth = r() < .3 ? 6 : 3.5; c.beginPath(); c.moveTo(x, y)
    for (let j = 0; j < 4; j++) { if (j % 2) y += (Math.round(r() * 8) - 4) * 24; else x += (Math.round(r() * 10) - 5) * 24; c.lineTo(x, y) }
    c.stroke()
    c.fillStyle = CU; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); c.fillStyle = '#0b0b09'; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill()
  }
  for (let k = 0; k < 6; k++) { // chips
    const x = 60 + r() * 800, y = 60 + r() * 520, w = 70 + r() * 70, h = 44 + r() * 50
    for (let i = 8; i < w - 6; i += 12) { c.fillStyle = '#d9d2c2'; c.fillRect(x + i, y - 8, 5, 8); c.fillRect(x + i, y + h, 5, 8) }
    c.fillStyle = '#0d0d0b'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(236,230,217,.35)'; c.font = '500 12px ' + MONO; c.fillText('U' + (k + 1), x + 8, y + 18)
  }
  const defects = [{ x: 120, y: 92, type: 'missing hole', conf: '0.91' }, { x: 336, y: 196, type: 'short', conf: '0.88' }, { x: 412, y: 292, type: 'spur', conf: '0.84' }, { x: 200, y: 268, type: 'open circuit', conf: '0.86' }]
  const X = v => v * s
  // missing hole: a row of pads, one without its drill
  for (let i = -2; i <= 2; i++) { const px = X(defects[0].x) + i * 26, py = X(defects[0].y); c.fillStyle = CU; c.beginPath(); c.arc(px, py, 8, 0, TAU); c.fill(); if (i) { c.fillStyle = '#0b0b09'; c.beginPath(); c.arc(px, py, 3.2, 0, TAU); c.fill() } }
  // short: two parallel traces bridged
  c.strokeStyle = CU; c.lineWidth = 4; const sx = X(defects[1].x), sy = X(defects[1].y)
  c.beginPath(); c.moveTo(sx - 60, sy - 7); c.lineTo(sx + 60, sy - 7); c.moveTo(sx - 60, sy + 7); c.lineTo(sx + 60, sy + 7); c.stroke(); c.fillStyle = CU; c.fillRect(sx - 3, sy - 7, 6, 14)
  // spur
  const px = X(defects[2].x), py = X(defects[2].y)
  c.beginPath(); c.moveTo(px - 70, py); c.lineTo(px + 70, py); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 5, py - 9); c.stroke()
  // open circuit
  const ox = X(defects[3].x), oy = X(defects[3].y)
  c.lineWidth = 4; c.beginPath(); c.moveTo(ox - 70, oy); c.lineTo(ox - 3, oy); c.moveTo(ox + 4, oy); c.lineTo(ox + 70, oy); c.stroke()
  c.fillStyle = CUD; c.fillRect(ox - 3, oy - 1, 1, 2)
  // tiles: 4 × 3 with 20% overlap, in board units (480 × 330)
  const cols = 4, rows = 3, tw = 480 / (cols - (cols - 1) * .2), thh = 330 / (rows - (rows - 1) * .2), tiles = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) tiles.push({ x: i * tw * .8, y: j * thh * .8, w: tw, h: thh })
  defects.forEach(d => { d.tile = tiles.findIndex(q => d.x >= q.x + 6 && d.x <= q.x + q.w - 6 && d.y >= q.y + 6 && d.y <= q.y + q.h - 6) })
  PCB = { img: el, tiles, defects }
}

/* ─── Skill modules: small looping demos (virtual 400 × 200) ─── */
const RAG_D = ['d3', 'd1', 'd5', 'd2', 'd4'], RAG_B = ['d1', 'd4', 'd3', 'd5', 'd2']
const RAG_F = (() => { const sc = {}; RAG_D.forEach((d, i) => sc[d] = (sc[d] || 0) + 1 / (60 + i)); RAG_B.forEach((d, i) => sc[d] = (sc[d] || 0) + 1 / (60 + i)); return Object.keys(sc).sort((a, b) => sc[b] - sc[a]) })()
const miniDraw = {
  agents(c, t) {
    const n = [['plan', 70, 50], ['act', 330, 50], ['observe', 330, 150], ['verify', 70, 150]]
    const loop = t / 1.1, k = Math.floor(loop) % 4, f = eio(frac(loop)), lap = Math.floor(loop / 4)
    n.forEach(([s, x, y], i) => { const a = n[(i + 1) % 4]; L(c, x, y, a[1], a[2], LINE, 1.5) })
    n.forEach(([s, x, y], i) => { R(c, x - 46, y - 16, 92, 32, i === k ? SIG : LINE2, PANEL); T(c, s, x, y + 5, { a: 'center', s: 13, c: i === k ? INK : INK2 }) })
    const a = n[k], b = n[(k + 1) % 4]; D(c, lerp(a[1], b[1], f), lerp(a[2], b[2], f), 5, SIG)
    T(c, k === 3 ? (lap % 3 === 2 ? '↺ retry: claim unsupported' : '✓ state committed') : 'state machine · cyclic graph', 200, 104, { a: 'center', s: 11, c: k === 3 ? (lap % 3 === 2 ? SIG : LIME) : MUTE })
  },
  rag(c, t) {
    const f = eio(seg(frac(t / 5), .2, .7))
    T(c, 'dense', 40, 26, { s: 11, c: MUTE }); T(c, 'BM25', 150, 26, { s: 11, c: MUTE }); T(c, 'fused · RRF', 290, 26, { s: 11, c: SIG })
    const y = i => 46 + i * 30
    RAG_D.forEach((d, i) => { R(c, 30, y(i) - 14, 70, 22, LINE2, PANEL); T(c, d, 65, y(i) + 1, { a: 'center', s: 11, c: INK2 }) })
    RAG_B.forEach((d, i) => { R(c, 140, y(i) - 14, 70, 22, LINE2, PANEL); T(c, d, 175, y(i) + 1, { a: 'center', s: 11, c: INK2 }) })
    RAG_F.forEach((d, i) => {
      const a = RAG_D.indexOf(d), b = RAG_B.indexOf(d)
      c.globalAlpha = .5 * (1 - f) + .1; L(c, 100, y(a) - 3, 280, y(i) - 3, i === 0 ? SIG : LINE2); L(c, 210, y(b) - 3, 280, y(i) - 3, i === 0 ? SIG : LINE2); c.globalAlpha = 1
      R(c, 280, y(i) - 14, 90 * (f * .8 + .2), 22, null, i === 0 ? 'rgba(255,90,31,.8)' : 'rgba(236,230,217,.16)')
      T(c, d, 290, y(i) + 1, { s: 11, c: i === 0 ? BG : INK, al: f })
    })
  },
  vision(c, t) {
    const shape = (x, y) => Math.hypot(x - 7, y - 7) < 5.2 || (x > 9 && x < 15 && y > 3 && y < 12)
    const scan = frac(t / 4) * 15
    for (let y = 0; y < 15; y++) for (let x = 0; x < 16; x++) {
      const v = shape(x, y) ? 1 : 0
      R(c, 22 + x * 10, 24 + y * 10, 9, 9, null, v ? INK2 : 'rgba(236,230,217,.07)')
      const e = v && (!shape(x + 1, y) || !shape(x - 1, y) || !shape(x, y + 1) || !shape(x, y - 1))
      R(c, 218 + x * 10, 24 + y * 10, 9, 9, null, y < scan && e ? LIME : 'rgba(236,230,217,.07)')
    }
    L(c, 18, 24 + scan * 10, 182, 24 + scan * 10, SIG, 2)
    T(c, 'input', 22, 190, { s: 10.5, c: MUTE }); T(c, 'edges (Sobel)', 218, 190, { s: 10.5, c: LIME }); T(c, '→', 196, 104, { s: 16, c: SIG })
  },
  ml(c, t) {
    const layers = [3, 5, 5, 2], xs = [50, 150, 250, 350], cyc = frac(t / 3.4), fwd = cyc < .5, f = fwd ? cyc * 2 : (cyc - .5) * 2
    const pos = (l, i) => [xs[l], 100 + (i - (layers[l] - 1) / 2) * 30]
    for (let l = 0; l < 3; l++) for (let i = 0; i < layers[l]; i++) for (let j = 0; j < layers[l + 1]; j++) { const a = pos(l, i), b = pos(l + 1, j); L(c, a[0], a[1], b[0], b[1], 'rgba(236,230,217,.09)') }
    const front = fwd ? f * 3 : 3 - f * 3
    for (let l = 0; l < 4; l++) for (let i = 0; i < layers[l]; i++) { const [x, y] = pos(l, i), lit = Math.abs(front - l) < .5; D(c, x, y, lit ? 6 : 4.5, lit ? (fwd ? INK : SIG) : '#3a3832') }
    const loss = (1.9 * Math.exp(-((t / 3.4) % 12) * .35) + .08).toFixed(3)
    T(c, fwd ? 'forward' : 'backward · ∂L/∂w', 200, 188, { a: 'center', s: 11, c: fwd ? INK2 : SIG }); T(c, 'loss ' + loss, 392, 24, { a: 'right', s: 11, c: LIME })
  },
  sys(c, t) {
    const budget = 16.7, base = 160, sc2 = 7.5
    L(c, 20, base - budget * sc2, 390, base - budget * sc2, SIG, 1, [4, 4]); T(c, '16.7 ms · 60 fps budget', 390, base - budget * sc2 - 6, { a: 'right', s: 10.5, c: SIG })
    const off = t * 9
    for (let k = 0; k < 36; k++) {
      const n = Math.floor(off) + k, ms = 3.7 + 2.3 * frac(Math.sin(n * 12.9898) * 43758.5)
      const x = 20 + k * 10.4 - frac(off) * 10.4
      if (x < 18) continue
      R(c, x, base - ms * sc2, 7, ms * sc2, null, k > 32 ? INK : 'rgba(236,230,217,.45)')
    }
    L(c, 20, base, 390, base, LINE2)
    T(c, '10,000 robots · frame 3.7–6 ms · CPU only', 20, 188, { s: 10.5, c: INK2 })
  },
  sse(c, t) {
    const words = 'event: token  data: The report is ready. Valuation and risk scores attached.'.split(' ').filter(Boolean)
    const cyc = (t * 3.2) % (words.length + 6), shown = Math.min(words.length, Math.floor(cyc))
    R(c, 20, 36, 96, 34, LINE2, PANEL); T(c, 'FastAPI', 68, 58, { a: 'center', s: 12 }); R(c, 284, 36, 96, 34, LINE2, PANEL); T(c, 'browser', 332, 58, { a: 'center', s: 12 })
    L(c, 116, 53, 284, 53, LINE2, 1, [3, 4]); T(c, 'text/event-stream', 200, 30, { a: 'center', s: 10, c: MUTE })
    if (shown < words.length) { const f = frac(cyc); D(c, lerp(116, 284, f), 53, 4, SIG) }
    wrap(c, words.slice(2, Math.max(2, shown)).join(' ') + (shown < words.length ? ' ▍' : ''), 20, 110, 360, 20, { s: 13, c: INK })
  }
}

/* ─── Story: counters and the horizontal track ─── */
const counters = $$('[data-count]').map(el => ({ el, to: +el.dataset.count, dec: +el.dataset.dec, t0: 0, done: false }))
function renderCounter(o, now) {
  if (!o.t0) return
  const k = RM ? 1 : eo(clamp((now - o.t0) / 1500)), v = o.to * k
  o.el.textContent = v.toLocaleString('en-US', { minimumFractionDigits: o.dec, maximumFractionDigits: o.dec })
  if (k >= 1) o.done = true
}

/* ─── Reveal: a chapter's entrance plays when its layer arrives ─── */
for (const sec of $$('[data-scene]')) $$('.reveal', sec).forEach((el, i) => el.style.setProperty('--i', i % 6))
waveSets.forEach(ws => ws.items.forEach(it => it.el.classList.remove('reveal')))

/* ─── Typographic voice ─── */
// Headings: every word rises out of its own mask.
function splitWords(el) {
  let i = 0
  const walk = node => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment()
        for (const part of n.textContent.split(/(\s+)/)) {
          if (!part) continue
          if (/^\s+$/.test(part)) { frag.append(part); continue }
          const w = document.createElement('span'), inner = document.createElement('span')
          w.className = 'w'; inner.textContent = part; inner.style.setProperty('--wi', i++); w.append(inner); frag.append(w)
        }
        n.replaceWith(frag)
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('caret')) walk(n)
    }
  }
  walk(el)
}
$$('main h2').forEach(splitWords)

// Narration: words arrive one at a time, like a voice-over being subtitled.
$$('[data-narr] p').forEach(p => {
  let i = 0
  for (const n of [...p.childNodes]) {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment()
      for (const part of n.textContent.split(/(\s+)/)) {
        if (!part) continue
        if (/^\s+$/.test(part)) { frag.append(part); continue }
        const w = document.createElement('span'); w.className = 'nw'; w.textContent = part; w.style.setProperty('--w', i++); frag.append(w)
      }
      n.replaceWith(frag)
    } else if (n.nodeType === 1) { n.classList.add('nw'); n.style.setProperty('--w', i++) }
  }
})

// Labels decode like terminal output when they come into view.
const GLYPHS = '#%&*+=<>/\\_-01'
function scramble(el) {
  if (RM || el.dataset.sc) return
  el.dataset.sc = 1
  const final = el.textContent, len = final.length, start = performance.now(), dur = 420 + len * 22
  const step = now => {
    const k = clamp((now - start) / dur), n = Math.floor(k * len)
    let out = final.slice(0, n)
    for (let i = n; i < len; i++) out += final[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0]
    el.textContent = k < 1 ? out : final
    if (k < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
const SCRAMBLE = '.label, .b-lab, .b-tag, .f-tag, .mod-h span:last-child, .meta-row dt'
function arrive(s) {
  if (s.el.classList.contains('in')) return
  s.el.classList.add('in')
  $$(SCRAMBLE, s.el).forEach(el => { const w = el.closest('.waving'); if (!w) scramble(el) })
}

// Hero counter: "10,000" robots, counted.
const tcount = $('.t-count')
if (tcount) counters.push({ el: tcount, to: +tcount.dataset.to, dec: 0, t0: performance.now() + 900, done: false })
const same = $('.t-same'), contactScene = scenes.find(s => s.el.id === 'contact')
let lsLast = ''

/* ─── Main loop ─── */
const t0 = performance.now()
let last = 0
function frame(now) {
  requestAnimationFrame(frame)
  const t = RM ? 0 : (now - t0) / 1000
  Y = scrollY
  // reads first
  const boxes = { lcm: lcmBox.getBoundingClientRect(), gather: converge.getBoundingClientRect() }
  let active = scenes[0]
  scenes.forEach((s, i) => {
    s.enter = i === 0 ? 1 : clamp((Y - (s.a - TR / 2)) / TR)
    s.exit = i === scenes.length - 1 ? 0 : clamp((Y - (s.b - TR / 2)) / TR)
    s.p = clamp((Y - s.d0) / Math.max(1, s.d1 - s.d0))
    if (Y + TR / 2 >= s.a) active = s
  })
  // chapter layers: the next one grows out of the centre, the current one flies past
  for (const s of scenes) {
    const vis = s.enter > 0 && s.exit < 1, st = s.stage.style
    if (vis !== s.vis) { st.visibility = vis ? 'visible' : 'hidden'; s.vis = vis }
    if (!vis) continue
    let sc, op
    if (s.exit > 0) { const k = eio(s.exit); sc = 1 + .55 * k; op = clamp(1 - s.exit * 1.9) } else { const k = eo(clamp((s.enter - .25) / .75)); sc = .4 + .6 * k; op = clamp((s.enter - .38) / .5) }
    st.transform = RM ? 'none' : 'scale(' + sc.toFixed(4) + ')'
    st.opacity = op.toFixed(3)
    st.zIndex = s.exit > 0 ? 2 : 1
    st.pointerEvents = op > .6 ? 'auto' : 'none'
    if (s.enter > .35) arrive(s)
  }
  // waves inside a chapter
  for (const ws of waveSets) {
    if (!ws.per || !ws.s.vis) continue
    const q = ws.s.p
    ws.items.forEach((it, i) => {
      const k = Math.floor(i / ws.per), sv = q * ws.n - k
      const e = k === 0 ? 1 : clamp((sv + .02) / .3), x = k === ws.n - 1 ? 0 : clamp((sv - .8) / .2)
      let tf, op
      if (x > 0) { const z = eio(x); tf = 'translate(' + (-it.dx * z * .4).toFixed(1) + 'px,' + (-it.dy * z * .4).toFixed(1) + 'px) scale(' + (1 + .6 * z).toFixed(3) + ')'; op = clamp(1 - x * 1.7) }
      else { const z = eo(e); tf = 'translate(' + (it.dx * (1 - z)).toFixed(1) + 'px,' + (it.dy * (1 - z)).toFixed(1) + 'px) scale(' + (.12 + .88 * z).toFixed(3) + ')'; op = Math.min(1, e * 1.3) }
      const st = it.el.style
      st.transform = RM ? 'none' : tf; st.opacity = op.toFixed(3); st.visibility = op > .01 ? 'inherit' : 'hidden'
      st.pointerEvents = op > .6 ? 'auto' : 'none'
      if (ws.s === story) {
        const on = e >= 1 && x < .4
        if (on !== it.el.classList.contains('on')) it.el.classList.toggle('on', on)
        if (on) $$('[data-count]', it.el).forEach(el => { const o = counters.find(o => o.el === el); if (!o.t0) o.t0 = now })
      }
      if (!it.seen && e > .6 && ws.s.el.classList.contains('in')) { it.seen = true; $$(SCRAMBLE, it.el).forEach(scramble) }
    })
  }
  counters.forEach(o => { if (o.t0 && !o.done) renderCounter(o, now) })
  // captions: only the chapter on screen speaks
  for (const s of scenes) {
    if (!s.narr.length) continue
    const idx = s === active && s.vis ? Math.min(s.narr.length - 1, Math.floor(s.p * s.narr.length * .999)) : -1
    if (idx !== s.idx) { s.narr.forEach((p, i) => p.classList.toggle('on', i === idx)); s.idx = idx }
  }
  // the last headline gathers as the swarm does
  if (same) {
    const ls = (RM ? -.01 : lerp(.42, -.01, eo(seg(contactScene.p, .2, .78)))).toFixed(3) + 'em'
    if (ls !== lsLast) { lsLast = ls; same.style.setProperty('--ls', ls) }
  }
  // HUD
  const key = active.ch
  if (key !== hudKey) {
    hudKey = key; chNum.textContent = active.ch; chName.textContent = active.name
    scenes.forEach(s => s.tick && s.tick.classList.toggle('on', s === active))
  }
  fill.style.transform = 'scaleX(' + clamp(Y / docH).toFixed(4) + ')'
  if (now - last > 40) { tc.textContent = timecode(clamp(Y / docH) * 240); last = now }
  // swarm
  current = active
  stepSwarm(t, active, boxes)
  // monitors near the viewport
  for (const d of drawCanvases) {
    const s = d.s
    if (!s.vis) continue
    const c = d.c, W = d.el.width, H = d.el.height
    c.setTransform(W / 800, 0, 0, H / 500, 0, 0); c.clearRect(0, 0, 800, 500)
    scenesDraw[d.key](c, s.p, t)
  }
  for (const m of minis) {
    if (!m.s || !m.s.vis) continue
    const c = m.c, W = m.el.width, H = m.el.height
    c.setTransform(W / 400, 0, 0, H / 200, 0, 0); c.clearRect(0, 0, 400, 200)
    miniDraw[m.key](c, t + 3)
  }
}

let rz
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(measure, 120) })
addEventListener('load', measure)
if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure)
measure()
requestAnimationFrame(frame)

})()
