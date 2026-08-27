import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog";
import { ShopSession } from "./engine";
import { SITE_TOOL_SPECS, executeSiteTool, syncSiteTools } from "./webmcp";

class FakeModelContext {
  tools = new Map<
    string,
    { name: string; description: string; annotations?: { readOnlyHint?: boolean } }
  >();

  async registerTool(
    tool: {
      name: string;
      description: string;
      annotations?: { readOnlyHint?: boolean };
    },
    options?: { signal?: AbortSignal },
  ) {
    this.tools.set(tool.name, tool);
    options?.signal?.addEventListener("abort", () => {
      this.tools.delete(tool.name);
    });
  }
}

describe("WebMCP tool surface", () => {
  it("exposes only read tools until a match", async () => {
    const session = new ShopSession(CATALOG);
    const context = new FakeModelContext();
    const handle = await syncSiteTools(session, context);
    expect([...context.tools.keys()]).toEqual([
      "search_offers",
      "filter_catalog",
      "show_offer",
      "match_merchant",
    ]);
    expect(context.tools.get("search_offers")?.annotations?.readOnlyHint).toBe(
      true,
    );
    expect(SITE_TOOL_SPECS.match_merchant.annotations.readOnlyHint).toBe(false);
    handle.dispose();
  });

  it("registers activate_cashback only after match, checkout only after confirm", async () => {
    const session = new ShopSession(CATALOG);
    const context = new FakeModelContext();
    const handle = await syncSiteTools(session, context);

    session.matchMerchant({ merchantHint: "Konvy" });
    await handle.refresh();
    expect(context.tools.has("activate_cashback")).toBe(true);
    expect(context.tools.has("open_tracked_checkout")).toBe(false);
    expect(
      context.tools.get("activate_cashback")?.annotations?.readOnlyHint,
    ).toBe(false);

    const match = session.lastMatch!;
    const staged = executeSiteTool(session, "activate_cashback", {
      detectionEventId: match.detectionEventId,
      merchantId: match.merchantId,
      offerId: match.offerId,
      networkMerchantId: match.networkMerchantId,
    });
    expect(staged).toMatchObject({ status: "awaiting_shopper_confirmation" });
    expect(session.minted).toBeNull();

    session.confirmActivate();
    await handle.refresh();
    expect(context.tools.has("open_tracked_checkout")).toBe(true);
    handle.dispose();
    expect(context.tools.size).toBe(0);
  });

  it("keeps tool names and descriptions inside Chrome budgets", () => {
    for (const spec of Object.values(SITE_TOOL_SPECS)) {
      expect(spec.name.length).toBeLessThanOrEqual(30);
      expect(spec.description.length).toBeLessThanOrEqual(500);
    }
  });
});
