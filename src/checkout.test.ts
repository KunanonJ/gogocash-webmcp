import { describe, expect, it } from "vitest";
import {
  checkoutHref,
  checkoutQueryFromLocation,
  isCheckoutLocation,
  parseCheckoutSearch,
} from "./tracking";

describe("parseCheckoutSearch", () => {
  it("marks tracking ON only with demo aff_sub and a detection id", () => {
    const on = parseCheckoutSearch(
      "merchant=konvy&detection=det_konvy_1&aff_sub=user_id:demo-shopper",
    );
    expect(on.tracked).toBe(true);
    expect(on.trackingLabel).toBe("ON");
    expect(on.merchant).toBe("konvy");
    expect(on.affSub).toBe("user_id:demo-shopper");

    const off = parseCheckoutSearch("merchant=konvy.com");
    expect(off.tracked).toBe(false);
    expect(off.trackingLabel).toBe("OFF");
  });

  it("keeps GitHub Pages project base on the checkout path", () => {
    expect(
      checkoutHref(
        "/merchant-checkout?merchant=konvy&detection=det_x&aff_sub=user_id:demo-shopper",
        "/gogocash-webmcp/",
      ),
    ).toBe(
      "/gogocash-webmcp/#/merchant-checkout?merchant=konvy&detection=det_x&aff_sub=user_id:demo-shopper",
    );
    expect(
      checkoutHref("merchant-checkout?aff_sub=user_id:demo-shopper", "/"),
    ).toBe("/#/merchant-checkout?aff_sub=user_id:demo-shopper");
    expect(
      checkoutHref(
        "#/merchant-checkout?merchant=konvy&detection=det_x&aff_sub=user_id:demo-shopper",
        "/gogocash-webmcp/",
      ),
    ).toBe(
      "/gogocash-webmcp/#/merchant-checkout?merchant=konvy&detection=det_x&aff_sub=user_id:demo-shopper",
    );
  });

  it("reads tracking from a hash checkout URL used on GitHub Pages", () => {
    const loc = {
      pathname: "/gogocash-webmcp/",
      search: "",
      hash: "#/merchant-checkout?merchant=konvy&detection=det_x&aff_sub=user_id:demo-shopper",
    };
    expect(isCheckoutLocation(loc)).toBe(true);
    const view = parseCheckoutSearch(checkoutQueryFromLocation(loc));
    expect(view.tracked).toBe(true);
    expect(view.trackingLabel).toBe("ON");
  });
});
