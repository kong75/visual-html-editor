import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { LandingPage } from './landing-page';
import { BrandMark } from '@visual-html/react';

const EditorPage = lazy(() => import('./editor-page').then((module) => ({ default: module.EditorPage })));
const ControlledPage = lazy(() => import('./controlled-page').then((module) => ({ default: module.ControlledPage })));

type Route = 'landing' | 'editor' | 'controlled';

function routeFromLocation(): Route {
  if (window.location.hash.startsWith('#/controlled')) return 'controlled';
  return window.location.hash.startsWith('#/editor') ? 'editor' : 'landing';
}

export function App() {
  const [route, setRoute] = useState<Route>(routeFromLocation);

  const hasUnsavedChanges = useRef<(() => boolean) | null>(null);
  useEffect(() => {
    const handleRoute = (event: HashChangeEvent) => {
      const next = routeFromLocation();
      if (next !== route && hasUnsavedChanges.current?.() &&
        !window.confirm('Leave the editor and discard your unexported changes?')) {
        window.history.replaceState(window.history.state, '', event.oldURL);
        return;
      }
      setRoute(next);
    };
    window.addEventListener('hashchange', handleRoute);
    return () => window.removeEventListener('hashchange', handleRoute);
  }, [route]);

  useEffect(() => {
    document.title = route === 'landing' ? 'Visual HTML — Make HTML feel alive.' : 'Visual HTML Editor';
  }, [route]);

  return (
    <Suspense fallback={<div className="route-loading" role="status"><span><BrandMark /></span><p>Opening your workspace…</p></div>}>
      {route === 'controlled' ? <ControlledPage /> : route === 'editor' ? <EditorPage hasUnsavedChanges={hasUnsavedChanges} /> : <LandingPage hasUnsavedChanges={hasUnsavedChanges} />}
    </Suspense>
  );
}
