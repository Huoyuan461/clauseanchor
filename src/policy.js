// Sample policy + deterministic clause retrieval and red-flag scoring.
// No LLM key required: retrieval is keyword-scored so judges can run offline.
import { createHash } from 'node:crypto';

export const SAMPLE_POLICY = {
  id: 'sample-health-2026',
  title: 'Sample Health Policy (demo)',
  clauses: [
    { no: '3.1', topic: 'waiting period', text: 'Benefits for illness begin after a 90-day waiting period from the policy start date. Accidents are covered from day one.', risk: 'high' },
    { no: '4.2', topic: 'exclusions', text: 'Pre-existing conditions diagnosed before enrollment are excluded for the first two policy years.', risk: 'high' },
    { no: '5.1', topic: 'claim filing', text: 'Claims must be filed within 30 days of discharge with itemized invoices and medical records.', risk: 'medium' },
    { no: '5.4', topic: 'claim payout', text: 'Approved claims are paid within 10 business days to the policyholder bank account.', risk: 'low' },
    { no: '6.1', topic: 'renewal', text: 'The insurer may adjust premiums at renewal based on age band and claims history; coverage itself is guaranteed renewable.', risk: 'medium' },
    { no: '7.3', topic: 'deductible', text: 'An annual deductible of 10,000 applies before reimbursement; the deductible does not apply to outpatient visits.', risk: 'high' },
    { no: '8.1', topic: 'hospital network', text: 'Treatment outside the designated hospital network is reimbursed at 60% of eligible costs.', risk: 'medium' },
    { no: '9.2', topic: 'cancellation', text: 'Cancelling after the 15-day cooling-off period refunds only the unused premium minus a handling fee.', risk: 'medium' },
  ],
};

export function policyHash(policy = SAMPLE_POLICY) {
  const canonical = policy.clauses.map(c => `${c.no}|${c.topic}|${c.text}`).join('\n');
  return createHash('sha256').update(canonical).digest('hex');
}

export function redFlags(policy = SAMPLE_POLICY) {
  return policy.clauses.filter(c => c.risk === 'high');
}

const STOP = new Set('the a an is are do does what when how much many i my me to of in on for and or'.split(' '));
export function answerQuestion(question, policy = SAMPLE_POLICY) {
  const words = question.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w));
  let best = null, bestScore = 0;
  for (const c of policy.clauses) {
    const hay = `${c.topic} ${c.text}`.toLowerCase();
    const score = words.reduce((s, w) => s + (hay.includes(w) ? 1 : 0), 0);
    if (score > bestScore) { bestScore = score; best = c; }
  }
  if (!best || bestScore === 0) {
    return { answered: false, answer: 'I could not find a clause that answers that. Try asking about the waiting period, exclusions, deductible, or claim filing.', clause: null };
  }
  return {
    answered: true,
    answer: `Clause ${best.no} (${best.topic}): ${best.text}`,
    clause: best.no, topic: best.topic, risk: best.risk,
  };
}
