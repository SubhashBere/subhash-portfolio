/**
 * Lightweight hash-based SPA router (works cleanly on Vite dev, GitHub Pages, and Vercel).
 */
export class Router {
  constructor(onRouteChange) {
    this.onRouteChange = onRouteChange;
    this._handleHash = () => {
      const route = this.getCurrentRoute();
      this.onRouteChange(route);
    };
  }

  getCurrentRoute() {
    const raw = window.location.hash.replace(/^#/, '') || '/';
    return raw.startsWith('/') ? raw : `/${raw}`;
  }

  navigate(path) {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    if (window.location.hash === `#${normalized}`) {
      this._handleHash();
    } else {
      window.location.hash = normalized;
    }
  }

  start() {
    window.addEventListener('hashchange', this._handleHash);
    this._handleHash();
  }

  destroy() {
    window.removeEventListener('hashchange', this._handleHash);
  }
}
