// Stellar testnet integration: account funding (Friendbot), policy-hash
// anchoring via manageData, pay-per-query payment + verification via Horizon.
import * as StellarSdk from '@stellar/stellar-sdk';

export const HORIZON = process.env.STELLAR_HORIZON || 'https://horizon-testnet.stellar.org';
export const FRIENDBOT = process.env.STELLAR_FRIENDBOT || 'https://friendbot.stellar.org';
const server = new StellarSdk.Horizon.Server(HORIZON);
const PASSPHRASE = StellarSdk.Networks.TESTNET;


async function submitWithRetry(tx) {
  const hash = tx.hash().toString('hex');
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await server.submitTransaction(tx);
      return { hash: r.hash, ledger: r.ledger };
    } catch (e) {
      // Timeout may still have landed: poll by hash before retrying.
      for (let i = 0; i < 6; i++) {
        await new Promise(r => setTimeout(r, 5000));
        try {
          const found = await server.transactions().transaction(hash).call();
          if (found.successful) return { hash, ledger: found.ledger };
        } catch {}
      }
      if (attempt === 3) throw e;
    }
  }
}

export function newAccount() {
  const kp = StellarSdk.Keypair.random();
  return { publicKey: kp.publicKey(), secret: kp.secret() };
}

export async function fundWithFriendbot(publicKey) {
  const res = await fetch(`${FRIENDBOT}?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok) throw new Error(`Friendbot failed: HTTP ${res.status}`);
  return res.json();
}

export async function getAccount(publicKey) {
  return server.loadAccount(publicKey);
}

export async function balance(publicKey) {
  const acc = await getAccount(publicKey);
  const native = acc.balances.find(b => b.asset_type === 'native');
  return native ? native.balance : '0';
}

// Anchor a SHA-256 policy hash on-chain as account data (manageData).
// Key is truncated to Stellar's 64-byte data-entry limit; value holds the hash.
export async function anchorPolicyHash(secret, hashHex, policyId = 'sample-health-2026') {
  const kp = StellarSdk.Keypair.fromSecret(secret);
  const account = await server.loadAccount(kp.publicKey());
  const key = `policy:${policyId}`.slice(0, 64);
  const tx = new StellarSdk.TransactionBuilder(account, { fee: StellarSdk.BASE_FEE, networkPassphrase: PASSPHRASE })
    .addOperation(StellarSdk.Operation.manageData({ name: key, value: Buffer.from(hashHex, 'hex') }))
    .setTimeout(120)
    .build();
  tx.sign(kp);
  const result = await submitWithRetry(tx);
  return { hash: result.hash, ledger: result.ledger, key };
}

// Pay `amount` XLM with a memo that binds the payment to a question hash.
export async function payForQuery(secret, destination, amount, memoText) {
  const kp = StellarSdk.Keypair.fromSecret(secret);
  const account = await server.loadAccount(kp.publicKey());
  const tx = new StellarSdk.TransactionBuilder(account, { fee: StellarSdk.BASE_FEE, networkPassphrase: PASSPHRASE })
    .addOperation(StellarSdk.Operation.payment({
      destination, asset: StellarSdk.Asset.native(), amount: String(amount),
    }))
    .addMemo(StellarSdk.Memo.text(memoText.slice(0, 28)))
    .setTimeout(120)
    .build();
  tx.sign(kp);
  return submitWithRetry(tx);
}

// Verify a payment tx: successful, pays >= amount to destination, memo matches.
export async function verifyPayment(txHash, destination, minAmount, memoText) {
  const tx = await server.transactions().transaction(txHash).call();
  if (!tx.successful) return { ok: false, reason: 'transaction not successful' };
  if (memoText && tx.memo !== memoText.slice(0, 28)) return { ok: false, reason: 'memo mismatch' };
  const ops = await server.operations().forTransaction(txHash).call();
  const pay = ops.records.find(o => o.type === 'payment' && o.to === destination && o.asset_type === 'native');
  if (!pay) return { ok: false, reason: 'no native payment to destination' };
  if (parseFloat(pay.amount) < parseFloat(minAmount)) return { ok: false, reason: 'amount too small' };
  return { ok: true, amount: pay.amount, from: pay.from, ledger: tx.ledger };
}

export async function readAnchor(publicKey, policyId = 'sample-health-2026') {
  const acc = await getAccount(publicKey);
  const key = `policy:${policyId}`.slice(0, 64);
  const raw = acc.data_attr?.[key];
  if (!raw) return null;
  return Buffer.from(raw, 'base64').toString('hex');
}
