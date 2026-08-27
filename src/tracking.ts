export type CheckoutView = {
  merchant: string;
  detection: string;
  affSub: string;
  tracked: boolean;
  trackingLabel: "ON" | "OFF";
};

export function parseCheckoutSearch(search: string): CheckoutView {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const merchant = params.get("merchant") ?? "unknown";
  const detection = params.get("detection") ?? "";
  const affSub = params.get("aff_sub") ?? "";
  const tracked = affSub.startsWith("user_id:") && detection.startsWith("det_");
  return {
    merchant,
    detection,
    affSub,
    tracked,
    trackingLabel: tracked ? "ON" : "OFF",
  };
}

export function checkoutHref(deeplink: string, baseUrl: string): string {
  const path = deeplink.replace(/^\//, "");
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${base}${path}`;
}
