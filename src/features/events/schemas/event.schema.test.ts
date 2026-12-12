import { describe, expect, it } from "vitest";
import { createEventSchema } from "./event.schema";

const validEvent = {
  title: "Community concert",
  category: "Live music",
  startsAt: new Date().toISOString().slice(0, 10),
  startTime: "18:30",
  venue: "The Grand Hall",
  neighborhood: "Downtown",
  city: "New York",
  price: "25",
  remainingTickets: "100",
  image: "https://example.com/event.jpg",
  description:
    "An evening of live music, local artists, and community connection.",
};

describe("createEventSchema", () => {
  it("accepts a complete event and parses numeric form values", () => {
    expect(createEventSchema.parse(validEvent)).toMatchObject({
      category: "Live music",
      price: 25,
      remainingTickets: 100,
    });
  });

  it("rejects past dates, insecure image URLs, and invalid ticket inventory", () => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        startsAt: "2000-01-01",
        image: "http://example.com/event.jpg",
        remainingTickets: "0",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown categories and descriptions that are too short", () => {
    expect(
      createEventSchema.safeParse({
        ...validEvent,
        category: "Other",
        description: "Short.",
      }).success,
    ).toBe(false);
  });
});
