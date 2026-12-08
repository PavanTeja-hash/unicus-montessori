/* Unicus toy box: real rigid-body physics (cannon-es) + three.js rendering.
   Toys stack, tumble, roll and collide like real objects. Grab, throw, tap to jump.
   "Tidy up" glides everything back into a pyramid and a neat row.
   The footer shows UNICUS in static toy blocks (no motion, no interaction). */
import * as THREE from "./vendor/three.module.min.js";
import * as CANNON from "./vendor/cannon-es.js";

const DPR = Math.min(devicePixelRatio || 1, 1.75);
const COL = { red: "#F25C54", orange: "#F7934C", yellow: "#FFC93C", green: "#4CB879", blue: "#4C8DF6", purple: "#8E6CEF", pink: "#FF7EB6", ink: "#26201C", cream: "#FFF9EF" };
const PAL = [[COL.red, "#fff"], [COL.yellow, COL.ink], [COL.green, "#fff"], [COL.blue, "#fff"], [COL.orange, "#fff"], [COL.purple, "#fff"]];

function glOK() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

/* ---------- painted textures ---------- */
function canvasTex(w, h, paint) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function letterTex(ch, bg, fg) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 22; i++) { g.fillStyle = "rgba(0,0,0," + (0.02 + Math.random() * .03) + ")"; g.fillRect(0, i * 12 + Math.random() * 4, 256, 2); }
    g.lineWidth = 10; g.strokeStyle = "rgba(255,255,255,.35)"; g.strokeRect(18, 18, 220, 220);
    g.fillStyle = fg; g.font = "700 170px Fredoka, 'Arial Rounded MT Bold', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(ch, 128, 140);
  });
}
function stripeTex(cols) {
  return canvasTex(512, 256, (g, w, h) => { const sw = w / cols.length; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * sw, 0, sw + 1, h); }); g.fillStyle = "#fff"; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16); });
}
function rugTex() {
  return canvasTex(512, 512, (g) => {
    const cs = [COL.red, COL.orange, COL.yellow, COL.green, COL.blue, COL.purple, COL.pink, COL.cream];
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(256, 256, 250 - i * 31, 0, Math.PI * 2); g.fillStyle = cs[i]; g.fill(); }
    g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.lineWidth = 8; g.strokeStyle = COL.ink; g.stroke();
  });
}
const mat = (c, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .5, metalness: 0 }, extra || {}));
function shadows(o) { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }

/* ---------- toys: a three.js mesh + a matching physics body ---------- */
const V = (x, y, z) => new CANNON.Vec3(x, y, z);
function block(chars, p0, s) {
  const mats = chars.map((ch, i) => { const p = PAL[(p0 + i) % PAL.length]; return new THREE.MeshStandardMaterial({ map: letterTex(ch, p[0], p[1]), roughness: .62 }); });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mats);
  const body = new CANNON.Body({ mass: 1, shape: new CANNON.Box(V(s / 2, s / 2, s / 2)) });
  return { mesh, body, kind: "block" };
}
function ball(r) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshStandardMaterial({ map: stripeTex([COL.red, "#fff", COL.blue, "#fff", COL.yellow, "#fff"]), roughness: .3 }));
  const body = new CANNON.Body({ mass: .5, shape: new CANNON.Sphere(r), linearDamping: .08, angularDamping: .12 });
  body.isBall = true;
  return { mesh, body, kind: "ball" };
}
function rings() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.42, .46, .12, 28), mat(COL.ink)); base.position.y = -.44; g.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .9, 12), mat("#E8C48F")); post.position.y = -.02; g.add(post);
  const top = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), mat(COL.red)); top.position.y = .44; g.add(top);
  [[.34, COL.purple], [.3, COL.blue], [.26, COL.green], [.22, COL.yellow], [.18, COL.orange]].forEach((r, i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r[0], .085, 14, 30), mat(r[1], { roughness: .35 })); t.rotation.x = Math.PI / 2; t.position.y = -.3 + i * .15; g.add(t);
  });
  const body = new CANNON.Body({ mass: .9 });
  body.addShape(new CANNON.Cylinder(.45, .45, .12, 14), V(0, -.44, 0));
  body.addShape(new CANNON.Cylinder(.36, .2, .86, 12), V(0, .05, 0));
  return { mesh: g, body, kind: "rings" };
}
function duck() {
  const g = new THREE.Group();
  const bodyM = new THREE.Mesh(new THREE.SphereGeometry(.34, 28, 20), mat(COL.yellow, { roughness: .25 })); bodyM.scale.set(1.25, .82, 1); g.add(bodyM);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.21, 24, 18), mat(COL.yellow, { roughness: .25 })); head.position.set(.22, .3, 0); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.075, .2, 14), mat(COL.orange)); beak.rotation.z = -Math.PI / 2; beak.position.set(.47, .28, 0); g.add(beak);
  [-.09, .09].forEach((z) => { const e = new THREE.Mesh(new THREE.SphereGeometry(.033, 10, 8), mat(COL.ink)); e.position.set(.35, .38, z); g.add(e); });
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.09, .17, 12), mat(COL.yellow)); tail.rotation.z = Math.PI / 2.6; tail.position.set(-.44, .1, 0); g.add(tail);
  const body = new CANNON.Body({ mass: .4 });
  body.addShape(new CANNON.Sphere(.3), V(0, 0, 0)); body.addShape(new CANNON.Sphere(.2), V(.22, .3, 0));
  return { mesh: g, body, kind: "duck" };
}
function crayon(c) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .7, 18), mat(c, { roughness: .7 })); shaft.position.y = -.11; g.add(shaft);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.124, .124, .36, 18), mat("#FFF4DA", { roughness: .8 })); band.position.y = -.11; g.add(band);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.12, .22, 18), mat(c, { roughness: .7 })); tip.position.y = .35; g.add(tip);
  const body = new CANNON.Body({ mass: .15, shape: new CANNON.Cylinder(.12, .12, .92, 10) });
  return { mesh: g, body, kind: "crayon" };
}
function car() {
  const g = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(.8, .26, .42), mat(COL.red, { roughness: .3 })); chassis.position.y = -.05; g.add(chassis);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(.42, .22, .38), mat("#fff", { roughness: .3 })); cab.position.set(-.05, .19, 0); g.add(cab);
  [[-.26, .22], [.26, .22], [-.26, -.22], [.26, -.22]].forEach((p) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .08, 16), mat(COL.ink)); w.rotation.x = Math.PI / 2; w.position.set(p[0], -.19, p[1]); g.add(w); });
  const body = new CANNON.Body({ mass: .6, shape: new CANNON.Box(V(.41, .3, .24)) });
  return { mesh: g, body, kind: "car" };
}

/* ---------- the physics toy box ---------- */
function toyBox(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(DPR); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(36, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xfff6e5, 0xcdb894, 1.35));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(3.5, 9, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -6; sun.shadow.camera.right = 6; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6; sun.shadow.radius = 4; sun.shadow.bias = -.0006;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffe2c4, .5); fill.position.set(-6, 3, 2); scene.add(fill);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.8, 64), new THREE.MeshStandardMaterial({ map: rugTex(), roughness: .95 }));
  rug.rotation.x = -Math.PI / 2; rug.position.y = .002; rug.receiveShadow = true; scene.add(rug);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .18 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* physics world: gravity tuned for toy-sized objects, more solver passes so stacks stay standing */
  const world = new CANNON.World({ gravity: V(0, -26, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true; world.solver.iterations = 24; world.solver.tolerance = .0005;
  const mToy = new CANNON.Material("toy"), mFloor = new CANNON.Material("floor"), mBall = new CANNON.Material("ball");
  world.addContactMaterial(new CANNON.ContactMaterial(mToy, mToy, { friction: .5, restitution: .12 }));
  world.addContactMaterial(new CANNON.ContactMaterial(mToy, mFloor, { friction: .55, restitution: .22 }));
  world.addContactMaterial(new CANNON.ContactMaterial(mBall, mFloor, { friction: .4, restitution: .62 }));
  world.addContactMaterial(new CANNON.ContactMaterial(mBall, mToy, { friction: .35, restitution: .5 }));
  const ground = new CANNON.Body({ mass: 0, material: mFloor, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(ground);
  function wall(nx, nz) { const b = new CANNON.Body({ mass: 0, material: mFloor, shape: new CANNON.Plane() }); b.quaternion.setFromVectors(V(0, 0, 1), V(nx, 0, nz)); world.addBody(b); return b; }
  const wL = wall(1, 0), wR = wall(-1, 0), wB = wall(0, 1), wF = wall(0, -1);
  const roof = new CANNON.Body({ mass: 0, material: mFloor, shape: new CANNON.Plane() }); roof.quaternion.setFromEuler(Math.PI / 2, 0, 0); roof.position.set(0, 7, 0); world.addBody(roof);

  const toys = [];
  function place(t, tidy) {
    t.body.position.set(tidy.p[0], tidy.p[1], tidy.p[2]);
    t.body.quaternion.setFromEuler(tidy.r[0], tidy.r[1], tidy.r[2]);
    t.body.velocity.setZero(); t.body.angularVelocity.setZero(); t.body.sleep();
  }
  function add(t, tidy) {
    t.body.material = t.body.isBall ? mBall : mToy;
    t.body.allowSleep = true; t.body.sleepSpeedLimit = .12; t.body.sleepTimeLimit = .6;
    if (!t.body.isBall) { t.body.linearDamping = .05; t.body.angularDamping = .12; }
    t.tidy = tidy;
    const idx = toys.length; t.mesh.traverse((o) => { o.userData.toy = idx; });
    shadows(t.mesh); scene.add(t.mesh); world.addBody(t.body); toys.push(t);
    place(t, tidy);
    t.mesh.position.copy(t.body.position); t.mesh.quaternion.copy(t.body.quaternion);
  }

  let W = 3, D = 1.6;
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const dist = Math.max(2.55 / t, 3.25 / (t * cam.aspect));
    cam.position.set(0, .8 + dist * .42, dist); cam.lookAt(0, .85, 0); cam.updateProjectionMatrix();
    W = Math.max(2.6, Math.min(4.2, t * cam.aspect * dist * .8));
    wL.position.set(-W, 0, 0); wR.position.set(W, 0, 0); wB.position.set(0, 0, -D); wF.position.set(0, 0, D + .3);
    renderer.render(scene, cam);
  }

  /* grab with a spring joint, the way a physics editor's mouse picker works */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(), camDir = new THREE.Vector3();
  const hand = new CANNON.Body({ mass: 0 }); hand.collisionFilterGroup = 0; hand.collisionFilterMask = 0; world.addBody(hand);
  let joint = null, held = null, downAt = 0, downXY = null, playing = true, tidying = 0;
  function setRay(e) { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam); }
  function pick(e) { setRay(e); const h = ray.intersectObjects(toys.map((t) => t.mesh), true)[0]; return h ? { toy: toys[h.object.userData.toy], point: h.point } : null; }
  canvas.addEventListener("pointerdown", (e) => {
    if (!playing || tidying) return;
    const p = pick(e); if (!p) return;
    held = p.toy; downAt = performance.now(); downXY = [e.clientX, e.clientY];
    cam.getWorldDirection(camDir); plane.setFromNormalAndCoplanarPoint(camDir.clone().negate(), p.point);
    hand.position.set(p.point.x, p.point.y, p.point.z);
    const b = held.body, local = new CANNON.Vec3();
    b.pointToLocalFrame(V(p.point.x, p.point.y, p.point.z), local);
    joint = new CANNON.PointToPointConstraint(b, local, hand, V(0, 0, 0), 60); world.addConstraint(joint);
    b.wakeUp(); held.damp = b.angularDamping; b.angularDamping = .6;
    try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
    canvas.classList.add("is-drag"); wake();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!held) { if (e.pointerType === "mouse" && playing) canvas.style.cursor = pick(e) ? "grab" : "default"; return; }
    setRay(e); if (ray.ray.intersectPlane(plane, hit)) hand.position.set(THREE.MathUtils.clamp(hit.x, -W + .3, W - .3), Math.max(.35, Math.min(hit.y, 5.5)), THREE.MathUtils.clamp(hit.z, -D + .3, D));
  });
  function release(e) {
    if (!held) return;
    const b = held.body; world.removeConstraint(joint); joint = null; b.angularDamping = held.damp;
    const tap = performance.now() - downAt < 230 && downXY && Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) < 8;
    if (tap) {
      const m = b.mass;
      b.applyImpulse(V((Math.random() - .5) * 2 * m, 9 * m, (Math.random() - .5) * 1.2 * m), V(b.position.x + (Math.random() - .5) * .25, b.position.y - .1, b.position.z + (Math.random() - .5) * .25));
    }
    held = null; canvas.classList.remove("is-drag");
  }
  canvas.addEventListener("pointerup", release); canvas.addEventListener("pointercancel", release);

  /* tidy up: every toy glides along an arc back to its spot, then physics takes over again */
  const tq = new THREE.Quaternion(), tq2 = new THREE.Quaternion();
  function tidy() {
    if (tidying || !toys.length) return;
    if (held) release({ clientX: 0, clientY: 0 });
    toys.forEach((t, i) => {
      t.from = { p: t.body.position.clone(), q: t.body.quaternion.clone() };
      const q = new CANNON.Quaternion(); q.setFromEuler(t.tidy.r[0], t.tidy.r[1], t.tidy.r[2]); t.toQ = q;
      t.body.type = CANNON.Body.KINEMATIC; t.body.collisionResponse = false; t.body.velocity.setZero(); t.body.angularVelocity.setZero();
      t.delay = i * 70;
    });
    tidying = performance.now(); wake();
  }
  function stepTidy(now) {
    const DUR = 900; let done = true;
    toys.forEach((t) => {
      const k = Math.min(1, Math.max(0, (now - tidying - t.delay) / DUR)); if (k < 1) done = false;
      const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const a = t.from.p, b = t.tidy.p;
      t.body.position.set(a.x + (b[0] - a.x) * e, a.y + (b[1] - a.y) * e + Math.sin(e * Math.PI) * 1.4, a.z + (b[2] - a.z) * e);
      tq.set(t.from.q.x, t.from.q.y, t.from.q.z, t.from.q.w); tq2.set(t.toQ.x, t.toQ.y, t.toQ.z, t.toQ.w); tq.slerp(tq2, e);
      t.body.quaternion.set(tq.x, tq.y, tq.z, tq.w);
    });
    if (done) {
      toys.forEach((t) => { t.body.type = CANNON.Body.DYNAMIC; t.body.collisionResponse = true; t.body.updateMassProperties(); place(t, t.tidy); });
      tidying = 0;
    }
  }

  /* render loop: fixed-step physics at 120 Hz, only while on screen */
  let vis = false, running = false, last = 0;
  function wake() { if (vis && !running) loop(); }
  function loop() {
    running = true; last = performance.now();
    (function f(now) {
      if (!vis) { running = false; return; }
      now = now || performance.now();
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (tidying) stepTidy(now);
      world.step(1 / 120, dt, 6);
      toys.forEach((t) => { t.mesh.position.copy(t.body.position); t.mesh.quaternion.copy(t.body.quaternion); });
      renderer.render(scene, cam);
      requestAnimationFrame(f);
    })();
  }
  new IntersectionObserver((en) => { vis = en[0].isIntersecting; if (vis) wake(); }, { threshold: .05 }).observe(canvas);
  size(); addEventListener("resize", size);
  return {
    add, tidy, size, toys,
    play() {
      playing = true;
      // a friendly hop so it's obvious the toys are alive
      toys.forEach((t, i) => { if (t.kind !== "block") setTimeout(() => { const b = t.body; b.wakeUp(); b.applyImpulse(V(0, 3.2 * b.mass, 0), V(b.position.x, b.position.y, b.position.z)); }, 150 + i * 90); });
      wake();
    }
  };
}

/* ---------- the UNICUS footer: toy blocks that turn together in sync ---------- */
function footerBlocks(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(DPR); renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xfff6e5, 0x6b5a4c, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(3, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 512);
  sun.shadow.camera.left = -6; sun.shadow.camera.right = 6; sun.shadow.camera.top = 4; sun.shadow.camera.bottom = -4; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.ShadowMaterial({ opacity: .35 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  "UNICUS".split("").forEach((ch, i) => {
    const s = 1.05, p = PAL[i % PAL.length];
    const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), Array.from({ length: 6 }, () => new THREE.MeshStandardMaterial({ map: letterTex(ch, p[0], p[1]), roughness: .6 })));
    m.position.set(-3.2 + i * 1.28, s / 2, 0); m.rotation.y = (i - 2.5) * -.07; m.castShadow = true; scene.add(m);
  });
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), dist = Math.max(9 / (2 * t * cam.aspect), 2.2 / t);
    cam.position.set(0, 1.4 + dist * .22, dist); cam.lookAt(0, .55, 0); cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  }
  addEventListener("resize", draw); draw();
  // all six cubes turn together: a quarter-turn flip every few seconds, perfectly in sync
  const cubes = scene.children.filter((o) => o.isMesh && o.geometry.type === "BoxGeometry"), base = cubes.map((c) => c.rotation.y);
  let vis = false, run = false;
  function loop() {
    if (!vis) { run = false; return; } run = true;
    const t = performance.now() / 1000, cyc = 3.2, k = (t % cyc) / cyc, turn = Math.floor(t / cyc);
    const e = k < .45 ? 0 : Math.min(1, (k - .45) / .4), ease = e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
    cubes.forEach((c, i) => { c.rotation.y = base[i] + (turn + ease) * Math.PI / 2; c.position.y = .525 + Math.sin(ease * Math.PI) * .25; });
    renderer.render(scene, cam); requestAnimationFrame(loop);
  }
  new IntersectionObserver((en) => { vis = en[0].isIntersecting; if (vis && !run) loop(); }).observe(canvas);
}

async function init() {
  if (!glOK()) { document.body.classList.add("no-gl"); return; }
  try { await document.fonts.load("700 100px Fredoka"); } catch (e) {}

  const tb = document.getElementById("toybox");
  if (tb) {
    const box = toyBox(tb), s = .78, y0 = s / 2, gap = .012;
    window.UM && (window.UM.toybox = box);
    // tidy layout: a 3-2-1 pyramid of letter blocks at the back, everything else in a neat row in front
    const px = (i, n) => (i - (n - 1) / 2) * (s + gap);
    const pyramid = [[px(0, 3), y0, -.55], [px(1, 3), y0, -.55], [px(2, 3), y0, -.55], [px(0, 2), y0 + s + gap, -.55], [px(1, 2), y0 + s + gap, -.55], [0, y0 + 2 * (s + gap), -.55]];
    const faces = [["B", "B", "A", "A", "A", "A"], ["C", "C", "B", "B", "B", "B"], ["A", "A", "C", "C", "C", "C"], ["2", "2", "1", "1", "1", "1"], ["1", "1", "2", "2", "2", "2"], ["3", "3", "3", "3", "3", "3"]];
    faces.forEach((f, i) => box.add(block(f, i, s), { p: pyramid[i], r: [0, 0, 0] }));
    box.add(ball(.36), { p: [-2.0, .36, .75], r: [0, 0, 0] });
    box.add(duck(), { p: [-1.05, .3, .85], r: [0, -.5, 0] });
    box.add(car(), { p: [0, .3, .9], r: [0, .35, 0] });
    box.add(rings(), { p: [1.05, .5, .8], r: [0, 0, 0] });
    box.add(crayon(COL.red), { p: [1.95, .12, .55], r: [0, .3, Math.PI / 2] });
    box.add(crayon(COL.blue), { p: [1.95, .12, .95], r: [0, .3, Math.PI / 2] });
    const tidyBtn = document.getElementById("toybox-tidy"); if (tidyBtn) tidyBtn.addEventListener("click", () => box.tidy());
    window.addEventListener("toybox:play", () => box.play());
  }
  const fc = document.getElementById("foot-3d"); if (fc) footerBlocks(fc);
}
init().catch((e) => console.warn(e));
