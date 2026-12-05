import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export const metadata: Metadata = { title: "403", robots: { index: false, follow: false } };

export default function ForbiddenPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <p className="text-sm font-semibold uppercase tracking-widest text-muted">403</p>
      <h1 className="mt-2 font-serif text-4xl">You do not have access to that desk.</h1>
      <p className="mt-4 text-muted">
        Residents stay on the household desk. House managers cannot edit roles or delete users. Admins can.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/dashboard" className={buttonClass}>
          Your desk
        </Link>
        <Link href="/" className={buttonSecondaryClass}>
          Home
        </Link>
      </div>
    </div>
  );
}
