import { test } from 'node:test';
import assert from 'node:assert';
import { policyHash, redFlags, answerQuestion, SAMPLE_POLICY } from '../src/policy.js';

test('hash is stable 64-hex', () => {
  assert.match(policyHash(), /^[0-9a-f]{64}$/);
  assert.equal(policyHash(), policyHash());
});
test('hash changes if a clause is rewritten', () => {
  const tampered = structuredClone(SAMPLE_POLICY);
  tampered.clauses[0].text = 'Benefits start immediately.';
  assert.notEqual(policyHash(tampered), policyHash());
});
test('red flags are the high-risk clauses', () => {
  assert.deepEqual(redFlags().map(c => c.no), ['3.1', '4.2', '7.3']);
});
test('answers waiting-period question with clause citation', () => {
  const a = answerQuestion('How long is the waiting period?');
  assert.equal(a.answered, true); assert.equal(a.clause, '3.1');
});
test('honest refusal on unknown topic', () => {
  assert.equal(answerQuestion('What is the weather on Mars?').answered, false);
});
