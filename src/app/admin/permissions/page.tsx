import { deletePermissionAction, savePermissionAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { canEditRoles, requireStaff } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function PermissionsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  const actor = await requireStaff();
  const admin = canEditRoles(actor);
  const permissions = await prisma.permission.findMany({
    include: { roles: { include: { role: true } } },
    orderBy: { code: "asc" },
  });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Permissions" title="Catalog" lede="Codes are stored on Permission rows and granted through RolePermission. Staff can read this list. Only an admin can add or remove a code." />
      <Banner notice={query.notice} error={query.error} />
      {admin ? (
        <form action={savePermissionAction} className="panel grid gap-3 p-4">
          <Field label="Code" name="code" required hint="Example: scenes.run" />
          <TextArea label="Description" name="description" required rows={3} />
          <SubmitButton className={buttonClass}>Add permission</SubmitButton>
        </form>
      ) : null}
      <ul className="space-y-3">
        {permissions.map((permission) => (
          <li key={permission.id} className="panel space-y-3 p-4 text-sm">
            <p className="font-mono text-xs">{permission.code}</p>
            {admin ? (
              <form action={savePermissionAction} className="space-y-3">
                <input type="hidden" name="id" value={permission.id} />
                <input type="hidden" name="code" value={permission.code} />
                <TextArea label="Description" name="description" id={`${permission.id}-desc`} required defaultValue={permission.description} rows={2} />
                <SubmitButton className={buttonClass}>Save description</SubmitButton>
              </form>
            ) : (
              <p>{permission.description}</p>
            )}
            <p className="text-muted">Roles: {permission.roles.map((link) => link.role.name).join(", ") || "none"}</p>
            {admin && permission.roles.length === 0 ? <DeleteForm action={deletePermissionAction} id={permission.id} /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
