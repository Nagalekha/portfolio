/**
 * Every word on the site lives here. Edit this file to update the portfolio;
 * the components only handle layout.
 */
import lindsay from '../assets/people/lindsay-werner.png';
import rekha from '../assets/people/rekha-venkatapur.png';
import jayasudha from '../assets/people/jayasudha-bsk.png';

/** Base path the site is served from ('' at a domain root, '/portfolio' on GitHub Pages). */
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Prefix a root-relative path with the base path. */
export const withBase = (path: string) => `${base}${path}`;

export const site = {
  name: 'Nagalekha Ramesh',
  shortName: 'Nagalekha',
  initials: 'NR',
  role: 'Software Engineer',
  location: 'Boston, MA',
  timezone: 'America/New_York',
  email: 'nagalekha2009@gmail.com',
  resume: withBase('/Nagalekha_Ramesh_Resume.pdf'),
  /** Cal.com (free) booking link, e.g. 'https://cal.com/your-name/15min'. Leave empty to hide the button. */
  booking: '',
  /** Visitor counter URL, printed by `npm run setup` in counter/. Leave empty to turn stats off. */
  counter: '',
  github: 'Nagalekha',
  substackFeed: 'https://nagalekharamesh.substack.com/feed',
  title: 'Nagalekha Ramesh: Software Engineer',
  description:
    'Software engineer in Boston. Site Reliability Engineer at SS&C building AI tools for incident response, co-founder of Ticketdude (100K+ tickets sold), MS Software Engineering at Northeastern.',
};

export const socials = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/nagalekha-ramesh/', handle: 'in/nagalekha-ramesh' },
  { label: 'GitHub', href: 'https://github.com/Nagalekha', handle: '@Nagalekha' },
  { label: 'Substack', href: 'https://nagalekharamesh.substack.com/', handle: 'nagalekharamesh' },
  { label: 'Medium', href: 'https://medium.com/@nagalekha2009', handle: '@nagalekha2009' },
  { label: 'Devpost', href: 'https://devpost.com/software/animago', handle: 'AnimaGo' },
];

export const hero = {
  status: 'Site Reliability Engineer at SS&C Technologies',
  alias: 'Software engineer · AI tools, reliability & full-stack',
  intro:
    'I build AI tools for on-call engineers at <strong>SS&C Technologies</strong>, and I co-founded <strong>Ticketdude</strong>, a ticketing startup that has sold 100K+ tickets. Five years across frontend, backend, AI and cloud, from Bangalore to Boston.',
  // The four facts a recruiter looks for first.
  facts: [
    { label: 'Now', value: 'SRE, SS&C Technologies' },
    { label: 'Based in', value: 'Boston, MA' },
    { label: 'Experience', value: '5+ years, since 2020' },
    { label: 'Education', value: 'MS Software Eng., Northeastern' },
  ],
};

/** True facts for the shuffle card. */
export const funFacts = [
  'I co-founded a ticketing startup that has sold 100K+ tickets.',
  'We cut check-in for a 2,000-person event from 5 hours to 30 minutes.',
  'I’ve mentored 200+ students as a teaching assistant.',
  'I won Best Technical Innovation at SHEHack ’25 and Best Design at CivicHacks ’25.',
  'I publish a beginner-to-pro tech post on Substack every day.',
  'Outside of code, I dance and make art.',
  'I published ensemble-learning research at IEEE CONECCT 2021.',
  'My AI assistant at SS&C cut incident resolution time by 30%.',
  'I moved from Bangalore to Boston for my master’s (GPA 3.92).',
];

/** Colours used to tint each project, keyed by slug. */
export const projectTint: Record<string, [string, string]> = {
  ticketdude: ['#ff5fa2', '#ffb347'],
  'incident-assistant': ['#7b61ff', '#38bdf8'],
  'coe-advising-bot': ['#22c55e', '#facc15'],
  'sre-automation': ['#ff7a45', '#a855f7'],
};

/** The four disciplines. Keys are used to tag projects below. */
export type ElementKey = 'water' | 'earth' | 'fire' | 'air';

export const elements: {
  key: ElementKey;
  name: string;
  discipline: string;
  line: string;
  description: string;
  tools: string[];
}[] = [
  {
    key: 'water',
    name: 'Water',
    discipline: 'Frontend & mobile',
    line: 'Fluid interfaces that adapt to any screen and any user.',
    description:
      'React component libraries adopted across teams, real-time dashboards, and cross-platform check-in apps that run at a crowded registration desk.',
    tools: ['React', 'Next.js', 'TypeScript', 'Angular', 'Flutter', 'React Native'],
  },
  {
    key: 'earth',
    name: 'Earth',
    discipline: 'Backend & data',
    line: 'Solid foundations that hold 100K+ ticket transactions.',
    description:
      'APIs, payments, queues and databases: Django and Celery at Ticketdude, Node and Go microservices at Gupshup, Spring Boot and Kafka at DotGo.',
    tools: ['Python', 'Django', 'Node.js', 'Go', 'PostgreSQL', 'Redis', 'Kafka'],
  },
  {
    key: 'fire',
    name: 'Fire',
    discipline: 'AI & LLMs',
    line: 'Transformative power, grounded so it never burns you.',
    description:
      'Retrieval-augmented assistants that cite real data instead of guessing: incident analysis at SS&C, a 24/7 advising bot at Northeastern.',
    tools: ['LangChain', 'Amazon Bedrock', 'RAG', 'Chroma', 'Hugging Face', 'PyTorch'],
  },
  {
    key: 'air',
    name: 'Air',
    discipline: 'Cloud & reliability',
    line: 'Everywhere at once, watching every system stay up.',
    description:
      'Kubernetes, CI/CD and observability. Alerting pipelines, root-cause analysis and automation that turns a 60-second query into a 1-millisecond one.',
    tools: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'GitHub Actions', 'Splunk', 'Dynatrace'],
  },
];

export const metrics: { value: string; label: string; element: ElementKey }[] = [
  { value: '100K+', label: 'tickets sold on Ticketdude', element: 'earth' },
  { value: '6-fig', label: 'ARR at the startup I co-founded', element: 'water' },
  { value: '30%', label: 'less time to resolve incidents at SS&C', element: 'fire' },
  { value: '200+', label: 'students mentored as a TA', element: 'air' },
];

export type CaseStudy = {
  slug: string;
  title: string;
  kicker: string;
  period: string;
  summary: string;
  problem: string;
  approach: string;
  outcome: string;
  stats: { value: string; label: string }[];
  stack: string[];
  links: { label: string; href: string }[];
  tag?: string;
  /** Which of the four elements the project drew on. */
  elements: ElementKey[];
};

export const caseStudies: CaseStudy[] = [
  {
    slug: 'ticketdude',
    elements: ['water', 'earth', 'fire', 'air'],
    title: 'Ticketdude',
    kicker: 'Co-founder & tech lead',
    period: 'Founded 2022',
    tag: 'Founding project',
    summary:
      'End-to-end ticketing for event organizers: sales, on-site check-in and post-event reporting.',
    problem:
      'Checking in 2,000 people took organizers five hours of spreadsheets, printouts and manual lookups.',
    approach:
      'I stood at the registration desk and watched where people got stuck. Then we built cross-platform check-in (Flutter and a React PWA) with real-time ticket validation, on a Django, Celery and Redis backend with secure payments and live notifications, plus a LLaMA-based bot for attendee support.',
    outcome:
      'Check-in for a 2,000-person event went from 5 hours to 30 minutes. Organizers do about 95% less manual tracking, and the platform is used at Duke and Northeastern.',
    stats: [
      { value: '5h → 30m', label: 'check-in, 2K attendees' },
      { value: '100K+', label: 'tickets sold' },
      { value: '95%', label: 'less manual tracking' },
    ],
    stack: ['Django', 'React', 'Flutter', 'Celery', 'Redis', 'MySQL', 'LLaMA', 'DigitalOcean'],
    links: [{ label: 'ticketdude.app', href: 'https://www.ticketdude.app/' }],
  },
  {
    slug: 'incident-assistant',
    elements: ['fire', 'air'],
    title: 'Incident analysis assistant',
    kicker: 'SS&C Technologies',
    period: '2025',
    tag: 'Internal tool',
    summary:
      'A RAG assistant that lets engineers in a live war room ask “have we seen this before?” and get answers grounded in real tickets.',
    problem:
      'During incidents, finding similar past issues meant digging through ServiceNow by hand, and some engineers were pasting sensitive infrastructure details into public chatbots.',
    approach:
      'I built semantic search over 10K+ ServiceNow incidents with LangChain, Amazon Bedrock (Claude) and Chroma. The prompts constrain answers to retrieved context only, so the assistant cites real incidents instead of guessing, and data stays inside the company.',
    outcome:
      'Adopted by 15+ engineers during live war rooms, cutting mean time to resolution by 30% and replacing insecure ChatGPT use.',
    stats: [
      { value: '30%', label: 'lower MTTR' },
      { value: '10K+', label: 'incidents indexed' },
      { value: '15+', label: 'engineers using it' },
    ],
    stack: ['Python', 'LangChain', 'Amazon Bedrock', 'Chroma', 'Flask', 'ServiceNow API'],
    links: [],
  },
  {
    slug: 'coe-advising-bot',
    elements: ['fire', 'water', 'earth'],
    title: 'COE Advising Bot',
    kicker: 'Northeastern Graduate School of Engineering',
    period: '2024 – now',
    tag: 'In production',
    summary:
      'A 24/7 advising assistant for the College of Engineering’s graduate students, embedded in the advising website.',
    problem:
      'Advisors kept answering the same questions, and the vendor chatbots we evaluated fell short on scalability, data handling and workflow customization.',
    approach:
      'I led the architecture of a custom in-house bot: guided conversational flows on top of the internal knowledge base and student-services workflows, built with Flask, JavaScript and an LLM.',
    outcome:
      'It now answers a large share of student questions on its own, around the clock, so advisors can spend their time on the hard ones.',
    stats: [
      { value: '6K+', label: 'grad students served' },
      { value: '24/7', label: 'availability' },
    ],
    stack: ['Flask', 'JavaScript', 'OpenAI API', 'Python', 'Vercel'],
    links: [{ label: 'coehusky.vercel.app', href: 'https://coehusky.vercel.app/' }],
  },
  {
    slug: 'sre-automation',
    elements: ['air', 'earth'],
    title: 'SRE automation suite',
    kicker: 'SS&C Technologies',
    period: '2025',
    tag: 'Internal tool',
    summary:
      'Self-serve tooling that took repetitive, error-prone operations work off the SRE team’s plate.',
    problem:
      'Akamai cache purges needed a manual change request each time, and capacity-planning queries took about a minute to return.',
    approach:
      'A full-stack Flask app with async workers that purges the cache and files the ServiceNow change request automatically, plus a cron-based aggregation layer behind cached wrapper APIs.',
    outcome:
      'About 95% less manual SRE effort across the Intralinks platform, and capacity queries that return in about a millisecond, so other teams can use the metrics too.',
    stats: [
      { value: '95%', label: 'less manual work' },
      { value: '60s → 1ms', label: 'query latency' },
    ],
    stack: ['Flask', 'Async workers', 'ServiceNow API', 'Akamai', 'Splunk'],
    links: [],
  },
];

export const awards = [
  {
    title: 'EnergX',
    elements: ['fire', 'water'] as ElementKey[],
    award: 'Best Technical Innovation',
    event: 'SHEHack ’25',
    description:
      'Mood and energy journaling you can do by voice. Sentiment analysis turns a 30-second ramble into trends you can see, with context-aware suggestions.',
    stack: ['React', 'TypeScript', 'Supabase', 'Hugging Face', 'Web Speech API'],
    links: [
      { label: 'Demo', href: 'https://www.youtube.com/watch?v=SEzQGVVo8Dg' },
      { label: 'GitHub', href: 'https://github.com/Nagalekha/EnergX' },
    ],
  },
  {
    title: 'AnimaGo',
    elements: ['fire', 'water'] as ElementKey[],
    award: 'Best Design',
    event: 'CivicHacks ’25',
    description:
      'An AR game for wildlife conservation. Point your camera at an animal, get real-time species recognition, and add the sighting to a global biodiversity heatmap.',
    stack: ['FastAPI', 'PyTorch', 'YOLOv8', 'SAM2', 'OpenCV'],
    links: [
      { label: 'Devpost', href: 'https://devpost.com/software/animago' },
      { label: 'GitHub', href: 'https://github.com/Tetraslam/AnimaGo' },
      {
        label: 'BU Spark recap',
        href: 'https://www.bu.edu/spark/2025/03/05/civichacks-2025-recap-a-weekend-of-innovation-collaboration-and-impact/',
      },
    ],
  },
];

export type Job = {
  role: string;
  company: string;
  location: string;
  period: string;
  current?: boolean;
  /** Set to true to keep the role in this file but leave it off the site. */
  hidden?: boolean;
  /** A company I co-founded (shown with a Founder badge, not as a current job). */
  founder?: boolean;
  /** Groups roles into chapters of the journey. */
  book: 'Bangalore' | 'Boston';
  summary: string;
  highlights: string[];
  stack: string[];
};

export const experience: Job[] = [
  {
    role: 'Site Reliability Engineer',
    company: 'SS&C Technologies',
    location: 'Waltham, MA',
    book: 'Boston',
    period: 'Feb 2025 – Aug 2025 · Feb 2026 – now',
    current: true,
    summary: 'AI and automation for incident response on the Intralinks platform.',
    highlights: [
      'Built a RAG incident-analysis assistant (LangChain, Bedrock Claude, Chroma) over 10K+ ServiceNow incidents; adopted by 15+ engineers in live war rooms, cutting MTTR by 30%.',
      'Constrained AI answers to retrieved context only, which removed hallucinations and replaced insecure ChatGPT use with sensitive infrastructure data.',
      'Automated Akamai cache clearing and ServiceNow change requests with a full-stack Flask app, cutting manual SRE effort by 95%.',
      'Designed cron-based aggregation with cached wrapper APIs, bringing query latency from ~60s to ~1ms for cross-team capacity planning.',
      'Built Splunk alerting pipelines and ran RCA for P3/P4 incidents, improving mean time to detection.',
    ],
    stack: ['Python', 'Flask', 'LangChain', 'Bedrock', 'Chroma', 'Kubernetes', 'Docker', 'Dynatrace', 'Splunk'],
  },
  {
    role: 'Co-founder & Tech Lead',
    company: 'Ticketdude',
    location: 'Remote',
    book: 'Boston',
    period: 'Founded Nov 2022',
    founder: true,
    hidden: true,
    summary: 'Co-founded a ticketing platform and built its engineering from zero to six-figure ARR.',
    highlights: [
      'Built cross-platform check-in (Flutter, React PWA) with real-time ticket validation.',
      'Scaled the backend with secure payments, auth and real-time notifications to 100K+ ticket transactions.',
      'Shipped analytics dashboards that cut manual tracking by ~95% and check-in from 5 hours to 30 minutes for 2,000+ attendees.',
      'Integrated a LLaMA-based chatbot for attendee support.',
    ],
    stack: ['Django', 'React', 'Flutter', 'Celery', 'Redis', 'MySQL', 'LLaMA'],
  },
  {
    role: 'Advising Assistant & Teaching Assistant',
    company: 'Northeastern University',
    location: 'Boston, MA',
    book: 'Boston',
    period: 'Jul 2024 – Jul 2025',
    hidden: true,
    summary: 'Graduate School of Engineering, and TA for Web Design & UX Engineering.',
    highlights: [
      'Led the in-house AI advising chatbot, now embedded in the graduate advising website.',
      'Led the DocuSign to Adobe Sign migration for 40,000+ annual form submissions and 5,000+ users, saving the department about $40K a year.',
      'Mentored 200+ students as a TA, running labs that took teams from idea to deployed full-stack MERN/MEAN apps with AI chatbots.',
    ],
    stack: ['Python', 'Flask', 'Power Automate', 'JavaScript'],
  },
  {
    role: 'Software Engineer',
    company: 'Gupshup',
    location: 'Bangalore, India',
    book: 'Bangalore',
    period: 'Dec 2021 – Aug 2023',
    summary: 'Conversational AI and messaging platforms.',
    highlights: [
      'Built a reusable React component library adopted across all teams, speeding up development cycles by 30%.',
      'Worked with conversational AI teams to integrate intent classification and sentiment analysis into customer engagement workflows.',
      'Set up CI/CD with GitHub Actions, Docker and Kubernetes, increasing deployment frequency by 32%.',
      'Designed Node.js and Go microservices with GraphQL resolvers, indexing and sharding for faster queries.',
      'Built real-time analytics dashboards for message campaigns, and brought TDD with Jest to critical React features.',
    ],
    stack: ['React', 'Next.js', 'Go', 'Node.js', 'GraphQL', 'Kubernetes', 'AWS'],
  },
  {
    role: 'Associate Software Engineer',
    company: 'DotGo',
    location: 'Bangalore, India',
    book: 'Bangalore',
    period: 'Sep 2020 – Dec 2021',
    summary: 'Billing, mobile and admin products on cloud-native infrastructure.',
    highlights: [
      'Scaled the billing app with AWS API Gateway and Lambda on Docker and Kubernetes.',
      'Built mobile app and admin panel features in React, lifting engagement by 25%.',
      'Moved services to Kafka-based event-driven microservices, improving API request handling by 20%.',
      'Developed REST APIs with Java, Spring Boot and PostgreSQL, test-first with JUnit.',
    ],
    stack: ['React', 'Java', 'Spring Boot', 'PostgreSQL', 'Kafka', 'AWS Lambda'],
  },
];

export const openSource = {
  intro:
    'I pick up real issues in projects people use every day, reproduce them, and send small, well-tested fixes.',
  allPrs:
    'https://github.com/search?q=is%3Apr+author%3ANagalekha+author%3ANagalekhaRamesh+-user%3ANagalekha+-user%3ANagalekhaRamesh&type=pullrequests&s=created&o=desc',
  projects: [
    {
      name: 'Qiskit',
      repo: 'https://github.com/Qiskit/qiskit',
      meta: 'Python · 8.1k★',
      prs: [
        {
          number: 17939,
          title: 'Respect loose constraints in transpile when dt is given',
          href: 'https://github.com/Qiskit/qiskit/pull/17939',
          status: 'In review',
        },
      ],
    },
    {
      name: 'NiceGUI',
      repo: 'https://github.com/zauberzeug/nicegui',
      meta: 'Python UI framework · 16k★',
      prs: [
        {
          number: 6694,
          title: 'Fix text inputs showing stale values when a change handler rewrites them',
          href: 'https://github.com/zauberzeug/nicegui/pull/6694',
          status: 'In review',
        },
      ],
    },
    {
      name: 'Hover Zoom+',
      repo: 'https://github.com/extesy/hoverzoom',
      meta: 'Chrome extension · 2.1k★',
      prs: [
        {
          number: 1874,
          title: 'Fix Spotify covers after Spotify removed the page token, without the API',
          href: 'https://github.com/extesy/hoverzoom/pull/1874',
          status: 'Merged',
        },
        {
          number: 1879,
          title: 'Add LiveChart.me support for full-size posters and logos',
          href: 'https://github.com/extesy/hoverzoom/pull/1879',
          status: 'Merged',
        },
        {
          number: 1873,
          title: 'Add ShopGoodwill support, closing a long-standing request',
          href: 'https://github.com/extesy/hoverzoom/pull/1873',
          status: 'Merged',
        },
        {
          number: 1876,
          title: 'Add Weidian support by stripping CDN resize parameters',
          href: 'https://github.com/extesy/hoverzoom/pull/1876',
          status: 'Merged',
        },
        {
          number: 1878,
          title: 'Add Bid416 support for full-size auction photos',
          href: 'https://github.com/extesy/hoverzoom/pull/1878',
          status: 'Merged',
        },
      ],
    },
  ],
};

export const writing = {
  intro:
    'I write a beginner-to-pro series on Substack, one post a day, across AI, React, JavaScript, Python and Node.js. Each post starts from a real bug or question, runs real code, and ends with something you can build.',
  substack: 'https://nagalekharamesh.substack.com/',
  posts: [
    {
      title: 'The Loop That Printed 3 Three Times, and How JavaScript Really Runs',
      track: 'JavaScript',
      href: 'https://nagalekharamesh.substack.com/p/what-actually-happens-when-javascript',
    },
    {
      title: 'Why React Exists (Hint: It’s Not the Virtual DOM)',
      track: 'React',
      href: 'https://nagalekharamesh.substack.com/p/why-react-exists-its-not-because',
    },
    {
      title: 'AI, ML, Deep Learning: I Finally Get the Difference',
      track: 'AI',
      href: 'https://nagalekharamesh.substack.com/p/ai-ml-deep-learning-i-finally-get',
    },
  ],
  building: [
    { name: 'Cohort', track: 'AI', what: 'A study-planner agent that reads deadlines, remembers submissions and stays under a cost budget. Built evals-first.' },
    { name: 'Pickup', track: 'React', what: 'Find and join pickup games nearby, with auth, validated forms and preview deploys per branch.' },
    { name: 'Swapshelf', track: 'Python', what: 'A campus marketplace API with JWT auth, live chat over websockets and an LLM step with proper retries.' },
    { name: 'A tiny reactive library', track: 'JavaScript', what: 'Signals, effects and DOM rendering from scratch, then my own test runner and bundler.' },
    { name: 'A production Node backend', track: 'Node', what: 'Job queues, distributed tracing, load tests and hunting down a memory leak.' },
  ],
  paper: {
    title: 'Predicting mortality in cardiovascular patients with ensemble learning',
    venue: 'IEEE CONECCT 2021',
  },
};

export const testimonials = [
  {
    quote:
      'She consistently demonstrated strong engineering rigor, product thinking, and the ability to design scalable solutions. After evaluating multiple vendor-based chatbot platforms, she drove the architecture of a custom in-house solution. The chatbot now autonomously resolves a large portion of incoming student queries.',
    full: [
      'I am pleased to recommend Nagalekha Ramesh for software development roles. I supervised Nagalekha as an Advising Assistant in the Graduate School of Engineering at Northeastern University from July 2024 to July 2025, where she consistently demonstrated strong engineering rigor, product thinking, and the ability to design scalable solutions that improved administrative and student-facing workflows.',
      'The most significant project Nagalekha led was the development of our Interactive AI Advising Chatbot, which is now embedded into our graduate advising website. After evaluating multiple vendor-based chatbot platforms, she identified key limitations around scalability, data handling, and workflow customization. She then drove the architecture of a custom in-house solution, integrating natural language processing with our internal knowledge base and student services workflows. The chatbot now autonomously resolves a large portion of incoming student queries, reducing staff response load and improving service availability.',
      'In addition, Nagalekha led the migration from DocuSign to Adobe Sign, overseeing more than 40,000 annual form submissions and 5,000+ users. This included building data transformation pipelines, validating data integrity across systems, and designing automated processes that eliminated manual interventions, saving the department approximately $40,000 annually.',
      'Across all projects, Nagalekha displayed strong proficiency in automation, API integrations, and data processing, developing solutions in Python, Power Automate, and various web-based platforms. She also demonstrated excellent documentation and technical communication skills, enabling non-technical staff to adopt new systems with confidence.',
      'Nagalekha would be a valuable addition to any software development team. She brings technical depth, clarity in systems thinking, and the ability to deliver user-centered solutions at scale.',
    ],
    name: 'Lindsay Werner',
    title: 'Director of Graduate Student Services',
    org: 'Northeastern University, Graduate School of Engineering',
    href: 'https://coe.northeastern.edu/people/werner-lindsay/',
    image: lindsay,
  },
  {
    quote:
      'What set her apart was not just her technical capability, but her ability to connect theory with real-world application. She approached every project with both depth and creativity, always striving to build solutions that were practical, optimized, and user-centered.',
    full: [
      'It gives me great pride to write this recommendation for Nagalekha Ramesh, who was one of the most remarkable students in the Computer Science department during her undergraduate studies at K.S. Institute of Technology. I had the privilege of mentoring her closely, and from the very beginning, it was evident that she possessed a rare combination of intellectual curiosity, technical rigor, and genuine dedication to continuous learning.',
      'Nagalekha consistently demonstrated strong foundational knowledge in core computer science concepts, whether it was algorithms, systems design, programming, or analytical problem-solving. What set her apart, however, was not just her technical capability, but her ability to connect theory with real-world application. She approached every project with both depth and creativity, always striving to build solutions that were practical, optimized, and user-centered.',
      'She is a self-driven and proactive learner, often going beyond the prescribed curriculum to explore modern tools, frameworks, and emerging trends in software engineering and system design. This mindset has shaped her into a professional who is adaptive, forward-thinking, and deeply committed to improving her craft.',
      'In addition to her academic excellence, Nagalekha is a natural collaborator and leader. She worked exceptionally well in team settings, often taking initiative to structure tasks, support peers, and ensure clarity and communication across the group. Her presence elevated the learning environment of her cohort; she is thoughtful, respectful, and always willing to help others progress.',
      'I have no doubt that any organization would be fortunate to have her. She brings not only technical competence, but also integrity, emotional intelligence, and a profound sense of responsibility. I am confident that she will continue to excel, innovate, and make meaningful contributions in whichever professional environment she chooses.',
      'I wholeheartedly recommend Nagalekha for any role or opportunity she pursues. She is an exceptional individual, and I look forward to seeing her future achievements.',
    ],
    name: 'Dr. Rekha B. Venkatapur',
    title: 'Head of Department, Computer Science & Engineering',
    org: 'K.S. Institute of Technology, Bengaluru',
    href: 'https://www.linkedin.com/in/dr-rekha-b-venkatapur-2ba6a0169/',
    image: rekha,
  },
  {
    quote:
      'Nagalekha played a key role in designing and evaluating our ensemble learning approach. She approaches problems with both analytical rigor and creativity, and her ability to connect research concepts to real-world applications is exceptional.',
    full: [
      'I had the opportunity to collaborate with Nagalekha Ramesh on our IEEE CONECCT 2021 research publication on mortality prediction in cardiovascular patients. Nagalekha played a key role in designing and evaluating our ensemble learning approach, demonstrating strong technical expertise in data preprocessing, model tuning, and performance validation.',
      'She approaches problems with both analytical rigor and creativity, and her ability to connect research concepts to real-world applications is exceptional. Nagalekha is also a highly collaborative teammate: clear in communication, thoughtful in discussion, and committed to delivering high-quality work.',
      'Her curiosity, commitment to continuous learning, and sense of ownership make her an asset to any engineering or research-driven environment. I fully recommend her without hesitation.',
    ],
    name: 'Jayasudha B S K',
    title: 'Senior Product Engineer',
    org: 'Harman International',
    href: 'https://www.linkedin.com/in/jayasudhabsk/',
    image: jayasudha,
  },
];

export const about = {
  story: [
    'Software engineering chose me as much as I chose it. I grew up fascinated by how technology turns ideas into something real, but I didn’t understand the job until I shipped my first full product.',
    'Co-founding Ticketdude taught me that great software isn’t about clever algorithms; it’s about understanding people. We cut check-in from five hours to thirty minutes not because the code was clever, but because we listened to organizers drowning in spreadsheets.',
    'From Bangalore to Boston, from messaging platforms to on-call tooling, the job has stayed the same: make technology that makes someone’s day genuinely better.',
  ],
  principles: [
    { title: 'Watch before you build', body: 'The fix usually shows up at the registration desk, not in the spec.' },
    { title: 'Small, tested changes', body: 'Whether it’s production or someone else’s repo, I send fixes that are easy to review and hard to break.' },
    { title: 'Ground the AI', body: 'An assistant that cites real data beats one that sounds confident.' },
    { title: 'Learn in public', body: 'A post a day keeps me honest about what I actually understand.' },
  ],
  education: [
    {
      degree: 'MS, Computer Software Engineering',
      school: 'Northeastern University',
      place: 'Boston, MA',
      period: '2023 – 2025',
      detail: 'GPA 3.92 · Algorithms, AI, Prompt Engineering, Cloud Computing, DBMS, Web Development & UX',
    },
    {
      degree: 'BE, Computer Science & Engineering',
      school: 'Visvesvaraya Technological University',
      place: 'Bangalore, India',
      period: '2016 – 2020',
      detail: 'GPA 3.7 · K.S. Institute of Technology',
    },
  ],
  skills: [
    { group: 'Languages', items: ['Python', 'TypeScript', 'JavaScript', 'Java', 'Go', 'C / C++', 'SQL'] },
    { group: 'Frontend & mobile', items: ['React', 'Next.js', 'Angular', 'React Native', 'Flutter'] },
    { group: 'Backend', items: ['Node.js', 'Express', 'Flask', 'Django', 'FastAPI', 'Spring Boot', 'GraphQL', 'gRPC'] },
    { group: 'AI / ML', items: ['LangChain', 'RAG', 'Amazon Bedrock', 'Hugging Face', 'LLaMA', 'PyTorch', 'scikit-learn'] },
    { group: 'Data', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Chroma', 'Kafka', 'Firebase', 'Supabase'] },
    { group: 'Cloud & reliability', items: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'Splunk', 'Dynatrace', 'ServiceNow'] },
  ],
};

export const nav = [
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'work', label: 'Projects' },
  { id: 'play', label: 'Play' },
  { id: 'fit', label: 'Fit check' },
  { id: 'answers', label: 'Answers' },
  { id: 'open-source', label: 'Open source' },
  { id: 'writing', label: 'Writing' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

/** Smaller builds, from GitHub and hackathons. */
export const sideProjects = [
  {
    title: 'AI Résumé Refiner',
    kind: 'Side project',
    description:
      'Upload a résumé and paste a job description; it returns targeted corrections and can draft a matching cover letter.',
    stack: ['Next.js', 'TypeScript', 'Groq', 'Gemini', 'NextUI'],
    href: 'https://github.com/Nagalekha/ai-resume-refiner',
    link: 'GitHub',
  },
  {
    title: 'AI chatbot for WordPress',
    kind: 'Side project',
    description:
      'A drop-in chat widget for WordPress sites: a PHP backend keeps the conversation history and calls OpenAI, with a system prompt that keeps answers on topic.',
    stack: ['PHP', 'WordPress', 'OpenAI API', 'JavaScript'],
    href: 'https://github.com/Nagalekha/wordpress-plugin-ai-chatbot',
    link: 'GitHub',
  },
  {
    title: 'EnergX',
    kind: 'Winner, Best Technical Innovation · SHEHack ’25',
    description:
      'Mood and energy journaling you do by voice. Hugging Face sentiment models turn a 30-second ramble into trends you can see, with suggestions that fit the context. Supabase handles auth and storage.',
    stack: ['React', 'TypeScript', 'Vite', 'Supabase', 'Hugging Face', 'Web Speech API'],
    href: 'https://github.com/Nagalekha/EnergX',
    link: 'GitHub',
    demo: 'https://www.youtube.com/watch?v=SEzQGVVo8Dg',
  },
  {
    title: 'AnimaGo',
    kind: 'Winner, Best Design · CivicHacks ’25',
    description:
      'An AR game for wildlife conservation: point your camera at an animal for real-time species recognition, and add the sighting to a global biodiversity heatmap.',
    stack: ['FastAPI', 'PyTorch', 'YOLOv8', 'SAM2', 'OpenCV'],
    href: 'https://devpost.com/software/animago',
    link: 'Devpost',
    demo: 'https://github.com/Tetraslam/AnimaGo',
  },
];

/** Hidden medals that reward exploring. Progress lives in localStorage. */
export const medals = [
  { id: 'hello', emoji: 'I', name: 'Reporting for duty', how: 'Stopped by. Thanks for coming!' },
  { id: 'pop', emoji: 'II', name: 'Heavy hitter', how: 'Hit the badge at the top 5 times.' },
  { id: 'theme', emoji: 'III', name: 'Change of suit', how: 'Switch the theme.' },
  { id: 'palette', emoji: 'IV', name: 'Mission control', how: 'Open the command menu (⌘K, Ctrl+K or /).' },
  { id: 'facts', emoji: 'V', name: 'Declassified', how: 'Read three facts from the classified file.' },
  { id: 'letter', emoji: 'VI', name: 'Commended', how: 'Read a full recommendation letter.' },
  { id: 'explorer', emoji: 'VII', name: 'Full recon', how: 'Scroll all the way to the bottom.' },
  { id: 'secret', emoji: 'VIII', name: 'Secret identity', how: 'A classic code from the ’80s… or just type “hello”.' },
  { id: 'gamer', emoji: 'IX', name: 'First responder', how: 'Score 5,000 points in Incident Response.' },
  { id: 'intel', emoji: 'X', name: 'Full dossier', how: 'Collect all 12 intel files in the game.' },
  { id: 'fit', emoji: 'XI', name: 'Background check', how: 'Run the job-fit check.' },
  { id: 'demo', emoji: 'XII', name: 'Field test', how: 'Finish a playable case study.' },
  { id: 'ask', emoji: 'XIII', name: 'Interrogation', how: 'Ask a question in the “Ask about me” chat.' },
];

/** Intel files dropped in the game: one true fact about me each. */
export const intel = [
  { tag: 'Founder', title: 'Co-founded a startup', text: 'I co-founded Ticketdude, a ticketing platform that has sold 100K+ tickets and grew to six-figure ARR.' },
  { tag: 'Ticketdude', title: '5 hours → 30 minutes', text: 'We cut check-in for a 2,000-person event from five hours to thirty minutes, after I stood at the desk and watched where people got stuck.' },
  { tag: 'SS&C', title: 'AI for war rooms', text: 'My RAG incident assistant at SS&C is used by 15+ engineers in live war rooms and cut mean time to resolution by 30%.' },
  { tag: 'SS&C', title: '10K+ incidents indexed', text: 'It searches 10K+ past ServiceNow incidents and only answers from what it retrieves, so it cites real tickets instead of guessing.' },
  { tag: 'SRE', title: '95% less toil', text: 'I automated Akamai cache purges and their change requests, cutting manual SRE effort by 95%.' },
  { tag: 'Performance', title: '60 seconds → 1 ms', text: 'A cron aggregation layer with cached APIs took capacity-planning queries from about a minute to about a millisecond.' },
  { tag: 'Gupshup', title: 'One library, every team', text: 'At Gupshup I built a React component library adopted across all teams, speeding up development cycles by 30%.' },
  { tag: 'Hackathon', title: 'Best Technical Innovation', text: 'EnergX, voice-based mood journaling with sentiment analysis, won Best Technical Innovation at SHEHack ’25.' },
  { tag: 'Hackathon', title: 'Best Design', text: 'AnimaGo, an AR wildlife game with real-time species recognition, won Best Design at CivicHacks ’25.' },
  { tag: 'Education', title: 'MS, GPA 3.92', text: 'I moved from Bangalore to Boston for an MS in Software Engineering at Northeastern and finished with a 3.92 GPA.' },
  { tag: 'Open source', title: 'Fixes people use', text: 'I send small, well-tested PRs to projects like Hover Zoom+, Qiskit and NiceGUI. Five are merged so far.' },
  { tag: 'Off duty', title: 'Writer, dancer, artist', text: 'I publish a tech post on Substack every day, co-authored research at IEEE CONECCT 2021, and dance and make art when I’m not coding.' },
];

/**
 * Tailored links: add ?for=Company&role=sre to the URL you send with an application.
 * The hero greets that company and the page leads with the most relevant work.
 */
export const roles: Record<
  string,
  { label: string; pitch: string; work: string[]; skills: ElementKey[] }
> = {
  sre: {
    label: 'Site reliability',
    pitch: 'I’m an SRE at SS&C: I automate toil away and built the AI assistant our engineers use in live war rooms.',
    work: ['sre-automation', 'incident-assistant', 'ticketdude', 'coe-advising-bot'],
    skills: ['air', 'fire', 'earth', 'water'],
  },
  ai: {
    label: 'AI engineering',
    pitch: 'I ship grounded AI tools to production: a RAG assistant used in live incidents and a 24/7 advising bot for 6K+ students.',
    work: ['incident-assistant', 'coe-advising-bot', 'ticketdude', 'sre-automation'],
    skills: ['fire', 'earth', 'air', 'water'],
  },
  fullstack: {
    label: 'Full-stack',
    pitch: 'I co-founded and built Ticketdude end to end, from payments to check-in apps, and it has sold 100K+ tickets.',
    work: ['ticketdude', 'coe-advising-bot', 'incident-assistant', 'sre-automation'],
    skills: ['water', 'earth', 'fire', 'air'],
  },
  frontend: {
    label: 'Frontend',
    pitch: 'I build interfaces people use under pressure: check-in apps at a crowded door and a React library adopted by every team at Gupshup.',
    work: ['ticketdude', 'coe-advising-bot', 'incident-assistant', 'sre-automation'],
    skills: ['water', 'earth', 'fire', 'air'],
  },
  backend: {
    label: 'Backend',
    pitch: 'I build the systems underneath: 100K+ ticket transactions at Ticketdude and APIs that went from 60 seconds to 1 millisecond.',
    work: ['ticketdude', 'sre-automation', 'incident-assistant', 'coe-advising-bot'],
    skills: ['earth', 'air', 'fire', 'water'],
  },
};

/**
 * Behavioral interview answers in STAR form. Facts only: every line comes from the
 * case files and experience above. Add your own stories here (failure, conflict, ...).
 */
export const stories = [
  {
    q: 'Tell me about something you built from zero.',
    tags: ['Ownership', 'Product'],
    situation: 'Event organizers were checking in 2,000 people with spreadsheets, printouts and manual lookups. It took five hours.',
    task: 'As co-founder and tech lead of Ticketdude, I owned the platform: sales, check-in and reporting.',
    action: 'I stood at the registration desk and watched where people got stuck. Then we built cross-platform check-in (Flutter and a React PWA) with real-time ticket validation, on Django, Celery and Redis, with secure payments and live notifications.',
    result: 'Check-in for a 2,000-person event went from 5 hours to 30 minutes. The platform has sold 100K+ tickets, reached six-figure ARR, and is used at Duke and Northeastern.',
    link: '#ticketdude',
  },
  {
    q: 'Tell me about a time you reduced a risk nobody had asked you to fix.',
    tags: ['AI', 'Security', 'Judgment'],
    situation: 'During incidents at SS&C, engineers dug through ServiceNow by hand to find similar past issues, and some were pasting sensitive infrastructure details into public chatbots.',
    task: 'Give the team a fast, safe way to ask “have we seen this before?” without data leaving the company.',
    action: 'I built a RAG assistant over 10K+ ServiceNow incidents with LangChain, Amazon Bedrock (Claude) and Chroma, and constrained answers to retrieved context only, so it cites real incidents instead of guessing.',
    result: '15+ engineers adopted it in live war rooms. Mean time to resolution dropped 30%, and it replaced insecure ChatGPT use.',
    link: '#incident-assistant',
  },
  {
    q: 'Describe a build-versus-buy decision you made.',
    tags: ['Architecture', 'Decision making'],
    situation: 'Northeastern’s graduate advisors kept answering the same questions, and the vendor chatbots we evaluated fell short on scalability, data handling and workflow customization.',
    task: 'Find a way to answer routine questions around the clock without giving up control of student data and workflows.',
    action: 'After the vendor evaluation, I led the architecture of a custom in-house bot: guided conversational flows on top of the internal knowledge base and student-services workflows, built with Flask, JavaScript and an LLM.',
    result: 'It’s embedded in the advising website and answers a large share of questions on its own, 24/7, for 6K+ graduate students, so advisors can focus on the hard ones.',
    link: '#coe-advising-bot',
  },
  {
    q: 'Tell me about a time you automated repetitive work.',
    tags: ['Reliability', 'Automation'],
    situation: 'At SS&C, every Akamai cache purge needed a manual change request, which was slow and error-prone.',
    task: 'Take this operations work off the SRE team’s plate without losing the change-management trail.',
    action: 'I built a full-stack Flask app with async workers that purges the cache and files the ServiceNow change request automatically.',
    result: 'About 95% less manual SRE effort across the Intralinks platform.',
    link: '#sre-automation',
  },
  {
    q: 'Walk me through a performance problem you solved.',
    tags: ['Performance', 'Backend'],
    situation: 'Capacity-planning queries at SS&C took about a minute to return, which kept the metrics locked inside one team.',
    task: 'Make the data fast enough that other teams could use it.',
    action: 'I designed a cron-based aggregation layer that precomputes the numbers, and served them through cached wrapper APIs.',
    result: 'Queries went from about 60 seconds to about 1 millisecond, and other teams now use the metrics for their own planning.',
    link: '#sre-automation',
  },
];

/** "How it works" diagrams on the case files: one step per stage of the system. */
export const architectures: Record<string, { label: string; sub: string; note: string }[]> = {
  'incident-assistant': [
    { label: 'Question', sub: 'Engineer in a war room', note: 'An engineer describes the incident in plain words: symptoms, service, error.' },
    { label: 'Search', sub: 'Chroma · 10K+ incidents', note: 'The question is matched by meaning against 10K+ past ServiceNow incidents in a Chroma vector store.' },
    { label: 'Context', sub: 'Top matching tickets', note: 'Only the closest past incidents are passed on. Nothing else reaches the model.' },
    { label: 'Answer', sub: 'Bedrock (Claude) · LangChain', note: 'Claude on Amazon Bedrock answers from that context only, so it doesn’t guess, and the data stays inside the company.' },
    { label: 'Citations', sub: 'Flask UI', note: 'The answer links the real incidents it came from, so engineers can check before acting.' },
  ],
  ticketdude: [
    { label: 'Buy', sub: 'Secure payments', note: 'Attendees buy tickets online with secure payments.' },
    { label: 'Backend', sub: 'Django · Celery · Redis', note: 'Django handles orders and auth; Celery and Redis run background jobs and real-time notifications.' },
    { label: 'Check-in', sub: 'Flutter · React PWA', note: 'At the door, staff use the cross-platform check-in app on any phone or laptop.' },
    { label: 'Validate', sub: 'Real time', note: 'Tickets are validated in real time as guests arrive.' },
    { label: 'Report', sub: 'Live dashboards', note: 'Organizers watch arrivals live and get reports after the event, with ~95% less manual tracking.' },
  ],
  'sre-automation': [
    { label: 'Request', sub: 'Self-serve UI', note: 'An engineer asks for a cache purge in a simple web app instead of filing paperwork.' },
    { label: 'Flask app', sub: 'Async workers', note: 'The Flask backend hands the job to async workers so nobody waits on a page.' },
    { label: 'Purge', sub: 'Akamai', note: 'The worker purges the Akamai cache.' },
    { label: 'Change record', sub: 'ServiceNow API', note: 'It files the ServiceNow change request automatically, so the audit trail stays complete.' },
    { label: 'Done', sub: '95% less toil', note: 'What used to be a manual chore takes no SRE time at all.' },
  ],
};
