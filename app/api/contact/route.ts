import { NextResponse } from "next/server";

export const runtime = "nodejs";

const allowedTopics = new Set([
  "General Enquiry",
  "General Support Request",
  "Farm2Hope Courses",
  "Events Organised by Farm2Hope",
  "Purchase of Products from Farm2Hope",
  "Membership at Farm2Hope",
  "Enquiry on Eden Garden Hub",
  "Volunteer Farm2Hope",
]);

type ContactSubmission = {
  name: string;
  email: string;
  subject: string;
  topic: string;
  message: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseSubmission(value: unknown): ContactSubmission | null {
  if (!isRecord(value)) return null;

  const { name, email, subject, topic, message } = value;
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof subject !== "string" ||
    typeof topic !== "string" ||
    typeof message !== "string"
  ) {
    return null;
  }

  const submission = {
    name: name.trim(),
    email: email.trim(),
    subject: subject.trim(),
    topic: topic.trim(),
    message: message.trim(),
  };

  if (
    !submission.name ||
    submission.name.length > 400 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email) ||
    submission.email.length > 254 ||
    !submission.subject ||
    submission.subject.length > 400 ||
    !allowedTopics.has(submission.topic) ||
    !submission.message ||
    submission.message.length > 2000
  ) {
    return null;
  }

  return submission;
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Please submit a valid contact form." },
      { status: 400 }
    );
  }

  const submission = parseSubmission(payload);
  if (!submission) {
    return NextResponse.json(
      { message: "Please check that all fields are valid and try again." },
      { status: 400 }
    );
  }

  const wordpressUrl = process.env.WORDPRESS_URL;
  const contactFormId = Number(process.env.WORDPRESS_CONTACT_FORM_ID);
  if (
    !wordpressUrl ||
    !Number.isSafeInteger(contactFormId) ||
    contactFormId < 1
  ) {
    console.error("Contact form is not configured for WordPress.");
    return NextResponse.json(
      { message: "The contact form is temporarily unavailable." },
      { status: 503 }
    );
  }

  const formData = new FormData();
  formData.set("_wpcf7_unit_tag", `wpcf7-f${contactFormId}-o1`);
  formData.set("_wpcf7_container_post", "0");
  formData.set("your-name", submission.name);
  formData.set("your-email", submission.email);
  formData.set("your-subject", submission.subject);
  formData.set("your-recipient", submission.topic);
  formData.set("your-message", submission.message);

  let response: Response;
  try {
    const endpoint = new URL(
      `/wp-json/contact-form-7/v1/contact-forms/${contactFormId}/feedback`,
      wordpressUrl
    );
    response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
      cache: "no-store",
    });
  } catch (error) {
    console.error("Contact form request to WordPress failed.", error);
    return NextResponse.json(
      { message: "We could not send your message. Please try again later." },
      { status: 502 }
    );
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    console.error(`WordPress returned a non-JSON contact form response (${response.status}).`);
    return NextResponse.json(
      { message: "We could not send your message. Please try again later." },
      { status: 502 }
    );
  }

  if (!response.ok || !isRecord(result) || typeof result.status !== "string") {
    console.error(`WordPress rejected the contact form request (${response.status}).`);
    return NextResponse.json(
      { message: "We could not send your message. Please try again later." },
      { status: 502 }
    );
  }

  if (result.status === "mail_sent") {
    return NextResponse.json({
      message: "Thank you. Your message has been sent.",
    });
  }

  if (result.status === "validation_failed") {
    return NextResponse.json(
      { message: "Please check that all fields are valid and try again." },
      { status: 400 }
    );
  }

  if (result.status === "spam") {
    return NextResponse.json(
      { message: "Your message could not be accepted. Please try again later." },
      { status: 400 }
    );
  }

  console.error(`WordPress contact form submission failed: ${result.status}.`);
  return NextResponse.json(
    { message: "We could not send your message. Please try again later." },
    { status: 502 }
  );
}
