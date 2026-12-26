// The Mason's Arch v0.5.0 — dawn quarry gorge, timber centering,
// limestone voussoirs. The sim lives in physics.js; this file
// only renders and animates it.
import * as THREE from 'three';
import {
  VERSION, LEVELS, createState, applyAction, legalSlots,
  nextSlot, stressOf, keystoneIndex, nextGust, freshSlots,
} from './physics.js?v=0.5.0';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const TRAY_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'E'];

// ---------- persistent progress + settings ----------
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
let progress = store.get('masons-arch-progress', { unlocked: 1, ranks: {} });
if (params.get('unlock') === '1') progress.unlocked = LEVELS.length;
let settings = { sound: true, volume: 80, shake: false, flash: false,
  ...store.get('masons-arch-settings', {}) };

// ---------- audio (Web Audio synth, no assets) ----------
let audioCtx = null;
function audio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null) {
  if (!settings.sound) return;
  const ctx = audio(); const t = ctx.currentTime;
  const osc = ctx.createOscillator(); const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain * settings.volume / 100, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination); osc.start(t); osc.stop(t + dur);
}
function noiseBurst(dur, gain = 0.25, freq = 900) {
  if (!settings.sound) return;
  const ctx = audio(); const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain * settings.volume / 100;
  src.connect(filter).connect(g).connect(ctx.destination); src.start(t);
}
const sfx = {
  hover: () => tone(660, 0.05, 'triangle', 0.05),
  select: () => { tone(420, 0.07, 'triangle', 0.1); noiseBurst(0.05, 0.06, 2400); },
  deny: () => tone(160, 0.14, 'square', 0.07, 120),
  place: () => { tone(95, 0.22, 'sine', 0.5, 55); noiseBurst(0.12, 0.22, 700); },
  keystone: () => { tone(75, 0.4, 'sine', 0.65, 42); noiseBurst(0.25, 0.3, 550); },
  kink: () => { noiseBurst(0.18, 0.3, 3200); tone(210, 0.2, 'sawtooth', 0.08, 140); },
  crack: () => { noiseBurst(0.3, 0.4, 3800); tone(140, 0.3, 'sawtooth', 0.1, 80); },
  holds: () => [523, 659, 784, 1047].forEach((f, i) =>
    setTimeout(() => tone(f, 0.5, 'triangle', 0.16), i * 130)),
  fall: () => { noiseBurst(0.9, 0.5, 500); tone(70, 0.9, 'sine', 0.5, 34); },
  gust: () => { noiseBurst(0.7, 0.32, 1600); tone(320, 0.6, 'sine', 0.05, 180); },
  prop: () => { tone(180, 0.16, 'triangle', 0.22, 120); noiseBurst(0.1, 0.14, 800); },
  strike: () => { noiseBurst(0.22, 0.36, 2600); tone(240, 0.2, 'square', 0.07, 150); },
};

// ---------- renderer / scene ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.radius = 4;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
const CAM_HOME = new THREE.Vector3(0, 3.9, 19.6);
let camDist = 19.6;
camera.position.copy(CAM_HOME);

let level = LEVELS[0];
let state = createState(level);
let screen = 'menu';
let selected = null;
let trauma = 0;
let builtForMenu = true;

scene.fog = new THREE.Fog(level.fog, 34, 86);
const hemi = new THREE.HemisphereLight(0xc4d8ee, 0x8a6f4d, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(level.sun, 2.75);
sun.position.set(level.sunAt[0], level.sunAt[1] + 6, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -10;
scene.add(sun);
const fill = new THREE.DirectionalLight(0x9db8d8, 0.65);
fill.position.set(10, 4, 8);
scene.add(fill);
// Warm bounce off the river and gorge floor, from below-front.
const bounce = new THREE.DirectionalLight(0xe8b07a, 0.38);
bounce.position.set(0, -8, 10);
scene.add(bounce);

// ---------- procedural textures ----------
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const limestoneTex = canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#d3c5a2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = `rgba(${105 + rnd() * 95},${92 + rnd() * 72},${58 + rnd() * 48},${0.14 + rnd() * 0.26})`;
    g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1 + rnd() * 3);
  }
  for (let i = 0; i < 34; i++) { // pale quartz flecks
    g.fillStyle = `rgba(246,238,214,${0.25 + rnd() * 0.3})`;
    g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 9, 2);
  }
  g.strokeStyle = 'rgba(84,68,42,.5)'; g.lineWidth = 1.6;
  for (let i = 0; i < 40; i++) { // chisel marks, diagonal dressing
    const x = rnd() * w, y = rnd() * h;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16 + rnd() * 26, y + 7 - rnd() * 5); g.stroke();
  }
  g.strokeStyle = 'rgba(70,56,36,.28)';
  for (let i = 0; i < 7; i++) { // hairline weathering cracks
    let x = rnd() * w, y = rnd() * h;
    g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 5; j++) { x += 8 - rnd() * 16; y += 10 + rnd() * 14; g.lineTo(x, y); }
    g.stroke();
  }
});
const strataTex = canvasTexture(512, 256, (g, w, h) => {
  const bands = ['#a8906c', '#9c8464', '#b09a74', '#8f7a5c', '#a48a66', '#867154'];
  let y = 0;
  for (let b = 0; y < h; b++) {
    const bh = 22 + rnd() * 30;
    g.fillStyle = bands[b % bands.length]; g.fillRect(0, y, w, bh + 2);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${60 + rnd() * 80},${48 + rnd() * 60},${30 + rnd() * 40},${0.12 + rnd() * 0.25})`;
      g.fillRect(rnd() * w, y + rnd() * bh, 2 + rnd() * 7, 1 + rnd() * 3);
    }
    g.fillStyle = 'rgba(46,36,24,.32)'; g.fillRect(0, y + bh - 2, w, 3);
    g.fillStyle = 'rgba(240,226,196,.16)'; g.fillRect(0, y, w, 2);
    y += bh;
  }
  for (let i = 0; i < 26; i++) { // vertical joint fractures
    g.strokeStyle = `rgba(50,40,26,${0.25 + rnd() * 0.3})`; g.lineWidth = 1.4;
    const x = rnd() * w;
    g.beginPath(); g.moveTo(x, rnd() * h * 0.4); g.lineTo(x + 6 - rnd() * 12, h); g.stroke();
  }
});
strataTex.repeat.set(2, 0.55);
const grassTex = canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#66713f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4200; i++) {
    g.fillStyle = `rgba(${70 + rnd() * 70},${95 + rnd() * 70},${38 + rnd() * 40},${0.25 + rnd() * 0.4})`;
    g.fillRect(rnd() * w, rnd() * h, 2, 3 + rnd() * 6);
  }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(214,178,96,${0.2 + rnd() * 0.3})`;
    g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 4, 0, 7); g.fill();
  }
});
grassTex.repeat.set(4, 2);
const timberTex = canvasTexture(256, 128, (g, w, h) => {
  g.fillStyle = '#8a6844'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 42; i++) {
    g.strokeStyle = `rgba(${60 + rnd() * 50},${38 + rnd() * 34},18,${0.25 + rnd() * 0.3})`;
    g.lineWidth = 1 + rnd() * 2.4;
    const y = rnd() * h;
    g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y + 4 - rnd() * 8, w * 0.7, y + 4 - rnd() * 8, w, y);
    g.stroke();
  }
});
const riverTex = canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#4a6b84'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(210,228,240,${0.1 + rnd() * 0.3})`;
    g.lineWidth = 1 + rnd() * 2;
    const y = rnd() * h, x = rnd() * w;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22 + rnd() * 60, y); g.stroke();
  }
});
riverTex.repeat.set(6, 2);

// ---------- materials ----------
const MAT = {
  limestone: new THREE.MeshStandardMaterial({ map: limestoneTex, roughness: 0.92 }),
  limestoneDark: new THREE.MeshStandardMaterial({ map: limestoneTex, color: 0xa79a7e, roughness: 0.95 }),
  keystone: new THREE.MeshStandardMaterial({ map: limestoneTex, color: 0xf2cf96, roughness: 0.82 }),
  timber: new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.9 }),
  timberDark: new THREE.MeshStandardMaterial({ map: timberTex, color: 0xd8bc94, roughness: 0.95 }),
  pine: new THREE.MeshStandardMaterial({ color: 0x2c4a36, roughness: 1, flatShading: true }),
  pineLight: new THREE.MeshStandardMaterial({ color: 0x3d6142, roughness: 1, flatShading: true }),
  pineFar: new THREE.MeshStandardMaterial({ color: 0x46606a, roughness: 1 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x5c4630, roughness: 1 }),
  rust: new THREE.MeshStandardMaterial({ color: 0xa34a24, roughness: 0.8 }),
  pennant: new THREE.MeshStandardMaterial({ color: 0xb4552a, side: THREE.DoubleSide, roughness: 0.9 }),
  pennantGold: new THREE.MeshStandardMaterial({ color: 0xd9a441, side: THREE.DoubleSide, roughness: 0.9 }),
  ghost: new THREE.MeshStandardMaterial({
    color: 0xff9d2e, transparent: true, opacity: 0.5, depthWrite: false,
    emissive: 0xe07f14, emissiveIntensity: 1.3, roughness: 0.5,
  }),
  ghostEdge: new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.95 }),
  stoneEdge: new THREE.LineBasicMaterial({ color: 0x54432a, transparent: true, opacity: 0.5 }),
  mark: new THREE.MeshStandardMaterial({ color: 0x6d3a1e, roughness: 0.9 }),
  grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }),
  rock: new THREE.MeshStandardMaterial({ map: strataTex, color: 0xd8c6a4, roughness: 1, flatShading: true }),
  mortar: new THREE.MeshStandardMaterial({
    color: 0xf4ecd8, transparent: true, opacity: 0.65, roughness: 0.35,
  }),
};
const strataMats = [0xf0e4cc, 0xe2d2b2, 0xf6ecd6, 0xd8c4a2, 0xeaddc0, 0xcdb894]
  .map((c) => new THREE.MeshStandardMaterial({ map: strataTex, color: c, roughness: 1 }));

function box(w, h, d, mat, x, y, z, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function beamBetween(a, b, thickness, mat, parent = scene) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(thickness, thickness, len, 7), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ---------- world: sky, gorge, river, pines ----------
const world = new THREE.Group();
scene.add(world);
const skyCanvas = document.createElement('canvas');
skyCanvas.width = 64; skyCanvas.height = 512;
const skyTex = new THREE.CanvasTexture(skyCanvas);
skyTex.colorSpace = THREE.SRGBColorSpace;
function paintSky(lv) {
  const ctx = skyCanvas.getContext('2d');
  const top = `#${lv.sky[0].toString(16).padStart(6, '0')}`;
  const horizon = `#${lv.sky[1].toString(16).padStart(6, '0')}`;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  // Frame top sits ~18 degrees over the horizon, so the dawn
  // band must hug the equator or it fills the whole sky.
  grad.addColorStop(0, top);
  grad.addColorStop(0.4, top);
  grad.addColorStop(0.475, horizon);
  grad.addColorStop(0.515, horizon);
  grad.addColorStop(0.56, '#8a6248');
  grad.addColorStop(1, '#4c3a2c');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 512);
  skyTex.needsUpdate = true;
}
paintSky(level);
const clouds = [];
const birds = [];
{
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, toneMapped: false }));
  world.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false, transparent: true, opacity: 0.98 }));
  sunDisc.position.set(-26, 6.8, -56);
  world.add(sunDisc);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false, transparent: true, opacity: 0.22 }));
  halo.position.copy(sunDisc.position).z -= 0.5;
  world.add(halo);
  // Dawn cloud banks: flattened authored puffs, warm-lit undersides.
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf6e3c8, roughness: 1,
    transparent: true, opacity: 0.78, emissive: 0x8a5c34, emissiveIntensity: 0.22 });
  const cloudMat2 = new THREE.MeshStandardMaterial({
    color: 0xd9c4b2, roughness: 1,
    transparent: true, opacity: 0.7, emissive: 0x6d4a30, emissiveIntensity: 0.18 });
  for (let i = 0; i < 9; i++) {
    const cl = new THREE.Group();
    const puffs = 3 + Math.floor(rnd() * 3);
    for (let j = 0; j < puffs; j++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + rnd() * 1.0, 1),
        j % 2 ? cloudMat2 : cloudMat);
      m.scale.set(1.25 + rnd() * 0.5, 0.62, 0.85);
      m.position.set(j * 1.05 - puffs * 0.5, (rnd() - 0.3) * 0.55, rnd() * 0.6);
      cl.add(m);
    }
    cl.position.set(-36 + rnd() * 72, 10 + rnd() * 6.5, -44 - rnd() * 10);
    cl.userData.speed = 0.14 + rnd() * 0.22;
    world.add(cl); clouds.push(cl);
  }
  // Swallows over the gorge: two swept wings each, circling wide.
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x2c3440, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group();
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), birdMat);
      wing.position.x = s * 0.19;
      wing.rotation.z = s * 0.45;
      b.add(wing);
    }
    b.userData = { phase: rnd() * 6.28, radius: 11 + rnd() * 8, height: 7.6 + rnd() * 2.6, speed: 0.1 + rnd() * 0.08 };
    world.add(b); birds.push(b);
  }
}
// Distant ranges: jagged silhouette ridges with a pine fringe.
function ridge(z, baseY, amp, color, fringe) {
  const shape = new THREE.Shape();
  shape.moveTo(-52, -9);
  let x = -52;
  const peaks = [];
  while (x < 52) {
    const px = x + 2.2 + rnd() * 3.4;
    const py = baseY + amp * (0.45 + rnd() * 0.75);
    shape.lineTo(px, py);
    peaks.push([px, py]);
    x = px + 1.4 + rnd() * 2.4;
    shape.lineTo(x, baseY + amp * rnd() * 0.3);
  }
  shape.lineTo(52, -9);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color }));
  mesh.position.z = z;
  world.add(mesh);
  if (fringe) {
    for (const [px, py] of peaks) {
      for (let i = 0; i < 3; i++) {
        const s = 0.5 + rnd() * 0.4;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42 * s, 1.5 * s, 7), MAT.pineFar);
        cone.position.set(px - 1 + rnd() * 2, py - 0.5 + rnd() * 0.5, z + 0.4);
        world.add(cone);
      }
    }
  }
}
ridge(-38, 2.4, 3.6, 0x8299ac, false);
ridge(-29, 1.2, 2.6, 0x5f7d74, true);
ridge(-22, 0.1, 1.8, 0x48644f, true);
// Far gorge wall closing the backdrop behind the arch.
{
  const far = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const seg = 3;
    for (let j = 0; j < seg; j++) {
      box(15.5, 1.66, 2, strataMats[(i + j + 2) % strataMats.length],
        -15.5 + j * 15.5 + (rnd() - 0.5) * 0.8, -6.2 + i * 1.6,
        -17.5 - i * 0.4 + (rnd() - 0.5) * 0.5, far);
    }
  }
  world.add(far);
}
// Gorge cliffs: stacked strata with jitter, both banks.
function cliff(side) {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const y = -6.5 + i * 1.3;
    const inner = 5.55 + i * 0.3; // gorge widens as it rises
    // Three rock segments per stratum, each jutting differently,
    // so the face reads as fractured quarry rock, not stacked slabs.
    let cursor = inner;
    for (let j = 0; j < 3; j++) {
      const w = 4.6 + rnd() * 1.8;
      const m = box(w, 1.36, 6.9 - i * 0.28 + rnd() * 0.5,
        strataMats[(i + j) % strataMats.length],
        side * (cursor + w / 2), y + (rnd() - 0.5) * 0.07,
        -0.7 + (rnd() - 0.5) * 0.55, g);
      m.rotation.z = side * (rnd() - 0.5) * 0.016;
      m.rotation.y = (rnd() - 0.5) * 0.03;
      cursor += w - 0.12;
    }
    // Faceted rock teeth on the gorge face.
    for (let j = 0; j < 3; j++) {
      const tooth = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42 + rnd() * 0.5, 0), MAT.rock);
      tooth.scale.set(1, 0.75 + rnd() * 0.5, 0.7);
      tooth.position.set(side * (inner + rnd() * 1.1), y + (rnd() - 0.5) * 0.5,
        1.6 + rnd() * 1.6);
      tooth.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      tooth.castShadow = tooth.receiveShadow = true;
      g.add(tooth);
    }
  }
  // Grassy lip with a worn quarry path + scattered boulders.
  box(14.5, 0.34, 7.4, MAT.grass, side * 12.6, 2.62, -0.7, g);
  const path = box(9.5, 0.06, 1.15, MAT.limestoneDark, side * 10.6, 2.82, 0.9, g);
  path.rotation.y = side * 0.05;
  for (let i = 0; i < 26; i++) { // grass tufts along the lip
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34 + rnd() * 0.2, 5),
      rnd() > 0.5 ? MAT.pineLight : MAT.grass);
    tuft.position.set(side * (6.1 + rnd() * 11), 2.92, -3.9 + rnd() * 6.6);
    g.add(tuft);
  }
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + rnd() * 0.42, 0),
      MAT.rock);
    b.position.set(side * (6.6 + rnd() * 9.5), 2.95, -3.6 + rnd() * 6.2);
    b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    b.castShadow = b.receiveShadow = true;
    g.add(b);
  }
  world.add(g);
  return g;
}
cliff(-1); cliff(1);
// River far below.
const river = new THREE.Mesh(new THREE.PlaneGeometry(60, 16),
  new THREE.MeshStandardMaterial({ map: riverTex, roughness: 0.35, metalness: 0.1 }));
river.rotation.x = -Math.PI / 2;
river.position.set(0, -6.9, 0);
river.receiveShadow = true;
world.add(river);
// Sun glitter path + foam streaks + mid-stream rocks.
{
  const glitter = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 15),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.16,
      blending: THREE.AdditiveBlending, depthWrite: false }));
  glitter.rotation.x = -Math.PI / 2;
  glitter.position.set(-3.4, -6.84, 0.5);
  world.add(glitter);
  for (let i = 0; i < 16; i++) {
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(0.7 + rnd() * 1.6, 0.09),
      new THREE.MeshBasicMaterial({ color: 0xe8f0f2, transparent: true,
        opacity: 0.35 + rnd() * 0.3, depthWrite: false }));
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(-7 + rnd() * 14, -6.82, -3.5 + rnd() * 7);
    world.add(foam);
  }
  for (let i = 0; i < 7; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + rnd() * 0.45, 0), MAT.rock);
    rock.position.set(-6 + rnd() * 12, -6.75, -3 + rnd() * 6);
    rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    world.add(rock);
  }
}
// Pines on both banks.
function pine(x, y, z, s) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * s, 0.13 * s, 0.9 * s, 6), MAT.trunk);
  trunk.position.y = 0.45 * s; trunk.castShadow = true; g.add(trunk);
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry((0.88 - i * 0.19) * s, 1.1 * s, 8),
      i % 2 ? MAT.pineLight : MAT.pine);
    cone.position.y = (1.05 + i * 0.58) * s;
    cone.rotation.y = rnd() * 0.8;
    cone.castShadow = true; g.add(cone);
  }
  g.position.set(x, y, z);
  g.rotation.y = rnd() * Math.PI;
  world.add(g);
}
for (const [x, z, s] of [[-8.6, -3.2, 1.25], [-11.5, -1.4, 1.5], [-14, -3.6, 1.15],
  [-7.4, 2.6, 0.95], [9.2, -3.4, 1.35], [12.6, -1.8, 1.55], [15, -3.8, 1.2],
  [8.1, 2.8, 0.9], [-16.5, 0.5, 1.4], [17, 0.8, 1.45]]) pine(x, 2.72, z, s * 0.82);
// Crane / jib silhouette on the east bank.
{
  const g = new THREE.Group();
  beamBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 4.6, 0), 0.13, MAT.timberDark, g);
  beamBetween(new THREE.Vector3(-0.9, 0, 0.5), new THREE.Vector3(0, 2.2, 0), 0.08, MAT.timberDark, g);
  beamBetween(new THREE.Vector3(-0.9, 0, -0.5), new THREE.Vector3(0, 2.2, 0), 0.08, MAT.timberDark, g);
  beamBetween(new THREE.Vector3(0, 4.6, 0), new THREE.Vector3(-3.6, 5.5, 0), 0.1, MAT.timberDark, g);
  beamBetween(new THREE.Vector3(0, 4.6, 0), new THREE.Vector3(1.6, 3.4, 0), 0.07, MAT.timberDark, g);
  beamBetween(new THREE.Vector3(-3.6, 5.5, 0), new THREE.Vector3(-3.6, 2.5, 0), 0.022, MAT.trunk, g);
  const hookStone = box(0.85, 0.62, 0.7, MAT.limestone, -3.6, 2.1, 0, g);
  hookStone.rotation.z = 0.06;
  g.position.set(11.2, 2.72, -3.1);
  g.scale.setScalar(0.82);
  world.add(g);
}
// Stone piles (the yard's spare stock) on both banks.
for (const side of [-1, 1]) {
  for (let i = 0; i < 6; i++) {
    const m = box(0.9 + rnd() * 0.5, 0.42, 0.75, i % 2 ? MAT.limestone : MAT.limestoneDark,
      side * (7 + rnd() * 1.6), 2.95 + Math.floor(i / 3) * 0.44, 1.9 + rnd() * 0.7, world);
    m.rotation.y = (rnd() - 0.5) * 0.5;
  }
}

// ---------- arch geometry ----------
const ARCH = { cx: 0, cy: -0.9, radius: 5.3 };
function slotTheta(lv, slot) {
  const t = lv.slots === 1 ? 0.5 : slot / (lv.slots - 1);
  return THREE.MathUtils.degToRad(THREE.MathUtils.lerp(158, 22, t));
}
function slotPos(lv, slot, rOff = 0) {
  const th = slotTheta(lv, slot);
  return new THREE.Vector3(
    ARCH.cx + Math.cos(th) * (ARCH.radius + rOff),
    ARCH.cy + Math.sin(th) * (ARCH.radius + rOff), 0);
}
function voussoirGeometry(lv, stone) {
  const dTheta = THREE.MathUtils.degToRad(136 / (lv.slots - 1));
  const arc = ARCH.radius * dTheta;
  const taper = stone.angle / 16;
  const wIn = arc * (0.9 - 0.26 * taper);
  const wOut = arc * (0.86 + 0.3 * taper);
  const depth = 1.52;
  const thick = 1.5 + stone.weight * 0.045;
  const shape = new THREE.Shape();
  shape.moveTo(-wOut / 2, depth / 2);
  shape.lineTo(wOut / 2, depth / 2);
  shape.lineTo(wIn / 2, -depth / 2);
  shape.lineTo(-wIn / 2, -depth / 2);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape,
    { depth: thick, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
  geo.translate(0, 0, -thick / 2);
  return geo;
}

const archGroup = new THREE.Group();
scene.add(archGroup);
const ghostGroup = new THREE.Group();
scene.add(ghostGroup);
const scaffoldGroup = new THREE.Group();
scene.add(scaffoldGroup);
let stoneMeshes = new Map(); // slot -> mesh
let ghostMeshes = [];
let ghostMarkers = [];
let pennants = [];
let propGroup = null;
let falling = [];

function buildScaffold(lv) {
  scaffoldGroup.clear();
  pennants = [];
  // Abutments with quoins under both springing slots.
  for (const side of [-1, 1]) {
    const base = slotPos(lv, side < 0 ? 0 : lv.slots - 1, -0.55);
    for (let i = 0; i < 5; i++) {
      const w = 2.5 - i * 0.16;
      const m = box(w, 0.72, 2.3, strataMats[i % 2 ? 1 : 3],
        base.x + side * i * 0.06, base.y - 0.4 - i * 0.7, 0, scaffoldGroup);
      m.rotation.y = (i % 2 ? 1 : -1) * 0.02;
      // Quoin teeth on the gorge face.
      box(0.38, 0.6, 2.36, MAT.limestoneDark,
        base.x - side * (w / 2 - 0.2), base.y - 0.4 - i * 0.7, 0, scaffoldGroup);
    }
    // Dressed capstone slab + angled impost the springer beds on.
    box(2.9, 0.3, 2.55, MAT.limestoneDark, base.x + side * 0.1, base.y - 0.18, 0, scaffoldGroup);
    const impost = box(1.5, 0.34, 2.2, MAT.limestoneDark, base.x - side * 0.35, base.y + 0.02, 0, scaffoldGroup);
    impost.rotation.z = side * 0.42;
    // Pennant pole (gust tell) on each abutment.
    const poleTop = new THREE.Vector3(base.x + side * 1.15, base.y + 2.7, 1.7);
    beamBetween(new THREE.Vector3(base.x + side * 1.15, base.y - 0.2, 1.7),
      poleTop, 0.05, MAT.timberDark, scaffoldGroup);
    const flagShape = new THREE.Shape();
    flagShape.moveTo(0, 0); flagShape.lineTo(1.05, -0.18); flagShape.lineTo(0, -0.38);
    flagShape.closePath();
    const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape),
      side < 0 ? MAT.pennant : MAT.pennantGold);
    flag.position.copy(poleTop);
    flag.castShadow = true;
    scaffoldGroup.add(flag);
    pennants.push(flag);
  }
  // Timber centering arc + radial struts + posts to the gorge.
  const arcPts = [];
  for (let i = 0; i <= 28; i++) {
    const th = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(160, 20, i / 28));
    arcPts.push(new THREE.Vector3(
      ARCH.cx + Math.cos(th) * (ARCH.radius - 0.78),
      ARCH.cy + Math.sin(th) * (ARCH.radius - 0.78), 0));
  }
  for (let i = 0; i < arcPts.length - 1; i++) {
    beamBetween(arcPts[i].clone().setZ(0.62), arcPts[i + 1].clone().setZ(0.62),
      0.07, MAT.timber, scaffoldGroup);
    beamBetween(arcPts[i].clone().setZ(-0.62), arcPts[i + 1].clone().setZ(-0.62),
      0.07, MAT.timber, scaffoldGroup);
    if (i % 4 === 0) beamBetween(arcPts[i].clone().setZ(-0.62),
      arcPts[i].clone().setZ(0.62), 0.06, MAT.timberDark, scaffoldGroup);
  }
  for (const fx of [-3.4, -1.7, 0, 1.7, 3.4]) {
    const topY = ARCH.cy + Math.sqrt(Math.max(0.5,
      (ARCH.radius - 0.78) ** 2 - fx * fx));
    for (const z of [-0.62, 0.62]) {
      beamBetween(new THREE.Vector3(fx, -6.6, z),
        new THREE.Vector3(fx, topY - 0.1, z), 0.07, MAT.timberDark, scaffoldGroup);
    }
    beamBetween(new THREE.Vector3(fx, -2.2, -0.62),
      new THREE.Vector3(fx, -2.2, 0.62), 0.05, MAT.timber, scaffoldGroup);
    beamBetween(new THREE.Vector3(fx, -5.2, -0.62),
      new THREE.Vector3(fx, -5.2, 0.62), 0.05, MAT.timber, scaffoldGroup);
  }
  for (const [x1, x2] of [[-3.4, -1.7], [-1.7, 0], [0, 1.7], [1.7, 3.4]]) {
    beamBetween(new THREE.Vector3(x1, -5.6, 0.62),
      new THREE.Vector3(x2, -2.6, 0.62), 0.045, MAT.timber, scaffoldGroup);
    beamBetween(new THREE.Vector3(x1, -2.6, -0.62),
      new THREE.Vector3(x2, -5.6, -0.62), 0.045, MAT.timber, scaffoldGroup);
  }
  propGroup = new THREE.Group();
  scaffoldGroup.add(propGroup);
  refreshProps();
  // Plumb line from the keystone slot.
  const kp = slotPos(lv, keystoneIndex(lv), 0.75);
  beamBetween(kp, kp.clone().setY(kp.y - 2.3), 0.016, MAT.trunk, scaffoldGroup);
  const bob = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 10), MAT.rust);
  bob.position.set(kp.x, kp.y - 2.45, 0);
  bob.rotation.x = Math.PI;
  bob.castShadow = true;
  scaffoldGroup.add(bob);
}

function refreshProps() {
  if (!propGroup) return;
  propGroup.clear();
  for (const [side, key] of [[-1, 'left'], [1, 'right']]) {
    if (!state.propped[key]) continue;
    const base = slotPos(level, side < 0 ? 0 : level.slots - 1, -0.2);
    // Timber brace from the gorge floor up to the centering.
    beamBetween(new THREE.Vector3(base.x + side * 1.9, -6.4, 1.15),
      new THREE.Vector3(base.x, base.y + 0.4, 1.15), 0.13, MAT.timber, propGroup);
    beamBetween(new THREE.Vector3(base.x + side * 1.9, -6.4, -1.15),
      new THREE.Vector3(base.x, base.y + 0.4, -1.15), 0.13, MAT.timber, propGroup);
    beamBetween(new THREE.Vector3(base.x + side * 1.15, -3.4, -1.15),
      new THREE.Vector3(base.x + side * 1.15, -3.4, 1.15), 0.07, MAT.timberDark, propGroup);
  }
}
const STONE_TINTS = [0xffffff, 0xf2e8d2, 0xe6dcc2, 0xf7efdc, 0xded0b2, 0xefe4c8];
function stoneMesh(lv, slot, stoneIdx) {
  const stone = lv.yard[stoneIdx];
  const isKey = slot === keystoneIndex(lv);
  const geo = voussoirGeometry(lv, stone);
  const base = isKey ? MAT.keystone : (slot % 2 ? MAT.limestone : MAT.limestoneDark);
  const mat = base.clone();
  mat.color = new THREE.Color(isKey ? 0xf2cf96 : STONE_TINTS[(slot * 3 + stoneIdx) % STONE_TINTS.length]);
  if (!isKey && slot % 2 === 0) mat.color.multiplyScalar(0.88);
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  // Incised arris lines so every voussoir reads as a dressed stone.
  group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), MAT.stoneEdge));
  const thick = 1.5 + stone.weight * 0.045;
  const faceZ = thick / 2 + 0.055;
  if (isKey) {
    // The keystone carries a rust band and a sun disc: unmistakable.
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.34, 0.03), MAT.rust);
    band.position.set(0, 0, faceZ);
    group.add(band);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.21, 20), MAT.rust);
    disc.position.set(0, 0.1, faceZ + 0.02);
    group.add(disc);
    const discIn = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16),
      new THREE.MeshStandardMaterial({ color: 0xf2cf96, roughness: 0.8 }));
    discIn.position.set(0, 0.1, faceZ + 0.035);
    group.add(discIn);
  } else {
    // Each mason's own mark, chiselled on the face: cross, chevron,
    // slash or diamond by stone — the yard's handwriting.
    const mark = new THREE.Group();
    const bar = (w, h, x, y, rot) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.025), MAT.mark);
      m.position.set(x, y, 0); m.rotation.z = rot; mark.add(m);
    };
    const kind = stoneIdx % 4;
    if (kind === 0) { bar(0.3, 0.055, 0, 0, 0); bar(0.055, 0.3, 0, 0, 0); }
    else if (kind === 1) { bar(0.26, 0.055, -0.08, -0.05, 0.7); bar(0.26, 0.055, 0.08, -0.05, -0.7); }
    else if (kind === 2) { bar(0.34, 0.055, 0, 0, 0.75); }
    else { bar(0.24, 0.05, -0.07, 0.07, 0.78); bar(0.24, 0.05, 0.07, 0.07, -0.78);
           bar(0.24, 0.05, -0.07, -0.07, -0.78); bar(0.24, 0.05, 0.07, -0.07, 0.78); }
    mark.position.set(0, 0.05, faceZ);
    group.add(mark);
  }
  group.position.copy(slotPos(lv, slot));
  group.rotation.z = slotTheta(lv, slot) - Math.PI / 2;
  group.userData.slot = slot;
  return group;
}

// Dust puff pool.
const DUST_N = 240;
const dustPos = new Float32Array(DUST_N * 3);
const dustVel = new Float32Array(DUST_N * 3);
const dustLife = new Float32Array(DUST_N);
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  color: 0xe8d9b8, size: 0.14, transparent: true, opacity: 0.85, depthWrite: false,
}));
dust.frustumCulled = false;
scene.add(dust);
let dustCursor = 0;
function puff(at, count = 26, spread = 1.1) {
  for (let i = 0; i < count; i++) {
    const j = dustCursor; dustCursor = (dustCursor + 1) % DUST_N;
    dustPos[j * 3] = at.x + (Math.random() - 0.5) * 0.7;
    dustPos[j * 3 + 1] = at.y + (Math.random() - 0.5) * 0.5;
    dustPos[j * 3 + 2] = at.z + (Math.random() - 0.5) * 0.9;
    dustVel[j * 3] = (Math.random() - 0.5) * spread;
    dustVel[j * 3 + 1] = Math.random() * 0.7;
    dustVel[j * 3 + 2] = (Math.random() - 0.5) * spread;
    dustLife[j] = 0.7 + Math.random() * 0.6;
  }
}

let settleAnim = null; // {mesh, from, to, t}
// Expanding impact rings where a stone beds home.
const rings = [];
for (let i = 0; i < 6; i++) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.53, 36),
    new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true,
      opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  ring.visible = false;
  scene.add(ring);
  rings.push({ mesh: ring, t: 1 });
}
let ringCursor = 0;
function impactRing(at, big = false) {
  const r = rings[ringCursor]; ringCursor = (ringCursor + 1) % rings.length;
  r.mesh.position.copy(at).z += 1.05;
  r.mesh.visible = true;
  r.t = 0;
  r.big = big;
}
function refreshArch(animateSlot = -1) {
  archGroup.clear();
  stoneMeshes = new Map();
  for (let slot = 0; slot < level.slots; slot++) {
    const yi = state.placed[slot];
    if (yi === null) continue;
    const mesh = stoneMesh(level, slot, yi);
    archGroup.add(mesh);
    stoneMeshes.set(slot, mesh);
    // Wet mortar sheen on fresh joints: the curing tell. It
    // binds from Arch VII; before that it is only a sheen.
    if (state.turn - state.placedTurn[slot] < level.cureTurns &&
        state.status === 'building') {
      const sheen = new THREE.Mesh(new THREE.BoxGeometry(
        level.rules.mortar ? 0.17 : 0.1, 1.3, 1.62), MAT.mortar);
      const th = slotTheta(level, slot);
      sheen.position.copy(slotPos(level, slot));
      sheen.rotation.z = th - Math.PI / 2;
      archGroup.add(sheen);
    }
    if (slot === animateSlot) {
      const to = mesh.position.clone();
      mesh.position.copy(to).y += 1.5;
      settleAnim = { mesh, from: mesh.position.clone(), to, t: 0 };
    }
  }
  refreshProps();
  refreshGhosts();
}
function refreshGhosts() {
  ghostGroup.clear();
  ghostMeshes = [];
  ghostMarkers = [];
  if (screen !== 'play' || state.status !== 'building') return;
  for (const slot of legalSlots(level, state)) {
    const probe = selected !== null ? level.yard[selected] : { angle: 12, weight: 5 };
    const geo = voussoirGeometry(level, probe);
    const ghost = new THREE.Group();
    const core = new THREE.Mesh(geo, MAT.ghost);
    core.scale.setScalar(0.78);
    ghost.add(core);
    ghost.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), MAT.ghostEdge));
    ghost.position.copy(slotPos(level, slot));
    ghost.rotation.z = slotTheta(level, slot) - Math.PI / 2;
    ghost.userData.slot = slot;
    // Bobbing amber diamond over the slot: the "set here" tell,
    // readable against sky, cliff and ring alike.
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.17),
      new THREE.MeshStandardMaterial({ color: 0xffc86e, emissive: 0xc97a1e,
        emissiveIntensity: 1.2, roughness: 0.4 }));
    const th = slotTheta(level, slot);
    marker.position.copy(slotPos(level, slot, 1.35));
    marker.userData = { baseY: marker.position.y, phase: slot * 1.7, theta: th };
    ghostMarkers.push(marker);
    // Generous invisible hit box around the ghost.
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 2.2),
      new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.copy(ghost.position);
    hit.rotation.z = ghost.rotation.z;
    hit.userData.slot = slot;
    ghostGroup.add(ghost, marker, hit);
    ghostMeshes.push(hit);
  }
}

// ---------- UI ----------
const ROMAN_NAME = (lv) => `Arch ${ROMAN[lv.n - 1]}`;
function show(id) { $(id).classList.remove('hidden'); }
function hide(id) { $(id).classList.add('hidden'); }
function banner(text, ms = 1600) {
  const b = $('banner');
  b.textContent = text;
  b.classList.remove('hidden');
  clearTimeout(banner.timer);
  banner.timer = setTimeout(() => b.classList.add('hidden'), ms);
}
function floater(text, worldPos, size = 22) {
  const v = worldPos.clone().project(camera);
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
  el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
  el.style.fontSize = `${size}px`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function refreshTray() {
  const tray = $('tray');
  tray.innerHTML = '';
  level.yard.forEach((stone, i) => {
    const btn = document.createElement('button');
    btn.className = 'stone-card' +
      (state.used[i] ? ' used' : '') + (selected === i ? ' selected' : '') +
      (level.rules.mortar && stone.weight >= level.heavyAt ? ' heavy' : '');
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-label',
      `Stone ${i + 1}: wedge ${stone.angle} degrees, weight ${stone.weight}`);
    const taper = Math.round(6 + stone.angle * 1.5);
    btn.innerHTML = `<span class="key">${TRAY_KEYS[i] ?? ''}</span>` +
      `<span class="wedge" style="--taper:${taper}%"></span>` +
      `<span class="angle">${stone.angle}°</span>` +
      `<span class="weight">wt ${stone.weight}${level.rules.mortar && stone.weight >= level.heavyAt ? ' · heavy' : ''}</span>`;
    btn.addEventListener('click', () => selectStone(i));
    btn.addEventListener('mouseenter', () => sfx.hover());
    tray.appendChild(btn);
  });
}
function refreshHud() {
  const pic = stressOf(level, state);
  $('arch-name').textContent = level.name;
  $('arch-sub').textContent = `${level.place} · ${ROMAN_NAME(level)}`;
  $('hint').textContent = level.hint;
  $('stress-count').textContent = pic.margin.toFixed(1);
  $('stress-sub').textContent =
    `margin · par ${level.par} · set ${state.placements}/${level.slots}`;
  const frac = Math.max(0, Math.min(1, pic.margin / level.capacity));
  $('stress-fill').style.width = `${frac * 100}%`;
  $('readout').textContent = state.readout;
  document.querySelectorAll('#rule-chips .chip').forEach((chip, i) => {
    const key = ['mortar', 'wind', 'striking'][i];
    const label = ['Mortar curing · VII', 'Wind gusts · VIII', 'Striking · IX'][i];
    const bound = level.rules[key];
    chip.textContent = bound ? label : `? ${label}`;
    chip.classList.toggle('sealed', !bound);
    chip.classList.toggle('live', bound);
  });
  // Rule status line: current state only — next gust, props in
  // hand, fresh joints, cracks taken. Never the solution.
  const bits = [];
  if (level.rules.mortar) {
    const fresh = freshSlots(level, state).length;
    bits.push(fresh
      ? `${fresh} fresh joint${fresh > 1 ? 's' : ''} curing — heavy beds crack them`
      : 'mortar cured');
  }
  if (level.rules.wind) {
    const g = nextGust(level, state);
    bits.push(g === null ? 'the wind has spent itself'
      : g === state.turn + 1 ? 'GUST next turn — balance or prop the tall side'
      : `next gust on turn ${g} (turn ${state.turn} now)`);
    bits.push(`${state.propsLeft} prop${state.propsLeft === 1 ? '' : 's'} in the yard` +
      (state.propped.left ? ' · west propped' : '') +
      (state.propped.right ? ' · east propped' : ''));
  }
  if (level.rules.striking) {
    bits.push(state.removals
      ? `${state.removals} struck out — S stamp gone`
      : 'Z/X strike a stone back out (costs the S stamp)');
  }
  if (state.cracks) bits.push(`${state.cracks} cracked joint${state.cracks > 1 ? 's' : ''} (+${state.crackStress} stress)`);
  $('rule-status').textContent = bits.join(' · ');
  // Rule controls appear only where their rule binds.
  $('prop-west-btn').classList.toggle('hidden', !level.rules.wind);
  $('prop-east-btn').classList.toggle('hidden', !level.rules.wind);
  $('strike-west-btn').classList.toggle('hidden', !level.rules.striking);
  $('strike-east-btn').classList.toggle('hidden', !level.rules.striking);
  $('prop-west-btn').classList.toggle('spent', state.propped.left || state.propsLeft <= 0);
  $('prop-east-btn').classList.toggle('spent', state.propped.right || state.propsLeft <= 0);
}
function refreshCards() {
  const wrap = $('arch-cards');
  wrap.innerHTML = '';
  LEVELS.forEach((lv) => {
    const locked = lv.n > progress.unlocked;
    const btn = document.createElement('button');
    btn.className = 'arch-card' + (locked ? ' locked' : '');
    const rank = progress.ranks[lv.n];
    btn.innerHTML = `<span class="roman">${ROMAN[lv.n - 1]}</span>` +
      (rank ? `<span class="stamp">${rank}</span>` : '') +
      `<span class="name">${locked ? 'Unbuilt span' : lv.name}</span>` +
      `<span class="meta">${locked ? 'holds when the last arch does'
        : `${lv.slots} voussoirs · par ${lv.par}`}</span>`;
    btn.addEventListener('click', () => {
      if (locked) { sfx.deny(); return; }
      startLevel(lv.n);
    });
    btn.addEventListener('mouseenter', () => sfx.hover());
    wrap.appendChild(btn);
  });
}

function selectStone(i) {
  if (screen !== 'play') return;
  if (state.used[i]) { denyReadout('That stone is already in the ring.'); return; }
  selected = selected === i ? null : i;
  sfx.select();
  if (selected !== null) {
    const st = level.yard[i];
    let tail = '. Set it west (A) or east (D).';
    if (level.rules.mortar && st.weight >= level.heavyAt) {
      // Context-aware: warn only when a legal slot actually beds
      // against a fresh joint; say so plainly when it is safe.
      const fresh = new Set(freshSlots(level, state));
      const risky = legalSlots(level, state)
        .filter((s) => fresh.has(s - 1) || fresh.has(s + 1));
      tail = risky.length
        ? ' — heavy, and a fresh joint waits: bedding it there cracks the mortar. Wait (.) or set the other side.'
        : ' — heavy, but the joints it would bed against have cured. Safe to set.';
    }
    state.readout = `In hand: ${st.angle}° wedge, weight ${st.weight}${tail}`;
    $('readout').textContent = state.readout;
  }
  refreshTray(); refreshGhosts();
}
function denyReadout(text) {
  state.readout = text;
  $('readout').textContent = text;
  sfx.deny();
  trauma = Math.min(1, trauma + 0.08);
}

function doAction(action) {
  if (screen !== 'play') return null;
  const slotBefore = action.type === 'place' ? action.slot : -1;
  const result = applyAction(level, state, action);
  if (!result.ok) { denyReadout(result.readout); return result; }
  if (action.type === 'place') {
    selected = null;
    refreshArch(slotBefore);
    const at = slotPos(level, slotBefore);
    if (result.event === 'keystone' || result.event === 'holds') {
      sfx.keystone(); puff(at, 44, 1.6); impactRing(at, true);
      trauma = Math.min(1, trauma + (settings.shake ? 0.12 : 0.42));
      floater('KEYSTONE', at.clone().setY(at.y + 1.1), 26);
    } else if (result.event === 'kink' || result.event === 'crack') {
      sfx.kink(); puff(at, 18, 0.8);
      trauma = Math.min(1, trauma + 0.2);
      floater(result.event === 'kink' ? 'KINK' : 'CRACK', at.clone().setY(at.y + 1), 20);
    } else {
      sfx.place(); puff(at, 24, 1); impactRing(at);
      trauma = Math.min(1, trauma + (settings.shake ? 0.03 : 0.14));
    }
  } else {
    refreshArch();
    if (result.event === 'gust' || result.event === 'gust-crack') {
      sfx.gust();
      banner(result.event === 'gust-crack' ? 'The gust cracks the tall side' : 'A gust passes');
      trauma = Math.min(1, trauma + (settings.shake ? 0.05 : 0.3));
      for (const slot of [0, level.slots - 1]) {
        const at = slotPos(level, slot, 0.6);
        puff(at, 20, 2.2);
        floater('GUST', at.clone().setY(at.y + 1.6), 20);
      }
      if (result.event === 'gust-crack') sfx.crack();
    } else if (action.type === 'prop') {
      sfx.prop();
      const slot = action.side === 'left' ? 0 : level.slots - 1;
      floater('PROPPED', slotPos(level, slot, 0.8).add(new THREE.Vector3(0, 1.2, 0)), 18);
    } else if (action.type === 'strike') {
      sfx.strike();
      const slot = action.side === 'left' ? state.left : level.slots - 1 - state.right;
      puff(slotPos(level, slot), 26, 1.3);
      floater('STRUCK OUT', slotPos(level, slot).add(new THREE.Vector3(0, 1.1, 0)), 18);
    }
  }
  // A gust can also land on the turn a stone is set.
  if (action.type === 'place' &&
      (result.event === 'gust' || result.event === 'gust-crack')) {
    sfx.gust();
    banner(result.event === 'gust-crack' ? 'The gust cracks the tall side' : 'A gust passes');
    trauma = Math.min(1, trauma + (settings.shake ? 0.05 : 0.3));
    if (result.event === 'gust-crack') sfx.crack();
  }
  refreshTray(); refreshHud();
  if (state.status === 'holds') onHold();
  else if (state.status === 'fallen') onFall();
  return result;
}
function placeSide(side) {
  if (screen !== 'play') return;
  if (selected === null) { denyReadout('Choose a stone from the yard first.'); return; }
  const slot = nextSlot(level, state, side);
  if (slot < 0) { denyReadout(`The ${side === 'left' ? 'west' : 'east'} side is complete.`); return; }
  doAction({ type: 'place', stone: selected, slot });
}

function onHold() {
  sfx.holds();
  banner('The arch holds');
  for (const slot of [0, keystoneIndex(level), level.slots - 1]) {
    puff(slotPos(level, slot, 0.7), 34, 1.5);
    impactRing(slotPos(level, slot, 0.4), slot === keystoneIndex(level));
  }
  const prev = progress.ranks[level.n];
  const order = { S: 3, A: 2, B: 1 };
  if (!prev || order[state.rank] > order[prev]) progress.ranks[level.n] = state.rank;
  progress.unlocked = Math.max(progress.unlocked,
    Math.min(LEVELS.length, level.n + 1));
  store.set('masons-arch-progress', progress);
  const pic = stressOf(level, state);
  $('win-stamp').textContent = state.rank;
  $('win-title').textContent = `${level.name} holds`;
  $('win-line').textContent =
    `Set in ${state.placements} placements (par ${level.par}) with ` +
    `${pic.margin.toFixed(1)} stress margin to spare` +
    (state.cracks ? `, ${state.cracks} cracked joint${state.cracks > 1 ? 's' : ''} in the ring` : ', no cracked joints') +
    (state.removals ? `, ${state.removals} struck back out` : '') +
    `. The centering can come down — the ring carries itself.`;
  $('next-btn').textContent = level.n < LEVELS.length ? 'Next arch' : 'Back to the tablets';
  setTimeout(() => { if (screen === 'play') { screen = 'win'; show('win'); } }, 1150);
}
function onFall() {
  sfx.fall();
  banner('The ring is down');
  trauma = Math.min(1, trauma + (settings.shake ? 0.2 : 0.7));
  falling = [...stoneMeshes.values()].map((mesh, i) => ({
    mesh, vy: -0.4 - i * 0.12, spin: (Math.random() - 0.5) * 1.6,
    vx: (Math.random() - 0.5) * 0.8,
  }));
  $('lost-title').textContent = 'The ring is down';
  $('lost-line').textContent = state.readout;
  setTimeout(() => { if (screen === 'play') { screen = 'lost'; show('lost'); } }, 1400);
}

function startLevel(n) {
  level = LEVELS[n - 1];
  state = createState(level);
  selected = null;
  falling = [];
  builtForMenu = false;
  screen = 'play';
  scene.fog.color.set(level.fog);
  paintSky(level);
  sun.color.set(level.sun);
  sun.position.set(level.sunAt[0], level.sunAt[1] + 6, 9);
  buildScaffold(level);
  refreshArch();
  refreshTray(); refreshHud();
  hide('menu'); hide('win'); hide('lost'); hide('pause');
  hide('how'); hide('settings');
  show('hud');
}
function toMenu() {
  screen = 'menu';
  hide('hud'); hide('win'); hide('lost'); hide('pause');
  hide('how'); hide('settings');
  show('menu');
  refreshCards();
  // Menu backdrop: the first arch standing complete over the gorge.
  level = LEVELS[0];
  state = createState(level);
  const demoLine = [4, 3, 0, 2, 5, 6, 1];
  demoLine.forEach((stone, slot) => {
    state.placed[slot] = stone; state.used[stone] = true;
    state.placedTurn[slot] = -9;
  });
  state.left = state.right = 4;
  state.status = 'holds';
  builtForMenu = true;
  buildScaffold(level);
  refreshArch();
}

// ---------- input ----------
const raycaster = new THREE.Raycaster();
canvas.addEventListener('pointerdown', (ev) => {
  if (screen !== 'play') return;
  const ndc = new THREE.Vector2(
    (ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(ghostMeshes, false);
  if (hits.length) {
    if (selected === null) { denyReadout('Choose a stone from the yard first.'); return; }
    doAction({ type: 'place', stone: selected, slot: hits[0].object.userData.slot });
  }
});
addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k >= '1' && k <= '9') { selectStone(Number(k) - 1); return; }
  if (k === '0') { selectStone(9); return; }
  if (k === 'q' || k === 'w' || k === 'e') {
    selectStone(10 + 'qwe'.indexOf(k)); return;
  }
  if (screen === 'play') {
    if (k === 'a' || k === 'arrowleft') placeSide('left');
    else if (k === 'd' || k === 'arrowright') placeSide('right');
    else if (k === '.') doAction({ type: 'wait' });
    else if (k === 'z') doAction({ type: 'strike', side: 'left' });
    else if (k === 'x') doAction({ type: 'strike', side: 'right' });
    else if (k === 'f') doAction({ type: 'prop', side: 'left' });
    else if (k === 'g') doAction({ type: 'prop', side: 'right' });
    else if (k === 'r') startLevel(level.n);
    else if (k === 'p') { screen = 'pause'; show('pause'); }
    else if (k === 'm') toggleMute();
    else if (k === 'escape') toMenu();
  } else if (screen === 'pause' && (k === 'p' || k === 'escape')) {
    screen = 'play'; hide('pause');
  } else if (k === 'm') toggleMute();
});
function toggleMute() {
  settings.sound = !settings.sound;
  $('set-sound').checked = settings.sound;
  store.set('masons-arch-settings', settings);
  $('mute-btn').textContent = settings.sound ? 'Snd' : 'Mut';
}
$('play-btn').addEventListener('click', () => {
  const next = LEVELS.find((lv) => !progress.ranks[lv.n]) || LEVELS[0];
  startLevel(Math.min(next.n, progress.unlocked));
});
$('west-btn').addEventListener('click', () => placeSide('left'));
$('east-btn').addEventListener('click', () => placeSide('right'));
$('wait-btn').addEventListener('click', () => doAction({ type: 'wait' }));
$('strike-west-btn').addEventListener('click', () => doAction({ type: 'strike', side: 'left' }));
$('strike-east-btn').addEventListener('click', () => doAction({ type: 'strike', side: 'right' }));
$('prop-west-btn').addEventListener('click', () => doAction({ type: 'prop', side: 'left' }));
$('prop-east-btn').addEventListener('click', () => doAction({ type: 'prop', side: 'right' }));
$('restart-btn').addEventListener('click', () => startLevel(level.n));
$('pause-btn').addEventListener('click', () => { screen = 'pause'; show('pause'); });
$('mute-btn').addEventListener('click', toggleMute);
$('menu-btn').addEventListener('click', toMenu);
$('resume-btn').addEventListener('click', () => { screen = 'play'; hide('pause'); });
$('pause-menu-btn').addEventListener('click', toMenu);
$('win-menu-btn').addEventListener('click', toMenu);
$('lost-menu-btn').addEventListener('click', toMenu);
$('retry-btn').addEventListener('click', () => startLevel(level.n));
$('next-btn').addEventListener('click', () => {
  if (level.n < LEVELS.length) startLevel(level.n + 1); else toMenu();
});
$('how-btn').addEventListener('click', () => show('how'));
$('settings-btn').addEventListener('click', () => show('settings'));
document.querySelectorAll('.close-btn').forEach((btn) =>
  btn.addEventListener('click', () => hide(btn.dataset.close)));
for (const [id, key, parse] of [
  ['set-sound', 'sound', (el) => el.checked],
  ['set-volume', 'volume', (el) => Number(el.value)],
  ['set-shake', 'shake', (el) => el.checked],
  ['set-flash', 'flash', (el) => el.checked],
]) {
  const el = $(id);
  if (el.type === 'checkbox') el.checked = settings[key]; else el.value = settings[key];
  el.addEventListener('input', () => {
    settings[key] = parse(el);
    store.set('masons-arch-settings', settings);
    if (key === 'sound') $('mute-btn').textContent = settings.sound ? 'Snd' : 'Mut';
  });
}
if (!settings.sound) $('mute-btn').textContent = 'Mut';

// ---------- loop ----------
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  // Portrait pulls back so the whole span + yard stay in frame.
  camDist = camera.aspect < 0.8 ? 37 : camera.aspect < 1.25 ? 24.5 : 19.6;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
canvas.addEventListener('webglcontextlost', (ev) => {
  ev.preventDefault();
  if (screen === 'play') { screen = 'pause'; show('pause'); }
});
canvas.addEventListener('webglcontextrestored', () => resize());

const clock = new THREE.Clock();
let elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  riverTex.offset.x = (elapsed * 0.018) % 1;
  riverTex.offset.y = Math.sin(elapsed * 0.4) * 0.01;
  // Pennants flutter; a held arch celebrates harder.
  const gustSoon = level.rules.wind && screen === 'play' &&
    nextGust(level, state) === state.turn + 1;
  const flutter = state.status === 'holds' && !builtForMenu ? 0.5
    : gustSoon ? 0.65 : level.rules.wind ? 0.3 : 0.16;
  MAT.mortar.opacity = level.rules.mortar && !settings.flash
    ? 0.62 + Math.sin(elapsed * 4.2) * 0.25 : 0.65;
  pennants.forEach((flag, i) => {
    flag.rotation.y = Math.sin(elapsed * 3.1 + i * 2.2) * flutter;
    flag.rotation.z = Math.sin(elapsed * 4.3 + i) * flutter * 0.35;
  });
  // Ghost pulse + bobbing slot diamonds.
  MAT.ghost.opacity = settings.flash ? 0.55
    : 0.5 + Math.sin(elapsed * 3.4) * 0.12;
  for (const marker of ghostMarkers) {
    const bob = settings.flash ? 0 : Math.sin(elapsed * 3.2 + marker.userData.phase) * 0.13;
    marker.position.y = marker.userData.baseY + bob;
    marker.rotation.y = elapsed * 2.4 + marker.userData.phase;
    const s = 1 + (settings.flash ? 0 : Math.sin(elapsed * 3.2 + marker.userData.phase) * 0.16);
    marker.scale.setScalar(s);
  }
  for (const r of rings) {
    if (r.t >= 1) { r.mesh.visible = false; continue; }
    r.t = Math.min(1, r.t + dt / (r.big ? 0.85 : 0.55));
    const ease = 1 - (1 - r.t) ** 2;
    r.mesh.scale.setScalar(0.5 + ease * (r.big ? 2.5 : 1.6));
    r.mesh.material.opacity = (1 - r.t) * 0.6;
  }
  for (const cl of clouds) {
    cl.position.x += cl.userData.speed * dt;
    if (cl.position.x > 44) cl.position.x = -44;
  }
  for (const b of birds) {
    const u = b.userData;
    const a = elapsed * u.speed + u.phase;
    b.position.set(Math.cos(a) * u.radius, u.height + Math.sin(elapsed * 0.9 + u.phase) * 0.5,
      -11 + Math.sin(a) * 4);
    b.rotation.y = -a;
    const flap = Math.sin(elapsed * 9 + u.phase * 3) * 0.5;
    b.children[0].rotation.z = -0.45 - flap;
    b.children[1].rotation.z = 0.45 + flap;
  }
  // Stone settle ease-out.
  if (settleAnim) {
    settleAnim.t += dt / 0.34;
    const t = Math.min(1, settleAnim.t);
    const ease = 1 - (1 - t) ** 3;
    settleAnim.mesh.position.lerpVectors(settleAnim.from, settleAnim.to, ease);
    if (t >= 1) settleAnim = null;
  }
  // Falling ring.
  for (const f of falling) {
    f.vy -= 5.5 * dt;
    f.mesh.position.y += f.vy * dt;
    f.mesh.position.x += f.vx * dt;
    f.mesh.rotation.z += f.spin * dt;
    if (f.mesh.position.y < -6.4 && Math.random() < 0.1) {
      puff(f.mesh.position.clone().setY(-6.5), 8, 0.7);
    }
  }
  // Dust.
  for (let j = 0; j < DUST_N; j++) {
    if (dustLife[j] <= 0) { dustPos[j * 3 + 1] = -50; continue; }
    dustLife[j] -= dt;
    dustPos[j * 3] += dustVel[j * 3] * dt;
    dustPos[j * 3 + 1] += dustVel[j * 3 + 1] * dt;
    dustPos[j * 3 + 2] += dustVel[j * 3 + 2] * dt;
    dustVel[j * 3 + 1] -= 0.55 * dt;
  }
  dustGeo.attributes.position.needsUpdate = true;
  // Camera: gentle menu sway + trauma shake on an offset.
  trauma = Math.max(0, trauma - dt * 1.7);
  const shake = settings.shake ? 0 : trauma * trauma * 0.32;
  const sway = screen === 'menu' ? Math.sin(elapsed * 0.22) * 0.85 : 0;
  camera.position.set(
    CAM_HOME.x + sway + (Math.random() - 0.5) * shake,
    CAM_HOME.y + Math.sin(elapsed * 0.16) * 0.14 + (Math.random() - 0.5) * shake,
    camDist);
  camera.lookAt(0, 0.7, 0);
  renderer.render(scene, camera);
}

// ---------- boot + test hook ----------
const startParam = Number(params.get('level'));
if (startParam >= 1 && startParam <= LEVELS.length) {
  progress.unlocked = Math.max(progress.unlocked, startParam);
  startLevel(startParam);
} else {
  toMenu();
}
animate();

window.__masons = {
  version: VERSION,
  state: () => ({
    version: VERSION,
    screen,
    level: level.n,
    status: state.status,
    placements: state.placements,
    turn: state.turn,
    rank: state.rank,
    selected,
    readout: state.readout,
    margin: Number(stressOf(level, state).margin.toFixed(2)),
    sealedChips: document.querySelectorAll('#rule-chips .chip.sealed').length,
    liveChips: document.querySelectorAll('#rule-chips .chip.live').length,
    cracks: state.cracks, crackStress: state.crackStress,
    removals: state.removals, propsLeft: state.propsLeft,
    propped: { ...state.propped }, gustHits: state.gustHits,
    ruleStatus: $('rule-status').textContent,
    trayCards: document.querySelectorAll('.stone-card').length,
    ghostCount: ghostMarkers.length,
  }),
  select: (i) => selectStone(i),
  placeSide: (side) => placeSide(side),
  place: (stone, slot) => doAction({ type: 'place', stone, slot }),
  startLevel: (n) => startLevel(n),
  action: (a) => doAction(a),
};
