// Point2Part room: plays the paper's website-cover film live; grab the camera at any moment,
// let go and it slides back to where the film is.
// Build: see README.md in this folder.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const V = (x, y, z) => new THREE.Vector3(x, z, -y); // Blender -> three axes
const LENGTH = 28; // seconds, same as the film
const RETURN_S = 1.3; // how long the camera takes to slide back
const FIXED = new Set(["figure__1"]); // the figure's outfit lights up but stays on

// ---- ported from point2part_cover_final/render_cover.py and finish.py ----
const ease = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * x * (x * (x * 6 - 15) + 10));
const soft = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
// time, camera, look-at, lens (mm)
const KEYS = [
  [0, [4.5, -5.4, 4.0], [0.35, 0.85, 1.25], 38],
  [2.6, [2.35, -0.95, 2.65], [1.5, 2.09, 1.48], 42],
  [6.9, [1.95, -0.95, 2.58], [1.5, 2.09, 1.48], 42],
  [9.4, [1.25, -1.95, 3.05], [0.36, 1.65, 2.42], 38],
  [13.4, [0.72, -1.85, 2.96], [0.36, 1.65, 2.42], 38],
  [15.7, [-0.1, -1.15, 2.55], [-0.81, 0.52, 1.88], 42],
  [19.4, [-1.75, -0.9, 2.5], [-0.81, 0.52, 1.88], 42],
  [21.7, [4.2, -4.75, 2.9], [1.65, -0.75, 1.3], 34],
  [25.2, [4.5, -4.25, 2.8], [1.65, -0.75, 1.3], 34],
  [28, [4.5, -5.4, 4.0], [0.35, 0.85, 1.25], 38],
].map(([t, p, a, l]) => [t, V(...p), V(...a), l]);
const TITLES = [
  [2.3, 7.0, "Promptable Part Decomposition"],
  [9.0, 14.0, "Image to Parts"],
  [15.7, 19.7, "Mesh to Parts"],
  [21.7, 25.3, "Part Segmentation"],
];
function filmCamera(t, pos, aim) {
  let k = 0;
  while (k < KEYS.length - 2 && t > KEYS[k + 1][0]) k++;
  const [x, y] = [KEYS[k], KEYS[k + 1]];
  const u = ease((t - x[0]) / (y[0] - x[0]));
  pos.lerpVectors(x[1], y[1], u);
  aim.lerpVectors(x[2], y[2], u);
  return (x[3] + (y[3] - x[3]) * u) * (1 - 0.12 * ease((t - 15.1) / 0.45) * (1 - ease((t - 19.4) / 0.5)));
}
// --------------------------------------------------------------------------

function textSprite(text) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 72;
  const g = c.getContext("2d");
  g.font = "500 52px Inter, Roboto, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#6b7078";
  g.fillText(text, 128, 38);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, toneMapped: false, fog: false }));
  s.scale.set(0.27, 0.076, 1);
  return s;
}
function cursorSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.beginPath();
  [[6, 5], [56, 25], [34, 34], [25, 56]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.lineJoin = "round";
  g.lineWidth = 6;
  g.strokeStyle = "#1c2631";
  g.stroke();
  g.fillStyle = "#fff";
  g.fill();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false, fog: false }));
  s.center.set(0.1, 0.92);
  s.renderOrder = 8;
  return s;
}

export async function createViewer({ model, draco }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.AgXToneMapping; // the film's view transform
  renderer.toneMappingExposure = 1.5;
  const canvas = renderer.domElement;
  canvas.className = "p2p-canvas";
  const overlay = document.createElement("div");
  overlay.className = "p2p-overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = '<span class="p2p-title"></span><span class="p2p-timer"></span>';
  const [titleEl, timerEl] = overlay.children;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1c2536);
  scene.fog = new THREE.Fog(0x1c2536, 12, 34);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  scene.add(new THREE.HemisphereLight(0xf4f4fa, 0xc9b49c, 1.25));
  const sun = new THREE.DirectionalLight(0xfff0e2, 1.75);
  sun.position.copy(V(4, -5, 8.5));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 });
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 9;
  sun.shadow.intensity = 0.6;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: 0x141a28, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.33;
  ground.receiveShadow = true;
  scene.add(ground);

  const dl = new DRACOLoader().setDecoderPath(draco);
  const gltf = await new GLTFLoader().setDRACOLoader(dl).loadAsync(model);
  dl.dispose();
  scene.add(gltf.scene);
  gltf.scene.updateMatrixWorld(true);

  const parts = [];
  const solids = [];
  const boxes = {};
  const groups = {};
  const armDots = { 2: [], 4: [], 6: [] };
  const B = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1); // Blender -> three
  const Bi = B.clone().invert();
  gltf.scene.traverse((o) => {
    const [kind, idx] = o.name.split("__");
    if (kind.startsWith("dot_arm")) armDots[kind.slice(7)][+idx] = V(...o.userData.p);
    if (!o.isMesh) return;
    solids.push(o);
    o.castShadow = o.receiveShadow = true;
    if (kind === "room" || kind === "photo") return;
    const u = o.userData;
    u.kind = kind;
    u.home = o.position.clone();
    u.rest = o.matrix.clone();
    u.color = o.material.color.clone();
    u.out = u.goal = u.outAt = 0;
    if (u.flat) u.flatM = B.clone().multiply(new THREE.Matrix4().set(...u.flat)).multiply(Bi).multiply(u.rest);
    if (u.away) u.awayV = V(...u.away);
    o.matrixAutoUpdate = false;
    parts.push(o);
    (groups[kind] ||= []).push(o);
    (boxes[kind] ||= new THREE.Box3()).expandByObject(o);
  });
  for (const o of parts) {
    const box = boxes[o.userData.kind];
    const size = box.getSize(new THREE.Vector3()).length();
    const dir = o.position.clone().sub(box.getCenter(new THREE.Vector3()));
    if (dir.length() < size * 0.02) dir.set(0, 1, 0);
    if (dir.y < 0) dir.y = 0; // never push a part through the floor or the table
    if (dir.lengthSq() < 1e-6) dir.set(1, 0, 1);
    o.userData.dir = dir.normalize().multiplyScalar(size * 0.22);
  }

  // point prompts
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const ink = new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.6 });
  const marker = (r) => {
    const m = new THREE.Mesh(ball, ink);
    m.userData.r = r;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const armMarkers = {};
  const labels = {};
  const cursors = {};
  for (const n of [2, 4, 6]) {
    armMarkers[n] = armDots[n].map(() => marker(0.015));
    scene.add((labels[n] = textSprite(`${n} Parts`)), (cursors[n] = cursorSprite()));
  }
  const taskMarkers = [];
  for (const [kind, start, end, r] of [["robot", 10.7, 11.7, 0.012], ["rocket", 16.25, 17.65, 0.012], ["figure", 22.05, 23.8, 0.017]])
    for (const o of groups[kind]) {
      if (!o.userData.dot) continue;
      taskMarkers.push({ m: marker(r), o, start, end, local: V(...o.userData.dot).applyMatrix4(o.userData.rest.clone().invert()) });
    }

  const GREY = new THREE.Color().setRGB(0.52, 0.52, 0.52);
  const pivot = V(-0.8108, 0.5204, 1.82);
  const m1 = new THREE.Matrix4();
  const shift = new THREE.Vector3();
  let pose = "";
  // everything in the room at film time t
  function stage(t) {
    const ta = Math.min(t, 9.96);
    const spread = ease((ta - 2) / 1.25) * (1 - ease((ta - 7.1) / 1.05));
    const armColour = ease((ta - 5.1) / 0.5) * (1 - ease((ta - 7.15) / 0.55));
    const emerge = ease((t - 9.65) / 1.05) * (1 - ease((t - 13.05) / 1.0));
    const robotColour = ease((t - 10.95) / 0.45);
    const explode = ease((t - 11.65) / 0.6) * (1 - ease((t - 12.65) / 0.5));
    const spin = t > 14.5 && t < 20.5 ? ease((t - 17.6) / 1.55) * Math.PI * 2 : 0;
    // the film swaps these to grey off screen; here someone may be looking, so fade
    const rocketColour = Math.max(1 - ease((t - 14.2) / 0.5), ease((t - 16.9) / 0.45));
    const figureColour = Math.max(1 - ease((t - 19.7) / 0.6), ease((t - 23) / 0.3));

    [2, 4, 6].forEach((n, j) => {
      shift.copy(V(((j - 1) * 0.65 - 0.17) * spread, 0, 0.055 * spread));
      const on = n === 4 || spread > 0.015;
      for (const o of groups["arm" + n]) {
        o.visible = on;
        o.matrix.copy(o.userData.rest);
        o.matrix.elements[12] += shift.x;
        o.matrix.elements[13] += shift.y;
        o.matrix.elements[14] += shift.z;
        o.material.color.lerpColors(GREY, o.userData.color, armColour);
      }
      armMarkers[n].forEach((m, i) => {
        const click = 3.4 + i * 0.28;
        const q = ease((ta - click) / 0.085) * (1 - ease((ta - 6.2) / 0.4));
        m.visible = on && q > 0.001;
        m.position.copy(armDots[n][i]).add(shift);
        m.scale.setScalar(m.userData.r * q);
      });
      labels[n].visible = spread >= 0.9;
      labels[n].position.copy(V(1.67, 1.86, 1.0)).add(shift);
      // the mouse pointer that places the prompts
      const c = cursors[n];
      const end = 3.4 + (n - 1) * 0.28;
      c.visible = t > 3.18 && t < end + 0.36;
      if (c.visible) {
        const i = Math.max(0, Math.min(n - 2, Math.floor((t - 3.4) / 0.28)));
        const w = t >= end ? 1 : soft(((t - 3.4) / 0.28 - i - 0.25) / 0.75);
        c.position.lerpVectors(armDots[n][i], armDots[n][i + 1], w).add(shift);
        const near = Math.min(...armDots[n].map((_, k) => Math.abs(t - 3.4 - k * 0.28)));
        c.scale.setScalar(0.085 * (1 - 0.2 * Math.max(0, 1 - near / 0.085)));
        c.material.opacity = soft((t - 3.18) / 0.12) * (1 - soft((t - end - 0.18) / 0.18));
      }
    });
    for (const o of groups.robot) {
      const u = o.userData;
      o.visible = emerge >= 0.005;
      for (let i = 0; i < 16; i++) o.matrix.elements[i] = u.flatM.elements[i] + (u.rest.elements[i] - u.flatM.elements[i]) * emerge;
      o.matrix.elements[12] += u.awayV.x * explode;
      o.matrix.elements[13] += u.awayV.y * explode;
      o.matrix.elements[14] += u.awayV.z * explode;
      o.material.color.lerpColors(GREY, u.color, robotColour);
    }
    for (const o of groups.rocket) {
      o.matrix.makeTranslation(pivot).multiply(m1.makeRotationY(spin)).multiply(m1.makeTranslation(-pivot.x, -pivot.y, -pivot.z)).multiply(o.userData.rest);
      o.material.color.lerpColors(GREY, o.userData.color, rocketColour);
    }
    for (const o of groups.figure) o.material.color.lerpColors(GREY, o.userData.color, figureColour);
    for (const k of ["figure", "table", "chair", "lamp"]) for (const o of groups[k]) o.matrix.copy(o.userData.rest);

    let pulled = "";
    for (const o of parts) {
      const { out, dir } = o.userData;
      if (out) {
        o.matrix.elements[12] += dir.x * out;
        o.matrix.elements[13] += dir.y * out;
        o.matrix.elements[14] += dir.z * out;
        pulled += o.name + out.toFixed(3);
      }
      o.matrixWorldNeedsUpdate = true;
    }
    for (const { m, o, start, end, local } of taskMarkers) {
      const q = ease((t - start) / 0.18) * (1 - ease((t - (end - 0.2)) / 0.2));
      m.visible = o.visible && q > 0.001;
      m.position.copy(local).applyMatrix4(o.matrix);
      m.scale.setScalar(m.userData.r * q);
    }
    const now = [spread, emerge, explode, spin].map((v) => v.toFixed(4)).join() + pulled;
    if (now !== pose) renderer.shadowMap.needsUpdate = true;
    pose = now;

    let alpha = 0;
    for (const [a, b, text] of TITLES)
      if (t > a && t < b) {
        alpha = soft((t - a) / 0.35) * soft((b - t) / 0.35);
        if (titleEl.textContent !== text) titleEl.textContent = text;
      }
    titleEl.style.opacity = alpha;
    timerEl.style.opacity = soft((t - 22.65) / 0.15) * soft((25.15 - t) / 0.3);
    const sec = Math.min(0.3, Math.max(0, t - 22.7)).toFixed(2) + " s";
    if (timerEl.textContent !== sec) timerEl.textContent = sec;
  }

  const dot = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, toneMapped: false }));
  dot.renderOrder = 9;
  dot.visible = false;
  scene.add(dot);

  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 80);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.enablePan = false;
  controls.minDistance = 0.6;
  controls.maxDistance = 14;
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = 1.54;

  let t = 0; // film time; keeps running while the visitor looks around
  let held = false; // the visitor has the camera
  let pointer = false;
  let nudged = -1e9; // last wheel step, which has no "release"
  let back = 1; // 0 -> 1 while sliding back
  let full = false;
  let running = false;
  let hovered = null;
  const keys = new Set();
  const filmPos = new THREE.Vector3();
  const filmAim = new THREE.Vector3();
  const offPos = new THREE.Vector3();
  const offAim = new THREE.Vector3();

  const take = () => (held = true);
  const release = () => {
    held = false;
    back = 0;
    offPos.copy(camera.position).sub(filmPos);
    offAim.copy(controls.target).sub(filmAim);
  };
  // a plain click is not a camera move, so only a real drag takes the camera
  controls.addEventListener("change", () => pointer && take());
  controls.addEventListener("start", () => (pointer = true));
  controls.addEventListener("end", () => (pointer = false));
  canvas.addEventListener("wheel", () => {
    if (!full) return;
    nudged = performance.now();
    take();
  }, { passive: true, capture: true });

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let mouse = null;
  function pick(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(solids.filter((o) => o.visible), false)[0]; // walls block picking too
    return hit && hit.object.userData.kind ? hit : null;
  }
  function hover(hit) {
    const o = hit ? hit.object : null;
    if (hovered && hovered !== o) hovered.material.emissive.setScalar(0);
    hovered = o;
    if (o) o.material.emissive.copy(o.userData.color).multiplyScalar(0.5);
    dot.visible = !!hit;
    if (hit) dot.position.copy(hit.point);
    canvas.style.cursor = o && full ? "pointer" : "grab";
  }
  let down = null;
  canvas.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
  canvas.addEventListener("pointermove", (e) => (mouse = e.pointerType === "mouse" && !e.buttons ? [e.clientX, e.clientY] : null));
  canvas.addEventListener("pointerleave", () => ((mouse = null), hover(null)));
  canvas.addEventListener("click", (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    if (!full) return api.onOpen && api.onOpen();
    const hit = pick(e.clientX, e.clientY);
    if (!hit || FIXED.has(hit.object.name)) return;
    const u = hit.object.userData;
    u.goal = u.goal ? 0 : 1;
    u.outAt = performance.now();
  });

  const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  window.addEventListener("keydown", (e) => {
    if (!full || !MOVE[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    keys.add(e.code);
    take();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());

  const fwd = new THREE.Vector3();
  const side = new THREE.Vector3();
  const step = new THREE.Vector3();
  function walk(dt) {
    if (!keys.size) return;
    camera.getWorldDirection(fwd).setY(0).normalize();
    side.crossVectors(fwd, camera.up);
    step.set(0, 0, 0);
    for (const k of keys) step.addScaledVector(side, MOVE[k][0]).addScaledVector(fwd, MOVE[k][1]);
    if (!step.lengthSq()) return;
    step.normalize().multiplyScalar(2.2 * dt);
    camera.position.add(step);
    controls.target.add(step);
  }
  // stay on the open side of the two walls
  function confine() {
    const p = camera.position;
    p.set(THREE.MathUtils.clamp(p.x, -2.3, 12), THREE.MathUtils.clamp(p.y, 0.15, 12), THREE.MathUtils.clamp(p.z, -2.2, 12));
  }

  function setLens(mm) {
    // fit the film's 16:9 frame; a tall phone screen crops the sides a little
    const half = 18 / mm;
    const a = camera.aspect;
    const h = a >= 16 / 9 ? (half * 9) / 16 : (half * (a < 1 ? 0.72 : 1)) / a;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h));
    camera.updateProjectionMatrix();
  }

  let last = 0;
  function draw(dt, now) {
    t = (t + dt) % LENGTH;
    const lens = filmCamera(t, filmPos, filmAim);
    if (held && !pointer && !keys.size && now - nudged > 500) release();
    if (held) walk(dt);
    else {
      back = Math.min(1, back + dt / RETURN_S);
      const k = 1 - soft(back);
      camera.position.copy(filmPos).addScaledVector(offPos, k);
      controls.target.copy(filmAim).addScaledVector(offAim, k);
    }
    confine();
    camera.lookAt(controls.target);
    setLens(lens);
    for (const o of parts) {
      const u = o.userData;
      if (u.goal && now - u.outAt > 5000) u.goal = 0;
      if (u.out === u.goal) continue;
      u.out += (u.goal - u.out) * (1 - Math.exp(-9 * dt));
      if (Math.abs(u.goal - u.out) < 0.002) u.out = u.goal;
    }
    stage(t);
    if (mouse) {
      scene.updateMatrixWorld();
      hover(pick(...mouse)); // the film moves under a resting mouse
    }
    if (dot.visible) dot.scale.setScalar(camera.position.distanceTo(dot.position) * 0.006);
    renderer.render(scene, camera);
  }
  function frame(now) {
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.1);
    last = now;
    draw(dt, now);
  }

  const ro = new ResizeObserver(resize);
  function resize() {
    const el = canvas.parentElement;
    if (!el || !el.clientWidth || !el.clientHeight) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, el.clientHeight, false);
    camera.aspect = el.clientWidth / el.clientHeight;
    draw(0, performance.now());
  }

  const api = {
    canvas,
    onOpen: null,
    mount(el, isFull) {
      ro.disconnect();
      el.append(canvas, overlay);
      full = isFull;
      keys.clear();
      mouse = null;
      pointer = false;
      hover(null);
      // in the small thumbnail the wheel and vertical swipes must keep scrolling the page
      controls.enableZoom = isFull;
      canvas.style.touchAction = isFull ? "none" : "pan-y";
      ro.observe(el);
      resize();
    },
    unmount() {
      ro.disconnect();
      canvas.remove();
      overlay.remove();
    },
    run(on) {
      if (on === running) return;
      running = on;
      last = performance.now();
      renderer.setAnimationLoop(on ? frame : null);
    },
  };
  // for checks from the console
  canvas.p2p = { camera, parts, state: () => ({ t, held, back, off: camera.position.distanceTo(filmPos) }), seek: (x) => ((t = x), (held = false), (back = 1), draw(0, performance.now())) };
  return api;
}
