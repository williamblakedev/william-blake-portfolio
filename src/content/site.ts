export const site = {
  name: "William Blake",
  title: "Software Engineer",
  location: "Auckland, New Zealand",
  url: "https://williamblake.dev",
  email: "william.blake021@gmail.com",
  linkedin: "https://www.linkedin.com/in/williamblake-dev",
  githubProfile: "https://github.com/williamblakedev",
  github: "https://github.com/williamblakedev/william-blake-portfolio",
  cv: "/William-Blake-CV.pdf",
  hero: {
    eyebrow: "Software Engineer · AI tooling & data · Auckland",
    headline: "William Blake",
    lede: "Software Engineer at Dimension Software. I build the tooling that lets AI assistants work with live industrial data: MCP servers and APIs over SQL and PI System data, with approvals, audit trails and rollback built in.",
    photo: "/images/william-snow.jpg",
    photoAlt: "William Blake in the mountains",
    primaryCta: { label: "View work", href: "#projects" },
    secondaryCta: { label: "Get in touch", href: "#contact" },
  },
  about: {
    eyebrow: "About",
    title: "Build it, ship it, stay with it.",
    body: [
      "I'm a Software Engineer at Dimension Software, where most of my work is AI engineering and tooling over data: MCP (Model Context Protocol) servers that let Claude read from, and carefully change, an industrial asset-management platform and the SQL and PI System data behind it.",
      "The interesting part isn't getting a model to call an API. It's making that safe to use on real systems: read-only by default, every change previewed and approved first, logged, and reversible. I test assistant behaviour with evaluations instead of trusting prompts, and I review everything AI writes before it ships.",
      "Before Dimension I shipped production software in healthcare and energy: a clinical tool I led as a five-person capstone team for Health New Zealand, and a fault-detection model on Azure at Top Energy. Both taught me to get useful in a messy, high-stakes domain quickly. Based in Auckland.",
    ],
    interests: [
      "AI tooling & MCP",
      "Data & SQL",
      "Safe-by-default agents",
      "Evals",
      "Production reliability",
    ],
  },
  experience: [
    {
      kind: "work",
      role: "Software Engineer",
      org: "Dimension Software",
      dates: "Sep 2026 — Present",
      summary:
        "AI engineering and tooling over industrial data: the MCP servers and APIs that let AI assistants read from and act on real systems, plus full-stack feature work.",
      points: [
        "Build and maintain a Python MCP server and plugin that gives Claude read access, and guarded write access, to an industrial asset-management platform: its pages, SQL data sources and the AVEVA PI System behind it.",
        "Designed the safety model: production is read-only by default, every change is previewed and needs an explicit yes, and each one is logged and can be rolled back.",
        "Wrote task skills and an evaluation harness so assistant behaviour can be tested and regressions caught, rather than relying on prompts alone.",
        "Connected the assistant to the team's engineering workflow (Jira, Harvest, Zendesk, Gitea) and ship it to engineers as versioned releases.",
        "Ship features end to end, from the database and back-end services through to the screens people use.",
      ],
    },
    {
      kind: "work",
      role: "R&D Lead Engineer (AUT Capstone)",
      org: "Health New Zealand / Te Whatu Ora · final-year capstone, alongside study",
      dates: "Jul 2025 — Jun 2026",
      image: "/images/health-nz.jpg",
      imageAlt:
        "William Blake with the Health New Zealand spinal cord injury assessment team",
      imagePosition: "center center",
      summary:
        "Led a team of five building the ISNCSCI Assessment Tool, production software clinicians use daily, as my degree's capstone project.",
      points: [
        "Set the technical direction, managed the Supabase PostgreSQL database, and built the clinician dashboard and profile section.",
        "Owned work through requirements, implementation, testing, go-live and support, rather than treating ship as the end.",
        "Learned a dense clinical domain fast enough to ship tools people could trust; sat with non-technical users and iterated on awkward flows.",
        "Collaborated through design conversations, reviews and documentation; used Cursor and Claude daily with judgement about where AI helps and where it needs a human.",
      ],
    },
    {
      kind: "work",
      role: "Digital Systems Engineer (Summer Internship)",
      org: "Top Energy Ltd",
      dates: "Nov 2025 — Feb 2026",
      image: "/images/top-energy.png",
      imageAlt: "Top Energy Outage Centre map of Northland with planned and unplanned outages",
      imagePosition: "center center",
      summary:
        "Built cloud data and ML workflows on Azure against real infrastructure — including a production fault-detection model on pole imagery.",
      points: [
        "Shipped a pole-imagery fault-detection model at 95% accuracy and recall, replacing days of manual work.",
        "Delivered integrations across SharePoint, Entra and FME that had to keep working when source systems were messy.",
        "Led practical Copilot adoption: used AI to move faster, reviewed generated code before it shipped, and shared that judgement with the team.",
      ],
    },
    {
      kind: "education",
      role: "Bachelor of Computer and Information Sciences",
      org: "Auckland University of Technology",
      dates: "Jul 2023 — Jun 2026",
      image: "/images/william-grad.jpg",
      imageAlt:
        "William Blake at graduation holding a Bachelor of Computer and Information Sciences certificate",
      imagePosition: "center center",
      summary:
        "Software engineering across Python, Java, SQL and TypeScript — building working systems, not just completing labs.",
      points: [
        "Advanced courses in AI & ML, Data Science, Project Management and codebases.",
        "Full stack applications including Taxi App, Pub Quiz using OpenAI, Shortest Path Maze Finder and a Digital ISNCSCI web app.",
        "Member of AUT CSEA, AUT Basketball and AUT Gym.",
      ],
    },
  ],
  projects: [
    {
      name: "AI tooling for an industrial data platform",
      year: "2026",
      status: "In daily use",
      featured: true,
      description:
        "An MCP server and plugin that lets Claude work with an industrial asset-management platform and the SQL and PI System data behind it. Engineers use it to build and check pages, query and diagnose data sources, and trace stale or broken tags, with the assistant doing the legwork and a person approving every change.",
      highlights: [
        "Preview, approve, apply, roll back: no write happens without an explicit yes, and every change is logged and reversible.",
        "Read-only on production and client systems by default; writes are limited to a development sandbox until approved.",
        "Skills and an evaluation harness test how the assistant behaves, so changes to prompts and tools don't quietly break it.",
        "Job state carries across sessions and ties back to tickets and timesheets, so work isn't lost between conversations.",
      ],
      stack: ["Python", "MCP", "Claude", "SQL", "AVEVA PI System", "REST APIs"],
      role: "I design, build and release it. It's internal to Dimension Software, so there's no public repository; I'm happy to walk through it in an interview.",
      href: null,
    },
    {
      name: "ISNCSCI Assessment Tool",
      year: "2025",
      status: "Production",
      featured: false,
      highlights: [],
      description:
        "React/TypeScript web app for neurological classification of spinal cord injuries, deployed at a major NZ hospital. Assessment views, draft/status workflows and reusable hooks in a high-stakes clinical setting — software that had to be correct when a clinician was with a patient, not only in a demo.",
      stack: ["Next.js", "React", "TypeScript", "Supabase"],
      role: "Team of 5 — I led the team, set the direction, built the dashboard and profile section, and managed the database.",
      href: "https://github.com/Vrishab17/SpinalCordProject",
    },
    {
      name: "Trivia on Tap",
      year: "2024",
      status: "Shipped",
      featured: false,
      highlights: [],
      description:
        "Full-stack pub quiz with OpenAI for live question generation, plus scoring, persistence and multi-user flows. Built to make an AI-backed product usable rather than leaving it as a prototype.",
      stack: ["React", "TypeScript", "Tailwind", "Supabase", "OpenAI API"],
      role: "Team of 4 — I designed the frontend, including the dashboard and button interactions.",
      href: "https://github.com/rafaelmarcoo/trivia-on-tap",
    },
  ],
  services: {
    eyebrow: "Freelance · AI systems & automation",
    title: "AI that knows your business and works in your tools.",
    intro:
      "I set up the AI layer for small teams: Claude connected to your systems through MCP servers, skills that teach it how you work, and data structured so it can use it. Safe by default: nothing changes without your approval.",
    offers: [
      {
        name: "Connect: AI assistants on your systems",
        description:
          "Connect Claude or ChatGPT to the tools you already use, like Xero, Shopify, Google Sheets or your database, through custom MCP servers. It can look things up and take action for you: read-only by default, approval before any change, and a record of what was done.",
        examples: ["MCP servers", "Claude", "OpenAI API", "Python"],
      },
      {
        name: "Teach: skills for how your team works",
        description:
          "Turn your processes, checklists and house style into Claude Skills, so the assistant quotes, writes up jobs or answers customers the way you would, every time. Tested with evaluations so it stays reliable as things change.",
        examples: ["Claude Skills", "Agent workflows", "Prompt & tool design", "Evals"],
      },
      {
        name: "Structure: AI-ready data",
        description:
          "Pull scattered spreadsheets, documents and exports into one clean, structured source the assistant can rely on, with a live dashboard on top if you want one.",
        examples: ["Data structuring", "Knowledge base", "SQL", "PostgreSQL", "Dashboards"],
      },
      {
        name: "Automate: workflows & integrations",
        description:
          "Replace manual, repetitive work with something that runs on its own, like syncing orders, chasing invoices or sending reports, and connect systems that don't talk to each other, with alerts when something upstream breaks.",
        examples: ["Workflow automation", "Xero", "Shopify", "REST APIs", "Webhooks"],
      },
    ],
    process: [
      { step: "Consult", detail: "A free first chat about the problem and what a fix looks like." },
      { step: "Scope", detail: "I write up the scope and price for you to agree before any work starts." },
      { step: "Build", detail: "Working software, usually in one to three weeks." },
      { step: "Support", detail: "Optional monthly maintenance once it's live." },
    ],
    cta: {
      label: "Start a project",
      subject: "Freelance project enquiry",
      body: [
        "Hi William,",
        "",
        "I'd like to chat about a project.",
        "",
        "About my business:",
        "What I'd like to build or automate:",
        "Tools we use now:",
        "Ideal timeline:",
        "",
        "Thanks,",
      ].join("\n"),
    },
  },
  skillGroups: [
    {
      label: "AI engineering",
      items: [
        "MCP servers",
        "Claude",
        "Tool & skill design",
        "Agent evals",
        "Human-approval workflows",
        "OpenAI API",
      ],
    },
    {
      label: "Data & backend",
      items: [
        "SQL",
        "PostgreSQL",
        "Python",
        "Java",
        "REST APIs",
        "AVEVA PI System",
        "Azure",
        "FME",
      ],
    },
    {
      label: "Frontend & tools",
      items: [
        "React",
        "TypeScript",
        "Next.js",
        "Node.js",
        "Git",
        "Cursor",
        "Copilot",
      ],
    },
  ],
  // Root-relative so the links also work from /services.
  nav: [
    { label: "About", href: "/#about" },
    { label: "Experience", href: "/#experience" },
    { label: "Projects", href: "/#projects" },
    { label: "Skills", href: "/#skills" },
    { label: "Contact", href: "/#contact" },
  ],
} as const;

export type Site = typeof site;
