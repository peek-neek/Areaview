// The launch video's narration, one entry per scene, in play order.
// `npm run launch:voiceover` reads this, records each line with TTS and
// writes the timings to vo.json. Change a line here, then re-run it.

export const SCRIPT = [
  {
    id: "hook",
    vo: "Is the street safe? How far is the school? What's the commute? What's being built next door?",
  },
  {
    id: "problem",
    vo: "Every listing comes with a hundred questions. And answering them takes hours.",
  },
  {
    id: "reveal",
    vo: "Meet Areaview. Type any Canadian address, and in a few minutes, you get a complete AI property analysis.",
  },
  {
    id: "tabs",
    vo: "Twelve tabs. Everything your buyers will ask, and everything you need to sell. Let's take a look.",
  },
  {
    id: "overview",
    vo: "Overview is your one-page summary. A sell, rent and buy score from one to five, weighing errands, transit, schools, safety and more. Plus the top selling points, and the questions buyers are likely to ask.",
  },
  {
    id: "marketing",
    vo: "Marketing writes your entire listing campaign. Five headlines. MLS descriptions in three tones. Posts for Instagram, Facebook and LinkedIn. A five-stage timeline, from coming soon to sold. Plus a Reel script, a six-slide carousel, ad copy, and ready-to-send emails.",
  },
  {
    id: "playbook",
    vo: "Playbook is your private showing-day kit. Buyer personas, talking points, proven answers to tough questions, an open house plan, a checklist, and follow-ups.",
  },
  {
    id: "video",
    vo: "Video turns the analysis into a thirty-second map tour, with voiceover and captions, ready for Reels, TikTok and Stories.",
  },
  {
    id: "amenities",
    vo: "Amenities maps thirty-six categories of everyday places. Groceries, cafés, parks, gyms, hospitals and more, each with real walking and driving times.",
  },
  {
    id: "commute",
    vo: "Commute times the rush-hour trip downtown and to the airport, by car, transit and on foot. And it finds every subway, train, light rail and bus stop nearby.",
  },
  {
    id: "schools",
    vo: "Schools covers all four school systems, with EQAO test results in Ontario.",
  },
  {
    id: "safety",
    vo: "Safety tracks nine types of crime, the local crime severity index against the province, flood regulation, noise from highways, rail and airports, and air quality.",
  },
  {
    id: "neighbourhood",
    vo: "Neighbourhood brings in twenty-one census figures. Age, households, income, owners versus renters, and the housing mix.",
  },
  {
    id: "upside",
    vo: "Upside shows what's coming. New transit, schools, hospitals and parks being built nearby, and development applications, in review, approved, or under appeal.",
  },
  {
    id: "calculators",
    vo: "Calculators puts thirteen tools behind the money talk. Mortgage, affordability, closing costs, land transfer tax, rent versus buy, rental cash flow, seller net, and more.",
  },
  {
    id: "share",
    vo: "Then share it. Send a view-only link, and choose exactly which tabs your client sees.",
  },
  {
    id: "leads",
    vo: "On Pro, visitors unlock the full analysis by verifying their email or phone. Every lead lands in your Leads tab, with an instant alert, so you can follow up while they're still interested.",
  },
  {
    id: "pdf",
    vo: "Download a branded PDF, with your logo, photo and brokerage on every page.",
  },
  {
    id: "compare",
    vo: "Compare puts any two properties side by side, tab by tab.",
  },
  {
    id: "chat",
    vo: "When a client asks something the analysis doesn't cover, just ask the AI chat. And Areaview even works inside ChatGPT and Claude.",
  },
  {
    id: "coverage",
    vo: "Built for every province and territory, from trusted Canadian sources, with every figure traceable.",
  },
  {
    id: "cta",
    vo: "Areaview. Know if a property is worth your time. Your first analysis is free, at areaview dot co.",
  },
] as const;

export type SceneId = (typeof SCRIPT)[number]["id"];
