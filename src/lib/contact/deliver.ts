import "server-only";
import { deliverEnquiry } from "@/lib/enquiries/store";
import type { ContactMessage } from "./schema";

/** Save a contact-form message and notify the team. Returns false when nothing could be delivered. */
export async function deliverContact(m: ContactMessage, ref: string): Promise<boolean> {
  const rows: [string, string][] = [
    ["Topic", m.topic],
    ["Name", m.name],
    ["Email", m.email],
    ["Phone / WhatsApp", m.phone ? `${m.cc} ${m.phone}` : "—"],
    ["Reply via", m.replyVia],
    ["Message", m.message],
  ];
  return deliverEnquiry(
    { ref, kind: "Contact", name: m.name, email: m.email, cc: m.cc, phone: m.phone, subject: m.topic, replyVia: m.replyVia, message: m.message },
    rows,
    {
      teamSubject: `New message ${ref} — ${m.topic}`,
      visitorSubject: `We've received your message (${ref}) — Greenway World Tours`,
      visitorLine: "Thanks for getting in touch. A member of our team will reply within 24 hours.",
    },
  );
}
