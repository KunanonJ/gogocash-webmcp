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

export function checkoutQueryFromLocation(location: {
  search: string;
  hash: string;
  pathname: string;
}): string {
  const hash = location.hash;
  if (hash.includes("?")) {
    return hash.slice(hash.indexOf("?"));
  }
  return location.search;
}

export function isCheckoutLocation(location: {
  pathname: string;
  hash: string;
}): boolean {
  const path = location.pathname.replace(/\/$/, "");
  if (path.endsWith("/merchant-checkout")) return true;
  return location.hash.startsWith("#/merchant-checkout");
}

export function checkoutHref(deeplink: string, baseUrl: string): string {
  const queryIndex = deeplink.indexOf("?");
  const query = queryIndex >= 0 ? deeplink.slice(queryIndex) : "";
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${base}#/merchant-checkout${query}`;
}

export function applyMintedCheckoutHash(
  deeplink: string,
  loc: { hash: string },
): void {
  loc.hash = deeplink.startsWith("#") ? deeplink : `#${deeplink.replace(/^\//, "")}`;
}
