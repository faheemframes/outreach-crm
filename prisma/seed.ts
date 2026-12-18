import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function daysFromNow(offset: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
}

const SAMPLE_PROSPECTS = [
  {
    companyName: "Lotus Dental & Implant Care",
    website: "https://lotusdental-example.in",
    industry: "Clinics",
    city: "Bengaluru",
    contactName: "Dr. Meera Kulkarni",
    role: "Founder & Clinical Director",
    linkedinUrl: "https://www.linkedin.com/in/example-meera-kulkarni-dental",
    businessObservation:
      "Multi-chair dental clinic in Indiranagar with strong Google reviews, but patients have to call a single reception line to book or reschedule appointments. No instant chat or automated recall reminders visible on their website.",
    identifiedProblem:
      "High missed-call rate during peak clinic hours and manual appointment follow-ups likely leaking high-value implant consultations.",
    suggestedService: "AI Chatbots",
    analysisReasoning:
      "Hypothesis: Clinics with phone-only booking lose after-hours enquiries. A WhatsApp/web AI chatbot paired with appointment booking reduces front-desk load and captures leads 24/7. Validate current missed-call volume on discovery call.",
    contactChannel: "LinkedIn",
    status: "Meeting Booked",
    lastContactDate: daysFromNow(-2),
    nextFollowUpDate: daysFromNow(1),
    nextActionNote: "Prepare 10-minute demo of clinic booking chatbot for tomorrow's discovery call.",
    isFictional: true,
    messages: [
      {
        type: "connection_note",
        content:
          "Hi Dr. Kulkarni — came across Lotus Dental's great reviews in Indiranagar. We help multi-chair clinics reduce front-desk booking load with AI appointment flows. Would love to connect and share a quick observation.",
        generatedBy: "mock",
        status: "sent_manually",
        sentAt: daysFromNow(-6),
      },
      {
        type: "first_message",
        content:
          "Thanks for connecting, Dr. Kulkarni! Noticed patients currently need to call the front desk to book or reschedule at Lotus Dental. Many multi-chair clinics lose after-hours implant enquiries this way. Would you be open to a 10-minute chat on how an AI booking assistant could help your reception team?",
        generatedBy: "mock",
        status: "sent_manually",
        sentAt: daysFromNow(-4),
      },
    ],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (Clinics)." },
      { kind: "message_sent", summary: "LinkedIn connection note marked as manually sent." },
      { kind: "response_received", summary: "Dr. Kulkarni replied interested in reducing peak-hour phone congestion." },
      { kind: "status_change", summary: "Status moved from Qualified to Meeting Booked." },
    ],
  },
  {
    companyName: "CarePulse Diagnostics",
    website: "https://carepulsediagnostics-example.in",
    industry: "Clinics",
    city: "Pune",
    contactName: "Rohan Deshmukh",
    role: "Head of Operations",
    linkedinUrl: "https://www.linkedin.com/in/example-rohan-deshmukh-ops",
    businessObservation:
      "Operates 4 pathology collection centres across Pune. Patients receive lab reports via manual email attachments and staff chase corporate wellness clients for delayed invoice settlements.",
    identifiedProblem:
      "Manual dispatch of lab reports and slow follow-up on corporate B2B receivables create avoidable admin delays and cash-flow friction.",
    suggestedService: "Payment Follow-Up Agent",
    analysisReasoning:
      "Hypothesis: Multi-centre labs handling corporate accounts often have 30-60 day pending invoices. An automated Payment Follow-Up Agent can send polite, scheduled reminders and escalate overdue accounts before calling. Confirm invoicing workflow first.",
    contactChannel: "LinkedIn",
    status: "Contacted",
    lastContactDate: daysFromNow(-5),
    nextFollowUpDate: daysFromNow(-2),
    nextActionNote: "Send polite follow-up referencing corporate billing cycle.",
    isFictional: true,
    messages: [
      {
        type: "connection_note",
        content:
          "Hi Rohan, saw CarePulse expanding across 4 Pune centres. We help diagnostic teams streamline corporate billing follow-ups and ops workflows. Happy to connect!",
        generatedBy: "mock",
        status: "sent_manually",
        sentAt: daysFromNow(-5),
      },
    ],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (Clinics)." },
      { kind: "message_sent", summary: "Initial outreach marked as manually sent via LinkedIn." },
    ],
  },
  {
    companyName: "BrightPath Coaching Institute",
    website: "https://brightpathcoaching-example.in",
    industry: "Education",
    city: "Hyderabad",
    contactName: "Ananya Reddy",
    role: "Managing Director",
    linkedinUrl: "https://www.linkedin.com/in/example-ananya-reddy-edu",
    businessObservation:
      "Popular NEET and JEE coaching centre running Instagram ads heavily, directing students to a static enquiry form. Counsellors manually dial hundreds of cold/warm enquiries every admission season.",
    identifiedProblem:
      "Delayed first response to ad leads during peak admission months leads to prospect drop-off to competing institutes.",
    suggestedService: "Cold Call AI Agent",
    analysisReasoning:
      "Hypothesis: Ad-driven coaching centres see sharp conversion drops if enquiries aren't contacted within 15 minutes. A Cold Call AI Agent can qualify new leads immediately and book counsellor slots. Validate current lead response time.",
    contactChannel: "LinkedIn",
    status: "Qualified",
    lastContactDate: daysFromNow(-1),
    nextFollowUpDate: daysFromNow(0),
    nextActionNote: "Send brief ROI estimate comparing manual calling vs AI first-touch qualification.",
    isFictional: true,
    messages: [
      {
        type: "first_message",
        content:
          "Hi Ananya — noticed BrightPath runs strong admission campaigns on Instagram. During peak season, how fast is your counselling team able to reach new form leads? We built an AI first-touch calling workflow that books qualified student calls automatically.",
        generatedBy: "mock",
        status: "sent_manually",
        sentAt: daysFromNow(-4),
      },
    ],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (Education)." },
      { kind: "response_received", summary: "Ananya confirmed admission season lead volume overwhelms 4 counsellors." },
      { kind: "status_change", summary: "Qualified based on active admission season pain point." },
    ],
  },
  {
    companyName: "SkillForge Academy",
    website: "https://skillforgeacademy-example.in",
    industry: "Education",
    city: "Noida",
    contactName: "Vikramaditya Nair",
    role: "Co-Founder",
    linkedinUrl: "https://www.linkedin.com/in/example-vikram-nair-skillforge",
    businessObservation:
      "Cohort-based upskilling academy for working professionals. Strong workshop testimonials on LinkedIn, but posting schedule is inconsistent and their team manually turns Zoom recordings into short clips.",
    identifiedProblem:
      "Inconsistent organic content output limits inbound discovery between cohort launches.",
    suggestedService: "Social Media Content Automation",
    analysisReasoning:
      "Hypothesis: Cohort businesses thrive on consistent founder and student-win content. Automating repurposing from workshops into carousels and short-form drafts saves founder hours. Validate content cadence targets.",
    contactChannel: "LinkedIn",
    status: "Researched",
    lastContactDate: null,
    nextFollowUpDate: daysFromNow(2),
    nextActionNote: "Review latest cohort announcement and send personalised connection note.",
    isFictional: true,
    messages: [],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (Education)." },
      { kind: "analysis_run", summary: "Problem hypothesis drafted from LinkedIn & website observation." },
    ],
  },
  {
    companyName: "Skyline Crest Realty",
    website: "https://skylinecrestrealty-example.in",
    industry: "Real Estate",
    city: "Mumbai",
    contactName: "Siddharth Malhotra",
    role: "Director of Sales",
    linkedinUrl: "https://www.linkedin.com/in/example-siddharth-malhotra-realty",
    businessObservation:
      "Boutique luxury residential brokerage handling 3 new launches in western suburbs. Property listings live on portals, while their own website is dated and lacks interactive floor-plan/site-visit scheduling.",
    identifiedProblem:
      "Reliance on third-party property portals increases cost per lead and gives prospects a weak direct brand experience.",
    suggestedService: "Website & App Development",
    analysisReasoning:
      "Hypothesis: High-ticket real estate buyers expect a fast, mobile-first project showcase with instant site-visit scheduling. Rebuilding their web experience helps capture direct enquiries. Validate portal vs direct lead split.",
    contactChannel: "Email",
    status: "Proposal",
    lastContactDate: daysFromNow(-1),
    nextFollowUpDate: daysFromNow(3),
    nextActionNote: "Follow up on sent website redesign + booking flow proposal.",
    isFictional: true,
    messages: [
      {
        type: "first_message",
        content:
          "Hi Siddharth, great launches coming up in the western suburbs. Noticed Skyline Crest's direct site could make mobile project discovery and site-visit booking much smoother compared to listing portals. Happy to share a quick concept deck if useful.",
        generatedBy: "mock",
        status: "sent_manually",
        sentAt: daysFromNow(-8),
      },
    ],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (Real Estate)." },
      { kind: "status_change", summary: "Proposal shared for direct project showcase site." },
    ],
  },
  {
    companyName: "Deccan Habitat Developers",
    website: "https://deccanhabitat-example.in",
    industry: "Real Estate",
    city: "Chennai",
    contactName: "Kavitha Subramanian",
    role: "VP Growth",
    linkedinUrl: "https://www.linkedin.com/in/example-kavitha-subramanian-dev",
    businessObservation:
      "Mid-sized residential developer managing leads in spreadsheets across WhatsApp, Meta ads, and channel partners. Sales reps manually update lead status at end of week.",
    identifiedProblem:
      "Fragmented lead capture across spreadsheets causes duplicate follow-ups and blind spots in sales pipeline tracking.",
    suggestedService: "Workflow Agent Automation",
    analysisReasoning:
      "Hypothesis: Multi-channel real estate teams lose visibility when leads are moved manually between sheets and WhatsApp. Workflow automation can unify intake, deduplication, and rep alerts. Confirm current CRM stack.",
    contactChannel: "LinkedIn",
    status: "Replied",
    lastContactDate: daysFromNow(-3),
    nextFollowUpDate: daysFromNow(-1),
    nextActionNote: "Respond with 2 time slots for a workflow mapping call.",
    isFictional: true,
    messages: [
      {
        type: "connection_note",
        content:
          "Hi Kavitha — noticed Deccan Habitat's active projects across Chennai. We help real estate ops teams remove manual spreadsheet handoffs with lightweight workflow automation. Would love to connect!",
        generatedBy: "mock",
        status: "sent_manually",
        sentAt: daysFromNow(-7),
      },
    ],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (Real Estate)." },
      { kind: "response_received", summary: "Kavitha asked if we integrate with Google Sheets and WhatsApp Business." },
    ],
  },
  {
    companyName: "KhadiRoot Botanics",
    website: "https://khadirootbotanics-example.in",
    industry: "D2C",
    city: "Jaipur",
    contactName: "Priya Agarwal",
    role: "Founder",
    linkedinUrl: "https://www.linkedin.com/in/example-priya-agarwal-d2c",
    businessObservation:
      "Clean skincare D2C brand selling pan-India via Shopify. Strong packaging aesthetic, frequent Instagram comments asking about skin-type suitability and COD order status.",
    identifiedProblem:
      "Repetitive pre-purchase skincare questions and order-tracking DMs consume founder/support team hours and delay buyer decisions.",
    suggestedService: "AI Chatbots",
    analysisReasoning:
      "Hypothesis: Skincare D2C shoppers hesitate without quick routine advice. An AI storefront chatbot trained on product ingredients and order FAQs can lift conversion and reduce support load. Check ticket volume on discovery call.",
    contactChannel: "LinkedIn",
    status: "Ready to Contact",
    lastContactDate: null,
    nextFollowUpDate: daysFromNow(0),
    nextActionNote: "Review draft connection note and send manually via LinkedIn.",
    isFictional: true,
    messages: [
      {
        type: "connection_note",
        content:
          "Hi Priya — love KhadiRoot's branding out of Jaipur! Noticed shoppers often ask skin-type questions in your comments. We help D2C brands handle those instantly with tailored AI chatbots. Would love to connect.",
        generatedBy: "mock",
        status: "draft",
      },
    ],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (D2C)." },
      { kind: "message_generated", summary: "Draft LinkedIn connection note prepared in Demo AI mode." },
    ],
  },
  {
    companyName: "BrewCraft Roasters",
    website: "https://brewcraftroasters-example.in",
    industry: "D2C",
    city: "Kochi",
    contactName: "Arjun Menon",
    role: "Head of Partnerships",
    linkedinUrl: "https://www.linkedin.com/in/example-arjun-menon-coffee",
    businessObservation:
      "Specialty coffee roaster expanding from D2C subscriptions into corporate office pantry supply across Kochi and Bengaluru.",
    identifiedProblem:
      "Scaling B2B office partnerships requires consistent outbound prospecting to HR and workplace managers beyond word of mouth.",
    suggestedService: "LinkedIn Automation & Outreach",
    analysisReasoning:
      "Hypothesis: Entering B2B corporate supply requires structured prospecting workflows and personalised outreach messaging. A human-in-the-loop outreach system helps Arjun test messaging without spam. Validate target city list.",
    contactChannel: "LinkedIn",
    status: "Won",
    lastContactDate: daysFromNow(-10),
    nextFollowUpDate: null,
    nextActionNote: "Kickoff onboarding completed — check in after 30 days.",
    isFictional: true,
    messages: [
      {
        type: "first_message",
        content:
          "Hi Arjun, saw BrewCraft pushing into corporate coffee supply in Bengaluru. Happy to share how we structure personalised LinkedIn outreach campaigns for reaching workplace & HR leads without sounding templated.",
        generatedBy: "mock",
        status: "sent_manually",
        sentAt: daysFromNow(-18),
      },
    ],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (D2C)." },
      { kind: "status_change", summary: "Deal marked Won for B2B outreach pilot." },
    ],
  },
  {
    companyName: "Mehta & Rao Chartered Advisors",
    website: "https://mehtaraoca-example.in",
    industry: "Professional Services",
    city: "Ahmedabad",
    contactName: "CA Nitin Mehta",
    role: "Senior Partner",
    linkedinUrl: "https://www.linkedin.com/in/example-nitin-mehta-ca",
    businessObservation:
      "Mid-sized CA & GST advisory serving 180+ SME clients. Team sends repetitive monthly reminders for invoice collection, GST documents, and pending retainer fees.",
    identifiedProblem:
      "Manual monthly document & fee chasing occupies senior accountants during peak filing deadlines.",
    suggestedService: "Payment Follow-Up Agent",
    analysisReasoning:
      "Hypothesis: Retainer-based CA firms face recurring receivables lag around quarterly filings. A Payment Follow-Up Agent keeps reminders polite, consistent, and logged without pulling accountants off advisory work.",
    contactChannel: "Email",
    status: "New",
    lastContactDate: null,
    nextFollowUpDate: daysFromNow(4),
    nextActionNote: "Complete website research before drafting first outreach.",
    isFictional: true,
    messages: [],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (Professional Services)." },
    ],
  },
  {
    companyName: "Verma & Kapoor Law Associates",
    website: "https://vermakapoorlaw-example.in",
    industry: "Professional Services",
    city: "Gurugram",
    contactName: "Shruti Kapoor",
    role: "Managing Partner",
    linkedinUrl: "https://www.linkedin.com/in/example-shruti-kapoor-law",
    businessObservation:
      "Corporate and startup compliance law firm with 12 associates. Intake happens via email threads and manual conflict checks before partners schedule consultations.",
    identifiedProblem:
      "Slow client intake coordination and disconnected email threads create bottlenecks for partner billable hours.",
    suggestedService: "Workflow Agent Automation",
    analysisReasoning:
      "Hypothesis: Boutique law firms lose billable time to manual onboarding questionnaires and scheduling back-and-forth. Automated intake triage can route qualified matters directly to the right partner.",
    contactChannel: "Referral",
    status: "Lost",
    lastContactDate: daysFromNow(-14),
    nextFollowUpDate: null,
    nextActionNote: "Re-engage in Q2 after their internal practice management migration.",
    isFictional: true,
    messages: [
      {
        type: "follow_up",
        content:
          "Hi Shruti, just checking back in on our note about automating client intake triage. No rush at all if your team is focused on internal upgrades this quarter — happy to reconnect later in the year.",
        generatedBy: "mock",
        status: "sent_manually",
        sentAt: daysFromNow(-14),
      },
    ],
    activities: [
      { kind: "created", summary: "Seeded fictional example prospect (Professional Services)." },
      { kind: "status_change", summary: "Marked Lost — not a priority during current quarter." },
    ],
  },
];

async function main() {
  console.log("Seeding outreach-crm database with 10 fictional Indian businesses...");

  for (const data of SAMPLE_PROSPECTS) {
    const existing = await prisma.prospect.findFirst({
      where: {
        companyName: data.companyName,
        contactName: data.contactName,
      },
    });

    if (existing) {
      console.log(`  ↷ Skipping existing: ${data.companyName}`);
      continue;
    }

    const { messages, activities, ...prospectFields } = data;
    await prisma.prospect.create({
      data: {
        ...prospectFields,
        isHypothesis: true,
        messages: {
          create: messages,
        },
        activities: {
          create: activities,
        },
      },
    });
    console.log(`  ✓ Seeded: ${data.companyName} (${data.industry}, ${data.city}) [${data.status}]`);
  }

  console.log("Seed complete.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
