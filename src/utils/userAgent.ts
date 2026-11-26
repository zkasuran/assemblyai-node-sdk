import { UserAgent } from "../types";

type Runtime = { name: string; version: string };

declare const Deno:
  | {
      version: {
        deno: string;
      };
    }
  | undefined;

const detectRuntime = (): Runtime | undefined => {
  if (typeof Deno !== "undefined" && Deno.version?.deno) {
    return { name: "Deno", version: Deno.version.deno };
  }
  if (typeof process !== "undefined") {
    // Bundlers for edge runtimes such as Cloudflare Workers polyfill `process`
    // without `versions`; see issue #73.
    const versions = process.versions as
      Partial<NodeJS.ProcessVersions> | undefined;
    if (versions?.bun) {
      return { name: "Bun", version: versions.bun };
    }
    if (versions?.node) {
      return { name: "Node", version: versions.node };
    }
  }
  return undefined;
};

const runtime = detectRuntime();

const browserUserAgent =
  typeof navigator !== "undefined" && navigator.userAgent
    ? navigator.userAgent
    : "";

const defaultUserAgentString =
  runtime?.name === "Deno" || runtime?.name === "Bun"
    ? `${runtime.name}/${runtime.version}`
    : browserUserAgent && !/^node(\.js)?\//i.test(browserUserAgent)
      ? browserUserAgent
      : "";

const defaultUserAgent: UserAgent = {
  sdk: { name: "JavaScript", version: "__SDK_VERSION__" },
};

if (runtime) {
  defaultUserAgent.runtime_env = runtime;
}

export const buildUserAgent = (userAgent: UserAgent | false) => {
  if (userAgent === false) {
    return defaultUserAgentString;
  }

  const components: string[] = [];
  for (const [key, item] of Object.entries({
    ...defaultUserAgent,
    ...userAgent,
  })) {
    if (item) {
      components.push(`${key}=${item.name}/${item.version}`);
    }
  }

  return [defaultUserAgentString, `AssemblyAI/1.0 (${components.join(" ")})`]
    .filter(Boolean)
    .join(" ");
};
