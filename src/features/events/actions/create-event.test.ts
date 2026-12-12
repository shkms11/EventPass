import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  updateRole: vi.fn(),
  transaction: vi.fn(),
  requireUser: vi.fn(),
  invalidateEventCache: vi.fn(),
  revalidatePath: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

vi.mock("@/features/auth/lib/auth-session", () => ({
  requireUser: mocks.requireUser,
}));
vi.mock("@/features/events/data/event-queries", () => ({
  invalidateEventCache: mocks.invalidateEventCache,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
    event: {
      create: mocks.create,
    },
    user: {
      update: mocks.updateRole,
    },
  },
}));
vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));
vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

import { createEvent } from "./create-event";

function validFormData(): FormData {
  const formData = new FormData();
  const fields = {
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

  for (const [key, value] of Object.entries(fields)) {
    formData.set(key, value);
  }

  return formData;
}

describe("createEvent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({
      id: "organizer-123",
      name: "Alex Organizer",
      role: "attendee",
    });
    mocks.create.mockResolvedValue({ slug: "community-concert-unique-id" });
    mocks.updateRole.mockResolvedValue({ role: "organizer" });
    mocks.transaction.mockImplementation(
      async (
        callback: (transaction: {
          event: { create: typeof mocks.create };
          user: { update: typeof mocks.updateRole };
        }) => Promise<unknown>,
      ) =>
        callback({
          event: { create: mocks.create },
          user: { update: mocks.updateRole },
        }),
    );
    mocks.invalidateEventCache.mockResolvedValue(undefined);
  });

  it("creates an owned event and redirects to its public listing", async () => {
    await expect(createEvent({}, validFormData())).rejects.toThrow(
      "REDIRECT:/events/community-concert-unique-id",
    );

    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: "Community concert",
          startTime: "6:30 PM",
          price: 25,
          remainingTickets: 100,
          organizer: "Alex Organizer",
          organizerId: "organizer-123",
        }),
        select: { slug: true },
      }),
    );
    expect(mocks.invalidateEventCache).toHaveBeenCalledOnce();
    expect(mocks.updateRole).toHaveBeenCalledWith({
      where: { id: "organizer-123" },
      data: { role: "organizer" },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/events");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("returns validation errors without writing invalid event data", async () => {
    const formData = validFormData();
    formData.set("price", "-1");

    await expect(createEvent({}, formData)).resolves.toMatchObject({
      fieldErrors: { price: expect.any(Array) },
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
