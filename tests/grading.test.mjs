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
