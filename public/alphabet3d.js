/* Unicus hero: wooden alphabet/number blocks floating, drag to spin, throw to fling */
import * as THREE from "./vendor/three.module.min.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";

const UM = window.UM || {};
const touchy = !!UM.touchy, reduce = !!UM.reduce;
const DPR = Math.min(devicePixelRatio || 1, touchy ? 1.5 : 2);

function glOK() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

/* paint a letter/number onto a canvas → THREE texture */
const texCache = {};
function faceTex(ch, bg, fg) {
  const k = ch + "|" + bg + "|" + fg;
  if (texCache[k]) return texCache[k];
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  // wood-ish grain base
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  // subtle grain lines
  for (let i = 0; i < 24; i++) {
    g.fillStyle = "rgba(0,0,0," + (0.03 + Math.random() * .04) + ")";
    g.fillRect(0, (i * 11) + Math.random() * 3, 256, 1);
  }
  // rounded "paint" square
  g.fillStyle = "rgba(255,255,255,.1)";
  g.beginPath();
  const r = 30, p = 24;
  g.moveTo(p + r, p); g.lineTo(256 - p - r, p);
  g.quadraticCurveTo(256 - p, p, 256 - p, p + r); g.lineTo(256 - p, 256 - p - r);
  g.quadraticCurveTo(256 - p, 256 - p, 256 - p - r, 256 - p); g.lineTo(p + r, 256 - p);
  g.quadraticCurveTo(p, 256 - p, p, 256 - p - r); g.lineTo(p, p + r);
  g.quadraticCurveTo(p, p, p + r, p); g.closePath(); g.fill();
  // letter
  g.fillStyle = fg;
  g.font = "600 170px 'Fraunces', Georgia, serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(ch, 128, 140);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  texCache[k] = t;
  return t;
}

function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  r.setPixelRatio(DPR); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  return r;
}

async function initHero() {
  const canvas = document.getElementById("hero-3d"); if (!canvas) return;
  const hero = document.querySelector(".hero");
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 60); cam.position.set(0, 0, 11);
  const key = new THREE.DirectionalLight(0xfff1dc, 2.6); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xC8623E, 1.6); rim.position.set(6, -2, -6); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, .3));

  // palette — warm wooden blocks with coloured faces
  const PAL = [
    { bg: "#D4A447", fg: "#2A2420" }, // mustard
    { bg: "#C8623E", fg: "#FAF5EC" }, // terracotta
    { bg: "#7A9972", fg: "#FAF5EC" }, // sage
    { bg: "#6B8CAF", fg: "#FAF5EC" }, // dusty blue
    { bg: "#EFE0C0", fg: "#2A2420" }, // cream
    { bg: "#2A2420", fg: "#FAF5EC" }  // ink
  ];
  // what shows on each block: six faces, so 6 characters
  const BLOCKS = [
    { chars: ["A", "a", "1", "B", "b", "2"], palette: [0, 1, 2, 3, 4, 5] },
    { chars: ["C", "c", "3", "D", "d", "4"], palette: [1, 2, 3, 4, 5, 0] },
    { chars: ["E", "e", "5", "F", "f", "6"], palette: [2, 3, 4, 5, 0, 1] },
    { chars: ["G", "g", "7", "H", "h", "8"], palette: [3, 4, 5, 0, 1, 2] },
    { chars: ["I", "i", "9", "J", "j", "0"], palette: [4, 5, 0, 1, 2, 3] },
    { chars: ["K", "k", "+", "L", "l", "="], palette: [5, 0, 1, 2, 3, 4] }
  ];
  const LAYOUT = [
    // x, y, z, rx, ry, rz, scale
    [ 3.4,  1.2,  0,   -0.3,  -0.5,   0.2,  1.15],
    [ 5.6, -1.4, -2.2,  0.4,  -0.9,  -0.2,  1.00],
    [ 2.0, -2.8,  1.4, -0.6,   0.4,   0.3,  0.85],
    [ 6.2,  2.4, -3.5,  0.2,  -0.3,  -0.4,  0.9],
    [ 0.6,  2.7, -1.2,  0.3,   0.5,   0.1,  0.75],
    [ 4.6, -3.2,  0.6,  0.8,  -1.2,  -0.3,  0.7]
  ];

  const group = new THREE.Group(); scene.add(group);
  const items = [];
  const geo = new THREE.BoxGeometry(1.8, 1.8, 1.8, 2, 2, 2);
  // round the corners a little (chamfer illusion via scale is skipped - keep boxy for "block" feel)
  BLOCKS.forEach((B, i) => {
    // one material per face (right,left,top,bottom,front,back)
    const mats = B.chars.map((ch, fi) => {
      const p = PAL[B.palette[fi]];
      return new THREE.MeshPhysicalMaterial({
        map: faceTex(ch, p.bg, p.fg),
        roughness: .58, metalness: .02, clearcoat: .2, clearcoatRoughness: .4, envMapIntensity: .9
      });
    });
    const mesh = new THREE.Mesh(geo, mats);
    const [x, y, z, rx, ry, rz, s] = LAYOUT[i];
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.scale.setScalar(s);
    mesh.userData = { base: new THREE.Vector3(x, y, z), rot: new THREE.Euler(rx, ry, rz), ph: Math.random() * 6.28, spin: new THREE.Vector2(), drag: new THREE.Vector2(), kick: new THREE.Vector2(), kickV: new THREE.Vector2(), name: B.chars[0] };
    group.add(mesh); items.push(mesh);
  });

  // soft floor glow
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: 0xD4A447, transparent: true, opacity: .06 }));
  glow.position.z = -8; scene.add(glow);

  let W = 1, H = 1, intro = 0, mx = 0, my = 0, cx = 0, cy = 0, scrollP = 0;
  function size() {
    W = hero.clientWidth; H = hero.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H;
    const narrow = W < 900, tall = W / H < .8;
    cam.position.set(narrow ? 3.4 : 0, 0, tall ? 22 : narrow ? 18 : 11); cam.fov = narrow ? 42 : 32; cam.updateProjectionMatrix();
    group.position.set(narrow ? -.8 : 0, tall ? 5.5 : narrow ? 1.6 : 0, 0);
  }
  size(); addEventListener("resize", size);

  UM.heroIntro = () => {
    if (window.gsap) gsap.fromTo({ v: 0 }, { v: 0 }, { v: 1, duration: 2.2, ease: "power3.out", onUpdate() { intro = this.targets()[0].v; } });
    else intro = 1;
  };
  if (reduce) intro = 1;

  // hover + drag + throw
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hot = null, drag = null;
  const pick = (e) => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(items, false)[0]; return h ? h.object : null; };
  hero.addEventListener("pointermove", (e) => {
    mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.m.userData.spin.set(dy * .005, dx * .005);
      drag.m.userData.kick.x = dx * .02; drag.m.userData.kick.y = -dy * .02;
      drag.vx = dx; drag.vy = dy; drag.x = e.clientX; drag.y = e.clientY; return;
    }
    if (e.pointerType !== "mouse") return;
    const h = pick(e); if (h !== hot) { hot = h; canvas.style.cursor = h ? "grab" : ""; }
  });
  canvas.addEventListener("pointerdown", (e) => { const h = pick(e); if (h) { drag = { m: h, x: e.clientX, y: e.clientY, vx: 0, vy: 0 }; canvas.style.cursor = "grabbing"; } });
  addEventListener("pointerup", () => {
    if (drag) { drag.m.userData.spin.set(drag.vy * .005, drag.vx * .005); }
    drag = null; canvas.style.cursor = hot ? "grab" : "";
  });
  hero.addEventListener("pointerleave", () => { hot = null; mx = my = 0; });

  let vis = true;
  new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis) loop(); }).observe(hero);
  const clock = new THREE.Clock();
  let running = false;
  function loop() {
    if (running) return; running = true;
    (function f() {
      if (!vis) { running = false; return; }
      const t = clock.getElapsedTime();
      scrollP = Math.min(1, Math.max(0, scrollY / (H || 1)));
      cx += (mx - cx) * .05; cy += (my - cy) * .05;
      items.forEach((m, i) => {
        const u = m.userData, k = 1 - intro;
        u.kickV.x += (u.kick.x - 0) * .14; u.kickV.y += (u.kick.y - 0) * .14;
        u.kickV.multiplyScalar(.82); u.kick.multiplyScalar(.9);
        m.position.set(
          u.base.x * (1 + scrollP * .3) + Math.sin(t * .4 + u.ph) * .14 + u.kickV.x,
          u.base.y - k * (6 + i) + Math.sin(t * .6 + u.ph) * .22 + scrollP * (u.base.y > 0 ? 2 : -2) + u.kickV.y,
          u.base.z + scrollP * (1.5 + i * .3)
        );
        u.drag.x += u.spin.x; u.drag.y += u.spin.y; u.spin.multiplyScalar(.95);
        m.rotation.set(
          u.rot.x + u.drag.x + Math.sin(t * .3 + u.ph) * .08 + k * 1.2 + scrollP * .5,
          u.rot.y + u.drag.y + t * .08 * (i % 2 ? 1 : -1) + k * 2,
          u.rot.z + Math.sin(t * .25 + u.ph) * .05 + k * .6
        );
      });
      group.rotation.y = cx * .25; group.rotation.x = cy * .15;
      renderer.render(scene, cam);
      requestAnimationFrame(f);
    })();
  }
  loop();
  if (UM.onReady) UM.onReady();
}

if (glOK()) {
  initHero().catch((e) => { console.warn(e); if (UM.onReady) UM.onReady(); });
} else {
  document.body.classList.add("no-gl");
  if (UM.onReady) UM.onReady();
}
