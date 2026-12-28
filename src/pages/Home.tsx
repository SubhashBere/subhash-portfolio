import React from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <section className="home-section" style={{ padding: '4rem', textAlign: 'center' }}>
      <h1 className="hero-title" style={{ fontSize: '3rem', marginBottom: '1rem' }}>Subhash Bere</h1>
      <p className="hero-tagline" style={{ fontSize: '1.25rem', color: '#555' }}>
        XR &amp; Vision‑OS Creator — Building spatial, immersive web experiences.
      </p>
      <div style={{ marginTop: '2rem' }}>
        <Link to="/projects" className="cta-button" style={ctaStyle}>Explore Projects</Link>
        <Link to="/blog" className="cta-button" style={{...ctaStyle, marginLeft: '1rem'}}>Read Blog</Link>
      </div>
    </section>
  );
}

const ctaStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '0.75rem 1.5rem',
  background: 'rgba(255,255,255,0.2)',
  backdropFilter: 'blur(8px)',
  borderRadius: '8px',
  border: '1px solid rgba(255,255,255,0.3)',
  color: '#fff',
  textDecoration: 'none',
  fontWeight: 600,
};
