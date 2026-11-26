type BuildUserAgent = typeof import("../../src/utils/userAgent").buildUserAgent;

const realProcess = globalThis.process;

const load = (): BuildUserAgent => {
  let build!: BuildUserAgent;
  jest.isolateModules(() => {
    build = require("../../src/utils/userAgent").buildUserAgent;
  });
  return build;
};

const setProcess = (value: unknown) =>
  Object.defineProperty(globalThis, "process", {
    value,
    configurable: true,
    writable: true,
  });

const restoreProcess = () =>
  Object.defineProperty(globalThis, "process", {
    value: realProcess,
    configurable: true,
    writable: true,
  });

describe("user agent runtime detection", () => {
  afterEach(() => {
    restoreProcess();
    delete (globalThis as { Deno?: unknown }).Deno;
    jest.resetModules();
  });

  it("reports the Node runtime instead of Node's own navigator user agent", () => {
    expect(load()({})).toContain(`runtime_env=Node/${process.versions.node}`);
    expect(load()({})).not.toContain("Node.js/");
  });

  it("survives a process polyfill without versions", () => {
    setProcess({ env: {} });
    let userAgent = "";
    expect(() => {
      userAgent = load()({});
    }).not.toThrow();
    restoreProcess();

    expect(userAgent).toContain("AssemblyAI/1.0 (");
    expect(userAgent).toContain("sdk=JavaScript/");
    expect(userAgent).not.toContain("runtime_env=");
  });

  it("reports Deno as Deno, not as Node's compatibility layer", () => {
    setProcess({ versions: { node: "20.11.0" } });
    (globalThis as { Deno?: unknown }).Deno = { version: { deno: "2.1.10" } };
    const userAgent = load()({});
    restoreProcess();

    expect(userAgent).toContain("runtime_env=Deno/2.1.10");
    expect(userAgent).not.toContain("runtime_env=Node/");
  });

  it("does not leave empty segments in the product comment", () => {
    const userAgent = load()({ sdk: { name: "TS", version: "1.0" } });
    expect(userAgent).toContain("sdk=TS/1.0");
    expect(userAgent).not.toMatch(/ {2}/);
    expect(userAgent).not.toMatch(/ \)/);
  });
});
