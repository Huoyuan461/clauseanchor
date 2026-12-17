# DoraHacks submission draft — ClauseAnchor

**Project name:** ClauseAnchor

**Tagline:** Verifiable insurance clauses anchored on Stellar, answered by a pay-per-query agent.

**Description (paste into BUIDL description):**

Insurance contracts are long, and the clauses that decide whether you get paid — waiting periods,
pre-existing-condition exclusions, deductibles — are exactly the ones people miss. When a claim is
disputed, the customer cannot prove what the policy said on the day they bought it.

ClauseAnchor fixes both halves on Stellar:

1. **Tamper-evident policy registry.** The exact clause text is SHA-256 hashed and anchored on
   Stellar via `manageData`. Anyone can read the anchor back from Horizon and verify the policy they
   were sold matches the policy on record, byte for byte. Rewrite one clause and the hash breaks.
2. **Pay-per-query clause agent (x402-style agent payments).** Ask "How long is the waiting
   period?" and the agent replies 402 with a price (0.1 XLM), pay-to address, and a memo binding the
   payment to your question. Pay on Stellar, retry with the tx hash; the server verifies the payment
   on Horizon, then answers with a clause citation. No account, no subscription.

High-risk "red flag" clauses are scored and surfaced first, so the dangerous fine print is the first
thing you see.

**Verified on Stellar testnet** (full output in `docs/demo-output.txt`):
- Anchor tx: b3922727aa0df88b67ff553b486cdc9e70af3ba2df7fe09f21bffa2fbf53a0de
- Payment tx: 23caa106155218165287f49a7ce53b7eb11a75cc4a2795d1c9fab5068d15ec6b
- Insurer demo account: GBMPCSS2CM5QC7EOLUEJVAATHDGCIOT5GJNWTDRWUCGLYGG45CACASLM

**Run it:** `npm install && npm run demo` (testnet, Friendbot-funded, no keys, no real funds);
`npm start` for the web UI; `npm test` for unit tests.

**Honest scope:** sample policy is synthetic; retrieval is deterministic keyword scoring (no LLM key
needed, LLM can slot behind the same interface); anchoring uses account data entries instead of a
Soroban contract so judges can verify with plain Horizon queries. Mainnet is a config change.

**Tags:** AI Agents, Payments, Stablecoins-adjacent consumer finance, Developer Tools
