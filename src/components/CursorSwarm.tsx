import { useEffect, useRef } from 'react';

type CursorAgent = {
  angle: number;
  phase: number;
  radius: number;
  size: number;
  color: string;
  x: number;
  y: number;
};

type TrailPoint = {
  x: number;
  y: number;
  time: number;
};

const colors = ['#f4bb58', '#7fd0ce', '#f4eee1', '#e88f54', '#83a8cf'];
const agentCount = 14;
const orbitSpeed = 0.72;
const frameInterval = 1000 / 30;

export function CursorSwarm() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (
      !canvas ||
      !context ||
      !window.matchMedia('(pointer: fine)').matches ||
      motionPreference.matches
    ) {
      return;
    }

    const agents: CursorAgent[] = Array.from({ length: agentCount }, (_, index) => ({
      angle: 0,
      phase: (index / agentCount) * Math.PI * 2,
      radius: 0.58 + ((index * 7) % 8) * 0.055,
      size: 7 + (index % 3) * 1.35,
      color: colors[index % colors.length],
      x: 0,
      y: 0,
    }));
    const trail: TrailPoint[] = [];
    const pointer = { x: 0, y: 0, lastMove: 0, inside: false, initialized: false };
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let frameId = 0;
    let loadTimer = 0;
    let pageReady = false;
    let previousFrame = 0;
    let opacity = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const sampleTrail = (time: number): TrailPoint => {
      if (trail.length === 0) return { x: pointer.x, y: pointer.y, time };
      if (time <= trail[0].time) return trail[0];

      for (let index = trail.length - 1; index > 0; index -= 1) {
        const from = trail[index - 1];
        const to = trail[index];
        if (from.time <= time) {
          const span = Math.max(1, to.time - from.time);
          const amount = Math.min(1, (time - from.time) / span);
          return {
            x: from.x + (to.x - from.x) * amount,
            y: from.y + (to.y - from.y) * amount,
            time,
          };
        }
      }

      return trail[trail.length - 1];
    };

    const drawAgent = (agent: CursorAgent, alpha: number) => {
      context.save();
      context.translate(agent.x, agent.y);
      context.rotate(agent.angle);
      context.scale(agent.size / 12, agent.size / 12);
      context.globalAlpha = alpha;
      context.fillStyle = agent.color;
      context.strokeStyle = 'rgba(255, 250, 239, 0.88)';
      context.lineWidth = 1.5;
      context.lineJoin = 'round';
      context.shadowColor = agent.color;
      context.shadowBlur = 4;
      context.beginPath();
      context.moveTo(-3.2, -10.5);
      context.lineTo(7.7, 1.1);
      context.lineTo(2.4, 1.4);
      context.lineTo(5.2, 7.6);
      context.lineTo(2.6, 8.8);
      context.lineTo(-0.4, 2.5);
      context.lineTo(-4.2, 6.1);
      context.closePath();
      context.fill();
      context.stroke();
      context.restore();
    };

    const animate = (time: number) => {
      frameId = 0;
      if (document.hidden || motionPreference.matches || !pointer.initialized || !pageReady) {
        context.clearRect(0, 0, width, height);
        return;
      }

      if (time - previousFrame < frameInterval) {
        frameId = window.requestAnimationFrame(animate);
        return;
      }

      const delta = previousFrame > 0 ? Math.min(time - previousFrame, 48) : frameInterval;
      previousFrame = time;
      const moving = pointer.inside && time - pointer.lastMove < 180;
      const follow = 1 - Math.exp(-delta * (moving ? 0.016 : 0.011));
      const orbitTime = time / 1000;
      const trailSpan = agentCount * 58;
      const firstTrailTime = time - trailSpan;

      if (trail.length > 1 && trail[1].time < firstTrailTime) {
        while (trail.length > 2 && trail[1].time < firstTrailTime) trail.shift();
      }

      const opacityTarget = pointer.inside ? 1 : 0;
      opacity += (opacityTarget - opacity) * (1 - Math.exp(-delta * 0.008));
      context.clearRect(0, 0, width, height);

      if (opacity > 0.01) {
        agents.forEach((agent, index) => {
          let targetX = pointer.x;
          let targetY = pointer.y;
          let targetAngle = 0;

          if (moving) {
            const lag = (index + 1) * 58;
            const position = sampleTrail(time - lag);
            const ahead = sampleTrail(time - lag + 38);
            targetX = position.x;
            targetY = position.y;
            const dx = ahead.x - position.x;
            const dy = ahead.y - position.y;
            targetAngle = Math.hypot(dx, dy) > 0.75
              ? Math.atan2(dy, dx) + Math.PI / 2
              : agent.phase + Math.PI / 2;
          } else {
            const angle = agent.phase + orbitTime * orbitSpeed;
            const radius = Math.min(width, height) * 0.17 * agent.radius;
            targetX += Math.cos(angle) * radius;
            targetY += Math.sin(angle) * radius * 0.78;
            targetAngle = angle + Math.PI / 2;
          }

          agent.x += (targetX - agent.x) * follow;
          agent.y += (targetY - agent.y) * follow;
          const angleDifference = Math.atan2(
            Math.sin(targetAngle - agent.angle),
            Math.cos(targetAngle - agent.angle),
          );
          agent.angle += angleDifference * follow;
          drawAgent(agent, opacity);
        });

        if (pointer.inside || opacity > 0.015) {
          frameId = window.requestAnimationFrame(animate);
        }
      }
    };

    const schedule = () => {
      if (pageReady && !frameId) frameId = window.requestAnimationFrame(animate);
    };

    const handlePageLoad = () => {
      pageReady = true;
      if (pointer.inside) pointer.lastMove = performance.now();
      schedule();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const time = performance.now();
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.lastMove = time;
      pointer.inside = true;
      pointer.initialized = true;
      trail.push({ x: pointer.x, y: pointer.y, time });
      if (trail.length > 180) trail.splice(0, trail.length - 180);
      if (agents[0].x === 0 && agents[0].y === 0) {
        agents.forEach((agent) => {
          agent.x = pointer.x;
          agent.y = pointer.y;
        });
      }
      schedule();
    };

    const handlePointerOut = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.relatedTarget === null) {
        pointer.inside = false;
        schedule();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = 0;
        pointer.inside = false;
        context.clearRect(0, 0, width, height);
      }
    };

    const handleMotionChange = () => {
      if (motionPreference.matches) {
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = 0;
        context.clearRect(0, 0, width, height);
      } else {
        schedule();
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerout', handlePointerOut, { passive: true });
    window.addEventListener('load', handlePageLoad, { once: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    motionPreference.addEventListener('change', handleMotionChange);

    if (document.readyState === 'complete') {
      loadTimer = window.setTimeout(handlePageLoad, 350);
    }

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      if (loadTimer) window.clearTimeout(loadTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerout', handlePointerOut);
      window.removeEventListener('load', handlePageLoad);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionPreference.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="cursor-swarm-canvas" aria-hidden="true" />;
}
