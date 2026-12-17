// ClauseAnchor server: policy registry + pay-per-query agent (x402-style).
// GET  /                web UI
// GET  /api/policy      sample policy, hash, red flags
// POST /api/anchor      {secret?} anchor policy hash on testnet (demo account if omitted)
// GET  /api/verify/:pk  read anchored hash back from chain
// POST /api/ask         {question, txHash?} -> 402 until a verified testnet payment is presented
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { SAMPLE_POLICY, policyHash, redFlags, answerQuestion } from './policy.js';
import { newAccount, fundWithFriendbot, anchorPolicyHash, readAnchor, verifyPayment, balance } from './stellar.js';

const PORT = process.env.PORT || 4021;
const PRICE_XLM = process.env.QUERY_PRICE_XLM || '0.1';

// Demo service account: generated at boot, funded by Friendbot, never persisted.
let service = null;
async function ensureService() {
  if (service) return service;
  const acc = newAccount();
  await fundWithFriendbot(acc.publicKey);
  service = acc;
  console.log(`service account ${acc.publicKey} funded on testnet`);
  return service;
}

function memoFor(question) {
  return 'q:' + createHash('sha256').update(question).digest('hex').slice(0, 24);
}

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'content-type': type });
  res.end(type === 'application/json' ? JSON.stringify(body, null, 2) : body);
}
async function bodyJson(req) {
  let data = '';
  for await (const chunk of req) data += chunk;
  return data ? JSON.parse(data) : {};
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/') {
      return send(res, 200, await readFile(new URL('../public/index.html', import.meta.url), 'utf8'), 'text/html');
    }
    if (req.method === 'GET' && url.pathname === '/api/policy') {
      return send(res, 200, { policy: SAMPLE_POLICY, sha256: policyHash(), redFlags: redFlags() });
    }
    if (req.method === 'POST' && url.pathname === '/api/anchor') {
      const svc = await ensureService();
      const r = await anchorPolicyHash(svc.secret, policyHash(), SAMPLE_POLICY.id);
      return send(res, 200, { anchored: true, account: svc.publicKey, txHash: r.hash, ledger: r.ledger, sha256: policyHash(),
        explorer: `https://stellar.expert/explorer/testnet/tx/${r.hash}` });
    }
    if (req.method === 'GET' && url.pathname.startsWith('/api/verify/')) {
      const pk = decodeURIComponent(url.pathname.slice('/api/verify/'.length));
      const onChain = await readAnchor(pk, SAMPLE_POLICY.id);
      return send(res, 200, { account: pk, onChainHash: onChain, localHash: policyHash(), match: onChain === policyHash() });
    }
    if (req.method === 'POST' && url.pathname === '/api/ask') {
      const { question, txHash } = await bodyJson(req);
      if (!question) return send(res, 400, { error: 'question required' });
      const svc = await ensureService();
      const memo = memoFor(question);
      if (!txHash) {
        // x402-style: tell the agent exactly how to pay, then retry with txHash.
        return send(res, 402, { error: 'payment required', priceXLM: PRICE_XLM, payTo: svc.publicKey, memo, network: 'stellar-testnet' });
      }
      const v = await verifyPayment(txHash, svc.publicKey, PRICE_XLM, memo);
      if (!v.ok) return send(res, 402, { error: `payment not verified: ${v.reason}`, priceXLM: PRICE_XLM, payTo: svc.publicKey, memo });
      return send(res, 200, { ...answerQuestion(question), paid: v.amount + ' XLM', payer: v.from, txHash });
    }
    if (req.method === 'GET' && url.pathname === '/api/service') {
      const svc = await ensureService();
      return send(res, 200, { account: svc.publicKey, balanceXLM: await balance(svc.publicKey), priceXLM: PRICE_XLM, network: 'stellar-testnet' });
    }
    return send(res, 404, { error: 'not found' });
  } catch (e) {
    return send(res, 500, { error: String(e.message || e) });
  }
});
server.listen(PORT, () => console.log(`ClauseAnchor listening on http://localhost:${PORT}`));
