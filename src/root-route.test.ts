import { describe, expect, it } from "vitest";
import { isCheckoutLocation } from "./tracking";

describe("hash checkout remount", () => {
  it("treats a hash-only jump from the desk as checkout", () => {
    expect(
      isCheckoutLocation({
        pathname: "/",
        hash: "#/merchant-checkout?merchant=konvy&detection=det_x&aff_sub=user_id:demo-shopper",
      }),
    ).toBe(true);
    expect(isCheckoutLocation({ pathname: "/", hash: "" })).toBe(false);
  });
});
