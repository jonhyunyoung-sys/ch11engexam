/**
 * 11단원 영어 수행평가 (Lesson 11. How Can I Get to the Library?)
 * Google Apps Script Backend
 *
 * 사용 방법:
 * 1. Google Sheets 새 스프레드시트를 만듭니다.
 * 2. [확장 프로그램] -> [Apps Script]를 열고 이 파일 내용을 전체 붙여넣습니다.
 * 3. [배포] -> [새 배포] -> 유형: [웹 앱]
 *    - 실행 주체: 나(본인)
 *    - 액세스 권한: 모든 사용자
 * 4. 발급된 웹 앱 URL을 teacher.html 설정 화면에 붙여넣습니다.
 */

var SHEET_CONFIG = 'Config';
var SHEET_SUBMISSIONS = 'Submissions';
var SHEET_HISTORY = 'SubmissionHistory';
var DEFAULT_PIN = '1234';

var SUBMISSION_HEADERS = [
  'submission_id',
  'submitted_at',
  'grade',
  'class_num',
  'student_num',
  'raw_score',
  'max_score',
  'score_100',
  'final_score_100',
  'level',
  'q1_score',
  'q2_score',
  'q3_score',
  'q4_score',
  'q5_score',
  'q6_score',
  'q1_status',
  'q2_status',
  'q3_status',
  'q4_status',
  'q5_status',
  'q6_status',
  'answers_json',
  'grading_json',
  'override_score',
  'teacher_note',
  'blank_overrides_json',
  'exam_date',
  'attempt_num'
];

var HISTORY_HEADERS = [
  'history_id',
  'submission_id',
  'exam_date',
  'submitted_at',
  'grade',
  'class_num',
  'student_num',
  'attempt_num',
  'raw_score',
  'max_score',
  'score_100',
  'level',
  'answers_json',
  'grading_json'
];

function getDefaultConfig_() {
  return {
    examOpen: true,
    showScoreToStudent: false,
    duplicatePolicy: 'append',
    answerKeyConfigured: false,
    defaultGrade: 6,
    classes: [1, 2, 3, 4, 5, 6],
    maxStudentNum: 28,
    gradingOptions: {
      allowPartialCredit: true,
      ignoreCase: true,
      ignoreSpaces: false,
      stripEdgePunctuation: true,
      typoMaxDistance: 1,
      typoCreditRatio: 1
    },
    levels: {
      high: 80,
      mid: 60
    },
    points: {
      q1: 15,
      q2: 15,
      q3: 15,
      q4: 15,
      q5: 20,
      q6: 20
    },
    answerKey: {
      q1: { place: '1', transport: 'a' },
      q2: { place: '2', transport: 'b' },
      q3: { place: '3', transport: 'c' },
      q4: ['Bus', 'market', 'behind'],
      q5: ['Subway|the subway', 'get', 'off', 'school', 'in front of'],
      q6: ['Bus', 'hospital', 'between', 'and']
    }
  };
}

function mergeConfig_(partial) {
  var base = getDefaultConfig_();
  if (!partial || typeof partial !== 'object') return base;

  if (typeof partial.examOpen === 'boolean') base.examOpen = partial.examOpen;
  if (typeof partial.showScoreToStudent === 'boolean') base.showScoreToStudent = partial.showScoreToStudent;
  if (typeof partial.answerKeyConfigured === 'boolean') base.answerKeyConfigured = partial.answerKeyConfigured;
  if (partial.duplicatePolicy === 'block' || partial.duplicatePolicy === 'overwrite' || partial.duplicatePolicy === 'append') {
    base.duplicatePolicy = partial.duplicatePolicy;
  }
  if (partial.defaultGrade) base.defaultGrade = Number(partial.defaultGrade) || 6;
  if (Array.isArray(partial.classes) && partial.classes.length) {
    var filteredClasses = [];
    for (var i = 0; i < partial.classes.length; i++) {
      var c = Number(partial.classes[i]);
      if (isFinite(c) && c >= 1 && c <= 20) filteredClasses.push(c);
    }
    if (filteredClasses.length) base.classes = filteredClasses;
  }
  if (partial.maxStudentNum) {
    base.maxStudentNum = Math.max(1, Math.min(40, Number(partial.maxStudentNum) || 28));
  }
  if (partial.gradingOptions && typeof partial.gradingOptions === 'object') {
    if (typeof partial.gradingOptions.allowPartialCredit === 'boolean') {
      base.gradingOptions.allowPartialCredit = partial.gradingOptions.allowPartialCredit;
    }
    if (typeof partial.gradingOptions.ignoreCase === 'boolean') {
      base.gradingOptions.ignoreCase = partial.gradingOptions.ignoreCase;
    }
    if (typeof partial.gradingOptions.ignoreSpaces === 'boolean') {
      base.gradingOptions.ignoreSpaces = partial.gradingOptions.ignoreSpaces;
    }
    if (typeof partial.gradingOptions.stripEdgePunctuation === 'boolean') {
      base.gradingOptions.stripEdgePunctuation = partial.gradingOptions.stripEdgePunctuation;
    }
    if (partial.gradingOptions.typoMaxDistance !== undefined) {
      var md = Number(partial.gradingOptions.typoMaxDistance);
      base.gradingOptions.typoMaxDistance = md === 0 || md === 2 ? md : 1;
    }
    if (partial.gradingOptions.typoCreditRatio !== undefined) {
      base.gradingOptions.typoCreditRatio = Number(partial.gradingOptions.typoCreditRatio) === 0.5 ? 0.5 : 1;
    }
  }
  if (partial.levels && typeof partial.levels === 'object') {
    if (partial.levels.high !== undefined) base.levels.high = Number(partial.levels.high);
    if (partial.levels.mid !== undefined) base.levels.mid = Number(partial.levels.mid);
  }
  if (partial.points && typeof partial.points === 'object') {
    ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].forEach(function (k) {
      if (partial.points[k] !== undefined && isFinite(Number(partial.points[k]))) {
        base.points[k] = Math.max(0, Number(partial.points[k]));
      }
    });
  }
  if (partial.answerKey && typeof partial.answerKey === 'object') {
    ['q1', 'q2', 'q3'].forEach(function (k) {
      if (partial.answerKey[k] && typeof partial.answerKey[k] === 'object') {
        base.answerKey[k] = {
          place: String(partial.answerKey[k].place || base.answerKey[k].place),
          transport: String(partial.answerKey[k].transport || base.answerKey[k].transport)
        };
      }
    });
    ['q4', 'q5', 'q6'].forEach(function (k) {
      if (Array.isArray(partial.answerKey[k]) && partial.answerKey[k].length === base.answerKey[k].length) {
        base.answerKey[k] = partial.answerKey[k].map(function (v) { return String(v || ''); });
      }
    });
  }
  return base;
}

function stripPublicConfig_(config) {
  var cfg = mergeConfig_(config);
  return {
    examOpen: cfg.examOpen,
    showScoreToStudent: cfg.showScoreToStudent,
    duplicatePolicy: cfg.duplicatePolicy,
    answerKeyConfigured: cfg.answerKeyConfigured,
    defaultGrade: cfg.defaultGrade,
    classes: cfg.classes,
    maxStudentNum: cfg.maxStudentNum,
    points: cfg.points,
    levels: cfg.levels
  };
}

function jsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function nowDateAndTime_(dateObj) {
  var d = dateObj || new Date();
  var tz = Session.getScriptTimeZone() || 'Asia/Seoul';
  return {
    examDate: Utilities.formatDate(d, tz, 'yyyy-MM-dd'),
    timestamp: Utilities.formatDate(d, tz, 'yyyy-MM-dd HH:mm:ss')
  };
}

function nowString_() {
  return nowDateAndTime_(new Date()).timestamp;
}

function ensureSheets_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var cfgSheet = ss.getSheetByName(SHEET_CONFIG);
  if (!cfgSheet) {
    cfgSheet = ss.insertSheet(SHEET_CONFIG);
    cfgSheet.getRange(1, 1, 1, 3).setValues([['key', 'value', 'updated_at']]).setFontWeight('bold');
    cfgSheet.getRange(2, 1, 2, 3).setValues([
      ['teacher_pin', DEFAULT_PIN, nowString_()],
      ['exam_config_json', JSON.stringify(getDefaultConfig_()), nowString_()]
    ]);
    cfgSheet.setFrozenRows(1);
  } else if (cfgSheet.getLastRow() < 1) {
    cfgSheet.getRange(1, 1, 1, 3).setValues([['key', 'value', 'updated_at']]).setFontWeight('bold');
  }

  var subSheet = ss.getSheetByName(SHEET_SUBMISSIONS);
  if (!subSheet) {
    subSheet = ss.insertSheet(SHEET_SUBMISSIONS);
    subSheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setValues([SUBMISSION_HEADERS]).setFontWeight('bold');
    subSheet.setFrozenRows(1);
  } else if (subSheet.getLastRow() < 1) {
    subSheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setValues([SUBMISSION_HEADERS]).setFontWeight('bold');
    subSheet.setFrozenRows(1);
  } else if (subSheet.getLastColumn() < SUBMISSION_HEADERS.length) {
    var existingCols = subSheet.getLastColumn();
    var missingHeaders = SUBMISSION_HEADERS.slice(existingCols);
    subSheet.getRange(1, existingCols + 1, 1, missingHeaders.length).setValues([missingHeaders]).setFontWeight('bold');
  }

  var histSheet = ss.getSheetByName(SHEET_HISTORY);
  if (!histSheet) {
    histSheet = ss.insertSheet(SHEET_HISTORY);
    histSheet.getRange(1, 1, 1, HISTORY_HEADERS.length).setValues([HISTORY_HEADERS]).setFontWeight('bold');
    histSheet.setFrozenRows(1);
  } else if (histSheet.getLastRow() < 1) {
    histSheet.getRange(1, 1, 1, HISTORY_HEADERS.length).setValues([HISTORY_HEADERS]).setFontWeight('bold');
    histSheet.setFrozenRows(1);
  }

  return { ss: ss, cfgSheet: cfgSheet, subSheet: subSheet, histSheet: histSheet };
}

function getConfigRowMap_(cfgSheet) {
  var lastRow = cfgSheet.getLastRow();
  var map = {};
  if (lastRow < 2) return map;
  var values = cfgSheet.getRange(2, 1, lastRow - 1, 3).getValues();
  for (var i = 0; i < values.length; i++) {
    var k = String(values[i][0] || '').trim();
    if (k) {
      map[k] = { rowIndex: i + 2, value: String(values[i][1] || ''), updatedAt: values[i][2] };
    }
  }
  return map;
}

function setConfigValue_(cfgSheet, key, value) {
  var map = getConfigRowMap_(cfgSheet);
  var ts = nowString_();
  if (map[key]) {
    cfgSheet.getRange(map[key].rowIndex, 2, 1, 2).setValues([[String(value), ts]]);
  } else {
    cfgSheet.appendRow([key, String(value), ts]);
  }
}

function readStoredPin_(cfgSheet) {
  var map = getConfigRowMap_(cfgSheet);
  if (map.teacher_pin && map.teacher_pin.value) {
    return String(map.teacher_pin.value).trim();
  }
  setConfigValue_(cfgSheet, 'teacher_pin', DEFAULT_PIN);
  return DEFAULT_PIN;
}

function readExamConfig_(cfgSheet) {
  var map = getConfigRowMap_(cfgSheet);
  if (map.exam_config_json && map.exam_config_json.value) {
    try {
      return mergeConfig_(JSON.parse(map.exam_config_json.value));
    } catch (err) {
      return getDefaultConfig_();
    }
  }
  var def = getDefaultConfig_();
  setConfigValue_(cfgSheet, 'exam_config_json', JSON.stringify(def));
  return def;
}

function verifyPinOrThrow_(cfgSheet, pin) {
  var stored = readStoredPin_(cfgSheet);
  if (String(pin || '').trim() !== stored) {
    return false;
  }
  return true;
}

function round1_(num) {
  return Math.round((Number(num) || 0) * 10) / 10;
}

function normalizeText_(str, options) {
  var opts = options || {};
  var s = String(str === undefined || str === null ? '' : str);
  s = s.replace(/\s+/g, ' ').trim();
  if (opts.stripEdgePunctuation !== false) {
    s = s.replace(/^[.,!?;:'"()[\]]+|[.,!?;:'"()[\]]+$/g, '').trim();
  }
  if (opts.ignoreSpaces) {
    s = s.replace(/\s+/g, '');
  }
  if (opts.ignoreCase !== false) {
    s = s.toLowerCase();
  }
  return s;
}

function isBlankCorrect_(studentVal, acceptedSpec, options) {
  var normStudent = normalizeText_(studentVal, options);
  if (!normStudent) return false;
  var parts = String(acceptedSpec || '').split('|');
  for (var i = 0; i < parts.length; i++) {
    var candidate = normalizeText_(parts[i], options);
    if (candidate && candidate === normStudent) return true;
  }
  return false;
}

function damerauLevenshtein_(a, b) {
  var s = String(a || '');
  var t = String(b || '');
  var m = s.length;
  var n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;
  var dp = [];
  for (var i = 0; i <= m; i++) {
    dp[i] = new Array(n + 1);
    dp[i][0] = i;
  }
  for (var j = 0; j <= n; j++) {
    dp[0][j] = j;
  }
  for (var i2 = 1; i2 <= m; i2++) {
    for (var j2 = 1; j2 <= n; j2++) {
      var cost = s.charAt(i2 - 1) === t.charAt(j2 - 1) ? 0 : 1;
      var val = Math.min(dp[i2 - 1][j2] + 1, dp[i2][j2 - 1] + 1, dp[i2 - 1][j2 - 1] + cost);
      if (i2 > 1 && j2 > 1 && s.charAt(i2 - 1) === t.charAt(j2 - 2) && s.charAt(i2 - 2) === t.charAt(j2 - 1)) {
        val = Math.min(val, dp[i2 - 2][j2 - 2] + cost);
      }
      dp[i2][j2] = val;
    }
  }
  return dp[m][n];
}

function detectTypoCandidate_(studentVal, acceptedSpec, options) {
  var normStudent = normalizeText_(studentVal, options);
  if (!normStudent || isBlankCorrect_(studentVal, acceptedSpec, options)) return null;
  var rawParts = String(acceptedSpec || '').split('|');
  var studentNoSpace = normStudent.replace(/\s+/g, '');
  var best = null;
  for (var i = 0; i < rawParts.length; i++) {
    var rawCand = String(rawParts[i] || '').trim();
    if (!rawCand) continue;
    var normCand = normalizeText_(rawCand, options);
    if (!normCand) continue;
    if (studentNoSpace && studentNoSpace === normCand.replace(/\s+/g, '')) {
      return { isCandidate: true, distance: 0, reason: '띄어쓰기 차이', closestAnswer: rawCand };
    }
    var dist = damerauLevenshtein_(normStudent, normCand);
    if ((normCand.length >= 3 && dist === 1) || (normCand.length >= 6 && dist === 2)) {
      if (!best || dist < best.distance) {
        best = { isCandidate: true, distance: dist, reason: '철자 ' + dist + '글자 차이', closestAnswer: rawCand };
      }
    }
  }
  return best;
}

function isTypoAutoAccepted_(typo, maxDist) {
  if (!typo || maxDist <= 0) return false;
  if (typo.distance === 0) return maxDist >= 1;
  return typo.distance <= maxDist;
}

function classifyLevel_(score100, levels) {
  var lv = levels || { high: 80, mid: 60 };
  var val = Number(score100) || 0;
  if (val >= Number(lv.high)) return '상';
  if (val >= Number(lv.mid)) return '중';
  return '하';
}

function normalizeAnswers_(answers) {
  var src = answers && typeof answers === 'object' ? answers : {};
  function normMatch(v) {
    var o = v && typeof v === 'object' ? v : {};
    return { place: String(o.place || ''), transport: String(o.transport || '') };
  }
  function normArr(v, len) {
    var arr = Array.isArray(v) ? v : [];
    var out = [];
    for (var i = 0; i < len; i++) {
      out.push(String(arr[i] === undefined || arr[i] === null ? '' : arr[i]));
    }
    return out;
  }
  return {
    q1: normMatch(src.q1),
    q2: normMatch(src.q2),
    q3: normMatch(src.q3),
    q4: normArr(src.q4, 3),
    q5: normArr(src.q5, 5),
    q6: normArr(src.q6, 4)
  };
}

function gradeSubmission_(answers, config, blankOverrides) {
  var cfg = mergeConfig_(config);
  var ans = normalizeAnswers_(answers);
  var overrides = blankOverrides && typeof blankOverrides === 'object' ? blankOverrides : {};
  var opts = cfg.gradingOptions;
  var partial = Boolean(opts.allowPartialCredit);
  var questions = {};
  var rawScore = 0;
  var maxScore = 0;
  var pendingTypoCount = 0;

  ['q1', 'q2', 'q3'].forEach(function (qk) {
    var qMax = Number(cfg.points[qk]) || 0;
    maxScore += qMax;
    var st = ans[qk];
    var key = cfg.answerKey[qk];
    var placeOk = Boolean(st.place && st.place === key.place);
    var transportOk = Boolean(st.transport && st.transport === key.transport);
    var correctParts = (placeOk ? 1 : 0) + (transportOk ? 1 : 0);
    var score = 0;
    var status = 'X';
    if (correctParts === 2) {
      score = qMax;
      status = 'O';
    } else if (correctParts === 1 && partial) {
      score = round1_(qMax * 0.5);
      status = '△';
    }
    rawScore += score;
    questions[qk] = {
      score: score,
      maxScore: qMax,
      status: status,
      details: {
        placeOk: placeOk,
        transportOk: transportOk,
        studentPlace: st.place,
        studentTransport: st.transport
      }
    };
  });

  ['q4', 'q5', 'q6'].forEach(function (qk) {
    var qMax = Number(cfg.points[qk]) || 0;
    maxScore += qMax;
    var stArr = ans[qk];
    var keyArr = cfg.answerKey[qk];
    var totalBlanks = keyArr.length;
    var blankResults = [];
    var blankMeta = [];
    var earnedUnits = 0;
    var maxDist = Number(opts.typoMaxDistance) || 0;
    var typoRatio = Number(opts.typoCreditRatio) === 0.5 ? 0.5 : 1;

    for (var i = 0; i < totalBlanks; i++) {
      var bKey = qk + ':' + i;
      var decision = overrides[bKey] === 'accept' ? 'accept' : (overrides[bKey] === 'reject' ? 'reject' : '');
      var autoOk = isBlankCorrect_(stArr[i], keyArr[i], opts);
      var typo = !autoOk ? detectTypoCandidate_(stArr[i], keyArr[i], opts) : null;
      var autoTypo = Boolean(!autoOk && decision === '' && isTypoAutoAccepted_(typo, maxDist));
      var credit = 0;
      if (decision === 'accept' || autoOk) {
        credit = 1;
      } else if (decision === 'reject') {
        credit = 0;
      } else if (autoTypo) {
        credit = typoRatio;
      }
      var ok = credit > 0;
      if (!ok && decision !== 'reject' && typo) pendingTypoCount += 1;
      earnedUnits += credit;
      blankResults.push(ok);
      blankMeta.push({
        autoOk: autoOk,
        autoTypo: autoTypo,
        ok: ok,
        credit: credit,
        decision: decision,
        typo: typo
      });
    }
    var score = 0;
    var status = 'X';
    var allAccepted = blankMeta.every(function (m) { return m.credit > 0; });
    if (earnedUnits === totalBlanks) {
      score = qMax;
      status = 'O';
    } else if (earnedUnits > 0 && partial) {
      score = round1_((qMax * earnedUnits) / totalBlanks);
      status = '△';
    } else if (!partial && allAccepted) {
      var minCredit = Math.min.apply(null, blankMeta.map(function (m) { return m.credit; }));
      score = round1_(qMax * minCredit);
      status = minCredit === 1 ? 'O' : '△';
    }
    rawScore += score;
    questions[qk] = {
      score: score,
      maxScore: qMax,
      status: status,
      details: {
        correctCount: blankMeta.filter(function (m) { return m.credit > 0; }).length,
        earnedUnits: round1_(earnedUnits),
        totalBlanks: totalBlanks,
        blanks: blankResults,
        blankMeta: blankMeta
      }
    };
  });

  rawScore = round1_(rawScore);
  maxScore = round1_(maxScore);
  var score100 = maxScore > 0 ? round1_((rawScore / maxScore) * 100) : 0;
  var level = classifyLevel_(score100, cfg.levels);

  return {
    rawScore: rawScore,
    maxScore: maxScore,
    score100: score100,
    level: level,
    pendingTypoCount: pendingTypoCount,
    questions: questions
  };
}

function rowToSubmissionObj_(row) {
  var answers = {};
  var grading = null;
  var blankOverrides = {};
  try {
    answers = JSON.parse(row[22] || '{}');
  } catch (e) {
    answers = {};
  }
  try {
    grading = JSON.parse(row[23] || 'null');
  } catch (e) {
    grading = null;
  }
  try {
    blankOverrides = JSON.parse(row[26] || '{}');
    if (!blankOverrides || typeof blankOverrides !== 'object') blankOverrides = {};
  } catch (e) {
    blankOverrides = {};
  }
  var overrideVal = row[24];
  var hasOverride = overrideVal !== '' && overrideVal !== null && overrideVal !== undefined;
  var submittedAtStr = String(row[1] || '');
  var examDateVal = row[27];
  var examDateStr = '';
  if (examDateVal instanceof Date) {
    examDateStr = Utilities.formatDate(examDateVal, Session.getScriptTimeZone() || 'Asia/Seoul', 'yyyy-MM-dd');
  } else {
    examDateStr = String(examDateVal || '').trim() || submittedAtStr.slice(0, 10);
  }
  var attemptNum = Number(row[28]);
  if (!isFinite(attemptNum) || attemptNum < 1) attemptNum = 1;

  return {
    submission_id: String(row[0] || ''),
    submitted_at: submittedAtStr,
    exam_date: examDateStr,
    attempt_num: attemptNum,
    grade: Number(row[2]) || 6,
    class_num: Number(row[3]) || 1,
    student_num: Number(row[4]) || 1,
    raw_score: Number(row[5]) || 0,
    max_score: Number(row[6]) || 100,
    score_100: Number(row[7]) || 0,
    final_score_100: Number(row[8]) || 0,
    level: String(row[9] || '하'),
    override_score: hasOverride ? Number(overrideVal) : '',
    teacher_note: String(row[25] || ''),
    blank_overrides: blankOverrides,
    answers: answers,
    grading: grading
  };
}

function readAllSubmissions_(subSheet) {
  var lastRow = subSheet.getLastRow();
  if (lastRow < 2) return [];
  var values = subSheet.getRange(2, 1, lastRow - 1, SUBMISSION_HEADERS.length).getValues();
  var list = [];
  for (var i = 0; i < values.length; i++) {
    if (!values[i][0]) continue;
    list.push(rowToSubmissionObj_(values[i]));
  }
  return list;
}

function buildSubmissionRow_(subId, submittedAt, grade, classNum, studentNum, answers, grading, overrideScore, teacherNote, config, blankOverrides, examDate, attemptNum) {
  var hasOverride = overrideScore !== '' && overrideScore !== null && overrideScore !== undefined && isFinite(Number(overrideScore));
  var finalScore = hasOverride ? round1_(Number(overrideScore)) : grading.score100;
  var level = classifyLevel_(finalScore, config.levels);
  var bo = blankOverrides && typeof blankOverrides === 'object' ? blankOverrides : {};
  var exDate = String(examDate || '').trim() || String(submittedAt || '').slice(0, 10);
  var att = Number(attemptNum);
  if (!isFinite(att) || att < 1) att = 1;
  return [
    subId,
    submittedAt,
    grade,
    classNum,
    studentNum,
    grading.rawScore,
    grading.maxScore,
    grading.score100,
    finalScore,
    level,
    grading.questions.q1.score,
    grading.questions.q2.score,
    grading.questions.q3.score,
    grading.questions.q4.score,
    grading.questions.q5.score,
    grading.questions.q6.score,
    grading.questions.q1.status,
    grading.questions.q2.status,
    grading.questions.q3.status,
    grading.questions.q4.status,
    grading.questions.q5.status,
    grading.questions.q6.status,
    JSON.stringify(answers),
    JSON.stringify(grading),
    hasOverride ? round1_(Number(overrideScore)) : '',
    String(teacherNote || ''),
    JSON.stringify(bo),
    exDate,
    att
  ];
}

function regradeAllRows_(subSheet, cfgForRegrade) {
  var lastR = subSheet.getLastRow();
  var updatedCount = 0;
  if (lastR >= 2) {
    var rows = subSheet.getRange(2, 1, lastR - 1, SUBMISSION_HEADERS.length).getValues();
    var updatedRows = [];
    for (var r = 0; r < rows.length; r++) {
      var subObj = rowToSubmissionObj_(rows[r]);
      if (!subObj.submission_id) {
        updatedRows.push(rows[r]);
        continue;
      }
      var newGrading = gradeSubmission_(subObj.answers, cfgForRegrade, subObj.blank_overrides);
      updatedRows.push(
        buildSubmissionRow_(
          subObj.submission_id,
          subObj.submitted_at,
          subObj.grade,
          subObj.class_num,
          subObj.student_num,
          subObj.answers,
          newGrading,
          subObj.override_score,
          subObj.teacher_note,
          cfgForRegrade,
          subObj.blank_overrides,
          subObj.exam_date,
          subObj.attempt_num
        )
      );
      updatedCount += 1;
    }
    subSheet.getRange(2, 1, updatedRows.length, SUBMISSION_HEADERS.length).setValues(updatedRows);
  }
  return {
    updatedCount: updatedCount,
    submissions: readAllSubmissions_(subSheet)
  };
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) || 'health';
    if (action === 'health') {
      return jsonOutput_({
        ok: true,
        service: 'lesson11-assessment',
        version: 1,
        timestamp: nowString_()
      });
    }
    if (action === 'publicConfig') {
      var sheets = ensureSheets_();
      var cfg = readExamConfig_(sheets.cfgSheet);
      return jsonOutput_({
        ok: true,
        config: stripPublicConfig_(cfg)
      });
    }
    return jsonOutput_({ ok: false, code: 'UNKNOWN_ACTION', message: '지원하지 않는 요청입니다.' });
  } catch (err) {
    return jsonOutput_({ ok: false, code: 'SERVER_ERROR', message: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    var action = String(body.action || '');
    var sheets = ensureSheets_();
    var cfgSheet = sheets.cfgSheet;
    var subSheet = sheets.subSheet;
    var histSheet = sheets.histSheet;

    if (action === 'verifyPin') {
      if (!verifyPinOrThrow_(cfgSheet, body.pin)) {
        return jsonOutput_({ ok: false, code: 'UNAUTHORIZED', message: '교사용 PIN 번호가 올바르지 않습니다.' });
      }
      return jsonOutput_({ ok: true });
    }

    if (action === 'submitExam') {
      var cfg = readExamConfig_(cfgSheet);
      if (!cfg.examOpen) {
        return jsonOutput_({ ok: false, code: 'EXAM_CLOSED', message: '현재 시험 응시가 마감되었습니다. 선생님께 문의하세요.' });
      }
      var payload = body.payload || {};
      var grade = Number(payload.grade);
      var classNum = Number(payload.classNum);
      var studentNum = Number(payload.studentNum);
      if (!isFinite(grade) || grade < 1 || grade > 6 || !isFinite(classNum) || classNum < 1 || classNum > 20 || !isFinite(studentNum) || studentNum < 1 || studentNum > 40) {
        return jsonOutput_({ ok: false, code: 'INVALID_INPUT', message: '학년, 반, 번호 정보가 올바르지 않습니다.' });
      }

      var answers = normalizeAnswers_(payload.answers);
      var grading = gradeSubmission_(answers, cfg, {});
      var nowInfo = nowDateAndTime_(new Date());
      var ts = nowInfo.timestamp;
      var examDate = nowInfo.examDate;

      var lastRow = subSheet.getLastRow();
      var existingRowIndex = -1;
      var existingSubId = '';
      var maxAttemptNum = 0;
      if (lastRow >= 2) {
        var existingRows = subSheet.getRange(2, 1, lastRow - 1, SUBMISSION_HEADERS.length).getValues();
        for (var i = 0; i < existingRows.length; i++) {
          if (
            Number(existingRows[i][2]) === grade &&
            Number(existingRows[i][3]) === classNum &&
            Number(existingRows[i][4]) === studentNum
          ) {
            existingRowIndex = i + 2;
            existingSubId = String(existingRows[i][0]);
            var rowAtt = Number(existingRows[i][28]) || 1;
            if (rowAtt > maxAttemptNum) maxAttemptNum = rowAtt;
          }
        }
      }

      var histLastRow = histSheet.getLastRow();
      if (histLastRow >= 2) {
        var histMeta = histSheet.getRange(2, 5, histLastRow - 1, 4).getValues();
        for (var hi = 0; hi < histMeta.length; hi++) {
          if (
            Number(histMeta[hi][0]) === grade &&
            Number(histMeta[hi][1]) === classNum &&
            Number(histMeta[hi][2]) === studentNum
          ) {
            var hAtt = Number(histMeta[hi][3]) || 1;
            if (hAtt > maxAttemptNum) maxAttemptNum = hAtt;
          }
        }
      }

      if (existingRowIndex !== -1 && cfg.duplicatePolicy === 'block') {
        return jsonOutput_({
          ok: false,
          code: 'ALREADY_SUBMITTED',
          message: '이미 제출한 번호입니다. 수정이 필요하면 선생님께 문의하세요.'
        });
      }

      var attemptNum = maxAttemptNum + 1;
      var useOverwrite = cfg.duplicatePolicy === 'overwrite' && existingRowIndex !== -1;
      var subId = useOverwrite && existingSubId ? existingSubId : Utilities.getUuid();
      var rowData = buildSubmissionRow_(subId, ts, grade, classNum, studentNum, answers, grading, '', '', cfg, {}, examDate, attemptNum);

      if (useOverwrite) {
        subSheet.getRange(existingRowIndex, 1, 1, SUBMISSION_HEADERS.length).setValues([rowData]);
      } else {
        subSheet.appendRow(rowData);
      }

      histSheet.appendRow([
        Utilities.getUuid(),
        subId,
        examDate,
        ts,
        grade,
        classNum,
        studentNum,
        attemptNum,
        grading.rawScore,
        grading.maxScore,
        grading.score100,
        grading.level,
        JSON.stringify(answers),
        JSON.stringify(grading)
      ]);

      var result = {
        ok: true,
        showScoreToStudent: Boolean(cfg.showScoreToStudent),
        submission: {
          submission_id: subId,
          submitted_at: ts,
          exam_date: examDate,
          attempt_num: attemptNum,
          grade: grade,
          class_num: classNum,
          student_num: studentNum
        }
      };
      if (cfg.showScoreToStudent) {
        result.grading = grading;
      }
      return jsonOutput_(result);
    }

    // All remaining actions require valid teacher PIN
    if (!verifyPinOrThrow_(cfgSheet, body.pin)) {
      return jsonOutput_({ ok: false, code: 'UNAUTHORIZED', message: '교사용 PIN 인증에 실패했습니다.' });
    }

    if (action === 'getTeacherData') {
      var currentCfg = readExamConfig_(cfgSheet);
      var submissions = readAllSubmissions_(subSheet);
      return jsonOutput_({ ok: true, config: currentCfg, submissions: submissions });
    }

    if (action === 'saveConfig') {
      var merged = mergeConfig_(body.config);
      setConfigValue_(cfgSheet, 'exam_config_json', JSON.stringify(merged));
      if (body.regradeExisting) {
        var regradeRes = regradeAllRows_(subSheet, merged);
        return jsonOutput_({
          ok: true,
          config: merged,
          updatedCount: regradeRes.updatedCount,
          submissions: regradeRes.submissions
        });
      }
      return jsonOutput_({ ok: true, config: merged });
    }

    if (action === 'regradeAll') {
      var cfgForRegrade = readExamConfig_(cfgSheet);
      var resAll = regradeAllRows_(subSheet, cfgForRegrade);
      return jsonOutput_({
        ok: true,
        updatedCount: resAll.updatedCount,
        submissions: resAll.submissions
      });
    }

    if (action === 'saveBlankDecision') {
      var bTargetId = String(body.submissionId || '').trim();
      var blankKey = String(body.blankKey || '').trim();
      var decision = body.decision === 'accept' ? 'accept' : (body.decision === 'reject' ? 'reject' : '');
      var bLastRow = subSheet.getLastRow();
      if (bLastRow < 2 || !bTargetId || !blankKey) {
        return jsonOutput_({ ok: false, code: 'NOT_FOUND', message: '제출 내역 또는 빈칸 정보를 찾을 수 없습니다.' });
      }
      var bRows = subSheet.getRange(2, 1, bLastRow - 1, SUBMISSION_HEADERS.length).getValues();
      var bCfg = readExamConfig_(cfgSheet);
      for (var bi = 0; bi < bRows.length; bi++) {
        if (String(bRows[bi][0]) === bTargetId) {
          var bObj = rowToSubmissionObj_(bRows[bi]);
          var nextBo = bObj.blank_overrides && typeof bObj.blank_overrides === 'object' ? bObj.blank_overrides : {};
          if (decision) {
            nextBo[blankKey] = decision;
          } else {
            delete nextBo[blankKey];
          }
          var bGrading = gradeSubmission_(bObj.answers, bCfg, nextBo);
          var bNewRow = buildSubmissionRow_(
            bObj.submission_id,
            bObj.submitted_at,
            bObj.grade,
            bObj.class_num,
            bObj.student_num,
            bObj.answers,
            bGrading,
            bObj.override_score,
            bObj.teacher_note,
            bCfg,
            nextBo,
            bObj.exam_date,
            bObj.attempt_num
          );
          subSheet.getRange(bi + 2, 1, 1, SUBMISSION_HEADERS.length).setValues([bNewRow]);
          return jsonOutput_({ ok: true, submission: rowToSubmissionObj_(bNewRow) });
        }
      }
      return jsonOutput_({ ok: false, code: 'NOT_FOUND', message: '제출 내역을 찾을 수 없습니다.' });
    }

    if (action === 'updateOverride') {
      var targetId = String(body.submissionId || '').trim();
      var lr = subSheet.getLastRow();
      if (lr < 2 || !targetId) {
        return jsonOutput_({ ok: false, code: 'NOT_FOUND', message: '제출 내역을 찾을 수 없습니다.' });
      }
      var allRows = subSheet.getRange(2, 1, lr - 1, SUBMISSION_HEADERS.length).getValues();
      var cfgNow = readExamConfig_(cfgSheet);
      for (var idx = 0; idx < allRows.length; idx++) {
        if (String(allRows[idx][0]) === targetId) {
          var obj = rowToSubmissionObj_(allRows[idx]);
          var gObj = obj.grading || gradeSubmission_(obj.answers, cfgNow, obj.blank_overrides);
          var ovVal = body.overrideScore === '' || body.overrideScore === null || body.overrideScore === undefined ? '' : Number(body.overrideScore);
          if (ovVal !== '' && (!isFinite(ovVal) || ovVal < 0 || ovVal > 100)) {
            return jsonOutput_({ ok: false, code: 'INVALID_INPUT', message: '조정 점수는 0~100 사이여야 합니다.' });
          }
          var newRow = buildSubmissionRow_(
            obj.submission_id,
            obj.submitted_at,
            obj.grade,
            obj.class_num,
            obj.student_num,
            obj.answers,
            gObj,
            ovVal,
            body.teacherNote,
            cfgNow,
            obj.blank_overrides,
            obj.exam_date,
            obj.attempt_num
          );
          subSheet.getRange(idx + 2, 1, 1, SUBMISSION_HEADERS.length).setValues([newRow]);
          return jsonOutput_({ ok: true, submission: rowToSubmissionObj_(newRow) });
        }
      }
      return jsonOutput_({ ok: false, code: 'NOT_FOUND', message: '제출 내역을 찾을 수 없습니다.' });
    }

    if (action === 'deleteSubmission') {
      var delId = String(body.submissionId || '').trim();
      var lastRowDel = subSheet.getLastRow();
      if (lastRowDel >= 2 && delId) {
        var ids = subSheet.getRange(2, 1, lastRowDel - 1, 1).getValues();
        for (var j = 0; j < ids.length; j++) {
          if (String(ids[j][0]) === delId) {
            subSheet.deleteRow(j + 2);
            return jsonOutput_({ ok: true });
          }
        }
      }
      return jsonOutput_({ ok: false, code: 'NOT_FOUND', message: '삭제할 제출 내역을 찾을 수 없습니다.' });
    }

    if (action === 'changePin') {
      var nextPin = String(body.newPin || '').trim();
      if (nextPin.length < 4) {
        return jsonOutput_({ ok: false, code: 'INVALID_INPUT', message: '새 PIN 번호는 4자리 이상이어야 합니다.' });
      }
      setConfigValue_(cfgSheet, 'teacher_pin', nextPin);
      return jsonOutput_({ ok: true });
    }

    return jsonOutput_({ ok: false, code: 'UNKNOWN_ACTION', message: '지원하지 않는 요청입니다.' });
  } catch (err) {
    return jsonOutput_({ ok: false, code: 'SERVER_ERROR', message: String(err && err.message ? err.message : err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {
      // ignore
    }
  }
}
