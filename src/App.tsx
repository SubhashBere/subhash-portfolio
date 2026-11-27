import { Route, Routes } from 'react-router-dom';
import { AdminPage } from './pages/AdminPage';
import { PublicPortfolio } from './pages/PublicPortfolio';

import React from 'react';
import { Analytics } from './components/Analytics';
import { CustomCursor } from './components/CustomCursor';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminPage } from './pages/AdminPage';
import { PublicPortfolio } from './pages/PublicPortfolio';
import { Blog } from './pages/Blog';

export default function App() {
  return (
    <ErrorBoundary>
      <Analytics />
      <CustomCursor />
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="*" element={<PublicPortfolio />} />
      </Routes>
    </ErrorBoundary>
  );

  return (
    <Routes>
      <Route path="/admin" element={<AdminPage />} />
      <Route path="*" element={<PublicPortfolio />} />
    </Routes>
  );
}
