// WonderSnap (browser): snap -> particle burst, fist -> form a model, open hand -> next wonder or EXPLODED VIEW
// (hand openness = how far apart the parts fly), twist = rotate, ✌ = next, ☝ point = pick a part, pinch = pull it
// out, two hands = zoom, snap = dissolve. Plus quiz, voice, cut-away, recording, beating heart / breathing lungs.
// MediaPipe (hands) + WebGL2 (GPU particles via transform feedback) + procedural models.
import { CATALOG, isMachine, buildModel } from './models/catalog.js';
import { ICONS } from './icons.js';
import { Controller } from './logic/controller.js';
import { OPEN, FIST, PEACE, POINT, SHAKA, NONE } from './logic/gestures.js';
import { IDLE, SPHERE, FORMED, DISSOLVE, SIM } from './logic/state.js';
import { Renderer, perspective, mul4, translate4, rotY4, project } from './gl/renderer.js';
import { HandCamera } from './hands.js';
import { hand as synthHand } from './logic/synth.js';
import { rotX, rotY, matMul, matVec, deg } from './lib/vec.js';
import { parseCommand, Voice, speak, Recorder } from './features.js';
import { SECTORS, searchKnowledge, MODEL_METADATA } from './taxonomy/registry.js';
import { ANATOMICAL_SYSTEMS, ANATOMICAL_RECORDS } from './taxonomy/anatomy_registry.js';
import { GLTFImporter } from './importer/gltf.js';
import { MeshRenderer, VIEW_MODES } from './gl/mesh-renderer.js';
import { animationManager } from './animation/manager.js';
import { db } from './storage/db.js';
import { assetManager } from './providers/manager.js';

const qs = new URLSearchParams(location.search);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const HAND_YAW_GAIN = 2.2;     // twisting the hand by 45 deg turns the model ~100 deg
const HAND_PITCH_GAIN = 2.5;   // raising / lowering the hand by 10 % of the frame tilts the model ~14 deg
const DWELL_S = 0.45;          // point at a part this long to select it
const QUIZ_LEN = 5;

const CFG = {
  n: clamp(parseInt(qs.get('n'), 10) || 200000, 5000, 1000000),
  manual: qs.get('manual') === '1',             // tests: deterministic clock, frames only via wonderSnap.advance()
  autostart: qs.get('autostart'),                // 'camera' | 'nocamera'
  start: clamp(parseInt(qs.get('model'), 10) || 0, 0, CATALOG.length - 1),
  dpr: qs.get('dpr') ? parseFloat(qs.get('dpr')) : Math.min(window.devicePixelRatio || 1, 2),
  trails: qs.get('trails') !== '0',
};

const HAND_EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
const POSE_UI = { [OPEN]: ['✋', 'Open hand'], [FIST]: ['✊', 'Fist'], [SHAKA]: ['🤙', 'Hang Loose'], [PEACE]: ['✌', 'Peace'], [POINT]: ['☝', 'Pointing'], other: ['🤚', 'Moving'], [NONE]: ['·', 'No hand'] };
const POSE_COLOR = { [OPEN]: '#66e0ff', [FIST]: '#ffd166', [SHAKA]: '#00f0ff', [PEACE]: '#ff6bd6', [POINT]: '#7dff9b', other: '#e8f1ff', [NONE]: '#e8f1ff' };
const rgbCss = (c, a = 1) => `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${a})`;
const CATEGORIES = [...new Set(CATALOG.map((d) => d.category))];

// ---------------------------------------------------------------- model cache (built in a worker)
class ModelStore {
  constructor(n) {
    this.n = n; this.cache = new Map(); this.pending = new Map(); this.lru = []; this.nextId = 1; this.errors = [];
    try {
      this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e) => this.onResult(e.data);
      this.worker.onerror = (e) => { console.warn('model worker failed, building on the main thread', e); this.worker = null; this.flushSync(); };
    } catch (e) { this.worker = null; }
  }
  get(i) { const m = this.cache.get(i); if (m) this.touch(i); return m || null; }
  touch(i) { this.lru = [i, ...this.lru.filter((k) => k !== i)]; while (this.lru.length > 6) this.cache.delete(this.lru.pop()); }
  request(i) {
    if (this.cache.has(i)) return Promise.resolve(this.cache.get(i));
    if (this.pending.has(i)) return this.pending.get(i).promise;
    let resolve, reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    const job = { id: this.nextId++, promise, resolve, reject };
    this.pending.set(i, job);
    if (this.worker) this.worker.postMessage({ id: job.id, index: i, n: this.n });
    else setTimeout(() => this.buildSync(i), 0);
    return promise;
  }
  buildSync(i) {
    if (!this.pending.has(i)) return;
    try { const m = buildModel(i, this.n); this.onResult({ ...m, index: i }); } catch (e) { this.onResult({ index: i, error: String(e.stack || e) }); }
  }
  flushSync() { for (const i of [...this.pending.keys()]) this.buildSync(i); }
  onResult(d) {
    const job = this.pending.get(d.index);
    this.pending.delete(d.index);
    if (d.error) { this.errors.push(d.error); console.error('model build failed', CATALOG[d.index]?.name, d.error); job?.reject(new Error(d.error)); return; }
    const m = { ...d, def: CATALOG[d.index] };
    this.cache.set(d.index, m); this.touch(d.index);
    job?.resolve(m);
  }
}

// ---------------------------------------------------------------- scripted demo (synthetic hand, no camera needed)
class Demo {
  constructor(app) {
    this.app = app; this.t0 = null; this.segs = []; this.cur = -1;
    const at = { cx: 0.2, cy: 0.55, s: 0.09 };
    const H = (pose) => () => synthHand({ ...at, pose });
    const add = (dur, hand, onStart) => this.segs.push({ dur, hand, onStart });
    const snap = () => { add(0.13, H('snap_pressed')); add(0.3, H('snap_released')); };
    const pick = (i) => () => { app.ctl.state.index = i; app.ctl.state.targetDirty = true; app.store.request(i); };
    if (app.ctl.state.state !== IDLE) { snap(); add(1.5, () => null); }
    for (const name of ['Eiffel Tower', 'Human Brain', 'Human Heart', 'Sports Car']) {
      const i = CATALOG.findIndex((d) => d.name === name);
      add(0.4, () => null, pick(i)); snap(); add(1.4, H('open')); add(3.0, H('fist'));
      if (isMachine(i)) {
        add(2.6, (u) => synthHand({ ...at, pose: 'partial', f: u }));
        add(1.4, H('open'));
        add(3.2, (u) => synthHand({ ...at, pose: 'open', angle: 0.55 * Math.sin(u * Math.PI * 2) }));   // twist to turn it
        add(2.2, (u) => synthHand({ ...at, pose: 'partial', f: 1 - u }));
        add(1.2, H('fist'));
      } else add(1.5, H('fist'));
      snap(); add(1.6, () => null);
    }
  }
  tick(t) {
    if (this.t0 === null) this.t0 = t;
    let el = t - this.t0, i = 0;
    while (i < this.segs.length && el > this.segs[i].dur) { el -= this.segs[i].dur; i++; }
    if (i >= this.segs.length) { this.app.stopDemo(); return; }
    const s = this.segs[i];
    if (i !== this.cur) { this.cur = i; s.onStart?.(); }
    this.app.demoHand = s.hand(clamp(el / s.dur, 0, 1));
  }
}

// ---------------------------------------------------------------- app
class App {
  constructor() {
    const $ = (id) => document.getElementById(id);
    this.$ = $;
    this.canvas = $('gl'); this.overlay = $('overlay'); this.octx = this.overlay.getContext('2d');
    this.video = $('cam');
    this.renderer = new Renderer(this.canvas, CFG.n, { preserve: CFG.manual });
    this.ctl = new Controller(CATALOG.length, isMachine);
    this.ctl.state.index = CFG.start;
    this.store = new ModelStore(CFG.n);
    this.model = null; this.uploaded = -1; this.uploadT = 0;
    this.cam = null; this.camOn = false; this.hasVideo = false;
    this.color = [...CATALOG[CFG.start].color];
    this.explode = 0; this.manualExplode = 0; this.tintMix = 0; this.scale = 1;
    this.spin = 0; this.pitch = 0; this.grab = null; this.handRotate = true; this.handRotating = false;
    this.dragYaw = 0; this.autoRotate = true; this.labelsOn = true; this.trails = CFG.trails;
    this.userRotated = false;
    this.zoom = 1; this.zoomTarget = 1; this.zoomGrab = null;
    this.modelPosX = 0; this.modelPosY = 0; this.modelPosTargetX = 0; this.modelPosTargetY = 0; this.fistGrab = null;
    this.rotationSensitivity = 2.2; this.tiltSensitivity = 2.5; this.twistSensitivity = 2.2;
    this.zoomSensitivity = 1.8; this.positionSensitivity = 1.5;
    this.zoomMin = 0.5; this.zoomMax = 2.6; this.zoomDeadZone = 0.015;
    this.lastTwoFingerZoomDist = null;
    // Dynamic Holographic Effects (Original Colours)
    this.selColor = [1.0, 0.68, 0.12]; // Radiant gold / orange component highlight
    this.scanActive = false;
    this.wasPinched = false;
    this.scanPos = -1.6;
    this.scanSpeed = 0.9;
    this.scanWidth = 0.08;
    this.scanTrail = 0.35;
    this.pulseRadius = 0.0;
    this.pulseIntensity = 0.0;
    this.pulseSpeed = 2.5;
    this.energyLevel = 0.0;
    this.breathAmt = 0.14;
    this.wasFormed = false;
    // Zoom In/Out Locking
    this.zoomInLocked = false;        // Once zoomed in, cannot zoom in further until zoomed out
    this.zoomLocked = false;          // Complete zoom lock option (freezes zoom in/out)
    this.pulse = 1; this.flow = 0; this.expHist = []; this.wasBusy = false;
    this.sel = -1; this.pulled = false; this.pullAmt = 0; this.hover = { li: -1, t0: 0 }; this.anchors = []; this.pointer = null; this.lostT = 0;
    this.quiz = null;
    this.cut = { on: false, x: 0.35, target: 0.35 };
    this.voice = new Voice((text) => this.voiceCommand(text)); this.voiceOn = false; this.spoken = []; this.lastHeard = '';
    this.recorder = new Recorder(this.canvas, this.overlay); this.lastRecording = null;
    this.meshRenderer = new MeshRenderer(this.renderer.gl);
    this.viewMode = VIEW_MODES.HYBRID;
    this.animationManager = animationManager;
    this.searchQuery = '';
    this.isolatedPart = -1;
    this.t = 0; this.last = null; this.frames = 0; this.fps = 0; this._fpsN = 0; this._fpsT = 0;
    this.handSource = null; this.handSource2 = null; this.lastSynthT = -1; this.demo = null; this.demoHand = undefined;
    this.autoFormAt = null; this.hudTick = 0; this.lastIndexShown = -1; this.sliderActive = false;
    this.activeCat = CATALOG[CFG.start].category;
    this.gain = clamp(0.22 * Math.sqrt(250000 / CFG.n), 0.15, 0.6);
    this.resize();
    addEventListener('resize', () => this.resize());
    this.buildUI();
    this.bindInput();
    this.store.request(CFG.start).then(() => this.prefetch());
  }

  prefetch() { this.store.request((this.ctl.state.index + 1) % CATALOG.length); }

  resize() {
    const w = innerWidth, h = innerHeight, dpr = CFG.dpr;
    for (const c of [this.canvas, this.overlay]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const aspect = w / h, wide = aspect > 1.25 && w > 820;
    this.offX = wide ? 0.9 * Math.min(1.15, aspect / 1.78) : 0;       // the model sits in the right third (like the demo)
    this.offY = wide ? 0 : 0.22;
    this.dist = Math.max(3.4, 1.25 / (Math.tan((20 * Math.PI) / 180) * aspect));
    this.proj = perspective(40, aspect, 0.05, 30);
    this.projView = mul4(this.proj, translate4(this.offX, this.offY, -this.dist));
  }

  // ------------------------------------------------------------ frame
  frame(t) {
    const dt = this.last === null ? 1 / 60 : clamp(t - this.last, 0, 1 / 30);   // clamp dt: spring physics stays stable on hitches
    this.last = t; this.t = t;
    const ctl = this.ctl, st = ctl.state;

    // 1. hand input — real camera (up to 2 hands), else synthetic streams (tests / demo) at camera rate (30 Hz)
    ctl.aspect = this.cam?.running && this.video.videoWidth ? this.video.videoWidth / this.video.videoHeight : 1;
    if (this.cam?.running) {
      const hands = this.cam.poll();
      if (hands !== undefined) ctl.onHands(hands, t);
      if (this.cam.newFrame) { this.renderer.uploadVideo(this.video); this.cam.newFrame = false; this.hasVideo = true; }
    }
    if (this.demo) this.demo.tick(t);
    const src = this.demo ? () => this.demoHand ?? null : this.handSource;
    if (src && t - this.lastSynthT >= 1 / 30 - 1e-6) {
      this.lastSynthT = t;
      ctl.onHands([src(t), this.handSource2?.(t)].filter(Boolean), t);
    }
    if (this.autoFormAt !== null && t >= this.autoFormAt) { this.autoFormAt = null; if (st.state === SPHERE) ctl.keyPose(FIST, t); }
    ctl.tick(t);

    // 2. make sure the current model is on the GPU (built in the worker)
    if (st.targetDirty) {
      const m = this.store.get(st.index);
      if (m) {
        this.renderer.setModel(m); this.model = m; this.uploaded = st.index; this.uploadT = t; st.targetDirty = false;
        if (m.meshData) this.meshRenderer.setMesh(m.meshData);
        else this.meshRenderer.currentMesh = null;
        this.manualExplode = this.quiz ? 1 : 0; this.sel = -1; this.pulled = false; this.prefetch();
      } else this.store.request(st.index);
    }
    const ready = this.uploaded === st.index && !st.targetDirty;
    const machine = ready && isMachine(st.index);
    const isShaka = ctl.handVisible(t) && (ctl.pose === SHAKA || ctl.rawPose === SHAKA);
    if (isShaka && st.state !== FORMED) {
      if (st.state === IDLE || st.state === DISSOLVE) {
        st.kick = true;
      }
      st.go(FORMED, t);
      st.fadeIn = false;
      st.emit('form');
    }
    const formed = st.state === FORMED && ready;
    let mode = st.simMode(), formT = st.formT(t);
    if (st.state === FORMED && !ready) mode = SIM.sphere;                 // hold the swirl until the model is uploaded
    if (formed) formT = t - Math.max(st.tState, this.uploadT);
    const vis = ctl.handVisible(t);
    const pointing = vis && (ctl.pose === POINT || ctl.rawPose === POINT);
    const busyHand = pointing || ctl.pinch;                               // pointing / pinching must not move or explode the model
    const twoHands = vis && ctl.secondVisible(t) && formed;
    const isFistAdj = formed && vis && !!ctl.landmarks && !this.cut.on && (ctl.gestureState === 'FIST_ADJUSTMENT' || (ctl.pose === FIST && formed));

    // If Hang Loose is actively held while model is exploded, assemble/contract parts back to formed
    if (isShaka && formed && this.manualExplode > 0 && !this.zoomLocked) {
      this.manualExplode = Math.max(0, this.manualExplode - 0.08);
    }

    // 3. exploded view: hand openness when a hand is visible, else slider / keys / wheel / voice / quiz
    let target = 0;
    if (formed && machine) {
      if (this.zoomLocked) {
        // Model view is locked: strictly preserve current expansion level.
        // Pinching, clicking, or hand movement must NEVER assemble or change explode!
        target = this.manualExplode;
      } else {
        const isFist = (ctl.pose === FIST || ctl.rawPose === FIST);
        const isActivelyPinching = !isFist && (busyHand || ctl.pinch || (ctl.pinchDist !== null && ctl.pinchDist < 0.25) || (ctl.pose === POINT || ctl.rawPose === POINT));

        if (isFist && ctl.openness < 0.25) {
          // Closed fist explicitly contracts / assembles the model
          target = 0;
          this.manualExplode = 0;
        } else if (isActivelyPinching) {
          // While actively pinching or pointing to inspect a part, preserve the current exploded state
          target = this.manualExplode;
        } else if (vis && ctl.landmarks && !twoHands) {
          // Palm and open hand directly expand and explode the model parts outward
          target = smooth(0.12, 0.85, ctl.openness);
          this.manualExplode = target;
        } else {
          target = this.manualExplode;
        }
      }
      this.expHist.push([t, target]);
      while (this.expHist[0][0] < t - 0.5) this.expHist.shift();
      if (busyHand && !this.wasBusy) {
        this.manualExplode = Math.max(this.manualExplode, ...this.expHist.map((h) => h[1]));
        target = this.manualExplode;
      }
    } else this.expHist = [];
    this.wasBusy = busyHand;
    this.explode += (target - this.explode) * (1 - Math.exp(-dt * 7));
    if (Math.abs(this.explode - target) < 1e-4) this.explode = target;

    // 4. fist adjustment: controlled model positioning while fist mode is active
    if (isFistAdj) {
      if (!this.fistGrab) {
        this.fistGrab = { x: ctl.handX, y: ctl.handY, posX: this.modelPosTargetX, posY: this.modelPosTargetY };
      }
      const dx = (ctl.handX - this.fistGrab.x) * this.positionSensitivity;
      const dy = -(ctl.handY - this.fistGrab.y) * this.positionSensitivity;
      this.modelPosTargetX = clamp(this.fistGrab.posX + dx, -2.0, 2.0);
      this.modelPosTargetY = clamp(this.fistGrab.posY + dy, -1.5, 1.5);
    } else {
      this.fistGrab = null;
    }
    this.modelPosX += (this.modelPosTargetX - this.modelPosX) * (1 - Math.exp(-dt * 8));
    this.modelPosY += (this.modelPosTargetY - this.modelPosY) * (1 - Math.exp(-dt * 8));

    // 5. zoom: strictly controlled by two hands (move apart to zoom in, together to zoom out)
    if (this.zoomLocked) {
      this.zoomGrab = null;
    } else if (twoHands) {
      const a = ctl.landmarks[9], b = ctl.second[9], spread = Math.hypot((a[0] - b[0]) * ctl.aspect, a[1] - b[1]);
      if (!this.zoomGrab) this.zoomGrab = { spread: Math.max(spread, 0.02), zoom: this.zoomTarget };
      this.zoomTarget = clamp((this.zoomGrab.zoom * spread) / this.zoomGrab.spread, this.zoomMin, this.zoomMax);
    } else {
      this.zoomGrab = null;
    }
    this.zoom += (this.zoomTarget - this.zoom) * (1 - Math.exp(-dt * 8));

    // 6. rotation: open hand and active gestures control rotation, tilt and wrist twist; fist also controls model positioning
    const def = CATALOG[st.index];
    const isZoomedIn = this.zoom > 1.15;
    const isRotationLocked = this.zoomLocked || isZoomedIn;
    const handRot = !isRotationLocked && this.handRotate && formed && vis && !!ctl.landmarks && !busyHand && !twoHands;
    if (handRot) {
      this.userRotated = true;
      if (!this.grab) this.grab = { roll: ctl.roll, x: ctl.handX, y: ctl.handY, spin: this.spin, pitch: this.pitch };
      const deltaRoll = wrapPi(ctl.roll - this.grab.roll) * this.twistSensitivity;
      const deltaX = (ctl.handX - this.grab.x) * this.rotationSensitivity;
      const deltaY = this.tiltSensitivity * (ctl.handY - this.grab.y);
      const yaw = this.grab.spin + deltaX + deltaRoll;
      const pitch = clamp(this.grab.pitch + deltaY, -0.75, 0.75);
      const kr = 1 - Math.exp(-dt * 16);
      this.spin += (yaw - this.spin) * kr; this.pitch += (pitch - this.pitch) * kr;
    } else {
      this.grab = null;
      if (!isRotationLocked && !(vis && (busyHand || twoHands))) {
        if (this.autoRotate && this.sel < 0) this.spin += dt * 0.35 * (1 - this.explode);
        // Rotation persistence: preserve pitch and yaw when hand released (do not decay or snap)
      }
    }
    this.handRotating = handRot;
    const rot = matMul(rotX(deg(def.tilt || 0) + this.pitch), rotY(this.spin + this.dragYaw));

    // 7. life: the heart beats (lub-dub), the lungs breathe; light pulses flow through them
    const life = formed ? smooth(0.5, 1.5, formT) : 0;
    let pulse = 1, flow = 0;
    if (def.pulse) {
      const p = ((t * def.pulse.bpm) / 60) % 1, g = (x) => Math.exp(-((x / 0.065) ** 2));
      pulse = 1 - def.pulse.amp * (g(p) + g(p - 1) + 0.6 * g(p - 0.3)); flow = 1;
    } else if (def.breath) {
      pulse = 1 + def.breath.amp * 0.5 * (1 - Math.cos((2 * Math.PI * t) / def.breath.period)); flow = 0.6;
    }
    this.pulse = 1 + (pulse - 1) * life; this.flow = flow * life;
    this.animationState = this.animationManager.update(dt, def.name);

    const m = ready ? this.model : null;
    this.scale = m ? 1 + (m.fitScale - 1) * this.explode : 1;
    const scale = this.scale * this.pulse;
    const exCenter = m ? m.exCenter : [0, 0, 0];
    // model transforms: composite position, explode offset, and persistent zoom
    this.projView = mul4(this.proj, translate4(this.offX * (1 - 0.45 * this.explode) + this.modelPosX, this.offY + this.modelPosY, -this.dist / this.zoom));

    // 8. parts: screen anchors, point-to-pick (dwell), pinch-to-select, quiz, cut-away plane
    this.computeAnchors(formed && m && m.labels?.length > 0, rot, exCenter, scale);
    this.updatePicking(t, pointing, formed);
    this.pullAmt += ((this.pulled && this.sel >= 0 ? 1 : 0) - this.pullAmt) * (1 - Math.exp(-dt * 6));
    this.updateQuiz(t, formed && machine && m);
    if (this.cut.on) {
      if (vis && !busyHand && ctl.landmarks) {
        const c0 = project(this.projView, [0, 0, 0]), rr = this.globeRadiusPx();
        const px = this.toScreen([ctl.handX, ctl.handY])[0], cx = (c0[0] * 0.5 + 0.5) * this.overlay.width;
        this.cut.target = clamp((px - cx) / rr, -1.25, 1.25);
      }
      this.cut.x += (this.cut.target - this.cut.x) * (1 - Math.exp(-dt * 10));
    }

    const kick = st.consumeKick() ? 1 : 0;                                // one-frame impulse, read exactly once
    const sel = this.sel >= 0 && formed ? this.sel : -100;
    this.renderer.step({ dt, time: t, mode, formT, kick, rot, sphereR: 0.85, explode: this.explode, scale, exCenter, sel, pull: [0, 0, 0.5 * this.pullAmt] });

    // 8. colour morph + per-part colours once a machine has formed
    const k = 1 - Math.exp(-dt * 4);
    for (let i = 0; i < 3; i++) this.color[i] += (def.color[i] - this.color[i]) * k;
    const tintT = machine && st.state === FORMED ? smooth(0.2, 1.4, formT) : 0;
    this.tintMix += (tintT - this.tintMix) * (1 - Math.exp(-dt * 5));
    const alpha = st.alpha(t);

    // 9. Real-time Iron Man Holographic Animation Updates
    if (formed && !this.wasFormed) {
      this.triggerPulse(1.8);
    }
    this.wasFormed = formed;

    if (this.scanActive) {
      this.scanPos += dt * this.scanSpeed;
      if (this.scanPos > 1.6) this.scanPos = -1.6;
    }
    if (this.pulseIntensity > 0.01) {
      this.pulseRadius += dt * this.pulseSpeed;
      this.pulseIntensity *= Math.exp(-dt * 2.2);
      if (this.pulseIntensity < 0.01) { this.pulseIntensity = 0; this.pulseRadius = 0; }
    }
    this.energyLevel *= Math.exp(-dt * 3.0);

    if (formed && ready && this.meshRenderer.currentMesh) {
      this.meshRenderer.render({
        projView: this.projView,
        modelMatrix: null,
        normalMatrix: rot,
        explode: this.explode,
        scale,
        exCenter,
        sel,
        pull: [0, 0, 0.5 * this.pullAmt],
        cutOn: this.cut.on && formed,
        cut: this.cut.x,
        selColor: this.selColor
      });
    }

    this.renderer.draw({
      projView: this.projView, globeMvp: mul4(this.projView, rotY4(0.1 * t)), color: this.color, tintMix: this.tintMix,
      alpha, trails: this.trails, trailLen: 0.06, pointPx: this.canvas.height * 0.012 * Math.sqrt(this.zoom), gain: this.gain,
      video: { has: false, dim: 0 }, sel, cutOn: this.cut.on && formed, cut: this.cut.x, flow: this.flow, time: t,
      selColor: this.selColor,
      scanActive: this.scanActive && formed, scanPos: this.scanPos, scanWidth: this.scanWidth, scanTrail: this.scanTrail,
      pulseRadius: this.pulseRadius, pulseWidth: 0.15, pulseIntensity: this.pulseIntensity,
      energyLevel: this.energyLevel, breathAmt: this.breathAmt,
    });
    this.drawOverlay(t, machine, formT, pointing);
    this.recorder.frame();
    this.frames++; this._fpsN++;
    if (t - this._fpsT >= 1) { this.fps = this._fpsN / (t - this._fpsT); this._fpsN = 0; this._fpsT = t; }
    if (++this.hudTick % 3 === 0 || CFG.manual) this.updateHud(t, formT);
  }

  // ------------------------------------------------------------ parts: anchors, picking, pulling
  globeRadiusPx() { const P = this.projView, c0 = project(P, [0, 0, 0]); return Math.abs((project(P, [0, 1, 0])[1] - c0[1]) * 0.5 * this.overlay.height); }
  computeAnchors(on, rot, exCenter, scale) {
    this.anchors = [];
    if (!on) return;
    const W = this.overlay.width, H = this.overlay.height, P = this.projView;
    this.model.labels.forEach((L, li) => {
      const s0 = clamp((this.explode - L.stage) / Math.max(1 - L.stage, 1e-3), 0, 1), s = s0 * s0 * (3 - 2 * s0);
      const q = [0, 1, 2].map((i) => (L.centroid[i] + L.offset[i] * s - exCenter[i] * this.explode) * scale);
      const w = matVec(rot, q);
      if (li === this.sel) w[2] += 0.5 * this.pullAmt;
      const [nx, ny] = project(P, w);
      this.anchors.push({ li, L, px: (nx * 0.5 + 0.5) * W, py: (0.5 - ny * 0.5) * H });
    });
  }
  nearestAnchor(x, y, maxPx) {
    let best = -1, bd = maxPx;
    for (const a of this.anchors) { const d = Math.hypot(a.px - x, a.py - y); if (d < bd) { bd = d; best = a.li; } }
    return best;
  }
  updatePicking(t, pointing, active) {
    const ctl = this.ctl, dpr = CFG.dpr;
    this.pointer = null;
    if (!active) { this.hover = { li: -1, t0: t }; return; }
    if (pointing && ctl.landmarks) {
      const [x, y] = this.toScreen(ctl.landmarks[8]);
      const li = this.nearestAnchor(x, y, 120 * dpr);
      if (li !== this.hover.li) this.hover = { li, t0: t };
      const prog = li >= 0 ? clamp((t - this.hover.t0) / DWELL_S, 0, 1) : 0;
      this.pointer = { x, y, li, prog };
      if (li >= 0 && prog >= 1 && li !== this.sel) this.selectPart(li, 'point');
      if (li >= 0) this.lostT = t;
    } else this.hover = { li: -1, t0: t };

    // Pinch: Intelligent component selection, glow highlight & information card
    if ((ctl.pinchStart || (ctl.pinch && this.sel < 0)) && ctl.landmarks) {
      ctl.pinchStart = false;
      const pinchPt = ctl.pinchPoint || [(ctl.landmarks[4][0] + ctl.landmarks[8][0]) / 2, (ctl.landmarks[4][1] + ctl.landmarks[8][1]) / 2];
      const [px, py] = this.toScreen(pinchPt);
      let li = this.nearestAnchor(px, py, 160 * dpr);
      if (this.sel >= 0) {
        // A part is already selected:
        // If pinch is directly on a different anchor, select that part; otherwise toggle pull-out
        if (li >= 0 && li !== this.sel) {
          this.selectPart(li, 'pinch');
          this.wasPinched = true;
        } else {
          this.pulled = !this.pulled;
          this.toast(this.pulled ? `🤏 Pulled out: ${this.model.labels[this.sel].label}` : '🤏 Put back');
        }
      } else {
        // No part selected yet: select nearest anchor
        if (li < 0 && this.anchors.length > 0) {
          let best = -1, bd = Infinity;
          for (const a of this.anchors) {
            const d = Math.hypot(a.px - px, a.py - py);
            if (d < bd) { bd = d; best = a.li; }
          }
          li = best;
        }
        if (li >= 0) {
          this.selectPart(li, 'pinch');
          this.wasPinched = true;
        }
      }
    }

    // Pinch-out gesture: when a part is isolated/selected, spreading thumb & index apart restores full model view
    if (this.sel >= 0 && ctl.landmarks) {
      if (ctl.pinch) {
        this.wasPinched = true;
      } else if (this.wasPinched) {
        const pDist = ctl.pinchDist ?? (Math.hypot(ctl.landmarks[4][0] - ctl.landmarks[8][0], ctl.landmarks[4][1] - ctl.landmarks[8][1]) / Math.max(Math.hypot(ctl.landmarks[0][0] - ctl.landmarks[9][0], ctl.landmarks[0][1] - ctl.landmarks[9][1]), 1e-4));
        if (pDist > 0.42 || ctl.openness > 0.5) {
          this.deselect();
          this.toast('🌐 Restored all parts to visible');
          this.wasPinched = false;
        }
      }
    }
  }
  selectPart(li, source = 'click') {
    if (!this.model || !this.model.labels[li]) return;
    if (this.quiz && !this.quiz.done && this.quiz.phase === 'ask') { this.answerQuiz(li); return; }
    this.sel = li; this.pulled = false;
    const L = this.model.labels[li];
    this.say(`${L.label}. ${L.info}.`);
    this.toast(`🤏 ${L.label} — ${L.info}`);
  }
  deselect() { this.sel = -1; this.pulled = false; this.isolatedPart = -1; this.wasPinched = false; }
  say(text) { this.spoken.push(text); if (this.voiceOn) speak(text); }

  // ------------------------------------------------------------ quiz: "find the hippocampus"
  startQuiz() {
    const st = this.ctl.state;
    if (!isMachine(st.index)) this.selectModel(CATALOG.findIndex((d) => d.name === 'Human Brain'));
    else if (st.state !== FORMED) this.selectModel(st.index);
    this.quiz = { pending: true, total: QUIZ_LEN, asked: 0, score: 0, target: -1, phase: 'wait', nextAt: 0, done: false, feedback: '', seed: this.frames };
    this.manualExplode = 1;
    this.toast('🎓 Quiz: point at the part I name');
  }
  stopQuiz() { this.quiz = null; this.deselect(); }
  updateQuiz(t, ready) {
    const q = this.quiz;
    if (!q || !ready) return;
    if (q.pending) {
      q.pending = false;
      const n = this.model.labels.length, order = [...Array(n).keys()];
      let s = (q.seed * 2654435761) >>> 0;
      for (let i = n - 1; i > 0; i--) { s = (s * 1664525 + 1013904223) >>> 0; const j = s % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
      q.order = order; this.manualExplode = 1; this.nextQuestion();
    }
    if (q.phase === 'feedback' && t >= q.nextAt) this.nextQuestion();
    if (q.done && t >= q.nextAt + 4) this.stopQuiz();
  }
  nextQuestion() {
    const q = this.quiz;
    this.deselect();
    if (q.asked >= q.total) {
      q.done = true; q.phase = 'done'; q.nextAt = this.t;
      q.feedback = `🏆 Score ${q.score} / ${q.total}`;
      this.say(`Quiz finished. You scored ${q.score} out of ${q.total}.`);
      return;
    }
    q.target = q.order[q.asked % q.order.length]; q.asked++; q.phase = 'ask'; q.feedback = '';
    this.say(`Find the ${this.model.labels[q.target].label}`);
  }
  answerQuiz(li) {
    const q = this.quiz, L = this.model.labels;
    const ok = li === q.target;
    if (ok) q.score++;
    q.phase = 'feedback'; q.nextAt = this.t + 1.8;
    q.feedback = ok ? `✅ Correct! ${L[li].label}: ${L[li].info}` : `❌ That's the ${L[li].label}. Here is the ${L[q.target].label}.`;
    this.sel = q.target;                                                // reveal the right answer
    this.say(ok ? `Correct! ${L[li].info}` : `No, that's the ${L[li].label}.`);
  }

  // ------------------------------------------------------------ voice
  voiceCommand(text) {
    this.lastHeard = text;
    const acts = parseCommand(text, CATALOG, this.model && isMachine(this.uploaded) && this.uploaded === this.ctl.state.index ? this.model.labels : []);
    const st = this.ctl.state, done = [];
    for (const a of acts) {
      if (a.type === 'model') { this.selectModel(CATALOG.findIndex((d) => d.name === a.name)); done.push(a.name); }
      else if (a.type === 'part') { this.selectPart(a.index, 'voice'); done.push(this.model.labels[a.index].label); }
      else if (a.type === 'explode') { this.manualExplode = 1; done.push('explode'); }
      else if (a.type === 'assemble') { this.manualExplode = 0; done.push('assemble'); }
      else if (a.type === 'next') { this.selectModel(st.index + 1); done.push('next'); }
      else if (a.type === 'prev') { this.selectModel(st.index - 1); done.push('previous'); }
      else if (a.type === 'snap') { if (st.state === IDLE) this.ctl.keySnap(this.t); done.push('snap'); }
      else if (a.type === 'dissolve') { if (st.state !== IDLE) this.ctl.keySnap(this.t); done.push('dissolve'); }
      else if (a.type === 'quiz') { this.startQuiz(); done.push('quiz'); }
      else if (a.type === 'stopQuiz') { this.stopQuiz(); done.push('stop quiz'); }
      else if (a.type === 'cut') { this.toggleCut(); done.push('cut'); }
      else if (a.type === 'zoomIn') { this.zoomTarget = clamp(this.zoomTarget * 1.3, 0.5, 2.6); done.push('zoom in'); }
      else if (a.type === 'zoomOut') { this.zoomTarget = clamp(this.zoomTarget / 1.3, 0.5, 2.6); done.push('zoom out'); }
      else if (a.type === 'rotate') { this.toggle('autoRotate', 'bRotate'); done.push('rotate'); }
      else if (a.type === 'record') { this.toggleRecord(); done.push('record'); }
      else if (a.type === 'describe') {
        const L = this.sel >= 0 && this.model?.labels[this.sel];
        this.say(L ? `${L.label}. ${L.info}.` : `${CATALOG[st.index].name}. ${CATALOG[st.index].fact || ''}`); done.push('describe');
      }
    }
    this.toast(`🎤 “${text}”${done.length ? ' → ' + done.join(', ') : ' (not understood)'}`);
    return done;
  }
  toggleVoice() {
    if (this.voiceOn) { this.voice.stop(); this.voiceOn = false; this.toast('🎤 Voice off'); }
    else {
      this.voiceOn = true;
      const ok = this.voice.start();
      this.toast(ok ? '🎤 Listening: say “show me the heart”, “explode”, “next”, “quiz”…' : '🎤 Speech recognition is not available here: parts are still read aloud');
    }
    this.$('bVoice').classList.toggle('on', this.voiceOn);
  }

  triggerPulse(intensity = 1.6) {
    this.pulseRadius = 0.05;
    this.pulseIntensity = intensity;
    this.energyLevel = 0.9;
  }
  toggleZoomLock() {
    this.zoomLocked = !this.zoomLocked;
    if (this.zoomLocked) {
      this.manualExplode = this.explode;
      this.zoomTarget = this.zoom;
    }
    const b = this.$('bLock');
    if (b) {
      b.innerHTML = this.zoomLocked ? ICONS.lock : ICONS.unlock;
      b.classList.toggle('on', this.zoomLocked);
    }
    const pill = this.$('bZoomLock');
    if (pill) {
      pill.innerHTML = `${this.zoomLocked ? ICONS.lock : ICONS.unlock} <span>${this.zoomLocked ? 'Locked' : 'Unlocked'}</span>`;
      pill.classList.toggle('locked', this.zoomLocked);
    }
    this.toast(this.zoomLocked ? '🔒 View Locked: No rotation, no zoom, expansion locked' : '🔓 View Unlocked: Free rotation & zoom');
  }
  toggleScan() {
    this.scanActive = !this.scanActive;
    this.toast(`📡 Particle Scanning ${this.scanActive ? 'on' : 'off'}`);
    this.$('bScan')?.classList.toggle('on', this.scanActive);
  }

  // ------------------------------------------------------------ cut-away + recording
  toggleCut() { this.cut.on = !this.cut.on; this.$('bCut').classList.toggle('on', this.cut.on); this.toast(this.cut.on ? '✂ Cut-away: move your hand (or the mouse) left / right' : '✂ Cut-away off'); }
  async toggleRecord() {
    if (!Recorder.supported()) { this.toast('Recording is not supported in this browser'); return; }
    if (!this.recorder.on) { this.recorder.start(); this.$('bRec').classList.add('on'); this.toast('⏺ Recording…'); return; }
    const blob = await this.recorder.stop();
    this.$('bRec').classList.remove('on');
    if (!blob) return;
    this.lastRecording = { size: blob.size, type: blob.type };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `wondersnap-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.webm`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    this.toast(`💾 Saved ${(blob.size / 1e6).toFixed(1)} MB video`);
  }

  // ------------------------------------------------------------ overlay: hands, pointer, labels
  videoAspect() { return this.hasVideo && this.camOn && this.video.videoWidth ? this.video.videoWidth / this.video.videoHeight : 16 / 9; }
  toScreen([x, y]) {
    const W = this.overlay.width, H = this.overlay.height, va = this.videoAspect();
    if (va > W / H) { const dw = H * va; return [(x - 0.5) * dw + W / 2, y * H]; }
    const dh = W / va; return [x * W, (y - 0.5) * dh + H / 2];
  }
  toNorm([px, py]) {
    const W = this.overlay.width, H = this.overlay.height, va = this.videoAspect();
    if (va > W / H) { const dw = H * va; return [(px - W / 2) / dw + 0.5, py / H]; }
    const dh = W / va; return [px / W, (py - H / 2) / dh + 0.5];
  }
  drawHand(g, lm, col, dpr) {
    // Camera feed, hand skeleton and landmark dots remain invisible
    return [];
  }
  drawOverlay(t, machine, formT, pointing) {
    const g = this.octx, W = this.overlay.width, H = this.overlay.height, dpr = CFG.dpr, ctl = this.ctl;
    g.clearRect(0, 0, W, H);

    // High-tech holographic selection HUD on the selected component anchor
    if (this.sel >= 0) {
      const a = this.anchors.find((q) => q.li === this.sel);
      if (a) {
        const pulse = 1 + 0.22 * Math.sin(t * 6.5);
        const col = rgbCss(a.L.color);
        g.save();
        g.shadowColor = col;
        g.shadowBlur = 20 * dpr * pulse;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5 * dpr;

        // Concentric pulse rings
        g.beginPath();
        g.arc(a.px, a.py, 13 * dpr * pulse, 0, Math.PI * 2);
        g.stroke();

        g.strokeStyle = col;
        g.lineWidth = 1.5 * dpr;
        g.beginPath();
        g.arc(a.px, a.py, 22 * dpr * pulse, 0, Math.PI * 2);
        g.stroke();

        // 4 targeting bracket corner ticks
        const br = 28 * dpr;
        const tick = 6 * dpr;
        g.lineWidth = 2 * dpr;
        g.strokeStyle = '#66e0ff';
        // top-left
        g.beginPath(); g.moveTo(a.px - br, a.py - br + tick); g.lineTo(a.px - br, a.py - br); g.lineTo(a.px - br + tick, a.py - br); g.stroke();
        // top-right
        g.beginPath(); g.moveTo(a.px + br - tick, a.py - br); g.lineTo(a.px + br, a.py - br); g.lineTo(a.px + br, a.py - br + tick); g.stroke();
        // bottom-left
        g.beginPath(); g.moveTo(a.px - br, a.py + br - tick); g.lineTo(a.px - br, a.py + br); g.lineTo(a.px - br + tick, a.py + br); g.stroke();
        // bottom-right
        g.beginPath(); g.moveTo(a.px + br - tick, a.py + br); g.lineTo(a.px + br, a.py + br); g.lineTo(a.px + br, a.py + br - tick); g.stroke();

        // Floating holographic label
        const statusText = this.pulled ? '🤏 EXTRACTED' : '🎯 TARGET';
        g.fillStyle = '#66e0ff';
        g.font = `700 ${10 * dpr}px ui-sans-serif, system-ui, sans-serif`;
        g.textAlign = 'left';
        g.fillText(statusText, a.px + br + 8 * dpr, a.py - 4 * dpr);
        g.fillStyle = '#ffffff';
        g.font = `600 ${12 * dpr}px ui-sans-serif, system-ui, sans-serif`;
        g.fillText(a.L.label, a.px + br + 8 * dpr, a.py + 10 * dpr);

        g.restore();
      }
    }
    if (this.pointer && this.pointer.li >= 0) {                         // dwell ring at target part anchor
      const { li, prog } = this.pointer;
      const a = this.anchors.find((q) => q.li === li);
      if (a) {
        g.strokeStyle = '#7dff9b'; g.lineWidth = 3 * dpr; g.globalAlpha = 0.9;
        g.beginPath(); g.arc(a.px, a.py, 16 * dpr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog); g.stroke();
        g.globalAlpha = 1;
      }
    }
    if (this.cut.on && ctl.state.state === FORMED) {                    // cut plane marker
      const c0 = project(this.projView, [0, 0, 0]), rr = this.globeRadiusPx();
      const x = (c0[0] * 0.5 + 0.5) * W + this.cut.x * rr, cy = (0.5 - c0[1] * 0.5) * H;
      g.strokeStyle = '#ffffff'; g.globalAlpha = 0.5; g.setLineDash([8 * dpr, 6 * dpr]); g.lineWidth = 1.5 * dpr;
      g.beginPath(); g.moveTo(x, cy - rr * 1.1); g.lineTo(x, cy + rr * 1.1); g.stroke(); g.setLineDash([]);
      g.globalAlpha = 0.9; g.fillStyle = '#fff'; g.font = `600 ${12 * dpr}px ui-sans-serif, system-ui, sans-serif`; g.textAlign = 'center';
      g.fillText('✂ cross-section', x, cy - rr * 1.1 - 8 * dpr); g.globalAlpha = 1;
    }
    if (!this.anchors.length) return;
    const showAll = this.labelsOn && this.explode > 0.15;
    const items = this.anchors.filter((a) => showAll || a.li === this.sel);
    if (!items.length) return;
    const alpha = showAll ? smooth(0.15, 0.45, this.explode) * smooth(0.6, 1.4, formT) : 1;
    const c0 = project(this.projView, [0, 0, 0]), cx = (c0[0] * 0.5 + 0.5) * W, rr = this.globeRadiusPx();
    // balance the two label columns: split at the median screen x (not the model centre), so neither side overflows
    [...items].sort((p, q) => p.px - q.px).forEach((it, i, arr) => { it.side = arr.length === 1 ? (it.px >= cx ? 1 : -1) : i < Math.floor(arr.length / 2) ? -1 : 1; });
    const big = `600 ${12 * dpr}px ui-sans-serif, system-ui, "Segoe UI", sans-serif`, small = `400 ${10.5 * dpr}px ui-sans-serif, system-ui, "Segoe UI", sans-serif`;
    g.textBaseline = 'middle';
    const card = this.$('partCard'), cardBottom = card.hidden ? 0 : (card.getBoundingClientRect().bottom + 14) * dpr;
    for (const side of [-1, 1]) {
      const col = items.filter((it) => it.side === side).sort((p, q) => p.py - q.py);
      const gap = 31 * dpr, top = side > 0 ? Math.max(110 * dpr, cardBottom) : 110 * dpr;   // keep clear of the part card
      col.forEach((it, i) => { it.ly = Math.max(it.py, i ? col[i - 1].ly + gap : top); });
      const over = col.length ? col[col.length - 1].ly - (H - 130 * dpr) : 0;
      if (over > 0) col.forEach((it) => { it.ly -= over; });
      for (const it of col) {
        const L = it.L, selected = it.li === this.sel, info = L.info;
        g.font = big; let tw = g.measureText(L.label).width;
        if (info) { g.font = small; tw = Math.max(tw, g.measureText(info).width); }
        const lx = side > 0 ? Math.min(cx + rr + 24 * dpr, W - tw - 16 * dpr) : Math.max(cx - rr - 24 * dpr, tw + 16 * dpr);
        const a = selected ? 1 : this.sel >= 0 ? alpha * 0.45 : alpha;
        g.globalAlpha = a * 0.6; g.strokeStyle = rgbCss(L.color); g.lineWidth = (selected ? 2 : 1) * dpr;
        g.beginPath(); g.moveTo(it.px, it.py); g.lineTo(lx - side * 6 * dpr, it.ly); g.lineTo(lx, it.ly); g.stroke();
        g.globalAlpha = a; g.fillStyle = rgbCss(L.color);
        g.beginPath(); g.arc(it.px, it.py, (selected ? 5 : 3) * dpr, 0, Math.PI * 2); g.fill();
        if (selected) { g.strokeStyle = '#fff'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(it.px, it.py, 11 * dpr, 0, Math.PI * 2); g.stroke(); }
        g.font = big; g.fillStyle = selected ? '#ffffff' : '#eef6ff'; g.textAlign = side > 0 ? 'left' : 'right';
        g.fillText(L.label, lx + side * 4 * dpr, info ? it.ly - 7 * dpr : it.ly);
        if (info) { g.font = small; g.fillStyle = 'rgba(190, 210, 235, 0.9)'; g.fillText(info, lx + side * 4 * dpr, it.ly + 8 * dpr); }
      }
    }
    g.globalAlpha = 1;
  }

  // ------------------------------------------------------------ HUD
  buildUI() {
    const tabs = this.$('catTabs'), chips = this.$('catChips');
    this.tabs = {}; this.chips = [];
    for (const c of CATEGORIES) {
      const b = document.createElement('button');
      b.className = 'tab'; b.textContent = `${c} · ${CATALOG.filter((d) => d.category === c).length}`; b.dataset.cat = c;
      b.addEventListener('click', () => this.showCategory(c));
      tabs.appendChild(b); this.tabs[c] = b;
    }
    CATALOG.forEach((d, i) => {
      const b = document.createElement('button');
      b.className = 'chip'; b.dataset.index = i; b.dataset.cat = d.category;
      b.innerHTML = `<i style="color:${rgbCss(d.color)};background:${rgbCss(d.color)}"></i>${d.name}`;
      b.addEventListener('click', () => this.selectModel(i));
      chips.appendChild(b); this.chips[i] = b;
    });
    this.showCategory(this.activeCat);
  }
  showCategory(c) {
    this.activeCat = c;
    for (const [k, b] of Object.entries(this.tabs)) b.classList.toggle('active', k === c);
    this.chips.forEach((b) => { b.hidden = b.dataset.cat !== c; });
  }

  filterBySearch(query) {
    this.searchQuery = (query || '').trim();
    if (!this.searchQuery) {
      this.showCategory(this.activeCat);
      return;
    }
    const results = searchKnowledge(this.searchQuery);
    const matchingIndices = new Set(results.map((r) => r.index));
    this.chips.forEach((b, i) => {
      b.hidden = !matchingIndices.has(i);
    });
  }

  setMode(mode) {
    this.viewMode = mode;
    this.meshRenderer.setViewMode(mode);
    const modeSwitcher = this.$('modeSwitcher');
    if (modeSwitcher) {
      modeSwitcher.querySelectorAll('.mode-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.mode === mode);
      });
    }
    if (mode === 'exploded') {
      this.manualExplode = 1;
      this.toast('💥 Mode: Exploded Assembly View');
    } else if (mode === 'cutaway') {
      this.cut.on = true;
      this.toast('✂ Mode: Cross-Section Cutaway');
    } else if (mode === 'realistic') {
      this.toast('🏛 Mode: Realistic 3D Mesh');
    } else if (mode === 'hologram') {
      this.toast('📡 Mode: Cyan Hologram & Scanlines');
    } else if (mode === 'wireframe') {
      this.toast('🕸 Mode: Holographic Wireframe Grid');
    } else if (mode === 'inspection') {
      this.toast('🔍 Mode: Component Inspection & Isolation');
    } else if (mode === 'particles') {
      this.toast('✨ Mode: Glowing Particle Hologram');
    } else if (mode === 'hybrid') {
      this.toast('🔮 Mode: Hybrid Holographic Mesh');
    }
  }

  guideItems(machine) {
    return [
      ['shaka', ICONS.gestureShaka, '<b>Hang Loose</b> (🤙) — Form 3D model from particles'],
      ['open', ICONS.gestureOpen, machine ? '<b>Open hand</b> — Explode parts outward; close to assemble' : '<b>Open hand</b> — Morph to next wonder'],
      ['twist', ICONS.rotate, '<b>Twist / raise hand</b> — Turn and tilt formed model in 3D'],
      ['point', ICONS.isolate, '<b>Point</b> — Hold finger on a part to glow-highlight & learn'],
      ['pinch', ICONS.gesturePinch, '<b>Pinch</b> — Pull selected part out toward you; pinch again to put back'],
      ['zoom', ICONS.gestureZoom, '<b>Two hands</b> — Move them apart or together to zoom'],
      ['peace', ICONS.gesturePeace, '<b>Peace</b> — Jump to the next model'],
    ];
  }

  toast(msg) {
    const el = this.$('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(this._toastT); this._toastT = setTimeout(() => el.classList.remove('show'), 2200);
  }

  updateHud(t, formT) {
    const st = this.ctl.state, def = CATALOG[st.index], $ = this.$, ctl = this.ctl;
    const isM = isMachine(st.index);
    if (this.lastIndexShown !== st.index) {
      this.lastIndexShown = st.index;
      $('cat').textContent = def.category; $('name').textContent = def.name; $('fact').textContent = def.fact || '';
      $('bigTitle').querySelector('.t').textContent = def.name; $('bigTitle').querySelector('.s').textContent = def.fact || '';
      $('explodeBox').hidden = !isM;
      this.chips.forEach((c, i) => c.classList.toggle('active', i === st.index));
      if (this.activeCat !== def.category) this.showCategory(def.category);
      this.guideKey = null;
    }
    const pill = $('statePill');
    if (pill.dataset.state !== st.state) { pill.dataset.state = st.state; pill.textContent = st.state; }
    const vis = ctl.handVisible(t);
    const isZoomedIn = this.zoom > 1.15;
    const isViewLocked = this.zoomLocked || isZoomedIn;
    const bLock = $('bLock');
    if (bLock) {
      bLock.innerHTML = isViewLocked ? ICONS.lock : ICONS.unlock;
      bLock.classList.toggle('on', isViewLocked);
      bLock.title = isZoomedIn
        ? 'Zoomed in: Rotation locked until zoom out (Z to toggle full lock)'
        : (this.zoomLocked ? 'View Locked: No rotation & no zoom in/out (Z)' : 'View Unlocked (Z to lock)');
    }
    const bZoomLock = $('bZoomLock');
    if (bZoomLock) {
      const lockIcon = isViewLocked ? ICONS.lock : ICONS.unlock;
      if (this.zoomLocked) {
        bZoomLock.innerHTML = `${lockIcon} <span>Locked</span>`;
        bZoomLock.classList.add('locked');
      } else if (isZoomedIn) {
        bZoomLock.innerHTML = `${lockIcon} <span>Zoomed (No rotate)</span>`;
        bZoomLock.classList.add('locked');
      } else {
        bZoomLock.innerHTML = `${lockIcon} <span>Unlocked</span>`;
        bZoomLock.classList.remove('locked');
      }
    }
    let emo = '·', label = 'No hand';
    if (vis) {
      if (ctl.secondVisible(t)) {
        emo = '🙌'; label = `Zoom ${this.zoom.toFixed(2)}×`;
      } else if (isZoomedIn) {
        emo = '🔒'; label = `Zoomed ${this.zoom.toFixed(2)}× (Locked)`;
      } else if (ctl.gestureState === 'PINCH_SELECTION' || ctl.pinch) {
        emo = '🤏'; label = 'Pinch / Select';
      } else if (ctl.gestureState === 'FIST_ADJUSTMENT') {
        emo = '✊'; label = 'Fist / Adjust';
      } else if (ctl.gestureState === 'FIST_FORMATION' || ctl.pose === FIST) {
        emo = '✊'; label = 'Fist / Form';
      } else if (ctl.gestureState === 'OPEN_HAND_ROTATION' || ctl.pose === OPEN) {
        emo = '✋'; label = 'Open / Rotate';
      } else if (ctl.gestureState === 'PEACE_NAVIGATION' || ctl.pose === PEACE) {
        emo = '✌️'; label = 'Peace / Next';
      } else {
        const p = POSE_UI[ctl.pose] || POSE_UI.other;
        emo = p[0]; label = p[1];
      }
    }
    const pt = `${emo} ${label}${ctl.secondVisible(t) ? ' + 🖐' : ''}`;
    if ($('posePill').textContent !== pt) $('posePill').textContent = pt;
    const op = vis ? ctl.openness : 0;
    $('openBar').style.width = `${Math.round(op * 100)}%`; $('openPct').textContent = `${Math.round(op * 100)}%`;
    $('explodePct').textContent = `${Math.round(this.explode * 100)}%`;
    if (!this.sliderActive) $('explodeSlider').value = Math.round(this.explode * 100);
    const hot = st.state === IDLE || st.state === DISSOLVE ? 'snap' : st.state === SPHERE ? 'fist' : 'open';
    const gk = `${isM}|${hot}`;
    if (this.guideKey !== gk) {
      this.guideKey = gk;
      $('guide').innerHTML = this.guideItems(isM).map(([k, e, txt]) => `<li class="${k === hot || (['peace', 'twist', 'point', 'pinch', 'zoom'].includes(k) && st.state === FORMED) ? 'hot' : ''}"><span class="e">${e}</span><span>${txt}</span></li>`).join('');
    }
    $('bigTitle').classList.toggle('show', st.state === FORMED && formT > 0.8 && this.uploaded === st.index && this.explode < 0.15 && this.sel < 0 && !this.quiz);
    // part card
    const card = $('partCard'), L = this.sel >= 0 && this.model?.labels[this.sel];
    card.hidden = !(L && st.state === FORMED && !this.quiz);
    if (L && card.dataset.key !== `${st.index}:${this.sel}`) {
      card.dataset.key = `${st.index}:${this.sel}`;
      card.querySelector('.swatch').style.background = rgbCss(L.color);
      card.querySelector('.pname').textContent = L.label;
      card.querySelector('.pinfo').textContent = L.info;
      card.querySelector('.pmodel').textContent = `${def.name} · part ${this.sel + 1} of ${this.model.labels.length}`;

      const badge = card.querySelector('#partBadge');
      if (badge) badge.textContent = def.category;
      const pFunc = card.querySelector('#partFunction');
      if (pFunc) pFunc.textContent = L.function || `Functional Role: Structural and operational sub-element of the ${def.name}.`;
      const pSpecs = card.querySelector('#partSpecs');
      if (pSpecs) pSpecs.textContent = `Mass/Volume: ${(L.count || 1000).toLocaleString()} surface nodes · Sub-index: #${this.sel + 1} · State: ${this.pulled ? '🤏 Extracted' : 'Assembled'}`;
      const pRelated = card.querySelector('#partRelated');
      if (pRelated) {
        const nextPart = this.model.labels[(this.sel + 1) % this.model.labels.length]?.label;
        pRelated.textContent = nextPart ? `Adjacent/Connected: ${nextPart}` : '';
      }
      const pRef = card.querySelector('#partRef');
      if (pRef) {
        const meta = MODEL_METADATA[st.index];
        const refUrl = meta?.referenceUrl || 'https://en.wikipedia.org/wiki/' + encodeURIComponent(def.name);
        pRef.innerHTML = `<a href="${refUrl}" target="_blank" rel="noopener">Verified Academic Reference ↗</a>`;
      }
    }
    const pullBtn = card.querySelector('#partPull');
    if (pullBtn) pullBtn.innerHTML = `${ICONS.pull} <span>${this.pulled ? 'Put back' : 'Extract Part'}</span>`;
    card.classList.toggle('pulled', this.pulled);
    // quiz banner
    const qb = $('quiz'), q = this.quiz;
    qb.hidden = !q;
    if (q) {
      const target = q.target >= 0 && this.model?.labels[q.target];
      qb.querySelector('.q').textContent = q.done ? '🎓 Quiz finished' : target ? `🎓 Find: ${target.label}` : '🎓 Get ready…';
      qb.querySelector('.qs').textContent = `question ${Math.max(q.asked, 1)} / ${q.total} · score ${q.score}`;
      qb.querySelector('.qf').textContent = q.feedback || 'point at it with one finger (or click it)';
      qb.classList.toggle('good', q.feedback.startsWith('✅') || q.done);
      qb.classList.toggle('bad', q.feedback.startsWith('❌'));
    }
    const cam = this.cam?.running ? `cam <b>${this.cam.fps.toFixed(0)}</b> fps · hands ${this.cam.delegate} ${this.cam.detectMs.toFixed(0)} ms` : 'camera off';
    const extra = [Math.abs(this.zoom - 1) > 0.02 ? `zoom <b>${this.zoom.toFixed(2)}×</b>` : '', this.recorder.on ? `<span class="rec">● REC ${this.recorder.seconds().toFixed(0)} s</span>` : '', this.voiceOn ? '🎤 listening' : ''].filter(Boolean).join(' · ');
    $('stats').innerHTML = `<b>${this.fps.toFixed(0)}</b> fps · <b>${(CFG.n / 1000).toFixed(0)}k</b> particles<br>${cam}${extra ? '<br>' + extra : ''}`;
    for (const e of st.events.splice(0)) {
      const name = CATALOG[st.index].name;
      if (e === 'snap') this.toast('🫰 Snap! Particles summoned');
      else if (e === 'form') this.toast(isM ? `✊ Assembling: ${name}` : `✊ Forming ${name}`);
      else if (e === 'next') this.toast(`✌ Next: ${name}`);
      else if (e === 'select') this.toast(`→ ${name}`);
      else if (e === 'dissolve') this.toast('💥 Dissolved');
    }
  }

  // ------------------------------------------------------------ input
  selectModel(i, autoForm = true) {
    this.ctl.state.n = CATALOG.length;
    const n = CATALOG.length;
    i = ((i % n) + n) % n;
    this.stopDemo();
    this.ctl.state.select(i, this.t);
    this.store.request(i);
    this.autoFormAt = autoForm ? this.t + 1.0 : null;
    this.triggerPulse(1.5);
  }

  bindInput() {
    const $ = this.$, ctl = this.ctl;
    const now = () => this.t;
    const sensitivity = $('gestureSensitivity');
    sensitivity.value = ctl.gestureSensitivity;
    sensitivity.addEventListener('change', () => { sensitivity.value = ctl.setGestureSensitivity(sensitivity.value); });
    addEventListener('keydown', (e) => {
      if ((e.target instanceof HTMLInputElement && e.target.type !== 'range') || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase(), st = ctl.state;
      if (k !== 'd') this.stopDemo();
      if (k === ' ') { e.preventDefault(); ctl.keySnap(now()); }
      else if (k === 'f') ctl.keyPose(FIST, now());
      else if (k === 'o') ctl.keyPose(OPEN, now());
      else if (k === 'v') ctl.keyPose(PEACE, now());
      else if (k === 'arrowright' || k === 'n') this.selectModel(st.index + 1);
      else if (k === 'arrowleft' || k === 'p') this.selectModel(st.index - 1);
      else if (k === 'e') this.manualExplode = this.manualExplode > 0.5 ? 0 : 1;
      else if (k === 'arrowup' || k === ']') { e.preventDefault(); this.manualExplode = clamp(this.manualExplode + 0.1, 0, 1); }
      else if (k === 'arrowdown' || k === '[') { e.preventDefault(); this.manualExplode = clamp(this.manualExplode - 0.1, 0, 1); }
      else if (k === '+' || k === '=') this.zoomTarget = clamp(this.zoomTarget * 1.15, 0.5, 2.6);
      else if (k === '-' || k === '_') this.zoomTarget = clamp(this.zoomTarget / 1.15, 0.5, 2.6);
      else if (k === '0') this.zoomTarget = 1;
      else if (k === 'x') this.toggleCut();
      else if (k === ',') this.cut.target = clamp(this.cut.target - 0.1, -1.25, 1.25);
      else if (k === '.') this.cut.target = clamp(this.cut.target + 0.1, -1.25, 1.25);
      else if (k === 'q') { if (this.quiz) this.stopQuiz(); else this.startQuiz(); }
      else if (k === 'm') this.toggleVoice();
      else if (k === 'k') this.toggleRecord();
      else if (k === 'i') this.voiceCommand('what is this');
      else if (k === 'escape') { if (this.quiz) this.stopQuiz(); this.deselect(); }
      else if (k === 'r') this.toggle('autoRotate', 'bRotate');
      else if (k === 'g') { this.toggle('handRotate', 'bHandRot'); this.toast(`🔄 Hand rotation ${this.handRotate ? 'on' : 'off'}`); }
      else if (k === 'l') this.toggle('labelsOn', 'bLabels');
      else if (k === 't') this.trails = !this.trails;
      else if (k === 'z') this.toggleZoomLock();
      else if (k === 'u') this.triggerPulse(2.0);
      else if (k === 's') this.toggleScan();
      else if (k === 'c') this.toggleCamera();
      else if (k === 'd') this.toggleDemo();
      else if (k === 'h' || k === '?') $('help').hidden = !$('help').hidden;
    });
    $('bSnap').onclick = () => { this.stopDemo(); ctl.keySnap(now()); };
    $('bForm').onclick = () => { this.stopDemo(); ctl.keyPose(FIST, now()); };
    $('bOpen').onclick = () => {
      this.stopDemo();
      if (isMachine(ctl.state.index) && ctl.state.state === FORMED) this.manualExplode = this.manualExplode > 0.5 ? 0 : 1;
      else ctl.keyPose(OPEN, now());
    };
    $('bNext').onclick = () => { this.stopDemo(); ctl.keyPose(PEACE, now()); };
    $('bLabels').onclick = () => this.toggle('labelsOn', 'bLabels');
    $('bRotate').onclick = () => this.toggle('autoRotate', 'bRotate');
    $('bHandRot').onclick = () => this.toggle('handRotate', 'bHandRot');
    $('bCam').onclick = () => this.toggleCamera();
    $('bScan').onclick = () => this.toggleScan();
    $('bPulse').onclick = () => this.triggerPulse(2.0);
    $('bDemo').onclick = () => this.toggleDemo();
    $('bCut').onclick = () => this.toggleCut();
    $('bQuiz').onclick = () => { if (this.quiz) this.stopQuiz(); else this.startQuiz(); };
    $('bVoice').onclick = () => this.toggleVoice();
    $('bRec').onclick = () => this.toggleRecord();
    const bLock = $('bLock');
    if (bLock) bLock.onclick = () => this.toggleZoomLock();
    const bZoomLock = $('bZoomLock');
    if (bZoomLock) bZoomLock.onclick = () => this.toggleZoomLock();
    $('bHelp').onclick = () => { $('help').hidden = !$('help').hidden; };
    $('partClose').onclick = () => this.deselect();
    $('partPull').onclick = () => { if (this.sel >= 0) this.pulled = !this.pulled; };
    $('partSpeak').onclick = () => { const L = this.model?.labels[this.sel]; if (L) { this.spoken.push(`${L.label}. ${L.info}.`); speak(`${L.label}. ${L.info}.`); } };
    const bIsolate = $('partIsolate');
    if (bIsolate) {
      bIsolate.onclick = () => {
        if (this.sel < 0) return;
        this.isolatedPart = (this.isolatedPart === this.sel) ? -1 : this.sel;
        bIsolate.classList.toggle('active', this.isolatedPart >= 0);
        this.toast(this.isolatedPart >= 0 ? `🎯 Isolated: ${this.model.labels[this.sel].label}` : '🌐 Restored full model view');
      };
    }
    $('quizStop').onclick = () => this.stopQuiz();

    // Universal Knowledge Search
    const searchInput = $('modelSearch');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.filterBySearch(e.target.value);
      });
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const results = searchKnowledge(searchInput.value);
          if (results.length > 0) {
            this.selectModel(results[0].index);
            searchInput.blur();
          }
        }
      });
    }

    // 7-Mode Visualization Switcher
    const modeSwitcher = $('modeSwitcher');
    if (modeSwitcher) {
      modeSwitcher.addEventListener('click', (e) => {
        const btn = e.target.closest('.mode-btn');
        if (!btn) return;
        this.setMode(btn.dataset.mode);
      });
    }

    // 3D GLB/GLTF Import Pipeline & Free Provider Cloud Catalog Modal
    const bImport = $('bImportGLB');
    const modal = $('importModal');
    if (bImport && modal) {
      const renderCloudCatalog = async (query = '', providerId = 'all') => {
        const grid = $('cloudCatalogGrid');
        if (!grid) return;
        grid.innerHTML = '<div style="color:var(--accent);font-size:12px;padding:12px;">Querying verified free open access providers...</div>';
        const models = await assetManager.search(query, providerId);
        if (!models.length) {
          grid.innerHTML = '<div style="color:var(--muted-bright);font-size:12px;padding:12px;">No matching open access models found. Try another keyword.</div>';
          return;
        }
        grid.innerHTML = models.map((m) => `
          <div class="cloud-model-card" data-id="${m.id}">
            <div>
              <div class="cloud-model-head">
                <span class="cloud-model-title">${m.title}</span>
                <span class="cloud-provider-tag">${m.providerName}</span>
              </div>
              <div class="cloud-model-meta">
                <span>Sector: <b>${m.sector}</b></span><br>
                <span>License: <span class="badge">${m.license}</span> · ${m.apiCost}</span><br>
                <span>Components: ${(m.components || []).slice(0, 3).join(', ')}${(m.components || []).length > 3 ? '…' : ''}</span>
              </div>
            </div>
            <button class="cloud-import-btn" data-id="${m.id}" type="button">⚡ Download &amp; Summon</button>
          </div>
        `).join('');

        // Wire 1-click download & summon buttons
        grid.querySelectorAll('.cloud-import-btn').forEach((btn) => {
          btn.onclick = async (e) => {
            e.stopPropagation();
            const modelId = btn.dataset.id;
            const targetRecord = models.find((x) => x.id === modelId);
            if (!targetRecord) return;
            const statusEl = $('importPreviewStatus');
            if (statusEl) statusEl.textContent = `📥 Acquiring ${targetRecord.title} from ${targetRecord.providerName}...`;
            btn.disabled = true;
            btn.textContent = 'Processing…';
            try {
              const res = await assetManager.importModelFromRecord(targetRecord, CFG.n);
              const newIndex = CATALOG.length;
              CATALOG.push(res.def);
              this.ctl.state.n = CATALOG.length;
              this.store.cache.set(newIndex, { ...res.modelPayload, def: res.def, index: newIndex });
              modal.hidden = true;
              this.selectModel(newIndex);
              this.ctl.state.go(FORMED, this.t);
              this.uploaded = newIndex;
              this.renderer.setModel(res.modelPayload);
              this.model = res.modelPayload;
              this.ctl.state.targetDirty = false;
              this.toast(`📥 Summoned: ${res.def.name} (${targetRecord.providerName} · ${targetRecord.license})`);
            } catch (err) {
              console.error('Cloud import error:', err);
              if (statusEl) statusEl.textContent = `❌ Import failed: ${err.message}`;
              btn.disabled = false;
              btn.textContent = 'Retry Download';
            }
          };
        });
      };

      // Modal open & tab switching
      bImport.onclick = () => {
        modal.hidden = false;
        renderCloudCatalog();
      };
      const closeBtn = $('importClose') || $('importModalClose');
      if (closeBtn) closeBtn.onclick = () => { modal.hidden = true; };
      const cancelBtn = $('bCancelImport');
      if (cancelBtn) cancelBtn.onclick = () => { modal.hidden = true; };

      const tabCloud = $('btnTabCloud');
      const tabLocal = $('btnTabLocal');
      const secCloud = $('sectionCloudModels');
      const secLocal = $('sectionLocalUpload');
      if (tabCloud && tabLocal && secCloud && secLocal) {
        tabCloud.onclick = () => {
          tabCloud.classList.add('active');
          tabLocal.classList.remove('active');
          secCloud.hidden = false;
          secLocal.hidden = true;
        };
        tabLocal.onclick = () => {
          tabLocal.classList.add('active');
          tabCloud.classList.remove('active');
          secLocal.hidden = false;
          secCloud.hidden = true;
        };
      }

      // Search & Provider Filter
      const searchCloud = $('cloudSearchInput');
      const filterCloud = $('cloudProviderFilter');
      if (searchCloud) {
        searchCloud.addEventListener('input', () => {
          renderCloudCatalog(searchCloud.value, filterCloud?.value || 'all');
        });
      }
      if (filterCloud) {
        filterCloud.addEventListener('change', () => {
          renderCloudCatalog(searchCloud?.value || '', filterCloud.value);
        });
      }

      // Local file drop & selection
      const dropZone = $('dropZone') || $('importDropZone');
      const fileInput = $('fileInput') || $('importFileInput');
      const confirmBtn = $('bConfirmImport');
      let pendingImportData = null;

      const handleFile = async (file) => {
        if (!file) return;
        const statusEl = $('importPreviewStatus');
        if (statusEl) statusEl.textContent = `Reading ${file.name}...`;
        const fileInfo = $('fileInfo');
        if (fileInfo) fileInfo.textContent = file.name;
        try {
          const buffer = await file.arrayBuffer();
          const parsed = GLTFImporter.parse(buffer);
          const nameInput = $('importModelName');
          const modelName = (nameInput && nameInput.value) || file.name.replace(/\.[^/.]+$/, '');
          const visionModel = GLTFImporter.convertToVisionModel(parsed, CFG.n, modelName);
          pendingImportData = visionModel;
          if (statusEl) statusEl.innerHTML = `✅ Successfully parsed <b>${modelName}</b>: ${parsed.components.length} components, ${(visionModel.n / 1000).toFixed(0)}k particles.`;
          if (confirmBtn) confirmBtn.disabled = false;
        } catch (err) {
          console.error('Import parse error:', err);
          if (statusEl) statusEl.textContent = `❌ Parse error: ${err.message}`;
          if (confirmBtn) confirmBtn.disabled = true;
        }
      };

      if (dropZone) {
        dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
        dropZone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropZone.classList.remove('dragover');
          if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
        });
        dropZone.addEventListener('click', () => fileInput?.click());
      }
      if (fileInput) {
        fileInput.addEventListener('change', () => {
          if (fileInput.files.length) handleFile(fileInput.files[0]);
        });
      }

      if (confirmBtn) {
        confirmBtn.onclick = async () => {
          if (!pendingImportData) return;
          const newIndex = CATALOG.length;
          const sectorVal = $('importSector')?.value || 'Imported';
          const def = {
            name: pendingImportData.name,
            category: sectorVal,
            color: [0, 0.9, 1],
            kind: 'machine',
            fact: `Imported 3D GLB Model (${pendingImportData.labels.length} components)`
          };
          CATALOG.push(def);
          this.ctl.state.n = CATALOG.length;
          this.store.cache.set(newIndex, { ...pendingImportData, def, index: newIndex });
          await db.saveModel(pendingImportData);
          modal.hidden = true;
          this.selectModel(newIndex);
          this.ctl.state.go(FORMED, this.t);
          this.uploaded = newIndex;
          this.renderer.setModel(pendingImportData);
          this.model = pendingImportData;
          this.ctl.state.targetDirty = false;
          this.toast(`📥 Imported & Formed: ${def.name}`);
        };
      }
    }
    const slider = $('explodeSlider');
    slider.addEventListener('input', () => { this.sliderActive = true; this.manualExplode = slider.value / 100; });
    slider.addEventListener('change', () => { this.sliderActive = false; });
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!this.zoomLocked && (e.ctrlKey || !isMachine(ctl.state.index))) this.zoomTarget = clamp(this.zoomTarget * (e.deltaY < 0 ? 1.1 : 1 / 1.1), 0.5, 2.6);
      else if (isMachine(ctl.state.index)) this.manualExplode = clamp(this.manualExplode - Math.sign(e.deltaY) * 0.08, 0, 1);
    }, { passive: false });
    let drag = null;
    const px = (e) => [e.clientX * CFG.dpr, e.clientY * CFG.dpr];
    this.canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: this.dragYaw, moved: false }; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => {
      if (drag) {
        if (Math.abs(e.clientX - drag.x) > 4) drag.moved = true;
        if (!this.zoomLocked && this.zoom <= 1.15) {
          this.dragYaw = drag.yaw + (e.clientX - drag.x) * 0.008;
        }
      }
      else if (this.cut.on && !this.ctl.handVisible(this.t)) {
        const c0 = project(this.projView, [0, 0, 0]), rr = this.globeRadiusPx();
        this.cut.target = clamp((px(e)[0] - (c0[0] * 0.5 + 0.5) * this.overlay.width) / rr, -1.25, 1.25);
      }
    });
    this.canvas.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved && this.anchors.length) {             // click = pick the nearest part
        const [x, y] = px(e), li = this.nearestAnchor(x, y, 70 * CFG.dpr);
        if (li >= 0) this.selectPart(li, 'click'); else if (!this.quiz) this.deselect();
      }
      drag = null;
    });
  }

  toggle(prop, btn) { this[prop] = !this[prop]; this.$(btn).classList.toggle('on', this[prop]); }

  async startCamera() {
    const msg = this.$('startMsg');
    try {
      this.cam = this.cam || new HandCamera(this.video);
      await this.cam.start((s) => { msg.textContent = s; if (s) this.toast(s); });
      this.camOn = true; this.$('bCam').classList.add('on');
      this.toast('📷 Camera on — snap your fingers!');
      return true;
    } catch (e) {
      console.error(e);
      const text = e.name === 'NotAllowedError' ? 'Camera permission was denied — you can still use the keyboard, mouse and demo.'
        : e.name === 'NotFoundError' ? 'No camera found — you can still use the keyboard, mouse and demo.' : `Camera error: ${e.message}`;
      msg.textContent = text; this.toast(text);
      this.cam?.stop(); this.cam = null; this.camOn = false;
      return false;
    }
  }
  stopCamera() { this.cam?.stop(); this.cam = null; this.camOn = false; this.hasVideo = false; this.$('bCam').classList.remove('on'); this.toast('Camera off'); }
  toggleCamera() { if (this.camOn) this.stopCamera(); else this.startCamera(); }

  toggleDemo() { if (this.demo) this.stopDemo(); else { this.demo = new Demo(this); this.$('bDemo').classList.add('on'); this.toast('▶ Demo — synthetic hand'); } }
  stopDemo() { if (!this.demo) return; this.demo = null; this.demoHand = undefined; this.$('bDemo').classList.remove('on'); this.ctl.onHands([], this.t); }

  // ------------------------------------------------------------ deterministic stepping (tests)
  setHand(h, h2) {
    if (h !== undefined) this.handSource = h === null ? () => null : typeof h === 'function' ? h : () => h;
    this.handSource2 = h2 ? (typeof h2 === 'function' ? h2 : () => h2) : null;
    this.lastSynthT = -1;
  }
  async advance(seconds, hand, hand2) {
    this.setHand(hand, hand2);
    const steps = Math.max(1, Math.round(seconds * 60));
    for (let i = 0; i < steps; i++) {
      const st = this.ctl.state;
      if (st.targetDirty && !this.store.get(st.index)) await this.store.request(st.index);
      this.frame(this.t + 1 / 60);
    }
  }
}

// ---------------------------------------------------------------- boot
function boot() {
  let app;
  try { app = new App(); }
  catch (e) {
    console.error(e);
    document.getElementById('startMsg').textContent = `Cannot start: ${e.message}`;
    document.getElementById('bStartCam').disabled = true; document.getElementById('bStartNoCam').disabled = true;
    return;
  }
  const start = document.getElementById('start');
  const hideStart = () => { start.hidden = true; };
  document.getElementById('bStartCam').onclick = async () => { if (await app.startCamera()) hideStart(); };
  document.getElementById('bStartNoCam').onclick = () => { hideStart(); app.toast('Keyboard: Space = snap · F = fist · O = open · E = explode · D = demo · H = help'); };
  if (CFG.autostart === 'camera') { hideStart(); app.startCamera(); }
  else if (CFG.autostart === 'nocamera' || CFG.manual) hideStart();

  window.wonderSnap = {
    app, CATALOG, CFG, synth: synthHand,
    ready: () => app.store.request(app.ctl.state.index),
    advance: (s, hand, hand2) => app.advance(s, hand, hand2),
    clearHand: () => { app.handSource = null; app.handSource2 = null; },
    select: (i, autoForm = false) => app.selectModel(i, autoForm),
    voice: (text) => app.voiceCommand(text),
    /** Screen position (CSS px) of a labelled part, or null. */
    anchor: (label) => { const a = app.anchors.find((q) => q.L.label === label); return a ? { x: a.px / CFG.dpr, y: a.py / CFG.dpr } : null; },
    /** Synthetic-hand params that put a pointing index fingertip at CSS pixel (x, y). */
    pointAt: (x, y, s = 0.085) => { const [nx, ny] = app.toNorm([x * CFG.dpr, y * CFG.dpr]); return { cx: nx + 0.35 * s, cy: ny + 1.1 * s, s }; },
    status: () => {
      const st = app.ctl.state, L = app.model?.labels || [], q = app.quiz;
      return {
        state: st.state, index: st.index, name: CATALOG[st.index].name, kind: CATALOG[st.index].kind, category: CATALOG[st.index].category, uploaded: app.uploaded,
        pose: app.ctl.pose, rawPose: app.ctl.rawPose, pinch: app.ctl.pinch, openness: app.ctl.openness,
        gestureState: app.ctl.gestureState,
        twoFingerDist: app.ctl.twoFingerDist,
        pinchDist: app.ctl.pinchDist,
        modelPosX: app.modelPosX,
        modelPosY: app.modelPosY,
        gestureSensitivity: app.ctl.gestureSensitivity, explode: app.explode, scale: app.scale,
        yaw: app.spin + app.dragYaw, pitch: app.pitch, handRotating: app.handRotating, roll: app.ctl.roll,
        zoom: app.zoom, zoomTarget: app.zoomTarget,
        zoomInLocked: app.zoomInLocked, zoomLocked: app.zoomLocked,
        isZoomedIn: app.zoom > 1.15,
        isRotationLocked: app.zoomLocked || (app.zoom > 1.15),
        twoHands: app.ctl.secondVisible(app.t), pulse: app.pulse, flow: app.flow,
        scanActive: app.scanActive, scanPos: app.scanPos, pulseIntensity: app.pulseIntensity, energyLevel: app.energyLevel,
        selected: app.sel >= 0 ? L[app.sel]?.label : null, pulled: app.pulled, pullAmt: app.pullAmt, pointing: !!app.pointer,
        cut: { ...app.cut }, labels: L.length, anchors: app.anchors.length, activeCat: app.activeCat,
        quiz: q ? { target: q.target >= 0 ? L[q.target]?.label : null, score: q.score, asked: q.asked, total: q.total, phase: q.phase, done: q.done, feedback: q.feedback } : null,
        voice: { on: app.voiceOn, supported: app.voice.supported, heard: app.lastHeard }, spoken: app.spoken.slice(-3), spokenCount: app.spoken.length,
        recording: app.recorder.on, lastRecording: app.lastRecording,
        tintMix: app.tintMix, alpha: st.alpha(app.t), t: app.t, fps: app.fps, n: CFG.n, frames: app.frames,
        modelErrors: app.store.errors.length, gl: app.renderer.info,
        camera: app.cam ? { running: app.cam.running, fps: app.cam.fps, frames: app.cam.frames, delegate: app.cam.delegate, detectMs: app.cam.detectMs, videoW: app.video.videoWidth, videoH: app.video.videoHeight } : null,
      };
    },
    /** Particle stats over the whole cloud: mean/max radius and bounding box (model space). */
    cloud: () => {
      const d = app.renderer.readParticles(CFG.n);
      let sum = 0, max = 0, finite = true, speed = 0;
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < CFG.n; i++) {
        const x = d[i * 6], y = d[i * 6 + 1], z = d[i * 6 + 2];
        if (!Number.isFinite(x + y + z)) finite = false;
        const r = Math.hypot(x, y, z); sum += r; max = Math.max(max, r);
        speed += Math.hypot(d[i * 6 + 3], d[i * 6 + 4], d[i * 6 + 5]);
        lo[0] = Math.min(lo[0], x); lo[1] = Math.min(lo[1], y); lo[2] = Math.min(lo[2], z);
        hi[0] = Math.max(hi[0], x); hi[1] = Math.max(hi[1], y); hi[2] = Math.max(hi[2], z);
      }
      return { meanR: sum / CFG.n, maxR: max, lo, hi, finite, meanSpeed: speed / CFG.n };
    },
  };
  if (!CFG.manual) {
    const loop = (ms) => { app.frame(ms / 1000); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}
boot();
