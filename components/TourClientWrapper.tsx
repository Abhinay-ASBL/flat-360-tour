'use client';

import dynamic from 'next/dynamic';

// PSV / Three.js are browser-only (WebGL) — disable SSR here
const TourApp = dynamic(() => import('./TourApp'), {
  ssr: false,
  loading: () => <div style={{ background: '#07080b', width: '100vw', height: '100vh' }} />,
});

export default function TourClientWrapper() {
  return <TourApp />;
}
