// Real-Time Scientific & Mechanical Animation Engine
// Drives biological, mechanical, astronomical, and robotic animations.

export class AnimationManager {
  constructor() {
    this.playing = true;
    this.speed = 1.0;
    this.time = 0;
    this.activeType = null;
    this.state = {};
  }

  update(dt, modelName) {
    if (!this.playing) return this.state;
    const effectiveDt = dt * this.speed;
    this.time += effectiveDt;

    const name = (modelName || '').toLowerCase();

    // 1. Biological: Cardiac Cycle (Systole & Diastole)
    if (name.includes('heart')) {
      const bpm = 72;
      const cycle = ((this.time * bpm) / 60) % 1.0; // 0 to 1
      // Wiggers diagram approximation: Ventricular systole (~0.3 of cycle) + Diastole (~0.7)
      const systole = cycle < 0.35 ? Math.sin((cycle / 0.35) * Math.PI) : 0;
      const atrialSystole = cycle > 0.85 ? Math.sin(((cycle - 0.85) / 0.15) * Math.PI) * 0.4 : 0;
      this.activeType = 'biological_heart';
      this.state = {
        type: 'heart',
        ventricleContraction: systole,
        atriumContraction: atrialSystole,
        overallScale: 1.0 - 0.12 * systole - 0.05 * atrialSystole,
        bloodFlowVelocity: systole > 0.1 ? 1.0 : 0.2,
        aorticValveOpen: systole > 0.2,
        mitralValveOpen: cycle > 0.4 && cycle < 0.85
      };
    }
    // 2. Biological: Respiratory Pulmonary Cycle
    else if (name.includes('lung')) {
      const respRate = 14; // breaths per minute
      const period = 60 / respRate;
      const phase = (this.time % period) / period;
      const breath = 0.5 * (1 - Math.cos(2 * Math.PI * phase));
      this.activeType = 'biological_lungs';
      this.state = {
        type: 'lungs',
        expansion: breath,
        diaphragmDescent: breath * 0.25,
        airwayFlow: Math.sin(2 * Math.PI * phase),
        overallScale: 1.0 + 0.14 * breath
      };
    }
    // 3. Biological: Renal Filtration Pathway
    else if (name.includes('kidney')) {
      const filtrationRate = 1.2; // Hz
      const pulse = 0.5 * (1 + Math.sin(2 * Math.PI * filtrationRate * this.time));
      this.activeType = 'biological_kidney';
      this.state = {
        type: 'kidney',
        filtrationPulse: pulse,
        tubularFlow: (this.time * 0.8) % 1.0,
        pelvisPeristalsis: Math.sin(this.time * 2.0)
      };
    }
    // 4. Mechanical: Internal Combustion Engine (Pistons & Crankshaft)
    else if (name.includes('engine') || name.includes('v8')) {
      const rpm = 3000;
      const crankAngle = (this.time * ((rpm * 2 * Math.PI) / 60)) % (2 * Math.PI);
      // 4-cylinder firing order 1-3-4-2 (0, 180, 540, 360 deg)
      const p1 = Math.cos(crankAngle);
      const p2 = Math.cos(crankAngle + Math.PI);
      const p3 = Math.cos(crankAngle + Math.PI * 1.5);
      const p4 = Math.cos(crankAngle + Math.PI * 0.5);
      this.activeType = 'mechanical_engine';
      this.state = {
        type: 'engine',
        crankAngle,
        pistons: [p1, p2, p3, p4],
        camshaftAngle: crankAngle * 0.5,
        valveIntake: Math.max(0, Math.sin(crankAngle * 0.5)),
        valveExhaust: Math.max(0, -Math.sin(crankAngle * 0.5))
      };
    }
    // 5. Aerospace: Turbofan Jet Engine
    else if (name.includes('turbofan') || name.includes('jet')) {
      const fanSpeed = this.time * 24.0;
      const coreSpeed = this.time * 48.0;
      this.activeType = 'aerospace_turbofan';
      this.state = {
        type: 'turbofan',
        fanAngle: fanSpeed % (2 * Math.PI),
        coreAngle: coreSpeed % (2 * Math.PI),
        exhaustVelocity: 1.5 + 0.2 * Math.sin(this.time * 10)
      };
    }
    // 6. Horology: Mechanical Watch Escapement
    else if (name.includes('watch')) {
      const freq = 4.0; // 4 Hz (28,800 bph)
      const balance = Math.sin(2 * Math.PI * freq * this.time);
      this.activeType = 'mechanical_watch';
      this.state = {
        type: 'watch',
        balanceAngle: balance * 0.85,
        palletFork: Math.sign(balance),
        escapeWheelStep: Math.floor(this.time * freq * 2) % 60
      };
    }
    // 7. General / Orbital
    else {
      this.activeType = 'general_rotation';
      this.state = {
        type: 'general',
        rotation: (this.time * 0.5) % (2 * Math.PI),
        orbit: (this.time * 0.2) % (2 * Math.PI)
      };
    }

    return this.state;
  }

  togglePlay() {
    this.playing = !this.playing;
    return this.playing;
  }

  setSpeed(s) {
    this.speed = Math.max(0.1, Math.min(5.0, s));
  }

  reset() {
    this.time = 0;
  }
}

export const animationManager = new AnimationManager();
