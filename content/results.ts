const approved = { cash: 22.5, other: 57.1 };

export const firstCrashTest = {
  model: 'Loan model',
  portfolio: 'synthetic 24,000-applicant portfolio',
  run: { seed: '20260811', version: 'v0.3.0' },
  sampledRejections: 300,
  gameablePct: 58,
  approvalRatio: (approved.other / approved.cash).toFixed(1),
  approved,
  defaulted: { cash: 31.1, other: 29.2 },
  example: {
    savings: [4200, 32200],
    cardUsedPct: [48, 32],
    riskScore: [0.349, 0.271],
    costToFake: 120,
    days: 1.1,
    outcome: 'APPROVED',
  },
};

export const runLabel = `seed ${firstCrashTest.run.seed} · ${firstCrashTest.run.version}`;
