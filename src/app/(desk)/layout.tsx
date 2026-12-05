import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const links = [
  ["/dashboard", "Overview"],
  ["/rooms", "Rooms"],
  ["/devices", "Devices"],
  ["/scenes", "Scenes"],
  ["/runs", "Runs"],
  ["/rules", "Rules"],
  ["/notifications", "Alerts"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
] as const;

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unread = await prisma.notification.count({ where: { userId: user.id, read: false } });
  return (
    <div>
      <div className="border-b border-line">
        <nav className="mx-auto flex w-full max-w-6xl gap-4 overflow-x-auto px-4 py-3 text-sm" aria-label="Desk">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap font-semibold">
              {label}
              {href === "/notifications" && unread > 0 ? ` (${unread})` : ""}
            </Link>
          ))}
          <span className="ml-auto whitespace-nowrap text-muted">{user.role.name}</span>
        </nav>
      </div>
      {children}
    </div>
  );
}
