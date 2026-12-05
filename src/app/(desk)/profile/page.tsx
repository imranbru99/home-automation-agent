import type { Metadata } from "next";
import { updatePassword, updateProfile } from "@/app/actions/account";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { requireUser } from "@/lib/guards";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  const user = await requireUser();
  return (
    <div className="mx-auto w-full max-w-xl space-y-6 px-4 py-8">
      <PageIntro eyebrow="Profile" title={user.name} lede={`${user.email} · ${user.role.name}`} />
      <Banner notice={query.notice} error={query.error} />
      <form action={updateProfile} className="panel space-y-4 p-5">
        <Field label="Name" name="name" required defaultValue={user.name} />
        <Field label="Title" name="title" defaultValue={user.title} />
        <TextArea label="Bio" name="bio" defaultValue={user.bio} rows={4} />
        <SubmitButton className={buttonClass}>Save profile</SubmitButton>
      </form>
      <form action={updatePassword} className="panel space-y-4 p-5">
        <h2 className="font-serif text-2xl">Password</h2>
        <Field label="Current password" name="current" type="password" required autoComplete="current-password" />
        <Field label="New password" name="next" type="password" required minLength={8} autoComplete="new-password" />
        <Field label="Confirm new password" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
        <SubmitButton className={buttonClass}>Update password</SubmitButton>
      </form>
    </div>
  );
}
