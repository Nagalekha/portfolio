/**
 * Skills the job-fit check looks for in a job description.
 * `find` spots the skill in the job post. `proof` (defaults to `find`) looks for evidence
 * in my own content; if nothing matches, the skill is reported as a gap, honestly.
 * `near` lists skills I do have that transfer, shown next to a gap.
 */
export type SkillDef = {
  name: string;
  group: string;
  find: string;
  proof?: string;
  near?: string[];
};

export const skillDefs: SkillDef[] = [
  // Languages
  { name: 'Python', group: 'Languages', find: '\\bpython\\b' },
  { name: 'TypeScript', group: 'Languages', find: '\\btypescript\\b|\\bts\\b(?=[,/ ])' },
  { name: 'JavaScript', group: 'Languages', find: '\\bjavascript\\b|\\bes6\\b|\\becmascript\\b', proof: 'javascript|react|node' },
  { name: 'Java', group: 'Languages', find: '\\bjava\\b(?!script)' },
  { name: 'Go', group: 'Languages', find: '\\bgolang\\b|\\bgo\\b(?=\\s*[,/)]|\\s+(?:and|or)\\b)|(?<=[,/(]\\s*)\\bgo\\b', proof: '\\bgo\\b|golang' },
  { name: 'C / C++', group: 'Languages', find: '\\bc\\+\\+|\\bc\\/c\\+\\+|\\bcpp\\b', proof: 'c \\/ c\\+\\+|c\\+\\+' },
  { name: 'C#', group: 'Languages', find: '\\bc#|\\.net\\b|dotnet', near: ['Java', 'TypeScript'] },
  { name: 'Rust', group: 'Languages', find: '\\brust\\b', near: ['Go', 'C / C++'] },
  { name: 'Ruby', group: 'Languages', find: '\\bruby\\b|\\brails\\b', near: ['Python', 'Django'] },
  { name: 'Kotlin / Swift', group: 'Languages', find: '\\bkotlin\\b|\\bswift\\b|\\bios\\b|\\bandroid\\b', proof: 'flutter|react native', near: ['Flutter', 'React Native'] },
  { name: 'PHP', group: 'Languages', find: '\\bphp\\b|\\blaravel\\b' },
  { name: 'SQL', group: 'Languages', find: '\\bsql\\b', proof: '\\bsql\\b|postgres|mysql' },

  // Frontend
  { name: 'React', group: 'Frontend', find: '\\breact(?:\\.js|js)?\\b(?! native)' },
  { name: 'Next.js', group: 'Frontend', find: '\\bnext\\.?js\\b' },
  { name: 'Angular', group: 'Frontend', find: '\\bangular\\b' },
  { name: 'Vue', group: 'Frontend', find: '\\bvue(?:\\.js)?\\b|\\bnuxt\\b', near: ['React', 'Angular'] },
  { name: 'React Native', group: 'Frontend', find: '\\breact native\\b' },
  { name: 'Flutter', group: 'Frontend', find: '\\bflutter\\b|\\bdart\\b' },
  { name: 'HTML & CSS', group: 'Frontend', find: '\\bhtml5?\\b|\\bcss3?\\b|\\btailwind\\b', proof: 'react|web design|frontend' },
  { name: 'Frontend', group: 'Frontend', find: '\\bfront[- ]?end\\b|\\bui engineer', proof: 'react|frontend|component library' },

  // Backend
  { name: 'Node.js', group: 'Backend', find: '\\bnode(?:\\.js|js)?\\b' },
  { name: 'Express', group: 'Backend', find: '\\bexpress(?:\\.js|js)?\\b' },
  { name: 'Django', group: 'Backend', find: '\\bdjango\\b' },
  { name: 'Flask', group: 'Backend', find: '\\bflask\\b' },
  { name: 'FastAPI', group: 'Backend', find: '\\bfastapi\\b' },
  { name: 'Spring Boot', group: 'Backend', find: '\\bspring\\b' },
  { name: 'GraphQL', group: 'Backend', find: '\\bgraphql\\b' },
  { name: 'gRPC', group: 'Backend', find: '\\bgrpc\\b' },
  { name: 'REST APIs', group: 'Backend', find: '\\brest(?:ful)?\\b|\\bapis?\\b', proof: 'rest api|apis|api gateway' },
  { name: 'Microservices', group: 'Backend', find: 'micro-?services?', proof: 'microservice' },
  { name: 'Backend', group: 'Backend', find: '\\bback[- ]?end\\b|server-side', proof: 'backend|microservice|django|flask' },
  { name: 'Kafka / queues', group: 'Backend', find: '\\bkafka\\b|\\brabbitmq\\b|\\bsqs\\b|message queues?|event-driven|\\bcelery\\b', proof: 'kafka|celery|event-driven|job queue' },
  { name: 'Redis / caching', group: 'Backend', find: '\\bredis\\b|\\bmemcached\\b|caching', proof: 'redis|cache' },

  // Data
  { name: 'PostgreSQL', group: 'Data', find: '\\bpostgres(?:ql)?\\b' },
  { name: 'MySQL', group: 'Data', find: '\\bmysql\\b' },
  { name: 'MongoDB', group: 'Data', find: '\\bmongo(?:db)?\\b|\\bnosql\\b' },
  { name: 'DynamoDB', group: 'Data', find: '\\bdynamo(?:db)?\\b', near: ['MongoDB', 'Redis / caching'] },
  { name: 'Elasticsearch', group: 'Data', find: '\\belastic(?:search)?\\b|\\bopensearch\\b', near: ['Vector search', 'Splunk'] },
  { name: 'Spark / Airflow', group: 'Data', find: '\\bspark\\b|\\bairflow\\b|\\bdbt\\b|\\bsnowflake\\b|data pipelines?|\\betl\\b', proof: 'data transformation pipeline|aggregation', near: ['Kafka / queues', 'Python'] },
  { name: 'Analytics dashboards', group: 'Data', find: 'dashboards?', proof: 'dashboard' },

  // AI
  { name: 'LLMs', group: 'AI', find: '\\bllms?\\b|large language models?|generative ai|\\bgenai\\b|\\bgpt\\b|\\bclaude\\b', proof: '\\bllm|llama|claude|openai|bedrock' },
  { name: 'RAG', group: 'AI', find: '\\brag\\b|retrieval[- ]augmented|retrieval', proof: '\\brag\\b|retriev' },
  { name: 'LangChain', group: 'AI', find: '\\blangchain\\b|\\bllamaindex\\b|\\blanggraph\\b', proof: 'langchain' },
  { name: 'Vector search', group: 'AI', find: 'vector (?:db|database|store|search)|embeddings?|\\bpinecone\\b|\\bpgvector\\b|\\bchroma\\b|semantic search', proof: 'chroma|semantic search' },
  { name: 'Prompt engineering', group: 'AI', find: 'prompt(?:ing| engineering|s)\\b', proof: 'prompt' },
  { name: 'AI agents', group: 'AI', find: '\\bagents?\\b|agentic|tool use|function calling', proof: '\\bagent' },
  { name: 'Evals', group: 'AI', find: '\\bevals?\\b|evaluation', proof: 'evals|evaluating|validation' },
  { name: 'Amazon Bedrock', group: 'AI', find: '\\bbedrock\\b' },
  { name: 'OpenAI API', group: 'AI', find: '\\bopenai\\b' },
  { name: 'Hugging Face', group: 'AI', find: 'hugging ?face|transformers' },
  { name: 'PyTorch', group: 'AI', find: '\\bpytorch\\b|\\btorch\\b' },
  { name: 'TensorFlow', group: 'AI', find: '\\btensorflow\\b|\\bkeras\\b', near: ['PyTorch', 'scikit-learn'] },
  { name: 'scikit-learn', group: 'AI', find: 'scikit|sklearn' },
  { name: 'Machine learning', group: 'AI', find: 'machine learning|\\bml\\b', proof: 'ensemble learning|pytorch|scikit|sentiment' },
  { name: 'NLP', group: 'AI', find: '\\bnlp\\b|natural language', proof: 'natural language|intent classification|sentiment' },
  { name: 'Computer vision', group: 'AI', find: 'computer vision|\\bopencv\\b|object detection|\\byolo', proof: 'yolo|opencv|species recognition' },

  // Cloud & reliability
  { name: 'AWS', group: 'Cloud', find: '\\baws\\b|amazon web services|\\bec2\\b|\\bs3\\b', proof: '\\baws\\b|bedrock|lambda' },
  { name: 'GCP', group: 'Cloud', find: '\\bgcp\\b|google cloud|\\bbigquery\\b', near: ['AWS'] },
  { name: 'Azure', group: 'Cloud', find: '\\bazure\\b', near: ['AWS'] },
  { name: 'Serverless', group: 'Cloud', find: 'serverless|\\blambda\\b|cloud functions', proof: 'lambda|vercel' },
  { name: 'Docker', group: 'Cloud', find: '\\bdocker\\b|containers?' , proof: 'docker' },
  { name: 'Kubernetes', group: 'Cloud', find: '\\bkubernetes\\b|\\bk8s\\b|\\beks\\b|\\bgke\\b', proof: 'kubernetes' },
  { name: 'Terraform', group: 'Cloud', find: '\\bterraform\\b|infrastructure as code|\\biac\\b|cloudformation', proof: 'terraform' },
  { name: 'CI/CD', group: 'Cloud', find: 'ci\\/cd|\\bci\\b|continuous (?:integration|delivery|deployment)|github actions|jenkins', proof: 'ci\\/cd|github actions' },
  { name: 'Linux', group: 'Cloud', find: '\\blinux\\b|\\bunix\\b|\\bbash\\b|shell scripting', proof: 'cron|kubernetes', near: ['Docker', 'Kubernetes'] },
  { name: 'SRE & reliability', group: 'Reliability', find: '\\bsre\\b|site reliability|reliability|\\bslos?\\b|\\bslis?\\b|uptime|availability', proof: 'site reliability|reliability|sre' },
  { name: 'Observability', group: 'Reliability', find: 'observability|monitoring|alerting|telemetry|datadog|prometheus|grafana|new relic|opentelemetry|\\bsplunk\\b|dynatrace', proof: 'splunk|dynatrace|alerting|detection' },
  { name: 'Incident response', group: 'Reliability', find: 'incidents?|on-?call|pager|postmortem|root cause|\\brca\\b|\\bmttr\\b', proof: 'incident|war room|rca' },
  { name: 'Performance', group: 'Reliability', find: 'performance|latency|scalab|high[- ]traffic|optimi[sz]', proof: 'latency|scaled|faster|1ms' },

  // Ways of working
  { name: 'Testing', group: 'Practice', find: 'testing|\\btdd\\b|unit tests?|\\bjest\\b|\\bpytest\\b|\\bjunit\\b|test automation', proof: 'tdd|jest|junit|well-tested|test-first' },
  { name: 'System design', group: 'Practice', find: 'system design|architect|distributed systems|scalable systems', proof: 'architecture|microservice|sharding|event-driven' },
  { name: 'Security & privacy', group: 'Practice', find: 'security|privacy|compliance|\\bauth(?:entication|orization)?\\b|\\boauth\\b|\\bjwt\\b', proof: 'secure|auth|sensitive|jwt' },
  { name: 'Mentoring & leadership', group: 'Practice', find: 'mentor|lead(?:ership)?\\b|tech lead|ownership|own(?:ing)? (?:features|projects)', proof: 'mentor|led |lead|co-founder' },
  { name: 'Startup / 0→1', group: 'Practice', find: 'startup|0 ?(?:→|to|-) ?1|zero to one|early[- ]stage|founding|fast-paced|ambiguity', proof: 'co-founded|founder|from zero' },
  { name: 'Product & UX sense', group: 'Practice', find: 'product (?:sense|thinking|minded|mindset)|user[- ]centered|customer[- ]focused|\\bux\\b|user experience', proof: 'user-centered|product thinking|watched where people|ux' },
  { name: 'Communication', group: 'Practice', find: 'communicat|collaborat|cross-functional|stakeholders', proof: 'communication|collaborat|documentation' },
];
