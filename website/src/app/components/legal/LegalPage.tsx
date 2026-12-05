import type { ReactNode } from "react";
import Link from "next/link";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Shared layout for the Privacy Policy and Terms: title, contents list, numbered sections. */
export function LegalPage({
  title,
  intro,
  updated,
  sections,
  otherPage,
}: {
  title: string;
  intro: ReactNode;
  updated: string;
  sections: LegalSection[];
  otherPage: { href: string; label: string };
}) {
  return (
    <div className="min-h-screen pt-32 pb-24">
      <div className="container mx-auto px-4 max-w-3xl">
        <header className="mb-10">
          <p className="text-sm text-gray-500 mb-3">Last updated {updated}</p>
          <h1 className="text-4xl md:text-5xl mb-5">{title}</h1>
          <div className="text-lg text-gray-300 leading-relaxed space-y-4">{intro}</div>
        </header>

        <nav aria-label="On this page" className="glass rounded-2xl p-6 mb-12">
          <h2 className="text-sm uppercase tracking-wider text-gray-400 mb-3">On this page</h2>
          <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1 list-decimal list-inside text-gray-300">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="inline-block py-1.5 hover:text-white underline-offset-4 hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-12">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-28">
              <h2 id={`${s.id}-h`} className="text-2xl md:text-3xl mb-4">
                <span className="text-gray-500 mr-2 tabular-nums">{i + 1}.</span>
                {s.title}
              </h2>
              <div className="legal-body space-y-4 text-gray-300 leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_strong]:text-white [&_a]:text-purple-300 [&_a]:underline [&_a]:underline-offset-4">
                {s.body}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-16 pt-8 border-t border-white/10 text-gray-400">
          See also our{" "}
          <Link href={otherPage.href} className="text-purple-300 underline underline-offset-4">
            {otherPage.label}
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

export const CONTACT = {
  email: "promotionthekharagpurwala@gmail.com",
  phone: "+91 92390 63990",
  phoneHref: "tel:+919239063990",
  place: "Paschim Midnapore, West Bengal, India",
};
