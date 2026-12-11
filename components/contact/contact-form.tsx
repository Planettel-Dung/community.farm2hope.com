"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const topics = [
  "General Enquiry",
  "General Support Request",
  "Farm2Hope Courses",
  "Events Organised by Farm2Hope",
  "Purchase of Products from Farm2Hope",
  "Membership at Farm2Hope",
  "Enquiry on Eden Garden Hub",
  "Volunteer Farm2Hope",
];

type FormMessage = {
  type: "success" | "error";
  text: string;
};

function getResponseMessage(payload: unknown): string | undefined {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "message" in payload &&
    typeof payload.message === "string"
  ) {
    return payload.message;
  }
  return undefined;
}

export function ContactForm() {
  const [message, setMessage] = useState<FormMessage | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          email: values.get("email"),
          subject: values.get("subject"),
          topic: values.get("topic"),
          message: values.get("message"),
        }),
      });
      const payload: unknown = await response.json();
      const responseMessage = getResponseMessage(payload);

      if (!response.ok) {
        throw new Error(responseMessage || "We could not send your message.");
      }

      form.reset();
      setMessage({
        type: "success",
        text: responseMessage || "Your message has been sent.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "We could not send your message. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="site-contact-form mt-8 rounded-lg border bg-card p-6 sm:p-8">
      <h2 className="sr-only">Send us a message</h2>
      <form className="site-contact-form__fields mt-6 space-y-5" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="contact-name">
            Your name
          </label>
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            maxLength={400}
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="contact-email">
            Your email
          </label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="contact-subject">
            Subject
          </label>
          <Input
            id="contact-subject"
            name="subject"
            maxLength={400}
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="contact-topic">
            Message topic
          </label>
          <select
            id="contact-topic"
            name="topic"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            defaultValue=""
            required
          >
            <option value="" disabled>
              Select a topic
            </option>
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="contact-message">
            Your message
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={6}
            maxLength={2000}
            required
            className="flex min-h-32 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
        {message && (
          <p
            role={message.type === "error" ? "alert" : "status"}
            className={
              message.type === "error"
                ? "text-sm text-destructive"
                : "text-sm text-muted-foreground"
            }
          >
            {message.text}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Sending..." : "Submit"}
        </Button>
      </form>
    </section>
  );
}
