import {
  checkoutQueryFromLocation,
  parseCheckoutSearch,
} from "./tracking";

export function CheckoutPage() {
  const view = parseCheckoutSearch(checkoutQueryFromLocation(window.location));
  const homeHref = `${import.meta.env.BASE_URL}`;

  return (
    <main className="checkout">
      <p className="eyebrow">Fixture merchant · not a live store</p>
      <h1>{view.merchant}</h1>
      <p className="lede">
        This stall is the stand-in checkout. Attribution is already on the
        URL. An agent that skipped Shop Now would have landed here with none
        of these fields.
      </p>
      <dl className={view.tracked ? "stamp ok" : "stamp bad"}>
        <div>
          <dt>Tracking</dt>
          <dd>{view.trackingLabel}</dd>
        </div>
        <div>
          <dt>aff_sub</dt>
          <dd>{view.affSub || "missing"}</dd>
        </div>
        <div>
          <dt>detection</dt>
          <dd>{view.detection || "missing"}</dd>
        </div>
      </dl>
      <p className="fine">
        Sandbox mint only. No Involve call. No real purchase.
      </p>
      <p>
        <a href={homeHref}>Back to the cash desk</a>
      </p>
    </main>
  );
}
