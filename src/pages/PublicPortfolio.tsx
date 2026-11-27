import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  Box,
  FolderOpen,
  Gamepad2,
  Github,
  Landmark,
  Mail,
  MapPin,
  Menu,
  Mouse,
  Phone,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { CursorReveal } from '../components/CursorReveal';
import { CursorSwarm } from '../components/CursorSwarm';
import {
  capabilities,
  certifications,
  education,
  languages,
  resumePortfolio,
  type Project,
  type PortfolioContent,
} from '../data/portfolio';
import { loadPublicPortfolio } from '../lib/supabase';

const PortfolioScene3D = lazy(() =>
  import('../components/PortfolioScene3D').then((module) => ({ default: module.PortfolioScene3D })),
);

type ProjectFilter = 'all' | 'xr' | 'vision' | 'interaction';

const projectFilters: { id: ProjectFilter; label: string }[] = [
  { id: 'all', label: 'All work' },
  { id: 'xr', label: 'XR / VR' },
  { id: 'vision', label: 'Computer vision' },
  { id: 'interaction', label: 'Interaction' },
];

const updateDepthTilt = (event: ReactPointerEvent<HTMLElement>) => {
  if (
    event.pointerType !== 'mouse' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const bounds = event.currentTarget.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;

  const x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  const y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
  event.currentTarget.style.setProperty('--tilt-x', `${(-y * 4).toFixed(2)}deg`);
  event.currentTarget.style.setProperty('--tilt-y', `${(x * 6).toFixed(2)}deg`);
  event.currentTarget.style.setProperty('--shine-x', `${((x + 1) * 50).toFixed(1)}%`);
  event.currentTarget.style.setProperty('--shine-y', `${((y + 1) * 50).toFixed(1)}%`);
};

const resetDepthTilt = (event: ReactPointerEvent<HTMLElement>) => {
  event.currentTarget.style.setProperty('--tilt-x', '0deg');
  event.currentTarget.style.setProperty('--tilt-y', '0deg');
  event.currentTarget.style.setProperty('--shine-x', '50%');
  event.currentTarget.style.setProperty('--shine-y', '50%');
};

const focusTracks = [
  {
    id: 'immersive',
    label: 'Immersive',
    title: 'Build worlds you can enter.',
    description: 'Unity development across augmented- and virtual-reality applications for training, retail, education, and interactive experiences.',
    skills: ['Unity 3D', 'C#', 'AR Foundation', 'ARCore', 'ARKit'],
  },
  {
    id: 'vision',
    label: 'Computer vision',
    title: 'Give software a view of the real world.',
    description: 'Real-time recognition and tracking work using computer-vision tools, including face, hand, and body tracking.',
    skills: ['OpenCV', 'Python', 'YOLO', 'MediaPipe', 'Real-time tracking'],
  },
  {
    id: 'interaction',
    label: 'Interaction',
    title: 'Connect gestures to digital response.',
    description: 'Interactive work spanning reticle navigation, hand-tracked gameplay, and augmented-reality experiences.',
    skills: ['Reticle interaction', 'Hand tracking', 'Socket.IO', 'REST APIs'],
  },
] as const;

function matchesProjectFilter(project: Project, filter: ProjectFilter) {
  if (filter === 'all') return true;

  const category = project.category.toLowerCase();
  const tags = project.tags.map((tag) => tag.toLowerCase());
  const details = `${project.title} ${project.summary} ${category} ${tags.join(' ')}`.toLowerCase();

  if (filter === 'xr') {
    return /\bvr\b|\bxr\b|virtual/.test(details);
  }
  if (filter === 'vision') {
    return /opencv|yolo|mediapipe|tracking|recognition|computer vision/.test(details);
  }
  return /interactive|game|gesture|reticle|phygital|hand tracking/.test(details);
}

function ProjectArtwork({ index }: { index: number }) {
  const scene = index % 6;

  return (
    <svg className="project-scene" viewBox="0 0 640 360" focusable="false" aria-hidden="true">
      <path className="scene-grid" d="M48 72h544M48 180h544M48 288h544M160 40v280M320 40v280M480 40v280" />
      {scene === 0 && (
        <>
          <path className="scene-landscape" d="M0 238l64-65 42 21 72-92 51 59 76-103 83 113 66-71 65 64 54-45 67 83v158H0z" />
          <path className="scene-landscape" d="M0 266l92-40 56 18 73-36 88 47 78-36 74 31 91-50 88 42v118H0z" />
          <g className="scene-primary">
            <path d="M0 289h640M92 289l95-91m-46 91 81-66m176 66-88-72m160 72-79-84M196 289v-40m246 40v-54" />
            <path className="scene-accent" d="M102 164h34v58h-34m365-70h28v82h-28M87 228h22m360-22h24M275 105h38" />
          </g>
          <g className="scene-avatar">
            <circle cx="520" cy="147" r="15" />
            <path d="M500 168l18-10 18 4 15 18-3 15-12 8 4 29 13 31-16 4-17-25-10-2-10 25-18-3 9-37-4-31 13-21z" />
          </g>
          <path className="scene-avatar-detail" d="M506 137h25m-27 47 15 7 15-5m-17 42 13 4" />
          <path className="scene-accent" d="M466 100h20m-10-10v20M546 112h16m-8-8v16" />
        </>
      )}
      {scene === 1 && (
        <g className="scene-primary">
          <path d="M82 304V96l238-58 238 58v208M82 96l238 94 238-94M320 190v114M126 125v86l83 31V93M514 125v86l-83 31V93M96 286l224-96 224 96M168 304l152-72 152 72" />
          <path d="M175 267v-36l18-10 18 10v36m236 0v-36l18-10 18 10v36M256 266v-24h128v24M269 242v-24h102v24M235 304v-32h170v32" />
          <rect className="scene-window" x="143" y="139" width="57" height="48" rx="2" />
          <rect className="scene-window" x="440" y="139" width="57" height="48" rx="2" />
          <path className="scene-sofa" d="M236 258v-28h18v-14h132v14h18v28h-19v-12H255v12z" />
          <path className="scene-accent" d="M126 125h83M431 125h83M286 190h68M290 272v-42h60v42M272 304h96" />
          <path d="M152 78h336m-290-18 122 30 122-30" />
        </g>
      )}
      {scene === 2 && (
        <g className="scene-primary">
          <path d="M78 306V151a242 242 0 01484 0v155M130 306V153a190 190 0 01380 0v153M100 306h440" />
          <path className="scene-vehicle" d="M137 252h82l21-37h95l28 37h89v39H137z" />
          <path d="M271 215v-28h60l25 28M241 215l25-38h64l26 38M271 177v-24h36v24" />
          <path className="scene-accent" d="M160 112h84m152 0h84M125 306h390M264 215h92" />
          <circle className="scene-wheel" cx="203" cy="252" r="18" />
          <circle className="scene-wheel" cx="379" cy="252" r="18" />
        </g>
      )}
      {scene === 3 && (
        <g className="scene-primary">
          <rect x="162" y="76" width="316" height="208" rx="2" />
          <path d="M214 232V126h212v106M244 206l48-48 38 29 62-55M246 252h146" />
          <circle className="scene-accent" cx="342" cy="168" r="24" />
          <path className="scene-accent" d="M320 168h44m-22-22v44" />
        </g>
      )}
      {scene === 4 && (
        <g className="scene-primary">
          <rect x="210" y="54" width="220" height="252" rx="4" />
          <path d="M320 92v54m-58 5 58-5 58 5m-102 44 44-44 44 44m-86 48 42-48 42 48m-42-48v90" />
          <path className="scene-accent" d="M232 76h-38v38m214-38h38v38M194 246v38h38m198 0h38v-38" />
          <g className="scene-nodes">
            <circle cx="320" cy="92" r="6" /><circle cx="262" cy="151" r="6" />
            <circle cx="378" cy="151" r="6" /><circle cx="276" cy="195" r="6" />
            <circle cx="364" cy="195" r="6" /><circle cx="276" cy="243" r="6" />
            <circle cx="364" cy="243" r="6" />
          </g>
        </g>
      )}
      {scene === 5 && (
        <g className="scene-primary">
          <path className="scene-accent" d="M108 258c84-10 116-108 198-102s115 94 222-46" />
          <circle cx="232" cy="144" r="36" />
          <circle cx="368" cy="222" r="46" />
          <circle cx="454" cy="112" r="28" />
          <path d="M232 108v72m-36-36h72M368 176v92m-46-46h92M454 84v56m-28-28h56" />
          <path d="M128 280h384" />
        </g>
      )}
    </svg>
  );
}

export function PublicPortfolio() {
  const [content, setContent] = useState<PortfolioContent>(resumePortfolio);
  const [cloudError, setCloudError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>('all');
  const [activeFocus, setActiveFocus] = useState<(typeof focusTracks)[number]['id']>('immersive');
  const [pendingProject, setPendingProject] = useState('');

  const filteredProjects = content.projects.filter((project) => matchesProjectFilter(project, projectFilter));
  const activeTrack = focusTracks.find((track) => track.id === activeFocus) ?? focusTracks[0];

  useEffect(() => {
    document.title = 'Subhash Bere — Unity XR & Computer Vision';
    let active = true;

    loadPublicPortfolio()
      .then(({ content: latest }) => {
        if (active) setContent(latest);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setCloudError(
          error instanceof Error
            ? error.message
            : 'The latest portfolio content could not be loaded.',
        );
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const targets = ['home', 'work', 'experience', 'profile', 'contact']
      .map((id) => document.getElementById(id))
      .filter((target): target is HTMLElement => target !== null);
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => left.boundingClientRect.top - right.boundingClientRect.top)[0];
        if (current) setActiveSection(current.target.id);
      },
      { rootMargin: '-28% 0px -62% 0px', threshold: 0 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pendingProject || projectFilter !== 'all') return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`project-${pendingProject}`)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
      });
      setPendingProject('');
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pendingProject, projectFilter]);

  const closeMenu = () => setMenuOpen(false);
  const navigateToSection = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    closeMenu();
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="portfolio-page">
      <Suspense fallback={null}>
        <PortfolioScene3D />
      </Suspense>
      <CursorSwarm />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="nav-dock">
          <a className="brand-lockup" href="#home" onClick={(event) => navigateToSection(event, 'home')} aria-label="Subhash Bere, home">
            <span className="brand-symbol" aria-hidden="true">SB</span>
            <span>SUBHASH BERE<span className="brand-period">.</span></span>
          </a>
          <span className="dock-divider" aria-hidden="true" />
          <nav
            className={`primary-navigation${menuOpen ? ' is-open' : ''}`}
            id="primary-navigation"
            aria-label="Main navigation"
          >
            <a href="#work" aria-current={activeSection === 'home' || activeSection === 'work' ? 'location' : undefined} onClick={(event) => navigateToSection(event, 'work')}>Work</a>
            <a href="#experience" aria-current={activeSection === 'experience' ? 'location' : undefined} onClick={(event) => navigateToSection(event, 'experience')}>Experience</a>
            <a href="#profile" aria-current={activeSection === 'profile' ? 'location' : undefined} onClick={(event) => navigateToSection(event, 'profile')}>Profile</a>
            <a className="nav-contact" href="#contact" aria-current={activeSection === 'contact' ? 'location' : undefined} onClick={(event) => navigateToSection(event, 'contact')}>
              Let's talk <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </nav>
          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        <nav className="header-socials" aria-label="Social links">
          <a href="https://github.com/sahi-hub?tab=repositories" target="_blank" rel="noreferrer" aria-label="Subhash Bere on GitHub">
            <Github size={17} aria-hidden="true" />
          </a>
          <a href="mailto:subhashbere1@gmail.com" aria-label="Email Subhash Bere">
            <Mail size={17} aria-hidden="true" />
          </a>
        </nav>
      </header>

      <main id="main-content">
        {cloudError && (
          <div className="content-notice" role="status">
            <span>{cloudError}</span>
            <span>Showing the résumé-based portfolio snapshot instead.</span>
          </div>
        )}

        <CursorReveal as="section" id="home" className="hero-section">
          <div className="hero-wordmark" aria-hidden="true">PORTFOLIO</div>
          <div className="hero-grid">
            <div className="hero-copy">
              <p className="hero-greeting">Hello, I’m</p>
              <h1><span>Subhash</span><em>Bere<span className="hero-name-period">.</span></em></h1>
              <p className="hero-role-pill"><span className="status-dot" /> UNITY XR &amp; COMPUTER VISION</p>
              <span className="hero-divider" aria-hidden="true" />
              <p className="hero-description">
                I build immersive Unity experiences, from virtual-reality worlds to real-time
                augmented-reality tracking.
              </p>
              <div className="hero-actions">
                <a className="button button-primary hero-dispatch" href="mailto:subhashbere1@gmail.com">
                  Start a conversation <ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <a className="button button-secondary" href="#work" onClick={(event) => navigateToSection(event, 'work')}>
                  Explore projects <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
              <div className="hero-proofline" aria-label="Portfolio at a glance">
                <div><FolderOpen size={18} aria-hidden="true" /><strong>{String(content.projects.length).padStart(2, '0')}</strong><span>projects</span></div>
                <div><Trophy size={18} aria-hidden="true" /><strong>{String(content.experiences.length).padStart(2, '0')}</strong><span>roles</span></div>
                <div><Star size={18} aria-hidden="true" /><strong>{String(capabilities.length).padStart(2, '0')}</strong><span>skills</span></div>
              </div>
            </div>

            <div
              className="hero-portrait-wrap"
              onPointerLeave={resetDepthTilt}
              onPointerMove={updateDepthTilt}
            >
              <div className="hero-portrait-panel" aria-hidden="true" />
              <span className="portrait-coordinate portrait-coordinate-top" aria-hidden="true">PROFILE / 01</span>
              <img
                className="hero-portrait"
                src={`${import.meta.env.BASE_URL}images/subhash-bere.png`}
                alt="Portrait of Subhash Bere"
                width="1254"
                height="1254"
                fetchPriority="high"
              />
              <div className="portrait-caption"><MapPin size={13} aria-hidden="true" /> PUNE, INDIA</div>
            </div>

            <div className="hero-hud" aria-label="Selected work">
              <div className="hero-hud-heading">
                <span><span className="hero-hud-gem" aria-hidden="true" />Selected work</span>
                <a href="#work" onClick={(event) => navigateToSection(event, 'work')}>View all <ArrowUpRight size={13} aria-hidden="true" /></a>
              </div>
              {content.projects.slice(0, 3).map((project, index) => {
                const category = project.category.toLowerCase();
                const categoryLabel = project.title === 'Interior Design in Virtual Reality'
                  ? 'XR Experience'
                  : project.category;
                const ProjectIcon = category.includes('museum')
                  ? Landmark
                  : category.includes('game')
                    ? Gamepad2
                    : Box;

                return (
                  <a
                    className="hero-hud-card"
                    href={`#project-${project.id}`}
                    key={project.id}
                    onPointerLeave={resetDepthTilt}
                    onPointerMove={updateDepthTilt}
                    onClick={(event) => {
                      event.preventDefault();
                      setPendingProject(project.id);
                      setProjectFilter('all');
                    }}
                  >
                    <span className="hero-project-icon" aria-hidden="true"><ProjectIcon size={20} /></span>
                    <span className="hero-project-content">
                      <span className="hero-project-index">{String(index + 1).padStart(2, '0')} / {categoryLabel}</span>
                      <strong>{project.title}</strong>
                      <span className="hero-project-detail">{project.tags.slice(0, 3).join(' · ')}</span>
                    </span>
                    <span className={`hero-project-thumb hero-project-thumb-${index + 1}`} aria-hidden="true">
                      {project.image_url ? (
                        <img src={project.image_url} alt="" />
                      ) : (
                        <ProjectArtwork index={project.sort_order - 1} />
                      )}
                    </span>
                    <ArrowUpRight className="hero-project-arrow" size={15} aria-hidden="true" />
                  </a>
                );
              })}
            </div>

            <span className="hero-tech-label">UNITY XR · AR / VR</span>

            <a className="scroll-cue" href="#work" onClick={(event) => navigateToSection(event, 'work')} aria-label="Scroll to selected work">
              <span><Mouse size={15} aria-hidden="true" /> Scroll to explore</span><ArrowDown size={15} aria-hidden="true" />
            </a>
          </div>
        </CursorReveal>

        <section className="work-section page-section" id="work">
          <div className="section-heading section-heading-split">
            <CursorReveal className="section-heading-copy">
              <h2>Built between <em>worlds.</em></h2>
            </CursorReveal>
            <CursorReveal className="section-intro-reveal">
              <p className="section-intro">
                From virtual-reality games and museums to AR tracking and gesture-led play, these
                projects connect Unity with the physical world.
              </p>
            </CursorReveal>
          </div>

          <CursorReveal className="project-toolbar">
            <div className="project-filters" role="group" aria-label="Filter projects">
              {projectFilters.map((filter) => (
                <button
                  type="button"
                  className={projectFilter === filter.id ? 'is-active' : ''}
                  aria-pressed={projectFilter === filter.id}
                  key={filter.id}
                  onClick={() => setProjectFilter(filter.id)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <p className="project-count" aria-live="polite">
              {String(filteredProjects.length).padStart(2, '0')} / {String(content.projects.length).padStart(2, '0')} projects
            </p>
          </CursorReveal>

          <div className="project-grid">
            {filteredProjects.map((project, index) => (
              <CursorReveal
                as="article"
                key={project.id}
                id={`project-${project.id}`}
                className={`project-card project-card-${index % 4}${index === 0 && projectFilter === 'all' ? ' project-card-featured' : ''}`}
                onPointerLeave={resetDepthTilt}
                onPointerMove={updateDepthTilt}
              >
                <div className={`project-art project-art-${project.sort_order % 6}`} aria-hidden="true">
                  {project.image_url ? (
                    <img src={project.image_url} alt="" loading="lazy" />
                  ) : (
                    <ProjectArtwork index={project.sort_order - 1} />
                  )}
                  <span className="project-art-label">PROJECT / {String(project.sort_order).padStart(2, '0')}</span>
                </div>
                <div className="project-copy">
                  <div className="project-meta">
                    <span>{project.category}</span>
                  </div>
                  <h3>{project.title}</h3>
                  <p>{project.summary}</p>
                  {project.highlights.length > 0 && (
                    <ul className="project-highlights">
                      {project.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                    </ul>
                  )}
                  <div className="tag-row">
                    {project.tags.map((tag) => <span className="tech-tag" key={tag}>{tag}</span>)}
                  </div>
                  {project.link_url && (
                    <a className="project-link" href={project.link_url} target="_blank" rel="noreferrer">
                      View project <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </CursorReveal>
            ))}
            {filteredProjects.length === 0 && (
              <p className="empty-copy">No projects match this filter. Choose another focus to see more work.</p>
            )}
          </div>
        </section>

        <section className="experience-section page-section" id="experience">
          <div className="section-heading">
            <CursorReveal>
              <h2>A career built across <em>disciplines.</em></h2>
              <p className="section-intro">
                From application support and operations to immersive products, each role added a
                different layer to how I build.
              </p>
            </CursorReveal>
          </div>

          <div className="experience-list">
            {content.experiences.map((role, index) => (
              <CursorReveal as="article" key={role.id} className="experience-entry">
                <div className="experience-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</div>
                <div className="experience-period">{role.period}</div>
                <div className="experience-content">
                  <div className="experience-heading">
                    <h3>{role.role}</h3>
                    <span>{role.company}{role.location ? ` · ${role.location}` : ''}</span>
                  </div>
                  <p>{role.summary}</p>
                  {role.highlights.length > 0 && (
                    <ul>
                      {role.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                    </ul>
                  )}
                </div>
              </CursorReveal>
            ))}
            {content.experiences.length === 0 && (
              <p className="empty-copy">Experience details will appear here soon.</p>
            )}
          </div>
        </section>

        <section className="profile-section page-section" id="profile">
          <div className="section-heading">
            <CursorReveal>
              <h2>Tools shaped by <em>practice.</em></h2>
              <p className="section-intro">
                Select a focus to explore the tools behind my XR, real-time vision, and interactive work.
              </p>
            </CursorReveal>
          </div>

          <div className="profile-layout">
            <CursorReveal className="capabilities-panel">
              <div className="focus-switch" role="group" aria-label="Technical focus">
                {focusTracks.map((track) => (
                  <button
                    type="button"
                    className={activeFocus === track.id ? 'is-active' : ''}
                    aria-pressed={activeFocus === track.id}
                    key={track.id}
                    onClick={() => setActiveFocus(track.id)}
                  >
                    {track.label}
                  </button>
                ))}
              </div>
              <div className="focus-detail" aria-live="polite" aria-atomic="true">
                <h3>{activeTrack.title}</h3>
                <p>{activeTrack.description}</p>
                <div className="capability-list">
                  {activeTrack.skills.map((skill) => <span className="capability-chip" key={skill}>{skill}</span>)}
                </div>
              </div>
              <div className="profile-fact"><span>Languages</span><strong>{languages.join(' · ')}</strong></div>
            </CursorReveal>

            <CursorReveal className="education-panel">
              <h3>Education</h3>
              <div className="education-list">
                {education.map((item) => (
                  <article className="education-item" key={item.qualification}>
                    <div><h4>{item.qualification}</h4><p>{item.institution}</p></div>
                    <span>{item.period}</span>
                  </article>
                ))}
              </div>
              <div className="certification-list">
                <h4>Certifications</h4>
                {certifications.map((certification) => <p key={certification}>{certification}</p>)}
              </div>
            </CursorReveal>
          </div>
        </section>

        <CursorReveal as="section" id="contact" className="contact-section page-section">
          <div className="contact-inner">
            <div className="contact-copy">
              <h2>Let’s build something <em>real.</em></h2>
              <p>Reach out about Unity, XR, computer vision, or a role where those worlds meet.</p>
              <a className="button button-primary" href="mailto:subhashbere1@gmail.com">
                <Mail size={17} aria-hidden="true" /> Email Subhash <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <div className="contact-details">
                <a href="mailto:subhashbere1@gmail.com"><Mail size={15} aria-hidden="true" /> subhashbere1@gmail.com</a>
                <a href="tel:+917775044459"><Phone size={15} aria-hidden="true" /> +91 777 5044 459</a>
              </div>
            </div>
          </div>
        </CursorReveal>
      </main>

      <footer className="site-footer">
        <a className="brand-lockup footer-brand" href="#home" onClick={(event) => navigateToSection(event, 'home')}>
          <span className="brand-symbol" aria-hidden="true">SB</span>
          <span>SUBHASH BERE<span className="brand-period">.</span></span>
        </a>
        <span>Unity XR · Computer Vision · Pune</span>
        <a className="footer-admin-link" href="#/admin" aria-label="Owner sign in">
          Owner sign in <ArrowUpRight size={14} aria-hidden="true" />
        </a>
        <a className="resume-link" href={`${import.meta.env.BASE_URL}files/subhash-bere-resume.pdf`} target="_blank" rel="noreferrer">
          Résumé <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </footer>
    </div>
  );
}
