// Glue between hand landmarks and the state machine. Pure logic -> unit-testable with synthetic hands.
import {
  classify, openness, pinched, fingerStates, PoseDebouncer, SnapDetector,
  GESTURE_PROFILES, STANDARD, NONE, OPEN, FIST, PEACE, POINT, SHAKA, OTHER,
  GESTURE_STATE, twoFingerDistance, thumbIndexDistance, indexMiddleDistance,
  pinchDistance, pinchMidpoint, THUMB_TIP, INDEX_TIP, MIDDLE_TIP, handScale,
} from './gestures.js';
import { WonderState, FORMED } from './state.js';

export const DEFAULT_GESTURE_CONFIG = Object.freeze({
  rotationSensitivity: 2.2,
  tiltSensitivity: 2.5,
  zoomSensitivity: 1.8,
  positionSensitivity: 1.5,
  twistSensitivity: 1.8,
  landmarkSmoothing: 0.5,
  gestureConfidenceThreshold: 0.8,
  gestureHoldDuration: 4,
  gestureCooldown: 0.8,
  zoomMin: 0.5,
  zoomMax: 2.6,
  zoomDeadZone: 0.015,
  positionDeadZone: 0.01,
  rotationDeadZone: 0.008,
});

export class Controller {
  constructor(n, isMachine = () => false, holdFrames = 4) {
    this.state = new WonderState(n, isMachine);
    this.debounce = new PoseDebouncer(holdFrames);
    this.snap = new SnapDetector();
    this.gestureSensitivity = 'standard';
    this.gestureProfile = STANDARD;
    this.pose = NONE;
    this.rawPose = NONE;
    this.openness = 0;          // 0 fist .. 1 open (raw, per camera frame)
    this.handX = 0.5;           // palm centre in mirrored image coordinates
    this.handY = 0.5;
    this.lastHandT = -1e9;
    this.landmarks = null;
    this.aspect = 1;            // image width / height (landmark x and y are normalized separately)
    this.roll = 0;              // smoothed hand twist in the image plane, radians (0 = fingers up, + = clockwise)
    this.pinch = false; this.pinchStart = false; this._pinchN = 0;   // debounced pinch + rising edge
    this.second = null; this.secondT = -1e9; this.primaryWrist = null;   // optional second hand (two-hand zoom)

    // Single-hand gesture state & interaction engine
    this.gestureState = GESTURE_STATE.IDLE;
    this.twoFingerDist = 0;
    this.prevTwoFingerDist = null;
    this.prevThumbIndexDist = null;
    this.prevIndexMiddleDist = null;
    this.twoFingerRefDist = null;
    this.twoFingerZoomActive = false;
    this.zoomDelta = 0;
    this.pinchDist = 1;
    this.pinchPoint = null;
    this.handVelocity = { vx: 0, vy: 0 };
    this.peaceLocked = false;
    this.lastPeaceT = -1e9;
    this.config = { ...DEFAULT_GESTURE_CONFIG };
  }

  configure(cfg) {
    Object.assign(this.config, cfg);
  }

  /** Select one of the bounded static-pose profiles. Unknown names safely restore Standard. */
  setGestureSensitivity(name) {
    this.gestureSensitivity = Object.hasOwn(GESTURE_PROFILES, name) ? name : 'standard';
    this.gestureProfile = GESTURE_PROFILES[this.gestureSensitivity];
    return this.gestureSensitivity;
  }

  /** All hands of one camera frame. The primary hand (gestures) is the one nearest the previous primary. */
  onHands(hands, t) {
    let primary = hands[0] || null, second = null;
    if (hands.length >= 2) {
      const ref = this.primaryWrist, dist = (h) => (ref ? Math.hypot(h[0][0] - ref[0], h[0][1] - ref[1]) : 0);
      [primary, second] = dist(hands[0]) <= dist(hands[1]) ? [hands[0], hands[1]] : [hands[1], hands[0]];
    }
    if (primary) this.primaryWrist = primary[0];
    this.second = second;
    if (second) this.secondT = t;
    return this.onHand(primary, t);
  }
  secondVisible(t) { return !!this.second && t - this.secondT < 0.35; }

  /** Hand twist from the wrist -> middle-knuckle direction; unaffected by opening/closing the fingers. */
  static rollOf(lm, aspect = 1) {
    return Math.atan2((lm[9][0] - lm[0][0]) * aspect, -(lm[9][1] - lm[0][1]));
  }

  /** Call once per camera frame (lm = 21 [x, y] pairs or null). Returns true if a snap fired. */
  onHand(lm, t) {
    if (!lm) {
      this.landmarks = null;
      this.gestureState = GESTURE_STATE.HAND_LOST;
      this.prevTwoFingerDist = null;
      this.prevThumbIndexDist = null;
      this.prevIndexMiddleDist = null;
      this.twoFingerRefDist = null;
      this.twoFingerZoomActive = false;
      this.zoomDelta = 0;
      this.peaceLocked = false;
      this.pinch = false;
      this.pinchStart = false;
      this._pinchN = 0;
      this.pose = NONE;
      this.rawPose = NONE;
      this.debounce.update(NONE);
      this.state.update(NONE, false, false, t);
      return false;
    }

    const dt = this.lastHandT > 0 ? Math.max(t - this.lastHandT, 1e-4) : 1 / 30;
    const prevX = this.handX, prevY = this.handY;
    this.handX = (lm[0][0] + lm[9][0]) / 2;
    this.handY = (lm[0][1] + lm[9][1]) / 2;
    if (this.lastHandT > 0 && dt < 0.2) {
      this.handVelocity = {
        vx: (this.handX - prevX) / dt,
        vy: (this.handY - prevY) / dt,
      };
    }

    const hs = handScale(lm);
    const dThumbIndex = Math.hypot(lm[THUMB_TIP][0] - lm[INDEX_TIP][0], lm[THUMB_TIP][1] - lm[INDEX_TIP][1]) / hs;
    const dIndexMiddle = Math.hypot(lm[INDEX_TIP][0] - lm[MIDDLE_TIP][0], lm[INDEX_TIP][1] - lm[MIDDLE_TIP][1]) / hs;

    let activeTwoFingerDist = dThumbIndex;
    let dDist = 0;
    if (this.prevThumbIndexDist !== null && this.prevIndexMiddleDist !== null) {
      const deltaThumb = dThumbIndex - this.prevThumbIndexDist;
      const deltaIndexMiddle = dIndexMiddle - this.prevIndexMiddleDist;
      if (Math.abs(deltaThumb) >= Math.abs(deltaIndexMiddle)) {
        dDist = deltaThumb;
        activeTwoFingerDist = dThumbIndex;
      } else {
        dDist = deltaIndexMiddle;
        activeTwoFingerDist = dIndexMiddle;
      }
    }

    this.twoFingerDist = activeTwoFingerDist;
    this.pinchDist = pinchDistance(lm);
    this.pinchPoint = pinchMidpoint(lm);

    const raw = classify(lm, this.gestureProfile);
    const [stable, changed] = this.debounce.update(raw);
    const snapped = this.snap.update(lm, t);
    this.rawPose = raw;

    this._pinchN = pinched(lm) ? this._pinchN + 1 : 0;
    const was = this.pinch;
    this.pinch = this._pinchN >= 3;
    this.pinchStart = this.pinchStart || (!was && this.pinch);        // latched until the app consumes it
    this.pose = stable;
    this.landmarks = lm;

    const r = Controller.rollOf(lm, this.aspect);
    if (t - this.lastHandT > 0.5) this.roll = r;                                     // hand just appeared
    else this.roll += Math.atan2(Math.sin(r - this.roll), Math.cos(r - this.roll)) * 0.75;   // responsive wrist twist tracking
    this.openness = openness(lm, this.gestureProfile);
    this.lastHandT = t;

    // Centralized single-hand gesture state resolution
    if (this.pinch) {
      this.gestureState = GESTURE_STATE.PINCH_SELECTION;
      this.twoFingerZoomActive = false;
      this.peaceLocked = false;
      this.prevTwoFingerDist = null;
      this.prevThumbIndexDist = null;
      this.prevIndexMiddleDist = null;
      this.twoFingerRefDist = null;
    } else if (raw === SHAKA || raw === FIST) {
      this.twoFingerZoomActive = false;
      this.peaceLocked = false;
      this.prevTwoFingerDist = null;
      this.prevThumbIndexDist = null;
      this.prevIndexMiddleDist = null;
      this.twoFingerRefDist = null;
      if (raw === SHAKA) {
        this.gestureState = GESTURE_STATE.SHAKA_FORMATION;
      } else {
        this.gestureState = (this.state.state === FORMED && stable === FIST)
          ? GESTURE_STATE.FIST_ADJUSTMENT
          : GESTURE_STATE.FIST_FORMATION;
      }
    } else if (raw === PEACE && !this.pinch) {
      this.twoFingerZoomActive = false;
      if (stable === PEACE) {
        this.gestureState = GESTURE_STATE.PEACE_NAVIGATION;
        if (!this.peaceLocked && (t - this.lastPeaceT >= this.config.gestureCooldown)) {
          this.peaceLocked = true;
          this.lastPeaceT = t;
        }
      } else {
        this.gestureState = GESTURE_STATE.IDLE;
      }
      this.prevTwoFingerDist = this.twoFingerDist;
      this.prevThumbIndexDist = dThumbIndex;
      this.prevIndexMiddleDist = dIndexMiddle;
    } else if ((raw === POINT || pinched(lm)) && !this.pinch) {
      this.twoFingerZoomActive = false;
      this.gestureState = GESTURE_STATE.IDLE;
      this.prevTwoFingerDist = this.twoFingerDist;
      this.prevThumbIndexDist = dThumbIndex;
      this.prevIndexMiddleDist = dIndexMiddle;
    } else if (raw === OPEN || stable === OPEN || (this.openness > 0.5 && raw !== FIST && raw !== POINT && raw !== PEACE && !this.pinch)) {
      this.twoFingerZoomActive = false;
      this.peaceLocked = false;
      this.prevTwoFingerDist = null;
      this.prevThumbIndexDist = null;
      this.prevIndexMiddleDist = null;
      this.twoFingerRefDist = null;
      this.gestureState = GESTURE_STATE.OPEN_HAND_ROTATION;
    } else {
      this.twoFingerZoomActive = false;
      this.peaceLocked = false;
      this.prevTwoFingerDist = null;
      this.prevThumbIndexDist = null;
      this.prevIndexMiddleDist = null;
      this.twoFingerRefDist = null;
      this.gestureState = GESTURE_STATE.IDLE;
    }

    // Pass pose to state machine
    this.state.update(stable, changed, snapped, t);
    return snapped;
  }

  handVisible(t) { return t - this.lastHandT < 0.35; }

  // keyboard / UI fallbacks (also handy while tuning gestures)
  keySnap(t) { this.state.update(this.pose, false, true, t); }
  keyPose(pose, t) { this.state.update(pose, true, false, t); }
  tick(t) { this.state.update(this.pose, false, false, t); }     // timers (DISSOLVE -> IDLE) without camera input
}
