import { useEffect, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { QuizScreen } from './components/QuizScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { loadSettings, saveSettings } from './quiz/settings';
import type { SessionTiming } from './quiz/timer';
import type { AnswerRecord, Settings } from './quiz/types';

type Screen =
  | { name: 'settings' }
  | { name: 'quiz'; session: number }
  | { name: 'results'; records: AnswerRecord[]; timing: SessionTiming };

export function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [screen, setScreen] = useState<Screen>({ name: 'settings' });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen.name]);

  // AMOLED black: on <html>, so the page background and the browser/system bars follow it.
  useEffect(() => {
    document.documentElement.classList.toggle('amoled', settings.amoled);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.amoled ? '#000000' : '#141210');
  }, [settings.amoled]);

  function updateSettings(next: Settings) {
    setSettings(next);
    saveSettings(next);
  }

  function startQuiz() {
    // A new session number remounts the quiz, so "Play again" starts fresh.
    setScreen({ name: 'quiz', session: Date.now() });
  }

  return (
    <div className={`app app-${screen.name}`}>
      {/* The main menu puts the header inside its own scrolling page. */}
      {screen.name !== 'settings' && <AppHeader />}

      <main>
        {screen.name === 'settings' && (
          <SettingsScreen settings={settings} onChange={updateSettings} onStart={startQuiz} />
        )}
        {screen.name === 'quiz' && (
          <QuizScreen
            key={screen.session}
            settings={settings}
            onFinish={(records, timing) => setScreen({ name: 'results', records, timing })}
          />
        )}
        {screen.name === 'results' && (
          <ResultsScreen
            records={screen.records}
            timing={screen.timing}
            onPlayAgain={startQuiz}
            onChangeSettings={() => setScreen({ name: 'settings' })}
          />
        )}
      </main>
    </div>
  );
}
