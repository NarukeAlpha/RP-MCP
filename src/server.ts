import { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio";
import { z } from "zod";

import { publishAiResearch } from "./client.js";
import type { ServerConfig } from "./config.js";

export async function startServer(config: ServerConfig) {
  const server = new McpServer(
    {
      name: "research-publish",
      version: "0.1.0"
    },
    {
      instructions:
        `This server publishes new AI research markdown entries into the ${config.environment} Convex deployment. Use publish_ai_research when the user explicitly wants to create a new aiResearch row.`
    }
  );

  server.registerTool(
    "publish_ai_research",
    {
      title: "Publish AI Research",
      description: `Create a new aiResearch row in the configured ${config.environment} Convex deployment.`,
      inputSchema: z.object({
        title: z.string().describe("Title for the AI research entry."),
        body: z.string().describe("Markdown body to publish."),
        model: z.string().describe("Model label to store with the entry."),
        prompt: z.string().describe("Prompt text to store with the entry.")
      }),
      outputSchema: z.object({
        environment: z.enum(["dev", "prod"]),
        slug: z.string(),
        title: z.string(),
        model: z.string(),
        excerpt: z.string(),
        publishedAt: z.number(),
        readingTimeMinutes: z.number()
      }),
      annotations: {
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: false
      }
    },
    async ({ title, body, model, prompt }) => {
      const published = await publishAiResearch(config, { title, body, model, prompt });
      const output = {
        environment: published.environment,
        slug: published.slug,
        title: published.title,
        model: published.model,
        excerpt: published.excerpt,
        publishedAt: published.publishedAt,
        readingTimeMinutes: published.readingTimeMinutes
      };

      return {
        content: [
          {
            type: "text",
            text:
              `Published \"${published.title}\" to ${published.environment} as ${published.slug} `
              + `(${published.readingTimeMinutes} min read).`
          }
        ],
        structuredContent: output
      };
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
  return server;
}
