import { PROJECTS, GAMES, SKILLS, EXPERIENCES } from '../data/siteData.js';
import { DEFAULT_SETTINGS, toEmbedUrl, isSafeHttpOrRelativeUrl } from '../services/portfolio.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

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
 * HOME PAGE — Clean above-the-fold showcase with live interactive 3D water overlay.
 */
export function renderHomePage(projects = PROJECTS, games = GAMES, settings = DEFAULT_SETTINGS) {
  const featured = projects.filter((p) => p.featured).slice(0, 3);
  const displayFeatured = featured.length === 3 ? featured : projects.slice(0, 3);

  return `
    <main class="home-stage" style="background-image: url('./images/hero-realm-bg.jpg');">
      <div class="home-veil" aria-hidden="true"></div>
      <div class="home-content">
        <section class="home-hero-copy">
          ${settings.availability ? `<p class="availability-pill"><span class="avail-dot"></span>${esc(settings.availability)}</p>` : ''}
          <h1 class="home-headline">
            <span class="hl-top">${esc(settings.hero_title_line1)}</span>
            <span class="hl-bot">${esc(settings.hero_title_line2)}</span>
          </h1>
          <p class="home-kicker">${esc(settings.hero_kicker)}</p>
          <div class="home-ctas">
            <a href="#/work" class="btn-dark-pill">EXPLORE MY WORK <span aria-hidden="true">&rarr;</span></a>
            <a href="${esc(settings.resume_url || './files/subhash-bere-resume.pdf')}" target="_blank" rel="noopener noreferrer" class="btn-light-pill">
              <span class="play-ring" aria-hidden="true">&#8595;</span>
              <span>Download Resume</span>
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
              <a href="#/work/${esc(p.slug || p.id)}" class="glass-project-card" style="background-image: url('${esc(p.image)}');">
                <span class="glass-badge">${esc(p.badge)}</span>
                <div class="glass-card-bottom">
                  <div>
                    <h3>${esc(p.title)}</h3>
                    <p>${esc(p.subtitle || p.description)}</p>
                  </div>
                  <span class="card-arrow" aria-hidden="true">&rsaquo;</span>
                </div>
              </a>`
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
                  <a
                    href="#/play/${esc(g.slug || g.id)}"
                    class="mini-game-card"
                    style="background-image: ${g.image ? `url('${esc(g.image)}')` : g.gradient};"
                  >
                    <span>${g.shortTitle}</span>
                  </a>`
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
 * WORK PAGE — Filterable project archive linking to full case studies.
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
            <button type="button" class="filter-pill" data-filter="webxr" aria-pressed="false">WebXR</button>
          </div>
        </div>
      </section>

      <section class="inner-section">
        <div class="inner-container">
          <div class="archive-grid">
            ${projects
              .map(
                (p) => `
              <a href="#/work/${esc(p.slug || p.id)}" class="archive-card" data-category="${esc(p.category)}">
                <div class="archive-img" style="background-image: url('${esc(p.image)}');">
                  <span class="glass-badge">${esc(p.badge)}</span>
                </div>
                <div class="archive-body">
                  <h3>${esc(p.title)}</h3>
                  <p>${esc(p.description)}</p>
                  <div class="tag-row">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
                </div>
              </a>`
              )
              .join('')}
          </div>
        </div>
      </section>
    </main>
  `;
}

/**
 * PROJECT CASE STUDY PAGE (#/work/:slug)
 */
export function renderProjectDetailPage(project, media = [], allProjects = PROJECTS) {
  if (!project) {
    return `
      <main class="inner-page">
        <section class="inner-section" style="padding-top:130px; text-align:center;">
          <div class="inner-container">
            <p class="eyebrow">404 &middot; Project Not Found</p>
            <h1 class="sub-h2">We couldn&apos;t find that project.</h1>
            <a href="#/work" class="btn-dark-pill">&larr; Back to Work</a>
          </div>
        </section>
      </main>
    `;
  }

  const related = allProjects.filter((p) => p.id !== project.id).slice(0, 3);
  const heroEmbed = toEmbedUrl(project.video_url || project.link_url);
  const galleryImages = media.filter((m) => m.media_type === 'image');
  const videoItems = media.filter((m) => ['youtube', 'vimeo', 'mp4'].includes(m.media_type));

  return `
    <main class="inner-page">
      <section class="inner-hero-banner" style="background-image: url('${esc(project.image)}');">
        <div class="inner-hero-veil" style="background:linear-gradient(120deg,rgba(248,244,236,0.95) 0%,rgba(248,244,236,0.82) 60%,rgba(248,244,236,0.55) 100%);"></div>
        <div class="inner-container">
          <a href="#/work" class="back-link">&larr; All Projects</a>
          <p class="eyebrow" style="margin-top:0.85rem;">${esc(project.badge)} &middot; ${esc(project.status || 'Completed')}</p>
          <h1>${esc(project.title)}</h1>
          <p class="lead">${esc(project.description)}</p>
          <div class="tag-row" style="margin-top:1.1rem;">${(project.tags || []).map((t) => `<span style="background:#fff;border:1px solid var(--mist);">${esc(t)}</span>`).join('')}</div>
          <div class="home-ctas" style="margin-top:1.6rem;">
            ${project.demo_url && isSafeHttpOrRelativeUrl(project.demo_url) ? `<a href="${esc(project.demo_url)}" target="_blank" rel="noopener noreferrer" class="btn-dark-pill">Live Demo &nearr;</a>` : ''}
            ${project.github_url && isSafeHttpOrRelativeUrl(project.github_url) ? `<a href="${esc(project.github_url)}" target="_blank" rel="noopener noreferrer" class="btn-light-pill">View Source &nearr;</a>` : ''}
          </div>
        </div>
      </section>

      <section class="inner-section">
        <div class="inner-container case-study-layout">
          <div class="case-main">
            <div class="case-cover-frame">
              <img src="${esc(project.image)}" alt="${esc(project.title)}" />
            </div>

            <div class="case-block">
              <h2>Overview</h2>
              <p>${esc(project.full_description || project.description)}</p>
            </div>

            ${project.implementation ? `
              <div class="case-block">
                <h2>Technical Implementation</h2>
                <p>${esc(project.implementation)}</p>
              </div>` : ''}

            ${project.challenges ? `
              <div class="case-block">
                <h2>Challenges &amp; Solutions</h2>
                <p>${esc(project.challenges)}</p>
              </div>` : ''}

            ${heroEmbed ? `
              <div class="case-block">
                <h2>Video Demonstration</h2>
                <div class="video-frame">
                  <iframe src="${esc(heroEmbed)}" title="${esc(project.title)} Video" allowfullscreen loading="lazy"></iframe>
                </div>
              </div>` : ''}

            ${videoItems.map((v) => {
              const emb = toEmbedUrl(v.url);
              if (emb) {
                return `<div class="case-block">${v.caption ? `<p class="dock-sub">${esc(v.caption)}</p>` : ''}<div class="video-frame"><iframe src="${esc(emb)}" allowfullscreen loading="lazy"></iframe></div></div>`;
              }
              return `<div class="case-block">${v.caption ? `<p class="dock-sub">${esc(v.caption)}</p>` : ''}<video controls class="case-video" src="${esc(v.url)}"></video></div>`;
            }).join('')}

            ${galleryImages.length > 0 ? `
              <div class="case-block">
                <h2>Gallery</h2>
                <div class="case-gallery">
                  ${galleryImages.map((img) => `
                    <figure class="gallery-fig">
                      <img src="${esc(img.url)}" alt="${esc(img.caption || project.title)}" loading="lazy" />
                      ${img.caption ? `<figcaption>${esc(img.caption)}</figcaption>` : ''}
                    </figure>`).join('')}
                </div>
              </div>` : ''}
          </div>

          <aside class="case-aside">
            <div class="case-meta-card">
              <h3>Project Details</h3>
              <dl>
                <div><dt>Category</dt><dd>${esc(project.badge)}</dd></div>
                ${project.role ? `<div><dt>Role</dt><dd>${esc(project.role)}</dd></div>` : ''}
                ${project.duration ? `<div><dt>Duration</dt><dd>${esc(project.duration)}</dd></div>` : ''}
                <div><dt>Status</dt><dd>${esc(project.status || 'Completed')}</dd></div>
              </dl>
              <a href="#/contact" class="btn-dark-pill" style="width:100%; justify-content:center; margin-top:1.25rem;">Discuss Similar Project &rarr;</a>
            </div>
          </aside>
        </div>
      </section>

      <section class="inner-section inner-section--tint">
        <div class="inner-container">
          <p class="eyebrow">Explore More</p>
          <h2 class="sub-h2">Related Projects</h2>
          <div class="archive-grid">
            ${related.map((r) => `
              <a href="#/work/${esc(r.slug || r.id)}" class="archive-card">
                <div class="archive-img" style="background-image: url('${esc(r.image)}');"><span class="glass-badge">${esc(r.badge)}</span></div>
                <div class="archive-body"><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p></div>
              </a>`).join('')}
          </div>
        </div>
      </section>
    </main>
  `;
}

/**
 * ABOUT PAGE
 */
export function renderAboutPage(experiences = EXPERIENCES, settings = DEFAULT_SETTINGS) {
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
              <a href="${esc(settings.resume_url || './files/subhash-bere-resume.pdf')}" target="_blank" rel="noopener noreferrer" class="btn-dark-pill">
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
            ${experiences
              .map(
                (e) => `
              <article class="tl-card">
                <div class="tl-period">${esc(e.period)}</div>
                <div>
                  <h3>${esc(e.role)}</h3>
                  <div class="tl-company">${esc(e.company)}${e.location ? ` · ${esc(e.location)}` : ''}</div>
                  <p>${esc(e.summary)}</p>
                </div>
              </article>`
              )
              .join('')}
          </div>
        </div>
      </section>
    </main>
  `;
}

/**
 * EXPERTISE PAGE
 */
export function renderExpertisePage(skills = SKILLS) {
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
          ${skills
            .map(
              (s) => `
            <div class="skill-panel">
              <h3>${esc(s.group)}</h3>
              <ul>${(s.items || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
            </div>`
            )
            .join('')}
        </div>
      </section>
    </main>
  `;
}

/**
 * PLAYGROUND / PLAYSTATION CATALOG (#/arcade or #/play)
 */
export function renderArcadePage(games = GAMES) {
  return `
    <main class="inner-page">
      <section class="inner-hero-banner" style="background-image: url('./images/hero-realm-bg.jpg');">
        <div class="inner-hero-veil"></div>
        <div class="inner-container">
          <p class="eyebrow">04 &middot; Play the Experience</p>
          <h1>Interactive <em>Playground</em></h1>
          <p class="lead">Launch playable hand-tracked and WebGL experiences inside an isolated sandbox. Games load strictly on demand when you click Play.</p>
        </div>
      </section>

      <section class="inner-section">
        <div class="inner-container archive-grid">
          ${games
            .map(
              (g) => `
            <article class="archive-card">
              <div class="archive-img" style="background-image: ${g.image ? `url('${esc(g.image)}')` : g.gradient};">
                <span class="glass-badge">${esc(g.status)}</span>
              </div>
              <div class="archive-body">
                <h3>${esc(g.title)}</h3>
                <p>${esc(g.instructions)}</p>
                <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:1rem;">
                  <a href="#/play/${esc(g.slug || g.id)}" class="btn-dark-pill">
                    ${g.url ? '&#9654; Open Launcher' : 'View Setup Info'}
                  </a>
                </div>
              </div>
            </article>`
            )
            .join('')}
        </div>
      </section>
    </main>
  `;
}

/**
 * PLAYGROUND GAME DETAIL & LAUNCHER (#/play/:slug)
 */
export function renderGameDetailPage(game) {
  if (!game) {
    return `
      <main class="inner-page">
        <section class="inner-section" style="padding-top:130px; text-align:center;">
          <div class="inner-container">
            <p class="eyebrow">404 &middot; Game Not Found</p>
            <h1 class="sub-h2">Game not found.</h1>
            <a href="#/arcade" class="btn-dark-pill">&larr; Back to Playground</a>
          </div>
        </section>
      </main>
    `;
  }

  const hasValidUrl = Boolean(game.url && isSafeHttpOrRelativeUrl(game.url));

  return `
    <main class="inner-page">
      <section class="inner-hero-banner" style="background-image: ${game.image ? `url('${esc(game.image)}')` : game.gradient};">
        <div class="inner-hero-veil"></div>
        <div class="inner-container">
          <a href="#/arcade" class="back-link">&larr; Back to Playground</a>
          <p class="eyebrow" style="margin-top:0.85rem;">${esc(game.category)} &middot; ${esc(game.status)}</p>
          <h1>${esc(game.title)}</h1>
          <p class="lead">${esc(game.instructions)}</p>
          <div class="home-ctas" style="margin-top:1.5rem;">
            ${hasValidUrl ? `<button type="button" class="btn-dark-pill" data-launch-game="${esc(game.id)}">&#9654; Play Now (Fullscreen Ready)</button>` : ''}
            <a href="#/arcade" class="btn-light-pill">All Experiences</a>
          </div>
        </div>
      </section>

      <section class="inner-section">
        <div class="inner-container case-study-layout">
          <div class="case-main">
            ${hasValidUrl ? `
              <div class="game-launch-panel">
                <p style="color:var(--ink-soft); margin-bottom:1rem;">Click <strong>Play Now</strong> to mount the isolated game sandbox on demand — nothing heavy loads until you start.</p>
                <button type="button" class="btn-dark-pill" data-launch-game="${esc(game.id)}">&#9654; Launch ${esc(game.title)}</button>
              </div>` : `
              <div class="admin-callout">
                <strong>Hosted Build Not Linked Yet</strong>
                <p>${esc(game.note || 'Upload this build to Cloudflare R2 or static hosting and configure its URL in /#/admin/games.')}</p>
              </div>`}

            ${game.requires_webcam ? `
              <div class="case-block" style="margin-top:1.5rem;">
                <h2>Webcam Privacy Notice</h2>
                <p>${esc(game.privacy_note || 'This experience uses optional webcam tracking processed locally in your browser. Camera access is only requested after you allow it.')}</p>
              </div>` : ''}
          </div>

          <aside class="case-aside">
            <div class="case-meta-card">
              <h3>Compatibility &amp; Controls</h3>
              <dl>
                <div><dt>Type</dt><dd>${esc(game.embed_type === 'unity_webgl' ? 'Unity WebGL' : 'HTML5 / Browser')}</dd></div>
                <div><dt>Platforms</dt><dd>${esc((game.platforms || ['Desktop']).join(', '))}</dd></div>
                <div><dt>Input</dt><dd>${esc((game.input_methods || ['Mouse', 'Touch']).join(', '))}</dd></div>
                <div><dt>Webcam</dt><dd>${game.requires_webcam ? 'Optional (Local)' : 'Not Required'}</dd></div>
              </dl>
            </div>
          </aside>
        </div>
      </section>
    </main>
  `;
}

/**
 * CONTACT PAGE
 */
export function renderContactPage(settings = DEFAULT_SETTINGS) {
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
            <a href="mailto:${esc(settings.email)}" class="info-row"><span>Email</span><strong>${esc(settings.email)}</strong></a>
            <a href="tel:${esc(String(settings.phone).replace(/\s+/g, ''))}" class="info-row"><span>Phone</span><strong>${esc(settings.phone)}</strong></a>
            <div class="info-row"><span>Location</span><strong>${esc(settings.location)}</strong></div>
            ${settings.github_url ? `<a href="${esc(settings.github_url)}" target="_blank" rel="noopener noreferrer" class="info-row"><span>GitHub</span><strong>View Profile &nearr;</strong></a>` : ''}
            ${settings.linkedin_url ? `<a href="${esc(settings.linkedin_url)}" target="_blank" rel="noopener noreferrer" class="info-row"><span>LinkedIn</span><strong>Connect &nearr;</strong></a>` : ''}
            ${settings.youtube_url ? `<a href="${esc(settings.youtube_url)}" target="_blank" rel="noopener noreferrer" class="info-row"><span>YouTube</span><strong>Watch Demos &nearr;</strong></a>` : ''}
            <a href="${esc(settings.resume_url || './files/subhash-bere-resume.pdf')}" target="_blank" rel="noopener noreferrer" class="info-row"><span>Resume</span><strong>Download PDF &nearr;</strong></a>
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
