// One-command end-to-end demo on Stellar testnet (no real funds):
//   npm run demo
// 1) creates + Friendbot-funds a demo account
// 2) anchors the sample policy hash on-chain (manageData)
// 3) reads the anchor back and verifies it matches
// 4) pays 0.1 testnet XLM for a clause question and verifies the payment
// 5) prints tx hashes judges can check on stellar.expert (testnet)
import { createHash } from 'node:crypto';
import { SAMPLE_POLICY, policyHash, redFlags, answerQuestion } from './policy.js';
import { newAccount, fundWithFriendbot, anchorPolicyHash, readAnchor, payForQuery, verifyPayment } from './stellar.js';

const explorer = h => `https://stellar.expert/explorer/testnet/tx/${h}`;

console.log('ClauseAnchor demo — Stellar testnet\n');
const insurer = newAccount();
const customer = newAccount();
console.log('funding demo accounts via Friendbot...');
await fundWithFriendbot(insurer.publicKey);
await fundWithFriendbot(customer.publicKey);
console.log('insurer account :', insurer.publicKey);
console.log('customer account:', customer.publicKey);

const hash = policyHash();
console.log('\npolicy:', SAMPLE_POLICY.title);
console.log('sha256:', hash);
console.log('red-flag clauses:', redFlags().map(c => c.no).join(', '));

const anchor = await anchorPolicyHash(insurer.secret, hash, SAMPLE_POLICY.id);
console.log('\nanchored on-chain, tx:', anchor.hash);
console.log(explorer(anchor.hash));

const onChain = await readAnchor(insurer.publicKey, SAMPLE_POLICY.id);
console.log('read back from chain:', onChain);
console.log('match:', onChain === hash ? 'YES — policy text is tamper-evident' : 'NO');

const question = 'How long is the waiting period before illness benefits start?';
const memo = 'q:' + createHash('sha256').update(question).digest('hex').slice(0, 24);
console.log('\nquestion:', question);
const pay = await payForQuery(customer.secret, insurer.publicKey, '0.1', memo);
console.log('paid 0.1 testnet XLM, tx:', pay.hash);
console.log(explorer(pay.hash));
const v = await verifyPayment(pay.hash, insurer.publicKey, '0.1', memo);
console.log('payment verified:', v.ok, v.ok ? `(${v.amount} XLM from ${v.from})` : v.reason);
console.log('answer:', answerQuestion(question).answer);
console.log('\ndemo complete.');
