import React, { Suspense } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { colors } from '../design/tokens';

const PortfolioScene3D = React.lazy(() =>
  import('../components/PortfolioScene3D').then((module) => ({ default: module.PortfolioScene3D })),
);

export const Hero: React.FC = () => (
  <section className="hero" id="home" style={{ backgroundColor: colors.background }}>
    <ErrorBoundary fallback={<div className="hero-fallback">Loading 3D…</div>}>
      <Suspense fallback={<div className="hero-loading">Loading…</div>}>
        <PortfolioScene3D />
      </Suspense>
    </ErrorBoundary>
    <div className="hero-overlay">
      <h1 className="hero-title">Subhash Bere</h1>
      <p className="hero-subtitle">Unity XR • Computer Vision • Interaction Designer</p>
    </div>
  </section>
);
