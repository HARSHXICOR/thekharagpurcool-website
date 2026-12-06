import type { Metadata } from "next";
import { CONTACT, LegalPage, type LegalSection } from "../components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy | The Kharagpur Wala",
  description: "What personal information The Kharagpur Wala collects on this website, why, who we share it with, and how to get it changed or deleted.",
  alternates: { canonical: "https://thekharagpurwala.com/privacy" },
};

const mail = <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>;

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          This website is run by <strong>The Kharagpur Wala</strong>, a creator and Instagram promotion business based in{" "}
          {CONTACT.place}. In this policy, “we”, “us” and “our” mean The Kharagpur Wala.
        </p>
        <p>
          For anything about your personal data, email {mail} or call{" "}
          <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>.
        </p>
      </>
    ),
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    body: (
      <>
        <p>We only collect what you give us, plus the minimum needed to run the website:</p>
        <ul>
          <li>
            <strong>Contact and collaboration form:</strong> your name, email, phone or WhatsApp number, business name,
            Instagram handle, the service and budget range you pick, and your message.
          </li>
          <li>
            <strong>Blog newsletter:</strong> your email address, when you signed up and whether you confirmed it.
          </li>
          <li>
            <strong>Client accounts:</strong> your name, email, phone number (optional), organisation, and your password,
            which we store only in a scrambled (hashed) form that we cannot read.
          </li>
          <li>
            <strong>Sign in with Google:</strong> if you choose it, Google shares your name, email address, profile
            picture and a Google account ID with us. We use them only to create and sign in to your account. We do not
            get your Google password or any other Google data.
          </li>
          <li>
            <strong>Reviews:</strong> the star rating, comment and role you write, along with your name and business.
          </li>
          <li>
            <strong>Technical data:</strong> like every website, our servers see your IP address and browser details
            when you visit. We use them only to keep the site working and to stop spam and abuse.
          </li>
        </ul>
        <p>We do not collect payment card details on this website.</p>
      </>
    ),
  },
  {
    id: "how-we-use",
    title: "How we use it",
    body: (
      <ul>
        <li>To reply to your enquiry and plan, quote for and deliver a collaboration.</li>
        <li>To send blog newsletter emails, only after you confirm your subscription.</li>
        <li>To let clients log in and see their campaign results.</li>
        <li>To show approved client reviews on our website, with the name and business you provided.</li>
        <li>To keep the website secure and prevent spam.</li>
      </ul>
    ),
  },
  {
    id: "consent",
    title: "Your consent",
    body: (
      <p>
        We use your information because you choose to give it to us for the purposes above. You can withdraw that consent
        at any time, for example by unsubscribing from emails, asking us to delete your enquiry, or closing your account,
        as explained below. Withdrawing does not affect anything we did before you asked.
      </p>
    ),
  },
  {
    id: "sharing",
    title: "Who we share it with",
    body: (
      <>
        <p>
          <strong>We do not sell your personal information</strong>, and we don’t share it with advertisers. We use a few
          service providers who handle data on our behalf:
        </p>
        <ul>
          <li>
            <strong>Resend</strong>, to send emails such as enquiry replies and newsletter emails.
          </li>
          <li>
            <strong>Our website and database hosting providers</strong>, which store the site and its data.
          </li>
          <li>
            <strong>Google</strong>: if you use Sign in with Google, Google confirms who you are and shares the details
            listed above. Google&apos;s own privacy policy applies to your Google account.
          </li>
          <li>
            <strong>Meta (Instagram and Facebook)</strong>: we use Meta’s tools to show statistics and posts from our own
            Instagram account. Instagram images on this site load from Meta’s servers, so Meta may see your IP address
            when they load.
          </li>
          <li>
            <strong>WhatsApp</strong>: if you tap a WhatsApp button, you continue in WhatsApp under its own privacy policy.
          </li>
        </ul>
        <p>
          Some of these providers may store data outside India. We may also share information if the law requires it.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: (
      <>
        <p>
          We use one essential cookie, <strong>refreshToken</strong>, which keeps clients and admins logged in for up to 30
          days. It is only set when you log in.
        </p>
        <p>We do not use advertising cookies, tracking pixels or third-party analytics.</p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <ul>
        <li>Enquiries: for as long as needed to handle your request and any collaboration that follows, then deleted on request.</li>
        <li>Newsletter: until you unsubscribe or ask us to delete your address.</li>
        <li>Client accounts and reviews: while your account is active, or until you ask us to remove them.</li>
        <li>
          Connected Instagram accounts and Facebook Pages: while they stay connected. Removing our app from Instagram or
          Facebook deletes this data automatically. See <a href="/data-deletion">Data Deletion</a>.
        </li>
      </ul>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights",
    body: (
      <>
        <p>Under India’s Digital Personal Data Protection Act, 2023, you can ask us to:</p>
        <ul>
          <li>tell you what personal data we hold about you and how we use it;</li>
          <li>correct or update it;</li>
          <li>delete it;</li>
          <li>stop sending you emails (every newsletter email also has an unsubscribe link).</li>
        </ul>
        <p>
          Email {mail} from the address you used with us. We will reply within 30 days. If you are not satisfied with our
          reply, you can complain to the Data Protection Board of India.
        </p>
        <p>
          To delete data from a connected Instagram account or Facebook Page, or to check on a deletion request, see our{" "}
          <a href="/data-deletion">Data Deletion</a> page.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        We protect your data with HTTPS encryption, hashed passwords and access limited to people who need it. No website
        is completely secure, so please don’t send sensitive information such as bank details through our forms.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        Our services are for businesses and adults. We don’t knowingly collect personal data from anyone under 18. If you
        think a child has given us their details, email {mail} and we will delete them.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        If we change this policy, we will update it here and change the “Last updated” date. For important changes we
        will also tell newsletter subscribers by email.
      </p>
    ),
  },
];

export default function Page() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="6 December 2026"
      intro={
        <p>
          This page explains, in plain language, what personal information we collect on this website, why we collect
          it, and what you can ask us to do with it.
        </p>
      }
      sections={sections}
      otherPage={{ href: "/terms", label: "Terms of Service" }}
    />
  );
}
