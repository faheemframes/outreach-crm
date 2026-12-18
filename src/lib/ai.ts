import {
  SERVICE_CATALOG,
  LINKEDIN_CONNECTION_NOTE_MAX_CHARS,
  type ServiceOption,
  type MessageType,
} from "./constants";

export interface AiConfigStatus {
  mode: "ai" | "mock";
  provider: string;
  model: string;
}

export function getAiConfigStatus(): AiConfigStatus {
  const apiKey = process.env.AI_API_KEY?.trim();
  const baseUrl = process.env.AI_BASE_URL?.trim() || "https://api.openai.com/v1";
  const model = process.env.AI_MODEL?.trim() || "gpt-4o-mini";

  if (apiKey) {
    let provider = "OpenAI-Compatible API";
    try {
      provider = new URL(baseUrl).hostname;
    } catch {
      provider = "OpenAI-Compatible API";
    }
    return { mode: "ai", provider, model };
  }

  return {
    mode: "mock",
    provider: "Demo Mode (No API key required)",
    model: "deterministic-heuristic-v1",
  };
}

export interface BusinessAnalysisInput {
  companyName: string;
  industry: string;
  role: string;
  city?: string;
  businessObservation: string;
}

export interface BusinessAnalysisOutput {
  possibleProblems: string[];
  primaryProblem: string;
  suggestedService: ServiceOption;
  reasoning: string;
  validationQuestion: string;
  isHypothesis: true;
  mode: "ai" | "mock";
}

export interface MessageGenerationInput {
  companyName: string;
  industry: string;
  city: string;
  contactName: string;
  role: string;
  businessObservation: string;
  identifiedProblem: string;
  suggestedService: string;
  type: MessageType;
  tone?: "consultative" | "warm" | "direct";
}

export interface MessageGenerationOutput {
  subject: string | null;
  content: string;
  charCount: number;
  mode: "ai" | "mock";
  note: string;
}

function getSenderContext() {
  return {
    name: process.env.SENDER_NAME?.trim() || "Aarav",
    role: process.env.SENDER_ROLE?.trim() || "Business Development",
    company: process.env.SENDER_COMPANY?.trim() || "our AI automation team",
  };
}

function firstNameOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2 && /^(dr|mr|ms|mrs|ca|prof)\.?$/i.test(parts[0])) {
    return `${parts[0]} ${parts[1]}`;
  }
  return parts[0] || "there";
}

async function callOpenAiCompatible(
  systemPrompt: string,
  userPrompt: string,
  jsonMode = false
): Promise<string | null> {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) return null;

  const baseUrl = (process.env.AI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.AI_MODEL?.trim() || "gpt-4o-mini";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function runMockBusinessAnalysis(input: BusinessAnalysisInput): BusinessAnalysisOutput {
  const text = `${input.businessObservation} ${input.industry}`.toLowerCase();

  const rules: Array<{
    service: ServiceOption;
    keywords: string[];
    primaryProblem: string;
    possibleProblems: string[];
    reasoning: string;
    validationQuestion: string;
  }> = [
    {
      service: "Payment Follow-Up Agent",
      keywords: ["invoice", "payment", "fee", "retainer", "receivable", "overdue", "gst", "billing", "chase", "due"],
      primaryProblem:
        "Manual payment and invoice reminders likely tie up team hours and slow down receivables collection.",
      possibleProblems: [
        "Delayed cash flow from inconsistent invoice follow-ups.",
        "Senior staff spending billable time chasing routine pending dues.",
        "Lack of structured escalation history across email and WhatsApp.",
      ],
      reasoning:
        "Your observation highlights manual billing, retainer, or invoice chasing. A Payment Follow-Up Agent automates polite, scheduled reminders and escalates overdue accounts so staff stay focused on core client work.",
      validationQuestion:
        "Roughly how many hours per week does your team spend following up on pending invoices or client documents?",
    },
    {
      service: "Cold Call AI Agent",
      keywords: ["dial", "call", "admission", "phone lead", "enquiry form", "instagram ad", "meta ad", "counsellor", "speed to lead"],
      primaryProblem:
        "Slow first-touch calling on incoming enquiries likely causes warm leads to drop off before a human rep connects.",
      possibleProblems: [
        "High enquiry volume overwhelming sales reps or counsellors during peak periods.",
        "Inconsistent qualification notes across manual phone calls.",
        "Missed conversions from leads not reached within the first 15 minutes.",
      ],
      reasoning:
        "Because leads arrive in bursts through forms or ad campaigns and rely on manual calling, a Cold Call AI Agent can handle instant first-touch qualification and book ready prospects onto the team's calendar.",
      validationQuestion:
        "During peak periods, what is your average response time from enquiry submission to the first phone call?",
    },
    {
      service: "AI Chatbots",
      keywords: ["chat", "whatsapp", "dm", "booking", "appointment", "faq", "skin", "order status", "reception", "support", "after-hours", "missed call"],
      primaryProblem:
        "Manual handling of repetitive enquiries and bookings creates delays, especially outside business hours.",
      possibleProblems: [
        "Prospective customers dropping off when they have to wait for replies or call reception.",
        "Support staff answering the same scheduling, pricing, or order-status questions repeatedly.",
        "No automated 24/7 capture for website or WhatsApp enquiries.",
      ],
      reasoning:
        "Your observation points to repetitive customer questions, DM volume, or appointment friction. An AI Chatbot trained on approved FAQs and booking rules can respond instantly 24/7 and hand complex queries to humans.",
      validationQuestion:
        "What percentage of weekly customer messages are repeat questions about availability, pricing, or order status?",
    },
    {
      service: "Social Media Content Automation",
      keywords: ["instagram", "reel", "post", "content", "youtube", "zoom", "clip", "linkedin post", "organic", "inconsistent", "video"],
      primaryProblem:
        "Inconsistent content publishing likely limits organic inbound reach between major launches or campaigns.",
      possibleProblems: [
        "Founders or marketing teams spending hours manually repurposing raw recordings.",
        "Gaps in weekly publishing cadence reduce brand recall.",
        "Valuable testimonials and webinars go under-utilised after live events.",
      ],
      reasoning:
        "Your note calls out inconsistent posting or manual content repurposing. Social Media Content Automation can turn existing webinars, testimonials, or notes into draft posts and short-form assets faster.",
      validationQuestion:
        "How are you currently repurposing webinars, testimonials, or client wins into regular social content?",
    },
    {
      service: "LinkedIn Automation & Outreach",
      keywords: ["outbound", "b2b", "corporate", "hr", "partnership", "pipeline", "prospecting", "word of mouth", "enterprise", "linkedin"],
      primaryProblem:
        "Relying primarily on referrals or ad-hoc outreach limits predictable B2B pipeline growth.",
      possibleProblems: [
        "No repeatable workflow for researching and reaching target decision-makers.",
        "Low reply rates from generic, non-personalised messages.",
        "Missed follow-ups when outreach lives in scattered notes.",
      ],
      reasoning:
        "For B2B expansion and partnerships, a structured, human-in-the-loop LinkedIn Automation & Outreach workflow (research → hypothesis → personalised draft → manual send → follow-up tracking) creates steady pipeline without spam.",
      validationQuestion:
        "Which target roles or cities are highest priority for your B2B outreach over the next 90 days?",
    },
    {
      service: "Website & App Development",
      keywords: ["website", "site", "dated", "mobile", "portal", "floor-plan", "app", "redesign", "slow", "checkout", "landing"],
      primaryProblem:
        "A dated or friction-heavy digital storefront weakens direct conversion and increases reliance on third-party portals.",
      possibleProblems: [
        "Mobile visitors leaving before completing an enquiry or booking action.",
        "High customer acquisition costs due to third-party aggregator fees.",
        "Brand presentation lagging behind actual service quality.",
      ],
      reasoning:
        "Your observation references website usability or over-reliance on third-party portals. Upgrading to a fast, conversion-focused Website & App experience helps capture direct leads and build instant credibility.",
      validationQuestion:
        "Roughly what share of your leads come directly from your website versus third-party listing portals or ads?",
    },
    {
      service: "Workflow Agent Automation",
      keywords: ["spreadsheet", "sheet", "manual", "handoff", "email thread", "conflict check", "intake", "crm", "duplicate", "report", "dispatch"],
      primaryProblem:
        "Disconnected manual workflows across spreadsheets and email create bottlenecks and visibility gaps.",
      possibleProblems: [
        "Manual copy-pasting between channels introduces errors and duplicate records.",
        "Managers lack real-time visibility into lead or operational status.",
        "Team capacity gets drained by repetitive internal coordination.",
      ],
      reasoning:
        "Multiple manual handoffs across sheets, email, or WhatsApp point strongly to Workflow Agent Automation—connecting intake, deduplication, notifications, and status tracking automatically.",
      validationQuestion:
        "Where does your team spend the most time copying information between spreadsheets, email, and chat tools?",
    },
  ];

  let best = rules[rules.length - 1];
  let bestScore = -1;

  for (const rule of rules) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (text.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }

  return {
    possibleProblems: best.possibleProblems,
    primaryProblem: best.primaryProblem,
    suggestedService: best.service,
    reasoning: `Hypothesis — requires validation during discovery call: ${best.reasoning}`,
    validationQuestion: best.validationQuestion,
    isHypothesis: true,
    mode: "mock",
  };
}

export async function analyzeBusinessObservation(
  input: BusinessAnalysisInput
): Promise<BusinessAnalysisOutput> {
  const systemPrompt = `You are a B2B sales research analyst.
Given a manually entered company observation, identify plausible operational problems (as hypotheses, NOT proven facts) and pick the single most relevant service from this EXACT list:
${SERVICE_CATALOG.map((s) => `- ${s}`).join("\n")}

Respond ONLY with valid JSON matching:
{
  "possibleProblems": ["string", "string", "string"],
  "primaryProblem": "string",
  "suggestedService": "one exact service from the list",
  "reasoning": "concise reasoning prefixed with Hypothesis — requires validation:",
  "validationQuestion": "one natural discovery question to validate the hypothesis"
}`;

  const userPrompt = `Company: ${input.companyName}
Industry: ${input.industry}
City: ${input.city || "India"}
Contact Role: ${input.role}
Manual Observation: ${input.businessObservation}`;

  const raw = await callOpenAiCompatible(systemPrompt, userPrompt, true);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<BusinessAnalysisOutput>;
      const validService = (SERVICE_CATALOG as readonly string[]).includes(
        parsed.suggestedService || ""
      )
        ? (parsed.suggestedService as ServiceOption)
        : runMockBusinessAnalysis(input).suggestedService;

      return {
        possibleProblems:
          Array.isArray(parsed.possibleProblems) && parsed.possibleProblems.length > 0
            ? parsed.possibleProblems.slice(0, 4).map(String)
            : runMockBusinessAnalysis(input).possibleProblems,
        primaryProblem:
          parsed.primaryProblem?.trim() || runMockBusinessAnalysis(input).primaryProblem,
        suggestedService: validService,
        reasoning:
          parsed.reasoning?.trim() ||
          `Hypothesis — requires validation: Matched ${validService} based on the provided observation.`,
        validationQuestion:
          parsed.validationQuestion?.trim() ||
          "Is this currently a priority bottleneck for your team?",
        isHypothesis: true,
        mode: "ai",
      };
    } catch {
      // Fall through cleanly to mock mode
    }
  }

  return runMockBusinessAnalysis(input);
}

export function trimToMaxChars(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace > 180 ? sliced.slice(0, lastSpace) : sliced).trimEnd() + "…";
}

export function runMockMessageGeneration(
  input: MessageGenerationInput
): MessageGenerationOutput {
  const sender = getSenderContext();
  const firstName = firstNameOf(input.contactName);
  const service = input.suggestedService || "Workflow Agent Automation";
  const cityBit = input.city ? ` in ${input.city}` : "";
  const obsShort = input.businessObservation
    ? input.businessObservation.split(/[.!?]/)[0]?.trim()
    : `your work in ${input.industry}`;
  const problemShort = input.identifiedProblem
    ? input.identifiedProblem.split(/[.!?]/)[0]?.trim()
    : `manual follow-ups and lead coordination`;

  if (input.type === "connection_note") {
    const candidates = [
      `Hi ${firstName} — came across ${input.companyName}${cityBit} and your focus on ${input.industry}. We help teams with ${service.toLowerCase()} for ${problemShort.toLowerCase()}. Would love to connect.`,
      `Hi ${firstName} — noticed ${input.companyName}${cityBit}. I work with ${sender.company} helping ${input.industry.toLowerCase()} teams simplify ops with ${service.toLowerCase()}. Happy to connect!`,
    ];
    const picked = trimToMaxChars(
      candidates[0].length <= LINKEDIN_CONNECTION_NOTE_MAX_CHARS ? candidates[0] : candidates[1],
      LINKEDIN_CONNECTION_NOTE_MAX_CHARS
    );

    return {
      subject: null,
      content: picked,
      charCount: picked.length,
      mode: "mock",
      note: "Generated in Demo Mode. Review, personalise if needed, copy, and send manually on LinkedIn.",
    };
  }

  if (input.type === "first_message") {
    const opener =
      input.tone === "direct"
        ? `Thanks for connecting, ${firstName}. Getting straight to the point:`
        : input.tone === "warm"
          ? `Thanks for accepting my request, ${firstName}! Hope your week at ${input.companyName} is going well.`
          : `Thanks for connecting, ${firstName}!`;

    const content = `${opener}

I was looking at ${input.companyName}${cityBit} and noticed: ${obsShort}.

That made me wonder if your team is running into ${problemShort.charAt(0).toLowerCase() + problemShort.slice(1)} — it's something we see fairly often across ${input.industry} teams in India.

At ${sender.company}, we build lightweight ${service} setups designed around a team's existing tools rather than forcing a big migration.

Would you be open to a quick 10-minute chat next week to compare notes? Totally fine if it's not a priority right now.

— ${sender.name}`;

    return {
      subject: `Quick idea for ${input.companyName}`,
      content,
      charCount: content.length,
      mode: "mock",
      note: "Generated in Demo Mode. Review, edit, copy, and send manually via LinkedIn or email.",
    };
  }

  const followUpContent = `Hi ${firstName},

Quick follow-up on my earlier note about ${input.companyName}.

I know ${input.role.toLowerCase()} schedules get packed, so I'll keep this brief — if exploring ${service} to ease ${problemShort.charAt(0).toLowerCase() + problemShort.slice(1)} isn't on the radar this quarter, just let me know and I won't crowd your inbox.

If it is worth a look, I'm happy to send over a 1-page example tailored to ${input.industry}.

Best,
${sender.name}
${sender.company}`;

  return {
    subject: `Re: Quick idea for ${input.companyName}`,
    content: followUpContent,
    charCount: followUpContent.length,
    mode: "mock",
    note: "Generated in Demo Mode. Respectful, low-pressure follow-up ready for manual sending.",
  };
}

export async function generateOutreachMessage(
  input: MessageGenerationInput
): Promise<MessageGenerationOutput> {
  const sender = getSenderContext();
  const typeInstruction =
    input.type === "connection_note"
      ? "Write a LinkedIn connection note strictly under 290 characters. No fluff, no spam, no hard pitch."
      : input.type === "first_message"
        ? "Write a natural, specific first LinkedIn DM (70-120 words) after connecting. Reference the observation politely, frame the problem as a hypothesis, and end with a low-friction question."
        : "Write a polite, short follow-up message (50-90 words) that adds zero pressure and offers a relevant 1-page example.";

  const systemPrompt = `You are helping a human ${sender.role} at ${sender.company} draft B2B LinkedIn outreach.
Rules:
- Sound like a thoughtful human, never a spam bot.
- Never claim unverified facts; frame business problems as polite hypotheses.
- ${typeInstruction}
- Avoid buzzwords like "synergy", "game-changer", "revolutionize", "unlock", "quick question!".
- Do NOT include placeholders like [Insert X].`;

  const userPrompt = `Prospect: ${input.contactName} (${input.role})
Company: ${input.companyName} (${input.industry}, ${input.city})
Observation: ${input.businessObservation || "Active growing business in " + input.industry}
Identified Problem Hypothesis: ${input.identifiedProblem || "Potential manual operational bottleneck"}
Suggested Service: ${input.suggestedService || "Workflow Agent Automation"}
Tone: ${input.tone || "consultative"}
Sender Name: ${sender.name}`;

  const aiContent = await callOpenAiCompatible(systemPrompt, userPrompt, false);
  if (aiContent) {
    const finalContent =
      input.type === "connection_note"
        ? trimToMaxChars(aiContent, LINKEDIN_CONNECTION_NOTE_MAX_CHARS)
        : aiContent;
    return {
      subject:
        input.type === "connection_note"
          ? null
          : input.type === "follow_up"
            ? `Re: Quick idea for ${input.companyName}`
            : `Quick idea for ${input.companyName}`,
      content: finalContent,
      charCount: finalContent.length,
      mode: "ai",
      note: "Generated via configured OpenAI-compatible API. Always review before manually sending on LinkedIn.",
    };
  }

  return runMockMessageGeneration(input);
}
