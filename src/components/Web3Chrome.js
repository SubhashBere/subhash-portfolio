/**
 * Web3 Spatial UI Chrome:
 * - Fast geometric calibration preloader (runs once per session)
 * - Subtle kinetic character scramble effect
 * - Magnetic CTA button physics
 * - Ctrl+K / ⌘K Command Palette for instant keyboard navigation
 */

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_+#';

export function runCalibrationPreloader() {
  if (sessionStorage.getItem('w3_booted') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  sessionStorage.setItem('w3_booted', '1');

  const el = document.createElement('div');
  el.className = 'w3-preloader';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="w3-pre-inner">
      <div class="w3-pre-reticle"></div>
      <div class="w3-pre-label">INITIALIZING XR REALM</div>
      <div class="w3-pre-pct" id="w3-pre-pct">00%</div>
    </div>
  `;
  document.body.appendChild(el);

  const pctEl = el.querySelector('#w3-pre-pct');
  let pct = 0;
  const timer = setInterval(() => {
    pct = Math.min(100, pct + Math.floor(14 + Math.random() * 18));
    if (pctEl) pctEl.textContent = `${String(pct).padStart(2, '0')}%`;
    if (pct >= 100) {
      clearInterval(timer);
      el.classList.add('is-done');
      setTimeout(() => el.remove(), 420);
    }
  }, 60);
}

export function scrambleText(el, finalText, duration = 480) {
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const start = performance.now();
  function frame(now) {
    const progress = Math.min(1, (now - start) / duration);
    const resolved = Math.floor(progress * finalText.length);
    let out = '';
    for (let i = 0; i < finalText.length; i++) {
      const ch = finalText[i];
      if (ch === ' ' || ch === '\n') { out += ch; continue; }
      out += i < resolved ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    }
    el.textContent = out;
    if (progress < 1) requestAnimationFrame(frame);
    else el.textContent = finalText;
  }
  requestAnimationFrame(frame);
}

export function bindMagneticButtons(root = document) {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  root.querySelectorAll('.w3-magnetic').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.22;
      const y = (e.clientY - r.top - r.height / 2) * 0.22;
      btn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
}

export function bindSpotlightCards(root = document) {
  root.querySelectorAll('.w3-card, .w3-bento-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      card.style.setProperty('--sx', `${px.toFixed(1)}%`);
      card.style.setProperty('--sy', `${py.toFixed(1)}%`);
    });
  });
}

export function initCommandPalette({ getItems }) {
  let modal = null;

  function close() {
    if (modal) { modal.remove(); modal = null; }
  }

  function open() {
    if (modal) { close(); return; }
    const items = getItems();

    modal = document.createElement('div');
    modal.className = 'w3-cmd-overlay';
    modal.innerHTML = `
      <div class="w3-cmd-box" role="dialog" aria-modal="true" aria-label="Command Palette">
        <div class="w3-cmd-input-wrap">
          <span class="w3-cmd-prefix">&gt;_</span>
          <input type="text" id="w3-cmd-input" placeholder="Search routes, projects, games..." autocomplete="off" />
          <kbd>ESC</kbd>
        </div>
        <div class="w3-cmd-list" id="w3-cmd-list"></div>
      </div>
    `;
    document.body.appendChild(modal);

    const input = modal.querySelector('#w3-cmd-input');
    const list = modal.querySelector('#w3-cmd-list');

    function render(query = '') {
      const q = query.trim().toLowerCase();
      const filtered = items.filter(
        (it) => !q || it.label.toLowerCase().includes(q) || it.group.toLowerCase().includes(q)
      );
      list.innerHTML = filtered.length
        ? filtered
            .map(
              (it) => `
            <a href="${it.href}" class="w3-cmd-item" ${it.external ? 'target="_blank" rel="noopener noreferrer"' : ''}>
              <span class="w3-cmd-item-lbl">${it.label}</span>
              <span class="w3-cmd-item-grp">${it.group}</span>
            </a>`
            )
            .join('')
        : '<div class="w3-cmd-empty">No matching commands.</div>';

      list.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
    }

    render('');
    input.focus();
    input.addEventListener('input', (e) => render(e.target.value));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
  }

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      open();
    } else if (e.key === 'Escape' && modal) {
      close();
    }
  });

  document.getElementById('w3-cmd-trigger')?.addEventListener('click', open);
  return { open, close };
}
