import { createNotificationAction, deleteNotificationAction, markNotificationAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, CheckboxField, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function NotificationsAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("notifications.manage");
  const [rows, users] = await Promise.all([
    prisma.notification.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.user.findMany({ orderBy: { email: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Notifications" title="Desk alerts" lede="Scene jobs notify the person who queued them when their alert preference is on. This form writes an alert even if that preference is off." />
      <Banner notice={query.notice} error={query.error} />
      <form action={createNotificationAction} className="panel grid gap-3 p-4">
        <SelectField label="Person" name="userId" required defaultValue={users[0]?.id}>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({user.email})
            </option>
          ))}
        </SelectField>
        <Field label="Title" name="title" required />
        <TextArea label="Body" name="body" required rows={3} />
        <SubmitButton className={buttonClass}>Send alert</SubmitButton>
      </form>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="panel space-y-2 p-4 text-sm">
            <p className="text-muted">
              {row.user.email} · {formatWhen(row.createdAt)}
            </p>
            <h2 className="font-semibold">{row.title}</h2>
            <p>{row.body}</p>
            <form action={markNotificationAction} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="id" value={row.id} />
              <CheckboxField label="Read" name="read" id={`${row.id}-read`} defaultChecked={row.read} />
              <SubmitButton className={buttonClass}>Update</SubmitButton>
            </form>
            <DeleteForm action={deleteNotificationAction} id={row.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
