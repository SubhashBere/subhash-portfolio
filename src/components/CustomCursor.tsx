import React, { useEffect, useState } from 'react';
import { colors } from '../design/tokens';

export const CustomCursor: React.FC = () => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const motionPref = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerPref = window.matchMedia('(pointer: fine)');
    const update = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
    };

    if (!motionPref.matches && pointerPref.matches) {
      window.addEventListener('mousemove', update);
      window.addEventListener('mouseenter', () => setVisible(true));
      window.addEventListener('mouseleave', () => setVisible(false));
    } else {
      setVisible(false);
    }

    return () => {
      window.removeEventListener('mousemove', update);
      window.removeEventListener('mouseenter', () => setVisible(true));
      window.removeEventListener('mouseleave', () => setVisible(false));
    };
  }, []);

  if (!visible) return null;

  const style: React.CSSProperties = {
    left: position.x + 12,
    top: position.y + 12,
    background: colors.primaryGold,
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    position: 'fixed',
    pointerEvents: 'none',
    transform: 'translate(-50%, -50%)',
    zIndex: 9999,
    mixBlendMode: 'difference',
  };

  return <div style={style} aria-hidden="true" />;
};
