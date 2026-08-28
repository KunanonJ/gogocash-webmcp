import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog";
import { ShopSession } from "./engine";
import {
  SITE_TOOL_SPECS,
  attachWebMcp,
  executeSiteTool,
  syncSiteTools,
} from "./webmcp";

class FakeModelContext {
  tools = new Map<
    string,
    {
      name: string;
      description: string;
      inputSchema: unknown;
      execute: (input: Record<string, unknown>) => Promise<unknown> | unknown;
      annotations?: { readOnlyHint?: boolean };
    }
  >();

  async registerTool(
    tool: {
      name: string;
      description: string;
      inputSchema: unknown;
      execute: (input: Record<string, unknown>) => Promise<unknown> | unknown;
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

  it("registerTool payloads match the Devpost WebMCP shape and execute the session", async () => {
    const session = new ShopSession(CATALOG);
    const context = new FakeModelContext();
    const handle = await syncSiteTools(session, context);
    const search = context.tools.get("search_offers");
    expect(search).toBeDefined();
    expect(search?.name).toBe("search_offers");
    expect(typeof search?.description).toBe("string");
    expect(search?.inputSchema).toMatchObject({ type: "object" });
    expect(typeof search?.execute).toBe("function");

    const result = await search!.execute({
      query: "beauty",
      sort: "highest_cashback",
    });
    expect(result).toMatchObject({ visibleCount: expect.any(Number) });
    expect(
      session.visibleOffers.some((row) => row.offer.brandSlug === "konvy"),
    ).toBe(true);
    handle.dispose();
  });

  it("agent execute notifies onChange so the cash desk can rerender", async () => {
    const session = new ShopSession(CATALOG);
    const context = new FakeModelContext();
    let notified = 0;
    const handle = await syncSiteTools(session, context, {
      onChange: () => {
        notified += 1;
      },
    });
    const matchTool = context.tools.get("match_merchant");
    expect(matchTool).toBeDefined();
    await matchTool!.execute({ merchantHint: "Konvy" });
    expect(notified).toBeGreaterThan(0);
    expect(session.lastMatch?.merchantId).toBe("m_konvy");
    expect(session.pendingConfirm).toBeNull();
    handle.dispose();
  });

  it("open_tracked_checkout execute navigates via hash, not a 404 path", async () => {
    const session = new ShopSession(CATALOG);
    const context = new FakeModelContext();
    const handle = await syncSiteTools(session, context);
    await context.tools.get("match_merchant")!.execute({ merchantHint: "Konvy" });
    const match = session.lastMatch!;
    session.activateCashback({
      detectionEventId: match.detectionEventId,
      merchantId: match.merchantId,
      offerId: match.offerId,
      networkMerchantId: match.networkMerchantId,
    });
    session.confirmActivate();
    await handle.refresh();
    const loc = { hash: "" };
    const previous = Object.getOwnPropertyDescriptor(globalThis, "location");
    Object.defineProperty(globalThis, "location", {
      value: loc,
      configurable: true,
      writable: true,
    });
    try {
      const opened = await context.tools.get("open_tracked_checkout")!.execute({});
      expect(opened).toMatchObject({ ok: true });
      expect(loc.hash.startsWith("#/merchant-checkout?")).toBe(true);
      expect(loc.hash.includes("konvy.com")).toBe(false);
      expect(loc.hash).toContain("aff_sub=user_id:demo-shopper");
    } finally {
      if (previous) Object.defineProperty(globalThis, "location", previous);
    }
    handle.dispose();
  });

  it("attachWebMcp registers through document.modelContext.registerTool", async () => {
    const session = new ShopSession(CATALOG);
    const calls: Array<{ name: string; execute?: unknown; inputSchema?: unknown }> =
      [];
    const previous = globalThis.document;
    (globalThis as { document: unknown }).document = {
      modelContext: {
        registerTool: async (tool: { name: string }) => {
          calls.push(tool);
        },
      },
    };
    try {
      const handle = await attachWebMcp(session);
      expect(calls.map((call) => call.name)).toEqual([
        "search_offers",
        "filter_catalog",
        "show_offer",
        "match_merchant",
      ]);
      expect(typeof calls[0]?.execute).toBe("function");
      expect(calls[0]?.inputSchema).toMatchObject({ type: "object" });
      handle?.dispose();
    } finally {
      (globalThis as { document: unknown }).document = previous;
    }
  });
});

