import assert from "node:assert/strict";
import test from "node:test";

import { publishAiResearch } from "../src/client.js";

test("publishAiResearch posts normalized markdown to Convex", async () => {
  const previousFetch = globalThis.fetch;
  const fetchCalls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    fetchCalls.push({ input, init });

    return new Response(
      JSON.stringify({
        slug: "release-notes",
        title: "Release Notes",
        body: "# Hello\n\nWorld",
        model: "gpt-5.4",
        prompt: "Summarize the changelog",
        excerpt: "Hello World",
        publishedAt: 123,
        readingTimeMinutes: 1
      }),
      {
        status: 200,
        headers: {
          "content-type": "application/json"
        }
      }
    );
  }) as typeof fetch;

  try {
    const result = await publishAiResearch(
      {
        environment: "prod",
        convexSiteUrl: "https://demo.convex.site",
        writeKey: "secret",
        publishPath: "/studio/ai-research"
      },
      {
        title: "  Release Notes  ",
        body: "# Hello\r\n\r\nWorld\n",
        model: "  gpt-5.4  ",
        prompt: "  Summarize the changelog  "
      }
    );

    assert.equal(fetchCalls.length, 1);
    assert.equal(fetchCalls[0]?.input, "https://demo.convex.site/studio/ai-research");
    assert.deepEqual(fetchCalls[0]?.init, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-studio-write-key": "secret"
      },
      body: JSON.stringify({
        title: "Release Notes",
        body: "# Hello\n\nWorld",
        model: "gpt-5.4",
        prompt: "Summarize the changelog"
      })
    });
    assert.equal(result.environment, "prod");
    assert.equal(result.slug, "release-notes");
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("publishAiResearch surfaces Convex API errors", async () => {
  const previousFetch = globalThis.fetch;

  globalThis.fetch = (async () => {
    return new Response(JSON.stringify({ error: "Invalid studio write key." }), {
      status: 401,
      headers: {
        "content-type": "application/json"
      }
    });
  }) as typeof fetch;

  try {
    await assert.rejects(
      () => publishAiResearch(
        {
          environment: "dev",
          convexSiteUrl: "https://demo.convex.site",
          writeKey: "wrong",
          publishPath: "/studio/ai-research"
        },
        {
          title: "Release Notes",
          body: "Body",
          model: "gpt-5.4",
          prompt: "Prompt"
        }
      ),
      /Invalid studio write key/,
    );
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("publishAiResearch includes the target url for 404 responses", async () => {
  const previousFetch = globalThis.fetch;

  globalThis.fetch = (async () => {
    return new Response("Not Found", {
      status: 404,
      headers: {
        "content-type": "text/plain"
      }
    });
  }) as typeof fetch;

  try {
    await assert.rejects(
      () => publishAiResearch(
        {
          environment: "dev",
          convexSiteUrl: "https://demo.convex.site",
          writeKey: "secret",
          publishPath: "/studio/ai-research"
        },
        {
          title: "Release Notes",
          body: "Body",
          model: "gpt-5.4",
          prompt: "Prompt"
        }
      ),
      /404 for https:\/\/demo\.convex\.site\/studio\/ai-research\. Check CONVEX_SITE_URL and CONVEX_PUBLISH_PATH\. Response: Not Found/,
    );
  } finally {
    globalThis.fetch = previousFetch;
  }
});
