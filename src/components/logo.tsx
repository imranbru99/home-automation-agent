import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden="true">
        <rect width="64" height="64" rx="4" fill="currentColor" />
        <path d="M14 34V22h8v4h16v-4h8v12h-4v14H18V34h-4z" fill="var(--background)" />
        <path d="M30 40h8v10h-8z" fill="var(--accent)" />
      </svg>
      <span>Latchwell</span>
    </Link>
  );
}
