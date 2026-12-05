"use server";

import { writeAudit } from "@/lib/audit";
import { emailOk, field } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { fail, done } from "@/lib/redirects";

export async function sendContact(formData: FormData) {
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const subject = field(formData, "subject");
  const message = field(formData, "message");
  if (name.length < 2 || !emailOk(email) || subject.length < 3 || message.length < 12) {
    fail("/contact", "Add your name, a real email, a subject, and a message of at least 12 characters.");
  }
  const row = await prisma.contactMessage.create({
    data: { name, email, subject, message, status: "new" },
  });
  await writeAudit({ action: "contact.create", entity: "ContactMessage", entityId: row.id, meta: subject });
  done("/contact", "Message received. A house manager reads the contact desk.");
}
