import { z } from "zod";
import { EVENT_CATEGORIES } from "../data/events";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createEventSchema = z
  .object({
    title: z.string().trim().min(3, "Use at least 3 characters.").max(100),
    category: z.enum(EVENT_CATEGORIES),
    startsAt: z
      .string()
      .regex(datePattern, "Choose a valid event date.")
      .refine((value) => {
        const date = new Date(`${value}T00:00:00.000Z`);
        return (
          !Number.isNaN(date.getTime()) &&
          date.toISOString().slice(0, 10) === value &&
          value >= new Date().toISOString().slice(0, 10)
        );
      }, "Choose today or a future date."),
    startTime: z.string().regex(timePattern, "Choose a valid start time."),
    venue: z.string().trim().min(2, "Enter a venue.").max(120),
    neighborhood: z.string().trim().min(2, "Enter a neighborhood or district.").max(100),
    city: z.string().trim().min(2, "Enter a city.").max(100),
    price: z.coerce.number().int().min(0).max(100_000),
    remainingTickets: z.coerce.number().int().min(1).max(100_000),
    image: z
      .url("Enter a valid HTTPS image URL.")
      .max(2_048, "Keep the image URL under 2,048 characters.")
      .refine(
        (value) => new URL(value).protocol === "https:",
        "Use a secure HTTPS image URL.",
      ),
    description: z
      .string()
      .trim()
      .min(30, "Add at least 30 characters so guests know what to expect.")
      .max(5_000, "Keep the description under 5,000 characters."),
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
