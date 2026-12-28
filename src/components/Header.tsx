import { Link } from 'react-router-dom';

export default function Header() {
  return (
    <header className="site-header" style={{
      backdropFilter: 'blur(12px)',
      background: 'rgba(255,255,255,0.2)',
      borderBottom: '1px solid rgba(255,255,255,0.3)',
    }}>
      <nav className="nav-container" style={{ display: 'flex', gap: '1rem', padding: '1rem' }}>
        <Link to="/" className="nav-link">Home</Link>
        <Link to="/projects" className="nav-link">Projects</Link>
        <Link to="/blog" className="nav-link">Blog</Link>
      </nav>
    </header>
  );
}
