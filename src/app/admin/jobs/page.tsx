import { createJobAction, deleteJobAction, processJobsAction, retryJobAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, PageIntro, SelectField } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  await requirePermission("jobs.manage");
  const [jobs, scenes] = await Promise.all([
    prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.scene.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, mode: true } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Jobs"
        title="SCENE_RUN queue"
        lede="Process pending rows here, or run npm run jobs from the project folder. Retry runs that job immediately and writes another scene decision."
      />
      <Banner notice={query.notice} error={query.error} />
      <form action={processJobsAction}>
        <SubmitButton className={buttonClass} pendingLabel="Processing">
          Process pending jobs
        </SubmitButton>
      </form>
      <form action={createJobAction} className="panel flex flex-wrap items-end gap-3 p-4">
        <SelectField label="Scene" name="sceneId" required>
          {scenes.map((scene) => (
            <option key={scene.id} value={scene.id}>
              {scene.name} ({scene.mode})
            </option>
          ))}
        </SelectField>
        <SubmitButton className={buttonSecondaryClass}>Enqueue SCENE_RUN</SubmitButton>
      </form>
      <ul className="space-y-3">
        {jobs.map((job) => (
          <li key={job.id} className="panel space-y-2 p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge value={job.status} />
              <span className="font-mono text-xs">{job.type}</span>
              <span className="text-muted">
                {formatWhen(job.createdAt)} · attempts {job.attempts}
              </span>
            </div>
            <p className="break-all font-mono text-xs">{job.payload}</p>
            {job.lastError ? <p className="text-bad">{job.lastError}</p> : null}
            <div className="flex flex-wrap items-center gap-3">
              <form action={retryJobAction}>
                <input type="hidden" name="id" value={job.id} />
                <SubmitButton className={buttonSecondaryClass} pendingLabel="Retrying">
                  Retry
                </SubmitButton>
              </form>
              <DeleteForm action={deleteJobAction} id={job.id} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
