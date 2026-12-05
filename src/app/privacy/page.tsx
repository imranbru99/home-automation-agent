import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = { title: "Privacy", description: "What Latchwell stores about a household." };

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro eyebrow="Privacy" title="The house record stays in SQLite." lede="Latchwell does not send device state to a vendor." />
      <div className="prose-desk">
        <p>
          Accounts store a name, email, password hash, title, short bio, alert preference, role, and optional household. Passwords are hashed with bcrypt. The session is an httpOnly cookie signed with AUTH_SECRET. It is not readable by page scripts.
        </p>
        <p>
          Device state, scene targets, scene runs, notifications, audit rows, contact messages, and blog posts live in the local database file. Scene runs include the decision note, which can name a lock and a rule.
        </p>
        <p>
          Contact messages are visible to house managers and admins. There is no analytics beacon and no payment processor. Seeded logins are for evaluation and should be replaced before a shared deployment.
        </p>
      </div>
    </div>
  );
}
