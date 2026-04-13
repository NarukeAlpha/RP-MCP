export type Environment = "dev" | "prod";

export interface ServerConfig {
  environment: Environment;
  convexSiteUrl: string;
  writeKey: string;
  publishPath: string;
}

function readRequiredEnv(name: string) {
  const value = String(process.env[name] || "").trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}.`);
  }

  return value;
}

function normalizeUrl(value: string) {
  const parsed = new URL(value);

  if (!/^https?:$/.test(parsed.protocol)) {
    throw new Error("CONVEX_SITE_URL must start with http:// or https://.");
  }

  return parsed.toString().replace(/\/$/, "");
}

function normalizePublishPath(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return "/studio/ai-research";
  }

  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export function parseEnvironmentFlag(argv = process.argv.slice(2)): Environment {
  const hasDev = argv.includes("-dev") || argv.includes("--dev");
  const hasProd = argv.includes("-prod") || argv.includes("--prod");

  if (hasDev === hasProd) {
    throw new Error("Start the MCP server with exactly one environment flag: -dev or -prod.");
  }

  return hasDev ? "dev" : "prod";
}

export function readServerConfig(argv = process.argv.slice(2)): ServerConfig {
  return {
    environment: parseEnvironmentFlag(argv),
    convexSiteUrl: normalizeUrl(readRequiredEnv("CONVEX_SITE_URL")),
    writeKey: readRequiredEnv("CONVEX_WRITE_KEY"),
    publishPath: normalizePublishPath(String(process.env.CONVEX_PUBLISH_PATH || ""))
  };
}
