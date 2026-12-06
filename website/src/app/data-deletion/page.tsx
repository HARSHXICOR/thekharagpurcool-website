import type { Metadata } from "next";
import { CONTACT, LegalPage, type LegalSection } from "../components/legal/LegalPage";
import { DeletionStatusChecker } from "../components/legal/DeletionStatusChecker";

export const metadata: Metadata = {
  title: "Data Deletion | The Kharagpur Wala",
  description:
    "How to delete the data The Kharagpur Wala holds about you, including data from Instagram and Facebook, and how to check on a deletion request.",
  alternates: { canonical: "https://thekharagpurwala.com/data-deletion" },
};

const mail = <a href={`mailto:${CONTACT.email}?subject=Data%20deletion%20request`}>{CONTACT.email}</a>;

const sections: LegalSection[] = [
  {
    id: "what-we-hold",
    title: "What data this covers",
    body: (
      <>
        <p>If you connected an Instagram account or a Facebook Page to our website, we hold:</p>
        <ul>
          <li>
            <strong>Instagram profile:</strong> username, name, bio, website, profile picture, and follower, following and
            post counts.
          </li>
          <li>
            <strong>Posts and reels:</strong> captions, links, and their statistics such as views, reach, likes, comments
            and saves.
          </li>
          <li>
            <strong>Audience statistics:</strong> follower totals over time, and age, gender, country and city breakdowns.
            These are totals; they do not identify individual followers.
          </li>
          <li>
            <strong>Access tokens</strong> that let us read these statistics, stored encrypted.
          </li>
          <li>
            <strong>Facebook Page:</strong> the Page name and ID, its access token (encrypted) and its view counts.
          </li>
        </ul>
        <p>
          Other data, such as your client account, Google sign-in details, enquiries, newsletter address and reviews, is
          described in our <a href="/privacy">Privacy Policy</a>. You can ask us to delete that too, by email.
        </p>
      </>
    ),
  },
  {
    id: "remove-app",
    title: "Delete your Instagram or Facebook data",
    body: (
      <>
        <p>Remove our app from your account. We delete your data automatically as soon as Meta tells us.</p>
        <ul>
          <li>
            <strong>Instagram:</strong> open Instagram, go to <em>Settings</em>, then <em>Website permissions</em>, then{" "}
            <em>Apps and websites</em>. Choose <strong>The Kharagpur Wala</strong> and tap <em>Remove</em>.
          </li>
          <li>
            <strong>Facebook:</strong> open <em>Settings &amp; privacy</em>, then <em>Settings</em>, then{" "}
            <em>Apps and websites</em>. Choose <strong>The Kharagpur Wala</strong> and tap <em>Remove</em>. If you are
            asked, also choose to delete your data.
          </li>
        </ul>
        <p>
          Removing the Instagram app deletes your Instagram profile, posts, statistics and tokens. Removing the Facebook app
          deletes your Facebook Page details, token and view counts. Meta then shows you a confirmation code, which you
          can check below.
        </p>
      </>
    ),
  },
  {
    id: "by-email",
    title: "Delete your data by email",
    body: (
      <>
        <p>
          You can also email {mail} with the subject “Data deletion request”. Send it from the email address you used
          with us, and tell us your Instagram username if your request is about Instagram data.
        </p>
        <p>We will delete your data and reply to confirm within 30 days.</p>
      </>
    ),
  },
  {
    id: "what-we-keep",
    title: "What we keep after deletion",
    body: (
      <p>
        We keep only a record that a request was made: its confirmation code, the date, whether it came from Instagram or
        Facebook, and the ID number Meta gave us for your account. This lets us show you the request was completed, and
        it contains nothing else about you.
      </p>
    ),
  },
  {
    id: "check-status",
    title: "Check a deletion request",
    body: (
      <>
        <p>Enter the confirmation code you received from Meta or from us.</p>
        <DeletionStatusChecker />
      </>
    ),
  },
];

export default function Page() {
  return (
    <LegalPage
      title="Data Deletion"
      updated="6 December 2026"
      intro={
        <p>
          You can ask us to delete the data we hold about you at any time. This page explains what we hold, how to delete
          it, and how to check on a request.
        </p>
      }
      sections={sections}
      otherPage={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}
