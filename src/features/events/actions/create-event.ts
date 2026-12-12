"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/features/auth/lib/auth-session";
import {
  createEventSchema,
  type CreateEventInput,
} from "../schemas/event.schema";
import { invalidateEventCache } from "@/features/events/data/event-queries";
import { prisma } from "@/lib/prisma";

export interface CreateEventState {
  message?: string;
  fieldErrors?: Partial<Record<keyof CreateEventInput, string[]>>;
}

const eventFormFields = [
  "title",
  "category",
  "startsAt",
  "startTime",
  "venue",
  "neighborhood",
  "city",
  "price",
  "remainingTickets",
  "image",
  "description",
] as const;

function toSlug(title: string): string {
  const titleSlug =
    title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70) || "event";

  return `${titleSlug}-${randomUUID()}`;
}

function formatStartTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 || 12;

  return `${displayHour}:${String(minutes).padStart(2, "0")} ${period}`;
}

export async function createEvent(
  _previousState: CreateEventState,
  formData: FormData,
): Promise<CreateEventState> {
  const user = await requireUser();
  const parsed = createEventSchema.safeParse(
    Object.fromEntries(
      eventFormFields.map((field) => [field, formData.get(field)]),
    ),
  );

  if (!parsed.success) {
    return {
      message: "Review the highlighted details and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const input = parsed.data;
  let event: { slug: string };

  try {
    event = await prisma.$transaction(async (transaction) => {
      const createdEvent = await transaction.event.create({
        data: {
          slug: toSlug(input.title),
          title: input.title,
          category: input.category,
          startsAt: new Date(`${input.startsAt}T00:00:00.000Z`),
          startTime: formatStartTime(input.startTime),
          venue: input.venue,
          neighborhood: input.neighborhood,
          city: input.city,
          price: input.price,
          remainingTickets: input.remainingTickets,
          badge: input.price === 0 ? "Free entry" : "Just added",
          image: input.image,
          description: input.description,
          organizer: user.name,
          organizerId: user.id,
          featured: false,
        },
        select: { slug: true },
      });

      if (user.role === "attendee") {
        await transaction.user.update({
          where: { id: user.id },
          data: { role: "organizer" },
        });
      }

      return createdEvent;
    });
  } catch (error) {
    console.error("Failed to create an event.", error);
    return {
      message: "We couldn't save your event right now. Please try again.",
    };
  }

  await invalidateEventCache();
  revalidatePath("/events");
  revalidatePath("/");
  revalidatePath("/account");
  revalidatePath("/organize/dashboard");
  redirect(`/events/${event.slug}`);
}
