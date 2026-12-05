import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, LegalPage, type LegalSection } from "../components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service | The Kharagpur Wala",
  description: "The terms for using The Kharagpur Wala website and for booking Instagram promotions and brand collaborations.",
  alternates: { canonical: "https://thekharagpurwala.com/terms" },
};

const mail = <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>;

const sections: LegalSection[] = [
  {
    id: "about",
    title: "About these terms",
    body: (
      <>
        <p>
          These terms apply when you use this website or book a promotion or collaboration with{" "}
          <strong>The Kharagpur Wala</strong> (“we”, “us”), based in {CONTACT.place}. By using the website or booking
          with us, you agree to them.
        </p>
        <p>
          If you and we sign a separate written agreement or accept a quote for a campaign, that agreement takes priority
          over these terms where they differ.
        </p>
      </>
    ),
  },
  {
    id: "services",
    title: "Our services",
    body: (
      <p>
        We create and publish promotional content, mainly Instagram reels and stories, for businesses, institutions and
        events, and offer related services listed on the <Link href="/services">Services</Link> page. The exact
        deliverables, dates and price for each campaign are agreed with you before we start.
      </p>
    ),
  },
  {
    id: "prices",
    title: "Prices and quotes",
    body: (
      <>
        <p>
          Prices on the <Link href="/pricing">Pricing</Link> page are a guide and may change. The price you pay is the one
          in the quote or agreement we confirm with you.
        </p>
        <p>Unless the quote says otherwise, prices are in Indian Rupees.</p>
      </>
    ),
  },
  {
    id: "payment",
    title: "Booking, payment and cancellations",
    body: (
      <ul>
        <li>A campaign is booked once we confirm it in writing (including by email or WhatsApp) and receive any advance payment the quote asks for.</li>
        <li>Payment terms, cancellation and refund rules for each campaign are set out in its quote or agreement.</li>
        <li>If we cannot deliver what was agreed, we will offer to reschedule or refund the part not delivered.</li>
      </ul>
    ),
  },
  {
    id: "your-part",
    title: "What we need from you",
    body: (
      <ul>
        <li>Accurate information about your business, products, prices and offers.</li>
        <li>Access to your venue, product or team at the agreed shoot time.</li>
        <li>Permission for anything you ask us to feature, such as logos, music, photos or people.</li>
        <li>That your products, offers and claims are legal and genuine.</li>
      </ul>
    ),
  },
  {
    id: "content-rules",
    title: "Honest promotion and disclosure",
    body: (
      <>
        <p>
          We label paid promotions clearly (for example with Instagram’s “Paid partnership” label or #ad), as required by
          the Advertising Standards Council of India’s guidelines for influencers. We may refuse or remove content that is
          misleading, unsafe, illegal or harmful to our audience.
        </p>
        <p>We keep creative control over how content is filmed and presented, while following the brief you agree with us.</p>
      </>
    ),
  },
  {
    id: "results",
    title: "Results",
    body: (
      <p>
        We work to get your promotion seen, but views, reach, followers and sales depend on Instagram and on your
        audience, which we don’t control. Unless a quote says so in writing, we don’t guarantee specific numbers or sales.
        Statistics shown on this website and in client dashboards come from Instagram and may be delayed or change.
      </p>
    ),
  },
  {
    id: "content-ownership",
    title: "Who owns the content",
    body: (
      <>
        <p>
          We own the videos, photos and captions we create, and they stay on our Instagram account unless we agree
          otherwise. Once your campaign is paid for, you may share and repost them on your own channels, crediting
          @the_kharagpur_wala_.
        </p>
        <p>Using our content in paid ads or for longer than agreed needs our written permission.</p>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Client accounts",
    body: (
      <p>
        If we give you a client account, keep your password private and tell us if you think someone else has used it.
        We may suspend accounts that are misused.
      </p>
    ),
  },
  {
    id: "reviews",
    title: "Reviews",
    body: (
      <p>
        When you leave a review, you allow us to show it on this website and in our marketing, with the name and business
        you provided. We check reviews before publishing and may decline ones that are abusive or not about our work. You
        can ask us to remove your review at any time.
      </p>
    ),
  },
  {
    id: "website",
    title: "Using this website",
    body: (
      <>
        <p>
          The website’s text, design, blog articles and videos belong to us. You may share links and short quotes with
          credit, but not copy whole pages or articles.
        </p>
        <p>Please don’t try to break, overload or misuse the website or its forms.</p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Our responsibility",
    body: (
      <p>
        We are responsible for delivering what we agree with you, with reasonable skill and care. As far as the law
        allows, we are not responsible for indirect losses such as lost profits, and our total responsibility for a
        campaign is limited to the amount you paid for it. Nothing here limits rights you have under Indian consumer law.
      </p>
    ),
  },
  {
    id: "law",
    title: "Law and disputes",
    body: (
      <p>
        These terms are governed by the laws of India. We will always try to solve a problem by talking first. If we
        cannot, the courts of Paschim Medinipur, West Bengal will handle the dispute.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Changes and contact",
    body: (
      <p>
        We may update these terms and will change the “Last updated” date when we do. Questions? Email {mail} or call{" "}
        <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>.
      </p>
    ),
  },
];

export default function Page() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="6 December 2026"
      intro={
        <p>
          The rules for using this website and for working with us on a promotion. We have kept them short and in plain
          language.
        </p>
      }
      sections={sections}
      otherPage={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}
