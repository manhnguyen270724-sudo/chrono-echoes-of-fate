import { useGameStore } from './store/useGameStore';
import { StartScreen } from './pages/StartScreen';
import { GameScreen } from './pages/GameScreen';
import { EndingScreen } from './pages/EndingScreen';

export function App() {
  const screen = useGameStore((s) => s.screen);

  if (screen === 'GAME') {
    return <GameScreen />;
  }

  if (screen === 'ENDING') {
    return <EndingScreen />;
  }

  return <StartScreen />;
}

export default App;
