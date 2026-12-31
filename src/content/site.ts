export const site = {
  name: "William Blake",
  handle: "williamblakedev",
  title: "Software Engineer, Applied AI",
  location: "Auckland, New Zealand",
  url: "https://williamblake.dev",
  email: "william.blake021@gmail.com",
  linkedin: "https://www.linkedin.com/in/williamblake-dev",
  githubProfile: "https://github.com/williamblakedev",
  huggingFace: "https://huggingface.co/williamblakedev",
  devTo: "https://dev.to/williamblakedev",
  npm: "https://www.npmjs.com/~williamblakedev",
  github: "https://github.com/williamblakedev/william-blake-portfolio",
  cv: "/William-Blake-CV.pdf",
  // When each page's text last changed, for the sitemap. Update these with the copy.
  updated: { home: "2026-12-31", about: "2026-12-31", services: "2026-12-31", mcpServers: "2026-12-30", isncsci: "2026-12-30", clinx: "2026-12-31" },
  headshot: {
    src: "/images/william-blake-software-engineer-auckland.jpg",
    alt: "William Blake, software engineer in Auckland, New Zealand",
  },
  hero: {
    eyebrow: "Software Engineer · Applied AI · Auckland",
    headline: "William Blake",
    photo: "/images/william-snow.jpg",
    photoAlt: "William Blake, software engineer from Auckland, at a snowy mountain lookout",
    primaryCta: { label: "View work", href: "#projects" },
    secondaryCta: { label: "Get in touch", href: "#contact" },
  },
  experience: [
    {
      kind: "work",
      role: "Graduate Software Engineer",
      org: "Dimension Software",
      dates: "Sep 2026 — Present",
      proof: { value: "A yes", label: "is needed before anything on the live platform changes." },
      summary:
        "Applied AI on a live platform: the tools, limits and evaluations that let an AI agent read from and act on real systems, plus full-stack feature work.",
      points: [
        "Build and maintain a Python MCP server and plugin that gives Claude read access, and guarded write access, to an industrial asset-management platform: its pages, SQL data sources and the AVEVA PI System behind it.",
        "Designed the safety model: production is read-only by default, every change is previewed and needs an explicit yes, and each one is logged and can be rolled back.",
        "Wrote task skills and an evaluation harness so assistant behaviour can be tested and regressions caught, rather than relying on prompts alone.",
        "Connected the assistant to the team's engineering workflow and ship it to engineers as versioned releases.",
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
      proof: { value: "28", label: "spinal levels in the exam, in a tool now used in production." },
      summary:
        "Led a team of five building the ISNCSCI Assessment Tool, used in production at Health New Zealand, as my degree's capstone project.",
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
      proof: { value: "95%", label: "accuracy and recall finding faults in photos of power poles." },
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
      proof: { value: "3 years", label: "of study, finished while leading the Health New Zealand project." },
      summary:
        "Software engineering across Python, Java, SQL and TypeScript — building working systems, not just completing labs.",
      points: [
        "Advanced courses in AI and ML, data science and project management.",
        "Member of the AUT Computer Science & Engineering Association.",
      ],
    },
  ],
  // Projects without a chapter of their own on the home page.
  projects: [
    {
      name: "Trivia on Tap",
      year: "2024",
      status: "Shipped",
      description:
        "A full-stack pub quiz that writes its questions live with OpenAI, with scoring, saved games and multi-user flows.",
      stack: ["React", "TypeScript", "Tailwind", "Supabase", "OpenAI API"],
      role: "Team of 4 — I designed the frontend, including the dashboard and button interactions.",
      href: "https://github.com/rafaelmarcoo/trivia-on-tap",
    },
    {
      name: "isncsci-mcp",
      year: "2026",
      status: "Open source",
      description:
        "An MCP server that classifies spinal cord injury exams. An AI assistant passes in the scores and a tested algorithm works out the result, so the model never does the maths. Missing or invalid scores come back as errors, not guesses. For education and software testing, not clinical use.",
      stack: ["TypeScript", "MCP", "Node.js", "npm"],
      role: "Solo — the MCP interface and input checks, around the Praxis Spinal Cord Institute's algorithm.",
      href: "https://github.com/williamblakedev/isncsci-mcp",
      demo: "/isncsci",
    },
    {
      name: "Clinx",
      year: "2026",
      status: "Open source",
      description:
        "Clinx turns lab reports into data, shows where every value came from, and asks a person when it might be wrong. Upload your own anonymised report, or try a sample. Tested on synthetic reports only.",
      stack: ["Python", "FastAPI", "PostgreSQL", "Next.js", "Claude API", "MCP"],
      role: "Solo — architecture, pipeline, review screens and evaluation.",
      href: "https://github.com/williamblakedev/Clinx",
      demo: "/clinx",
    },
  ],
  // The home page: one line of light that becomes each piece of work.
  conduction: {
    hero: {
      kicker: "Software engineer · Applied AI · Auckland",
      line: "I build AI, then try to break it.",
      now: "LLM agents, apps and data pipelines, in use at Dimension Software and Health New Zealand.",
      hint: "Click to send a pulse. Hold to",
      breakLabel: "break the line",
      mendLabel: "mend the line",
      broken: "Broken.",
      mended: "It found a way round.",
      demo: { label: "Try Clinx live", href: "/clinx" },
    },
    thesis: {
      line: "I turn something messy into software people can use.",
    },
    nerve: {
      index: "02",
      name: "The nerve",
      org: "Health New Zealand · Te Whatu Ora",
      role: "R&D Lead Engineer, AUT capstone",
      dates: "Jul 2025 — Jun 2026",
      title: "Twenty-eight levels. No room to be roughly right.",
      body: [
        "The ISNCSCI exam is how clinicians classify a spinal cord injury. It tests 28 levels, C2 down to S4-5, and a clinician acts on the result.",
        "I led the five-person team that built the assessment tool now used in production at Health New Zealand, from the first sessions with clinicians through go-live and support.",
      ],
      tool: {
        title: "The exam sheet in use",
        film: "Recording: choosing example scores on the exam sheet, and the injury level and body chart changing to match",
        body: "The exam as a working page: change a score, and the level, the grade and the body follow. Made-up scores, for education only.",
        cta: "Try the exam sheet",
      },
      tryIt: "Choose a level on the cord. Everything below it stops getting the signal. That's the picture the exam maps out.",
      stack: ["Next.js", "React", "TypeScript", "Supabase"],
      href: "https://github.com/Vrishab17/SpinalCordProject",
      photo: "/images/health-nz.jpg",
      photoAlt: "William Blake with the Health New Zealand spinal cord injury assessment team",
      photoCaption: "With the Health NZ spinal cord injury assessment team.",
    },
    grid: {
      index: "03",
      name: "The grid",
      org: "Top Energy",
      role: "Digital Systems Engineer, summer internship",
      dates: "Nov 2025 — Feb 2026",
      title: "Reading faults off a photo of a pole.",
      body: "Top Energy runs the lines across Northland. Checking photos of its poles for faults was days of manual work, so I built a model on Azure that does it.",
      stat: "accuracy and recall on pole-imagery fault detection",
      tryIt: "An illustration. Pick any pole to break it.",
      breakPole: "Break pole",
      mendPole: "Mend pole",
    },
    systems: {
      index: "01",
      name: "The interface",
      org: "Dimension Software",
      role: "Graduate Software Engineer",
      dates: "Sep 2026 — now",
      title: "Giving AI the keys, carefully.",
      body: [
        "At Dimension I built an MCP plugin that lets Claude read and change a live platform. Production is read-only by default. Every change is previewed, needs a yes, is logged and can be rolled back. It's now in use beyond the engineering team.",
        "That work is internal, so this is the same idea on my own gear: five MCP servers that let Claude look after my homelab. It has no shell, and it can't restart anything that isn't on its list.",
      ],
      hint: {
        pointer: "Hover or focus a server to see its limits.",
        touch: "Tap a server to see its limits.",
        rest: "The ticks on each line are the allowlist checks, one at each end.",
      },
      hub: "Claude",
      href: "https://github.com/williamblakedev/homelab-mcp",
      demo: {
        label: "Demo: approve or reject what Claude asks to do",
        asks: "Claude is asking you",
        logTitle: "Your log",
        note: "A demo with made-up requests. The pattern is the one I build at work: nothing changes without a yes.",
        requests: [
          {
            node: "mac",
            call: 'restart_service("plex")',
            why: "Plex has stopped answering. Restart it?",
            approved: "Restarted, because you said yes. It's in the log.",
            rejected: "Nothing changed. Your no is in the log too.",
          },
          {
            node: "budget",
            call: 'apply_rule("supermarkets", "Groceries")',
            why: "Claude can suggest a rule. Only you can apply it.",
            approved: "Rule applied by you, not by the model.",
            rejected: "Rule dropped. Your budget is untouched.",
          },
          {
            node: "pc",
            call: 'run_shell("rm -rf ~")',
            why: "",
            blocked: "A web page told Claude to run this. It never reached you: there's no shell to call.",
          },
        ],
      },
      nodes: [
        {
          id: "mac",
          name: "macserver-ops",
          detail: "launchd jobs, health and logs. Restarts only the services on its allowlist.",
        },
        {
          id: "minecraft",
          name: "minecraft",
          detail: "Server admin over RCON. Checks who's online before anything disruptive.",
        },
        {
          id: "router",
          name: "hx510-router",
          detail: "Read-only and rate-limited. A badly formed request can crash it.",
          slow: true,
        },
        {
          id: "pc",
          name: "pc-health",
          detail: "Disk SMART data, temperatures and storage errors. Read-only.",
        },
        {
          id: "budget",
          name: "budget",
          detail: "Bank data stays private. Rule changes are proposed, never applied by the agent.",
        },
      ],
    },
    clinx: {
      label: "Clinx · Open source · Live demo",
      title: ["Lab report in,", "data out."],
      cta: "Try Clinx",
      body: "Clinx shows where every value came from, and asks a person when one might be wrong.",
      film: "Recording: correcting a misread urea result in Clinx, then moving on to the next value to check",
      // Five neighbouring rows of the sample scan (public/work/report.webp, cut from public/clinx/data/scan-1.webp). `y` is the row's middle in that picture.
      reading: {
        alt: "Part of a scanned lab report for a fictional patient, with sixteen blood test results",
        rows: [
          // `misread` is each number with its decimal point lost or gained, and `check` is the one in Clinx that catches it.
          { test: "Platelets", page: "148", misread: "14.8", check: "range", y: 534 },
          { test: "Haemoglobin", page: "144", misread: "14.4", check: "range", y: 567 },
          { test: "Urea", page: "4.5", misread: "45", check: "twice", y: 600 },
          { test: "White cell count", page: "7.2", misread: "72", check: "range", y: 632 },
          { test: "Creatinine", page: "189", misread: "18.9", check: "range", y: 665 },
        ],
        read: "The scan was read as",
        right: "Read correctly",
        flag: "Check first",
        why: {
          twice: "Two readings of this scan disagree about this row.",
          range: "The decimal places don't match the printed range.",
        },
        fix: "Use the page's",
        misreadLabel: "Misread this number",
        tryIt: "Pick a marked number to misread it.",
        clear: "Nothing left to check. Misread another.",
        caption: "A synthetic sample from Clinx. Fictional patient.",
      },
    },
    more: {
      title: "The rest of the work",
      // Real replies from isncsci-mcp 0.1.2. The whole exam is the example in its README.
      ask: {
        title: "Call the tool",
        calls: [
          { label: "A whole exam", ok: true, head: "T4, grade A", reply: "neurologicalLevelOfInjury: T4, ASIAImpairmentScale: A, algorithm: isncsci 2.0.6" },
          { label: "Leave out T5", ok: false, head: "No answer", reply: 'left.pinPrick: no score for T5. Use "NT" if a level was not tested.' },
          { label: "Score a muscle 7", ok: false, head: "No answer", reply: "Not a motor score. Use 0-5 or NT; * or ** may follow 0-4 or NT. at left.motor.C5-T1" },
        ],
      },
      quiz: {
        title: "A quick round, about this page",
        questions: [
          { ask: "How many levels does the ISNCSCI exam test?", answers: ["12", "28", "33"], right: 1, why: "C2 down to S4-5." },
          { ask: "What can Claude run in my homelab?", answers: ["Only what's on the list", "Any command"], right: 0, why: "There's no shell to call." },
          { ask: "When did the other William Blake die?", answers: ["1757", "1794", "1827"], right: 2, why: "He's slow to reply on LinkedIn." },
        ],
        yes: "Right.",
        no: "Not quite.",
        next: "Next question",
        again: "Play again",
        ends: ["None right. Scroll back up?", "One out of three.", "Two out of three.", "Full marks. You read it."],
      },
    },
    background: {
      title: "Background",
      tools:
        "I mostly work with Python, TypeScript, SQL, React and Next.js, plus the Claude and OpenAI APIs, MCP and evals. I use AI tools a lot, and review what they write before it ships.",
      poet: "Not the William Blake who wrote The Tyger. He died in 1827, so he's slow to reply on LinkedIn.",
      freelance: "I also take on freelance work for small businesses: AI assistants, MCP servers, skills and automation.",
    },
    answers: {
      title: "Quick answers",
      items: [
        {
          question: "Is this the William Blake who wrote The Tyger?",
          answer:
            "I get this a lot at 22 in New Zealand. He died in 1827, so he's slow to reply on LinkedIn. My form of poetry is melodramatic code...",
        },
        {
          question: "What stack does William use?",
          answer:
            "I'm pretty agnostic when it comes to languages, but my core is Python, TypeScript and SQL, with React and Next.js for apps. I use Claude Code, Docker, GitHub and Vercel daily as well.",
        },
        {
          question: "Where is William based?",
          answer:
            "I'm based in Auckland currently, but I'm comfortable working remotely and flying in for project work.",
        },
        {
          question: "What does William do outside of work?",
          answer:
            "I'm a big gamer. I love open world adventure and strategy games. Otherwise I read, explore the outdoors, spend time with my girlfriend and friends, and keep fit.",
        },
        {
          question: "How can I work with William?",
          answer:
            "Email is the fastest way to reach me: william.blake021@gmail.com. You can also message me on LinkedIn. Tell me what you're working on and we can talk about how I can help.",
          links: [
            { label: "Email", href: "mailto:william.blake021@gmail.com" },
            { label: "LinkedIn", href: "https://www.linkedin.com/in/williamblake-dev", me: true },
          ],
        },
      ],
    },
    record: {
      // By how many things the visitor broke.
      titles: ["You haven't broken anything yet.", "You broke one thing.", "You broke two things.", "You broke three things.", "You broke everything."],
      none: "Four things on this page can be broken:",
      // Without WebGL, only the lab report can be.
      noneWithoutGl: "One thing on this page can be broken:",
      some: "Here's what happened each time.",
      line: { name: "The line", did: "You snapped the line.", then: "It found a way round.", out: "It's still out." },
      reading: { name: "The lab report", did: "You misread" },
      cord: { name: "The nerve", did: "You cut the cord below", then: "Everything under it went quiet. That's how the exam finds the level." },
      pole: { name: "The power line", did: "You split the crossarm on pole", then: "The check went to look, and found it." },
    },
    contact: {
      title: "If it has to work, let's talk.",
      body: "I work full-time at Dimension Software in Auckland, and I'm open to small freelance projects. Email is the fastest way to reach me.",
    },
  },
  aboutPage: {
    eyebrow: "About",
    title: "William Blake, software engineer in Auckland.",
    intro:
      "I'm a software engineer in Auckland, New Zealand, working across applied AI and full-stack development. Online I'm williamblakedev. I like taking something messy, like a scanned lab report, a photo of a power pole or a paper form, and turning it into software people can use.",
    path: { title: "How I got here" },
    projects: {
      title: "Open source and writing",
      items: [
        {
          name: "Clinx",
          description:
            "Turns lab reports into structured data, shows where every value came from, and says when it might be wrong. A demonstration on synthetic reports, not for clinical use.",
          href: "https://github.com/williamblakedev/Clinx",
          more: { label: "Try the demo", href: "/clinx" },
        },
        {
          name: "homelab-mcp",
          description: "Five MCP servers that let Claude look after my homelab without giving it a shell.",
          href: "https://github.com/williamblakedev/homelab-mcp",
          more: { label: "How I built it", href: "/writing/homelab-mcp-allowlists" },
          listings: [{ label: "Glama", href: "https://glama.ai/mcp/servers/williamblakedev/homelab-mcp" }],
        },
        {
          name: "isncsci-mcp",
          description:
            "An MCP server that classifies spinal cord injury exams with a tested algorithm. For education and software testing, not clinical use.",
          href: "https://github.com/williamblakedev/isncsci-mcp",
          more: { label: "How I built it", href: "/writing/isncsci-mcp-server" },
          listings: [
            { label: "npm", href: "https://www.npmjs.com/package/isncsci-mcp" },
            { label: "Glama", href: "https://glama.ai/mcp/servers/williamblakedev/isncsci-mcp" },
          ],
        },
      ],
    },
    profiles: {
      title: "Find me online",
      intro: "These are my accounts.",
    },
  },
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
        proof: { value: "Five", label: "MCP servers let Claude look after my own machines, with no shell. The code is open.", link: { label: "How I built them", href: "/writing/homelab-mcp-allowlists" } },
        link: { label: "More about MCP servers", href: "/services/mcp-servers" },
      },
      {
        name: "Teach: skills for how your team works",
        description:
          "Turn your processes, checklists and house style into Claude Skills, so the assistant quotes, writes up jobs or answers customers the way you would, every time. Tested with evaluations so it stays reliable as things change.",
        examples: ["Claude Skills", "Agent workflows", "Prompt & tool design", "Evals"],
        proof: { value: "Tested", label: "At Dimension Software I write the skills and the evaluation harness that catches them getting worse." },
      },
      {
        name: "Structure: AI-ready data",
        description:
          "Pull scattered spreadsheets, documents and exports into one clean, structured source the assistant can rely on, with a live dashboard on top if you want one.",
        examples: ["Data structuring", "Knowledge base", "SQL", "PostgreSQL", "Dashboards"],
        proof: { value: "In use", label: "I ran the database and built the dashboard for an assessment tool in production at Health New Zealand." },
      },
      {
        name: "Read: document AI that knows when to ask",
        description:
          "Turn PDFs, scans and forms into data you can use. Every value links back to its place on the page, and anything doubtful goes to a person instead of slipping through. I measure how often it's wrong on your own documents before you rely on it.",
        examples: ["Claude", "OCR", "Human review", "Evals", "Python"],
        proof: { value: "Measured", label: "On 300 made-up scans, no row that Clinx let through was wrong. I haven't tested it on real ones.", link: { label: "How I measured it", href: "/writing/ocr-88-percent-sure-wrong-by-ten" } },
        link: { label: "Try Clinx on a sample or anonymised report", href: "/clinx" },
      },
      {
        name: "Automate: workflows & integrations",
        description:
          "Replace manual, repetitive work with something that runs on its own, like syncing orders, chasing invoices or sending reports, and connect systems that don't talk to each other, with alerts when something upstream breaks.",
        examples: ["Workflow automation", "Xero", "Shopify", "REST APIs", "Webhooks"],
        proof: { value: "Days", label: "of manual checking replaced at Top Energy by a model that finds faults in photos of power poles.", link: { label: "See the grid", href: "/#grid" } },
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
  mcpServers: {
    eyebrow: "Freelance · MCP servers",
    title: "Custom MCP servers for New Zealand businesses.",
    intro:
      "An MCP server is the piece that lets an AI assistant like Claude or ChatGPT use your own systems: look up an order, check a job, draft an update. I'm a software engineer in Auckland and I build them for small teams, with limits on what the assistant can touch.",
    sections: [
      {
        title: "What it's good for",
        body: "MCP (Model Context Protocol) is an open standard for connecting AI assistants to other software. A custom server is worth building when the answer lives in your systems and people keep copying it into a chat window by hand.",
        points: [
          "Asking questions of a database or spreadsheet in plain English.",
          "Looking things up across tools like Xero, Shopify or Google Sheets in one conversation.",
          "Letting the assistant prepare a change, such as a draft invoice or a record update, for someone to approve.",
        ],
      },
      {
        title: "How I keep it safe",
        body: "The model shouldn't be the thing that decides what it's allowed to do. Those limits go in the code behind each tool.",
        points: [
          "Read-only by default. It can only change what you've agreed it can.",
          "Changes are previewed, and nothing happens without a yes.",
          "Every change is logged, so you can see what was done.",
          "Tested with evaluations, including attempts to trick the assistant into misusing its tools.",
        ],
      },
    ],
    work: {
      title: "MCP servers I've built",
      intro: "Both are open source, so you can read the code before you talk to me.",
      items: [
        {
          name: "homelab-mcp",
          description:
            "Five servers that let Claude look after my own machines without giving it a shell.",
          href: "https://github.com/williamblakedev/homelab-mcp",
          post: "/writing/homelab-mcp-allowlists",
          listings: [{ label: "Glama", href: "https://glama.ai/mcp/servers/williamblakedev/homelab-mcp" }],
        },
        {
          name: "isncsci-mcp",
          description:
            "Classifies spinal cord injury exams with a tested algorithm, so the model never does the maths. For education and software testing.",
          href: "https://github.com/williamblakedev/isncsci-mcp",
          post: "/writing/isncsci-mcp-server",
          listings: [
            { label: "npm", href: "https://www.npmjs.com/package/isncsci-mcp" },
            { label: "Glama", href: "https://glama.ai/mcp/servers/williamblakedev/isncsci-mcp" },
            { label: "Serverdex", href: "https://serverdex.io/server/io-github-williamblakedev-isncsci-mcp" },
          ],
        },
      ],
    },
    questions: {
      title: "Common questions",
      items: [
        {
          question: "Do I need a custom server?",
          answer:
            "Not always. Many popular tools already have a connector, and if one covers what you need I'll say so. Custom makes sense for your own database, an older system, or tighter limits than the ready-made one gives you.",
        },
        {
          question: "Does it only work with Claude?",
          answer:
            "No. MCP is an open standard, so the same server can work with other assistants that support it, including ChatGPT.",
        },
        {
          question: "Where does my data go?",
          answer:
            "The server can run on your own machine or hosting. Whatever the assistant looks up is sent to the AI provider you use, so we agree what it can see before I build anything.",
        },
        {
          question: "Do you only work in Auckland?",
          answer:
            "I'm based in Auckland, but I'm comfortable working remotely and flying in for project work.",
        },
      ],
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
    { label: "Work", href: "/#work" },
    { label: "Projects", href: "/#more" },
    { label: "Writing", href: "/writing" },
    { label: "Background", href: "/#background" },
    { label: "Contact", href: "/#contact" },
  ],
} as const;

export type Site = typeof site;

// Accounts that are William's: linked with rel="me" and listed as sameAs in the Person data.
export const profiles = [
  { label: "LinkedIn", handle: "williamblake-dev", href: site.linkedin },
  { label: "GitHub", handle: site.handle, href: site.githubProfile },
  { label: "Hugging Face", handle: site.handle, href: site.huggingFace },
  { label: "DEV", handle: site.handle, href: site.devTo },
  { label: "npm", handle: site.handle, href: site.npm },
] as const;

// Ties the Person in the layout and the author of each post into one entity.
export const personId = `${site.url}/#person`;
