import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog";
import {
  DEMO_USER_ID,
  ShopSession,
  formatCashbackRate,
  matchMerchant,
  previewConversionNet,
  searchOffers,
} from "./engine";

describe("formatCashbackRate", () => {
  it("renders compact percent with no Up to prefix", () => {
    expect(formatCashbackRate(2.02)).toBe("2.02%");
    expect(formatCashbackRate(8)).toBe("8%");
    expect(formatCashbackRate(5.5)).toBe("5.5%");
    expect(formatCashbackRate(2.02).startsWith("Up to")).toBe(false);
  });
});

describe("previewConversionNet", () => {
  it("applies system fee then Max cap", () => {
    const result = previewConversionNet({
      purchaseTHB: 1500,
      ratePercent: 5,
      systemFeePercent: 30,
      maxCapTHB: 50,
    });
    expect(result.payoutTHB).toBe(75);
    expect(result.afterFeeTHB).toBe(52.5);
    expect(result.netTHB).toBe(50);
  });

  it("skips Max cap when unset", () => {
    const result = previewConversionNet({
      purchaseTHB: 1000,
      ratePercent: 10,
      systemFeePercent: 30,
      maxCapTHB: null,
    });
    expect(result.payoutTHB).toBe(100);
    expect(result.afterFeeTHB).toBe(70);
    expect(result.netTHB).toBe(70);
  });
});

describe("catalog fixtures", () => {
  it("ships twelve brands", () => {
    expect(CATALOG).toHaveLength(12);
    const ids = new Set(CATALOG.map((row) => row.merchantId));
    expect(ids.size).toBe(12);
  });
});

describe("searchOffers", () => {
  it("ranks birthday gifts under 1500 by estimated net cashback", () => {
    const rows = searchOffers(CATALOG, {
      query: "birthday gift",
      maxPriceTHB: 1500,
      sort: "highest_cashback",
    });
    expect(rows.length).toBeGreaterThan(0);
    expect(
      rows.every((row) =>
        row.matchedGifts.every((gift) => gift.priceTHB <= 1500),
      ),
    ).toBe(true);
    const nets = rows.map((row) => row.estimatedNetTHB);
    const sorted = [...nets].sort((a, b) => b - a);
    expect(nets).toEqual(sorted);
  });

  it("matches category and brand tokens", () => {
    const beauty = searchOffers(CATALOG, { query: "beauty" });
    expect(beauty.some((row) => row.offer.brandSlug === "konvy")).toBe(true);
  });
});

describe("matchMerchant", () => {
  it("returns server ids from a confident brand match", () => {
    const match = matchMerchant(CATALOG, { merchantHint: "Konvy" });
    expect(match.ok).toBe(true);
    if (!match.ok) return;
    expect(match.merchantId).toBe("m_konvy");
    expect(match.detectionEventId.startsWith("det_")).toBe(true);
    expect(typeof match.offerId).toBe("number");
    expect(typeof match.networkMerchantId).toBe("number");
  });

  it("refuses an ambiguous or empty hint instead of guessing", () => {
    expect(matchMerchant(CATALOG, { merchantHint: "" }).ok).toBe(false);
    expect(matchMerchant(CATALOG, { merchantHint: "shop" }).ok).toBe(false);
  });

  it("matches an allowlisted host suffix", () => {
    const match = matchMerchant(CATALOG, { url: "https://www.konvy.com/laneige" });
    expect(match.ok).toBe(true);
    if (!match.ok) return;
    expect(match.merchantId).toBe("m_konvy");
  });
});

describe("ShopSession tool state", () => {
  it("starts without write tools", () => {
    const session = new ShopSession(CATALOG);
    expect(session.registeredToolNames()).toEqual([
      "search_offers",
      "filter_catalog",
      "show_offer",
      "match_merchant",
    ]);
    expect(session.pendingConfirm).toBeNull();
    expect(session.minted).toBeNull();
  });

  it("filter_catalog updates the visible grid", () => {
    const session = new ShopSession(CATALOG);
    const result = session.filterCatalog({
      query: "birthday gift",
      maxPriceTHB: 1500,
      sort: "highest_cashback",
    });
    expect(result.visibleCount).toBeGreaterThan(0);
    expect(session.visibleOffers).toHaveLength(result.visibleCount);
  });

  it("show_offer highlights one card", () => {
    const session = new ShopSession(CATALOG);
    const shown = session.showOffer({ merchantId: "m_konvy" });
    expect(shown.ok).toBe(true);
    expect(session.highlightedMerchantId).toBe("m_konvy");
  });

  it("registers activate_cashback only after a confident match", () => {
    const session = new ShopSession(CATALOG);
    const refused = session.matchMerchant({ merchantHint: "shop" });
    expect(refused.ok).toBe(false);
    expect(session.registeredToolNames()).not.toContain("activate_cashback");

    const matched = session.matchMerchant({ merchantHint: "Konvy" });
    expect(matched.ok).toBe(true);
    expect(session.registeredToolNames()).toContain("activate_cashback");
    expect(session.registeredToolNames()).not.toContain("open_tracked_checkout");
  });

  it("activate_cashback opens a confirm sheet and does not mint", () => {
    const session = new ShopSession(CATALOG);
    session.matchMerchant({ merchantHint: "Konvy" });
    const match = session.lastMatch;
    expect(match).not.toBeNull();
    const staged = session.activateCashback({
      detectionEventId: match!.detectionEventId,
      merchantId: match!.merchantId,
      offerId: match!.offerId,
      networkMerchantId: match!.networkMerchantId,
    });
    expect(staged.ok).toBe(true);
    if (!staged.ok) return;
    expect(staged.status).toBe("awaiting_shopper_confirmation");
    expect(session.pendingConfirm).not.toBeNull();
    expect(session.minted).toBeNull();
    expect(session.registeredToolNames()).not.toContain("open_tracked_checkout");
  });

  it("refuses activate with guessed or stale ids", () => {
    const session = new ShopSession(CATALOG);
    expect(
      session.activateCashback({
        detectionEventId: "det_forged",
        merchantId: "m_konvy",
        offerId: 1,
        networkMerchantId: 1,
      }).ok,
    ).toBe(false);

    session.matchMerchant({ merchantHint: "Konvy" });
    const first = session.lastMatch!;
    session.matchMerchant({ merchantHint: "Shopee" });
    expect(
      session.activateCashback({
        detectionEventId: first.detectionEventId,
        merchantId: first.merchantId,
        offerId: first.offerId,
        networkMerchantId: first.networkMerchantId,
      }).ok,
    ).toBe(false);
  });

  it("human confirm mints a server deeplink and never a merchant URL", () => {
    const session = new ShopSession(CATALOG);
    session.matchMerchant({ merchantHint: "Konvy" });
    const match = session.lastMatch!;
    session.activateCashback({
      detectionEventId: match.detectionEventId,
      merchantId: match.merchantId,
      offerId: match.offerId,
      networkMerchantId: match.networkMerchantId,
    });
    const minted = session.confirmActivate();
    expect(minted.ok).toBe(true);
    if (!minted.ok) return;
    expect(minted.deeplink.includes("konvy.com")).toBe(false);
    expect(minted.deeplink.includes("involve")).toBe(false);
    expect(minted.deeplink.startsWith("#/merchant-checkout?")).toBe(true);
    expect(minted.deeplink.startsWith("/merchant-checkout")).toBe(false);
    expect(minted.deeplink).toContain(`aff_sub=user_id:${DEMO_USER_ID}`);
    expect(minted.deeplink).toContain(match.detectionEventId);
    expect(session.pendingConfirm).toBeNull();
    expect(session.registeredToolNames()).toContain("open_tracked_checkout");
  });

  it("open_tracked_checkout only surfaces the minted deeplink", () => {
    const session = new ShopSession(CATALOG);
    expect(session.openTrackedCheckout().ok).toBe(false);
    session.matchMerchant({ merchantHint: "Konvy" });
    const match = session.lastMatch!;
    session.activateCashback({
      detectionEventId: match.detectionEventId,
      merchantId: match.merchantId,
      offerId: match.offerId,
      networkMerchantId: match.networkMerchantId,
    });
    const minted = session.confirmActivate();
    expect(minted.ok).toBe(true);
    if (!minted.ok) return;
    const opened = session.openTrackedCheckout();
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    expect(opened.deeplink).toBe(minted.deeplink);
  });

  it("open_tracked_checkout writes the hash onto the current location", () => {
    const session = new ShopSession(CATALOG);
    session.matchMerchant({ merchantHint: "Konvy" });
    const match = session.lastMatch!;
    session.activateCashback({
      detectionEventId: match.detectionEventId,
      merchantId: match.merchantId,
      offerId: match.offerId,
      networkMerchantId: match.networkMerchantId,
    });
    session.confirmActivate();
    const loc = { hash: "" };
    const opened = session.openTrackedCheckout(loc);
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    expect(loc.hash.startsWith("#/merchant-checkout?")).toBe(true);
    expect(loc.hash).toBe(opened.deeplink);
    expect(loc.hash).toContain(`aff_sub=user_id:${DEMO_USER_ID}`);
  });
});
