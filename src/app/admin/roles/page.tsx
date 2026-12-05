import { updateRoleAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/submit-button";
import { Banner, PageIntro, TextArea } from "@/components/ui";
import { requireAdmin } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requireAdmin();
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      include: { permissions: true, _count: { select: { users: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.permission.findMany({ orderBy: { code: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Roles"
        title="Permission sets"
        lede="Staff cannot open this page. Unchecking users.delete or roles.manage on STAFF is how the database keeps those powers with ADMIN. The server also refuses user deletes unless the signed-in role name is ADMIN."
      />
      <Banner notice={query.notice} error={query.error} />
      <ul className="space-y-4">
        {roles.map((role) => {
          const selected = new Set(role.permissions.map((link) => link.permissionId));
          return (
            <li key={role.id} className="panel space-y-3 p-4">
              <p className="text-sm text-muted">
                {role.name} · {role._count.users} accounts
              </p>
              <form action={updateRoleAction} className="space-y-3">
                <input type="hidden" name="id" value={role.id} />
                <TextArea label="Description" name="description" id={`${role.id}-desc`} required defaultValue={role.description} rows={3} />
                <fieldset>
                  <legend className="text-sm font-medium">Permissions</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {permissions.map((permission) => (
                      <label key={permission.id} className="flex items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          name="permissionId"
                          value={permission.id}
                          defaultChecked={selected.has(permission.id)}
                        />
                        <span>
                          <span className="font-mono text-xs">{permission.code}</span>
                          <span className="block text-muted">{permission.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <SubmitButton className={buttonClass}>Save role</SubmitButton>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
