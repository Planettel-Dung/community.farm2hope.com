import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/contact/route";

const validSubmission = {
  name: "Alex Green",
  email: "alex@example.com",
  subject: "Garden visit",
  topic: "General Enquiry",
  message: "I would like to learn more about the garden.",
};

function createRequest(body: unknown) {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/contact", () => {
  beforeEach(() => {
    vi.stubEnv("WORDPRESS_URL", "http://localhost:83");
    vi.stubEnv("WORDPRESS_CONTACT_FORM_ID", "16531");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("rejects invalid submissions without contacting WordPress", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(createRequest({ ...validSubmission, topic: "Other" }));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards valid form fields to Contact Form 7", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ status: "mail_sent" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(createRequest(validSubmission));

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      "http://localhost:83/wp-json/contact-form-7/v1/contact-forms/16531/feedback"
    );
    expect(init?.body).toBeInstanceOf(FormData);
    if (!(init?.body instanceof FormData)) {
      throw new Error("Expected Contact Form 7 multipart form data.");
    }
    expect(init.body.get("your-recipient")).toBe(validSubmission.topic);
    expect(init.body.get("your-email")).toBe(validSubmission.email);
  });

  it("reports WordPress validation failures without exposing upstream details", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "validation_failed",
          message: "Raw WordPress error",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(createRequest(validSubmission));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      message: "Please check that all fields are valid and try again.",
    });
  });
});
