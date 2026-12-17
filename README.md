# ClauseAnchor

**Verifiable insurance clauses on Stellar — anchored on-chain, answered by a pay-per-query agent.**

Insurance contracts are long, and the clauses that decide whether you get paid — waiting periods,
pre-existing-condition exclusions, deductibles — are exactly the ones people miss. Worse, when a
claim is disputed, the customer has no way to prove what the policy said on the day they bought it.

ClauseAnchor fixes both halves:

1. **Tamper-evident policy registry.** The exact clause text is SHA-256 hashed and anchored on
   Stellar (`manageData`). Anyone can read the anchor back from Horizon and verify the policy they
   were sold is byte-for-byte the policy on record. Rewrite one clause and the hash no longer matches.
2. **Pay-per-query clause agent (x402-style).** Ask a plain-language question — *"How long is the
   waiting period?"* — and the agent replies `402 Payment Required` with a price (0.1 XLM), a pay-to
   address, and a memo binding the payment to your question. Pay on Stellar, retry with the tx hash,
   and the server verifies the payment on Horizon before answering with a clause citation. No account,
   no subscription, no card — agent payments the way 2026 Stellar intended.

Red-flag clauses (high-risk traps) are scored and surfaced up front, so the dangerous fine print is
the first thing you see, not the last.

## Run it (Stellar testnet, no real funds, no API keys)

```bash
npm install
npm run demo   # end-to-end: fund accounts, anchor policy, verify, pay, answer
npm start      # web UI + API on http://localhost:4021
npm test       # unit tests
```

`npm run demo` creates two testnet accounts, funds them with Friendbot, anchors the sample policy,
reads the anchor back, pays 0.1 testnet XLM for a clause question, verifies the payment, and prints
the answer. Everything runs against public testnet infrastructure.

## Verified on Stellar testnet

From a real demo run (see `docs/demo-output.txt`):

- Policy anchor tx: `b3922727aa0df88b67ff553b486cdc9e70af3ba2df7fe09f21bffa2fbf53a0de`
  ([stellar.expert](https://stellar.expert/explorer/testnet/tx/b3922727aa0df88b67ff553b486cdc9e70af3ba2df7fe09f21bffa2fbf53a0de))
- Pay-per-query tx: `23caa106155218165287f49a7ce53b7eb11a75cc4a2795d1c9fab5068d15ec6b`
  ([stellar.expert](https://stellar.expert/explorer/testnet/tx/23caa106155218165287f49a7ce53b7eb11a75cc4a2795d1c9fab5068d15ec6b))
- Insurer demo account: `GBMPCSS2CM5QC7EOLUEJVAATHDGCIOT5GJNWTDRWUCGLYGG45CACASLM`
- Policy SHA-256: `df85d04162f665447d9c6c6bc2050d42f3f9e50b5b1dab5f73f070b016634299`

## API

| Endpoint | What it does |
|---|---|
| `GET /api/policy` | Sample policy, its SHA-256, red-flag clauses |
| `POST /api/anchor` | Anchor the policy hash on testnet, returns tx hash |
| `GET /api/verify/:publicKey` | Read the anchored hash back from chain and compare |
| `POST /api/ask` `{question, txHash?}` | 402 + payment instructions until a verified payment is presented, then a cited answer |
| `GET /api/service` | Service account, balance, price |

## How it works

```
Insurer ──manageData(policy hash)──▶ Stellar testnet
Customer ──question──▶ Agent ──402: pay 0.1 XLM, memo=q:<hash>──▶ Customer
Customer ──payment tx──▶ Stellar ──verify via Horizon──▶ Agent ──cited answer──▶ Customer
Anyone ──read anchor, re-hash policy──▶ match = policy never rewritten
```

- `src/policy.js` — sample policy, hashing, red-flag scoring, deterministic clause retrieval
  (no LLM key needed; swap in an LLM behind the same interface for production).
- `src/stellar.js` — Friendbot funding, `manageData` anchoring, payments, Horizon verification,
  submit-with-retry that polls by tx hash so a network timeout never double-submits.
- `src/server.js` — zero-dependency HTTP server + web UI (`public/index.html`).
- `src/demo.js` — one-command end-to-end proof.

## Honest scope

Built during Stellar Hacks: Full Orbit. The sample policy is synthetic demo data; retrieval is
keyword-scored (deterministic, offline) rather than LLM-based; anchoring uses account data entries
rather than a Soroban contract — deliberately, so judges can verify everything with plain Horizon
queries. Mainnet deployment is a config change (`STELLAR_HORIZON` + real funding), not a rewrite.

## License

MIT
