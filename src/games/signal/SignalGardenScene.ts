import Phaser from 'phaser';

const FREQS = [220, 330, 440, 550, 660];
const TARGET = [440, 550, 660];

interface Puzzle { target: number[]; maxNodes: number; }
const PUZZLES: Puzzle[] = [
  { target: [440, 550, 660], maxNodes: 5 },
  { target: [220, 330, 440], maxNodes: 4 },
  { target: [330, 550, 660], maxNodes: 4 },
];

export class SignalGardenScene extends Phaser.Scene {
  levelIndex: number;
  slots: { x: number; y: number; freq: number | null; rect: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text }[] = [];
  plant!: Phaser.GameObjects.Rectangle;
  plantHeight = 0;
  targetHeight = 100;
  audioCtx: AudioContext | null = null;
  oscillators: OscillatorNode[] = [];
  gain: GainNode | null = null;
  analyser: AnalyserNode | null = null;
  onExit: (r: { score: number; time: number; cleared: boolean }) => void = () => {};
  startTime = 0;
  cleared = false;
  maxNodes = 5;
  target: number[] = [];
  activeCount = 0;

  constructor(levelIndex = 0) {
    super('SignalGarden');
    this.levelIndex = Math.min(Math.max(levelIndex, 0), PUZZLES.length - 1);
    const p = PUZZLES[this.levelIndex];
    this.maxNodes = p.maxNodes;
    this.target = p.target;
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.setBackgroundColor('#0b1020');

    // slots
    const cols = 5;
    const startX = 60;
    const startY = h - 120;
    for (let i = 0; i < this.maxNodes; i++) {
      const x = startX + i * 90;
      const y = startY;
      const rect = this.add.rectangle(x, y, 70, 70, 0x121a33).setStrokeStyle(2, 0x2a3558).setInteractive();
      const label = this.add.text(x, y, '빈 슬롯', { fontSize: '11px', color: '#94a3b8' }).setOrigin(0.5);
      const slot = { x, y, freq: null as number | null, rect, label };
      this.slots.push(slot);
      rect.on('pointerdown', () => this.cycleSlot(slot));
    }

    // plant
    this.plant = this.add.rectangle(w / 2, h - 160, 30, 10, 0x22c55e).setOrigin(0.5, 1);

    // target line
    this.add.rectangle(w / 2, h - 160 - this.targetHeight, w * 0.4, 2, 0xfacc15);

    this.add.text(8, 8, `Signal Garden L${this.levelIndex + 1} - 목표: ${this.target.join(', ')} Hz`, { fontSize: '12px', color: '#94a3b8' });

    // audio context lazy
    this.input.once('pointerdown', () => this.ensureAudio());

    this.startTime = this.time.now;
  }

  ensureAudio() {
    if (this.audioCtx) return;
    this.audioCtx = new AudioContext();
    this.gain = this.audioCtx.createGain();
    this.gain.gain.value = 0.15;
    this.analyser = this.audioCtx.createAnalyser();
    this.gain.connect(this.analyser);
    this.analyser.connect(this.audioCtx.destination);
  }

  rebuildAudio() {
    if (!this.audioCtx || !this.gain) return;
    // stop old oscillators
    this.oscillators.forEach((o) => { try { o.stop(); } catch {} });
    this.oscillators = [];
    this.slots.forEach((s) => {
      if (s.freq !== null) {
        const osc = this.audioCtx!.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = s.freq;
        osc.connect(this.gain!);
        osc.start();
        this.oscillators.push(osc);
      }
    });
  }

  cycleSlot(slot: { freq: number | null; rect: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text }) {
    this.ensureAudio();
    const idx = slot.freq === null ? 0 : FREQS.indexOf(slot.freq) + 1;
    if (idx >= FREQS.length) slot.freq = null;
    else slot.freq = FREQS[idx];
    this.updateSlotVisual(slot);
    this.rebuildAudio();
  }

  updateSlotVisual(slot: { freq: number | null; rect: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text }) {
    if (slot.freq === null) {
      slot.rect.setFillStyle(0x121a33);
      slot.label.setText('빈 슬롯');
    } else {
      const i = FREQS.indexOf(slot.freq);
      const colors = [0x3b82f6, 0x06b6d4, 0x22c55e, 0xeab308, 0xf472b6];
      slot.rect.setFillStyle(colors[i]);
      slot.label.setText(slot.freq + 'Hz');
    }
  }

  isTargetCombo(): boolean {
    const active = this.slots.map((s) => s.freq).filter((f) => f !== null) as number[];
    return this.target.every((t) => active.includes(t));
  }

  update() {
    if (this.cleared) return;
    // growth
    if (this.isTargetCombo()) {
      this.plantHeight = Math.min(this.targetHeight, this.plantHeight + 0.5);
    } else {
      this.plantHeight = Math.max(0, this.plantHeight - 0.2);
    }
    this.plant.width = 30;
    this.plant.height = Math.max(4, this.plantHeight);
    this.plant.y = this.scale.height - 160;

    if (this.plantHeight >= this.targetHeight) {
      this.finish(true);
    }
  }

  finish(cleared: boolean) {
    if (this.cleared) return;
    this.cleared = true;
    const time = (this.time.now - this.startTime) / 1000;
    const score = cleared ? Math.max(100, 1000 - Math.floor(time * 5)) : 0;
    this.onExit({ score, time, cleared });
  }
}