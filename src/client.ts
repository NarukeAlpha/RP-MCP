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

async function readResponseBody(response: Response) {
  const rawBody = await response.text().catch(() => "");

  if (!rawBody) {
    return {
      payload: null,
      rawBody: ""
    };
  }

  try {
    return {
      payload: JSON.parse(rawBody) as unknown,
      rawBody
    };
  } catch {
    return {
      payload: null,
      rawBody
    };
  }
}

export async function publishAiResearch(config: PublishClientConfig, input: PublishAiResearchInput): Promise<PublishAiResearchResult> {
  const payload = normalizeInput(input);
  const publishUrl = `${config.convexSiteUrl}${config.publishPath}`;
  const response = await fetch(publishUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-studio-write-key": config.writeKey
    },
    body: JSON.stringify(payload)
  });
  const { payload: responseBody, rawBody } = await readResponseBody(response);

  if (!response.ok) {
    const apiError = readApiError(responseBody);
    const responseSnippet = rawBody.trim() ? ` Response: ${rawBody.trim().slice(0, 300)}` : "";

    throw new Error(
      apiError
      || `Convex publish failed with status ${response.status} for ${publishUrl}. Check CONVEX_SITE_URL and CONVEX_PUBLISH_PATH.${responseSnippet}`
    );
  }

  const published = publishResponseSchema.parse(responseBody);

  return {
    ...published,
    environment: config.environment
  };
}
