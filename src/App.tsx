import { useCallback, useEffect, useState } from 'react';
import Landing from './components/landing/Landing';
import Monitor from './components/monitor/Monitor';
import { loadSettings, saveSettings, type Settings } from './lib/settings';

type Route = 'landing' | 'monitor';

function readRoute(): Route {
  return window.location.hash.startsWith('#/monitor') ? 'monitor' : 'landing';
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    const onHashChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const openMonitor = useCallback(() => {
    window.location.hash = '#/monitor';
  }, []);

  const openLanding = useCallback(() => {
    window.location.hash = '#/';
  }, []);

  return (
    <>
      {route === 'monitor' ? (
        <Monitor settings={settings} update={update} onBack={openLanding} />
      ) : (
        <Landing onOpenMonitor={openMonitor} />
      )}
      <a
        className="family-link"
        href="https://erdalbirinci.github.io/SokeriLabs/"
        aria-label="Sokeri Labs home"
      >
        <span aria-hidden="true">←</span> Sokeri Labs
      </a>
    </>
  );
}
