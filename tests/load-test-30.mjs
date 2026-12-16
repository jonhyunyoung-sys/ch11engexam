#!/usr/bin/env node
/**
 * Standalone 30-student live load test against a dedicated TEST Google Apps Script deployment.
 *
 * Usage:
 *   node tests/load-test-30.mjs --api <TEST_GAS_WEBAPP_URL> --pin 1234 --grade 6 --class 9
 *
 * WARNING: Use a dedicated test spreadsheet / test deployment URL (or an isolated test class)
 * so student records are never mixed with real classroom data.
 */

import crypto from 'node:crypto';

function parseArgs(argv) {
  const args = { count: 30, grade: 6, classNum: 9, pin: '1234', api: '' };
  for (let i = 2; i < argv.length; i += 1) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === '--api' && v) { args.api = v; i += 1; }
    else if (k === '--pin' && v) { args.pin = v; i += 1; }
    else if (k === '--grade' && v) { args.grade = Number(v) || 6; i += 1; }
    else if (k === '--class' && v) { args.classNum = Number(v) || 9; i += 1; }
    else if (k === '--count' && v) { args.count = Number(v) || 30; i += 1; }
  }
  return args;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function postGas(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body)
  });
  const text = await res.text();
  try {
    return { status: res.status, data: JSON.parse(text) };
  } catch {
    return { status: res.status, data: { ok: false, code: 'BAD_JSON', message: text.slice(0, 200) } };
  }
}

async function submitWithClientRetry(url, payload) {
  const started = Date.now();
  const maxAttempts = 4;
  await sleep(Math.floor(Math.random() * 250));

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const { status, data } = await postGas(url, { action: 'submitExam', payload });
      if (status >= 200 && status < 300 && data && data.ok && data.submission?.submission_id) {
        return {
          ok: true,
          attempts: attempt,
          elapsedMs: Date.now() - started,
          submission: data.submission,
          deduplicated: Boolean(data.deduplicated)
        };
      }
      const retryable = data?.code === 'LOCK_BUSY' || data?.retryable || status >= 500 || status === 429;
      if (!retryable || attempt >= maxAttempts) {
        return {
          ok: false,
          attempts: attempt,
          elapsedMs: Date.now() - started,
          error: `${data?.code || status}: ${data?.message || 'Unknown error'}`
        };
      }
    } catch (err) {
      if (attempt >= maxAttempts) {
        return { ok: false, attempts: attempt, elapsedMs: Date.now() - started, error: err.message };
      }
    }
    const waitMs = Math.min(5000, 600 * Math.pow(2, attempt - 1)) + Math.floor(Math.random() * 1200);
    await sleep(waitMs);
  }
}

async function main() {
  const opts = parseArgs(process.argv);
  if (!opts.api) {
    console.error('Error: --api <TEST_GAS_WEBAPP_URL> is required.');
    process.exit(1);
  }

  console.log(`Warming publicConfig on ${opts.api} ...`);
  const pubRes = await fetch(`${opts.api}?action=publicConfig`, { redirect: 'follow' });
  console.log('publicConfig:', pubRes.status, await pubRes.text());

  const runId = crypto.randomUUID().slice(0, 8);
  const payloads = Array.from({ length: opts.count }, (_, idx) => ({
    grade: opts.grade,
    classNum: opts.classNum,
    studentNum: idx + 1,
    clientSubmissionId: `load_${runId}_s${idx + 1}`,
    answers: {
      q1: { place: '1', transport: 'a' },
      q2: { place: '2', transport: 'b' },
      q3: { place: '3', transport: 'c' },
      q4: ['Bus', 'market', 'behind'],
      q5: ['Subway', 'get', 'off', 'school', 'in front of'],
      q6: ['Bus', 'hospital', 'between', 'and']
    }
  }));

  console.log(`Dispatching ${opts.count} concurrent student submissions (grade=${opts.grade}, class=${opts.classNum})...`);
  const t0 = Date.now();
  const results = await Promise.all(payloads.map((p) => submitWithClientRetry(opts.api, p)));
  const totalMs = Date.now() - t0;

  const okList = results.filter((r) => r.ok);
  const failList = results.filter((r) => !r.ok);
  const times = okList.map((r) => r.elapsedMs).sort((a, b) => a - b);
  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;

  console.log(JSON.stringify({
    totalWallMs: totalMs,
    submitted: opts.count,
    succeeded: okList.length,
    failed: failList.length,
    retriedCount: results.filter((r) => r.attempts > 1).length,
    latencyMs: {
      min: times[0] || 0,
      avg,
      p95: times[Math.floor(times.length * 0.95)] || 0,
      max: times[times.length - 1] || 0
    },
    failures: failList
  }, null, 2));

  if (opts.pin) {
    const teacher = await postGas(opts.api, { action: 'getTeacherData', pin: opts.pin });
    if (teacher.data?.ok) {
      const matched = (teacher.data.submissions || []).filter(
        (s) => String(s.client_submission_id || '').startsWith(`load_${runId}_`)
      );
      console.log(`Verified stored records in spreadsheet for run ${runId}: ${matched.length}/${opts.count}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
