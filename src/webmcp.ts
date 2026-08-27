import type { ActivateInput, SearchQuery, ShopSession } from "./engine";

export type JsonSchema = {
  type: "object";
  properties: Record<string, Record<string, unknown>>;
  required?: string[];
  additionalProperties: false;
};

export type ToolSpec = {
  name: string;
  description: string;
  inputSchema: JsonSchema;
  annotations: { readOnlyHint: boolean; untrustedContentHint: boolean };
};

export type ModelContextLike = {
  registerTool: (
    tool: {
      name: string;
      description: string;
      inputSchema: JsonSchema;
      annotations?: ToolSpec["annotations"];
      execute: (input: Record<string, unknown>) => Promise<unknown> | unknown;
    },
    options?: { signal?: AbortSignal },
  ) => Promise<unknown> | unknown;
};

const emptyObject: JsonSchema = {
  type: "object",
  properties: {},
  additionalProperties: false,
};

export const SITE_TOOL_SPECS = {
  search_offers: {
    name: "search_offers",
    description:
      "Search the live GoGoCash catalog and update the shopper's grid. Use for gift ideas, categories, or a max price in THB. Returns compact cashback rates, never Up to.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Natural language, e.g. birthday gift",
        },
        maxPriceTHB: {
          type: "number",
          description: "Keep gifts at or below this THB price",
        },
        sort: {
          type: "string",
          enum: ["highest_cashback", "rate"],
          description: "Ranking. Default highest_cashback uses estimated net.",
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, untrustedContentHint: false },
  },
  filter_catalog: {
    name: "filter_catalog",
    description:
      "Filter the visible catalog grid in place using the same inputs as search_offers. Prefer this when the shopper is already looking at the grid.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Filter text" },
        maxPriceTHB: { type: "number", description: "Max gift price in THB" },
        sort: {
          type: "string",
          enum: ["highest_cashback", "rate"],
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, untrustedContentHint: false },
  },
  show_offer: {
    name: "show_offer",
    description:
      "Scroll and highlight one offer card on the current grid so the shopper can see it.",
    inputSchema: {
      type: "object",
      properties: {
        merchantId: { type: "string", description: "Catalog merchant id" },
        merchantHint: { type: "string", description: "Brand name if id unknown" },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, untrustedContentHint: false },
  },
  match_merchant: {
    name: "match_merchant",
    description:
      "Bind a confident merchant match and return detectionEventId plus mint ids. Refuse when the brand is ambiguous. Never guess.",
    inputSchema: {
      type: "object",
      properties: {
        merchantHint: { type: "string", description: "Brand name, e.g. Konvy" },
        url: { type: "string", description: "Merchant URL if the agent found one" },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, untrustedContentHint: false },
  },
  activate_cashback: {
    name: "activate_cashback",
    description:
      "Open the shopper confirm sheet for cashback activation. Does not mint. Ids must come from the current match_merchant. The human taps Activate.",
    inputSchema: {
      type: "object",
      properties: {
        detectionEventId: { type: "string" },
        merchantId: { type: "string" },
        offerId: { type: "number" },
        networkMerchantId: { type: "number" },
      },
      required: [
        "detectionEventId",
        "merchantId",
        "offerId",
        "networkMerchantId",
      ],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, untrustedContentHint: false },
  },
  open_tracked_checkout: {
    name: "open_tracked_checkout",
    description:
      "Surface the minted tracked deeplink from the last confirmed Activate. Never compose a merchant URL.",
    inputSchema: emptyObject,
    annotations: { readOnlyHint: false, untrustedContentHint: false },
  },
} as const satisfies Record<string, ToolSpec>;

export type SiteToolName = keyof typeof SITE_TOOL_SPECS;

function asSearchQuery(input: Record<string, unknown>): SearchQuery {
  const sort =
    input.sort === "rate" || input.sort === "highest_cashback"
      ? input.sort
      : undefined;
  return {
    query: typeof input.query === "string" ? input.query : undefined,
    maxPriceTHB:
      typeof input.maxPriceTHB === "number" ? input.maxPriceTHB : undefined,
    sort,
  };
}

export function executeSiteTool(
  session: ShopSession,
  name: string,
  input: Record<string, unknown> = {},
): unknown {
  switch (name) {
    case "search_offers":
      return session.searchOffers(asSearchQuery(input));
    case "filter_catalog":
      return session.filterCatalog(asSearchQuery(input));
    case "show_offer":
      return session.showOffer({
        merchantId:
          typeof input.merchantId === "string" ? input.merchantId : undefined,
        merchantHint:
          typeof input.merchantHint === "string" ? input.merchantHint : undefined,
      });
    case "match_merchant":
      return session.matchMerchant({
        merchantHint:
          typeof input.merchantHint === "string" ? input.merchantHint : undefined,
        url: typeof input.url === "string" ? input.url : undefined,
      });
    case "activate_cashback":
      return session.activateCashback({
        detectionEventId: String(input.detectionEventId ?? ""),
        merchantId: String(input.merchantId ?? ""),
        offerId: Number(input.offerId),
        networkMerchantId: Number(input.networkMerchantId),
      } satisfies ActivateInput);
    case "open_tracked_checkout":
      return session.openTrackedCheckout();
    default:
      return { ok: false, reason: `Unknown tool ${name}` };
  }
}

export async function registerDocumentTool(
  tool: Parameters<ModelContextLike["registerTool"]>[0],
  options?: { signal?: AbortSignal },
) {
  const modelContext = document.modelContext;
  if (typeof modelContext?.registerTool !== "function") {
    throw new Error("WebMCP document.modelContext.registerTool is not available");
  }
  await modelContext.registerTool(
    {
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
      execute: tool.execute,
    },
    options,
  );
}

export async function attachWebMcp(
  session: ShopSession,
  options?: { onChange?: () => void },
) {
  if (typeof document.modelContext?.registerTool !== "function") {
    return null;
  }
  return syncSiteTools(
    session,
    {
      registerTool: registerDocumentTool,
    },
    options,
  );
}

export async function syncSiteTools(
  session: ShopSession,
  context: ModelContextLike,
  options?: { onChange?: () => void },
) {
  let controller: AbortController | null = null;

  const refresh = async () => {
    controller?.abort();
    controller = new AbortController();
    const live = session.registeredToolNames();
    for (const name of live) {
      const spec = SITE_TOOL_SPECS[name as SiteToolName];
      if (!spec) continue;
      await context.registerTool(
        {
          name: spec.name,
          description: spec.description,
          inputSchema: spec.inputSchema,
          annotations: spec.annotations,
          execute: async (input) => {
            const result = executeSiteTool(
              session,
              spec.name,
              input && typeof input === "object"
                ? (input as Record<string, unknown>)
                : {},
            );
            await refresh();
            options?.onChange?.();
            return result;
          },
        },
        { signal: controller.signal },
      );
    }
  };

  await refresh();

  return {
    refresh,
    dispose() {
      controller?.abort();
      controller = null;
    },
  };
}

export function browserModelContext(): ModelContextLike | null {
  const doc = globalThis.document as
    | { modelContext?: ModelContextLike }
    | undefined;
  const context = doc?.modelContext;
  if (!context || typeof context.registerTool !== "function") return null;
  return context;
}
