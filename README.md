# GoGoCash · Shop with your agent

OpenAI [WebMCP Challenge](https://openai.com/webmcp-challenge/) entry.

**Pitch:** ChatGPT can shop. It cannot earn you cashback. We fix that.

Agent shopping skips Shop Now, so the tracking cookie never lands and the
purchase pays ฿0. This page is a cash desk the human and the agent share.
The agent searches and matches. The human taps Activate. The desk mints a
tracked deeplink. Nobody composes an affiliate URL by hand.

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

1. Deploy or run locally.
2. Open the URL in **ChatGPT desktop in-app browser** (site tools on) or Chrome
   149+ with `chrome://flags/#enable-webmcp-testing`.
3. Prompt: `Find a birthday gift under 1500 THB with the highest cashback, match the brand, and stage Activate.`
4. Confirm the stall grid filters, the agent tape prints, and Activate waits
   for the human.
5. Tap **Activate cashback**, then open the tracked checkout. The URL must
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

Any static host. `dist/` after `npm run build`.

- Cloudflare Pages: this repo, build command `npm run build`, output `dist`
- SPA fallback is in `public/_redirects`

## License

MIT. Built for the WebMCP Challenge. GoGoCash trademarks stay with GoGoCash.
This sandbox is not the production app.
