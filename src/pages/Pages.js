import { PROJECTS, GAMES, SKILLS, EXPERIENCES } from '../data/siteData.js';

function techIconSvg(label) {
  const icons = {
    Unity: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2l8 4.5v9L12 20l-8-4.5v-9L12 2z"/><path d="M12 22V12M20 6.5L12 12 4 6.5"/></svg>`,
    CV: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#1E88E5" stroke-width="2"><circle cx="12" cy="7" r="3.5"/><circle cx="7" cy="16" r="3.5" stroke="#43A047"/><circle cx="17" cy="16" r="3.5" stroke="#E53935"/></svg>`,
    PY: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#3776AB" stroke-width="1.9"><path d="M12 3c-4 0-3.8 1.8-3.8 1.8v2h4v1H6.5S4 7.5 4 12s2.2 4.3 2.2 4.3H8v-2s-.1-2.2 2.2-2.2h3.8s2.1 0 2.1-2V5.3S16.4 3 12 3z"/><path d="M12 21c4 0 3.8-1.8 3.8-1.8v-2h-4v-1h5.7S20 16.5 20 12s-2.2-4.3-2.2-4.3H16v2s.1 2.2-2.2 2.2H10s-2.1 0-2.1 2v4.8S7.6 21 12 21z" stroke="#E6B800"/></svg>`,
    WebXR: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#202124" stroke-width="1.8"><polygon points="12 3 21 19 3 19"/><line x1="12" y1="3" x2="12" y2="19"/></svg>`,
    CS: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#6B4C9A" stroke-width="2"><path d="M15.5 8.5a5 5 0 100 7"/><path d="M18.5 9.5v5M21 9.5v5M17.5 11h4.5M17.5 13h4.5"/></svg>`,
  };
  return icons[label] || label;
}

/**
 * HOME PAGE — STRICTLY clean above-the-fold showcase matching the reference image.
 */
export function renderHomePage(projects = PROJECTS, games = GAMES) {
  const featured = projects.filter((p) => p.featured).slice(0, 3);
  const displayFeatured = featured.length === 3 ? featured : projects.slice(0, 3);

  return `
    <main class="home-stage" style="background-image: url('./images/hero-realm-bg.jpg');">
      <div class="home-veil" aria-hidden="true"></div>
      <div class="home-content">
        <section class="home-hero-copy">
          <h1 class="home-headline">
            <span class="hl-top">BUILDING WORLDS</span>
            <span class="hl-bot">BEYOND REALITY.</span>
          </h1>
          <p class="home-kicker">XR SOFTWARE ENGINEER &bull; IMMERSIVE EXPERIENCE DEVELOPER</p>
          <div class="home-ctas">
            <a href="#/work" class="btn-dark-pill">EXPLORE MY WORK <span aria-hidden="true">&rarr;</span></a>
            <a href="#/arcade" class="btn-light-pill">
              <span class="play-ring" aria-hidden="true">&#9654;</span>
              <span>Play Demo</span>
            </a>
          </div>
        </section>

        <section class="home-lower">
          <div class="lower-head">
            <div>
              <h2>Featured Projects</h2>
              <p>From Concept to Immersion</p>
            </div>
            <a href="#/work" class="view-all-link">
              <span>View All Projects</span>
              <span class="circle-arrow" aria-hidden="true">&rarr;</span>
            </a>
          </div>

          <div class="home-featured-grid">
            ${displayFeatured
              .map(
                (p) => `
              <a href="#/work" class="glass-project-card" style="background-image: url('${p.image}');">
                <span class="glass-badge">${p.badge}</span>
                <div class="glass-card-bottom">
                  <div>
                    <h3>${p.title}</h3>
                    <p>${p.subtitle || p.description}</p>
                  </div>
                  <span class="card-arrow" aria-hidden="true">&rsaquo;</span>
                </div>
              </a>
            `
              )
              .join('')}
          </div>

          <div class="utility-bar">
            <div class="utility-arcade">
              <div class="utility-arcade-copy">
                <h4>PLAY THE EXPERIENCE.</h4>
                <p>Try our browser games and feel the magic.</p>
              </div>
              <a href="#/arcade" class="btn-games-pill">&#9654; Play Now</a>
              <div class="utility-thumbs">
                ${games
                  .slice(0, 3)
                  .map(
                    (g) => `
                  <button
                    type="button"
                    class="mini-game-card"
                    style="background-image: ${g.image ? `url('${g.image}')` : g.gradient};"
                    data-launch-game="${g.id}"
                  >
                    <span>${g.shortTitle}</span>
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="utility-skills">
              <div>
                <h4>My Skills</h4>
                <p>Cutting-Edge Technologies</p>
              </div>
              <div class="skill-circles">
                <a href="#/expertise" class="skill-circle" title="Unity 3D">${techIconSvg('Unity')}</a>
                <a href="#/expertise" class="skill-circle" title="OpenCV / Computer Vision">${techIconSvg('CV')}</a>
                <a href="#/expertise" class="skill-circle" title="Python">${techIconSvg('PY')}</a>
                <a href="#/expertise" class="skill-circle" title="Three.js / WebXR">${techIconSvg('WebXR')}</a>
                <a href="#/expertise" class="skill-circle" title="C#">${techIconSvg('CS')}</a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  `;
}

/**
 * WORK PAGE — Full filterable project archive.
 */
export function renderWorkPage(projects = PROJECTS) {
  return `
    <main class="inner-page">
      <section class="inner-hero-banner" style="background-image: url('./images/hero-realm-bg.jpg');">
        <div class="inner-hero-veil"></div>
        <div class="inner-container">
          <p class="eyebrow">01 &middot; Selected Archive</p>
          <h1>Immersive <em>Work</em></h1>
          <p class="lead">AR, VR, computer-vision, and phygital experiences engineered with Unity 3D, WebGL, and real-time tracking.</p>
          <div class="filter-bar" role="group" aria-label="Filter projects">
            <button type="button" class="filter-pill" data-filter="all" aria-pressed="true">All (${projects.length})</button>
            <button type="button" class="filter-pill" data-filter="ar" aria-pressed="false">AR</button>
            <button type="button" class="filter-pill" data-filter="vr" aria-pressed="false">VR</button>
            <button type="button" class="filter-pill" data-filter="phygital" aria-pressed="false">Phygital</button>
          </div>
        </div>
      </section>

      <section class="inner-section">
        <div class="inner-container">
          <div class="archive-grid">
            ${projects
              .map(
                (p) => `
              <article class="archive-card" data-category="${p.category}">
                <div class="archive-img" style="background-image: url('${p.image}');">
                  <span class="glass-badge">${p.badge}</span>
                </div>
                <div class="archive-body">
                  <h3>${p.title}</h3>
                  <p>${p.description}</p>
                  <div class="tag-row">${(p.tags || []).map((t) => `<span>${t}</span>`).join('')}</div>
                </div>
              </article>
            `
              )
              .join('')}
          </div>
        </div>
      </section>
    </main>
  `;
}

/**
 * ABOUT PAGE — Portrait, bio, stats, and CV-accurate career timeline.
 */
export function renderAboutPage() {
  return `
    <main class="inner-page">
      <section class="inner-hero-banner" style="background-image: url('./images/hero-xr-hud.jpg');">
        <div class="inner-hero-veil"></div>
        <div class="inner-container">
          <p class="eyebrow">02 &middot; About / My Universe</p>
          <h1>Beyond the Screen.<br/><em>Into Experience.</em></h1>
          <p class="lead">XR Software Engineer with 4.5+ years building real-time 3D, AR/VR, and computer-vision-driven interactive systems.</p>
        </div>
      </section>

      <section class="inner-section">
        <div class="inner-container about-split">
          <div class="portrait-card">
            <img src="./images/subhash-bere.png" alt="Portrait of Subhash Bere" />
          </div>
          <div>
            <h2>Subhash Bere</h2>
            <p class="bio-text">
              Innovative Unity3D &amp; Computer Vision Developer with 4.5+ years of professional experience, including nearly 2 years driving AR/VR and phygital game innovations. Specialized in real-time motion-tracking pipelines (OpenCV/Python, YOLO, MediaPipe) integrated into Unity (C#) for mobile, VR, and WebGL experiences.
            </p>
            <div class="stats-strip">
              <div><strong>4.5+</strong><span>Years Experience</span></div>
              <div><strong>12+</strong><span>XR &amp; 3D Projects</span></div>
              <div><strong>120+</strong><span>FPS Pipelines</span></div>
            </div>
            <div style="margin-top:1.75rem;">
              <a href="./files/subhash-bere-resume.pdf" target="_blank" rel="noopener noreferrer" class="btn-dark-pill">
                Download Full Resume (PDF) &nearr;
              </a>
            </div>
          </div>
        </div>
      </section>

      <section class="inner-section inner-section--tint">
        <div class="inner-container">
          <p class="eyebrow">Career Timeline</p>
          <h2 class="sub-h2">Professional Journey</h2>
          <div class="timeline-list">
            ${EXPERIENCES.map(
              (e) => `
              <article class="tl-card">
                <div class="tl-period">${e.period}</div>
                <div>
                  <h3>${e.role}</h3>
                  <div class="tl-company">${e.company}</div>
                  <p>${e.summary}</p>
                </div>
              </article>
            `
            ).join('')}
          </div>
        </div>
      </section>
    </main>
  `;
}

/**
 * EXPERTISE PAGE — Interactive capability pillars.
 */
export function renderExpertisePage() {
  return `
    <main class="inner-page">
      <section class="inner-hero-banner" style="background-image: url('./images/hero-xr-hud.jpg');">
        <div class="inner-hero-veil"></div>
        <div class="inner-container">
          <p class="eyebrow">03 &middot; Technical Expertise</p>
          <h1>Tools Shaped by <em>Practice</em></h1>
          <p class="lead">Combining spatial engineering, computer vision, WebGL shaders, and real-time optimization across mobile, standalone VR, and browser.</p>
        </div>
      </section>

      <section class="inner-section">
        <div class="inner-container skills-page-grid">
          ${SKILLS.map(
            (s) => `
            <div class="skill-panel">
              <h3>${s.group}</h3>
              <ul>${s.items.map((i) => `<li>${i}</li>`).join('')}</ul>
            </div>
          `
          ).join('')}
        </div>
      </section>
    </main>
  `;
}

/**
 * ARCADE PAGE — Playable browser game showcase with click-to-load sandbox.
 */
export function renderArcadePage(games = GAMES) {
  return `
    <main class="inner-page">
      <section class="inner-hero-banner" style="background-image: url('./images/hero-realm-bg.jpg');">
        <div class="inner-hero-veil"></div>
        <div class="inner-container">
          <p class="eyebrow">04 &middot; Play the Experience</p>
          <h1>Browser Game <em>Arcade</em></h1>
          <p class="lead">Launch playable hand-tracked and interactive browser experiences directly inside an isolated fullscreen sandbox. Games load only when you click Play.</p>
        </div>
      </section>

      <section class="inner-section">
        <div class="inner-container archive-grid">
          ${games
            .map(
              (g) => `
            <article class="archive-card">
              <div class="archive-img" style="background-image: ${g.image ? `url('${g.image}')` : g.gradient};">
                <span class="glass-badge">${g.status}</span>
              </div>
              <div class="archive-body">
                <h3>${g.title}</h3>
                <p>${g.instructions}</p>
                <div style="margin-top:1rem;">
                  <button type="button" class="btn-dark-pill" data-launch-game="${g.id}">
                    &#9654; Play Now
                  </button>
                </div>
              </div>
            </article>
          `
            )
            .join('')}
        </div>
      </section>
    </main>
  `;
}

/**
 * CONTACT PAGE — Direct contact links & message form.
 */
export function renderContactPage() {
  return `
    <main class="inner-page">
      <section class="inner-hero-banner" style="background-image: url('./images/hero-realm-bg.jpg');">
        <div class="inner-hero-veil"></div>
        <div class="inner-container">
          <p class="eyebrow">05 &middot; Let&apos;s Connect</p>
          <h1>Have an Idea<br/><em>Beyond Reality?</em></h1>
          <p class="lead">Open to XR software engineering roles, AR/VR products, interactive installations, and computer-vision collaborations.</p>
        </div>
      </section>

      <section class="inner-section">
        <div class="inner-container contact-split">
          <div class="contact-info-list">
            <a href="mailto:subhashbere1@gmail.com" class="info-row"><span>Email</span><strong>subhashbere1@gmail.com</strong></a>
            <a href="tel:+917775044459" class="info-row"><span>Phone</span><strong>+91 777 5044 459</strong></a>
            <div class="info-row"><span>Location</span><strong>Pune, India</strong></div>
            <a href="./files/subhash-bere-resume.pdf" target="_blank" rel="noopener noreferrer" class="info-row"><span>Resume</span><strong>Download PDF &nearr;</strong></a>
          </div>
          <form id="contact-form" class="contact-glass-form">
            <label>Name <input type="text" name="name" placeholder="Your name" required /></label>
            <label>Email <input type="email" name="email" placeholder="you@studio.com" required /></label>
            <label>Message <textarea name="message" placeholder="Tell me about your XR project or role..." required></textarea></label>
            <button type="submit" class="btn-dark-pill">Send Message &rarr;</button>
            <p id="contact-status" class="form-status" role="status"></p>
          </form>
        </div>
      </section>
    </main>
  `;
}
