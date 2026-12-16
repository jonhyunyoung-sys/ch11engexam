import test from 'node:test';
import assert from 'node:assert/strict';
import ExamData from '../js/exam-data.js';

test('normalizeText handles whitespace, edge punctuation, case, and spaces', () => {
  assert.equal(ExamData.normalizeText('  In   front   of. '), 'in front of');
  assert.equal(ExamData.normalizeText('Bus!', { ignoreCase: false }), 'Bus');
  assert.equal(
    ExamData.normalizeText('in front of', { ignoreCase: true, ignoreSpaces: true }),
    'infrontof'
  );
});

test('isBlankCorrect supports pipe-separated multiple accepted answers', () => {
  const opts = ExamData.DEFAULT_CONFIG.gradingOptions;
  assert.equal(ExamData.isBlankCorrect('subway', 'Subway|the subway', opts), true);
  assert.equal(ExamData.isBlankCorrect('The Subway.', 'Subway|the subway', opts), true);
  assert.equal(ExamData.isBlankCorrect('bus', 'Subway|the subway', opts), false);
});

test('gradeSubmission scores perfect answers as 100 and level 상', () => {
  const perfect = {
    q1: { place: '1', transport: 'a' },
    q2: { place: '2', transport: 'b' },
    q3: { place: '3', transport: 'c' },
    q4: ['Bus', 'market', 'behind'],
    q5: ['the subway', 'get', 'off', 'school', 'in front of'],
    q6: ['bus', 'hospital', 'between', 'and']
  };
  const res = ExamData.gradeSubmission(perfect, ExamData.DEFAULT_CONFIG);
  assert.equal(res.rawScore, 100);
  assert.equal(res.maxScore, 100);
  assert.equal(res.score100, 100);
  assert.equal(res.level, '상');
  for (const k of ['q1', 'q2', 'q3', 'q4', 'q5', 'q6']) {
    assert.equal(res.questions[k].status, 'O');
  }
});

test('gradeSubmission computes partial credit for matching and blanks when enabled', () => {
  const partialAnswers = {
    q1: { place: '1', transport: 'b' }, // 1 of 2 -> 7.5
    q2: { place: '2', transport: 'b' }, // 15
    q3: { place: '1', transport: 'a' }, // 0
    q4: ['Bus', 'wrong', 'behind'], // 2/3 of 15 -> 10
    q5: ['Subway', 'get', 'off', 'park', 'next to'], // 3/5 of 20 -> 12
    q6: ['Bus', 'hospital', 'between', 'or'] // 3/4 of 20 -> 15
  };
  const res = ExamData.gradeSubmission(partialAnswers, ExamData.DEFAULT_CONFIG);
  assert.equal(res.questions.q1.status, '△');
  assert.equal(res.questions.q1.score, 7.5);
  assert.equal(res.questions.q3.status, 'X');
  assert.equal(res.questions.q4.score, 10);
  assert.equal(res.questions.q5.score, 12);
  assert.equal(res.questions.q6.score, 15);
  assert.equal(res.rawScore, 59.5);
  assert.equal(res.score100, 59.5);
  assert.equal(res.level, '하');
});

test('gradeSubmission awards 0 for partial items when allowPartialCredit is false', () => {
  const cfg = ExamData.mergeConfig({
    gradingOptions: { allowPartialCredit: false }
  });
  const partialAnswers = {
    q1: { place: '1', transport: 'b' },
    q2: { place: '2', transport: 'b' },
    q3: { place: '3', transport: 'c' },
    q4: ['Bus', 'wrong', 'behind'],
    q5: ['Subway', 'get', 'off', 'school', 'in front of'],
    q6: ['Bus', 'hospital', 'between', 'and']
  };
  const res = ExamData.gradeSubmission(partialAnswers, cfg);
  assert.equal(res.questions.q1.score, 0);
  assert.equal(res.questions.q1.status, 'X');
  assert.equal(res.questions.q4.score, 0);
  assert.equal(res.questions.q4.status, 'X');
  assert.equal(res.score100, 70);
  assert.equal(res.level, '중');
});

test('computeAnalytics calculates class stats, missing numbers, and blank wrong answers', () => {
  const cfg = ExamData.mergeConfig({ classes: [1, 2], maxStudentNum: 5 });
  const demo = ExamData.createDemoSubmissions(cfg).filter((s) => s.class_num <= 2);
  const analyticsAll = ExamData.computeAnalytics(demo, cfg, 'all');
  assert.equal(analyticsAll.count, 12);
  assert.equal(analyticsAll.questionStats.length, 6);
  assert.equal(analyticsAll.blankStats.length, 12);

  const analyticsC1 = ExamData.computeAnalytics(demo, cfg, 1);
  assert.equal(analyticsC1.count, 6);
  assert.deepEqual(analyticsC1.missingNumbers, [6].filter((n) => n <= 5)); // 1..5 submitted in demo (1,2,3,4,5,7) -> none missing in 1..5!
  // Let's check class 2 missing in 1..5 (demo class 2 has 1,2,3,5,6,8 -> 4 is missing)
  const analyticsC2 = ExamData.computeAnalytics(demo, cfg, 2);
  assert.deepEqual(analyticsC2.missingNumbers, [4]);
});

test('buildExcelSheetsData returns 4 structured worksheets', () => {
  const cfg = ExamData.DEFAULT_CONFIG;
  const demo = ExamData.createDemoSubmissions(cfg);
  const sheets = ExamData.buildExcelSheetsData(demo, cfg, '전체 반');
  assert.deepEqual(Object.keys(sheets), [
    '성적표',
    '반별_요약분석',
    '문항별_정답률분석',
    '학생별_세부답안'
  ]);
  assert.equal(sheets['성적표'].length, demo.length + 1);
  assert.equal(sheets['학생별_세부답안'].length, demo.length + 1);
  // Header + 6 questions + 12 blanks = 19 rows
  assert.equal(sheets['문항별_정답률분석'].length, 19);
});

test('damerauLevenshtein and detectTypoCandidate identify near-miss spelling and spacing typos', () => {
  const opts = ExamData.DEFAULT_CONFIG.gradingOptions;
  assert.equal(ExamData.damerauLevenshtein('hospital', 'hosptial'), 1);
  assert.equal(ExamData.damerauLevenshtein('market', 'maket'), 1);

  const t1 = ExamData.detectTypoCandidate('hosptial', 'hospital', opts);
  assert.equal(t1.isCandidate, true);
  assert.equal(t1.distance, 1);

  const t2 = ExamData.detectTypoCandidate('maket', 'market', opts);
  assert.equal(t2.isCandidate, true);
  assert.equal(t2.distance, 1);

  const t3 = ExamData.detectTypoCandidate('infront of', 'in front of', opts);
  assert.equal(t3.isCandidate, true);
  assert.equal(t3.distance, 0);
  assert.equal(t3.reason, '띄어쓰기 차이');

  const t4 = ExamData.detectTypoCandidate('hsptal', 'hospital', opts);
  assert.equal(t4.isCandidate, true);
  assert.equal(t4.distance, 2);

  assert.equal(ExamData.detectTypoCandidate('pizza', 'hospital', opts), null);
  assert.equal(ExamData.detectTypoCandidate('hospital', 'hospital', opts), null);
});

test('gradeSubmission supports blankOverrides accept/reject and collectTypoCandidates when typoMaxDistance is 0', () => {
  const strictCfg = ExamData.mergeConfig({ gradingOptions: { typoMaxDistance: 0 } });
  const answers = {
    q1: { place: '1', transport: 'a' },
    q2: { place: '2', transport: 'b' },
    q3: { place: '3', transport: 'c' },
    q4: ['Bus', 'maket', 'behind'],
    q5: ['Subway', 'get', 'off', 'school', 'infront of'],
    q6: ['Bus', 'hosptial', 'between', 'and']
  };

  const base = ExamData.gradeSubmission(answers, strictCfg, {});
  assert.equal(base.pendingTypoCount, 3);
  assert.equal(base.questions.q4.score, 10);
  assert.equal(base.questions.q5.score, 16);
  assert.equal(base.questions.q6.score, 15);
  assert.equal(base.score100, 86);

  const accepted = ExamData.gradeSubmission(answers, strictCfg, {
    'q4:1': 'accept',
    'q5:4': 'accept',
    'q6:1': 'reject'
  });
  assert.equal(accepted.pendingTypoCount, 0);
  assert.equal(accepted.questions.q4.score, 15);
  assert.equal(accepted.questions.q5.score, 20);
  assert.equal(accepted.questions.q6.score, 15);
  assert.equal(accepted.score100, 95);

  const demo = ExamData.createDemoSubmissions(strictCfg);
  const candidates = ExamData.collectTypoCandidates(demo, strictCfg);
  assert.ok(candidates.length >= 4);
  assert.ok(candidates.some((c) => c.studentText === 'maket'));
  assert.ok(candidates.some((c) => c.studentText === 'hosptial'));
  assert.ok(candidates.some((c) => c.studentText === 'infront of'));
  assert.ok(candidates.some((c) => c.studentText === 'hsptal'));
});

test('typoMaxDistance and typoCreditRatio auto-grade keyboard typos accurately', () => {
  const answers = {
    q1: { place: '1', transport: 'a' },
    q2: { place: '2', transport: 'b' },
    q3: { place: '3', transport: 'c' },
    q4: ['Bus', 'maket', 'behind'], // dist 1
    q5: ['Subway', 'get', 'off', 'school', 'infront of'], // dist 0 (space diff)
    q6: ['Bus', 'hsptal', 'between', 'and'] // dist 2
  };

  // Default: typoMaxDistance=1, typoCreditRatio=1 -> q4 & q5 full, q6 dist-2 still pending
  const d1 = ExamData.gradeSubmission(answers, ExamData.DEFAULT_CONFIG, {});
  assert.equal(d1.questions.q4.score, 15);
  assert.equal(d1.questions.q5.score, 20);
  assert.equal(d1.questions.q6.score, 15);
  assert.equal(d1.pendingTypoCount, 1);
  assert.equal(d1.score100, 95);

  // Manual teacher reject overrides auto-accepted typo
  const rejected = ExamData.gradeSubmission(answers, ExamData.DEFAULT_CONFIG, { 'q4:1': 'reject' });
  assert.equal(rejected.questions.q4.score, 10);
  assert.equal(rejected.score100, 90);

  // 50% credit ratio for auto-accepted typos
  const halfCfg = ExamData.mergeConfig({
    gradingOptions: { typoMaxDistance: 1, typoCreditRatio: 0.5 }
  });
  const half = ExamData.gradeSubmission(answers, halfCfg, {});
  assert.equal(half.questions.q4.score, 12.5);
  assert.equal(half.questions.q4.status, '△');
  assert.equal(half.questions.q5.score, 18);

  // typoMaxDistance=2 auto-accepts hsptal as well
  const d2Cfg = ExamData.mergeConfig({
    gradingOptions: { typoMaxDistance: 2, typoCreditRatio: 1 }
  });
  const d2 = ExamData.gradeSubmission(answers, d2Cfg, {});
  assert.equal(d2.questions.q6.score, 20);
  assert.equal(d2.pendingTypoCount, 0);
  assert.equal(d2.score100, 100);
});

test('date and attempt filtering tracks multiple attempts and Excel includes date/attempt columns', () => {
  assert.equal(ExamData.DEFAULT_CONFIG.duplicatePolicy, 'append');
  const demo = ExamData.createDemoSubmissions(ExamData.DEFAULT_CONFIG);
  assert.equal(demo.length, 19);

  const dec15 = ExamData.filterSubmissionsByDateAndAttempt(demo, ExamData.DEFAULT_CONFIG, {
    classNum: 'all',
    examDate: '2026-12-15',
    attemptMode: 'all'
  });
  assert.equal(dec15.length, 1);
  assert.equal(dec15[0].attempt_num, 1);

  const latestAll = ExamData.filterSubmissionsByDateAndAttempt(demo, ExamData.DEFAULT_CONFIG, {
    classNum: 'all',
    examDate: 'all',
    attemptMode: 'latest'
  });
  assert.equal(latestAll.length, 18);

  const bestC3 = ExamData.filterSubmissionsByDateAndAttempt(demo, ExamData.DEFAULT_CONFIG, {
    classNum: 3,
    examDate: 'all',
    attemptMode: 'best'
  });
  const c3s1 = bestC3.find((s) => s.student_num === 1);
  assert.equal(c3s1.attempt_num, 2);

  const sheets = ExamData.buildExcelSheetsData(demo, ExamData.DEFAULT_CONFIG, '전체 반');
  assert.ok(sheets['성적표'][0].includes('응시회차'));
  assert.ok(sheets['성적표'][0].includes('시험날짜'));
  assert.ok(sheets['학생별_세부답안'][0].includes('응시회차'));
  assert.ok(sheets['학생별_세부답안'][0].includes('시험날짜'));
});
