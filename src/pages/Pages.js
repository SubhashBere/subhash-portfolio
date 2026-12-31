import { PROJECTS, GAMES, SKILLS, EXPERIENCES } from '../data/siteData.js';
import { getTechLogo, MATRIX_HIGHLIGHTS } from '../data/techLogos.js';
import { DEFAULT_SETTINGS, toEmbedUrl, isSafeHttpOrRelativeUrl } from '../services/portfolio.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const MARQUEE_ITEMS = [
  'UNITY 3D', 'ARCORE', 'ARKIT', 'MEDIAPIPE', 'OPENCV',
  'YOLO', 'THREE.JS', 'WEBGL', 'GLSL SHADERS', 'C#', 'PYTHON', 'SOCKET.IO',
];

function renderFooter(settings = DEFAULT_SETTINGS) {
  return `
    <footer class="w3-footer">
      <span>&copy; 2026 ${esc('SUBHASH BERE')} // XR SOFTWARE ENGINEER</span>
      <span>${esc(settings.location || 'PUNE, INDIA')} &middot; 18.52&deg;N 73.85&deg;E</span>
      <a href="#/admin" style="color:var(--gold);">ADMIN STUDIO &nearr;</a>
    </footer>
  `;
}

/**
 * HOME — Full-viewport live 3D Portal + Dark Reflective GLSL Water + Bento Showcase
 */
export function renderHomePage(projects = PROJECTS, games = GAMES, settings = DEFAULT_SETTINGS) {
  const featured = projects.filter((p) => p.featured).slice(0, 3);
  const displayFeatured = featured.length === 3 ? featured : projects.slice(0, 3);

  return `
    <main>
      <section class="w3-hero" id="w3-hero">
        <div class="w3-hero-vignette" aria-hidden="true"></div>
        <div class="w3-hero-inner">
          <div class="w3-hero-copy">
            <div class="w3-status-pill">
              <span class="w3-status-dot"></span>
              <span data-scramble>${esc(settings.availability || 'AVAILABLE FOR XR / UNITY OPPORTUNITIES')}</span>
            </div>
            <h1 class="w3-headline">
              <span>${esc(settings.hero_title_line1)}</span>
              <span class="hl-gradient">${esc(settings.hero_title_line2)}</span>
            </h1>
            <p class="w3-kicker">${esc(settings.hero_kicker)}</p>
            <div class="w3-cta-row">
              <a href="#/work" class="w3-btn-primary w3-magnetic">Explore Protocol &rarr;</a>
              <a href="#/arcade" class="w3-btn-ghost w3-magnetic">&#9654; Launch Playstation</a>
              <a href="${esc(settings.resume_url || './files/subhash-bere-resume.pdf')}" target="_blank" rel="noopener noreferrer" class="w3-btn-ghost w3-magnetic">CV.PDF &nearr;</a>
            </div>
          </div>

          <div class="w3-telemetry-bar">
            <span>REAL-TIME 3D &middot; <strong>GLSL WATER SHADER</strong> &middot; HOVER / CLICK TO RIPPLE</span>
            <span>LOC // <strong>${esc(settings.location || 'PUNE, INDIA')}</strong></span>
            <span>PRESS <strong>CTRL+K</strong> FOR COMMAND PALETTE</span>
          </div>
        </div>
      </section>

      <div class="w3-marquee" aria-hidden="true">
        <div class="w3-marquee-track">
          ${[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((t) => `<span>${t}<em>//</em></span>`).join('')}
        </div>
      </div>

      <!-- ADVANCED 3D SPATIAL PORTRAIT REVEAL -->
      <section class="id-stage" id="w3-identity-stage" aria-label="Spatial identity reveal">
        <div class="id-ambient-glow" aria-hidden="true"></div>
        <div class="id-spatial-grid" aria-hidden="true"></div>

        <div class="id-rig">
          <div class="id-ghost-wrap" aria-hidden="true">
            <div class="id-ghost-top">SUBHASH BERE</div>
            <div class="id-ghost-bot">XR ARCHITECT</div>
          </div>

          <div class="id-centerpiece">
            <div class="id-gimbal id-gimbal--outer" aria-hidden="true"></div>
            <div class="id-gimbal id-gimbal--inner" aria-hidden="true"></div>
            <div class="id-reticle-corners" aria-hidden="true">
              <span></span><span></span><span></span><span></span>
            </div>
            <div class="id-portrait-mask">
              <img
                class="id-portrait-img"
                src="./images/subhash-bere.png"
                alt="Subhash Bere — XR Software Engineer"
              />
              <div class="id-portrait-grade" aria-hidden="true"></div>
              <div class="id-scanline" aria-hidden="true"></div>
            </div>
            <div class="id-hud-chip" aria-hidden="true">ID // VERIFIED · XR-2026</div>
          </div>

          <div class="id-callout id-callout--tl">
            <span class="id-c-idx">01 // ENGINE</span>
            <strong>Unity 3D &amp; C#</strong>
            <p>Real-time AR/VR architecture tuned for 120+ FPS.</p>
          </div>

          <div class="id-callout id-callout--tr">
            <span class="id-c-idx">02 // VISION</span>
            <strong>OpenCV · YOLO · MediaPipe</strong>
            <p>Hand, face &amp; body tracking fused into live worlds.</p>
          </div>

          <div class="id-callout id-callout--bl">
            <span class="id-c-idx">03 // WEBXR</span>
            <strong>Three.js &amp; GLSL Shaders</strong>
            <p>Cinematic browser experiences with zero bloat.</p>
          </div>

          <div class="id-callout id-callout--br">
            <span class="id-c-idx">04 // BASE</span>
            <strong>Pune, India</strong>
            <p>4.5+ years shipping interactive tech.</p>
          </div>
        </div>

        <div class="id-progress-bar" aria-hidden="true">
          <span class="id-progress-fill"></span>
        </div>
      </section>

      <section class="w3-section">
        <div class="w3-container">
          <div class="w3-sec-head">
            <div>
              <p class="w3-eyebrow">01 // SELECTED ARTIFACTS</p>
              <h2 class="w3-h2">Featured <span>Projects</span></h2>
              <p class="w3-lead">Production XR, spatial computing, and computer-vision experiences engineered for real-time performance.</p>
            </div>
            <a href="#/work" class="w3-btn-ghost">View Full Archive (${projects.length}) &rarr;</a>
          </div>

          <div class="w3-bento-grid">
            ${displayFeatured
              .map(
                (p, i) => `
              <a href="#/work/${esc(p.slug || p.id)}" class="w3-bento-card" style="background-image:url('${esc(p.image)}');">
                <div class="w3-card-top">
                  <span class="w3-idx">0${i + 1} / 0${displayFeatured.length}</span>
                  <span class="w3-badge">${esc(p.badge)}</span>
                </div>
                <div>
                  <h3>${esc(p.title)}</h3>
                  <p>${esc(p.subtitle || p.description)}</p>
                  <div class="w3-tag-row">${(p.tags || []).slice(0, 3).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
                </div>
              </a>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <section class="w3-section w3-section--alt">
        <div class="w3-container w3-utility-grid">
          <div class="w3-card">
            <div class="w3-card-top">
              <div>
                <p class="w3-eyebrow">02 // PLAYSTATION LAB</p>
                <h3 class="w3-h2" style="font-size:1.85rem;">Play the <span>Experience</span></h3>
              </div>
              <a href="#/arcade" class="w3-btn-ghost">Open Lab &nearr;</a>
            </div>
            <div class="w3-mini-games">
              ${games
                .slice(0, 3)
                .map(
                  (g) => `
                <a href="#/play/${esc(g.slug || g.id)}" class="w3-mini-game" style="background-image:${g.image ? `url('${esc(g.image)}')` : g.gradient};">
                  <span>${esc(g.title)}</span>
                </a>`
                )
                .join('')}
            </div>
          </div>

          <div class="w3-card">
            <p class="w3-eyebrow">03 // PROOF OF WORK</p>
            <h3 class="w3-h2" style="font-size:1.85rem;">Telemetry <span>Summary</span></h3>
            <div class="w3-metrics-row">
              <div class="w3-metric"><strong>4.5+</strong><span>Yrs Exp</span></div>
              <div class="w3-metric"><strong>12+</strong><span>XR Builds</span></div>
              <div class="w3-metric"><strong>120+</strong><span>FPS CV</span></div>
            </div>
          </div>
        </div>
      </section>
      ${renderFooter(settings)}
    </main>
  `;
}

export function renderWorkPage(projects = PROJECTS) {
  return `
    <main>
      <section class="w3-inner-hero">
        <div class="w3-container">
          <p class="w3-eyebrow">01 // ARCHIVE</p>
          <h1>Selected <em>Work</em></h1>
          <p class="w3-lead">AR, VR, computer-vision, and phygital experiences engineered with Unity 3D, WebGL, and real-time tracking.</p>
          <div class="filter-bar" role="group" aria-label="Filter projects">
            <button type="button" class="filter-pill" data-filter="all" aria-pressed="true">All (${projects.length})</button>
            <button type="button" class="filter-pill" data-filter="ar" aria-pressed="false">AR</button>
            <button type="button" class="filter-pill" data-filter="vr" aria-pressed="false">VR</button>
            <button type="button" class="filter-pill" data-filter="phygital" aria-pressed="false">Phygital</button>
            <button type="button" class="filter-pill" data-filter="webxr" aria-pressed="false">WebXR</button>
          </div>
        </div>
      </section>
      <section class="w3-section">
        <div class="w3-container w3-bento-grid">
          ${projects
            .map(
              (p, i) => `
            <a href="#/work/${esc(p.slug || p.id)}" class="w3-bento-card archive-card" data-category="${esc(p.category)}" style="background-image:url('${esc(p.image)}');">
              <div class="w3-card-top">
                <span class="w3-idx">${String(i + 1).padStart(2, '0')}</span>
                <span class="w3-badge">${esc(p.badge)}</span>
              </div>
              <div>
                <h3>${esc(p.title)}</h3>
                <p>${esc(p.description)}</p>
                <div class="w3-tag-row">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
              </div>
            </a>`
            )
            .join('')}
        </div>
      </section>
      ${renderFooter()}
    </main>
  `;
}

export function renderProjectDetailPage(project, media = [], allProjects = PROJECTS) {
  if (!project) {
    return `<main><section class="w3-inner-hero"><div class="w3-container"><h1>Project <em>Not Found</em></h1><a href="#/work" class="w3-btn-ghost">&larr; Back to Work</a></div></section></main>`;
  }
  const related = allProjects.filter((p) => p.id !== project.id).slice(0, 3);
  const heroEmbed = toEmbedUrl(project.video_url || project.link_url);
  const galleryImages = media.filter((m) => m.media_type === 'image');

  return `
    <main>
      <section class="w3-inner-hero">
        <div class="w3-container">
          <a href="#/work" class="w3-eyebrow">&larr; ALL PROJECTS</a>
          <h1 style="margin-top:0.65rem;">${esc(project.title)}</h1>
          <p class="w3-lead">${esc(project.description)}</p>
          <div class="w3-tag-row" style="margin-top:1.2rem;">${(project.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
          <div class="w3-cta-row" style="margin-top:1.5rem;">
            ${project.demo_url && isSafeHttpOrRelativeUrl(project.demo_url) ? `<a href="${esc(project.demo_url)}" target="_blank" rel="noopener noreferrer" class="w3-btn-primary">Live Demo &nearr;</a>` : ''}
            ${project.github_url && isSafeHttpOrRelativeUrl(project.github_url) ? `<a href="${esc(project.github_url)}" target="_blank" rel="noopener noreferrer" class="w3-btn-ghost">Source Code &nearr;</a>` : ''}
          </div>
        </div>
      </section>
      <section class="w3-section">
        <div class="w3-container case-study-layout">
          <div>
            <div class="case-cover-frame"><img src="${esc(project.image)}" alt="${esc(project.title)}" /></div>
            <div class="case-block"><h2>Overview</h2><p>${esc(project.full_description || project.description)}</p></div>
            ${project.implementation ? `<div class="case-block"><h2>Technical Implementation</h2><p>${esc(project.implementation)}</p></div>` : ''}
            ${project.challenges ? `<div class="case-block"><h2>Challenges &amp; Solutions</h2><p>${esc(project.challenges)}</p></div>` : ''}
            ${heroEmbed ? `<div class="case-block"><h2>Demo Video</h2><div class="video-frame"><iframe src="${esc(heroEmbed)}" allowfullscreen loading="lazy"></iframe></div></div>` : ''}
            ${galleryImages.length ? `<div class="case-block"><h2>Gallery</h2><div class="case-gallery">${galleryImages.map((g) => `<figure class="gallery-fig"><img src="${esc(g.url)}" alt="${esc(g.caption || project.title)}" loading="lazy" /></figure>`).join('')}</div></div>` : ''}
          </div>
          <aside class="w3-card case-meta-card">
            <p class="w3-eyebrow">METADATA</p>
            <dl>
              <div><dt>Category</dt><dd>${esc(project.badge)}</dd></div>
              ${project.role ? `<div><dt>Role</dt><dd>${esc(project.role)}</dd></div>` : ''}
              ${project.duration ? `<div><dt>Duration</dt><dd>${esc(project.duration)}</dd></div>` : ''}
              <div><dt>Status</dt><dd>${esc(project.status || 'Completed')}</dd></div>
            </dl>
            <a href="#/contact" class="w3-btn-primary" style="width:100%; justify-content:center; margin-top:1.5rem;">Start a Project &rarr;</a>
          </aside>
        </div>
      </section>
      <section class="w3-section w3-section--alt">
        <div class="w3-container">
          <p class="w3-eyebrow">MORE ARTIFACTS</p>
          <h2 class="w3-h2" style="margin-bottom:2rem;">Related <span>Work</span></h2>
          <div class="w3-bento-grid">
            ${related.map((r, i) => `<a href="#/work/${esc(r.slug || r.id)}" class="w3-bento-card" style="background-image:url('${esc(r.image)}');"><div class="w3-card-top"><span class="w3-idx">0${i + 1}</span><span class="w3-badge">${esc(r.badge)}</span></div><div><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p></div></a>`).join('')}
          </div>
        </div>
      </section>
      ${renderFooter()}
    </main>
  `;
}

export function renderAboutPage(experiences = EXPERIENCES, settings = DEFAULT_SETTINGS) {
  return `
    <main>
      <section class="w3-inner-hero">
        <div class="w3-container">
          <p class="w3-eyebrow">02 // DOSSIER</p>
          <h1>Beyond the Screen.<br/><em>Into Experience.</em></h1>
          <p class="w3-lead">XR Software Engineer with 4.5+ years building real-time 3D, AR/VR, and computer-vision-driven interactive systems.</p>
        </div>
      </section>
      <section class="w3-section">
        <div class="w3-container about-split">
          <div class="portrait-card"><img src="./images/subhash-bere.png" alt="Portrait of Subhash Bere" /></div>
          <div>
            <p class="w3-eyebrow">PROFILE</p>
            <h2 class="w3-h2" style="margin-bottom:1rem;">Subhash <span>Bere</span></h2>
            <p class="w3-lead" style="margin-bottom:1.5rem;">Innovative Unity3D &amp; Computer Vision Developer specialized in real-time motion-tracking pipelines (OpenCV/Python, YOLO, MediaPipe) integrated into Unity (C#) for mobile, VR, and WebGL experiences.</p>
            <div class="w3-metrics-row">
              <div class="w3-metric"><strong>4.5+</strong><span>Years Exp</span></div>
              <div class="w3-metric"><strong>12+</strong><span>XR Projects</span></div>
              <div class="w3-metric"><strong>120+</strong><span>FPS CV</span></div>
            </div>
            <div style="margin-top:1.75rem;">
              <a href="${esc(settings.resume_url || './files/subhash-bere-resume.pdf')}" target="_blank" rel="noopener noreferrer" class="w3-btn-primary">Download Resume (PDF) &nearr;</a>
            </div>
          </div>
        </div>
      </section>
      <section class="w3-section w3-section--alt">
        <div class="w3-container">
          <p class="w3-eyebrow">TIMELINE</p>
          <h2 class="w3-h2" style="margin-bottom:2rem;">Professional <span>Journey</span></h2>
          <div class="timeline-list">
            ${experiences.map((e) => `
              <article class="tl-card">
                <div class="tl-period">${esc(e.period)}</div>
                <div>
                  <h3 style="font-family:var(--font-display); font-size:1.35rem;">${esc(e.role)}</h3>
                  <div class="tl-company">${esc(e.company)}${e.location ? ` // ${esc(e.location)}` : ''}</div>
                  <p style="color:var(--ink-soft); font-size:0.92rem; line-height:1.65;">${esc(e.summary)}</p>
                </div>
              </article>`).join('')}
          </div>
        </div>
      </section>
      ${renderFooter(settings)}
    </main>
  `;
}

export function renderExpertisePage(skills = SKILLS) {
  const allTechPills = ['Unity', 'Unreal Engine', 'AR / VR', 'Computer Vision', 'Three.js', 'WebGL', 'Python', 'C#'];
  return `
    <main>
      <section class="w3-inner-hero matrix-hero">
        <div class="w3-container matrix-hero-grid">
          <div>
            <p class="w3-eyebrow">03 // EXPERTISE</p>
            <h1 class="matrix-title">Technical<br/><span>Matrix</span></h1>
            <p class="w3-lead">Spatial engineering, computer vision, WebGL shaders, and real-time systems across mobile, standalone VR, and web.</p>
          </div>
          <div class="matrix-orbit-showcase" aria-hidden="true">
            <div class="matrix-ring"></div>
            <div class="matrix-core-cube">
              ${getTechLogo('Unity')}
              <span>Unity</span>
            </div>
            ${MATRIX_HIGHLIGHTS.slice(1, 5)
              .map(
                (item, idx) => `
              <div class="matrix-float-tile matrix-float-tile--${idx + 1}">
                ${getTechLogo(item.label)}
                <span>${esc(item.label)}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <section class="w3-section">
        <div class="w3-container">
          <div class="skills-page-grid">
            ${skills
              .map(
                (s, i) => `
              <div class="w3-card skill-panel matrix-card">
                <div class="w3-card-top">
                  <span class="w3-idx">${String(i + 1).padStart(2, '0')}</span>
                  <span class="w3-badge">${(s.items || []).length} TOOLS</span>
                </div>
                <h3 style="font-family:var(--font-display); font-size:1.45rem; margin-top:0.65rem;">${esc(s.group)}</h3>
                <ul class="tech-logo-list">
                  ${(s.items || [])
                    .map(
                      (item) => `
                    <li class="tech-logo-item">
                      <span class="tech-logo-icon">${getTechLogo(item)}</span>
                      <span class="tech-logo-name">${esc(item)}</span>
                    </li>`
                    )
                    .join('')}
                </ul>
                <a href="#/work" class="matrix-explore-link">Explore Projects &rarr;</a>
              </div>`
              )
              .join('')}
          </div>

          <div class="matrix-bottom-strip">
            <span class="matrix-strip-label">Turn Ideas Into Immersive Reality</span>
            <div class="matrix-pill-row">
              ${allTechPills.map((t) => `<span class="matrix-pill">${esc(t)}</span>`).join('')}
            </div>
            <a href="#/contact" class="w3-btn-ghost">Let&apos;s Build Something Amazing &rarr;</a>
          </div>
        </div>
      </section>
      ${renderFooter()}
    </main>
  `;
}

export function renderArcadePage(games = GAMES) {
  return `
    <main>
      <section class="w3-inner-hero">
        <div class="w3-container">
          <p class="w3-eyebrow">04 // PLAYSTATION LAB</p>
          <h1>Interactive <em>Playground</em></h1>
          <p class="w3-lead">Launch real hand-tracked and WebGL experiences inside an isolated sandbox. Builds load strictly on demand.</p>
        </div>
      </section>
      <section class="w3-section">
        <div class="w3-container w3-bento-grid">
          ${games.map((g, i) => `
            <a href="#/play/${esc(g.slug || g.id)}" class="w3-bento-card" style="background-image:${g.image ? `url('${esc(g.image)}')` : g.gradient};">
              <div class="w3-card-top">
                <span class="w3-idx">GAME // 0${i + 1}</span>
                <span class="w3-badge">${esc(g.status)}</span>
              </div>
              <div>
                <h3>${esc(g.title)}</h3>
                <p>${esc(g.instructions)}</p>
                <span class="w3-eyebrow" style="color:var(--ice);">${g.url ? '&#9654; OPEN LAUNCHER' : 'R2 SETUP INFO'}</span>
              </div>
            </a>`).join('')}
        </div>
      </section>
      ${renderFooter()}
    </main>
  `;
}

export function renderGameDetailPage(game) {
  if (!game) {
    return `<main><section class="w3-inner-hero"><div class="w3-container"><h1>Game <em>Not Found</em></h1><a href="#/arcade" class="w3-btn-ghost">&larr; Playground</a></div></section></main>`;
  }
  const hasUrl = Boolean(game.url && isSafeHttpOrRelativeUrl(game.url));
  return `
    <main>
      <section class="w3-inner-hero">
        <div class="w3-container">
          <a href="#/arcade" class="w3-eyebrow">&larr; PLAYSTATION LAB</a>
          <h1 style="margin-top:0.65rem;">${esc(game.title)}</h1>
          <p class="w3-lead">${esc(game.instructions)}</p>
          <div class="w3-cta-row" style="margin-top:1.5rem;">
            ${hasUrl ? `<button type="button" class="w3-btn-primary" data-launch-game="${esc(game.id)}">&#9654; Launch Fullscreen Sandbox</button>` : ''}
            <a href="#/arcade" class="w3-btn-ghost">All Games</a>
          </div>
        </div>
      </section>
      <section class="w3-section">
        <div class="w3-container case-study-layout">
          <div>
            <div class="w3-card" style="padding:2rem;">
              ${hasUrl ? `<p class="w3-lead" style="margin-bottom:1.25rem;">Click launch to mount the isolated game iframe cleanly on demand.</p><button type="button" class="w3-btn-primary" data-launch-game="${esc(game.id)}">&#9654; Play ${esc(game.title)}</button>` : `<p class="w3-eyebrow">HOSTED BUILD PENDING</p><p class="w3-lead">${esc(game.note || 'Add a hosted URL in /#/admin/games.')}</p>`}
            </div>
            ${game.requires_webcam ? `<div class="w3-card" style="margin-top:1.25rem;"><p class="w3-eyebrow">WEBCAM PRIVACY</p><p style="color:var(--ink-soft); font-size:0.9rem;">${esc(game.privacy_note || 'Camera runs locally in your browser. No video leaves your device.')}</p></div>` : ''}
          </div>
          <aside class="w3-card case-meta-card">
            <p class="w3-eyebrow">SPECS</p>
            <dl>
              <div><dt>Runtime</dt><dd>${esc(game.embed_type === 'unity_webgl' ? 'Unity WebGL' : 'HTML5 Browser')}</dd></div>
              <div><dt>Platforms</dt><dd>${esc((game.platforms || ['Desktop']).join(', '))}</dd></div>
              <div><dt>Input</dt><dd>${esc((game.input_methods || ['Mouse', 'Touch']).join(', '))}</dd></div>
              <div><dt>Webcam</dt><dd>${game.requires_webcam ? 'Optional (Local)' : 'None'}</dd></div>
            </dl>
          </aside>
        </div>
      </section>
      ${renderFooter()}
    </main>
  `;
}

export function renderContactPage(settings = DEFAULT_SETTINGS) {
  return `
    <main>
      <section class="w3-inner-hero">
        <div class="w3-container">
          <p class="w3-eyebrow">05 // TRANSMISSION</p>
          <h1>Initiate <em>Contact</em></h1>
          <p class="w3-lead">Send a project brief or role inquiry — complete the transmission to trigger the 3D celebration sequence.</p>
        </div>
      </section>
      <section class="w3-section">
        <div class="w3-container contact-split">
          <div class="contact-info-list">
            <a href="mailto:${esc(settings.email)}" class="info-row"><span>Email</span><strong>${esc(settings.email)}</strong></a>
            <a href="tel:${esc(String(settings.phone).replace(/\s+/g, ''))}" class="info-row"><span>Phone</span><strong>${esc(settings.phone)}</strong></a>
            <div class="info-row"><span>Location</span><strong>${esc(settings.location)}</strong></div>
            ${settings.github_url ? `<a href="${esc(settings.github_url)}" target="_blank" rel="noopener noreferrer" class="info-row"><span>GitHub</span><strong>Profile &nearr;</strong></a>` : ''}
            ${settings.linkedin_url ? `<a href="${esc(settings.linkedin_url)}" target="_blank" rel="noopener noreferrer" class="info-row"><span>LinkedIn</span><strong>Connect &nearr;</strong></a>` : ''}
            <a href="${esc(settings.resume_url || './files/subhash-bere-resume.pdf')}" target="_blank" rel="noopener noreferrer" class="info-row"><span>Resume</span><strong>Download PDF &nearr;</strong></a>
          </div>
          <form id="contact-form" class="contact-glass-form">
            <label>Name <input type="text" name="name" placeholder="Your name" required /></label>
            <label>Email <input type="email" name="email" placeholder="you@studio.com" required /></label>
            <label>Message <textarea name="message" placeholder="Tell me about your XR project or role..." required></textarea></label>
            <button type="submit" class="w3-btn-primary" style="justify-content:center;">Transmit Message &rarr;</button>
            <p id="contact-status" class="form-status" role="status"></p>
          </form>
        </div>
      </section>
      ${renderFooter(settings)}
    </main>
  `;
}
