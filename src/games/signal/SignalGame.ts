import Phaser from 'phaser';
import { SignalGardenScene } from './SignalGardenScene';
import { loadProgress, saveProgress } from '../../shared/storage';
import type { GameContext } from '../../app/AppShell';

export class SignalGame {
  private game: Phaser.Game | null = null;
  private scene: SignalGardenScene | null = null;
  private level = 0;

  mount(ctx: GameContext) {
    const progress = loadProgress('signal-garden');
    this.level = progress.clearedStages.length;
    this.scene = new SignalGardenScene(this.level);
    this.scene.onExit = (r) => {
      if (r.cleared) {
        const p = loadProgress('signal-garden');
        if (!p.clearedStages.includes(this.level)) p.clearedStages.push(this.level);
        if (r.score && (!p.bestScore || r.score > p.bestScore)) p.bestScore = r.score;
        saveProgress('signal-garden', p);
      }
      ctx.onExit({ gameId: 'signal-garden', score: r.score, time: r.time, cleared: r.cleared });
    };
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: ctx.container,
      width: ctx.container.clientWidth || window.innerWidth || 800,
      height: ctx.container.clientHeight || window.innerHeight || 600,
      backgroundColor: '#0b1020',
      scene: this.scene,
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
    };
    this.game = new Phaser.Game(config);
  }

  dispose() {
    if (this.game) { this.game.destroy(true); this.game = null; }
    this.scene = null;
  }
}