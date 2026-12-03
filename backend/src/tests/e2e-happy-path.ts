/**
 * End-to-End Happy-Path Verification Script for CareerOS (Demo Student -> All 9 Chapters)
 * Usage: npx tsx src/tests/e2e-happy-path.ts
 */
const BASE = process.env.API_URL ?? 'http://localhost:4000/api';

async function req(path: string, method = 'GET', token?: string, body?: unknown) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json()) as { success: boolean; data?: unknown; error?: unknown };
  if (!res.ok || !json.success) {
    throw new Error(`${method} ${path} failed (${res.status}): ${JSON.stringify(json.error)}`);
  }
  return json.data;
}

async function run() {
  console.log('1. Checking /api/health...');
  await req('/health');

  console.log('2. Creating demo student session...');
  const created = (await req('/students', 'POST', undefined, { display_name: 'E2E Runner' })) as {
    sessionToken: string;
  };
  const token = created.sessionToken;

  console.log('3. Loading Ananya demo persona across all 9 chapters...');
  await req('/demo/load', 'POST', token, { persona: 'ananya' });

  console.log('4. Verifying Base Camp & Plan My Day...');
  const base = (await req('/base-camp', 'GET', token)) as { readiness: { total: number } };
  await req('/base-camp/plan-day', 'POST', token, { minutes: 30 });
  console.log(`   Base Camp Readiness Score: ${base.readiness.total}/100`);

  console.log('5. Verifying 5-Agent Weekly Cycle & Approval...');
  const proposals = (await req('/agent/weekly-cycle', 'POST', token)) as Array<{ id: string }>;
  await req(`/proposals/${proposals[0].id}`, 'PATCH', token, { status: 'approved' });

  console.log('6. Logging out...');
  await req('/auth/logout', 'POST', token);
  console.log('E2E Happy Path PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
