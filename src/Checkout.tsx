export function CheckoutPage() {
  const params = new URLSearchParams(window.location.search);
  const merchant = params.get("merchant") ?? "unknown";
  const detection = params.get("detection") ?? "";
  const affSub = params.get("aff_sub") ?? "";
  const tracked =
    affSub.startsWith("user_id:") && detection.startsWith("det_");

  return (
    <main className="checkout">
      <p className="eyebrow">Fixture merchant · not a live store</p>
      <h1>{merchant}</h1>
      <p className="lede">
        This stall is the stand-in checkout. Attribution is already on the
        URL. An agent that skipped Shop Now would have landed here with none
        of these fields.
      </p>
      <dl className={tracked ? "stamp ok" : "stamp bad"}>
        <div>
          <dt>Tracking</dt>
          <dd>{tracked ? "ON" : "OFF"}</dd>
        </div>
        <div>
          <dt>aff_sub</dt>
          <dd>{affSub || "missing"}</dd>
        </div>
        <div>
          <dt>detection</dt>
          <dd>{detection || "missing"}</dd>
        </div>
      </dl>
      <p className="fine">
        Sandbox mint only. No Involve call. No real purchase.
      </p>
      <p>
        <a href="/">Back to the cash desk</a>
      </p>
    </main>
  );
}
