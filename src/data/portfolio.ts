export type Project = {
  id: string;
  title: string;
  category: string;
  summary: string;
  highlights: string[];
  tags: string[];
  link_url: string | null;
  image_url: string | null;
  sort_order: number;
  published: boolean;
};

export type Experience = {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  summary: string;
  highlights: string[];
  sort_order: number;
  published: boolean;
};

export type PortfolioContent = {
  projects: Project[];
  experiences: Experience[];
};

export const resumeProjects: Project[] = [
  {
    id: 'resume-project-fps',
    title: 'First-Person Shooter Game',
    category: 'VR game',
    summary: 'An immersive first-person shooter experience developed with Unity 3D.',
    highlights: [],
    tags: ['Unity 3D', 'VR'],
    link_url: null,
    image_url: null,
    sort_order: 1,
    published: true,
  },
  {
    id: 'resume-project-interior',
    title: 'Interior Design in Virtual Reality',
    category: 'VR experience',
    summary: 'A virtual-reality experience for crafting and exploring interior spaces.',
    highlights: [],
    tags: ['Unity 3D', 'VR'],
    link_url: null,
    image_url: null,
    sort_order: 2,
    published: true,
  },
  {
    id: 'resume-project-vintage-museum',
    title: 'Vintage Cars & Bikes Museum',
    category: 'Virtual museum',
    summary: 'A Unity 3D museum experience exploring vintage cars and bikes.',
    highlights: [],
    tags: ['Unity 3D', 'VR'],
    link_url: null,
    image_url: null,
    sort_order: 3,
    published: true,
  },
  {
    id: 'resume-project-reticle-museum',
    title: 'Immersive Museum Tour',
    category: 'Interactive experience',
    summary: 'An interactive museum tour using a reticle pointer for navigation.',
    highlights: [],
    tags: ['Unity 3D', 'VR', 'Reticle interaction'],
    link_url: null,
    image_url: null,
    sort_order: 4,
    published: true,
  },
  {
    id: 'resume-project-animal-tracking',
    title: 'Animal Tracking AR App',
    category: 'Augmented reality',
    summary: 'A real-time recognition experience with interactive AR overlays.',
    highlights: [],
    tags: ['AR', 'Real-time recognition'],
    link_url: null,
    image_url: null,
    sort_order: 5,
    published: true,
  },
  {
    id: 'resume-project-fruit-catcher',
    title: 'Fruit Catcher Phygital Game',
    category: 'Phygital game',
    summary: 'A gesture-controlled game using hand tracking with OpenCV.',
    highlights: [],
    tags: ['Unity', 'OpenCV', 'Hand tracking'],
    link_url: null,
    image_url: null,
    sort_order: 6,
    published: true,
  },
];

export const resumeExperiences: Experience[] = [
  {
    id: 'resume-experience-glimmora',
    role: 'XR Software Engineer',
    company: 'Glimmora International',
    location: 'Pune',
    period: 'Apr 2026 – Aug 2026',
    summary: 'Developed augmented-reality jewelry try-on experiences with Unity and computer vision.',
    highlights: [
      'Built ring, necklace, and earring virtual try-on experiences.',
      'Integrated MediaPipe face, hand, and body tracking.',
      'Worked on performance, rendering, shaders, and cross-platform delivery for Android, iOS, and WebGL.',
    ],
    sort_order: 1,
    published: true,
  },
  {
    id: 'resume-experience-albatross',
    role: 'Unity3D & XR Game Developer',
    company: 'Albatross Game Studio',
    location: '',
    period: 'Jan 2025 – Mar 2026',
    summary: 'Built AR/VR and phygital games that blend real-world interaction with Unity.',
    highlights: [
      'Developed an Animal Tracking AR App and a Fruit Catcher Phygital Game.',
      'Created motion tracking and object interaction systems using OpenCV, Python, and YOLO.',
      'Built camera calibration and depth-mapping workflows, including setup dashboards with heatmaps and hit markers.',
      'Optimized Unity projects for 120+ FPS and deployed builds across Android, iOS, PC, and VR.',
    ],
    sort_order: 2,
    published: true,
  },
  {
    id: 'resume-experience-meta-xr',
    role: 'Unity Developer',
    company: 'Meta Extended Reality – MXR',
    location: '',
    period: 'Feb 2024 – Dec 2024',
    summary: 'Worked on AR and VR applications across education, training, retail, and interactive experiences.',
    highlights: [
      'Contributed to Dino World AR, Sea World AR, and an interactive AR tree experience.',
      'Built a VR construction training simulation, VR mall, and VR patient-safety training application.',
      'Used Unity, C#, ARCore, ARKit, AR Foundation, Socket.IO, and APIs across projects.',
    ],
    sort_order: 3,
    published: true,
  },
  {
    id: 'resume-experience-hdfc',
    role: 'Assistant Sales Manager, Maturity Vertical',
    company: 'HDFC Life',
    location: 'Pune',
    period: 'Mar 2023 – Jan 2024',
    summary: 'Led the maturity vertical, managing HNI client portfolios and supporting investment decisions.',
    highlights: [
      'Maintained long-term customer relationships and advised on investment strategies.',
      'Oversaw maturity-policy validation and shared recommendations with the team.',
    ],
    sort_order: 4,
    published: true,
  },
  {
    id: 'resume-experience-insurancemarket',
    role: 'Quality & MIS Executive, Insurance Domain',
    company: 'InsuranceMarket.ae by AFIA Insurance Brokerage Services LLC',
    location: 'Dubai',
    period: 'Oct 2021 – Jan 2023',
    summary: 'Supported insurance operations through accurate reporting, policy validation, and transaction processing.',
    highlights: [
      'Prepared management information reports and validated renewal policies.',
      'Handled exceptions and client queries while meeting tight deadlines.',
    ],
    sort_order: 5,
    published: true,
  },
  {
    id: 'resume-experience-sidrah',
    role: 'Back Office Executive',
    company: 'Sidrah Financial Services',
    location: 'Solapur',
    period: 'Dec 2020 – Oct 2021',
    summary: 'Supported research, marketing campaigns, promotions, and event coordination.',
    highlights: [
      'Compiled and distributed financial and statistical information.',
      'Created copy and coordinated internal marketing initiatives.',
    ],
    sort_order: 6,
    published: true,
  },
  {
    id: 'resume-experience-amira',
    role: 'Application Support Executive',
    company: 'Amira Consultants LLP',
    location: 'Pune',
    period: 'Oct 2019 – Jul 2020',
    summary: 'Resolved application and system issues and supported clients through an automated ticketing workflow.',
    highlights: [
      'Monitored and resolved system errors, mapped files, and maintained technical documentation.',
      'Managed customer support cases and shared product feedback with the development team.',
    ],
    sort_order: 7,
    published: true,
  },
];

export const resumePortfolio: PortfolioContent = {
  projects: resumeProjects,
  experiences: resumeExperiences,
};

export const capabilities = [
  'Unity 3D',
  'C#',
  'OpenCV',
  'Python',
  'YOLO',
  'MediaPipe',
  'AR Foundation',
  'ARCore',
  'ARKit',
  'Socket.IO',
  'REST APIs',
  'Real-time tracking',
];

export const education = [
  {
    qualification: 'BSc in Entire Computer Science',
    institution: 'Sangmeshwar College, Solapur',
    period: '2016–2019',
    note: 'CGPA 6.88',
  },
  {
    qualification: 'Higher Secondary Certificate · Science',
    institution: 'Jay Hanuman High School, Latur',
    period: '2015–2016',
    note: '61.38%',
  },
  {
    qualification: 'Secondary School Certificate',
    institution: 'Siddheshwar High School, Solapur',
    period: '2010–2011',
    note: '61.38%',
  },
];

export const certifications = [
  'AR/VR Development Certification · TechXR, IIT Roorkee',
  'Microsoft Certified IT Professional · Jetking Institute',
];

export const languages = ['Marathi', 'English', 'Hindi'];
