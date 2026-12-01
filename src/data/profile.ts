export interface ProfileHandles {
  githubUsername: string;
  leetcodeUsername: string;
}

export interface ProfileIdentity {
  name: string;
  role: string;
  recruiterPitch: string;
  engineerPitch: string;
  location: string;
  availability: string;
  handles: ProfileHandles;
  links: {
    github: string;
    linkedin: string;
    email: string;
    resume: string;
  };
}

export interface ExperienceEntry {
  title: string;
  organization: string;
  period: string;
  recruiterBullets: string[];
  engineerBullets: string[];
}

export interface LinkedInHighlight {
  id: string;
  date: string;
  title: string;
  summary: string;
  url: string;
}

export type TechRadarStatus = "Adopt" | "Trial" | "Assess";

export interface TechRadarItem {
  name: string;
  category: "Languages & Frameworks" | "Data & Systems" | "AI & Orchestration" | "Infra & DevOps";
  status: TechRadarStatus;
  note: string;
}

export interface ProfileData {
  identity: ProfileIdentity;
  experience: ExperienceEntry[];
  linkedinHighlights: LinkedInHighlight[];
  techRadar: TechRadarItem[];
}

export const profile: ProfileData = {
  identity: {
    name: "Harsh Raval",
    role: "Software & AI/Data Engineer",
    recruiterPitch:
      "Full-stack and data engineer specializing in scalable systems, distributed pipelines, and production AI architectures that convert business requirements into reliable infrastructure.",
    engineerPitch:
      "Architecting resilient event-driven backends, low-latency data pipelines, and evaluated multi-agent LLM systems with strict type safety, zero-cost abstractions, and rigorous observability.",
    location: "India",
    availability: "Open to interesting engineering problems",
    handles: {
      githubUsername: "",
      leetcodeUsername: "",
    },
    links: {
      github: "https://github.com",
      linkedin: "https://linkedin.com",
      email: "mailto:hello@harsh.dev",
      resume: "/resume.pdf",
    },
  },
  experience: [
    {
      title: "Senior Software / Data Engineer",
      organization: "Scale Systems Lab",
      period: "2024 — Present",
      recruiterBullets: [
        "Led architecture of high-throughput data processing workflows serving 10M+ daily records with 99.95% uptime.",
        "Reduced query latency by 45% and cloud compute spend by 32% through data partitioning and query optimization.",
        "Collaborated with product teams to ship mission-critical LLM evaluation and ingestion pipelines.",
      ],
      engineerBullets: [
        "Engineered streaming ingestion layer with Apache Kafka, PySpark Structured Streaming, and Delta Lake ACID tables.",
        "Designed self-healing Celery worker clusters with Redis backplanes and dead-letter queue replay mechanisms.",
        "Built evaluated LangGraph agent orchestration pipelines featuring structured JSON validation and fallback circuits.",
      ],
    },
    {
      title: "Software Engineer — Backend & Data",
      organization: "Hyperion Cloud Technologies",
      period: "2022 — 2024",
      recruiterBullets: [
        "Designed and implemented REST and gRPC microservices supporting core customer-facing applications.",
        "Automated continuous integration and deployment pipelines, reducing release rollback rates to under 0.5%.",
        "Mentored junior engineers and standardized strict TypeScript and Python code review guidelines.",
      ],
      engineerBullets: [
        "Refactored PostgreSQL analytical queries, introducing composite indexing and materialized views to eliminate query spikes.",
        "Developed custom Dockerized microservice runners deployed on Kubernetes with automated Prometheus metrics scrape targets.",
        "Integrated distributed OpenTelemetry tracing and structured JSON logging across FastAPI and Node.js microservices.",
      ],
    },
    {
      title: "Systems & Software Associate",
      organization: "Matrix Analytics",
      period: "2021 — 2022",
      recruiterBullets: [
        "Built automated reporting pipelines that transformed unstructured client datasets into executive BI dashboards.",
        "Implemented data quality gates preventing corrupted feeds from propagating into production reporting.",
      ],
      engineerBullets: [
        "Authored PySpark star-schema normalization jobs with Great Expectations assertions in automated CI test runs.",
        "Implemented bash automation tooling and systemd service watchdogs across Ubuntu production hosts.",
      ],
    },
  ],
  linkedinHighlights: [],
  techRadar: [
    {
      name: "Python",
      category: "Languages & Frameworks",
      status: "Adopt",
      note: "Primary language for data engineering, scientific compute, and production LLM orchestration.",
    },
    {
      name: "TypeScript",
      category: "Languages & Frameworks",
      status: "Adopt",
      note: "Standard for frontend, full-stack Next.js systems, and type-safe API boundaries.",
    },
    {
      name: "Next.js (App Router)",
      category: "Languages & Frameworks",
      status: "Adopt",
      note: "Zero-cost client bundles via Server Components, server actions, and standalone Docker targets.",
    },
    {
      name: "SQL & PostgreSQL",
      category: "Data & Systems",
      status: "Adopt",
      note: "Deep index optimization, pgvector embeddings, foreign data wrappers, and complex CTE transformations.",
    },
    {
      name: "PySpark & Delta Lake",
      category: "Data & Systems",
      status: "Adopt",
      note: "Distributed batch and streaming ETL, schema evolution, and ACID transactional storage.",
    },
    {
      name: "Docker & Containerd",
      category: "Infra & DevOps",
      status: "Adopt",
      note: "Multi-stage deterministic builds, minimal distroless base images, and compose orchestration.",
    },
    {
      name: "Linux (Ubuntu / Debian)",
      category: "Infra & DevOps",
      status: "Adopt",
      note: "Daily driver, systemd daemon management, bash tooling, kernel cgroup limits, and homelab servers.",
    },
    {
      name: "LangGraph & Tool Calling",
      category: "AI & Orchestration",
      status: "Trial",
      note: "State-machine cyclical graphs with checkpoint persistence, guardrail verification, and human-in-the-loop gates.",
    },
    {
      name: "Quantized Inference (vLLM / Ollama)",
      category: "AI & Orchestration",
      status: "Trial",
      note: "Local self-hosted 4-bit / 8-bit model inference servers with high-throughput PagedAttention.",
    },
    {
      name: "ClickHouse",
      category: "Data & Systems",
      status: "Assess",
      note: "Real-time columnar OLAP evaluation for developer telemetry and high-cardinality event ingestion.",
    },
    {
      name: "Rust",
      category: "Languages & Frameworks",
      status: "Assess",
      note: "Evaluating for high-throughput native CLI tools and data pipeline parsers.",
    },
    {
      name: "Cloudflare Workers & D1",
      category: "Infra & DevOps",
      status: "Assess",
      note: "Edge compute and distributed SQLite for lightweight low-latency caching layers.",
    },
  ],
};
