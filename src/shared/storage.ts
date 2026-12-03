export interface Settings {
  volume: number;
  graphics: 'low' | 'medium' | 'high';
  controls: 'keyboard' | 'touch';
}

export const DEFAULT_SETTINGS: Settings = {
  volume: 0.7,
  graphics: 'medium',
  controls: 'keyboard',
};

const SETTINGS_KEY = 'trio.settings';
const PROGRESS_PREFIX = 'trio.progress.';
const LAST_GAME_KEY = 'trio.lastGame';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export interface Progress {
  clearedStages: number[];
  bestTime?: number;
  bestScore?: number;
}

export function loadProgress(gameId: string): Progress {
  try {
    const raw = localStorage.getItem(PROGRESS_PREFIX + gameId);
    if (!raw) return { clearedStages: [] };
    return JSON.parse(raw) as Progress;
  } catch {
    return { clearedStages: [] };
  }
}

export function saveProgress(gameId: string, p: Progress): void {
  localStorage.setItem(PROGRESS_PREFIX + gameId, JSON.stringify(p));
}

export function loadLastGame(): string | null {
  return localStorage.getItem(LAST_GAME_KEY);
}

export function saveLastGame(gameId: string): void {
  localStorage.setItem(LAST_GAME_KEY, gameId);
}