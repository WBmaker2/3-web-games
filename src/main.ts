import './styles.css';
import { AppShell } from './app/AppShell';
import { EchoGame } from './games/echo/EchoGame';
import { SignalGame } from './games/signal/SignalGame';
import { OrbitGame } from './games/orbit/OrbitGame';

const root = document.getElementById('app')!;
const shell = new AppShell(root);

shell.onGameStart = (gameId: string) => {
  let game: { mount: (ctx: any) => void; dispose: () => void };
  if (gameId === 'echo-drift') game = new EchoGame();
  else if (gameId === 'signal-garden') game = new SignalGame();
  else game = new OrbitGame();
  shell.startGame(gameId, game);
};

// expose for debugging
(window as any).shell = shell;