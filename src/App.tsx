import { useEffect, useMemo, useRef, useState } from "react";
import { ShopSession, formatCashbackRate } from "./engine";
import { checkoutHref } from "./tracking";
import { attachWebMcp, executeSiteTool } from "./webmcp";

export function App() {
  const sessionRef = useRef(new ShopSession());
  const handleRef = useRef<{
    refresh: () => Promise<void>;
    dispose: () => void;
  } | null>(null);
  const [, setTick] = useState(0);
  const session = sessionRef.current;
  const [webmcpOn, setWebmcpOn] = useState(false);
  const [inspectorError, setInspectorError] = useState<string | null>(null);

  const rerender = () => {
    setTick((value) => value + 1);
  };

  const bump = () => {
    rerender();
    void handleRef.current?.refresh();
  };

  useEffect(() => {
    let disposed = false;
    void attachWebMcp(sessionRef.current, { onChange: rerender }).then((next) => {
      if (disposed) {
        next?.dispose();
        return;
      }
      if (!next) {
        setWebmcpOn(false);
        return;
      }
      setWebmcpOn(true);
      handleRef.current = next;
    });
    return () => {
      disposed = true;
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, []);

  const run = (name: string, input: Record<string, unknown> = {}) => {
    setInspectorError(null);
    const result = executeSiteTool(session, name, input);
    bump();
    if (
      result &&
      typeof result === "object" &&
      "ok" in result &&
      result.ok === false &&
      "reason" in result
    ) {
      setInspectorError(String(result.reason));
    }
    return result;
  };

  const highlighted = session.highlightedMerchantId;
  const cardRefs = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    if (!highlighted) return;
    cardRefs.current.get(highlighted)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [highlighted]);

  const tools = session.registeredToolNames();
  const pending = session.pendingConfirm;

  const example = useMemo(
    () => [
      {
        label: "Birthday gift under ฿1,500",
        run: () =>
          run("filter_catalog", {
            query: "birthday gift",
            maxPriceTHB: 1500,
            sort: "highest_cashback",
          }),
      },
      {
        label: "Match Konvy",
        run: () => run("match_merchant", { merchantHint: "Konvy" }),
      },
      {
        label: "Ask to Activate",
        run: () => {
          const match = session.lastMatch;
          if (!match) {
            setInspectorError("Match a merchant first.");
            return;
          }
          run("activate_cashback", {
            detectionEventId: match.detectionEventId,
            merchantId: match.merchantId,
            offerId: match.offerId,
            networkMerchantId: match.networkMerchantId,
          });
        },
      },
    ],
    [session],
  );

  return (
    <div className="desk">
      <header className="mast">
        <p className="eyebrow">
          Sandbox · 12 fixture brands · no live Involve mint
        </p>
        <h1>
          ChatGPT can shop.
          <span> It cannot earn you cashback.</span>
        </h1>
        <p className="lede">
          You and the agent share this cash desk. The agent can search, match,
          and stage Activate. You tap the stamp. Shop Now mints a tracked
          deeplink. Skipping that click is why agent shopping currently pays
          ฿0.
        </p>
        <div className="pills">
          <span className="pill">{session.demoUserName}</span>
          <span className={webmcpOn ? "pill on" : "pill"}>
            {webmcpOn ? "Site tools live" : "Open in ChatGPT browser"}
          </span>
          <span className="pill">{tools.length} tools</span>
        </div>
      </header>

      <div className="board">
        <section className="grid-wrap" aria-label="Catalog">
          {session.visibleOffers.length === 0 ? (
            <p className="empty">No stalls match. Clear the filter or ask for another gift.</p>
          ) : (
            <ul className="stalls">
              {session.visibleOffers.map((row) => {
                const offer = row.offer;
                const active = highlighted === offer.merchantId;
                const gift = row.matchedGifts[0];
                return (
                  <li key={offer.merchantId}>
                    <article
                      className={active ? "stall on" : "stall"}
                      ref={(node) => {
                        if (node) cardRefs.current.set(offer.merchantId, node);
                        else cardRefs.current.delete(offer.merchantId);
                      }}
                    >
                      <div
                        className="mark"
                        style={{ background: offer.paper, color: offer.ink }}
                        aria-hidden="true"
                      >
                        {offer.mark}
                      </div>
                      <div className="stall-body">
                        <p className="brand">{offer.merchantName}</p>
                        <p className="cat">{offer.category}</p>
                        <p className="rate">{row.rateLabel}</p>
                        {gift ? (
                          <p className="gift">
                            {gift.title} · ฿{gift.priceTHB.toLocaleString("en-TH")}
                            <span>
                              {" "}
                              est. net ฿{row.estimatedNetTHB.toLocaleString("en-TH")}
                            </span>
                          </p>
                        ) : null}
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="tape" aria-label="Agent receipt">
          <p className="tape-title">Agent tape</p>
          <p className="tape-sub">Each site tool prints here. The shopper stays in view.</p>
          <ol className="tools">
            {tools.map((name) => (
              <li key={name}>
                <code>{name}</code>
              </li>
            ))}
          </ol>
          <ol className="lines">
            {session.receipt.length === 0 ? (
              <li className="muted">Waiting for a tool call.</li>
            ) : (
              session.receipt.map((line, index) => (
                <li key={`${line.at}-${index}`}>
                  <code>{line.tool}</code>
                  <span>{line.detail}</span>
                </li>
              ))
            )}
          </ol>
          <div className="inspector">
            <p>Inspector</p>
            {example.map((item) => (
              <button key={item.label} type="button" onClick={item.run}>
                {item.label}
              </button>
            ))}
            {inspectorError ? <p className="err">{inspectorError}</p> : null}
          </div>
        </aside>
      </div>

      {pending ? (
        <div className="sheet-root" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="sheet">
            <p className="eyebrow">Human confirmation required</p>
            <h2 id="confirm-title">Activate {pending.merchantName}?</h2>
            <dl>
              <div>
                <dt>Rate</dt>
                <dd>{pending.rateLabel}</dd>
              </div>
              <div>
                <dt>Cashback fee</dt>
                <dd>{formatCashbackRate(pending.systemFeePercent)}</dd>
              </div>
              <div>
                <dt>Max cap</dt>
                <dd>
                  {pending.maxCapTHB == null
                    ? "None disclosed"
                    : `฿${pending.maxCapTHB.toLocaleString("en-TH")}`}
                </dd>
              </div>
              <div>
                <dt>Estimated net</dt>
                <dd>฿{pending.preview.netTHB.toLocaleString("en-TH")}</dd>
              </div>
            </dl>
            {pending.sampleGift ? (
              <p className="gift">
                Sample: {pending.sampleGift.title} at ฿
                {pending.sampleGift.priceTHB.toLocaleString("en-TH")}
              </p>
            ) : null}
            <p className="fine">
              The agent staged this sheet. Minting waits for you. The deeplink
              is issued by the desk, never typed by the model.
            </p>
            <div className="actions">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  session.confirmActivate();
                  bump();
                }}
              >
                Activate cashback
              </button>
              <button
                type="button"
                onClick={() => {
                  session.dismissConfirm();
                  bump();
                }}
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {session.minted && !pending ? (
        <div className="mint-bar">
          <p>
            Tracked link ready. Attribution is on the URL.
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => {
              const opened = session.openTrackedCheckout();
              bump();
              if (opened.ok) {
                window.location.assign(
                  checkoutHref(opened.deeplink, import.meta.env.BASE_URL),
                );
              }
            }}
          >
            Open tracked checkout
          </button>
        </div>
      ) : null}
    </div>
  );
}
