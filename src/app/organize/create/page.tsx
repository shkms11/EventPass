import type { Metadata } from "next";
import { requireUser } from "@/features/auth/lib/auth-session";
import { CreateEventForm } from "@/features/events/components/create-event-form";

export const metadata: Metadata = {
  title: "Create an event",
  description: "Add and publish an event on EventPass.",
};

export default async function CreateEventPage() {
  const user = await requireUser();
  return <CreateEventForm willBecomeOrganizer={user.role === "attendee"} />;
}
