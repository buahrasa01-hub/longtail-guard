# LongTail Guard 🦎

A grounded guard agent for Solana long-tail holders, built for the Superteam × CoinGecko **Long Tail** hackathon (AI Agents track), Dec 2026.

Paste a Solana wallet: the agent reads SOL + SPL balances from Solana mainnet RPC, prices every holding with the CoinGecko API, runs a deterministic risk engine (concentration, stablecoin buffer, long-tail count, unpriced/untracked tokens), and writes a memo in which **every number is traceable** to CoinGecko prices × on-chain balances. Unpriced tokens are flagged and excluded — never estimated. A second mode does token due diligence from a mint address (CoinGecko market data + Solana mint account check).

## Run it (judge path)
```bash
node test.mjs     # offline unit tests, no network
node server.mjs   # http://localhost:3000  (zero dependencies, Node >= 18)
```
Click **Demo wallet** or **Demo: USDC mint**. No API key required (CoinGecko public API); set `COINGECKO_API_KEY` (Analyst/Pro) or `COINGECKO_DEMO_KEY` in the environment for higher limits — see `.env.example`. Never commit real keys.

## How CoinGecko API is used
- `GET /simple/price?ids=solana` — SOL price.
- `GET /coins/solana/contract/{mint}` — per-token identity + USD price for wallet pricing, and full market data (price, market cap, 24h volume, 24h/7d change) for due diligence.
- CoinGecko data drives every valuation and risk flag; attribution "Data by CoinGecko" is shown in UI and API responses.

## How Solana is used
- Solana mainnet RPC `getBalance` + `getTokenAccountsByOwner` (jsonParsed) read live wallet holdings.
- `getAccountInfo` + `getTokenSupply` verify mint existence, decimals and supply on-chain.
- The product is Solana-native: long-tail SPL tokens are exactly what it guards.

## Why it fits the rubric
- **Usefulness:** retail Solana holders cannot tell what their long-tail bag is worth or how concentrated/illiquid it is.
- **CoinGecko data at work:** pricing + market data are the core, not decoration.
- **Execution:** zero-dependency, runs from README, offline tests, graceful upstream errors.
- **Solana integration:** live RPC balances + mint checks.
- **Grounded agent:** deterministic engine, cited figures, no invented numbers, no fabricated results.

## Architecture
`lib.mjs` risk engine (pure, unit-tested) · `server.mjs` node:http API (`/api/wallet`, `/api/token`, `/api/health`) with 60s cache + 25s timeouts · `public/index.html` single-file UI, no external assets.

Built during the hackathon window (from 1 Dec 2026). Prototype assisted by Kiro CLI; final build verified end-to-end against live CoinGecko + Solana mainnet.

## Demo
- Video (69s, English AI narration): `demo.mp4`
- Screenshots: `screenshots/wallet-result.png` (live wallet guard), `screenshots/token-result.png` (live USDC due diligence), `screenshots/home.png`
- Judge shortcut: open `/?demo=wallet` or `/?demo=token` to auto-run the live demo.
