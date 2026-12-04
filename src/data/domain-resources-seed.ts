export interface DomainResourceSeed {
  domainSlug: string;
  title: string;
  url: string;
  category:
    | "official_docs"
    | "tutorial"
    | "tool"
    | "dataset"
    | "design_reference"
    | "template"
    | "guide"
    | "practice";
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  is_free: boolean;
}

export const INITIAL_LEARNING_RESOURCES: DomainResourceSeed[] = [
  // Full Stack Web Development
  { domainSlug: "full-stack-web-development", title: "Next.js Documentation", url: "https://nextjs.org/docs", category: "official_docs", description: "Official App Router, Server Components, and API Route Handlers guide.", difficulty: "beginner", is_free: true },
  { domainSlug: "full-stack-web-development", title: "PostgreSQL Official Documentation", url: "https://www.postgresql.org/docs/", category: "official_docs", description: "Relational schema design, indexing, transactions, and SQL reference.", difficulty: "intermediate", is_free: true },
  { domainSlug: "full-stack-web-development", title: "Supabase Auth & RLS Guide", url: "https://supabase.com/docs/guides/auth", category: "guide", description: "Server-side authentication and Row Level Security policy patterns.", difficulty: "intermediate", is_free: true },
  { domainSlug: "full-stack-web-development", title: "TypeScript Handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html", category: "official_docs", description: "Core TypeScript type system and strict typing patterns.", difficulty: "beginner", is_free: true },

  // Frontend Development
  { domainSlug: "frontend-development", title: "React Official Documentation", url: "https://react.dev/learn", category: "official_docs", description: "Modern React hooks, state management, and component composition.", difficulty: "beginner", is_free: true },
  { domainSlug: "frontend-development", title: "Tailwind CSS Documentation", url: "https://tailwindcss.com/docs", category: "official_docs", description: "Utility-first responsive layout, typography, and design tokens.", difficulty: "beginner", is_free: true },
  { domainSlug: "frontend-development", title: "MDN Web Accessibility (ARIA)", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility", category: "guide", description: "Keyboard navigation, semantic HTML, and WCAG AA accessibility.", difficulty: "intermediate", is_free: true },

  // Backend Development
  { domainSlug: "backend-development", title: "Node.js Documentation", url: "https://nodejs.org/docs/latest/api/", category: "official_docs", description: "Core Node.js runtime APIs, streams, crypto, and HTTP.", difficulty: "beginner", is_free: true },
  { domainSlug: "backend-development", title: "PostgreSQL Transactions & Locks", url: "https://www.postgresql.org/docs/current/tutorial-transactions.html", category: "guide", description: "ACID transactions, isolation levels, and concurrency safety.", difficulty: "intermediate", is_free: true },
  { domainSlug: "backend-development", title: "OWASP API Security Top 10", url: "https://owasp.org/API-Security/", category: "guide", description: "Broken object-level authorization, rate limiting, and API hardening.", difficulty: "advanced", is_free: true },

  // Python Development
  { domainSlug: "python-development", title: "Python 3 Official Docs", url: "https://docs.python.org/3/", category: "official_docs", description: "Standard library, typing, pathlib, asyncio, and packaging.", difficulty: "beginner", is_free: true },
  { domainSlug: "python-development", title: "FastAPI Documentation", url: "https://fastapi.tiangolo.com/", category: "official_docs", description: "Typed Python REST APIs with Pydantic validation and OpenAPI.", difficulty: "intermediate", is_free: true },
  { domainSlug: "python-development", title: "Pytest Documentation", url: "https://docs.pytest.org/en/stable/", category: "tool", description: "Fixtures, parametrized unit tests, and API integration testing.", difficulty: "intermediate", is_free: true },

  // Java Development
  { domainSlug: "java-development", title: "Spring Boot Guides", url: "https://spring.io/guides", category: "official_docs", description: "Official Spring Boot REST, JPA, and Spring Security tutorials.", difficulty: "beginner", is_free: true },
  { domainSlug: "java-development", title: "Java 21 API Specification", url: "https://docs.oracle.com/en/java/javase/21/docs/api/", category: "official_docs", description: "Core Java collections, concurrency, and standard library.", difficulty: "intermediate", is_free: true },
  { domainSlug: "java-development", title: "JUnit 5 User Guide", url: "https://junit.org/junit5/docs/current/user-guide/", category: "tool", description: "Modern unit and integration testing in Java.", difficulty: "intermediate", is_free: true },

  // Artificial Intelligence
  { domainSlug: "artificial-intelligence", title: "Google Gemini API Docs", url: "https://ai.google.dev/gemini-api/docs", category: "official_docs", description: "Structured outputs, embeddings, tool calling, and free-tier prototyping.", difficulty: "beginner", is_free: true },
  { domainSlug: "artificial-intelligence", title: "Ollama Local Models", url: "https://ollama.com/", category: "tool", description: "Run open-weights LLMs locally at zero API cost for development.", difficulty: "intermediate", is_free: true },
  { domainSlug: "artificial-intelligence", title: "pgvector Documentation", url: "https://github.com/pgvector/pgvector", category: "tool", description: "Vector similarity search inside PostgreSQL for RAG pipelines.", difficulty: "intermediate", is_free: true },

  // Machine Learning
  { domainSlug: "machine-learning", title: "Scikit-learn User Guide", url: "https://scikit-learn.org/stable/user_guide.html", category: "official_docs", description: "Pipelines, cross-validation, preprocessing, and model evaluation.", difficulty: "beginner", is_free: true },
  { domainSlug: "machine-learning", title: "PyTorch Tutorials", url: "https://pytorch.org/tutorials/", category: "tutorial", description: "Tensors, autograd, transfer learning, and training loops.", difficulty: "intermediate", is_free: true },
  { domainSlug: "machine-learning", title: "SHAP Explainability Docs", url: "https://shap.readthedocs.io/en/latest/", category: "tool", description: "Model-agnostic feature attributions and interpretability plots.", difficulty: "intermediate", is_free: true },

  // Data Science
  { domainSlug: "data-science", title: "Pandas Documentation", url: "https://pandas.pydata.org/docs/", category: "official_docs", description: "DataFrame cleaning, grouping, merges, and time-series analysis.", difficulty: "beginner", is_free: true },
  { domainSlug: "data-science", title: "Kaggle Open Datasets", url: "https://www.kaggle.com/datasets", category: "dataset", description: "Public benchmark datasets for EDA, cohorts, and forecasting.", difficulty: "beginner", is_free: true },
  { domainSlug: "data-science", title: "SciPy Stats Reference", url: "https://docs.scipy.org/doc/scipy/reference/stats.html", category: "official_docs", description: "Hypothesis testing, distributions, and A/B test power math.", difficulty: "intermediate", is_free: true },

  // Cybersecurity
  { domainSlug: "cybersecurity", title: "OWASP Top 10", url: "https://owasp.org/www-project-top-ten/", category: "guide", description: "Standard awareness document for web application security risks.", difficulty: "beginner", is_free: true },
  { domainSlug: "cybersecurity", title: "OWASP Cheat Sheet Series", url: "https://cheatsheetseries.owasp.org/", category: "guide", description: "Actionable defensive checklists for auth, CSP, SQLi, and uploads.", difficulty: "intermediate", is_free: true },
  { domainSlug: "cybersecurity", title: "NIST Incident Response Guide", url: "https://csrc.nist.gov/publications/detail/sp/800-61/rev-2/final", category: "official_docs", description: "Computer security incident handling and tabletop playbooks.", difficulty: "advanced", is_free: true },

  // Cloud Computing
  { domainSlug: "cloud-computing", title: "Cloudflare Docs", url: "https://developers.cloudflare.com/", category: "official_docs", description: "DNS, CDN caching rules, WAF rate limiting, and edge security.", difficulty: "beginner", is_free: true },
  { domainSlug: "cloud-computing", title: "Terraform Documentation", url: "https://developer.hashicorp.com/terraform/docs", category: "official_docs", description: "Infrastructure-as-Code state, modules, and plan verification.", difficulty: "intermediate", is_free: true },

  // DevOps
  { domainSlug: "devops", title: "Docker Documentation", url: "https://docs.docker.com/", category: "official_docs", description: "Multi-stage Dockerfiles, Compose stacks, and container security.", difficulty: "beginner", is_free: true },
  { domainSlug: "devops", title: "GitHub Actions Docs", url: "https://docs.github.com/en/actions", category: "official_docs", description: "CI/CD workflows, caching, matrix builds, and release automation.", difficulty: "beginner", is_free: true },
  { domainSlug: "devops", title: "Kubernetes Documentation", url: "https://kubernetes.io/docs/home/", category: "official_docs", description: "Deployments, readiness probes, ConfigMaps, and HPA autoscaling.", difficulty: "advanced", is_free: true },

  // UI/UX Design
  { domainSlug: "ui-ux-design", title: "Figma Help & Best Practices", url: "https://help.figma.com/hc/en-us", category: "official_docs", description: "Auto Layout, variables, components, and interactive prototyping.", difficulty: "beginner", is_free: true },
  { domainSlug: "ui-ux-design", title: "W3C WCAG 2.2 Guidelines", url: "https://www.w3.org/TR/WCAG22/", category: "guide", description: "Contrast ratios, focus visibility, and accessible interaction specs.", difficulty: "intermediate", is_free: true },

  // Mobile App Development
  { domainSlug: "mobile-app-development", title: "Expo Documentation", url: "https://docs.expo.dev/", category: "official_docs", description: "Expo Router, local storage, builds, and React Native APIs.", difficulty: "beginner", is_free: true },
  { domainSlug: "mobile-app-development", title: "React Native Documentation", url: "https://reactnative.dev/docs/getting-started", category: "official_docs", description: "Core components, navigation patterns, and mobile performance.", difficulty: "beginner", is_free: true },

  // Digital Marketing
  { domainSlug: "digital-marketing", title: "Google Search Central (SEO)", url: "https://developers.google.com/search/docs", category: "official_docs", description: "Technical SEO, structured data, crawlability, and Core Web Vitals.", difficulty: "beginner", is_free: true },
  { domainSlug: "digital-marketing", title: "Google Analytics 4 Help", url: "https://support.google.com/analytics/", category: "guide", description: "GA4 event taxonomy, funnels, and conversion attribution.", difficulty: "intermediate", is_free: true },

  // Social Media Management
  { domainSlug: "social-media-management", title: "Buffer Social Media Guides", url: "https://buffer.com/resources/", category: "guide", description: "Editorial calendars, short-form hooks, and organic growth metrics.", difficulty: "beginner", is_free: true },
  { domainSlug: "social-media-management", title: "LinkedIn Marketing Best Practices", url: "https://business.linkedin.com/marketing-solutions/success/best-practices", category: "guide", description: "B2B thought leadership formatting and audience engagement.", difficulty: "intermediate", is_free: true },

  // Video Editing
  { domainSlug: "video-editing", title: "DaVinci Resolve Training", url: "https://www.blackmagicdesign.com/products/davinciresolve/training", category: "official_docs", description: "Official editing, Fusion motion graphics, Fairlight audio, and color grading.", difficulty: "beginner", is_free: true },
  { domainSlug: "video-editing", title: "Pexels Free Stock Video", url: "https://www.pexels.com/videos/", category: "design_reference", description: "Royalty-free B-roll footage for authorized editing practice.", difficulty: "beginner", is_free: true },

  // AI and Business Automation
  { domainSlug: "ai-and-business-automation", title: "n8n Documentation", url: "https://docs.n8n.io/", category: "official_docs", description: "Workflow orchestration, webhook triggers, and error handling.", difficulty: "beginner", is_free: true },
  { domainSlug: "ai-and-business-automation", title: "Resend Email API Docs", url: "https://resend.com/docs", category: "official_docs", description: "Transactional email automation with sandbox/test-mode safety.", difficulty: "beginner", is_free: true },
];
