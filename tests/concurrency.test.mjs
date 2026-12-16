import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, MessageChannel, receiveMessageOnPort } from 'node:worker_threads';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const currentCodeGs = fs.readFileSync(path.join(rootDir, 'gas', 'Code.gs'), 'utf8');

/**
 * High-fidelity Apps Script runtime + Sheets RPC simulator with real blocking
 * ScriptLock contention across Node worker_threads.
 */
function createGasHarness(codeText, latency = { readMs: 75, writeMs: 165, flushMs: 90, metaMs: 35 }) {
  const sheets = new Map();
  const cacheStore = new Map();
  const rpcLog = [];

  // Shared lock state: [0] = 0 (unlocked) or 1 (locked)
  const lockSab = new SharedArrayBuffer(4);
  const lockView = new Int32Array(lockSab);

  function ensureArray2D(rows, cols) {
    return rows.map((r) => {
      const copy = r.slice();
      while (copy.length < cols) copy.push('');
      return copy;
    });
  }

  function makeSheetState(name) {
    return {
      name,
      maxRows: 100,
      data: [] // 0-indexed rows of arrays
    };
  }

  function getLastRow(sh) {
    for (let r = sh.data.length - 1; r >= 0; r -= 1) {
      if (sh.data[r] && sh.data[r].some((v) => v !== '' && v !== null && v !== undefined)) {
        return r + 1;
      }
    }
    return 0;
  }

  function getLastCol(sh) {
    let maxC = 0;
    for (let r = 0; r < sh.data.length; r += 1) {
      const row = sh.data[r] || [];
      for (let c = row.length - 1; c >= 0; c -= 1) {
        if (row[c] !== '' && row[c] !== null && row[c] !== undefined) {
          if (c + 1 > maxC) maxC = c + 1;
          break;
        }
      }
    }
    return maxC;
  }

  function execRpcSync(req) {
    const { op, sheetName, row, col, numRows, numCols, values, count, key, val, ttl } = req;
    let delayMs = 0;
    let result = null;

    if (op === 'cacheGet') {
      const item = cacheStore.get(key);
      if (item && item.expiresAt > Date.now()) {
        result = item.val;
      } else {
        if (item) cacheStore.delete(key);
        result = null;
      }
      delayMs = 5;
    } else if (op === 'cachePut') {
      cacheStore.set(key, { val: String(val), expiresAt: Date.now() + (Number(ttl) || 60) * 1000 });
      delayMs = 5;
    } else if (op === 'cacheRemove') {
      cacheStore.delete(key);
      delayMs = 5;
    } else if (op === 'getSheetByName') {
      delayMs = latency.metaMs;
      result = sheets.has(sheetName);
    } else if (op === 'insertSheet') {
      delayMs = latency.writeMs;
      if (!sheets.has(sheetName)) {
        sheets.set(sheetName, makeSheetState(sheetName));
      }
      result = true;
    } else if (op === 'getLastRow') {
      delayMs = latency.metaMs;
      const sh = sheets.get(sheetName);
      result = sh ? getLastRow(sh) : 0;
    } else if (op === 'getLastColumn') {
      delayMs = latency.metaMs;
      const sh = sheets.get(sheetName);
      result = sh ? getLastCol(sh) : 0;
    } else if (op === 'getMaxRows') {
      delayMs = 5;
      const sh = sheets.get(sheetName);
      result = sh ? sh.maxRows : 100;
    } else if (op === 'insertRowsAfter') {
      delayMs = latency.metaMs;
      const sh = sheets.get(sheetName);
      if (sh) sh.maxRows += Number(count) || 50;
      result = true;
    } else if (op === 'getValues') {
      delayMs = latency.readMs;
      const sh = sheets.get(sheetName);
      const out = [];
      for (let r = 0; r < numRows; r += 1) {
        const srcRow = (sh && sh.data[row - 1 + r]) || [];
        const slice = [];
        for (let c = 0; c < numCols; c += 1) {
          const cell = srcRow[col - 1 + c];
          slice.push(cell === undefined ? '' : cell);
        }
        out.push(slice);
      }
      result = out;
    } else if (op === 'setValues') {
      delayMs = latency.writeMs;
      const sh = sheets.get(sheetName);
      if (sh) {
        const norm = ensureArray2D(values, numCols);
        for (let r = 0; r < numRows; r += 1) {
          const targetIdx = row - 1 + r;
          while (sh.data.length <= targetIdx) sh.data.push([]);
          for (let c = 0; c < numCols; c += 1) {
            sh.data[targetIdx][col - 1 + c] = norm[r][c];
          }
        }
        if (sh.data.length > sh.maxRows) sh.maxRows = sh.data.length;
      }
      result = true;
    } else if (op === 'appendRow') {
      delayMs = latency.writeMs;
      const sh = sheets.get(sheetName);
      if (sh) {
        const nextIdx = getLastRow(sh);
        while (sh.data.length <= nextIdx) sh.data.push([]);
        sh.data[nextIdx] = values.slice();
        if (sh.data.length > sh.maxRows) sh.maxRows = sh.data.length;
      }
      result = true;
    } else if (op === 'deleteRow') {
      delayMs = latency.writeMs;
      const sh = sheets.get(sheetName);
      if (sh && row >= 1 && row <= sh.data.length) {
        sh.data.splice(row - 1, 1);
      }
      result = true;
    } else if (op === 'flush') {
      delayMs = latency.flushMs;
      result = true;
    }

    rpcLog.push({
      ts: Date.now(),
      workerId: req.workerId,
      inLock: Boolean(req.inLock),
      op,
      sheetName: sheetName || '',
      delayMs
    });

    return { result, delayMs };
  }

  const workerScript = `
    const { parentPort, workerData } = require('node:worker_threads');
    const { receiveMessageOnPort } = require('node:worker_threads');
    const vm = require('node:vm');
    const crypto = require('node:crypto');

    const { codeText, workerId, lockSab, rpcPort, sigSab } = workerData;
    const lockView = new Int32Array(lockSab);
    const sigView = new Int32Array(sigSab);
    let inLock = false;

    function rpc(op, extra = {}) {
      Atomics.store(sigView, 0, 0);
      parentPort.postMessage({ op, workerId, inLock, ...extra });
      while (Atomics.load(sigView, 0) === 0) {
        Atomics.wait(sigView, 0, 0, 50);
      }
      const msg = receiveMessageOnPort(rpcPort);
      return msg ? msg.message.result : null;
    }

    function makeRange(sheetName, row, col, numRows, numCols) {
      return {
        getValues() { return rpc('getValues', { sheetName, row, col, numRows, numCols }); },
        setValues(values) { rpc('setValues', { sheetName, row, col, numRows, numCols, values }); return this; },
        setFontWeight() { return this; }
      };
    }

    function makeSheet(sheetName) {
      return {
        getLastRow() { return rpc('getLastRow', { sheetName }); },
        getLastColumn() { return rpc('getLastColumn', { sheetName }); },
        getMaxRows() { return rpc('getMaxRows', { sheetName }); },
        insertRowsAfter(pos, count) { return rpc('insertRowsAfter', { sheetName, pos, count }); },
        getRange(row, col, numRows = 1, numCols = 1) { return makeRange(sheetName, row, col, numRows, numCols); },
        appendRow(values) { return rpc('appendRow', { sheetName, values }); },
        deleteRow(row) { return rpc('deleteRow', { sheetName, row }); },
        setFrozenRows() {}
      };
    }

    const sandbox = {
      console,
      Date,
      Math,
      Number,
      String,
      Boolean,
      Array,
      Object,
      JSON,
      isFinite,
      Session: { getScriptTimeZone: () => 'Asia/Seoul' },
      Utilities: {
        getUuid: () => crypto.randomUUID(),
        formatDate: (d, _tz, fmt) => {
          const dt = new Date(d);
          const pad = (n) => String(n).padStart(2, '0');
          const ymd = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
          if (fmt === 'yyyy-MM-dd') return ymd;
          return ymd + ' ' + pad(dt.getHours()) + ':' + pad(dt.getMinutes()) + ':' + pad(dt.getSeconds());
        }
      },
      ContentService: {
        MimeType: { JSON: 'application/json' },
        createTextOutput: (txt) => ({
          _txt: txt,
          setMimeType() { return this; },
          getContent() { return this._txt; }
        })
      },
      CacheService: {
        getScriptCache: () => ({
          get: (key) => rpc('cacheGet', { key }),
          put: (key, val, ttl) => rpc('cachePut', { key, val, ttl }),
          remove: (key) => rpc('cacheRemove', { key })
        })
      },
      SpreadsheetApp: {
        getActiveSpreadsheet: () => ({
          getSheetByName: (name) => (rpc('getSheetByName', { sheetName: name }) ? makeSheet(name) : null),
          insertSheet: (name) => { rpc('insertSheet', { sheetName: name }); return makeSheet(name); }
        }),
        flush: () => rpc('flush')
      },
      LockService: {
        getScriptLock: () => ({
          tryLock(timeoutMs) {
            const deadline = Date.now() + (Number(timeoutMs) || 0);
            while (Atomics.compareExchange(lockView, 0, 0, 1) !== 0) {
              const rem = deadline - Date.now();
              if (rem <= 0) return false;
              Atomics.wait(lockView, 0, 1, Math.min(25, rem));
            }
            inLock = true;
            return true;
          },
          waitLock(timeoutMs) {
            if (!this.tryLock(timeoutMs)) {
              throw new Error('잠금 시간초과: 다른 프로세스에서 잠금 상태를 너무 오래 유지하고 있습니다.');
            }
          },
          releaseLock() {
            inLock = false;
            Atomics.store(lockView, 0, 0);
            Atomics.notify(lockView, 0, 1);
          }
        })
      }
    };

    vm.createContext(sandbox);
    vm.runInContext(codeText, sandbox, { filename: 'Code.gs' });

    parentPort.on('message', (task) => {
      if (task.type === 'call') {
        const started = Date.now();
        try {
          const out = task.method === 'doGet'
            ? sandbox.doGet({ parameter: task.params || {} })
            : sandbox.doPost({ postData: { contents: JSON.stringify(task.body || {}) } });
          parentPort.postMessage({
            type: 'done',
            callId: task.callId,
            elapsedMs: Date.now() - started,
            body: JSON.parse(out.getContent())
          });
        } catch (err) {
          parentPort.postMessage({
            type: 'done',
            callId: task.callId,
            elapsedMs: Date.now() - started,
            body: { ok: false, code: 'UNCAUGHT', message: err.message }
          });
        }
      }
    });
  `;

  let nextWorkerId = 1;
  function spawnWorker() {
    const workerId = nextWorkerId++;
    const { port1, port2 } = new MessageChannel();
    const sigSab = new SharedArrayBuffer(4);
    const sigView = new Int32Array(sigSab);

    const worker = new Worker(workerScript, {
      eval: true,
      workerData: { codeText, workerId, lockSab, rpcPort: port2, sigSab },
      transferList: [port2]
    });

    const pendingCalls = new Map();
    let callSeq = 1;

    worker.on('message', (msg) => {
      if (msg.type === 'done') {
        const resolve = pendingCalls.get(msg.callId);
        if (resolve) {
          pendingCalls.delete(msg.callId);
          resolve({ elapsedMs: msg.elapsedMs, body: msg.body });
        }
        return;
      }
      // Handle RPC from worker
      const { result, delayMs } = execRpcSync(msg);
      setTimeout(() => {
        port1.postMessage({ result });
        Atomics.store(sigView, 0, 1);
        Atomics.notify(sigView, 0, 1);
      }, delayMs);
    });

    return {
      call(method, arg) {
        const callId = callSeq++;
        return new Promise((resolve) => {
          pendingCalls.set(callId, resolve);
          if (method === 'doGet') worker.postMessage({ type: 'call', callId, method, params: arg });
          else worker.postMessage({ type: 'call', callId, method, body: arg });
        });
      },
      terminate() {
        port1.close();
        return worker.terminate();
      }
    };
  }

  return {
    spawnWorker,
    sheets,
    cacheStore,
    rpcLog,
    lockView,
    getSubmissionsRows() {
      const sh = sheets.get('Submissions');
      if (!sh || sh.data.length < 2) return [];
      return sh.data.slice(1).filter((r) => r && r[0]);
    },
    getHistoryRows() {
      const sh = sheets.get('SubmissionHistory');
      if (!sh || sh.data.length < 2) return [];
      return sh.data.slice(1).filter((r) => r && r[0]);
    }
  };
}

function sampleAnswers(studentNum) {
  return {
    q1: { place: '1', transport: 'a' },
    q2: { place: '2', transport: 'b' },
    q3: { place: '3', transport: 'c' },
    q4: ['Bus', studentNum % 5 === 0 ? 'maket' : 'market', 'behind'],
    q5: ['Subway', 'get', 'off', 'school', 'in front of'],
    q6: ['Bus', 'hospital', 'between', 'and']
  };
}

test('after-fix Code.gs uses <= 3 Sheets RPCs inside ScriptLock on warm submitExam', async () => {
  const harness = createGasHarness(currentCodeGs);
  const w = harness.spawnWorker();
  try {
    // Warm up schema + config + sub_index cache
    const r0 = await w.call('doPost', {
      action: 'submitExam',
      payload: { grade: 6, classNum: 1, studentNum: 1, clientSubmissionId: 'warmup-1', answers: sampleAnswers(1) }
    });
    assert.equal(r0.body.ok, true);

    harness.rpcLog.length = 0;
    const r1 = await w.call('doPost', {
      action: 'submitExam',
      payload: { grade: 6, classNum: 1, studentNum: 2, clientSubmissionId: 'warm-2', answers: sampleAnswers(2) }
    });
    assert.equal(r1.body.ok, true);

    const lockSheetRpcs = harness.rpcLog.filter(
      (x) => x.inLock && !x.op.startsWith('cache')
    );
    assert.ok(
      lockSheetRpcs.length <= 3,
      `Expected <= 3 Sheets RPCs inside ScriptLock, got ${lockSheetRpcs.length}: ${JSON.stringify(lockSheetRpcs)}`
    );
  } finally {
    await w.terminate();
  }
});

test('30 simultaneous unique student submissions succeed 30/30 with 0 duplicates', async () => {
  const afterHarness = createGasHarness(currentCodeGs);
  const afterWorkers = Array.from({ length: 30 }, () => afterHarness.spawnWorker());
  try {
    await afterWorkers[0].call('doGet', { action: 'publicConfig' });

    const results = await Promise.all(
      afterWorkers.map((w, idx) =>
        w.call('doPost', {
          action: 'submitExam',
          payload: {
            grade: 6,
            classNum: 1,
            studentNum: idx + 1,
            clientSubmissionId: `sub_test_${idx + 1}`,
            answers: sampleAnswers(idx + 1)
          }
        })
      )
    );

    const successes = results.filter((r) => r.body.ok);
    const failures = results.filter((r) => !r.body.ok);
    assert.equal(failures.length, 0, `Expected 0 failures, got: ${JSON.stringify(failures)}`);
    assert.equal(successes.length, 30);

    const rows = afterHarness.getSubmissionsRows();
    assert.equal(rows.length, 30);
    const uniqueStudents = new Set(rows.map((r) => `${r[2]}-${r[3]}-${r[4]}`));
    assert.equal(uniqueStudents.size, 30);

    // Teacher view returns all 30 accurately
    const teacherRes = await afterWorkers[0].call('doPost', { action: 'getTeacherData', pin: '1234' });
    assert.equal(teacherRes.body.ok, true);
    assert.equal(teacherRes.body.submissions.length, 30);
  } finally {
    await Promise.all(afterWorkers.map((w) => w.terminate()));
  }
});

test('submitExam returns retryable LOCK_BUSY when ScriptLock is held past LOCK_WAIT_MS', async () => {
  const busyCode = currentCodeGs.replace('var LOCK_WAIT_MS = 25000;', 'var LOCK_WAIT_MS = 120;');
  assert.notEqual(busyCode, currentCodeGs, 'Expected LOCK_WAIT_MS declaration in gas/Code.gs');

  const harness = createGasHarness(busyCode);
  const worker = harness.spawnWorker();
  try {
    // Warm up schema and config before simulating lock contention
    await worker.call('doGet', { action: 'publicConfig' });

    // Hold ScriptLock externally so tryLock(120) times out cleanly
    Atomics.store(harness.lockView, 0, 1);
    const busyRes = await worker.call('doPost', {
      action: 'submitExam',
      payload: {
        grade: 6,
        classNum: 1,
        studentNum: 1,
        clientSubmissionId: 'sub_busy_retry_1',
        answers: sampleAnswers(1)
      }
    });
    assert.equal(busyRes.body.ok, false);
    assert.equal(busyRes.body.code, 'LOCK_BUSY');
    assert.equal(busyRes.body.retryable, true);
    assert.equal(harness.getSubmissionsRows().length, 0);

    // Release lock and verify retry with same clientSubmissionId succeeds once
    Atomics.store(harness.lockView, 0, 0);
    Atomics.notify(harness.lockView, 0, 1);
    const retryRes = await worker.call('doPost', {
      action: 'submitExam',
      payload: {
        grade: 6,
        classNum: 1,
        studentNum: 1,
        clientSubmissionId: 'sub_busy_retry_1',
        answers: sampleAnswers(1)
      }
    });
    assert.equal(retryRes.body.ok, true);
    assert.equal(harness.getSubmissionsRows().length, 1);
  } finally {
    Atomics.store(harness.lockView, 0, 0);
    Atomics.notify(harness.lockView, 0, 1);
    await worker.terminate();
  }
});

test('idempotent retry deduplication and duplicatePolicy (append / overwrite / block) + cache eviction', async () => {
  const harness = createGasHarness(currentCodeGs);
  const workers = Array.from({ length: 5 }, () => harness.spawnWorker());
  try {
    await workers[0].call('doGet', { action: 'publicConfig' });

    // 5 concurrent retries with the EXACT SAME clientSubmissionId -> only 1 row stored!
    const retryBurst = await Promise.all(
      workers.map((w) =>
        w.call('doPost', {
          action: 'submitExam',
          payload: {
            grade: 6,
            classNum: 2,
            studentNum: 7,
            clientSubmissionId: 'retry_same_cid_1',
            answers: sampleAnswers(7)
          }
        })
      )
    );
    assert.equal(retryBurst.filter((r) => r.body.ok).length, 5);
    assert.equal(harness.getSubmissionsRows().length, 1);
    assert.equal(retryBurst.filter((r) => r.body.deduplicated).length, 4);

    // Clear CacheService -> next intentional retake (new clientSubmissionId) rebuilds index and appends attempt 2!
    harness.cacheStore.clear();
    const attempt2 = await workers[0].call('doPost', {
      action: 'submitExam',
      payload: {
        grade: 6,
        classNum: 2,
        studentNum: 7,
        clientSubmissionId: 'intentional_retake_cid_2',
        answers: sampleAnswers(7)
      }
    });
    assert.equal(attempt2.body.ok, true);
    assert.equal(attempt2.body.submission.attempt_num, 2);
    assert.equal(harness.getSubmissionsRows().length, 2);

    // Switch policy to 'block' -> new submission for student 7 is rejected
    await workers[0].call('doPost', {
      action: 'saveConfig',
      pin: '1234',
      config: { duplicatePolicy: 'block' }
    });
    const blocked = await workers[0].call('doPost', {
      action: 'submitExam',
      payload: {
        grade: 6,
        classNum: 2,
        studentNum: 7,
        clientSubmissionId: 'blocked_cid_3',
        answers: sampleAnswers(7)
      }
    });
    assert.equal(blocked.body.ok, false);
    assert.equal(blocked.body.code, 'ALREADY_SUBMITTED');

    // Switch policy to 'overwrite' -> updates row in place, increments attempt_num=3, logs in SubmissionHistory
    await workers[0].call('doPost', {
      action: 'saveConfig',
      pin: '1234',
      config: { duplicatePolicy: 'overwrite' }
    });
    const overwritten = await workers[0].call('doPost', {
      action: 'submitExam',
      payload: {
        grade: 6,
        classNum: 2,
        studentNum: 7,
        clientSubmissionId: 'overwrite_cid_4',
        answers: sampleAnswers(7)
      }
    });
    assert.equal(overwritten.body.ok, true);
    assert.equal(overwritten.body.submission.attempt_num, 3);
    assert.equal(harness.getSubmissionsRows().length, 2);
    assert.equal(harness.getHistoryRows().length, 1);
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }
});
