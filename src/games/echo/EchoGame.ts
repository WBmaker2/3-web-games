import Phaser from 'phaser';
import { EchoDriftScene } from './EchoDriftScene';
import { loadProgress, saveProgress } from '../../shared/storage';
import type { GameContext } from '../../app/AppShell';

export class EchoGame {
  private game: Phaser.Game | null = null;
  private scene: EchoDriftScene | null = null;
  private level = 0;
  private controlsEl: HTMLElement | null = null;

  mount(ctx: GameContext) {
    const progress = loadProgress('echo-drift');
    this.level = progress.clearedStages.length;
    this.scene = new EchoDriftScene(this.level);
    this.scene.onExit = (r) => {
      if (r.cleared) {
        const p = loadProgress('echo-drift');
        if (!p.clearedStages.includes(this.level)) p.clearedStages.push(this.level);
        if (r.time && (!p.bestTime || r.time < p.bestTime)) p.bestTime = r.time;
        saveProgress('echo-drift', p);
      }
      ctx.onExit({ gameId: 'echo-drift', score: r.score, time: r.time, cleared: r.cleared });
    };
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: ctx.container,
      width: ctx.container.clientWidth || window.innerWidth || 800,
      height: ctx.container.clientHeight || window.innerHeight || 600,
      backgroundColor: '#0b1020',
      physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 900 }, debug: false } },
      scene: this.scene,
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
    };
    this.game = new Phaser.Game(config);
    this.addMobileControls(ctx.container);
  }

  private addMobileControls(container: HTMLElement) {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:absolute;bottom:12px;left:12px;right:12px;display:flex;justify-content:space-between;pointer-events:none;z-index:6;';
    const left = document.createElement('button');
    left.textContent = '◀';
    const right = document.createElement('button');
    right.textContent = '▶';
    const jump = document.createElement('button');
    jump.textContent = 'Jump';
    [left, right, jump].forEach((b) => {
      b.style.cssText = 'pointer-events:auto;padding:12px 16px;border-radius:8px;border:none;background:rgba(94,234,212,.8);color:#0b1020;font-weight:700;';
    });
    const leftGroup = document.createElement('div');
    leftGroup.style.cssText = 'display:flex;gap:8px;';
    leftGroup.appendChild(left); leftGroup.appendChild(right);
    wrap.appendChild(leftGroup);
    wrap.appendChild(jump);
    container.appendChild(wrap);
    this.controlsEl = wrap;
    const scene = () => this.scene;
    left.addEventListener('pointerdown', () => { if (scene()) scene()!.touchLeft = true; });
    left.addEventListener('pointerup', () => { if (scene()) scene()!.touchLeft = false; });
    left.addEventListener('pointerleave', () => { if (scene()) scene()!.touchLeft = false; });
    right.addEventListener('pointerdown', () => { if (scene()) scene()!.touchRight = true; });
    right.addEventListener('pointerup', () => { if (scene()) scene()!.touchRight = false; });
    right.addEventListener('pointerleave', () => { if (scene()) scene()!.touchRight = false; });
    jump.addEventListener('pointerdown', () => { if (scene()) scene()!.touchJump = true; });
  }

  dispose() {
    if (this.controlsEl && this.controlsEl.parentNode) this.controlsEl.parentNode.removeChild(this.controlsEl);
    this.controlsEl = null;
    if (this.game) { this.game.destroy(true); this.game = null; }
    this.scene = null;
  }
}