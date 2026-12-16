(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ExamData = factory();
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var EXAM_META = {
    lesson: 'Lesson 11',
    title: '수행 평가',
    unitTitle: '11. How Can I Get to the Library?',
    period: '1',
    objectives: [
      '목적지에 가는 방법을 묻고 답하는 말을 듣고 이해할 수 있다.',
      '목적지에 가는 방법을 묻고 답하는 말을 할 수 있다.'
    ]
  };

  var MATCHING_ITEMS = {
    students: [
      { id: '1', label: '1', name: '1번 학생', img: 'assets/student-1.jpg', color: '#2563eb' },
      { id: '2', label: '2', name: '2번 학생', img: 'assets/student-2.jpg', color: '#059669' },
      { id: '3', label: '3', name: '3번 학생', img: 'assets/student-3.jpg', color: '#ea580c' }
    ],
    places: [
      { id: '1', symbol: '①', name: '병원', img: 'assets/place-1.jpg' },
      { id: '2', symbol: '②', name: '은행', img: 'assets/place-2.jpg' },
      { id: '3', symbol: '③', name: '동물원', img: 'assets/place-3.jpg' }
    ],
    transports: [
      { id: 'a', symbol: 'ⓐ', name: '5번 버스', img: 'assets/transport-a.jpg' },
      { id: 'b', symbol: 'ⓑ', name: '지하철 9호선', img: 'assets/transport-b.jpg' },
      { id: 'c', symbol: 'ⓒ', name: '지하철 4호선', img: 'assets/transport-c.jpg' }
    ]
  };

  var REFERENCE_TABLE = {
    headers: ['목적지', '교통수단', '내리는 곳', '위치'],
    rows: [
      ['공원', '7번 버스', '시장', '은행 뒤'],
      ['박물관', '지하철 3호선', '학교', '공원 앞'],
      ['도서관', '9번 버스', '병원', '학교와 박물관 사이']
    ]
  };

  var DIALOGUE_QUESTIONS = [
    {
      id: 'q4',
      num: 4,
      targetLabel: '공원 (Park)',
      questionText: 'A: How can I get to the park?',
      segments: [
        { type: 'text', value: 'B: Take ' },
        { type: 'blank', id: 'b1', width: 'sm', placeholder: '교통수단' },
        { type: 'text', value: ' Number 7 and get off at the ' },
        { type: 'blank', id: 'b2', width: 'md', placeholder: '내리는 곳' },
        { type: 'text', value: '. It’s ' },
        { type: 'blank', id: 'b3', width: 'md', placeholder: '위치' },
        { type: 'text', value: ' the bank.' }
      ],
      blankLabels: ['4-(1) 교통수단', '4-(2) 내리는 곳', '4-(3) 위치']
    },
    {
      id: 'q5',
      num: 5,
      targetLabel: '박물관 (Museum)',
      questionText: 'A: How can I get to the museum?',
      segments: [
        { type: 'text', value: 'B: Take ' },
        { type: 'blank', id: 'b1', width: 'md', placeholder: '교통수단' },
        { type: 'text', value: ' Line 3 and ' },
        { type: 'blank', id: 'b2', width: 'sm', placeholder: '동사' },
        { type: 'text', value: ' ' },
        { type: 'blank', id: 'b3', width: 'sm', placeholder: '부사' },
        { type: 'text', value: ' at the ' },
        { type: 'blank', id: 'b4', width: 'md', placeholder: '내리는 곳' },
        { type: 'text', value: '. It’s ' },
        { type: 'blank', id: 'b5', width: 'lg', placeholder: '위치 (여러 단어)' },
        { type: 'text', value: ' the park.' }
      ],
      blankLabels: ['5-(1) 교통수단', '5-(2) 동사(get)', '5-(3) 부사(off)', '5-(4) 내리는 곳', '5-(5) 위치']
    },
    {
      id: 'q6',
      num: 6,
      targetLabel: '도서관 (Library)',
      questionText: 'A: How can I get to the library?',
      segments: [
        { type: 'text', value: 'B: Take ' },
        { type: 'blank', id: 'b1', width: 'sm', placeholder: '교통수단' },
        { type: 'text', value: ' Number 9 and get off at the ' },
        { type: 'blank', id: 'b2', width: 'md', placeholder: '내리는 곳' },
        { type: 'text', value: '. It’s ' },
        { type: 'blank', id: 'b3', width: 'md', placeholder: '위치1' },
        { type: 'text', value: ' the school ' },
        { type: 'blank', id: 'b4', width: 'sm', placeholder: '위치2' },
        { type: 'text', value: ' the museum.' }
      ],
      blankLabels: ['6-(1) 교통수단', '6-(2) 내리는 곳', '6-(3) 위치1', '6-(4) 위치2']
    }
  ];

  var DEFAULT_CONFIG = {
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

  function round1(num) {
    return Math.round((Number(num) || 0) * 10) / 10;
  }

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeConfig(partial) {
    var base = cloneJson(DEFAULT_CONFIG);
    if (!partial || typeof partial !== 'object') return base;

    if (typeof partial.examOpen === 'boolean') base.examOpen = partial.examOpen;
    if (typeof partial.showScoreToStudent === 'boolean') base.showScoreToStudent = partial.showScoreToStudent;
    if (typeof partial.answerKeyConfigured === 'boolean') base.answerKeyConfigured = partial.answerKeyConfigured;
    if (partial.duplicatePolicy === 'block' || partial.duplicatePolicy === 'overwrite' || partial.duplicatePolicy === 'append') {
      base.duplicatePolicy = partial.duplicatePolicy;
    }
    if (partial.defaultGrade) base.defaultGrade = Number(partial.defaultGrade) || 6;
    if (Array.isArray(partial.classes) && partial.classes.length) {
      base.classes = partial.classes
        .map(function (c) { return Number(c); })
        .filter(function (c) { return Number.isFinite(c) && c >= 1 && c <= 20; });
      if (!base.classes.length) base.classes = cloneJson(DEFAULT_CONFIG.classes);
    }
    if (partial.maxStudentNum) {
      base.maxStudentNum = Math.max(1, Math.min(40, Number(partial.maxStudentNum) || 28));
    }
    if (partial.gradingOptions && typeof partial.gradingOptions === 'object') {
      Object.assign(base.gradingOptions, partial.gradingOptions);
    }
    var md = Number(base.gradingOptions.typoMaxDistance);
    base.gradingOptions.typoMaxDistance = md === 0 || md === 2 ? md : 1;
    base.gradingOptions.typoCreditRatio = Number(base.gradingOptions.typoCreditRatio) === 0.5 ? 0.5 : 1;
    if (partial.levels && typeof partial.levels === 'object') {
      if (partial.levels.high !== undefined) base.levels.high = Number(partial.levels.high);
      if (partial.levels.mid !== undefined) base.levels.mid = Number(partial.levels.mid);
    }
    if (partial.points && typeof partial.points === 'object') {
      ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].forEach(function (k) {
        if (partial.points[k] !== undefined && Number.isFinite(Number(partial.points[k]))) {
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

  function stripPublicConfig(config) {
    var merged = mergeConfig(config);
    return {
      examOpen: merged.examOpen,
      showScoreToStudent: merged.showScoreToStudent,
      duplicatePolicy: merged.duplicatePolicy,
      answerKeyConfigured: merged.answerKeyConfigured,
      defaultGrade: merged.defaultGrade,
      classes: merged.classes,
      maxStudentNum: merged.maxStudentNum,
      points: merged.points,
      levels: merged.levels
    };
  }

  function normalizeText(str, options) {
    var opts = Object.assign(
      { ignoreCase: true, ignoreSpaces: false, stripEdgePunctuation: true },
      options || {}
    );
    var s = String(str === undefined || str === null ? '' : str);
    s = s.replace(/\s+/g, ' ').trim();
    if (opts.stripEdgePunctuation) {
      s = s.replace(/^[.,!?;:'"()[\]]+|[.,!?;:'"()[\]]+$/g, '').trim();
    }
    if (opts.ignoreSpaces) {
      s = s.replace(/\s+/g, '');
    }
    if (opts.ignoreCase) {
      s = s.toLowerCase();
    }
    return s;
  }

  function isBlankCorrect(studentVal, acceptedSpec, options) {
    var normStudent = normalizeText(studentVal, options);
    if (!normStudent) return false;
    var candidates = String(acceptedSpec || '')
      .split('|')
      .map(function (part) { return normalizeText(part, options); })
      .filter(Boolean);
    return candidates.indexOf(normStudent) !== -1;
  }

  function damerauLevenshtein(a, b) {
    var s = String(a || '');
    var t = String(b || '');
    var m = s.length;
    var n = t.length;
    if (m === 0) return n;
    if (n === 0) return m;
    var dp = [];
    for (var i = 0; i <= m; i += 1) {
      dp[i] = new Array(n + 1);
      dp[i][0] = i;
    }
    for (var j = 0; j <= n; j += 1) {
      dp[0][j] = j;
    }
    for (var i2 = 1; i2 <= m; i2 += 1) {
      for (var j2 = 1; j2 <= n; j2 += 1) {
        var cost = s.charAt(i2 - 1) === t.charAt(j2 - 1) ? 0 : 1;
        var val = Math.min(
          dp[i2 - 1][j2] + 1,
          dp[i2][j2 - 1] + 1,
          dp[i2 - 1][j2 - 1] + cost
        );
        if (
          i2 > 1 &&
          j2 > 1 &&
          s.charAt(i2 - 1) === t.charAt(j2 - 2) &&
          s.charAt(i2 - 2) === t.charAt(j2 - 1)
        ) {
          val = Math.min(val, dp[i2 - 2][j2 - 2] + cost);
        }
        dp[i2][j2] = val;
      }
    }
    return dp[m][n];
  }

  function detectTypoCandidate(studentVal, acceptedSpec, options) {
    var opts = Object.assign(
      { ignoreCase: true, ignoreSpaces: false, stripEdgePunctuation: true },
      options || {}
    );
    var normStudent = normalizeText(studentVal, opts);
    if (!normStudent || isBlankCorrect(studentVal, acceptedSpec, opts)) return null;

    var rawParts = String(acceptedSpec || '')
      .split('|')
      .map(function (p) { return p.trim(); })
      .filter(Boolean);

    var studentNoSpace = normStudent.replace(/\s+/g, '');
    var best = null;

    for (var i = 0; i < rawParts.length; i += 1) {
      var rawCand = rawParts[i];
      var normCand = normalizeText(rawCand, opts);
      if (!normCand) continue;
      var candNoSpace = normCand.replace(/\s+/g, '');

      if (studentNoSpace && studentNoSpace === candNoSpace) {
        return {
          isCandidate: true,
          distance: 0,
          reason: '띄어쓰기 차이',
          closestAnswer: rawCand
        };
      }

      var dist = damerauLevenshtein(normStudent, normCand);
      var qualifies =
        (normCand.length >= 3 && dist === 1) ||
        (normCand.length >= 6 && dist === 2);

      if (qualifies && (!best || dist < best.distance)) {
        best = {
          isCandidate: true,
          distance: dist,
          reason: '철자 ' + dist + '글자 차이',
          closestAnswer: rawCand
        };
      }
    }

    return best;
  }

  function isTypoAutoAccepted(typo, maxDist) {
    if (!typo || maxDist <= 0) return false;
    if (typo.distance === 0) return maxDist >= 1;
    return typo.distance <= maxDist;
  }

  function classifyLevel(score100, levels) {
    var lv = levels || DEFAULT_CONFIG.levels;
    var val = Number(score100) || 0;
    if (val >= Number(lv.high)) return '상';
    if (val >= Number(lv.mid)) return '중';
    return '하';
  }

  function normalizeStudentAnswers(answers) {
    var src = answers && typeof answers === 'object' ? answers : {};
    function normMatch(v) {
      var o = v && typeof v === 'object' ? v : {};
      return {
        place: String(o.place || ''),
        transport: String(o.transport || '')
      };
    }
    function normArr(v, len) {
      var arr = Array.isArray(v) ? v : [];
      var out = [];
      for (var i = 0; i < len; i += 1) {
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

  function gradeSubmission(answers, config, blankOverrides) {
    var cfg = mergeConfig(config);
    var ans = normalizeStudentAnswers(answers);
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
        score = round1(qMax * 0.5);
        status = '△';
      } else {
        score = 0;
        status = 'X';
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

      for (var i = 0; i < totalBlanks; i += 1) {
        var bKey = qk + ':' + i;
        var decision = overrides[bKey] === 'accept' ? 'accept' : (overrides[bKey] === 'reject' ? 'reject' : '');
        var autoOk = isBlankCorrect(stArr[i], keyArr[i], opts);
        var typo = !autoOk ? detectTypoCandidate(stArr[i], keyArr[i], opts) : null;
        var autoTypo = Boolean(!autoOk && decision === '' && isTypoAutoAccepted(typo, maxDist));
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
        score = round1((qMax * earnedUnits) / totalBlanks);
        status = '△';
      } else if (!partial && allAccepted) {
        var minCredit = Math.min.apply(null, blankMeta.map(function (m) { return m.credit; }));
        score = round1(qMax * minCredit);
        status = minCredit === 1 ? 'O' : '△';
      } else {
        score = 0;
        status = 'X';
      }
      rawScore += score;
      questions[qk] = {
        score: score,
        maxScore: qMax,
        status: status,
        details: {
          correctCount: blankMeta.filter(function (m) { return m.credit > 0; }).length,
          earnedUnits: round1(earnedUnits),
          totalBlanks: totalBlanks,
          blanks: blankResults,
          blankMeta: blankMeta
        }
      };
    });

    rawScore = round1(rawScore);
    maxScore = round1(maxScore);
    var score100 = maxScore > 0 ? round1((rawScore / maxScore) * 100) : 0;
    var level = classifyLevel(score100, cfg.levels);

    return {
      rawScore: rawScore,
      maxScore: maxScore,
      score100: score100,
      level: level,
      pendingTypoCount: pendingTypoCount,
      questions: questions
    };
  }

  function getEffectiveScore100(sub) {
    if (sub && sub.override_score !== '' && sub.override_score !== null && sub.override_score !== undefined) {
      var ov = Number(sub.override_score);
      if (Number.isFinite(ov)) return round1(ov);
    }
    if (sub && sub.final_score_100 !== undefined && sub.final_score_100 !== null && sub.final_score_100 !== '') {
      var fn = Number(sub.final_score_100);
      if (Number.isFinite(fn)) return round1(fn);
    }
    return round1(sub ? sub.score_100 : 0);
  }

  function getEffectiveLevel(sub, config) {
    var cfg = mergeConfig(config);
    return classifyLevel(getEffectiveScore100(sub), cfg.levels);
  }

  function getPlaceLabel(id) {
    var found = MATCHING_ITEMS.places.find(function (p) { return p.id === String(id); });
    return found ? found.symbol + ' ' + found.name : '-';
  }

  function getTransportLabel(id) {
    var found = MATCHING_ITEMS.transports.find(function (t) { return t.id === String(id); });
    return found ? found.symbol + ' ' + found.name : '-';
  }

  function ensureSubmissionGrading(sub, config) {
    if (
      sub &&
      sub.grading &&
      sub.grading.questions &&
      sub.grading.questions.q4 &&
      sub.grading.questions.q4.details &&
      Array.isArray(sub.grading.questions.q4.details.blankMeta)
    ) {
      return sub.grading;
    }
    return gradeSubmission(sub ? sub.answers : {}, config, sub ? sub.blank_overrides : {});
  }

  function collectTypoCandidates(submissions, config) {
    var cfg = mergeConfig(config);
    var list = Array.isArray(submissions) ? submissions : [];
    var items = [];
    list.forEach(function (sub) {
      var ans = normalizeStudentAnswers(sub.answers);
      var g = ensureSubmissionGrading(sub, cfg);
      DIALOGUE_QUESTIONS.forEach(function (dq) {
        var qg = g.questions[dq.id];
        if (!qg || !qg.details || !Array.isArray(qg.details.blankMeta)) return;
        for (var i = 0; i < dq.blankLabels.length; i += 1) {
          var meta = qg.details.blankMeta[i];
          if (meta && meta.typo && !meta.ok && meta.decision !== 'reject') {
            items.push({
              submissionId: sub.submission_id,
              grade: Number(sub.grade),
              classNum: Number(sub.class_num),
              studentNum: Number(sub.student_num),
              questionId: dq.id,
              questionNum: dq.num,
              blankIndex: i,
              blankKey: dq.id + ':' + i,
              blankLabel: dq.blankLabels[i],
              studentText: ans[dq.id][i],
              expectedSpec: cfg.answerKey[dq.id][i],
              closestAnswer: meta.typo.closestAnswer,
              reason: meta.typo.reason,
              distance: meta.typo.distance
            });
          }
        }
      });
    });
    return items;
  }

  function collectAutoTypoAccepted(submissions, config) {
    var cfg = mergeConfig(config);
    var list = Array.isArray(submissions) ? submissions : [];
    var items = [];
    list.forEach(function (sub) {
      var ans = normalizeStudentAnswers(sub.answers);
      var g = ensureSubmissionGrading(sub, cfg);
      DIALOGUE_QUESTIONS.forEach(function (dq) {
        var qg = g.questions[dq.id];
        if (!qg || !qg.details || !Array.isArray(qg.details.blankMeta)) return;
        for (var i = 0; i < dq.blankLabels.length; i += 1) {
          var meta = qg.details.blankMeta[i];
          if (meta && meta.autoTypo && meta.typo) {
            items.push({
              submissionId: sub.submission_id,
              grade: Number(sub.grade),
              classNum: Number(sub.class_num),
              studentNum: Number(sub.student_num),
              blankLabel: dq.blankLabels[i],
              studentText: ans[dq.id][i],
              closestAnswer: meta.typo.closestAnswer,
              reason: meta.typo.reason,
              credit: meta.credit
            });
          }
        }
      });
    });
    return items;
  }

  function getExamDate(sub) {
    if (sub && sub.exam_date) return String(sub.exam_date).slice(0, 10);
    return sub && sub.submitted_at ? String(sub.submitted_at).slice(0, 10) : '';
  }

  function getAttemptNum(sub) {
    var n = Number(sub && sub.attempt_num);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  }

  function filterSubmissionsByDateAndAttempt(submissions, config, options) {
    var opts = options || {};
    var cls = opts.classNum;
    var examDate = opts.examDate;
    var attemptMode = opts.attemptMode || 'all';
    var list = (Array.isArray(submissions) ? submissions : []).filter(function (s) {
      if (cls && cls !== 'all' && Number(s.class_num) !== Number(cls)) return false;
      if (examDate && examDate !== 'all' && getExamDate(s) !== String(examDate)) return false;
      return true;
    });

    if (attemptMode === 'all') return list;

    var grouped = {};
    list.forEach(function (s) {
      var key = Number(s.grade) + '-' + Number(s.class_num) + '-' + Number(s.student_num);
      var prev = grouped[key];
      if (!prev) {
        grouped[key] = s;
        return;
      }
      if (attemptMode === 'latest') {
        var cmp = String(s.submitted_at || '').localeCompare(String(prev.submitted_at || ''));
        if (cmp > 0 || (cmp === 0 && getAttemptNum(s) > getAttemptNum(prev))) {
          grouped[key] = s;
        }
      } else if (attemptMode === 'best') {
        var sScore = getEffectiveScore100(s);
        var pScore = getEffectiveScore100(prev);
        if (
          sScore > pScore ||
          (sScore === pScore && String(s.submitted_at || '').localeCompare(String(prev.submitted_at || '')) > 0)
        ) {
          grouped[key] = s;
        }
      }
    });

    return Object.keys(grouped).map(function (k) { return grouped[k]; });
  }

  function computeAnalytics(submissions, config, filterClass) {
    var cfg = mergeConfig(config);
    var allSubs = Array.isArray(submissions) ? submissions : [];
    var filtered =
      filterClass && filterClass !== 'all'
        ? allSubs.filter(function (s) { return Number(s.class_num) === Number(filterClass); })
        : allSubs.slice();

    var uniqueStudents = {};
    filtered.forEach(function (s) {
      uniqueStudents[Number(s.grade) + '-' + Number(s.class_num) + '-' + Number(s.student_num)] = true;
    });
    var uniqueStudentCount = Object.keys(uniqueStudents).length;

    var scores = filtered.map(function (s) { return getEffectiveScore100(s); });
    var count = scores.length;
    var sum = scores.reduce(function (acc, v) { return acc + v; }, 0);
    var avg = count ? round1(sum / count) : 0;
    var min = count ? Math.min.apply(null, scores) : 0;
    var max = count ? Math.max.apply(null, scores) : 0;
    var variance = count
      ? scores.reduce(function (acc, v) { return acc + Math.pow(v - avg, 2); }, 0) / count
      : 0;
    var sd = count ? round1(Math.sqrt(variance)) : 0;

    var levelCounts = { 상: 0, 중: 0, 하: 0 };
    filtered.forEach(function (s) {
      var lv = getEffectiveLevel(s, cfg);
      if (levelCounts[lv] !== undefined) levelCounts[lv] += 1;
    });

    // Per-class summary across all submissions (grouped by class_num)
    var classMap = {};
    cfg.classes.forEach(function (c) {
      classMap[c] = [];
    });
    allSubs.forEach(function (s) {
      var c = Number(s.class_num);
      if (!classMap[c]) classMap[c] = [];
      classMap[c].push(s);
    });

    var classSummary = Object.keys(classMap)
      .map(function (c) { return Number(c); })
      .sort(function (a, b) { return a - b; })
      .map(function (c) {
        var list = classMap[c];
        var scs = list.map(function (s) { return getEffectiveScore100(s); });
        var cnt = scs.length;
        var cAvg = cnt ? round1(scs.reduce(function (a, b) { return a + b; }, 0) / cnt) : 0;
        var cMin = cnt ? Math.min.apply(null, scs) : 0;
        var cMax = cnt ? Math.max.apply(null, scs) : 0;
        var lv = { 상: 0, 중: 0, 하: 0 };
        list.forEach(function (s) {
          lv[getEffectiveLevel(s, cfg)] += 1;
        });
        var submittedNums = {};
        list.forEach(function (s) { submittedNums[Number(s.student_num)] = true; });
        var missing = [];
        for (var n = 1; n <= cfg.maxStudentNum; n += 1) {
          if (!submittedNums[n]) missing.push(n);
        }
        return {
          classNum: c,
          count: cnt,
          avg: cAvg,
          min: cMin,
          max: cMax,
          levels: lv,
          missingNums: missing
        };
      });

    var missingNumbers = [];
    if (filterClass && filterClass !== 'all') {
      var foundClass = classSummary.find(function (cs) { return cs.classNum === Number(filterClass); });
      if (foundClass) missingNumbers = foundClass.missingNums.slice();
    }

    // Per-question stats (q1..q6)
    var qKeys = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'];
    var qLabels = {
      q1: '1번 (듣기 연결 1)',
      q2: '2번 (듣기 연결 2)',
      q3: '3번 (듣기 연결 3)',
      q4: '4번 (공원 대화)',
      q5: '5번 (박물관 대화)',
      q6: '6번 (도서관 대화)'
    };

    var questionStats = qKeys.map(function (qk) {
      var fullCount = 0;
      var partialCount = 0;
      var wrongCount = 0;
      var earnedSum = 0;
      var maxPossible = Number(cfg.points[qk]) || 0;

      filtered.forEach(function (s) {
        var g = ensureSubmissionGrading(s, cfg);
        var qRes = g.questions[qk];
        if (!qRes) return;
        earnedSum += Number(qRes.score) || 0;
        if (qRes.status === 'O') fullCount += 1;
        else if (qRes.status === '△') partialCount += 1;
        else wrongCount += 1;
      });

      var accuracy = count && maxPossible > 0 ? round1((earnedSum / (count * maxPossible)) * 100) : 0;
      var fullRate = count ? round1((fullCount / count) * 100) : 0;

      return {
        key: qk,
        label: qLabels[qk],
        maxPoints: maxPossible,
        avgScore: count ? round1(earnedSum / count) : 0,
        accuracy: accuracy,
        fullRate: fullRate,
        fullCount: fullCount,
        partialCount: partialCount,
        wrongCount: wrongCount
      };
    });

    // Q1~Q3 matching distribution
    var matchingStats = ['q1', 'q2', 'q3'].map(function (qk, idx) {
      var placeOk = 0;
      var transportOk = 0;
      var bothOk = 0;
      filtered.forEach(function (s) {
        var g = ensureSubmissionGrading(s, cfg);
        var d = g.questions[qk].details;
        if (d.placeOk) placeOk += 1;
        if (d.transportOk) transportOk += 1;
        if (d.placeOk && d.transportOk) bothOk += 1;
      });
      return {
        key: qk,
        num: idx + 1,
        placeRate: count ? round1((placeOk / count) * 100) : 0,
        transportRate: count ? round1((transportOk / count) * 100) : 0,
        bothRate: count ? round1((bothOk / count) * 100) : 0
      };
    });

    // Q4~Q6 blank-level analysis (12 blanks)
    var blankStats = [];
    DIALOGUE_QUESTIONS.forEach(function (dq) {
      var keyArr = cfg.answerKey[dq.id];
      for (var i = 0; i < keyArr.length; i += 1) {
        var correctCnt = 0;
        var wrongMap = {};
        filtered.forEach(function (s) {
          var ans = normalizeStudentAnswers(s.answers);
          var val = ans[dq.id][i];
          var g = ensureSubmissionGrading(s, cfg);
          var qg = g.questions[dq.id];
          var ok = qg && qg.details && Array.isArray(qg.details.blanks)
            ? Boolean(qg.details.blanks[i])
            : isBlankCorrect(val, keyArr[i], cfg.gradingOptions);
          if (ok) {
            correctCnt += 1;
          } else {
            var disp = String(val || '').trim() || '(미입력)';
            wrongMap[disp] = (wrongMap[disp] || 0) + 1;
          }
        });
        var topWrong = Object.keys(wrongMap)
          .map(function (k) { return { text: k, count: wrongMap[k] }; })
          .sort(function (a, b) { return b.count - a.count; })
          .slice(0, 3);

        blankStats.push({
          questionId: dq.id,
          questionNum: dq.num,
          blankIndex: i,
          label: dq.blankLabels[i],
          expected: keyArr[i],
          correctCount: correctCnt,
          totalCount: count,
          accuracy: count ? round1((correctCnt / count) * 100) : 0,
          topWrong: topWrong
        });
      }
    });

    var weakestBlanks = blankStats
      .slice()
      .sort(function (a, b) { return a.accuracy - b.accuracy; })
      .slice(0, 4);

    return {
      count: count,
      uniqueStudentCount: uniqueStudentCount,
      avg: avg,
      sd: sd,
      min: min,
      max: max,
      levelCounts: levelCounts,
      classSummary: classSummary,
      missingNumbers: missingNumbers,
      questionStats: questionStats,
      matchingStats: matchingStats,
      blankStats: blankStats,
      weakestBlanks: weakestBlanks
    };
  }

  function buildExcelSheetsData(submissions, config, scopeLabel) {
    var cfg = mergeConfig(config);
    var subs = (Array.isArray(submissions) ? submissions : []).slice().sort(function (a, b) {
      if (Number(a.grade) !== Number(b.grade)) return Number(a.grade) - Number(b.grade);
      if (Number(a.class_num) !== Number(b.class_num)) return Number(a.class_num) - Number(b.class_num);
      if (Number(a.student_num) !== Number(b.student_num)) return Number(a.student_num) - Number(b.student_num);
      var tCmp = String(a.submitted_at || '').localeCompare(String(b.submitted_at || ''));
      if (tCmp !== 0) return tCmp;
      return getAttemptNum(a) - getAttemptNum(b);
    });

    var analyticsAll = computeAnalytics(subs, cfg, 'all');

    // Sheet 1: 성적표
    var scoreHeader = [
      '학년',
      '반',
      '번호',
      '응시회차',
      '시험날짜',
      '제출시각',
      '1번(' + cfg.points.q1 + ')',
      '2번(' + cfg.points.q2 + ')',
      '3번(' + cfg.points.q3 + ')',
      '4번(' + cfg.points.q4 + ')',
      '5번(' + cfg.points.q5 + ')',
      '6번(' + cfg.points.q6 + ')',
      '원점수',
      '만점',
      '100점환산',
      '교사조정점수',
      '최종점수',
      '성취수준',
      '교사메모'
    ];
    var scoreRows = [scoreHeader];
    subs.forEach(function (s) {
      var g = ensureSubmissionGrading(s, cfg);
      var eff = getEffectiveScore100(s);
      scoreRows.push([
        Number(s.grade),
        Number(s.class_num),
        Number(s.student_num),
        getAttemptNum(s) + '차',
        getExamDate(s),
        s.submitted_at || '',
        g.questions.q1.score,
        g.questions.q2.score,
        g.questions.q3.score,
        g.questions.q4.score,
        g.questions.q5.score,
        g.questions.q6.score,
        g.rawScore,
        g.maxScore,
        g.score100,
        s.override_score !== '' && s.override_score !== null && s.override_score !== undefined ? Number(s.override_score) : '',
        eff,
        getEffectiveLevel(s, cfg),
        s.teacher_note || ''
      ]);
    });

    // Sheet 2: 반별_요약분석
    var classRows = [
      [
        '구분',
        '응시인원',
        '평균(100점)',
        '표준편차',
        '최고점',
        '최저점',
        '상(' + cfg.levels.high + '↑)',
        '중(' + cfg.levels.mid + '↑)',
        '하(' + cfg.levels.mid + '↓)',
        '미응시 번호'
      ]
    ];
    classRows.push([
      scopeLabel || '전체 합계',
      analyticsAll.count,
      analyticsAll.avg,
      analyticsAll.sd,
      analyticsAll.max,
      analyticsAll.min,
      analyticsAll.levelCounts['상'],
      analyticsAll.levelCounts['중'],
      analyticsAll.levelCounts['하'],
      '-'
    ]);
    analyticsAll.classSummary.forEach(function (cs) {
      if (cs.count === 0 && cfg.classes.indexOf(cs.classNum) === -1) return;
      var list = subs.filter(function (s) { return Number(s.class_num) === cs.classNum; });
      var cAnalytics = computeAnalytics(list, cfg, 'all');
      classRows.push([
        cs.classNum + '반',
        cs.count,
        cs.avg,
        cAnalytics.sd,
        cs.max,
        cs.min,
        cs.levels['상'],
        cs.levels['중'],
        cs.levels['하'],
        cs.missingNums.length ? cs.missingNums.join(', ') : '없음'
      ]);
    });

    // Sheet 3: 문항별_정답률분석
    var itemRows = [
      ['구분', '문항/빈칸', '배점/인정정답', '평균득점', '정답률(%)', '완전정답(O)', '부분정답(△)', '오답(X)', '주요 오답 Top3']
    ];
    analyticsAll.questionStats.forEach(function (qs) {
      itemRows.push([
        '문항',
        qs.label,
        qs.maxPoints + '점',
        qs.avgScore,
        qs.accuracy,
        qs.fullCount,
        qs.partialCount,
        qs.wrongCount,
        '-'
      ]);
    });
    analyticsAll.blankStats.forEach(function (bs) {
      itemRows.push([
        '세부빈칸',
        bs.label,
        bs.expected,
        '-',
        bs.accuracy,
        bs.correctCount,
        0,
        bs.totalCount - bs.correctCount,
        bs.topWrong.map(function (w) { return w.text + '(' + w.count + '명)'; }).join(', ') || '없음'
      ]);
    });

    // Sheet 4: 학생별_세부답안
    var detailHeader = [
      '학년',
      '반',
      '번호',
      '응시회차',
      '시험날짜',
      '제출시각',
      '1번(목적지/교통)',
      '2번(목적지/교통)',
      '3번(목적지/교통)'
    ];
    DIALOGUE_QUESTIONS.forEach(function (dq) {
      dq.blankLabels.forEach(function (lbl) {
        detailHeader.push(lbl);
      });
    });
    var detailRows = [detailHeader];
    subs.forEach(function (s) {
      var ans = normalizeStudentAnswers(s.answers);
      var row = [
        Number(s.grade),
        Number(s.class_num),
        Number(s.student_num),
        getAttemptNum(s) + '차',
        getExamDate(s),
        s.submitted_at || '',
        getPlaceLabel(ans.q1.place) + ' / ' + getTransportLabel(ans.q1.transport),
        getPlaceLabel(ans.q2.place) + ' / ' + getTransportLabel(ans.q2.transport),
        getPlaceLabel(ans.q3.place) + ' / ' + getTransportLabel(ans.q3.transport)
      ];
      ['q4', 'q5', 'q6'].forEach(function (qk) {
        ans[qk].forEach(function (v) { row.push(v || ''); });
      });
      detailRows.push(row);
    });

    return {
      성적표: scoreRows,
      반별_요약분석: classRows,
      문항별_정답률분석: itemRows,
      학생별_세부답안: detailRows
    };
  }

  function createDemoSubmissions(config) {
    var cfg = mergeConfig(config);
    var samples = [
      // 1반 (6명)
      { class_num: 1, student_num: 1, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hospital', 'between', 'and'] },
      { class_num: 1, student_num: 2, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['bus', 'market', 'behind'], q5: ['subway', 'get', 'off', 'school', 'in front'], q6: ['bus', 'hospital', 'between', 'and'] },
      { class_num: 1, student_num: 3, q1: ['1', 'a'], q2: ['3', 'b'], q3: ['2', 'c'], q4: ['bus', 'maket', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hosptial', 'between', 'and'] },
      { class_num: 1, student_num: 4, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'next to'], q5: ['the subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hospital', 'between', 'and'] },
      { class_num: 1, student_num: 5, q1: ['2', 'a'], q2: ['1', 'c'], q3: ['3', 'b'], q4: ['bus', 'store', 'behind'], q5: ['bus', 'get', 'on', 'school', 'front of'], q6: ['bus', 'hospital', 'next', 'to'] },
      { class_num: 1, student_num: 7, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hospital', 'between', 'and'] },
      // 2반 (6명)
      { class_num: 2, student_num: 1, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hospital', 'between', 'and'] },
      { class_num: 2, student_num: 2, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'infront of'], q6: ['Bus', 'hospital', 'between', 'and'] },
      { class_num: 2, student_num: 3, q1: ['1', 'b'], q2: ['2', 'a'], q3: ['3', 'c'], q4: ['bus', 'market', 'behind'], q5: ['subway', 'go', 'off', 'school', 'in front of'], q6: ['bus', 'hospital', 'between', 'and'] },
      { class_num: 2, student_num: 5, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'in front of'], q5: ['Subway', 'get', 'off', 'park', 'in front of'], q6: ['Bus', 'hospital', 'behind', 'and'] },
      { class_num: 2, student_num: 6, q1: ['3', 'c'], q2: ['2', 'b'], q3: ['1', 'a'], q4: ['train', 'market', 'behind'], q5: ['Subway', 'take', 'off', 'school', 'next to'], q6: ['Bus', 'school', 'between', 'or'] },
      { class_num: 2, student_num: 8, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hospital', 'between', 'and'] },
      // 3반 (1차 2026-12-15 + 2차 2026-12-16 재응시 포함)
      { class_num: 3, student_num: 1, exam_date: '2026-12-15', submitted_at: '2026-12-15 09:40:00', attempt_num: 1, q1: ['1', 'b'], q2: ['2', 'a'], q3: ['3', 'c'], q4: ['Bus', 'market', 'next to'], q5: ['Subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hospital', 'between', 'and'] },
      { class_num: 3, student_num: 1, exam_date: '2026-12-16', submitted_at: '2026-12-16 10:22:00', attempt_num: 2, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hospital', 'between', 'and'] },
      { class_num: 3, student_num: 2, q1: ['1', 'a'], q2: ['2', 'c'], q3: ['3', 'b'], q4: ['bus', 'market', 'behind'], q5: ['subway', 'get', 'off', 'school', 'in front of'], q6: ['bus', 'hsptal', 'between', 'and'] },
      { class_num: 3, student_num: 4, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'in front'], q6: ['Bus', 'hospital', 'between', 'to'] },
      { class_num: 3, student_num: 5, q1: ['2', 'b'], q2: ['1', 'a'], q3: ['3', 'c'], q4: ['Bus', 'bank', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hospital', 'between', 'and'] },
      { class_num: 3, student_num: 6, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'behind'], q5: ['Subway', 'get', 'out', 'school', 'behind'], q6: ['Subway', 'hospital', 'between', 'and'] },
      { class_num: 3, student_num: 9, q1: ['1', 'a'], q2: ['2', 'b'], q3: ['3', 'c'], q4: ['Bus', 'market', 'behind'], q5: ['Subway', 'get', 'off', 'school', 'in front of'], q6: ['Bus', 'hospital', 'between', 'and'] }
    ];

    return samples.map(function (item, idx) {
      var answers = {
        q1: { place: item.q1[0], transport: item.q1[1] },
        q2: { place: item.q2[0], transport: item.q2[1] },
        q3: { place: item.q3[0], transport: item.q3[1] },
        q4: item.q4,
        q5: item.q5,
        q6: item.q6
      };
      var g = gradeSubmission(answers, cfg, {});
      var submittedAt = item.submitted_at || ('2026-12-16 10:' + String(10 + idx).padStart(2, '0') + ':00');
      var examDate = item.exam_date || submittedAt.slice(0, 10);
      return {
        submission_id: 'demo-' + (idx + 1),
        submitted_at: submittedAt,
        exam_date: examDate,
        attempt_num: item.attempt_num || 1,
        grade: cfg.defaultGrade,
        class_num: item.class_num,
        student_num: item.student_num,
        raw_score: g.rawScore,
        max_score: g.maxScore,
        score_100: g.score100,
        final_score_100: g.score100,
        level: g.level,
        override_score: '',
        teacher_note: '',
        blank_overrides: {},
        answers: answers,
        grading: g
      };
    });
  }

  return {
    EXAM_META: EXAM_META,
    MATCHING_ITEMS: MATCHING_ITEMS,
    REFERENCE_TABLE: REFERENCE_TABLE,
    DIALOGUE_QUESTIONS: DIALOGUE_QUESTIONS,
    DEFAULT_CONFIG: DEFAULT_CONFIG,
    mergeConfig: mergeConfig,
    stripPublicConfig: stripPublicConfig,
    normalizeText: normalizeText,
    isBlankCorrect: isBlankCorrect,
    damerauLevenshtein: damerauLevenshtein,
    detectTypoCandidate: detectTypoCandidate,
    isTypoAutoAccepted: isTypoAutoAccepted,
    classifyLevel: classifyLevel,
    normalizeStudentAnswers: normalizeStudentAnswers,
    gradeSubmission: gradeSubmission,
    ensureSubmissionGrading: ensureSubmissionGrading,
    collectTypoCandidates: collectTypoCandidates,
    collectAutoTypoAccepted: collectAutoTypoAccepted,
    getEffectiveScore100: getEffectiveScore100,
    getEffectiveLevel: getEffectiveLevel,
    getExamDate: getExamDate,
    getAttemptNum: getAttemptNum,
    filterSubmissionsByDateAndAttempt: filterSubmissionsByDateAndAttempt,
    getPlaceLabel: getPlaceLabel,
    getTransportLabel: getTransportLabel,
    computeAnalytics: computeAnalytics,
    buildExcelSheetsData: buildExcelSheetsData,
    createDemoSubmissions: createDemoSubmissions
  };
});
