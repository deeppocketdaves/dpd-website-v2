/**
 * The hero: a live 7-foot table that breaks, runs the rack on its own, and
 * lets a visitor take the shot by clicking or tapping the cloth.
 */
import * as THREE from 'three';
import { PoolSim, POCKETS, TABLE } from './pool-physics.js';

const R = TABLE.r;
const CUSHION = 2; // cushion depth behind the nose line
const IN_X = TABLE.hx + CUSHION;
const IN_Z = TABLE.hz + CUSHION;
const RAIL = 5;

const BALL_COLOR = {
  1: '#f2b705', 2: '#123f9e', 3: '#cf1f1f', 4: '#4b2182', 5: '#ea6a12',
  6: '#0d6b3c', 7: '#7a1a22', 8: '#0b0b0c',
};

/* ---------- textures ---------- */

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function ballTexture(n, aniso) {
  const W = 1024, H = 512;
  const [c, g] = canvas(W, H);
  const ivory = '#f3ecd9';
  if (n === 0) {
    g.fillStyle = ivory;
    g.fillRect(0, 0, W, H);
    // Measle-ball dots, so you can read the cue ball's roll.
    g.fillStyle = '#c4242b';
    for (const [u, v] of [[0, 0.5], [0.25, 0.5], [0.5, 0.5], [0.75, 0.5], [1, 0.5]]) {
      g.beginPath();
      g.arc(u * W, v * H, 17, 0, 7);
      g.fill();
    }
  } else {
    const col = BALL_COLOR[n > 8 ? n - 8 : n];
    g.fillStyle = n > 8 ? ivory : col;
    g.fillRect(0, 0, W, H);
    if (n > 8) {
      g.fillStyle = col;
      g.fillRect(0, H * 0.235, W, H * 0.53);
    }
    for (const u of [0.25, 0.75]) {
      g.fillStyle = ivory;
      g.beginPath();
      g.arc(u * W, H / 2, 70, 0, 7);
      g.fill();
      g.fillStyle = '#111';
      g.font = `700 ${n > 9 ? 78 : 94}px "Archivo Variable", Arial, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(n), u * W, H / 2 + 5);
      if (n === 6 || n === 9) g.fillRect(u * W - 24, H / 2 + 40, 48, 7);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

function clothTexture() {
  const S = 256;
  const [c, g] = canvas(S, S);
  const d = g.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const v = 214 + Math.random() * 41;
    d.data.set([v, v, v, 255], i * 4);
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.09, 0.09);
  return t;
}

function shadowTexture() {
  const [c, g] = canvas(128, 128);
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,.95)');
  r.addColorStop(0.3, 'rgba(0,0,0,.62)');
  r.addColorStop(0.65, 'rgba(0,0,0,.18)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** A tiny room for the balls to reflect: table light, warm bulbs, blue cloth. */
function roomEnvironment(renderer) {
  const room = new THREE.Scene();
  const add = (geo, color, k, x, y, z) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    room.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(60, 30, 60), '#15181a', 0.55, 0, 6, 0);
  const cloth = add(new THREE.PlaneGeometry(34, 22), '#1b8fdc', 0.5, 0, -4, 0);
  cloth.rotation.x = Math.PI / 2;
  const lamp = add(new THREE.PlaneGeometry(13, 2.6), '#fff3dc', 26, 0, 9, 0);
  lamp.rotation.x = Math.PI / 2;
  for (const [x, z] of [[-20, -26], [-9, -28], [4, -28], [16, -26], [24, -12], [-26, 4]])
    add(new THREE.SphereGeometry(0.9, 12, 8), '#ffb765', 16, x, 6.5, z);
  add(new THREE.PlaneGeometry(9, 2), '#19cdb8', 5, -14, 3, -29);
  add(new THREE.PlaneGeometry(6, 3), '#2a6bff', 5, 19, 3, -29);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(room, 0.012, 0.1, 200).texture;
  pm.dispose();
  return tex;
}

/* ---------- table geometry ---------- */

/** Inner edge of the wooden rails: a rectangle with six pocket bites. */
function railOpening() {
  const bites = [
    { x: 40.6, z: 21.1, r: 3.1 }, { x: 0, z: 22, r: 2.9 }, { x: -40.6, z: 21.1, r: 3.1 },
    { x: -40.6, z: -21.1, r: 3.1 }, { x: 0, z: -22, r: 2.9 }, { x: 40.6, z: -21.1, r: 3.1 },
  ];
  const pts = [];
  for (const b of bites) {
    const mid = Math.atan2(b.z, b.x);
    for (let i = -70; i <= 70; i++) {
      const a = mid + (i / 70) * Math.PI;
      const x = b.x + Math.cos(a) * b.r, z = b.z + Math.sin(a) * b.r;
      if (Math.abs(x) > IN_X || Math.abs(z) > IN_Z) pts.push(new THREE.Vector2(x, z));
    }
  }
  return pts;
}

function roundedRect(hx, hz, r) {
  const s = new THREE.Shape();
  s.moveTo(-hx + r, -hz);
  s.lineTo(hx - r, -hz);
  s.quadraticCurveTo(hx, -hz, hx, -hz + r);
  s.lineTo(hx, hz - r);
  s.quadraticCurveTo(hx, hz, hx - r, hz);
  s.lineTo(-hx + r, hz);
  s.quadraticCurveTo(-hx, hz, -hx, hz - r);
  s.lineTo(-hx, -hz + r);
  s.quadraticCurveTo(-hx, -hz, -hx + r, -hz);
  return s;
}

/** One cushion as a prism whose playing edge overhangs, like the real thing. */
function cushion(a0, a1, taperA, taperB) {
  const n0 = a0, n1 = a1, b0 = a0 - taperA, b1 = a1 + taperB;
  // local x runs along the rail, local z from nose (0) to wood (CUSHION)
  const v = [
    [n0, 1.42, 0], [n1, 1.42, 0], [b1, 1.72, CUSHION], [b0, 1.72, CUSHION], // top
    [n0, 1.2, 0], [n1, 1.2, 0], // nose underside
    [n0 - taperA * 0.3, 0, 0.6], [n1 + taperB * 0.3, 0, 0.6], [b1, 0, CUSHION], [b0, 0, CUSHION], // base
  ];
  const f = [
    [0, 3, 2], [0, 2, 1], [0, 1, 5], [0, 5, 4], [4, 5, 7], [4, 7, 6],
    [0, 4, 6], [0, 6, 9], [0, 9, 3], [1, 2, 8], [1, 8, 7], [1, 7, 5],
  ];
  const pos = [];
  for (const t of f) for (const i of t) pos.push(...v[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 === 0 ? [pos[i], pos[i + 2]] : [])), 2));
  g.computeVertexNormals();
  return g;
}

function buildTable(scene) {
  const table = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({
    color: '#0a74c4', roughness: 0.96, map: clothTexture(), side: THREE.DoubleSide, envMapIntensity: 0.22,
  });

  const bed = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(IN_X, IN_Z, 0.1)), cloth);
  bed.rotation.x = -Math.PI / 2;
  bed.receiveShadow = true;
  table.add(bed);

  // Pocket wells: matte black discs just above the cloth, with a leather lip.
  const black = new THREE.MeshBasicMaterial({ color: '#020303' });
  const leather = new THREE.MeshStandardMaterial({ color: '#0d0d0e', roughness: 0.55 });
  for (const p of POCKETS) {
    const cx = p.x ? Math.sign(p.x) * 40.5 : 0;
    const cz = Math.sign(p.z) * (p.x ? 21 : 21.95);
    const r = p.x ? 2.75 : 2.5;
    const well = new THREE.Mesh(new THREE.CircleGeometry(r + 0.24, 40), black);
    well.rotation.x = -Math.PI / 2;
    well.position.set(cx, 0.03, cz);
    table.add(well);
    const out = Math.atan2(-cz, p.x ? cx : 0);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.25, r + 0.2, 1.75, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#08090a', roughness: 0.8, side: THREE.BackSide }));
    wall.position.set(cx, 0.88, cz);
    table.add(wall);
    const arc = p.x ? Math.PI * 1.12 : Math.PI * 0.94;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r + 0.42, 0.42, 10, 40, arc), leather);
    lip.rotation.set(-Math.PI / 2, 0, out - arc / 2, 'XYZ');
    lip.scale.z = 0.45;
    lip.position.set(cx, 1.8, cz);
    lip.castShadow = true;
    table.add(lip);
  }

  // Cushions
  const cg = 3.3, sg = 2.75;
  const long = [[-39 + cg, -sg, 1.9, 0.55], [sg, 39 - cg, 0.55, 1.9]];
  for (const s of [1, -1])
    for (const [a, b, ta, tb] of long) {
      const m = new THREE.Mesh(cushion(a, b, ta, tb), cloth);
      if (s === 1) m.position.z = TABLE.hz;
      else { m.rotation.y = Math.PI; m.position.z = -TABLE.hz; }
      m.castShadow = m.receiveShadow = true;
      table.add(m);
    }
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(cushion(-19.5 + cg, 19.5 - cg, 1.9, 1.9), cloth);
    m.rotation.y = (s * Math.PI) / 2;
    m.position.x = s * TABLE.hx;
    m.castShadow = m.receiveShadow = true;
    table.add(m);
  }

  // Rails
  const wood = new THREE.MeshPhysicalMaterial({ color: '#17110d', roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.22, envMapIntensity: 0.8 });
  const rail = roundedRect(IN_X + RAIL, IN_Z + RAIL, 2.6);
  rail.holes.push(new THREE.Path(railOpening()));
  const railGeo = new THREE.ExtrudeGeometry(rail, { depth: 1.5, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.3, bevelSegments: 4, curveSegments: 16 });
  const railMesh = new THREE.Mesh(railGeo, wood);
  railMesh.rotation.x = -Math.PI / 2;
  railMesh.position.y = -0.02;
  railMesh.castShadow = railMesh.receiveShadow = true;
  table.add(railMesh);

  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRect(IN_X + RAIL - 1.2, IN_Z + RAIL - 1.2, 2), { depth: 11, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: '#0b0a0a', roughness: 0.6 }),
  );
  body.rotation.x = -Math.PI / 2;
  body.position.y = -11.4;
  table.add(body);

  // Diamond sights
  const dia = new THREE.Shape();
  dia.moveTo(0.62, 0); dia.lineTo(0, 0.34); dia.lineTo(-0.62, 0); dia.lineTo(0, -0.34);
  const pearl = new THREE.MeshStandardMaterial({ color: '#efe9da', roughness: 0.25 });
  const sight = new THREE.ShapeGeometry(dia);
  const put = (x, z, turn) => {
    const m = new THREE.Mesh(sight, pearl);
    m.rotation.set(-Math.PI / 2, 0, turn ? Math.PI / 2 : 0);
    m.position.set(x, 1.81, z);
    table.add(m);
  };
  for (let i = -3; i <= 3; i++) if (i) for (const s of [1, -1]) put(i * 9.75, s * (IN_Z + RAIL * 0.5), true);
  for (let i = -1; i <= 1; i++) for (const s of [1, -1]) put(s * (IN_X + RAIL * 0.5), i * 9.75, false);

  scene.add(table);
  return bed;
}

// The cue's outline: radius at a distance d (inches) back from the tip. One
// curve for the whole stick, so every part meets the next with no step.
const CUE = { ferrule: 0.35, shaft: 1.35, joint: 29, wrap: 41, sleeve: 53, bumper: 57.4, end: 58 };
function cueRadius(d) {
  if (d < 0.14) return 0.25 * Math.sqrt(1 - (1 - d / 0.14) ** 2 * 0.75); // domed tip
  if (d < CUE.joint) return 0.25 + 0.165 * Math.max(0, (d - 5) / (CUE.joint - 5)) ** 1.3; // slim, then opening up
  const r = 0.415 + 0.215 * ((Math.min(d, CUE.bumper) - CUE.joint) / (CUE.bumper - CUE.joint));
  return d <= CUE.bumper ? r : r * Math.sqrt(1 - ((d - CUE.bumper) / (CUE.end - CUE.bumper)) ** 2 * 0.6); // rounded bumper
}

function buildCue() {
  const cue = new THREE.Group();
  const mat = (color, roughness = 0.35, clearcoat = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.2 });
  const part = (from, to, material) => {
    const steps = Math.max(8, Math.ceil(to - from));
    const pts = Array.from({ length: steps + 1 }, (_, i) => {
      const d = from + ((to - from) * i) / steps;
      return new THREE.Vector2(cueRadius(d), d);
    });
    if (from === 0) pts.unshift(new THREE.Vector2(0, 0));
    if (to === CUE.end) pts.push(new THREE.Vector2(0, to));
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), material);
    m.rotation.z = Math.PI / 2; // lie along -x, tip at the origin
    m.castShadow = true;
    cue.add(m);
  };
  const wood = mat('#3a1a0c');
  const ring = mat('#c8c8c8', 0.2);
  part(0, CUE.ferrule, mat('#1d7fc4', 0.95, 0));
  part(CUE.ferrule, CUE.shaft, mat('#f4efe2'));
  part(CUE.shaft, CUE.joint, mat('#d9b27a'));
  part(CUE.joint, CUE.joint + 0.5, ring);
  part(CUE.joint + 0.5, CUE.wrap, wood);
  part(CUE.wrap, CUE.sleeve, mat('#101112', 0.8, 0));
  part(CUE.sleeve, CUE.sleeve + 0.2, ring);
  part(CUE.sleeve + 0.2, CUE.bumper, wood);
  part(CUE.bumper, CUE.end, mat('#0b0b0b', 0.9, 0));
  cue.visible = false;
  return cue;
}

/* ---------- the show ---------- */

export function startHero({ canvas: el, backdrop, still = false, onReady, onTurn }) {
  const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0d0e');
  scene.environment = roomEnvironment(renderer);
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 900);

  // Three shaded lamps in a row, like a real table light.
  for (const x of [-24, 0, 24]) {
    const l = new THREE.SpotLight('#ffe2b8', 1500, 170, 0.8, 0.95, 1.75);
    l.position.set(x, 46, 0);
    l.target.position.set(x * 0.85, 0, 0);
    l.castShadow = true;
    l.shadow.mapSize.setScalar(1024);
    l.shadow.radius = 5;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.05;
    l.shadow.camera.near = 20;
    l.shadow.camera.far = 80;
    scene.add(l, l.target);
  }

  const bed = buildTable(scene);
  const cue = buildCue();
  scene.add(cue);

  // The crowd: Dave's room on a tournament night, thrown well out of focus.
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0 }),
  );
  scene.add(wall);

  const aniso = renderer.capabilities.getMaxAnisotropy();
  const geo = new THREE.SphereGeometry(R, 48, 32);
  const blob = shadowTexture();
  const sim = new PoolSim(8);
  const balls = sim.balls.map((b) => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
      map: ballTexture(b.n, aniso), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5,
    }));
    mesh.castShadow = true;
    // Start with the number tipped up toward the lamp and the camera.
    mesh.quaternion.setFromEuler(new THREE.Euler(0.75 + sim.rand() * 0.5, (sim.rand() - 0.5) * 1.6, (sim.rand() - 0.5) * 0.7));
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(R * 3.1, R * 3.1),
      new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0.8 }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.02 + b.n * 0.0008;
    scene.add(mesh, contact);
    return { b, mesh, contact, drop: 0, scale: 1 };
  });

  /* camera framing */
  const look = new THREE.Vector3();
  const base = new THREE.Vector3();
  let aspect = 1;
  function frame() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 1.75 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    if (aspect < 0.95) {
      // Phone: stand at the foot of the table and look down its length.
      camera.fov = 40;
      base.set(97, 43, 0);
      look.set(4, 10.5, 0);
    } else {
      // Desktop: lean on the long rail, table running across the screen.
      camera.fov = 30;
      const back = THREE.MathUtils.clamp(118 - (aspect - 1.2) * 34, 86, 126);
      base.set(-24, 28, back);
      look.set(-1, 13.5, 0);
    }
    camera.updateProjectionMatrix();
    placeWall();
  }
  function placeWall() {
    camera.position.copy(base);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const dist = 330;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const vh = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const imgA = 1600 / 716;
    // Cover the frame with a margin for the parallax, shifted up so the
    // crowd's waistline meets the far rail.
    let h = vh * 1.0, w = h * imgA;
    if (w < vh * aspect * 1.08) { w = vh * aspect * 1.08; h = w / imgA; }
    wall.scale.set(w, h, 1);
    wall.position.copy(camera.position).addScaledVector(dir, dist);
    wall.quaternion.copy(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    wall.position.addScaledVector(up, (h - vh) / 2 + vh * (aspect < 0.95 ? 0.32 : 0.14));
    if (aspect < 0.95) {
      // Slide along the photo to where the people are.
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      wall.position.addScaledVector(right, -w * 0.3);
    }
  }

  new THREE.TextureLoader().load(backdrop, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    wall.material.map = t;
    wall.material.opacity = 1;
    wall.material.needsUpdate = true;
    if (still) render();
  });

  /* pointer */
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2(0, 0);
  const sway = new THREE.Vector2(0, 0);
  let lastHand = -1e9, aim = null, clock = 0;
  const aimLine = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.16),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }),
  );
  scene.add(aimLine);

  function hit(e) {
    const r = el.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    return ray.intersectObject(bed)[0]?.point ?? null;
  }
  function move(e) {
    if (e.pointerType === 'touch') return;
    aim = hit(e);
    if (aim) lastHand = clock;
    el.style.cursor = aim && phase === 'think' ? 'crosshair' : '';
  }
  function click(e) {
    const p = hit(e);
    if (!p || phase !== 'think' || sim.balls[0].in) return;
    lastHand = clock;
    const c = sim.balls[0];
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
    if (d < R) return;
    stroke({ dx, dz, speed: THREE.MathUtils.clamp(70 + d * 3, 90, 230) });
    onTurn?.();
  }
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', () => { aim = null; });
  el.addEventListener('click', click);

  /* sequence: rack -> break -> think -> stroke -> roll -> ... */
  let phase = 'break', at = 0, shot = null, shots = 0;
  function go(next) { phase = next; at = clock; }
  function stroke(s) { shot = s; go('stroke'); }

  const CUE_LIFT = 0.13;
  function poseCue(pull, opacity = 1) {
    const c = sim.balls[0];
    const a = Math.atan2(-shot.dz, shot.dx);
    cue.visible = opacity > 0;
    cue.rotation.set(0, a, -CUE_LIFT, 'YXZ');
    const back = R + 0.25 + pull;
    cue.position.set(c.x - Math.cos(a) * back, R + 0.15 + back * Math.tan(CUE_LIFT) * 0.9, c.z + Math.sin(a) * back);
  }

  function direct() {
    const t = clock - at;
    const c = sim.balls[0];
    if (phase === 'break') {
      if (!shot) shot = { dx: 19.5 - c.x, dz: 0.25 - c.z, speed: 300 };
      swing(t, 1.1, 9);
    } else if (phase === 'stroke') {
      swing(t, 0.95, 5);
    } else if (phase === 'roll') {
      cue.visible = t < 0.25;
      if (sim.still && t > 0.4) {
        if (c.in) { sim.spotCue(); balls[0].drop = 0; }
        shot = null;
        go(sim.remaining === 0 || shots > 30 ? 'clear' : 'think');
      }
    } else if (phase === 'think') {
      const hand = clock - lastHand < 5;
      if (!hand && t > 1) {
        const s = sim.plan();
        if (s) stroke(s); else go('clear');
      }
    } else if (phase === 'clear') {
      const k = THREE.MathUtils.clamp(1 - t / 0.5, 0, 1);
      for (const o of balls) o.scale = k;
      if (t > 0.8) { sim.rack(); shots = 0; for (const o of balls) o.drop = 0; go('racking'); }
    } else if (phase === 'racking') {
      const k = THREE.MathUtils.clamp(t / 0.6, 0, 1);
      for (const o of balls) o.scale = 1 - (1 - k) ** 3;
      if (t > 1.2) { shot = null; go('break'); }
    }
  }
  function swing(t, hold, draw) {
    // settle, draw back, hit
    const hitAt = hold + 0.1;
    if (t < hold) {
      const k = t / hold;
      const p = k < 0.35 ? 0.6 + Math.sin(k * 18) * 0.35 : 0.6 + draw * Math.sin(((k - 0.35) / 0.65) * Math.PI * 0.5) ** 2;
      poseCue(p);
    } else if (t < hitAt) {
      poseCue((0.6 + draw) * (1 - (t - hold) / 0.1));
    } else {
      poseCue(-0.6);
      sim.strike(shot.dx, shot.dz, shot.speed, 0.35);
      shots++;
      go('roll');
    }
  }

  const q = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  function pose(dt) {
    for (const o of balls) {
      const { b, mesh, contact } = o;
      if (b.in) {
        o.drop += dt * 14;
        const k = Math.min(1, o.drop / 3);
        mesh.position.x += (b.pocket.x - mesh.position.x) * Math.min(1, dt * 14);
        mesh.position.z += (b.pocket.z - mesh.position.z) * Math.min(1, dt * 14);
        mesh.position.y = R - o.drop;
        mesh.visible = k < 1;
        contact.visible = false;
        continue;
      }
      mesh.visible = o.scale > 0.01;
      contact.visible = mesh.visible;
      mesh.scale.setScalar(Math.max(0.001, o.scale));
      contact.scale.setScalar(Math.max(0.001, o.scale));
      mesh.position.set(b.x, R * o.scale, b.z);
      contact.position.x = b.x;
      contact.position.z = b.z;
      const w = Math.hypot(b.ux, b.uz);
      if (w > 0) {
        axis.set(b.uz / w, 0, -b.ux / w);
        mesh.quaternion.premultiply(q.setFromAxisAngle(axis, (w * dt) / R));
      }
    }
    const c = sim.balls[0];
    const show = phase === 'think' && aim && clock - lastHand < 5 && !c.in;
    aimLine.material.opacity += ((show ? 0.55 : 0) - aimLine.material.opacity) * Math.min(1, dt * 10);
    if (show) {
      const dx = aim.x - c.x, dz = aim.z - c.z, d = Math.max(0.1, Math.hypot(dx, dz) - R * 1.6);
      const a = Math.atan2(-dz, dx);
      aimLine.rotation.set(-Math.PI / 2, 0, a);
      aimLine.scale.x = d;
      const mid = R * 1.6 + d / 2;
      aimLine.position.set(c.x + Math.cos(a) * mid, 0.08, c.z - Math.sin(a) * mid);
    }
  }

  function render() { renderer.render(scene, camera); }

  let raf = 0, last = 0, visible = true, ready = false, paused = false;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    clock += dt;
    direct();
    sim.advance(dt);
    pose(dt);
    // A slow lean, plus a little of the visitor's pointer.
    sway.x += (Math.sin(clock * 0.11) * 3.2 + ptr.x * 2.2 - sway.x) * dt * 1.2;
    sway.y += (Math.sin(clock * 0.083) * 0.7 + ptr.y * 0.7 - sway.y) * dt * 1.2;
    const along = aspect < 0.95;
    camera.position.set(base.x + (along ? 0 : sway.x), base.y + sway.y, base.z + (along ? sway.x * 0.6 : 0));
    camera.lookAt(look);
    render();
    if (!ready && wall.material.map) { ready = true; onReady?.(); }
  }
  function run() {
    cancelAnimationFrame(raf);
    if (!still && !paused && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  /** Skip ahead without drawing; used for the still version and the poster. */
  function settle(seconds) {
    shot = { dx: 19.5 - sim.balls[0].x, dz: 0.25 - sim.balls[0].z };
    sim.break();
    phase = 'roll';
    for (let t = 0; t < seconds; t += 1 / 120) { sim.advance(1 / 120); pose(1 / 120); }
    cue.visible = false;
  }

  const ro = new ResizeObserver(() => { frame(); if (still) render(); });
  ro.observe(el);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(el);
  document.addEventListener('visibilitychange', run);

  frame();
  if (still) {
    settle(1.15);
    render();
    onReady?.();
  } else {
    pose(0);
    run();
  }

  return {
    sim,
    pause(on) { paused = on; run(); },
  };
}
