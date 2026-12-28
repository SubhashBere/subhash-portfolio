import { Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminPage } from './pages/AdminPage';
import { PublicPortfolio } from './pages/PublicPortfolio';

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<PublicPortfolio />} />
      </Routes>
    </ErrorBoundary>
  );
}
