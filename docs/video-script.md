# Demo video script (optional per rules, ~2 min, screen recording + English voiceover/TTS)

1. (0:00) Hook: "Your insurance policy is 40 pages. Three clauses decide if you get paid.
   And if the insurer quietly rewrites them, you'd never know."
2. (0:15) Show web UI policy card, red-flag clauses highlighted. "ClauseAnchor hashes the exact
   clause text and anchors it on Stellar."
3. (0:35) Click "Anchor policy hash", open stellar.expert tx. "That's the policy fingerprint,
   on-chain, timestamped. Rewrite one word and it no longer matches."
4. (0:55) Terminal: `npm run demo`. Narrate Friendbot funding, anchor, read-back match = YES.
5. (1:20) Ask question, show HTTP 402 payment instructions, then payment tx and verified answer
   citing Clause 3.1. "No account, no subscription — the agent gets paid per answer in XLM,
   verified on Horizon before it speaks."
6. (1:45) Close: "ClauseAnchor: insurance fine print you can verify, and an agent that answers
   for fractions of a cent. Built on Stellar testnet; mainnet is a config change."
