import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

describe("Devpost contest artifacts", () => {
  it("has a GitHub-detectable MIT license at the repo root", () => {
    const license = readFileSync(resolve(root, "LICENSE"), "utf8");
    expect(license.startsWith("MIT License")).toBe(true);
  });

  it("ships document.modelContext.registerTool with the Devpost payload shape", () => {
    const source = readFileSync(resolve(root, "src/webmcp.ts"), "utf8");
    expect(source).toContain("document.modelContext.registerTool");
    expect(source).toContain("name: tool.name");
    expect(source).toContain("description: tool.description");
    expect(source).toContain("inputSchema: tool.inputSchema");
    expect(source).toContain("execute: tool.execute");
  });

  it("README answers the four Devpost description bullets", () => {
    const readme = readFileSync(resolve(root, "README.md"), "utf8");
    expect(readme).toContain("Why this use case is a strong fit for WebMCP");
    expect(readme).toContain("How it creates a better user experience");
    expect(readme).toContain("What people and agents can do together");
    expect(readme).toContain("How we implemented WebMCP");
    expect(readme).toContain("https://github.com/mygogocash/gogocash-webmcp");
    expect(readme).toContain("https://mygogocash.github.io/gogocash-webmcp/");
  });
});
