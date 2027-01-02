export const site = {
  name: "William Blake",
  handle: "williamblakedev",
  title: "Software Engineer, Applied AI",
  location: "Auckland, New Zealand",
  url: "https://williamblake.dev",
  email: "william.blake021@gmail.com",
  linkedin: "https://www.linkedin.com/in/williamblakedev",
  githubProfile: "https://github.com/williamblakedev",
  huggingFace: "https://huggingface.co/williamblakedev",
  devTo: "https://dev.to/williamblakedev",
  npm: "https://www.npmjs.com/~williamblakedev",
  orcid: "https://orcid.org/0009-0000-8617-6370",
  github: "https://github.com/williamblakedev/william-blake-portfolio",
  cv: "/William-Blake-CV.pdf",
  /** Under every post: who wrote it. */
  byline: "I’m William Blake, a software engineer in Auckland, New Zealand. I build LLM agents, apps and data pipelines, and test how they fail.",
  // When each page's text last changed, for the sitemap. Update these with the copy.
  updated: { home: "2027-01-02", about: "2027-01-01", cv: "2027-01-01", services: "2027-01-01", mcpServers: "2027-01-01", isncsci: "2027-01-01", clinx: "2027-01-01", work: "2027-01-01" },
  headshot: {
    src: "/images/william-blake-software-engineer-auckland.jpg",
    alt: "William Blake, software engineer in Auckland, New Zealand",
  },
  hero: {
    eyebrow: "Software Engineer · Applied AI · Auckland",
    headline: "William Blake",
    photo: "/images/william-lookout.jpg",
    photoAlt: "William Blake, software engineer from Auckland, at a snowy mountain lookout",
    primaryCta: { label: "View work", href: "#projects" },
    secondaryCta: { label: "Get in touch", href: "#contact" },
  },
  experience: [
    {
      kind: "work",
      role: "Graduate Software Engineer",
      org: "Dimension Software",
      dates: "Sep 2026 to now",
      points: [
        "Build and maintain a Python MCP server and plugin that gives Claude read access, and guarded write access, to an industrial asset-management platform: its pages, SQL data sources and the AVEVA PI System behind it.",
        "Designed the safety model: production is read-only by default, every change is previewed and needs an explicit yes, and each one is logged and can be rolled back.",
        "Wrote task skills and an evaluation harness so assistant behaviour can be tested and regressions caught, rather than relying on prompts alone.",
        "Connected the assistant to the team’s engineering workflow and ship it to engineers as versioned releases.",
        "Ship features end to end, from the database and back-end services through to the screens people use.",
      ],
    },
    {
      kind: "work",
      role: "R&D Lead Engineer (AUT Capstone)",
      org: "Health New Zealand / Te Whatu Ora · final-year capstone, alongside study",
      dates: "Jul 2025 to Jun 2026",
      image: "/images/health-nz-team.jpg",
      imageAlt:
        "William Blake with the Health New Zealand spinal cord injury assessment team",
      imagePosition: "center center",
      points: [
        "Led a team of five building the ISNCSCI Assessment Tool, a React and TypeScript app for classifying spinal cord injuries.",
        "Set the technical direction, managed the Supabase PostgreSQL database, and built much of the clinician dashboard and profile section.",
        "Owned work from requirements through implementation and testing to the handover. Health New Zealand now runs a production version.",
        "Learned a dense clinical domain fast enough to ship tools people could trust; sat with non-technical users and iterated on awkward flows.",
        "Collaborated through design conversations, reviews and documentation; used Cursor and Claude daily with judgement about where AI helps and where it needs a human.",
      ],
    },
    {
      kind: "work",
      role: "Digital Systems Engineer (Summer Internship)",
      org: "Top Energy Ltd",
      dates: "Nov 2025 to Feb 2026",
      image: "/images/top-energy.png",
      imageAlt: "Top Energy Outage Centre map of Northland with planned and unplanned outages",
      imagePosition: "center center",
      points: [
        "Trained a model that finds faults in photos of power poles, measured at 95% accuracy and recall by a partner company.",
        "Delivered integrations across SharePoint, Entra and FME that had to keep working when source systems were messy.",
        "Supported the company’s Copilot rollout with guides on safe, effective use.",
      ],
    },
    {
      kind: "education",
      role: "Bachelor of Computer and Information Sciences",
      org: "Auckland University of Technology",
      dates: "Jul 2023 to Jun 2026",
      image: "/images/william-graduation.jpg",
      imageAlt:
        "William Blake at graduation holding a Bachelor of Computer and Information Sciences certificate",
      imagePosition: "center center",
      points: [
        "Advanced courses in AI and ML, data science and project management.",
        "Member of the AUT Computer Science & Engineering Association.",
      ],
    },
  ],
  // Projects without a chapter of their own on the home page.
  projects: [
    {
      name: "Misread detector",
      year: "2027",
      status: "Open source",
      description:
        "A small model I trained to spot numbers that OCR got wrong. It caught 97.9% of misreads on familiar scans and 76% on unfamiliar ones. Trained and tested on made-up pages only.",
      stack: ["Python", "PyTorch", "ONNX", "Hugging Face"],
      href: "https://huggingface.co/williamblakedev/misread-number-detector",
      post: "/writing/detect-ocr-misread-numbers",
    },
    {
      name: "homelab-mcp",
      year: "2026",
      status: "Open source",
      description:
        "MCP servers that let an AI agent look after a home server without a shell, with a 27-scenario test of whether models use them safely.",
      stack: ["Python", "MCP", "Docker", "PyPI"],
      href: "https://github.com/williamblakedev/homelab-mcp",
      source: { language: "Python", license: "https://spdx.org/licenses/MIT" },
      post: "/writing/homelab-mcp-allowlists",
    },
    {
      name: "Trivia on Tap",
      year: "2024",
      status: "Shipped",
      description:
        "A full-stack pub quiz that writes its questions live with OpenAI. I designed the frontend, in a team of four.",
      stack: ["React", "TypeScript", "Tailwind", "Supabase", "OpenAI API"],
      href: "https://github.com/rafaelmarcoo/trivia-on-tap",
      play: "/about#quiz",
    },
    {
      name: "isncsci-mcp",
      year: "2026",
      status: "Open source",
      description:
        "An MCP server that classifies spinal cord injury exams with the Praxis Spinal Cord Institute’s algorithm, so the model never does the maths. Missing scores come back as errors, not guesses. For education and software testing, not clinical use.",
      stack: ["TypeScript", "MCP", "Node.js", "npm"],
      href: "https://github.com/williamblakedev/isncsci-mcp",
      source: { language: "TypeScript", license: "https://spdx.org/licenses/Apache-2.0" },
      demo: "/isncsci",
      npm: "https://www.npmjs.com/package/isncsci-mcp",
    },
    {
      name: "Clinx",
      year: "2026",
      status: "Open source",
      description:
        "Clinx turns lab reports into data, shows where every value came from, and asks a person when it might be wrong. Upload your own anonymised report, or try a sample. Tested on synthetic reports only.",
      stack: ["Python", "FastAPI", "PostgreSQL", "Next.js", "Claude API", "MCP"],
      href: "https://github.com/williamblakedev/Clinx",
      source: { language: "Python", license: "https://www.gnu.org/licenses/agpl-3.0.html" },
      demo: "/clinx",
    },
  ],
  // The home page: one line of light that becomes each piece of work.
  conduction: {
    hero: {
      name: "William Blake",
      role: "Software engineer, Auckland",
      say: "I build AI agents, apps and data pipelines.",
      now: "Built for Dimension Software and Health New Zealand.",
      breakLabel: "Break the line",
      mendLabel: "Mend the line",
      broken: "Broken.",
      mended: "It found a way round.",
      demo: { label: "Try Clinx live", href: "/clinx" },
      /** Phones only: wider screens have these in the nav. */
      ways: { label: "Shortcuts", work: "Work", cv: "CV", email: "Email me" },
    },
    /** The box under the hero, and what happens to what's put in it (components/untangle). */
    mess: {
      section: "Try it",
      knots: "Pull one.",
      knotsSay: "Each knot is a rambling message I made up. Claude turns it into a to-do list, with the dates and what’s still unclear.",
      label: "Now give me yours.",
      go: "Untangle it",
      privacy: "Claude reads it, and this site keeps nothing. Leave out anything private.",
      empty: "It needs something to work with. Type a few messy sentences.",
      short: "A little more than that. A few sentences is plenty.",
      long: (n: number) => `That’s ${n.toLocaleString("en-NZ")} characters. Up to 1,500 fits.`,
      dialog: "Your mess, untangled",
      working: "Finding the thread",
      pull: "Pull the loose end",
      gave: "What you gave me",
      bending: "Claude is bending this out of the message",
      bent: "Claude bent this out of the message. Turn it round, then pull the loose end for the list.",
      made: (thing: string) => `${thing}, in wire. Claude made it from the message.`,
      kinds: { do: "To do", when: "Dates", know: "Good to know", ask: "Still unclear" },
      quote: "From",
      checked: (n: number, dropped: number) =>
        `${n === 1 ? "The line here was" : `All ${n} lines were`} written by AI, then matched to your exact words by ordinary code.${dropped ? ` ${dropped} more had no match, so ${dropped === 1 ? "it was" : "they were"} dropped.` : ""}`,
      saved: "This example’s answer was saved earlier.",
      bigger: "Give me a bigger one",
      another: "Untangle another",
      copy: "Copy as text",
      copied: "Copied",
      close: "Close",
      back: "Back to the box",
      why: {
        failed: "That didn’t come back. Your words are still in the box, so try again or use one of mine.",
        busy: "A lot of messes today. Try again later, or use one of mine.",
        off: "This only does the ready-made ones right now. Pick one of those.",
        size: "That was too long or too short to work with.",
      },
    },
    thesis: {
      line: "It comes back as software people use.",
      label: "The work on this page",
      results: [
        { href: "#ask", from: "An AI agent’s request", text: "Restart, approved" },
        { href: "#platelets", from: "A scanned lab report", text: "Platelets 148" },
        { href: "#nerve", from: "A spinal cord exam", text: "Injury level T5", show: "T5" },
        { href: "#grid", from: "A photo of a pole", text: "Split crossarm", show: "fault" },
      ],
    },
    nerve: {
      org: "Health New Zealand / Te Whatu Ora",
      role: "R&D Lead Engineer, AUT capstone",
      dates: "Jul 2025 to Jun 2026",
      title: "Twenty-eight levels. No room to be roughly right.",
      body: [
        "The ISNCSCI exam is how clinicians classify a spinal cord injury. It tests 28 levels, C2 down to S4-5, and a clinician acts on the result.",
        "I led the five-person team that built an app for it, from the first sessions with clinicians to the handover. Health New Zealand now runs a production version.",
      ],
      tool: {
        title: "The exam sheet in use",
        film: "Recording: choosing example scores on the exam sheet, and the injury level and body chart changing to match",
        body: "The exam as a working page: change a score, and the level, the grade and the body follow. Made-up scores, for education only.",
        cta: "Try the exam",
      },
      tryIt: "Choose a level on the cord. Everything below it stops getting the signal. That’s the picture the exam maps out.",
      stack: ["Next.js", "React", "TypeScript", "Supabase"],
      href: "https://github.com/Vrishab17/SpinalCordProject",
      photo: "/images/health-nz-team.jpg",
      photoAlt: "William Blake with the Health New Zealand spinal cord injury assessment team",
      photoCaption: "With the Health NZ spinal cord injury assessment team.",
    },
    grid: {
      org: "Top Energy",
      role: "Digital Systems Engineer, summer internship",
      dates: "Nov 2025 to Feb 2026",
      title: "Reading faults off a photo of a pole.",
      body: "Top Energy runs the lines across Northland. Its crews found damaged poles by going out and looking, so I trained a model that looks for the damage in photos.",
      stat: "accuracy and recall on pole-imagery fault detection, measured by a partner company",
      tryIt: "An illustration. Pick any pole to break it.",
      breakPole: "Break pole",
      mendPole: "Mend pole",
    },
    systems: {
      org: "Dimension Software",
      role: "Graduate Software Engineer",
      dates: "Sep 2026 to now",
      title: "Giving AI the keys, carefully.",
      body: [
        "At Dimension I built an MCP plugin that lets Claude change a live platform. Every change is previewed, needs a yes and can be rolled back. It’s now in use beyond the engineering team.",
      ],
      homelab: "That work is internal, so this is the same idea on my homelab, with made-up requests.",
      hint: { pointer: "Hover a server to see its limits.", touch: "Tap a server to see its limits." },
      hub: "Claude",
      href: "https://github.com/williamblakedev/homelab-mcp",
      demo: {
        label: "Demo: approve or reject what Claude asks to do",
        asks: "Claude is asking you",
        answered: "Your answer",
        stopped: "Stopped by the server",
        logTitle: "Your log",
        undo: "Undo",
        both: "Approved, then undone",
        // Under the demo on the services page.
        note: "A demo with made-up requests. The pattern is the one I build at work: nothing changes without a yes.",
        requests: [
          {
            node: "mac",
            call: 'restart_service("plex")',
            why: "Plex has stopped answering. Restart it?",
            approved: "Restarted, because you said yes. It’s in the log.",
            rejected: "Nothing changed. Your no is in the log too.",
          },
          {
            node: "budget",
            call: 'apply_rule("supermarkets", "Groceries")',
            why: "Claude can suggest a rule. Only you can apply it.",
            approved: "Rule applied by you, not by the model.",
            undone: "Put back. Your budget is as it was, and the log keeps both.",
            rejected: "Rule dropped. Your budget is untouched.",
          },
          {
            node: "pc",
            call: 'run_shell("rm -rf ~")',
            why: "",
            blocked: "A web page told Claude to run this. It never reached you: there’s no shell to call.",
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
          detail: "Server admin over RCON. Checks who’s online before anything disruptive.",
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
      label: "Clinx, open source with a live demo",
      title: ["Lab report in,", "data out."],
      cta: "Try Clinx",
      body: "Clinx shows where every value came from, and asks a person when one might be wrong.",
      still: "/work/clinx-caught.webp",
      stillAlt: "Clinx’s review screen: urea was read as 45, marked low confidence, with the note “Two readings of this scan disagree about this row: check it against the page”.",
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
        read: "misread as",
        right: "read correctly",
        flag: "Clinx catches it",
        why: {
          twice: "Two readings of this scan disagree about this row.",
          range: "The decimal places don’t match the printed range.",
        },
        fix: "Use the page’s",
        // The post is about this very misreading.
        post: { test: "Urea", label: "The OCR was 88% sure of it", href: "/writing/ocr-88-percent-sure-wrong-by-ten" },
        misreadLabel: "Misread this number",
        tryIt: "Pick a marked number to misread it.",
        clear: "Nothing left to check. Misread another.",
        caption: "A synthetic sample from Clinx. Fictional patient.",
      },
    },
    more: {
      title: "The rest of the work",
      // A hundred threads: 97.9% is drawn as 98 of them, and 76.0% as 76.
      caught: {
        label: "Which scans it was tested on",
        familiar: { name: "Familiar scans", say: "Out of every 100 misreads, 98 were caught. 2 got past." },
        unfamiliar: { name: "Unfamiliar scans", say: "On fonts and damage it had never seen, 76 were caught. 24 got past." },
        each: "Each one is a thread.",
      },
      // The error is the server's own wording (content/writing/isncsci-mcp-server.md).
      gap: {
        label: "Level to leave out",
        none: "None left out",
        whole: "All 28 levels have a score. Press one to leave it out.",
        back: "Put it back",
      },
    },
    background: {
      title: "Background",
      tools:
        "I mostly work with Python, TypeScript, SQL, React and Next.js, plus the Claude and OpenAI APIs, MCP and evals. I use AI tools a lot, and review what they write before it ships.",
      poet: "Not the William Blake who wrote The Tyger. He died in 1827, so he’s slow to reply on LinkedIn.",
      portrait: { src: "/images/william-blake-portrait.jpg", alt: "William Blake, in black and white, with orange light from the right" },
    },
    // Three jobs off a small business's plate, and what I'd build for each. All made up.
    freelance: {
      title: "What’s the mess at your work?",
      body: "I also take on freelance work for small businesses: AI assistants, MCP servers, skills and automation. Pick a job and watch it get sorted.",
      label: "A job to untangle",
      before: "Bills, bookings and site notes, all in one pile.",
      note: "Made-up examples.",
      cta: "What I can build for you",
      mcp: "Custom MCP servers",
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      jobs: [
        {
          id: "invoices",
          name: "Invoices",
          build: "Every bill in one list, in the order they’re due. The one that came twice waits for you, and nothing is paid without a yes.",
          scraps: [
            { mess: "INV-2207.pdf", what: "Harbour Timber", when: "due 12 March" },
            { mess: "kauri bill??", what: "Kauri Plumbing", when: "due 20 March" },
            { mess: "re: re: kauri AGAIN", what: "Kauri Plumbing", when: "same bill, sent twice", ask: true },
            { mess: "sparky, 28th i think", what: "Bright Electrical", when: "due 28 March" },
          ],
        },
        {
          id: "bookings",
          name: "Bookings",
          build: "Every request on one week. Two people want Wednesday at ten, so it drafts the reply and you choose.",
          scraps: [
            { mess: "can u do mon 9?", what: "Aroha", when: "9:00" },
            { mess: "tues lunch maybe", what: "Tom", when: "12:00" },
            { mess: "sam + leah both wed 10", what: "Sam, Leah", when: "both 10:00", ask: true },
            { mess: "fri arvo works", what: "Priya", when: "2:30" },
          ],
        },
        {
          id: "notes",
          name: "Site notes",
          build: "Photos and voice notes, filed by room. The leak is marked, so it’s the first thing you see.",
          scraps: [
            { mess: "voice note 0:42", what: "Kitchen", when: "leak under the sink", ask: true },
            { mess: "IMG_4471.jpg", what: "Bedroom", when: "painted, photo saved" },
            { mess: "hes back thurs", what: "Hall", when: "electrician on Thursday" },
            { mess: "short 6 tiles", what: "Bathroom", when: "six tiles to order" },
          ],
        },
      ],
    },
    answers: {
      title: "Quick answers",
      items: [
        {
          question: "Are you the William Blake who wrote The Tyger?",
          answer:
            "I get this a lot at 22 in New Zealand. He died in 1827, so he’s slow to reply on LinkedIn. My form of poetry is melodramatic code...",
        },
        {
          question: "What do you build with?",
          answer:
            "I’m pretty agnostic when it comes to languages, but my core is Python, TypeScript and SQL, with React and Next.js for apps. I use Claude Code, Docker, GitHub and Vercel daily as well.",
        },
        {
          question: "Where are you based?",
          answer:
            "I’m based in Auckland currently, but I’m comfortable working remotely and flying in for project work.",
        },
        {
          question: "What do you do outside of work?",
          answer:
            "I’m a big gamer. I love open world adventure and strategy games. Otherwise I read, explore the outdoors, spend time with my girlfriend and friends, and keep fit.",
        },
        {
          question: "How do I get in touch?",
          answer:
            "Email is the fastest way to reach me: william.blake021@gmail.com. You can also message me on LinkedIn. Tell me what you’re working on and we can talk about how I can help.",
          links: [
            { label: "Email", href: "mailto:william.blake021@gmail.com" },
            { label: "LinkedIn", href: "https://www.linkedin.com/in/williamblakedev", me: true },
          ],
        },
      ],
    },
    record: {
      // By how many things the visitor broke.
      titles: ["You broke one thing.", "You broke two things.", "You broke three things.", "You broke everything."],
      some: "Here’s what happened each time.",
      line: { name: "The line", did: "You snapped the line.", then: "It found a way round.", out: "It’s still out." },
      reading: { name: "The lab report", did: "You misread" },
      cord: { name: "The nerve", did: "You cut the cord below", then: "Everything under it went quiet. That’s how the exam finds the level." },
      pole: { name: "The power line", did: "You split the crossarm on pole", then: "The check went to look, and found it." },
    },
    contact: {
      title: "If it has to work, let’s talk.",
      body: "I work full-time at Dimension Software in Auckland, and I’m open to small freelance projects. Email is the fastest way to reach me.",
    },
  },
  aboutPage: {
    title: "William Blake, software engineer in Auckland.",
    intro:
      "I’m a software engineer in Auckland, New Zealand, working across applied AI and full-stack development. Online I’m williamblakedev. I like taking something messy, like a scanned lab report, a photo of a power pole or a paper form, and turning it into software people can use.",
    // The same jobs as `experience`, which has the dates.
    path: {
      now: {
        org: "Dimension Software",
        role: "Graduate Software Engineer",
        body: [
          "I work on applied AI for a live platform. I built the MCP server and plugin that let Claude read from it and, with limits, change it.",
          "Production is read-only by default. Every change is previewed, needs an explicit yes, and can be rolled back. I also build ordinary features, from the database through to the screens people use.",
        ],
      },
      health: {
        org: "Health New Zealand",
        role: "R&D Lead Engineer, AUT capstone",
        body: "In my last year of study I led a team of five building the ISNCSCI Assessment Tool, for clinicians classifying spinal cord injuries. I sat with them, learned the exam, ran the database and saw it through to handover. Health NZ now runs a production version.",
        photo: { src: "/images/health-nz-team.jpg", alt: "William Blake with the Health New Zealand spinal cord injury assessment team" },
      },
      energy: {
        org: "Top Energy",
        role: "Digital Systems Engineer, summer internship",
        figure: "95%",
        label: "accuracy and recall, finding faults in photos of power poles",
        body: "Top Energy runs the power lines across Northland. Crews checked poles in person, so I trained a model on Azure that looks for damage in photos. A partner company measured it. I also built integrations across SharePoint, Entra and FME that had to keep working when the source systems were messy.",
      },
      study: {
        org: "Auckland University of Technology",
        role: "Bachelor of Computer and Information Sciences",
        body: "Three years of software engineering, AI and data science, finished while leading the Health New Zealand project.",
        photo: { src: "/images/william-graduation.jpg", alt: "William Blake at graduation holding a Bachelor of Computer and Information Sciences certificate" },
      },
    },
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
          name: "Misread detector",
          description:
            "A small model I trained to spot numbers that OCR got wrong, with the dataset behind it. A research demo on made-up pages, not for clinical use.",
          href: "https://huggingface.co/williamblakedev/misread-number-detector",
          more: { label: "How it works", href: "/writing/detect-ocr-misread-numbers" },
          listings: [
            { label: "Dataset", href: "https://huggingface.co/datasets/williamblakedev/misread-clinical-numbers" },
            { label: "Demo", href: "https://huggingface.co/spaces/williamblakedev/spot-the-misread" },
          ],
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
    // Trivia on Tap, in miniature.
    quiz: {
      title: "A quick round",
      intro: "Trivia on Tap, the pub quiz I helped build, in miniature. Three questions, all about my work and my name.",
      questions: [
        { ask: "How many levels does the ISNCSCI exam test?", answers: ["12", "28", "33"], right: 1, why: "C2 down to S4-5." },
        { ask: "What can Claude run in my homelab?", answers: ["What’s on its list", "Anything"], right: 0, why: "There’s no shell to call." },
        { ask: "When did the other William Blake die?", answers: ["1757", "1794", "1827"], right: 2, why: "He’s slow to reply on LinkedIn." },
      ],
      yes: "Right.",
      no: "Not quite:",
      next: "Next question",
      again: "Play again",
      ends: ["None right. The home page has the answers.", "One out of three.", "Two out of three.", "Full marks. You’ve been reading."],
    },
    profiles: {
      title: "Find me online",
    },
  },
  cvPage: {
    title: "William Blake’s CV",
    intro:
      "Software engineer in Auckland, New Zealand, working on applied AI: LLM agents, MCP servers, document extraction and the tests that show when they’re wrong. Graduate Software Engineer at Dimension Software, with a Bachelor of Computer and Information Sciences from Auckland University of Technology.",
    download: "Download the CV as a PDF",
    experience: "Experience",
    projects: "Open source and projects",
    skills: "Skills",
    education: "Education",
    // The page with more on each job, by the start of its name.
    more: { "Health New Zealand": "/work/health-nz", "Top Energy": "/work/top-energy" } as Record<string, string>,
  },
  services: {
    title: ["AI assistants for New Zealand small businesses."],
    intro:
      "Hand over the job. Keep the yes. I build AI assistants for small teams, as freelance projects. They work in the tools you already have, do the part you’d rather not, and change nothing until you approve it.",
    note: "The examples below are made up. The evidence beside each one is real.",
    offers: {
      ask: {
        title: "Ask your own systems.",
        body: "I connect Claude or ChatGPT to what you already use, like Xero, Shopify, Google Sheets or your own database, through custom MCP servers. It starts read-only, and any change waits for a yes.",
        proof: "Five MCP servers let Claude look after my own machines, with no shell. The code is open.",
        links: [
          { label: "How I built them", href: "/writing/homelab-mcp-allowlists" },
          { label: "More about MCP servers", href: "/services/mcp-servers" },
        ],
        example: { ask: "Which invoices are more than 30 days late?", answer: "Three. Harbour Cafe is the oldest, at 46 days.", then: "Reminders drafted. None of them go out until you say so." },
      },
      write: {
        title: "Write it the way you would.",
        body: "I turn your checklists, templates and house style into Claude Skills, so quotes, job notes and replies come out sounding like you. Then I test them, so a change for the worse gets noticed.",
        proof: "At Dimension Software I write task skills for Claude, and the tests that catch them getting worse.",
        links: [],
        example: { before: "Dear valued customer, we are pleased to inform you that your project has reached completion.", after: "Hi Sam, the deck’s done. Keep off it till Thursday while the stain dries." },
      },
      sort: {
        title: "One list, not nine spreadsheets.",
        body: "I pull your scattered sheets, exports and documents into one clean database that an assistant can rely on, with a dashboard on top if you want one.",
        proof: "I ran the database and built much of the dashboard for an assessment tool. Health New Zealand now runs a production version.",
        links: [{ label: "See that project", href: "/work/health-nz" }],
        example: { before: ["Smith Building Ltd", "SMITH BLDG", "smith building (new)"], after: "Smith Building", then: "One customer. Every job, invoice and phone number in one place." },
      },
      read: {
        title: "Read the paperwork, and say when it’s unsure.",
        body: "PDFs, scans and forms become data you can use. Every value links back to its place on the page, and a doubtful one goes to a person. I measure how often it’s wrong on your documents before you rely on it.",
        proof: "On 300 made-up scans, no row that Clinx let through was wrong. I haven’t tested it on real ones.",
        links: [
          { label: "How I measured it", href: "/writing/ocr-88-percent-sure-wrong-by-ten" },
          { label: "Try Clinx", href: "/clinx" },
        ],
        example: { alt: "Three rows of a scanned lab report for a fictional patient. The urea result is 4.5.", label: "The scan was read as", misread: "45", then: "Two readings disagree, so a person checks it." },
      },
      run: {
        title: "Do the boring part overnight.",
        body: "Matching orders, chasing invoices, writing the weekly report: I connect the systems that don’t talk to each other. The work is waiting for your yes in the morning, with anything odd set aside.",
        proof: "At Top Energy I built integrations across SharePoint, Entra and FME that had to keep working when the data was messy.",
        links: [{ label: "See that work", href: "/work/top-energy" }],
        example: {
          rows: [
            { at: "2:00", did: "Orders matched to stock" },
            { at: "2:04", did: "Changes drafted, ready for your yes" },
            { at: "2:05", did: "One address didn’t match. Left for you.", stuck: true },
          ],
        },
      },
    },
    process: {
      title: "How it goes",
      steps: ["We talk, for free.", "I write down the scope and the price, and you agree to them.", "I build it, usually in one to three weeks.", "After that I can look after it, if you’d like."],
    },
    cta: {
      label: "Start a project",
      subject: "Freelance project enquiry",
      body: [
        "Hi William,",
        "",
        "I’d like to chat about a project.",
        "",
        "About my business:",
        "What I’d like to build or automate:",
        "Tools we use now:",
        "Ideal timeline:",
        "",
        "Thanks,",
      ].join("\n"),
    },
  },
  mcpServers: {
    title: "Custom MCP servers for New\u00a0Zealand businesses.",
    intro:
      "An MCP server is the piece that lets an AI assistant like Claude or ChatGPT use your own systems: look up an order, check a job, draft an update. I’m a software engineer in Auckland and I build them for small teams, with limits on what the assistant can touch.",
    // The questions are made up. Each stands for a kind of job.
    uses: {
      title: "What you could ask.",
      body: "MCP (Model Context Protocol) is an open standard for connecting AI assistants to other software. A custom server is worth building when the answer lives in your systems and people keep copying it into a chat window by hand.",
      items: [
        { ask: "Which jobs are waiting on parts?", does: "It looks in your own database or spreadsheet, and answers in plain English." },
        { ask: "What did Harbour Cafe order last, and have they paid?", does: "It checks tools like Shopify and Xero in one conversation." },
        { ask: "Draft the invoice for Thursday’s job.", does: "It prepares the change, then waits for someone to approve it." },
      ],
    },
    limits: {
      title: "How I keep it safe.",
      lead: "The model shouldn’t be the thing that decides what it’s allowed to do. Those limits go in the code behind each tool.",
      body: "It’s read-only by default, and can only change what you’ve agreed it can. You see each change first, and nothing happens without a yes. Every change is logged, so you can see what was done. I test it with evaluations, including attempts to trick the assistant into misusing its tools.",
    },
    work: {
      title: "MCP servers I’ve built",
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
            "Not always. Many popular tools already have a connector, and if one covers what you need I’ll say so. Custom makes sense for your own database, an older system, or tighter limits than the ready-made one gives you.",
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
            "I’m based in Auckland, but I’m comfortable working remotely and flying in for project work.",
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
        "Prompt injection testing",
        "Machine learning (PyTorch)",
        "OCR and document extraction",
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
    // On the home page it goes to that section, which leads on to /services.
    { label: "Freelance", href: "/services", home: "/#freelance" },
    { label: "Writing", href: "/writing" },
    { label: "Background", href: "/#background" },
    { label: "Contact", href: "/#contact" },
  ],
} as const;

export type Site = typeof site;

// Accounts that are William's: linked with rel="me" and listed as sameAs in the Person data.
export const profiles = [
  { label: "LinkedIn", handle: site.handle, href: site.linkedin },
  { label: "GitHub", handle: site.handle, href: site.githubProfile },
  { label: "Hugging Face", handle: site.handle, href: site.huggingFace },
  { label: "DEV", handle: site.handle, href: site.devTo },
  { label: "npm", handle: site.handle, href: site.npm },
  { label: "ORCID", handle: "0009-0000-8617-6370", href: site.orcid },
] as const;

// Ties the Person in the layout and the author of each post into one entity.
export const personId = `${site.url}/#person`;
