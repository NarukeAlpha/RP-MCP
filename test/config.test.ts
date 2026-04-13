import assert from "node:assert/strict";
import test from "node:test";

import { parseEnvironmentFlag, readServerConfig } from "../src/config.js";

test("parseEnvironmentFlag accepts exactly one environment flag", () => {
  assert.equal(parseEnvironmentFlag(["-dev"]), "dev");
  assert.equal(parseEnvironmentFlag(["-prod"]), "prod");
  assert.throws(() => parseEnvironmentFlag([]), /exactly one environment flag/);
  assert.throws(() => parseEnvironmentFlag(["-dev", "-prod"]), /exactly one environment flag/);
});

test("readServerConfig normalizes urls and publish path", () => {
  const previousEnv = { ...process.env };

  process.env.CONVEX_SITE_URL = "https://demo.convex.site/";
  process.env.CONVEX_WRITE_KEY = "secret";
  process.env.CONVEX_PUBLISH_PATH = "studio/ai-research";

  try {
    assert.deepEqual(readServerConfig(["-dev"]), {
      environment: "dev",
      convexSiteUrl: "https://demo.convex.site",
      writeKey: "secret",
      publishPath: "/studio/ai-research"
    });
  } finally {
    process.env = previousEnv;
  }
});
