import { CATALOG, type Gift, type Offer } from "./catalog";
import { applyMintedCheckoutHash } from "./tracking";

export { CATALOG, type Gift, type Offer };

export const DEMO_USER_ID = "demo-shopper";
export const DEMO_USER_NAME = "Demo shopper";

export type ConversionNet = {
  payoutTHB: number;
  afterFeeTHB: number;
  netTHB: number;
};

export type SearchQuery = {
  query?: string;
  maxPriceTHB?: number;
  sort?: "highest_cashback" | "rate";
};

export type VisibleOffer = {
  offer: Offer;
  matchedGifts: Gift[];
  estimatedNetTHB: number;
  rateLabel: string;
};

export type MatchOk = {
  ok: true;
  detectionEventId: string;
  merchantId: string;
  merchantName: string;
  brandSlug: string;
  offerId: number;
  networkMerchantId: number;
  rateLabel: string;
  maxCapTHB: number | null;
  systemFeePercent: number;
};

export type MatchFail = { ok: false; reason: string };
export type MatchResult = MatchOk | MatchFail;

export type ActivateInput = {
  detectionEventId: string;
  merchantId: string;
  offerId: number;
  networkMerchantId: number;
};

export type PendingConfirm = MatchOk & {
  preview: ConversionNet;
  sampleGift: Gift | null;
};

export type MintedLink = {
  deeplink: string;
  merchantId: string;
  detectionEventId: string;
};

const BASE_TOOLS = [
  "search_offers",
  "filter_catalog",
  "show_offer",
  "match_merchant",
] as const;

function roundTHB(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatCashbackRate(percent: number): string {
  const trimmed = Number.parseFloat(percent.toFixed(4)).toString();
  return `${trimmed}%`;
}

export function previewConversionNet(input: {
  purchaseTHB: number;
  ratePercent: number;
  systemFeePercent: number;
  maxCapTHB: number | null;
}): ConversionNet {
  const payoutTHB = roundTHB(input.purchaseTHB * (input.ratePercent / 100));
  const afterFeeTHB = roundTHB(
    payoutTHB * (1 - input.systemFeePercent / 100),
  );
  const netTHB =
    input.maxCapTHB == null
      ? afterFeeTHB
      : roundTHB(Math.min(afterFeeTHB, input.maxCapTHB));
  return { payoutTHB, afterFeeTHB, netTHB };
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "gift",
  "gifts",
  "shop",
  "store",
  "buy",
  "with",
]);

function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

function hostFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

function hostMatches(offer: Offer, host: string): boolean {
  return offer.hosts.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`),
  );
}

function giftsForQuery(offer: Offer, input: SearchQuery): Gift[] {
  const tokens = tokenize(input.query ?? "");
  const maxPrice = input.maxPriceTHB;
  return offer.gifts.filter((gift) => {
    if (maxPrice != null && gift.priceTHB > maxPrice) return false;
    if (tokens.length === 0) return true;
    const haystack = [
      offer.merchantName,
      offer.brandSlug,
      offer.category,
      gift.title,
      ...gift.occasion,
    ]
      .join(" ")
      .toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}

export function searchOffers(
  offers: Offer[],
  input: SearchQuery = {},
): VisibleOffer[] {
  const rows: VisibleOffer[] = [];
  for (const offer of offers) {
    const matchedGifts = giftsForQuery(offer, input);
    if (matchedGifts.length === 0) continue;
    const sample =
      matchedGifts.find((gift) => gift.occasion.includes("birthday")) ??
      matchedGifts[0];
    if (!sample) continue;
    const net = previewConversionNet({
      purchaseTHB: sample.priceTHB,
      ratePercent: offer.cashbackRatePercent,
      systemFeePercent: offer.systemFeePercent,
      maxCapTHB: offer.maxCapTHB,
    });
    rows.push({
      offer,
      matchedGifts,
      estimatedNetTHB: net.netTHB,
      rateLabel: formatCashbackRate(offer.cashbackRatePercent),
    });
  }

  const sort = input.sort ?? "highest_cashback";
  rows.sort((a, b) => {
    if (sort === "rate") {
      return b.offer.cashbackRatePercent - a.offer.cashbackRatePercent;
    }
    return b.estimatedNetTHB - a.estimatedNetTHB;
  });
  return rows;
}

function scoreHint(offer: Offer, hint: string): number {
  const needle = hint.trim().toLowerCase();
  if (needle.length < 4) return 0;
  const name = offer.merchantName.toLowerCase();
  const slug = offer.brandSlug.toLowerCase();
  if (name === needle || slug === needle) return 1;
  if (
    needle.length >= 5 &&
    (name.startsWith(needle) || slug.startsWith(needle))
  ) {
    return 0.9;
  }
  if (name.includes(needle) || slug.includes(needle)) return 0.5;
  return 0;
}

export function matchMerchant(
  offers: Offer[],
  input: { merchantHint?: string; url?: string },
): MatchResult {
  if (input.url) {
    const host = hostFromUrl(input.url);
    if (!host) {
      return { ok: false, reason: "URL host is not a supported merchant." };
    }
    const hits = offers.filter((offer) => hostMatches(offer, host));
    if (hits.length !== 1 || !hits[0]) {
      return {
        ok: false,
        reason: "No confident merchant match. Ask which brand rather than guessing.",
      };
    }
    return toMatchOk(hits[0]);
  }

  const hint = input.merchantHint?.trim() ?? "";
  if (hint.length < 4) {
    return {
      ok: false,
      reason: "No confident merchant match. Ask which brand rather than guessing.",
    };
  }

  const ranked = offers
    .map((offer) => ({ offer, score: scoreHint(offer, hint) }))
    .filter((row) => row.score >= 0.8)
    .sort((a, b) => b.score - a.score);

  if (ranked.length !== 1 || !ranked[0]) {
    return {
      ok: false,
      reason: "No confident merchant match. Ask which brand rather than guessing.",
    };
  }
  return toMatchOk(ranked[0].offer);
}

let detectionSeq = 0;

function toMatchOk(offer: Offer): MatchOk {
  detectionSeq += 1;
  return {
    ok: true,
    detectionEventId: `det_${offer.brandSlug}_${detectionSeq}`,
    merchantId: offer.merchantId,
    merchantName: offer.merchantName,
    brandSlug: offer.brandSlug,
    offerId: offer.offerId,
    networkMerchantId: offer.networkMerchantId,
    rateLabel: formatCashbackRate(offer.cashbackRatePercent),
    maxCapTHB: offer.maxCapTHB,
    systemFeePercent: offer.systemFeePercent,
  };
}

function mintTrackedDeeplink(match: MatchOk, userId: string): string {
  return `#/merchant-checkout?merchant=${match.brandSlug}&detection=${match.detectionEventId}&aff_sub=user_id:${userId}`;
}

function idsMatch(match: MatchOk, input: ActivateInput): boolean {
  return (
    match.detectionEventId === input.detectionEventId &&
    match.merchantId === input.merchantId &&
    match.offerId === input.offerId &&
    match.networkMerchantId === input.networkMerchantId
  );
}

export class ShopSession {
  readonly demoUserId = DEMO_USER_ID;
  readonly demoUserName = DEMO_USER_NAME;
  visibleOffers: VisibleOffer[];
  highlightedMerchantId: string | null = null;
  lastMatch: MatchOk | null = null;
  pendingConfirm: PendingConfirm | null = null;
  minted: MintedLink | null = null;
  receipt: Array<{ at: number; tool: string; detail: string }> = [];
  lastQuery: SearchQuery = {};

  constructor(private readonly offers: Offer[] = CATALOG) {
    this.visibleOffers = searchOffers(offers, {});
  }

  registeredToolNames(): string[] {
    const names: string[] = [...BASE_TOOLS];
    if (this.lastMatch) names.push("activate_cashback");
    if (this.minted) names.push("open_tracked_checkout");
    return names;
  }

  searchOffers(input: SearchQuery = {}) {
    return this.filterCatalog(input);
  }

  filterCatalog(input: SearchQuery = {}) {
    this.lastQuery = input;
    this.visibleOffers = searchOffers(this.offers, input);
    this.note("filter_catalog", `${this.visibleOffers.length} offers`);
    return {
      visibleCount: this.visibleOffers.length,
      offers: this.visibleOffers.map((row) => ({
        merchantId: row.offer.merchantId,
        merchantName: row.offer.merchantName,
        rate: row.rateLabel,
        estimatedNetTHB: row.estimatedNetTHB,
        gifts: row.matchedGifts.map((gift) => ({
          title: gift.title,
          priceTHB: gift.priceTHB,
        })),
      })),
    };
  }

  showOffer(input: { merchantId?: string; merchantHint?: string }) {
    const byId = input.merchantId
      ? this.offers.find((offer) => offer.merchantId === input.merchantId)
      : null;
    const resolved = byId
      ? { ok: true as const, merchantId: byId.merchantId, merchantName: byId.merchantName }
      : matchMerchant(this.offers, { merchantHint: input.merchantHint });
    if (!resolved.ok) {
      return { ok: false as const, reason: "Offer is not on the current grid." };
    }
    const onGrid = this.visibleOffers.some(
      (row) => row.offer.merchantId === resolved.merchantId,
    );
    if (!onGrid) {
      return { ok: false as const, reason: "Offer is not on the current grid." };
    }
    this.highlightedMerchantId = resolved.merchantId;
    this.note("show_offer", resolved.merchantName);
    return { ok: true as const, merchantId: resolved.merchantId };
  }

  matchMerchant(input: { merchantHint?: string; url?: string }): MatchResult {
    const result = matchMerchant(this.offers, input);
    if (!result.ok) {
      this.lastMatch = null;
      this.pendingConfirm = null;
      this.note("match_merchant", result.reason);
      return result;
    }
    this.lastMatch = result;
    this.highlightedMerchantId = result.merchantId;
    this.pendingConfirm = null;
    this.minted = null;
    this.note("match_merchant", `${result.merchantName} ${result.rateLabel}`);
    return result;
  }

  activateCashback(input: ActivateInput) {
    if (!this.lastMatch || !idsMatch(this.lastMatch, input)) {
      return {
        ok: false as const,
        reason:
          "Activation requires ids from the current match_merchant. Re-match instead of guessing.",
      };
    }
    const offer = this.offers.find(
      (row) => row.merchantId === this.lastMatch?.merchantId,
    );
    if (!offer) {
      return { ok: false as const, reason: "Matched merchant is not activatable." };
    }
    const sample =
      this.visibleOffers.find((row) => row.offer.merchantId === offer.merchantId)
        ?.matchedGifts[0] ??
      offer.gifts[0] ??
      null;
    const purchaseTHB = sample?.priceTHB ?? 1000;
    const preview = previewConversionNet({
      purchaseTHB,
      ratePercent: offer.cashbackRatePercent,
      systemFeePercent: offer.systemFeePercent,
      maxCapTHB: offer.maxCapTHB,
    });
    this.pendingConfirm = {
      ...this.lastMatch,
      preview,
      sampleGift: sample,
    };
    this.note(
      "activate_cashback",
      `waiting for shopper on ${offer.merchantName}`,
    );
    return {
      ok: true as const,
      status: "awaiting_shopper_confirmation" as const,
      merchantName: offer.merchantName,
      rate: formatCashbackRate(offer.cashbackRatePercent),
      maxCapTHB: offer.maxCapTHB,
      systemFeePercent: offer.systemFeePercent,
      preview,
    };
  }

  confirmActivate() {
    const pending = this.pendingConfirm;
    if (!pending) {
      return {
        ok: false as const,
        reason: "Nothing to confirm. The shopper has to Activate on the sheet.",
      };
    }
    const deeplink = mintTrackedDeeplink(pending, this.demoUserId);
    this.minted = {
      deeplink,
      merchantId: pending.merchantId,
      detectionEventId: pending.detectionEventId,
    };
    this.pendingConfirm = null;
    this.note("confirm_activate", "fixture mint issued");
    return { ok: true as const, deeplink };
  }

  dismissConfirm() {
    this.pendingConfirm = null;
  }

  openTrackedCheckout(loc: { hash: string } | undefined = globalThis.location) {
    if (!this.minted) {
      return {
        ok: false as const,
        reason: "No minted deeplink. Confirm Activate first.",
      };
    }
    this.note("open_tracked_checkout", "surfaced minted link");
    if (loc) applyMintedCheckoutHash(this.minted.deeplink, loc);
    return { ok: true as const, deeplink: this.minted.deeplink };
  }

  private note(tool: string, detail: string) {
    this.receipt.unshift({ at: Date.now(), tool, detail });
    this.receipt = this.receipt.slice(0, 24);
  }
}


