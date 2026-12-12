import type { Metadata } from "next";
import Link from "next/link";
import { canadaAlternates, legal, site } from "@/components/globals/homepage/content";
import { ContactEmail, LegalPage, type LegalSection } from "@/components/globals/legal/legal-page";

const description = `The terms for using ${site.name}: accounts, plans and billing, AI-generated content, data accuracy and your responsibilities.`;

export const metadata: Metadata = {
  title: "Terms of Service",
  description,
  alternates: canadaAlternates("/terms"),
  openGraph: { type: "website", siteName: site.name, locale: "en_CA", title: "Terms of Service", description, url: "/terms" },
};

const sections: LegalSection[] = [
  {
    id: "agreement",
    title: "About these terms",
    body: (
      <>
        <p>
          These terms are an agreement between you and {legal.operator} (“{site.name}”, “we”,
          “us”) for your use of the {site.name} website and app (the “Service”). By creating
          an account or using the Service, you agree to them and to our{" "}
          <Link href="/privacy">Privacy Policy</Link>. If you use {site.name} for a brokerage
          or company, you confirm you can accept these terms for it.
        </p>
        <p>
          You must be at least 18. The Service is a business tool for real estate
          professionals and others using it for work.
        </p>
      </>
    ),
  },
  {
    id: "service",
    title: "The Service",
    body: (
      <p>
        {site.name} turns a Canadian address into a property report: neighbourhood research,
        travel times, nearby schools, safety and environmental facts, planned development,
        listing copy, a showing playbook, calculators, an AI chat, PDFs, videos and share
        links. Features, data sources and coverage vary by province and may change over
        time.
      </p>
    ),
  },
  {
    id: "accounts",
    title: "Your account",
    body: (
      <ul>
        <li>Give accurate information and keep it up to date.</li>
        <li>
          Keep your sign-in secure. You’re responsible for what happens under your account;
          tell us right away at <ContactEmail /> if you think someone else has used it.
        </li>
        <li>One person per account. Don’t share or resell your login.</li>
      </ul>
    ),
  },
  {
    id: "billing",
    title: "Plans, billing and cancellation",
    body: (
      <>
        <ul>
          <li>
            <strong>Basic</strong> is free and includes the allowance shown on our{" "}
            <Link href="/#pricing">pricing page</Link>. No card is needed.
          </li>
          <li>
            <strong>Paid plans</strong> are billed monthly or yearly in Canadian dollars,
            in advance, through Stripe, plus any applicable taxes. They renew automatically
            at the end of each billing period until you cancel.
          </li>
          <li>
            <strong>Allowances:</strong> Basic includes two analyses in total, and its AI
            chat is capped per 4-hour window that starts with your first message and resets
            when it ends. Starter and Pro include unlimited analyses and AI chat for your own
            normal use. An analysis of a home in a new neighbourhood (more than 400 m from
            any analysis made in the last 30 days, by anyone) uses one of your plan’s new
            neighbourhoods: 5 every 30 days on Starter, 12 on Pro. A home within 400 m of a
            recent analysis uses that analysis’s amenities, transit, commute and schools,
            measured again from its own location, and doesn’t count. Fair-use ceilings apply
            to stop automated or shared use: 20 new analyses a day and 150 every 30 days;
            50 AI chat messages a day and 300 every 30 days; and a monthly number of live map
            searches in the chat, map videos, video exports and rewrites. Deleting an
            analysis doesn’t give back an allowance. The marketing kit, playbook, map video, rewrites, share links
            and lead capture are included with Pro only.
          </li>
          <li>
            <strong>Cancelling:</strong> you can cancel any time from the billing page. Your
            plan stays active until the end of the period you’ve paid for and then isn’t
            renewed.
          </li>
          <li>
            <strong>Refunds:</strong> payments aren’t refundable, including for partial
            billing periods or unused allowance, except where the law requires it or we
            decide otherwise.
          </li>
          <li>
            <strong>Price changes:</strong> we’ll tell you at least 30 days before a new price
            applies to your plan. It takes effect at your next renewal, and you can cancel
            before then.
          </li>
          <li>
            If a payment fails, we may limit paid features until it’s sorted out.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "ai-and-data",
    title: "AI content and data accuracy",
    body: (
      <>
        <p>
          <strong>Reports are for reference only.</strong> They combine public and licensed
          data (for example Google Maps Platform, Statistics Canada, police and provincial
          open data) with text written by AI. Data can be incomplete, out of date or wrong,
          and AI can make mistakes or state things that aren’t true. Each report lists its
          sources and dataset dates.
        </p>
        <p>
          The Service isn’t legal, financial, tax, appraisal, home inspection or other
          professional advice. Travel times, scores and calculator results are estimates.
          Before you or your clients rely on anything in a report, check important details,
          such as zoning, lot lines, school catchments, flood risk and taxes, with the
          relevant authority or professional.
        </p>
        <p>
          <strong>You’re responsible for what you publish.</strong> Review and edit listing
          copy, marketing and anything else you share before you use it, and make sure it’s
          accurate and meets the rules that apply to you, including your provincial real
          estate regulator’s advertising rules, your board and association rules, and human
          rights laws.
        </p>
      </>
    ),
  },
  {
    id: "your-content",
    title: "Your content",
    body: (
      <>
        <p>
          “Your content” means what you put into the Service (addresses, listing details,
          branding, logos, chat messages) and what the Service makes for you (reports, copy,
          PDFs and videos).
        </p>
        <ul>
          <li>
            You keep your rights in your content. You may use the reports, copy, PDFs and
            videos we make for you in your real estate business, including with clients.
          </li>
          <li>
            You give us permission to host, process and display your content only as needed
            to run, secure and improve the Service for you, including sending it to our
            service providers as described in our Privacy Policy.
          </li>
          <li>
            You confirm you have the right to use what you upload, such as logos, headshots
            and brokerage marks, and that it doesn’t break anyone else’s rights.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Share links",
    body: (
      <p>
        When you share a report, anyone with an “anyone with the link” link, or anyone on a
        restricted link’s list, can view the tabs you chose, including your branding. You
        decide who to share with, and you can stop sharing at any time, which turns the old
        link off.
      </p>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <>
        <p>Don’t use the Service to:</p>
        <ul>
          <li>break the law, or anyone’s privacy, intellectual property or other rights;</li>
          <li>
            discriminate against people based on protected grounds, for example by steering
            buyers or tenants;
          </li>
          <li>
            scrape, bulk download or resell the Service’s data, or build a competing database
            or product from it;
          </li>
          <li>
            get around plan limits, share accounts, or use automated tools to create reports
            or chat messages;
          </li>
          <li>
            probe, overload or interfere with the Service, or reverse engineer it except where
            the law allows;
          </li>
          <li>upload malware or content that is illegal, misleading or harmful.</li>
        </ul>
      </>
    ),
  },
  {
    id: "third-parties",
    title: "Third-party services and data",
    body: (
      <>
        <p>
          The Service relies on others, including Google Maps Platform, Stripe, Clerk and AI
          providers. Maps, places and routes are provided by Google; by using those
          features you also agree to the{" "}
          <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener noreferrer">
            Google Maps/Google Earth Additional Terms of Service
          </a>{" "}
          and{" "}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            Google Privacy Policy
          </a>
          .
        </p>
        <p>
          Open government data is used under its licences and credited in each report.
          We aren’t responsible for third-party services or data, and they may change or
          become unavailable.
        </p>
      </>
    ),
  },
  {
    id: "ours",
    title: "Our property",
    body: (
      <p>
        {site.name}, including its software, design, name and logo, belongs to us and our
        licensors. These terms give you a limited, non-transferable right to use the Service
        as they allow; they don’t transfer any ownership. If you send us feedback, we may use
        it without owing you anything.
      </p>
    ),
  },
  {
    id: "termination",
    title: "Suspension and closing your account",
    body: (
      <>
        <p>
          You can stop using the Service and ask us to close your account at any time. We may
          suspend or close an account that breaks these terms, puts the Service or others at
          risk, or that we must close by law. Where it’s reasonable, we’ll warn you first.
        </p>
        <p>
          When an account closes, access ends and your content is deleted as described in our{" "}
          <Link href="/privacy#retention">Privacy Policy</Link>, so download anything you want
          to keep. Sections that by their nature should continue (such as disclaimers, limits
          of liability and governing law) still apply.
        </p>
      </>
    ),
  },
  {
    id: "disclaimers",
    title: "Disclaimers",
    body: (
      <p>
        To the extent the law allows, the Service is provided “as is” and “as available”. We
        don’t promise it will be uninterrupted, error-free or that reports will be accurate,
        complete or fit for a particular purpose, and we disclaim all implied warranties and
        conditions, including of merchantability, fitness for a particular purpose and
        non-infringement.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Limitation of liability",
    body: (
      <>
        <p>
          To the extent the law allows, {site.name} isn’t liable for indirect, incidental,
          special, consequential or punitive damages, or for lost profits, revenue, sales,
          commissions, data or goodwill, arising from the Service or a report, even if we were
          told they were possible.
        </p>
        <p>
          Our total liability for all claims relating to the Service is limited to the greater
          of the amount you paid us in the 12 months before the claim arose and C$100.
        </p>
      </>
    ),
  },
  {
    id: "indemnity",
    title: "Indemnity",
    body: (
      <p>
        You’ll cover our reasonable losses and costs (including legal fees) from claims by
        others that arise from your content, what you publish using the Service, or your
        breach of these terms or the law.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing law",
    body: (
      <>
        <p>
          These terms are governed by the laws of {legal.province} and the federal laws of
          Canada that apply there. You and we agree to the exclusive jurisdiction of the
          courts of {legal.province} for any dispute about the Service or these terms.
        </p>
        <p>
          Nothing in these terms limits rights you have under consumer protection law that
          can’t be waived by contract.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        We may update these terms. We’ll change the date at the top and, for significant
        changes, tell you by email or in the app at least 30 days before they take effect.
        If you keep using the Service after that, the new terms apply; if you don’t agree,
        you can cancel.
      </p>
    ),
  },
  {
    id: "general",
    title: "General",
    body: (
      <ul>
        <li>
          These terms and the Privacy Policy are the whole agreement between you and us about
          the Service.
        </li>
        <li>
          If part of these terms can’t be enforced, the rest still applies. If we don’t enforce
          a term right away, we haven’t given up the right to.
        </li>
        <li>
          You can’t transfer these terms without our consent. We may transfer them if{" "}
          {site.name} is sold or merged.
        </li>
        <li>We aren’t responsible for delays or failures caused by events outside our control.</li>
      </ul>
    ),
  },
  {
    id: "contact",
    title: "Contact us",
    body: (
      <p>
        Questions about these terms? Email <ContactEmail />.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro={
        <p>
          Please read these terms before you use {site.name}. They cover your account, plans
          and billing, what you can expect from AI-generated reports, and your
          responsibilities when you use them.
        </p>
      }
      sections={sections}
    />
  );
}
