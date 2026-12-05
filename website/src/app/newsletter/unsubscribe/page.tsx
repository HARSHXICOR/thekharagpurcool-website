import type { Metadata } from "next";
import { NewsletterAction } from "../../components/newsletter/NewsletterAction";

export const metadata: Metadata = {
  title: "Newsletter | The Kharagpur Wala",
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ token?: string | string[] }> };

export default async function Page({ searchParams }: PageProps) {
  const { token } = await searchParams;
  return <NewsletterAction kind="unsubscribe" token={typeof token === "string" ? token : null} />;
}
