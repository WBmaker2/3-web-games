import { loadSettings, saveSettings, saveLastGame, loadLastGame, loadProgress, type Settings } from '../shared/storage';
import { UPDATE_LOG } from '../shared/updates';

export type View = 'menu' | 'settings' | 'game' | 'result';

export interface GameContext {
  container: HTMLElement;
  settings: Settings;
  onExit: (result?: GameResult) => void;
}

export interface GameResult {
  gameId: string;
  score: number;
  time: number;
  cleared: boolean;
}

export class AppShell {
  root: HTMLElement;
  settings: Settings;
  views: Record<View, HTMLElement> = {} as any;
  currentGame: { dispose: () => void } | null = null;
  onGameStart: (gameId: string) => void = () => {};
  onSettingsChange: (s: Settings) => void = () => {};

  constructor(root: HTMLElement) {
    this.root = root;
    this.settings = loadSettings();
    this.build();
  }

  build() {
    const app = this.root;
    app.innerHTML = '';
    const make = (id: string, view: View) => {
      const el = document.createElement('div');
      el.id = id;
      el.className = 'view';
      app.appendChild(el);
      this.views[view] = el;
      return el;
    };
    make('view-menu', 'menu');
    make('view-settings', 'settings');
    make('view-game', 'game');
    make('view-result', 'result');
    this.renderMenu();
    this.renderSettings();
    this.show('menu');
  }

  showUpdates() {
    const modal = document.createElement('div');
    modal.className = 'overlay';
    const body = UPDATE_LOG.map((u) => `<h4>${u.date}</h4><ul>${u.items.map((i) => `<li>${i}</li>`).join('')}</ul>`).join('');
    modal.innerHTML = `<div style="background:var(--panel);padding:24px;border-radius:12px;max-width:520px;max-height:70vh;overflow:auto"><h3>업데이트 내역</h3>${body}<button class="btn" id="upd-close" style="margin-top:12px">닫기</button></div>`;
    document.body.appendChild(modal);
    modal.querySelector('#upd-close')?.addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
  }

  show(view: View) {
    (Object.keys(this.views) as View[]).forEach((v) => {
      this.views[v].classList.toggle('active', v === view);
    });
  }

  renderMenu() {
    const el = this.views.menu;
    const last = loadLastGame();
    el.innerHTML = `
      <div class="menu">
        <h1>Web Games Trio</h1>
        <p style="color:var(--muted)">세 가지 게임을 하나의 앱에서 즐기세요</p>
        <div class="cards">
          <div class="card" data-game="echo-drift"><h3>Echo Drift</h3><p>2D 플랫포머 + 잔상 퍼즐</p></div>
          <div class="card" data-game="signal-garden"><h3>Signal Garden</h3><p>오디오/비주얼 퍼즐</p></div>
          <div class="card" data-game="orbit-salvage"><h3>Orbit Salvage</h3><p>3D 우주 인양 시뮬레이션</p></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:16px">
          <button class="btn secondary" id="btn-settings">설정</button>
          <button class="btn secondary" id="btn-updates">업데이트 내역</button>
          ${last ? `<button class="btn secondary" id="btn-continue">이어하기 (${last})</button>` : ''}
        </div>
        <div id="progress-summary" style="margin-top:16px;color:var(--muted);font-size:13px"></div>
      </div>`;
    el.querySelectorAll('.card').forEach((c) => {
      c.addEventListener('click', () => {
        const id = (c as HTMLElement).dataset.game!;
        saveLastGame(id);
        this.onGameStart(id);
      });
    });
    el.querySelector('#btn-settings')?.addEventListener('click', () => this.show('settings'));
    el.querySelector('#btn-updates')?.addEventListener('click', () => this.showUpdates());
    el.querySelector('#btn-continue')?.addEventListener('click', () => {
      if (last) { saveLastGame(last); this.onGameStart(last); }
    });
    const summary = el.querySelector('#progress-summary')!;
    const games = ['echo-drift', 'signal-garden', 'orbit-salvage'];
    summary.textContent = games.map((g) => `${g}: ${loadProgress(g).clearedStages.length} cleared`).join('  |  ');
  }

  renderSettings() {
    const el = this.views.settings;
    const s = this.settings;
    el.innerHTML = `
      <div class="menu">
        <div class="settings">
          <h2>설정</h2>
          <label>음량</label>
          <input type="range" min="0" max="1" step="0.05" id="set-volume" value="${s.volume}" />
          <label>그래픽</label>
          <select id="set-graphics">
            <option value="low" ${s.graphics==='low'?'selected':''}>낮음</option>
            <option value="medium" ${s.graphics==='medium'?'selected':''}>보통</option>
            <option value="high" ${s.graphics==='high'?'selected':''}>높음</option>
          </select>
          <label>조작</label>
          <select id="set-controls">
            <option value="keyboard" ${s.controls==='keyboard'?'selected':''}>키보드</option>
            <option value="touch" ${s.controls==='touch'?'selected':''}>터치</option>
          </select>
          <div style="display:flex;gap:8px;margin-top:16px">
            <button class="btn" id="set-save">저장</button>
            <button class="btn secondary" id="set-back">뒤로</button>
          </div>
        </div>
      </div>`;
    el.querySelector('#set-save')?.addEventListener('click', () => {
      const vol = parseFloat((el.querySelector('#set-volume') as HTMLInputElement).value);
      const gfx = (el.querySelector('#set-graphics') as HTMLSelectElement).value as Settings['graphics'];
      const ctrl = (el.querySelector('#set-controls') as HTMLSelectElement).value as Settings['controls'];
      this.settings = { volume: vol, graphics: gfx, controls: ctrl };
      saveSettings(this.settings);
      this.onSettingsChange(this.settings);
      this.show('menu');
      this.renderMenu();
    });
    el.querySelector('#set-back')?.addEventListener('click', () => { this.show('menu'); this.renderMenu(); });
  }

  startGame(gameId: string, game: { mount: (ctx: GameContext) => void; dispose: () => void }) {
    const container = this.views.game;
    container.innerHTML = '<div class="canvas-wrap" id="game-canvas-wrap"></div><div class="hud" id="hud"></div>';
    const wrap = container.querySelector('#game-canvas-wrap') as HTMLElement;
    const ctx: GameContext = {
      container: wrap,
      settings: this.settings,
      onExit: (result) => this.finishGame(result),
    };
    game.mount(ctx);
    this.currentGame = game;
    this.show('game');
  }

  finishGame(result?: GameResult) {
    if (this.currentGame) { this.currentGame.dispose(); this.currentGame = null; }
    const el = this.views.result;
    if (result) {
      el.innerHTML = `
        <div class="menu result">
          <h2>${result.cleared ? '클리어!' : '게임 오버'}</h2>
          <p>점수: ${result.score}</p>
          <p>시간: ${result.time.toFixed(1)}s</p>
          <div style="display:flex;gap:8px;justify-content:center;margin-top:16px">
            <button class="btn" id="res-retry">다시하기</button>
            <button class="btn secondary" id="res-menu">메뉴로</button>
          </div>
        </div>`;
      el.querySelector('#res-retry')?.addEventListener('click', () => {
        saveLastGame(result.gameId);
        this.onGameStart(result.gameId);
      });
      el.querySelector('#res-menu')?.addEventListener('click', () => {
        this.renderMenu();
        this.show('menu');
      });
    } else {
      this.renderMenu();
      this.show('menu');
    }
    this.show('result');
  }
}