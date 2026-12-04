import type { Metadata } from "next";
import Link from "next/link";
import { canadaAlternates, legal, site } from "@/components/globals/homepage/content";
import { ContactEmail, LegalPage, type LegalSection } from "@/components/globals/legal/legal-page";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const description = `How ${site.name} collects, uses and protects personal information, and the choices you have.`;

export const metadata: Metadata = {
  title: "Privacy Policy",
  description,
  alternates: canadaAlternates("/privacy"),
  openGraph: { type: "website", siteName: site.name, locale: "en_CA", title: "Privacy Policy", description, url: "/privacy" },
};

// Keep in step with what the code actually does: providers come from
// package.json / env, cookies from src/proxy.ts and the client components.
const providers = [
  ["Clerk", "Sign-in, accounts and sessions", "United States"],
  ["Stripe", "Payments, subscriptions and invoices", "United States"],
  ["Vercel", "Hosting, file storage (logos, videos, voiceovers), privacy-friendly analytics", "United States"],
  ["Database host (PostgreSQL)", "Storing your account data, reports and settings", "United States"],
  ["Trigger.dev", "Running report steps, videos and AI chat in the background", "United States"],
  ["Google Maps Platform", "Address search, maps, places, routes, Street View, air quality", "United States"],
  ["Anthropic, OpenAI and Google (Gemini)", "Writing report text, listing copy, chat answers and video voiceovers", "United States"],
  ["Resend", "Sending emails: help requests, verification codes and report links", "United States"],
  ["Twilio", "Sending verification codes by text message", "United States"],
] as const;

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          {site.name} (“{site.name}”, “we”, “us”) is operated by {legal.operator} in{" "}
          {legal.province}, Canada. We make property reports, listing copy and related
          tools for real estate agents. We are responsible for the personal information we
          hold, and we follow Canada’s{" "}
          <em>Personal Information Protection and Electronic Documents Act</em> (PIPEDA).
        </p>
        <p>
          Questions, requests or complaints about privacy can go to <ContactEmail />.
        </p>
      </>
    ),
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    body: (
      <>
        <h3>Information you give us</h3>
        <ul>
          <li>
            <strong>Account details:</strong> your name, email address and profile photo,
            and the sign-in method you use (for example, Google).
          </li>
          <li>
            <strong>Agent branding</strong> (if you add it): your name, title, brokerage,
            phone number, email, website, and the logo or headshot you upload.
          </li>
          <li>
            <strong>Reports:</strong> the addresses you look up, any listing details you
            enter, names you give reports, and the reports, PDFs and videos we make for you.
          </li>
          <li>
            <strong>AI chat:</strong> the questions you ask about a report or comparison and
            the answers.
          </li>
          <li>
            <strong>Share links:</strong> your sharing settings and, for restricted links,
            the email addresses you allow.
          </li>
          <li>
            <strong>Messages to us:</strong> anything you send when you contact us.
          </li>
        </ul>

        <h3>Information collected when you use {site.name}</h3>
        <ul>
          <li>
            <strong>Billing records:</strong> Stripe collects and stores your card details;
            we never see or store your full card number. We keep your plan, subscription
            status, billing dates and purchase history.
          </li>
          <li>
            <strong>Usage counts:</strong> how many reports and chat messages you’ve used,
            to apply your plan’s monthly allowance.
          </li>
          <li>
            <strong>Analytics:</strong> page views and page speed, measured with Vercel Web
            Analytics and Speed Insights. They don’t use cookies or follow you across other
            websites.
          </li>
          <li>
            <strong>Technical data:</strong> like any website, our hosting provider handles
            your IP address, browser type and request details to deliver pages and keep the
            service secure.
          </li>
          <li>
            <strong>Your location</strong> (only if you allow it in your browser): used to
            suggest addresses near you in the address search. It is sent with that search
            and not saved to your account.
          </li>
        </ul>

        <h3>People who open a shared report</h3>
        <p>
          If an agent shares a report with a restricted link, you’ll be asked to sign in so
          we can check your verified email address against the agent’s list. We use a
          cookie to remember which share links you’ve opened (see{" "}
          <a href="#cookies">Cookies</a>).
        </p>
        <p>
          Some agents let you get the full report as a PDF. To get it, you give your name,
          email and phone number, agree that the agent may contact you about the property,
          and confirm your email or phone with a one-time code. We send those details to
          that agent (they can see them with the report, and we email them a copy), and
          keep them with that report, along with when you agreed, your IP address and
          browser, to prevent abuse. We don’t use them for anything else. To have them
          removed, ask the agent or contact us.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use",
    title: "How we use it",
    body: (
      <>
        <p>We use personal information to:</p>
        <ul>
          <li>create and run your account, and keep you signed in;</li>
          <li>build reports, listing copy, PDFs, videos and chat answers you ask for;</li>
          <li>put your branding on your PDFs and videos (Pro plan);</li>
          <li>show shared reports to the people you share them with;</li>
          <li>take payments, apply plan allowances and send receipts (through Stripe);</li>
          <li>answer your messages and provide support;</li>
          <li>keep the service secure, prevent abuse and fix problems;</li>
          <li>understand, in aggregate, which pages are used so we can improve them;</li>
          <li>meet our legal, tax and accounting obligations.</li>
        </ul>
        <p>
          We don’t sell personal information, and we don’t use it for advertising. If we
          want to use it for a new purpose, we’ll ask for your consent first unless the law
          allows otherwise.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "AI processing",
    body: (
      <>
        <p>
          Parts of every report, the listing copy, chat answers and video voiceovers are
          written by AI models from Anthropic, OpenAI and Google. To do that we send them
          what the task needs: the address, the report’s data, details you’ve entered and,
          for chat, your question and the conversation so far.
        </p>
        <p>
          We don’t send your payment details, and we avoid sending your account details. AI
          output can be wrong, so please check it before you rely on it or publish it (see
          our <Link href="/terms#ai-and-data">Terms</Link>).
        </p>
      </>
    ),
  },
  {
    id: "providers",
    title: "Service providers and where data is stored",
    body: (
      <>
        <p>
          We use these companies to run {site.name}. They process personal information only
          to provide their service to us, under contracts that require them to protect it.
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Provider</TableHead>
              <TableHead>What for</TableHead>
              <TableHead>Mainly in</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {providers.map(([name, purpose, where]) => (
              <TableRow key={name}>
                <TableCell className="font-medium whitespace-normal text-foreground">{name}</TableCell>
                <TableCell className="whitespace-normal">{purpose}</TableCell>
                <TableCell className="whitespace-normal">{where}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p>
          Because these providers are mostly outside Canada, your information may be stored
          and processed in other countries, mainly the United States, where courts and
          government authorities may be able to access it under local law.
        </p>
        <p>
          Maps, places and Street View come from Google Maps Platform. Your use of those
          features is also subject to Google’s{" "}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "When we share information",
    body: (
      <>
        <p>We share personal information only:</p>
        <ul>
          <li>with the service providers listed above;</li>
          <li>
            with the people you choose: anyone with an “anyone with the link” share link, or
            the people on a restricted link’s list, can see the shared report, including your
            branding;
          </li>
          <li>
            when the law requires it, or to protect the rights, safety or property of our
            users, the public or {site.name};
          </li>
          <li>
            if {site.name} is sold or merged, with the buyer, who must keep protecting it as
            this policy describes.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and local storage",
    body: (
      <>
        <p>
          We use only the cookies and browser storage the service needs. There are no
          advertising or cross-site tracking cookies.
        </p>
        <ul>
          <li>
            <strong>Sign-in</strong> (Clerk): keeps you signed in and protects your session.
          </li>
          <li>
            <strong>Share links:</strong> remembers which shared reports you’ve opened so
            their photos, maps and audio load. Lasts 30 days and grants no access by itself.
          </li>
          <li>
            <strong>Preferences:</strong> whether the sidebar is open and whether travel
            times show walking or driving. Last up to one year.
          </li>
          <li>
            <strong>Local storage</strong> (stays in your browser): calculator inputs you’ve
            typed, and whether we’ve already asked for your location.
          </li>
        </ul>
        <p>
          You can clear these in your browser settings. If you block sign-in cookies, you
          won’t be able to sign in.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <>
        <ul>
          <li>
            Account details, branding and reports: while your account is open. When you
            delete a report, its content, share link, video and voiceover files are
            deleted, along with any leads (details visitors gave to get its PDF). PDFs
            you download aren’t stored; the PDF visitors get from a share link is kept until
            the report changes or is deleted.
          </li>
          <li>
            Usage counts: we keep a small record (report ID and date) even after you delete a
            report, so the monthly allowance stays correct.
          </li>
          <li>
            Billing and purchase records: as long as tax and accounting law requires,
            generally six years in Canada.
          </li>
          <li>
            When you close your account, we delete or anonymize your information within 30
            days, apart from records we must keep by law.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "your-rights",
    title: "Your choices and rights",
    body: (
      <>
        <p>You can ask us to:</p>
        <ul>
          <li>give you access to the personal information we hold about you;</li>
          <li>correct information that’s wrong or incomplete;</li>
          <li>delete your account and information;</li>
          <li>withdraw consent, though some features may stop working as a result.</li>
        </ul>
        <p>
          You can update your profile and branding yourself in your account, and delete
          reports at any time. For anything else, email <ContactEmail />. We’ll reply within
          30 days and may need to confirm your identity first.
        </p>
        <p>
          If you’re not happy with our answer, you can complain to the{" "}
          <a href="https://www.priv.gc.ca" target="_blank" rel="noopener noreferrer">
            Office of the Privacy Commissioner of Canada
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        We protect your information with encryption in transit, access controls, private
        file storage and short-lived signed links to your files. Share links are long random
        codes that can be turned off at any time. No system is perfectly secure, so if we
        learn of a breach that creates a real risk of significant harm, we’ll tell you and
        the Privacy Commissioner as the law requires.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        {site.name} is a business tool for real estate professionals. It isn’t meant for
        anyone under 18, and we don’t knowingly collect information from children.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We’ll update this page when our practices change and change the date at the top. If
        a change is significant, we’ll tell you by email or in the app before it takes
        effect.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact us",
    body: (
      <p>
        Email <ContactEmail /> with any question about this policy or your information.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <p>
          This policy explains what personal information {site.name} collects, why, who we
          share it with and the choices you have. In short: we collect what we need to make
          your reports, we don’t sell it, and you can ask us to delete it.
        </p>
      }
      sections={sections}
    />
  );
}
