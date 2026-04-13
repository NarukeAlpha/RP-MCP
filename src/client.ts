import { z } from "zod";

import type { Environment } from "./config.js";

export interface PublishClientConfig {
  environment: Environment;
  convexSiteUrl: string;
  writeKey: string;
  publishPath: string;
}

const publishInputSchema = z.object({
  title: z.string().min(1, "AI research needs a title."),
  body: z.string().min(1, "AI research needs body content."),
  model: z.string().min(1, "AI research needs a model."),
  prompt: z.string().min(1, "AI research needs a prompt.")
});

const publishResponseSchema = z.object({
  slug: z.string(),
  title: z.string(),
  body: z.string(),
  model: z.string(),
  prompt: z.string(),
  excerpt: z.string(),
  publishedAt: z.number(),
  readingTimeMinutes: z.number()
});

export type PublishAiResearchInput = z.input<typeof publishInputSchema>;
export type PublishAiResearchResult = z.output<typeof publishResponseSchema> & {
  environment: Environment;
};

function normalizeBody(value: string) {
  return String(value).replace(/\r\n/g, "\n").trim();
}

function normalizeInput(input: PublishAiResearchInput) {
  return publishInputSchema.parse({
    title: input.title.trim(),
    body: normalizeBody(input.body),
    model: input.model.trim(),
    prompt: normalizeBody(input.prompt)
  });
}

function readApiError(payload: unknown) {
  if (!payload || typeof payload !== "object" || !("error" in payload)) {
    return null;
  }

  return typeof payload.error === "string" ? payload.error : null;
}

export async function publishAiResearch(config: PublishClientConfig, input: PublishAiResearchInput): Promise<PublishAiResearchResult> {
  const payload = normalizeInput(input);
  const response = await fetch(`${config.convexSiteUrl}${config.publishPath}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-studio-write-key": config.writeKey
    },
    body: JSON.stringify(payload)
  });
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(readApiError(body) || `Convex publish failed with status ${response.status}.`);
  }

  const published = publishResponseSchema.parse(body);

  return {
    ...published,
    environment: config.environment
  };
}
