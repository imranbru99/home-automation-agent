import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "500", robots: { index: false, follow: false } };

export default function ServerErrorPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <p className="text-sm font-semibold uppercase tracking-widest text-muted">500</p>
      <h1 className="mt-2 font-serif text-4xl">The house desk hit an error.</h1>
      <p className="mt-4 text-muted">
        This is the designed stop for a failed render. If a live page throws, the same message appears from error.tsx with a retry button. There is no /500 route.
      </p>
      <Link href="/" className={`${buttonClass} mt-6`}>
        Home
      </Link>
    </div>
  );
}
