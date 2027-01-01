// Everything the site says about me lives here. resume/resume.tex is the
// canonical résumé; keep the two in step when either changes.

export const siteConfig = {
  title: "Yakshith Daggupati",
  description:
    "Software engineer at JPMorgan Chase in Hyderabad, working on search, analytics, and infrastructure for an internal API platform.",
  baseUrl: "https://yakshith15.github.io",
  author: "Yakshith Daggupati",
  location: "Hyderabad, India",
  theme: {
    toggleEnabled: true,
    defaultTheme: "dark" as "light" | "dark",
  },
};

export const links = {
  email: "mailto:daggupatiyakshithnaidu@gmail.com",
  github: "https://github.com/Yakshith15",
  linkedin: "https://www.linkedin.com/in/yakshithnaidu/",
  resume: "/resume.pdf",
};

export const intro =
  "I’m a software engineer at JPMorgan Chase, working on search, analytics, and infrastructure for an internal API platform. Outside work, I explore distributed systems, databases, and networking by building things from scratch.";

// Each point is one sentence or two. Wrap the result worth catching in
// **double asterisks** and it renders bold. Keep the wording in step with
// resume/resume.tex.
export type Role = {
  title: string;
  dates: string;
  points: string[];
};

export const work = {
  employer: "JPMorgan Chase",
  url: "https://www.jpmorganchase.com",
  roles: [
    {
      title: "Software Engineer I",
      dates: "Jul 2025 – present",
      points: [
        "Scaled the analytics pipeline from 15K events in 6 hours to **300K in under 90 minutes, about 80x the throughput**, by batching changes and rebuilding each API’s full record at most once a minute instead of on every change. That also cut OpenSearch storage by **45%**.",
        "Built search for the internal API catalog, combining keyword (BM25) and semantic search behind a per-query router. Relevance rose **~40%** over keyword search alone.",
        "Fixed a production outage when OpenSearch ran out of disk, with **no data loss**.",
        "Built and demoed a gRPC and Redis pub/sub proof of concept for the REST-only global rate limiting service, with an estimated **60%** lower p99 latency and **2x the throughput**. It was later adopted in production.",
        "Maintain EKS infrastructure for my team’s services: preparing them for cluster upgrades, and tuning CPU and memory limits to fix failing pods.",
      ],
    },
    {
      title: "Software Engineer Intern",
      dates: "Jan 2025 – Jul 2025",
      points: [
        "Moved secrets for 4 services to AWS Secrets Manager, with encryption at rest, IAM-scoped access, and audit logging.",
        "Built the audit history page in React for the portal where teams publish and subscribe to APIs. It shows every change made to an API and is used by all API consumers.",
      ],
    },
  ] as Role[],
};

export type Project = {
  id: string;
  name: string;
  status: string;
  tagline: string;
  proof: string;
  tags: string[];
  summary: string;
  description: string;
  highlights: string[];
  note?: string;
  repo?: string;
  writeup?: string;
};

// Add `repo` and `writeup` only when the link resolves.
export const projects: Project[] = [
  {
    id: "moverr",
    name: "Moverr",
    status: "2026",
    tagline: "Ride-hailing location service",
    proof: "1.58 ms median lookups, 10x faster than PostGIS",
    tags: ["Go", "WebSocket", "PostGIS", "Redis"],
    summary:
      "A ride-hailing location service in Go: it takes driver GPS pings over WebSocket, stores them in Postgres, and answers nearby-driver queries from a Redis geo index.",
    description:
      "Moverr is the location service behind a ride-hailing app, the kind Uber or Ola runs. Drivers stream GPS pings over WebSocket or HTTP, the pings persist to Postgres with PostGIS, and a Redis geo set, kept in step by an async dual-write, answers nearby-driver queries fast enough for a matching loop. A Go fleet simulator drives it with thousands of drivers.",
    highlights: [
      "Load-tested at 2,000 simulated drivers: 80,000 pings stored in two minutes with zero errors and a p99 insert latency of 13.7 ms, after sizing the connection pool from Little's Law",
      "Nearby-driver lookups from Redis at a median of 1.58 ms, against 16.08 ms for the same query on PostGIS: about 10x faster in a local benchmark at that fleet size",
      "Stale drivers evicted with TTL keys and a background sweeper, so a nearby query stays a single GEOSEARCH; the trade-off is written up as a design record",
      "Fleet simulator with pluggable sinks: stdout, file, HTTP, and WebSocket with one persistent connection per driver",
    ],
    note: "The repository is not public yet.",
  },
  {
    id: "gfs",
    name: "Google File System",
    status: "In progress",
    tagline: "Distributed file system",
    proof: "Reads keep working when a chunkserver dies",
    tags: ["Go", "gRPC", "Docker Compose"],
    summary:
      "A from-scratch build of the Google File System paper: a master, chunkservers, and a client that stores files as replicated chunks. Reads and writes work end to end; leases and recovery come next.",
    description:
      "Files are split into 64 MB chunks, and each chunk is written to three chunkservers. The master keeps the metadata: which chunks make up a file, and which servers hold them. The client asks the master where a chunk lives, then reads and writes it directly with the chunkservers over gRPC. I am building it in phases to understand consistency, replica placement, and failure recovery.",
    highlights: [
      "New chunks are placed on the least-loaded live chunkservers, with a configurable replication factor",
      "Chunkservers report the chunks they hold by heartbeat; the master marks one dead after three missed heartbeats and stops sending reads to it",
      "Reads fail over to another replica when a chunkserver is down",
      "A put, get, and ls command-line tool, and a Docker Compose cluster with one master and three chunkservers",
      "Next: primary leases and write ordering, then atomic record append, a durable operation log, and re-replication",
    ],
    repo: "https://github.com/Yakshith15/GFS",
  },
  {
    id: "homelab",
    name: "Homelab",
    status: "2026",
    tagline: "My own Kubernetes cluster",
    proof: "Every deploy is a Git commit",
    tags: ["k3s", "Argo CD", "Tailscale"],
    summary:
      "A k3s cluster on a laptop that runs the apps I write. Argo CD deploys everything from Git, and only my own devices can reach it, over Tailscale.",
    description:
      "A laptop running Ubuntu and a single-node k3s cluster, which hosts the small apps I write alongside Jellyfin and MinIO. Every app is an Argo CD application defined in Git, so adding one means committing a manifest. Nothing is exposed to the public internet: my devices connect over a private Tailscale network.",
    highlights: [
      "App-of-apps setup: one root application manages the rest, including Argo CD itself, and corrects drift from Git",
      "New container images roll out on their own: Argo CD Image Updater commits each new digest to Git, and Argo CD deploys it",
      "Rebuilt from WSL2 onto bare-metal Ubuntu in October 2026: Git redeployed the apps, and the steps are kept as a runbook",
    ],
  },
];

export const education = {
  degree: "B.E. in Computer Science Engineering (AI & ML)",
  institution: "Chaitanya Bharathi Institute of Technology",
  dates: "Dec 2021 – May 2025",
  grade: "9.4 CGPA",
};

export const publication = {
  title: "Automated Image Captioning with Multilingual Translation and Speech Synthesis",
  details: "Co-author, Springer, 2026",
  url: "https://link.springer.com/chapter/10.1007/978-3-032-33535-7_4",
};

// Each links to its public badge.
export const certifications: { name: string; url: string }[] = [
  {
    name: "Certified Kubernetes Application Developer (CKAD)",
    url: "https://www.credly.com/badges/8e380278-c686-401f-bf12-4c769f69e685",
  },
  {
    name: "AWS Certified Developer – Associate",
    url: "https://www.credly.com/badges/06b690e9-80a6-4428-a4e2-0f4abd15b596",
  },
  {
    name: "AWS Certified Cloud Practitioner",
    url: "https://www.credly.com/badges/77ca906c-9b03-4570-b386-3dbb319b572e",
  },
];

export const stack: { name: string; items: string[] }[] = [
  { name: "Languages", items: ["Go", "Java", "Python", "TypeScript", "JavaScript", "C++"] },
  { name: "Backend", items: ["Spring Boot", "gRPC", "PostgreSQL", "Redis", "OpenSearch"] },
  { name: "Infrastructure", items: ["AWS", "Kubernetes", "Docker", "OPA", "Splunk"] },
  { name: "Frontend", items: ["React"] },
];
