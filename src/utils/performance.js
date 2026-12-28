/**
 * Rolling FPS and frame-time telemetry monitor with adaptive tier recommendation.
 */
export class PerformanceMonitor {
  constructor({ onSample, onRecommendDowngrade } = {}) {
    this.onSample = onSample;
    this.onRecommendDowngrade = onRecommendDowngrade;
    this.frames = 0;
    this.elapsed = 0;
    this.lastFps = 60;
    this.lastFrameMs = 16.6;
    this.lowFpsStreak = 0;
    this.autoAdapted = false;
  }

  tick(deltaSeconds, rendererInfo) {
    const ms = deltaSeconds * 1000;
    this.lastFrameMs = this.lastFrameMs * 0.9 + ms * 0.1;
    this.frames += 1;
    this.elapsed += deltaSeconds;

    if (this.elapsed >= 0.5) {
      this.lastFps = Math.round(this.frames / this.elapsed);
      this.frames = 0;
      this.elapsed = 0;

      if (this.lastFps < 42) {
        this.lowFpsStreak += 1;
      } else {
        this.lowFpsStreak = 0;
      }

      if (!this.autoAdapted && this.lowFpsStreak >= 6 && this.onRecommendDowngrade) {
        this.autoAdapted = true;
        this.onRecommendDowngrade(this.lastFps);
      }

      if (this.onSample) {
        this.onSample({
          fps: this.lastFps,
          frameMs: this.lastFrameMs,
          calls: rendererInfo?.render?.calls ?? 0,
          triangles: rendererInfo?.render?.triangles ?? 0,
        });
      }
    }
  }
}
