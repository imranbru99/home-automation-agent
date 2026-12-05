import { deleteMediaAction, saveMediaAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro } from "@/components/ui";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("content.manage");
  const assets = await prisma.mediaAsset.findMany({ orderBy: { filename: "asc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Media" title="Drawings on this site" lede="Records point at files under /media. Deleting a record does not delete the SVG." />
      <Banner notice={query.notice} error={query.error} />
      <form action={saveMediaAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Filename" name="filename" required />
        <Field label="MIME type" name="mimeType" defaultValue="image/svg+xml" />
        <Field label="URL" name="url" required hint="Starts with /" />
        <Field label="Alt text" name="alt" required />
        <div className="md:col-span-2">
          <SubmitButton className={buttonClass}>Add record</SubmitButton>
        </div>
      </form>
      <ul className="space-y-4">
        {assets.map((asset) => (
          <li key={asset.id} className="panel space-y-3 p-4">
            <img src={asset.url} alt={asset.alt} className="h-24 w-full border border-line object-contain bg-background" />
            <form action={saveMediaAction} className="grid gap-3 md:grid-cols-2">
              <input type="hidden" name="id" value={asset.id} />
              <Field label="Filename" name="filename" id={`${asset.id}-file`} required defaultValue={asset.filename} />
              <Field label="MIME type" name="mimeType" id={`${asset.id}-mime`} defaultValue={asset.mimeType} />
              <Field label="URL" name="url" id={`${asset.id}-url`} required defaultValue={asset.url} />
              <Field label="Alt text" name="alt" id={`${asset.id}-alt`} required defaultValue={asset.alt} />
              <div className="md:col-span-2">
                <SubmitButton className={buttonClass}>Save record</SubmitButton>
              </div>
            </form>
            <DeleteForm action={deleteMediaAction} id={asset.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
