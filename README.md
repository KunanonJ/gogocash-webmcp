# GoGoCash · Shop with your agent

OpenAI [WebMCP Challenge](https://openai.com/webmcp-challenge/) entry.
Devpost: https://webmcp.devpost.com/

**Pitch:** ChatGPT can shop. It cannot earn you cashback. We fix that.

**Live app:** https://mygogocash.github.io/gogocash-webmcp/

Agent shopping skips Shop Now, so the tracking cookie never lands and the
purchase pays ฿0. This page is a cash desk the human and the agent share.
The agent searches and matches. The human taps Activate. The desk mints a
tracked deeplink. Nobody composes an affiliate URL by hand.

## Why this use case is a strong fit for WebMCP

Cashback only exists if the shopper opens a **minted** tracking link before
checkout. A backend MCP server that talks to an affiliate API bypasses the
page, so the human never sees rate, fee, or Max cap, and the agent can mint
silently. WebMCP keeps the work **on the live signed-in page**: tools update
the stall grid, bind a detection event, and stage Activate. The browser still
shows the same catalog the person is looking at. That is the human-in-the-loop
shape WebMCP was designed for, not a screenshot agent guessing Shop Now.

## How it creates a better user experience

Without site tools, an agent either clicks around the DOM (slow, wrong brand)
or skips GoGoCash entirely (฿0 cashback). With site tools the grid filters in
place, compact rates stay `8%` not `Up to 8%`, and a confirm sheet shows fee
plus Max cap before anything is minted. The shopper stays in control of the
money click. The agent tape prints each call so the person can see what ran.

## What people and agents can do together

People browse stalls, read the confirm sheet, and tap **Activate cashback**.
Agents search/filter the catalog, match a confident brand, and stage Activate
with ids from `match_merchant`. Together they produce a tracked checkout URL
that contains `aff_sub=user_id:demo-shopper`. That was difficult before:
agents could shop, but they could not keep attribution without scraping the
Shop Now button or composing a merchant URL (which earns nothing).

## How we implemented WebMCP

The page calls `document.modelContext.registerTool` with `name`,
`description`, `inputSchema`, and `execute` for each live tool. Write tools
are not dumped on load. `activate_cashback` is registered only after a
confident `match_merchant`. `open_tracked_checkout` is registered only after
the human confirms. `execute` handlers call the same `ShopSession` methods
the inspector buttons use, then refresh the registered set. Chrome
`readOnlyHint` marks search/filter/show as read-only. Activate never mints;
`confirmActivate` is not a site tool.

## What this is

- Public sandbox. Twelve fixture brands. Demo shopper already signed in.
- **No live Involve mint. No production API. No real money movement.**
- Same activation policy as GoGoCash: confirm, then mint; refuse guessed ids.

Live tools (stateful, not dumped on load):

| Tool | When it exists | Side effect |
|---|---|---|
| `search_offers` / `filter_catalog` | always | Updates the grid |
| `show_offer` | always | Scrolls and highlights a stall |
| `match_merchant` | always | Binds detection ids. Refuses ambiguous brands |
| `activate_cashback` | after a confident match | Opens the confirm sheet. Does **not** mint |
| `open_tracked_checkout` | after the human confirms | Surfaces the minted deeplink only |

Cashback labels are compact (`8%`, never `Up to 8%`). Net preview applies the
system fee, then Max cap.

## How to test

1. Open https://mygogocash.github.io/gogocash-webmcp/ in **ChatGPT desktop
   in-app browser** (site tools on) or Chrome 149+ with
   `chrome://flags/#enable-webmcp-testing`.
2. Prompt: `Find a birthday gift under 1500 THB with the highest cashback, match the brand, and stage Activate.`
3. Confirm the stall grid filters, the agent tape prints, and Activate waits
   for the human.
4. Tap **Activate cashback**, then open the tracked checkout. The URL must
   contain `aff_sub=user_id:demo-shopper` and must not be a raw merchant host.

The Agent tape inspector can run the same loop without ChatGPT.

No login. Demo shopper is `demo-shopper`.

## Local

```bash
npm ci
npm test
npm run dev
```

Then http://localhost:5173

```bash
npm run build
npm run preview
```

## Deploy

Public repo: https://github.com/mygogocash/gogocash-webmcp

GitHub Pages is the live URL above (`BASE_PATH=/gogocash-webmcp/` on the
Pages build). Any static host also works: `dist/` after `npm run build`.
SPA fallback: `public/_redirects` (Cloudflare/Netlify) and `dist/404.html`
(GitHub Pages).

## License

MIT. Built for the WebMCP Challenge. GoGoCash trademarks stay with GoGoCash.
This sandbox is not the production app.
