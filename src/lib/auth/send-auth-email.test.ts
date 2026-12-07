import { afterEach, describe, expect, it, vi } from "vitest";
import { sendAuthEmail } from "./send-auth-email";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sendAuthEmail", () => {
  it("delivers verification email through Resend in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RESEND_API_KEY", "test-api-key");
    vi.stubEnv("AUTH_EMAIL_FROM", "EventPass <auth@example.com>");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);

    await sendAuthEmail({
      to: "person@example.com",
      subject: "Verify your EventPass email",
      url: "https://eventpass.example/verify",
      action: "verify",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.resend.com/emails",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-api-key",
        }),
      }),
    );
  });

  it("fails clearly when production email settings are missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("AUTH_EMAIL_FROM", "");

    await expect(
      sendAuthEmail({
        to: "person@example.com",
        subject: "Verify your EventPass email",
        url: "https://eventpass.example/verify",
        action: "verify",
      }),
    ).rejects.toThrow("RESEND_API_KEY and AUTH_EMAIL_FROM");
  });
});
