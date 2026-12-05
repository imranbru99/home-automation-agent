import type { Metadata } from "next";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/account";
import { SubmitButton } from "@/components/submit-button";
import { Banner, PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Alerts" };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const user = await requireUser();
  const rows = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 40 });
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <PageIntro eyebrow="Alerts" title="Scene results for you." lede="Alerts are skipped when your settings turn them off. Managers can still write one by hand." />
      <Banner notice={query.notice} />
      {rows.some((row) => !row.read) ? (
        <form action={markAllNotificationsRead}>
          <SubmitButton className={buttonSecondaryClass}>Mark all read</SubmitButton>
        </form>
      ) : null}
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="panel space-y-2 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{row.title}</h2>
              <span className="text-muted">{formatWhen(row.createdAt)}{row.read ? " · read" : ""}</span>
            </div>
            <p className="leading-relaxed">{row.body}</p>
            {row.read ? null : (
              <form action={markNotificationRead}>
                <input type="hidden" name="id" value={row.id} />
                <SubmitButton className={buttonClass}>Mark read</SubmitButton>
              </form>
            )}
          </li>
        ))}
        {rows.length === 0 ? <li className="text-sm text-muted">No alerts yet.</li> : null}
      </ul>
    </div>
  );
}
