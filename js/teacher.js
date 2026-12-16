(function () {
  'use strict';

  var ExamData = window.ExamData;
  var ApiClient = window.ApiClient;
  var SESSION_PIN_KEY = 'lesson11_teacher_pin';

  var state = {
    pin: '',
    isDemo: false,
    authenticated: false,
    activeTab: 'qr',
    config: ExamData.mergeConfig(null),
    submissions: [],
    autoRefreshTimer: null,
    loadingCount: 0,
    selectedSubmissionId: null,
    keyActiveStudentId: null,
    keyDrag: null,
    draftMatchingKey: {
      q1: { place: '1', transport: 'a' },
      q2: { place: '2', transport: 'b' },
      q3: { place: '3', transport: 'c' }
    }
  };

  var els = {
    modeBadge: document.getElementById('modeBadge'),
    topRefreshBtn: document.getElementById('topRefreshBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    authSection: document.getElementById('authSection'),
    dashboardSection: document.getElementById('dashboardSection'),
    demoBanner: document.getElementById('demoBanner'),
    exitDemoBtn: document.getElementById('exitDemoBtn'),
    answerKeyStatusBanner: document.getElementById('answerKeyStatusBanner'),
    goAnswerTabBtn: document.getElementById('goAnswerTabBtn'),

    loginGasUrl: document.getElementById('loginGasUrl'),
    loginPin: document.getElementById('loginPin'),
    loginBtn: document.getElementById('loginBtn'),
    enterDemoBtn: document.getElementById('enterDemoBtn'),

    qrBaseUrl: document.getElementById('qrBaseUrl'),
    cfgDefaultGrade: document.getElementById('cfgDefaultGrade'),
    cfgMaxStudentNum: document.getElementById('cfgMaxStudentNum'),
    classChipGrid: document.getElementById('classChipGrid'),
    presetClassesBtn: document.getElementById('presetClassesBtn'),
    cfgExamOpen: document.getElementById('cfgExamOpen'),
    cfgShowScore: document.getElementById('cfgShowScore'),
    cfgDuplicatePolicy: document.getElementById('cfgDuplicatePolicy'),
    saveQrConfigBtn: document.getElementById('saveQrConfigBtn'),
    printQrBtn: document.getElementById('printQrBtn'),
    qrGrid: document.getElementById('qrGrid'),

    totalPointsBadge: document.getElementById('totalPointsBadge'),
    answerConfiguredBadge: document.getElementById('answerConfiguredBadge'),
    clearKeyMatchingBtn: document.getElementById('clearKeyMatchingBtn'),
    clearActiveKeyStudentBtn: document.getElementById('clearActiveKeyStudentBtn'),
    keyMatchActiveBadge: document.getElementById('keyMatchActiveBadge'),
    keyMatchingBoard: document.getElementById('keyMatchingBoard'),
    keyMatchingSvg: document.getElementById('keyMatchingSvg'),
    keyColStudents: document.getElementById('keyColStudents'),
    keyColPlaces: document.getElementById('keyColPlaces'),
    keyColTransports: document.getElementById('keyColTransports'),
    keyMatchPointsRow: document.getElementById('keyMatchPointsRow'),
    keyDialogueEditor: document.getElementById('keyDialogueEditor'),
    optTypoMaxDistance: document.getElementById('optTypoMaxDistance'),
    optTypoCreditRatio: document.getElementById('optTypoCreditRatio'),
    optPartial: document.getElementById('optPartial'),
    optIgnoreCase: document.getElementById('optIgnoreCase'),
    optIgnoreSpaces: document.getElementById('optIgnoreSpaces'),
    optStripPunct: document.getElementById('optStripPunct'),
    lvlHigh: document.getElementById('lvlHigh'),
    lvlMid: document.getElementById('lvlMid'),
    saveAnswerConfigBtn: document.getElementById('saveAnswerConfigBtn'),
    saveAndRegradeBtn: document.getElementById('saveAndRegradeBtn'),

    filterClassSelect: document.getElementById('filterClassSelect'),
    filterDateSelect: document.getElementById('filterDateSelect'),
    attemptViewSelect: document.getElementById('attemptViewSelect'),
    sortSelect: document.getElementById('sortSelect'),
    searchStudentInput: document.getElementById('searchStudentInput'),
    autoRefreshCheck: document.getElementById('autoRefreshCheck'),
    resultsRefreshBtn: document.getElementById('resultsRefreshBtn'),
    quickExcelBtn: document.getElementById('quickExcelBtn'),
    kpiGrid: document.getElementById('kpiGrid'),
    missingCard: document.getElementById('missingCard'),
    missingTitle: document.getElementById('missingTitle'),
    missingCountBadge: document.getElementById('missingCountBadge'),
    missingNumsWrap: document.getElementById('missingNumsWrap'),
    typoReviewCard: document.getElementById('typoReviewCard'),
    typoAutoAcceptedBadge: document.getElementById('typoAutoAcceptedBadge'),
    typoCountBadge: document.getElementById('typoCountBadge'),
    typoReviewList: document.getElementById('typoReviewList'),
    questionChart: document.getElementById('questionChart'),
    classChart: document.getElementById('classChart'),
    weakestBadgeWrap: document.getElementById('weakestBadgeWrap'),
    blankStatGrid: document.getElementById('blankStatGrid'),
    tableCountBadge: document.getElementById('tableCountBadge'),
    resultsTableBody: document.getElementById('resultsTableBody'),

    excelScopeSelect: document.getElementById('excelScopeSelect'),
    excelDateSelect: document.getElementById('excelDateSelect'),
    excelAttemptSelect: document.getElementById('excelAttemptSelect'),
    downloadExcelBtn: document.getElementById('downloadExcelBtn'),
    downloadCsvBtn: document.getElementById('downloadCsvBtn'),

    settingsGasUrl: document.getElementById('settingsGasUrl'),
    saveGasUrlBtn: document.getElementById('saveGasUrlBtn'),
    gasTestResult: document.getElementById('gasTestResult'),
    newPinInput: document.getElementById('newPinInput'),
    changePinBtn: document.getElementById('changePinBtn'),

    qrModal: document.getElementById('qrModal'),
    qrModalTitle: document.getElementById('qrModalTitle'),
    qrModalBody: document.getElementById('qrModalBody'),
    closeQrModalBtn: document.getElementById('closeQrModalBtn'),
    detailModal: document.getElementById('detailModal'),
    detailModalTitle: document.getElementById('detailModalTitle'),
    detailModalBody: document.getElementById('detailModalBody'),
    closeDetailModalBtn: document.getElementById('closeDetailModalBtn'),

    loadingOverlay: document.getElementById('loadingOverlay'),
    loadingTitle: document.getElementById('loadingTitle'),
    loadingDesc: document.getElementById('loadingDesc'),

    toast: document.getElementById('toast')
  };

  var toastTimer = null;
  function showToast(msg, type) {
    els.toast.textContent = msg;
    els.toast.className = 'toast' + (type ? ' is-' + type : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.add('hidden');
    }, 3400);
  }

  function showLoading(title, desc) {
    state.loadingCount += 1;
    if (!els.loadingOverlay) return;
    if (els.loadingTitle) els.loadingTitle.textContent = title || '서버에 반영 중입니다...';
    if (els.loadingDesc) els.loadingDesc.textContent = desc || '잠시만 기다려 주세요. 창을 닫지 마세요.';
    els.loadingOverlay.classList.remove('hidden');
  }

  function hideLoading() {
    state.loadingCount = Math.max(0, state.loadingCount - 1);
    if (!els.loadingOverlay || state.loadingCount > 0) return;
    els.loadingOverlay.classList.add('hidden');
  }

  async function withLoading(title, desc, fn) {
    showLoading(title, desc);
    try {
      return await fn();
    } finally {
      hideLoading();
    }
  }

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function defaultStudentBaseUrl() {
    var cfg = window.APP_CONFIG || {};
    var configured = String(cfg.DEFAULT_STUDENT_PAGE_URL || '').trim();
    var proto = window.location.protocol;
    var host = window.location.hostname;
    if (configured && (proto === 'file:' || host === 'localhost' || host === '127.0.0.1')) {
      return configured;
    }
    var href = window.location.href.split('?')[0].split('#')[0];
    if (href.endsWith('/teacher.html')) {
      return href.replace(/\/teacher\.html$/, '/index.html');
    }
    if (href.endsWith('/')) {
      return href + 'index.html';
    }
    return href.replace(/[^/]*$/, 'index.html');
  }

  // =========================================================
  // Auth & Data Loading
  // =========================================================
  function enterDashboard(isDemo) {
    state.isDemo = Boolean(isDemo);
    state.authenticated = true;
    els.authSection.classList.add('hidden');
    els.dashboardSection.classList.remove('hidden');
    els.logoutBtn.classList.remove('hidden');
    els.topRefreshBtn.classList.remove('hidden');

    if (state.isDemo) {
      els.modeBadge.textContent = '데모 모드';
      els.modeBadge.className = 'badge badge-warning';
      els.demoBanner.classList.remove('hidden');
      state.config = ExamData.mergeConfig(null);
      state.submissions = ExamData.createDemoSubmissions(state.config);
      renderAll();
    } else {
      els.modeBadge.textContent = '실시간 연동됨';
      els.modeBadge.className = 'badge badge-success';
      els.demoBanner.classList.add('hidden');
      renderAll();
    }
  }

  function logout() {
    state.authenticated = false;
    state.isDemo = false;
    state.pin = '';
    stopAutoRefresh();
    try {
      sessionStorage.removeItem(SESSION_PIN_KEY);
    } catch (_) {}
    els.dashboardSection.classList.add('hidden');
    els.authSection.classList.remove('hidden');
    els.logoutBtn.classList.add('hidden');
    els.topRefreshBtn.classList.add('hidden');
    els.modeBadge.textContent = '연결 대기';
    els.modeBadge.className = 'badge badge-neutral';
  }

  async function refreshFromServer(options) {
    if (state.isDemo) {
      state.submissions = state.submissions.map(function (s) {
        var g = ExamData.gradeSubmission(s.answers, state.config, s.blank_overrides);
        var eff = s.override_score !== '' && s.override_score !== undefined ? Number(s.override_score) : g.score100;
        return Object.assign({}, s, {
          raw_score: g.rawScore,
          max_score: g.maxScore,
          score_100: g.score100,
          final_score_100: eff,
          level: ExamData.classifyLevel(eff, state.config.levels),
          grading: g
        });
      });
      renderResultsTab();
      showToast('데모 데이터를 새로고침했습니다.', 'success');
      return;
    }

    async function fetchAndRender() {
      var data = await ApiClient.getTeacherData(state.pin);
      state.config = ExamData.mergeConfig(data.config);
      state.submissions = Array.isArray(data.submissions) ? data.submissions : [];
      renderAll();
    }

    if (options && options.silent) {
      await fetchAndRender();
      return;
    }

    await withLoading(
      '최신 제출 기록 불러오는 중...',
      '서버에서 학생 답안과 채점 결과를 가져오고 있습니다.',
      fetchAndRender
    );
  }

  async function handleLogin() {
    var gasUrl = els.loginGasUrl.value.trim();
    var pin = els.loginPin.value.trim();
    if (!gasUrl) {
      showToast('Google Apps Script 웹앱 URL을 입력하거나 데모 모드를 이용하세요.', 'error');
      return;
    }
    if (!pin) {
      showToast('교사용 PIN 번호를 입력하세요.', 'error');
      return;
    }

    els.loginBtn.disabled = true;
    els.loginBtn.textContent = '연결 확인 중...';
    try {
      await withLoading(
        '교사용 대시보드 연결 중...',
        'PIN 확인 후 시험 설정과 제출 기록을 불러오고 있습니다.',
        async function () {
          ApiClient.setGasUrl(gasUrl);
          await ApiClient.verifyPin(pin);
          state.pin = pin;
          try {
            sessionStorage.setItem(SESSION_PIN_KEY, pin);
          } catch (_) {}
          var data = await ApiClient.getTeacherData(pin);
          state.config = ExamData.mergeConfig(data.config);
          state.submissions = Array.isArray(data.submissions) ? data.submissions : [];
          enterDashboard(false);
        }
      );
      showToast('로그인되었습니다.', 'success');
    } catch (err) {
      showToast(err.message || '로그인에 실패했습니다.', 'error');
    } finally {
      els.loginBtn.disabled = false;
      els.loginBtn.textContent = '연결 및 로그인';
    }
  }

  // =========================================================
  // Tabs
  // =========================================================
  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach(function (panel) {
      panel.classList.toggle('hidden', panel.id !== 'tab-' + tabName);
    });
    if (tabName === 'qr') renderQrGrid();
    if (tabName === 'answer') {
      requestAnimationFrame(drawAnswerKeyLines);
    }
    if (tabName === 'results') renderResultsTab();
  }

  // =========================================================
  // Tab 1: QR Distribution
  // =========================================================
  function renderQrConfigControls() {
    if (!els.qrBaseUrl.value) {
      els.qrBaseUrl.value = defaultStudentBaseUrl();
    }
    els.cfgDefaultGrade.value = String(state.config.defaultGrade || 6);
    els.cfgMaxStudentNum.value = String(state.config.maxStudentNum || 28);
    els.cfgExamOpen.checked = Boolean(state.config.examOpen);
    els.cfgShowScore.checked = Boolean(state.config.showScoreToStudent);
    els.cfgDuplicatePolicy.value = state.config.duplicatePolicy || 'append';

    var html = '';
    for (var c = 1; c <= 15; c += 1) {
      var checked = state.config.classes.indexOf(c) !== -1 ? 'checked' : '';
      html +=
        '<label class="class-chip">' +
          '<input type="checkbox" class="cfg-class-check" value="' + c + '" ' + checked + ' />' +
          '<span>' + c + '반</span>' +
        '</label>';
    }
    els.classChipGrid.innerHTML = html;

    els.classChipGrid.querySelectorAll('.cfg-class-check').forEach(function (chk) {
      chk.addEventListener('change', function () {
        state.config.classes = getCheckedClassesFromDom();
        renderQrGrid();
      });
    });
  }

  function getCheckedClassesFromDom() {
    var selected = [];
    els.classChipGrid.querySelectorAll('.cfg-class-check:checked').forEach(function (chk) {
      selected.push(Number(chk.value));
    });
    return selected.sort(function (a, b) { return a - b; });
  }

  function buildStudentQrUrl(classNum) {
    var base = (els.qrBaseUrl.value || defaultStudentBaseUrl()).trim();
    var grade = Number(els.cfgDefaultGrade.value) || state.config.defaultGrade || 6;
    var maxNum = Number(els.cfgMaxStudentNum.value) || state.config.maxStudentNum || 28;
    var sep = base.indexOf('?') === -1 ? '?' : '&';
    var url = base + sep + 'grade=' + grade + '&class=' + classNum + '&maxNum=' + maxNum;
    var gasUrl = ApiClient.getGasUrl();
    if (gasUrl) {
      url += '&api=' + encodeURIComponent(gasUrl);
    }
    return url;
  }

  function drawQrToCanvas(canvas, text, size) {
    if (window.QRCode && typeof window.QRCode.toCanvas === 'function') {
      window.QRCode.toCanvas(canvas, text, { width: size || 180, margin: 2 }, function (err) {
        if (err) drawFallbackQrPlaceholder(canvas, text, size || 180);
      });
    } else {
      drawFallbackQrPlaceholder(canvas, text, size || 180);
    }
  }

  function drawFallbackQrPlaceholder(canvas, text, size) {
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, size - 8, size - 8);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('QR 라이브러리 로드 대기', size / 2, size / 2 - 8);
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.fillText('링크 복사·체험 버튼 사용 가능', size / 2, size / 2 + 14);
    canvas.setAttribute('data-qr-text', text);
  }

  function renderQrGrid() {
    var classes = state.config.classes.length ? state.config.classes : [1];
    var grade = Number(els.cfgDefaultGrade.value) || state.config.defaultGrade || 6;

    els.qrGrid.innerHTML = classes
      .map(function (c) {
        var url = buildStudentQrUrl(c);
        return (
          '<article class="qr-card" data-class="' + c + '">' +
            '<h3 class="qr-card-title">' + grade + '학년 ' + c + '반</h3>' +
            '<div class="helper-text" style="margin:0;">11단원 영어 수행평가</div>' +
            '<div class="qr-canvas-box"><canvas id="qr-canvas-' + c + '" width="180" height="180"></canvas></div>' +
            '<div class="qr-url-preview" title="' + escapeHtml(url) + '">' + escapeHtml(url) + '</div>' +
            '<div class="qr-actions">' +
              '<button type="button" class="btn btn-primary btn-sm qr-big-btn" data-class="' + c + '">큰 화면 보기</button>' +
              '<button type="button" class="btn btn-secondary btn-sm qr-save-btn" data-class="' + c + '">PNG 저장</button>' +
              '<button type="button" class="btn btn-secondary btn-sm qr-copy-btn" data-class="' + c + '">링크 복사</button>' +
              '<a class="btn btn-ghost btn-sm" href="' + escapeHtml(url + '&preview=1') + '" target="_blank" rel="noopener">학생 화면 체험</a>' +
            '</div>' +
          '</article>'
        );
      })
      .join('');

    classes.forEach(function (c) {
      var canvas = document.getElementById('qr-canvas-' + c);
      if (canvas) drawQrToCanvas(canvas, buildStudentQrUrl(c), 180);
    });

    els.qrGrid.querySelectorAll('.qr-big-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openQrFullscreenModal(Number(btn.getAttribute('data-class')));
      });
    });

    els.qrGrid.querySelectorAll('.qr-save-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        downloadClassQrPng(Number(btn.getAttribute('data-class')));
      });
    });

    els.qrGrid.querySelectorAll('.qr-copy-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = buildStudentQrUrl(Number(btn.getAttribute('data-class')));
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            showToast('학생 응시 링크를 복사했습니다.', 'success');
          }).catch(function () {
            showToast('복사에 실패했습니다. URL을 직접 복사하세요.', 'error');
          });
        } else {
          showToast('클립보드 API를 지원하지 않는 환경입니다.', 'error');
        }
      });
    });
  }

  function openQrFullscreenModal(classNum) {
    var grade = Number(els.cfgDefaultGrade.value) || state.config.defaultGrade || 6;
    var url = buildStudentQrUrl(classNum);
    els.qrModalTitle.textContent = grade + '학년 ' + classNum + '반 수행평가 QR';
    els.qrModalBody.innerHTML =
      '<div style="font-size:15px; font-weight:700; color:var(--text-muted);">스마트폰/태블릿 카메라로 아래 QR 코드를 스캔하세요.</div>' +
      '<div class="qr-canvas-box"><canvas id="qrModalCanvas" width="300" height="300"></canvas></div>' +
      '<div class="qr-url-preview" style="max-height:none;">' + escapeHtml(url) + '</div>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="qrModalSaveBtn">PNG로 저장</button>';

    els.qrModal.classList.remove('hidden');
    var modalCanvas = document.getElementById('qrModalCanvas');
    drawQrToCanvas(modalCanvas, url, 300);
    document.getElementById('qrModalSaveBtn').addEventListener('click', function () {
      downloadClassQrPng(classNum);
    });
  }

  function downloadClassQrPng(classNum) {
    var grade = Number(els.cfgDefaultGrade.value) || state.config.defaultGrade || 6;
    var srcCanvas = document.getElementById('qr-canvas-' + classNum);
    if (!srcCanvas) return;

    var out = document.createElement('canvas');
    out.width = 420;
    out.height = 490;
    var ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(grade + '학년 ' + classNum + '반', out.width / 2, 46);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('11단원 영어 수행평가 (Lesson 11)', out.width / 2, 76);
    ctx.drawImage(srcCanvas, 40, 96, 340, 340);
    ctx.fillStyle = '#64748b';
    ctx.font = '14px sans-serif';
    ctx.fillText('QR 스캔 후 번호를 선택해 응시하세요', out.width / 2, 466);

    var a = document.createElement('a');
    a.download = '11단원_수행평가_' + grade + '학년' + classNum + '반_QR.png';
    a.href = out.toDataURL('image/png');
    a.click();
  }

  // =========================================================
  // Tab 2: Answer Key & Grading Settings
  // =========================================================
  function getKeyStudentColor(studentId) {
    var st = ExamData.MATCHING_ITEMS.students.find(function (s) { return s.id === String(studentId); });
    return st ? st.color : '#2563eb';
  }

  function getKeyAnchorPoint(selector) {
    if (!els.keyMatchingBoard) return null;
    var dot = els.keyMatchingBoard.querySelector(selector);
    if (!dot) return null;
    var boardRect = els.keyMatchingBoard.getBoundingClientRect();
    var dotRect = dot.getBoundingClientRect();
    return {
      x: dotRect.left - boardRect.left + dotRect.width / 2,
      y: dotRect.top - boardRect.top + dotRect.height / 2
    };
  }

  var KEY_DROP_HIT_PADDING = 24;
  var KEY_DRAG_THRESHOLD = 10;

  function resolveKeyStudentForPlace(placeId) {
    if (state.keyActiveStudentId && state.draftMatchingKey['q' + state.keyActiveStudentId].place === placeId) {
      return state.keyActiveStudentId;
    }
    var needTransport = ExamData.MATCHING_ITEMS.students.find(function (s) {
      var ans = state.draftMatchingKey['q' + s.id];
      return ans.place === placeId && !ans.transport;
    });
    if (needTransport) return needTransport.id;
    var anyOwner = ExamData.MATCHING_ITEMS.students.find(function (s) {
      return state.draftMatchingKey['q' + s.id].place === placeId;
    });
    if (anyOwner) return anyOwner.id;
    return state.keyActiveStudentId || null;
  }

  function findKeyDropTarget(clientX, clientY, allowedCols) {
    if (!els.keyMatchingBoard || !allowedCols || !allowedCols.length) return null;
    var best = null;
    var bestDist = Infinity;
    els.keyMatchingBoard.querySelectorAll('.match-node').forEach(function (node) {
      var col = node.getAttribute('data-col');
      if (allowedCols.indexOf(col) === -1) return;
      var r = node.getBoundingClientRect();
      if (
        clientX >= r.left - KEY_DROP_HIT_PADDING &&
        clientX <= r.right + KEY_DROP_HIT_PADDING &&
        clientY >= r.top - KEY_DROP_HIT_PADDING &&
        clientY <= r.bottom + KEY_DROP_HIT_PADDING
      ) {
        var cx = (r.left + r.right) / 2;
        var cy = (r.top + r.bottom) / 2;
        var dist = Math.hypot(clientX - cx, clientY - cy);
        if (dist < bestDist) {
          bestDist = dist;
          best = { node: node, col: col, id: node.getAttribute('data-id') };
        }
      }
    });
    return best;
  }

  function getKeyDragOriginAnchor(drag) {
    if (drag.col === 'student') {
      return '[data-key-anchor="student-' + drag.id + '"]';
    }
    if (drag.col === 'place') {
      if (drag.hoverTarget && drag.hoverTarget.col === 'student') {
        return '[data-key-anchor="place-left-' + drag.id + '"]';
      }
      return '[data-key-anchor="place-right-' + drag.id + '"]';
    }
    return '[data-key-anchor="transport-' + drag.id + '"]';
  }

  function getKeyDropSnapAnchor(target, drag) {
    if (target.col === 'student') {
      return '[data-key-anchor="student-' + target.id + '"]';
    }
    if (target.col === 'place') {
      if (drag && drag.col === 'transport') {
        return '[data-key-anchor="place-right-' + target.id + '"]';
      }
      return '[data-key-anchor="place-left-' + target.id + '"]';
    }
    return '[data-key-anchor="transport-' + target.id + '"]';
  }

  function createKeyCurvePath(p1, p2) {
    var dir = p2.x >= p1.x ? 1 : -1;
    var dx = Math.abs(p2.x - p1.x) * 0.45 * dir;
    return 'M ' + p1.x + ' ' + p1.y + ' C ' + (p1.x + dx) + ' ' + p1.y + ', ' + (p2.x - dx) + ' ' + p2.y + ', ' + p2.x + ' ' + p2.y;
  }

  function drawAnswerKeyLines() {
    var svg = els.keyMatchingSvg;
    if (!svg || !els.keyMatchingBoard) return;
    var rect = els.keyMatchingBoard.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    svg.setAttribute('viewBox', '0 0 ' + rect.width + ' ' + rect.height);

    var html = '';
    ExamData.MATCHING_ITEMS.students.forEach(function (st, idx) {
      var qk = 'q' + st.id;
      var ans = state.draftMatchingKey[qk] || { place: '', transport: '' };
      var yOffset = (idx - 1) * 5;

      if (ans.place) {
        var pStart = getKeyAnchorPoint('[data-key-anchor="student-' + st.id + '"]');
        var pPlaceIn = getKeyAnchorPoint('[data-key-anchor="place-left-' + ans.place + '"]');
        if (pStart && pPlaceIn) {
          var pEnd = { x: pPlaceIn.x, y: pPlaceIn.y + yOffset };
          var path1 = createKeyCurvePath(pStart, pEnd);
          html += '<path d="' + path1 + '" fill="none" stroke="#ffffff" stroke-width="7.5" stroke-linecap="round" opacity="0.85" />';
          html += '<path d="' + path1 + '" fill="none" stroke="' + st.color + '" stroke-width="4.5" stroke-linecap="round" opacity="0.95" />';
          html += '<circle cx="' + pEnd.x + '" cy="' + pEnd.y + '" r="4.5" fill="' + st.color + '" />';
        }
      }

      if (ans.place && ans.transport) {
        var pPlaceOut = getKeyAnchorPoint('[data-key-anchor="place-right-' + ans.place + '"]');
        var pTrIn = getKeyAnchorPoint('[data-key-anchor="transport-' + ans.transport + '"]');
        if (pPlaceOut && pTrIn) {
          var sPt = { x: pPlaceOut.x, y: pPlaceOut.y + yOffset };
          var ePt = { x: pTrIn.x, y: pTrIn.y + yOffset };
          var path2 = createKeyCurvePath(sPt, ePt);
          html += '<path d="' + path2 + '" fill="none" stroke="#ffffff" stroke-width="7.5" stroke-linecap="round" opacity="0.85" />';
          html += '<path d="' + path2 + '" fill="none" stroke="' + st.color + '" stroke-width="4.5" stroke-linecap="round" opacity="0.95" />';
          html += '<circle cx="' + ePt.x + '" cy="' + ePt.y + '" r="4.5" fill="' + st.color + '" />';
        }
      }
    });

    if (state.keyDrag && state.keyDrag.isDragging && state.keyDrag.currentX !== undefined) {
      var dragColor = '#2563eb';
      if (state.keyDrag.col === 'student') {
        dragColor = getKeyStudentColor(state.keyDrag.id);
      } else if (state.keyDrag.hoverTarget && state.keyDrag.hoverTarget.col === 'student') {
        dragColor = getKeyStudentColor(state.keyDrag.hoverTarget.id);
      } else if (state.keyDrag.col === 'place') {
        var placeOwner = resolveKeyStudentForPlace(state.keyDrag.id);
        if (placeOwner) dragColor = getKeyStudentColor(placeOwner);
      } else if (state.keyDrag.col === 'transport' && state.keyDrag.hoverTarget && state.keyDrag.hoverTarget.col === 'place') {
        var trPlaceOwner = resolveKeyStudentForPlace(state.keyDrag.hoverTarget.id);
        if (trPlaceOwner) dragColor = getKeyStudentColor(trPlaceOwner);
      }

      var fromPt = getKeyAnchorPoint(getKeyDragOriginAnchor(state.keyDrag)) || { x: state.keyDrag.startX, y: state.keyDrag.startY };
      var toPt = { x: state.keyDrag.currentX, y: state.keyDrag.currentY };
      if (state.keyDrag.hoverTarget) {
        toPt = getKeyAnchorPoint(getKeyDropSnapAnchor(state.keyDrag.hoverTarget, state.keyDrag)) || toPt;
      }
      html += '<path d="' + createKeyCurvePath(fromPt, toPt) + '" fill="none" stroke="' + dragColor + '" stroke-width="4" stroke-dasharray="7 5" stroke-linecap="round" />';
      if (state.keyDrag.hoverTarget) {
        html += '<circle cx="' + toPt.x + '" cy="' + toPt.y + '" r="7" fill="' + dragColor + '" stroke="#ffffff" stroke-width="2" />';
      }
    }

    svg.innerHTML = html;
  }

  function updateAnswerKeyMatchingVisuals() {
    if (!els.keyMatchingBoard) return;
    if (state.keyActiveStudentId) {
      var curAns = state.draftMatchingKey['q' + state.keyActiveStudentId] || { place: '', transport: '' };
      if (!curAns.place) {
        els.keyMatchActiveBadge.textContent = state.keyActiveStudentId + '번 학생 · 목적지(①~③) 선택';
      } else if (!curAns.transport) {
        els.keyMatchActiveBadge.textContent = state.keyActiveStudentId + '번 학생 · 교통수단(ⓐ~ⓒ) 선택';
      } else {
        els.keyMatchActiveBadge.textContent = state.keyActiveStudentId + '번 학생 · 정답 연결 완료 (변경 가능)';
      }
      els.keyMatchActiveBadge.className = 'badge badge-primary';
      if (els.clearActiveKeyStudentBtn) {
        if (curAns.place || curAns.transport) {
          els.clearActiveKeyStudentBtn.textContent = state.keyActiveStudentId + '번 지우기';
          els.clearActiveKeyStudentBtn.classList.remove('hidden');
        } else {
          els.clearActiveKeyStudentBtn.classList.add('hidden');
        }
      }
    } else {
      els.keyMatchActiveBadge.textContent = '학생(1·2·3)을 선택하거나 끌어서 연결하세요';
      els.keyMatchActiveBadge.className = 'badge badge-neutral';
      if (els.clearActiveKeyStudentBtn) {
        els.clearActiveKeyStudentBtn.classList.add('hidden');
      }
    }

    var activeDrag = state.keyDrag && state.keyDrag.isDragging ? state.keyDrag : null;
    els.keyMatchingBoard.querySelectorAll('.match-node').forEach(function (node) {
      node.classList.remove(
        'is-active',
        'is-connected-1',
        'is-connected-2',
        'is-connected-3',
        'is-drag-source',
        'is-valid-drop',
        'is-drop-target'
      );
      var col = node.getAttribute('data-col');
      var id = node.getAttribute('data-id');
      if (col === 'student' && state.keyActiveStudentId === id) {
        node.classList.add('is-active');
      }
      if (
        col === 'student' &&
        state.draftMatchingKey['q' + id] &&
        (state.draftMatchingKey['q' + id].place || state.draftMatchingKey['q' + id].transport)
      ) {
        node.classList.add('is-connected-' + id);
      }
      if (activeDrag) {
        if (node === activeDrag.sourceNode) {
          node.classList.add('is-drag-source');
        }
        if (activeDrag.allowedCols.indexOf(col) !== -1) {
          node.classList.add('is-valid-drop');
        }
        if (activeDrag.hoverTarget && activeDrag.hoverTarget.node === node) {
          node.classList.add('is-drop-target');
        }
      }
    });

    ExamData.MATCHING_ITEMS.students.forEach(function (st) {
      var qk = 'q' + st.id;
      var val = state.draftMatchingKey[qk] || { place: '', transport: '' };
      var sumEl = document.getElementById('key-match-summary-' + st.id);
      if (sumEl) {
        var pTxt = val.place ? ExamData.getPlaceLabel(val.place) : '목적지 미선택';
        var tTxt = val.transport ? ExamData.getTransportLabel(val.transport) : '교통수단 미선택';
        sumEl.textContent = pTxt + ' → ' + tTxt;
        sumEl.style.color = val.place && val.transport ? 'var(--text)' : 'var(--danger)';
      }
    });

    drawAnswerKeyLines();
  }

  function handleKeyNodeTap(col, id) {
    if (col === 'student') {
      state.keyActiveStudentId = state.keyActiveStudentId === id ? null : id;
      updateAnswerKeyMatchingVisuals();
      return;
    }

    if (col === 'place') {
      if (state.keyActiveStudentId) {
        state.draftMatchingKey['q' + state.keyActiveStudentId].place = id;
        updateAnswerKeyMatchingVisuals();
        return;
      }
      var owner = resolveKeyStudentForPlace(id);
      if (owner) {
        state.keyActiveStudentId = owner;
        updateAnswerKeyMatchingVisuals();
        return;
      }
      showToast('먼저 왼쪽에서 연결할 학생 번호(1·2·3)를 누르거나, 학생 그림에서 끌어서 연결하세요.');
      return;
    }

    if (col === 'transport') {
      if (!state.keyActiveStudentId) {
        showToast('먼저 왼쪽에서 학생 번호(1·2·3)를 선택하세요.');
        return;
      }
      var qk = 'q' + state.keyActiveStudentId;
      if (!state.draftMatchingKey[qk].place) {
        showToast('먼저 가운데 목적지(①~③)를 선택해 주세요.');
        return;
      }
      state.draftMatchingKey[qk].transport = id;
      state.keyActiveStudentId = null;
      updateAnswerKeyMatchingVisuals();
    }
  }

  function initAnswerKeyMatchingInteractions() {
    if (!els.keyMatchingBoard) return;
    var lastPointerUpTime = 0;

    els.keyMatchingBoard.addEventListener('click', function (e) {
      if (Date.now() - lastPointerUpTime < 400) return;
      var node = e.target.closest('.match-node');
      if (!node) return;
      handleKeyNodeTap(node.getAttribute('data-col'), node.getAttribute('data-id'));
    });

    els.keyMatchingBoard.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var node = e.target.closest('.match-node');
      if (!node) return;
      e.preventDefault();
      handleKeyNodeTap(node.getAttribute('data-col'), node.getAttribute('data-id'));
    });

    els.keyMatchingBoard.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (state.keyDrag) return;
      var node = e.target.closest('.match-node');
      if (!node) return;

      var col = node.getAttribute('data-col');
      var id = node.getAttribute('data-id');
      var allowedCols = [];
      if (col === 'student') {
        allowedCols = state.draftMatchingKey['q' + id].place ? ['place', 'transport'] : ['place'];
      } else if (col === 'place') {
        allowedCols = ['transport', 'student'];
      } else if (col === 'transport') {
        allowedCols = ['place'];
      } else {
        return;
      }

      e.preventDefault();
      var boardRect = els.keyMatchingBoard.getBoundingClientRect();
      state.keyDrag = {
        pointerId: e.pointerId,
        sourceNode: node,
        col: col,
        id: id,
        allowedCols: allowedCols,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startX: e.clientX - boardRect.left,
        startY: e.clientY - boardRect.top,
        currentX: e.clientX - boardRect.left,
        currentY: e.clientY - boardRect.top,
        isDragging: false,
        hoverTarget: null
      };

      if (node.setPointerCapture) {
        try { node.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    window.addEventListener('pointermove', function (e) {
      if (!state.keyDrag || e.pointerId !== state.keyDrag.pointerId) return;
      var dist = Math.hypot(e.clientX - state.keyDrag.startClientX, e.clientY - state.keyDrag.startClientY);
      if (!state.keyDrag.isDragging && dist < KEY_DRAG_THRESHOLD) {
        return;
      }
      state.keyDrag.isDragging = true;
      var boardRect = els.keyMatchingBoard.getBoundingClientRect();
      state.keyDrag.currentX = e.clientX - boardRect.left;
      state.keyDrag.currentY = e.clientY - boardRect.top;
      state.keyDrag.hoverTarget = findKeyDropTarget(e.clientX, e.clientY, state.keyDrag.allowedCols);
      updateAnswerKeyMatchingVisuals();
    });

    function finishKeyPointerDrag(e, cancelled) {
      if (!state.keyDrag || e.pointerId !== state.keyDrag.pointerId) return;
      var dragInfo = state.keyDrag;
      state.keyDrag = null;
      lastPointerUpTime = Date.now();

      if (cancelled) {
        updateAnswerKeyMatchingVisuals();
        return;
      }

      if (!dragInfo.isDragging) {
        handleKeyNodeTap(dragInfo.col, dragInfo.id);
        return;
      }

      var target = findKeyDropTarget(e.clientX, e.clientY, dragInfo.allowedCols) || dragInfo.hoverTarget;
      if (target) {
        if (dragInfo.col === 'student' && target.col === 'place') {
          state.draftMatchingKey['q' + dragInfo.id].place = target.id;
          state.keyActiveStudentId = dragInfo.id;
        } else if (dragInfo.col === 'student' && target.col === 'transport') {
          if (state.draftMatchingKey['q' + dragInfo.id].place) {
            state.draftMatchingKey['q' + dragInfo.id].transport = target.id;
            state.keyActiveStudentId = null;
          } else {
            state.keyActiveStudentId = dragInfo.id;
            showToast('먼저 가운데 목적지(①~③)에 연결해 주세요.');
          }
        } else if (dragInfo.col === 'place' && target.col === 'student') {
          state.draftMatchingKey['q' + target.id].place = dragInfo.id;
          state.keyActiveStudentId = target.id;
        } else if (dragInfo.col === 'place' && target.col === 'transport') {
          var sidFromPlace = resolveKeyStudentForPlace(dragInfo.id);
          if (sidFromPlace) {
            if (!state.draftMatchingKey['q' + sidFromPlace].place) {
              state.draftMatchingKey['q' + sidFromPlace].place = dragInfo.id;
            }
            state.draftMatchingKey['q' + sidFromPlace].transport = target.id;
            state.keyActiveStudentId = null;
          } else {
            showToast('먼저 왼쪽 학생(1~3)과 이 목적지를 연결해 주세요.');
          }
        } else if (dragInfo.col === 'transport' && target.col === 'place') {
          var sidFromTr = resolveKeyStudentForPlace(target.id);
          if (sidFromTr) {
            if (!state.draftMatchingKey['q' + sidFromTr].place) {
              state.draftMatchingKey['q' + sidFromTr].place = target.id;
            }
            state.draftMatchingKey['q' + sidFromTr].transport = dragInfo.id;
            state.keyActiveStudentId = null;
          } else {
            showToast('먼저 왼쪽 학생(1~3)과 해당 목적지를 연결해 주세요.');
          }
        }
      }
      updateAnswerKeyMatchingVisuals();
    }

    window.addEventListener('pointerup', function (e) {
      finishKeyPointerDrag(e, false);
    });

    window.addEventListener('pointercancel', function (e) {
      finishKeyPointerDrag(e, true);
    });

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(drawAnswerKeyLines);
      ro.observe(els.keyMatchingBoard);
    }
    window.addEventListener('resize', drawAnswerKeyLines);

    if (els.clearActiveKeyStudentBtn) {
      els.clearActiveKeyStudentBtn.addEventListener('click', function () {
        if (!state.keyActiveStudentId) return;
        state.draftMatchingKey['q' + state.keyActiveStudentId] = { place: '', transport: '' };
        updateAnswerKeyMatchingVisuals();
      });
    }

    if (els.clearKeyMatchingBtn) {
      els.clearKeyMatchingBtn.addEventListener('click', function () {
        state.draftMatchingKey = {
          q1: { place: '', transport: '' },
          q2: { place: '', transport: '' },
          q3: { place: '', transport: '' }
        };
        state.keyActiveStudentId = null;
        updateAnswerKeyMatchingVisuals();
      });
    }
  }

  function renderAnswerKeyEditor() {
    var cfg = state.config;
    if (els.answerConfiguredBadge) {
      els.answerConfiguredBadge.textContent = cfg.answerKeyConfigured ? '정답 설정 완료' : '기본 정답 (확인 필요)';
      els.answerConfiguredBadge.className = cfg.answerKeyConfigured ? 'badge badge-success' : 'badge badge-warning';
    }
    if (els.answerKeyStatusBanner) {
      els.answerKeyStatusBanner.classList.toggle('hidden', Boolean(cfg.answerKeyConfigured));
    }

    state.draftMatchingKey = {
      q1: { place: cfg.answerKey.q1.place, transport: cfg.answerKey.q1.transport },
      q2: { place: cfg.answerKey.q2.place, transport: cfg.answerKey.q2.transport },
      q3: { place: cfg.answerKey.q3.place, transport: cfg.answerKey.q3.transport }
    };
    state.keyActiveStudentId = null;

    els.keyColStudents.innerHTML = ExamData.MATCHING_ITEMS.students
      .map(function (st) {
        return (
          '<div class="match-node" data-col="student" data-id="' + st.id + '" id="key-node-student-' + st.id + '" tabindex="0" role="button" aria-label="' + escapeHtml(st.name) + '">' +
            '<span class="match-num-badge">' + st.label + '</span>' +
            '<img class="match-thumb" draggable="false" src="' + st.img + '" alt="' + escapeHtml(st.name) + '" />' +
            '<span class="anchor-dot anchor-dot-right" data-key-anchor="student-' + st.id + '" data-col="student" data-id="' + st.id + '"></span>' +
          '</div>'
        );
      })
      .join('');

    els.keyColPlaces.innerHTML = ExamData.MATCHING_ITEMS.places
      .map(function (pl) {
        return (
          '<div class="match-node" data-col="place" data-id="' + pl.id + '" id="key-node-place-' + pl.id + '" tabindex="0" role="button" aria-label="목적지 ' + pl.symbol + ' ' + escapeHtml(pl.name) + '">' +
            '<span class="anchor-dot anchor-dot-left" data-key-anchor="place-left-' + pl.id + '" data-col="place" data-id="' + pl.id + '"></span>' +
            '<span class="match-num-badge">' + pl.symbol + '</span>' +
            '<img class="match-thumb" draggable="false" src="' + pl.img + '" alt="' + escapeHtml(pl.name) + '" />' +
            '<span class="anchor-dot anchor-dot-right" data-key-anchor="place-right-' + pl.id + '" data-col="place" data-id="' + pl.id + '"></span>' +
          '</div>'
        );
      })
      .join('');

    els.keyColTransports.innerHTML = ExamData.MATCHING_ITEMS.transports
      .map(function (tr) {
        return (
          '<div class="match-node" data-col="transport" data-id="' + tr.id + '" id="key-node-transport-' + tr.id + '" tabindex="0" role="button" aria-label="교통수단 ' + tr.symbol + ' ' + escapeHtml(tr.name) + '">' +
            '<span class="anchor-dot anchor-dot-left" data-key-anchor="transport-' + tr.id + '" data-col="transport" data-id="' + tr.id + '"></span>' +
            '<span class="match-num-badge">' + tr.symbol + '</span>' +
            '<img class="match-thumb" draggable="false" src="' + tr.img + '" alt="' + escapeHtml(tr.name) + '" />' +
          '</div>'
        );
      })
      .join('');

    [els.keyColStudents, els.keyColPlaces, els.keyColTransports].forEach(function (colEl) {
      colEl.style.display = 'flex';
      colEl.style.flexDirection = 'column';
      colEl.style.gap = '16px';
    });

    els.keyMatchingBoard.querySelectorAll('img').forEach(function (imgEl) {
      imgEl.addEventListener('load', drawAnswerKeyLines);
    });

    els.keyMatchPointsRow.innerHTML = ExamData.MATCHING_ITEMS.students
      .map(function (st) {
        var qk = 'q' + st.id;
        return (
          '<div class="key-matching-card" style="border-top: 4px solid ' + st.color + ';">' +
            '<div class="key-thumb-row" style="margin-bottom:6px;">' +
              '<strong>' + st.label + '번 정답</strong>' +
              '<div class="toolbar-group" style="margin-left:auto;">' +
                '<span class="helper-text" style="margin:0;">배점</span>' +
                '<input type="number" class="form-input key-point-input" data-qk="' + qk + '" min="0" max="100" style="width:72px; padding:6px 8px;" value="' + cfg.points[qk] + '" />' +
              '</div>' +
            '</div>' +
            '<div id="key-match-summary-' + st.id + '" style="font-size:13.5px; font-weight:700;"></div>' +
          '</div>'
        );
      })
      .join('');

    updateAnswerKeyMatchingVisuals();

    els.keyDialogueEditor.innerHTML = ExamData.DIALOGUE_QUESTIONS
      .map(function (dq) {
        var blankIndex = 0;
        var inlineSentence = dq.segments
          .map(function (seg) {
            if (seg.type === 'text') return '<span>' + escapeHtml(seg.value) + '</span>';
            var idx = blankIndex;
            blankIndex += 1;
            var val = cfg.answerKey[dq.id][idx] || '';
            var lbl = dq.blankLabels[idx] || '';
            var wCls = seg.width === 'lg' ? 'blank-lg' : 'blank-md';
            return (
              '<input type="text" ' +
                'class="blank-input key-blank-inline key-blank-input ' + wCls + '" ' +
                'data-qk="' + dq.id + '" ' +
                'data-bidx="' + idx + '" ' +
                'title="' + escapeHtml(lbl) + '" ' +
                'aria-label="' + escapeHtml(lbl) + '" ' +
                'value="' + escapeHtml(val) + '" />'
            );
          })
          .join('');

        return (
          '<div class="dialogue-card" style="margin-bottom: 12px;">' +
            '<div class="toolbar-row" style="margin-bottom: 8px;">' +
              '<strong>' + dq.num + '번. ' + escapeHtml(dq.targetLabel) + '</strong>' +
              '<div class="toolbar-group">' +
                '<label style="font-size:13px; font-weight:700;">배점</label>' +
                '<input type="number" class="form-input key-point-input" data-qk="' + dq.id + '" min="0" max="100" style="width:76px; padding:6px 10px;" value="' + cfg.points[dq.id] + '" />' +
              '</div>' +
            '</div>' +
            '<div class="dialogue-line-a">' + escapeHtml(dq.questionText) + '</div>' +
            '<div class="dialogue-line-b">' + inlineSentence + '</div>' +
            '<div class="helper-text" style="margin-top:8px;">인정 답안 여러 개는 <code>|</code>로 구분 (예: <code>Subway|the subway</code>)</div>' +
          '</div>'
        );
      })
      .join('');

    els.optTypoMaxDistance.value = String(cfg.gradingOptions.typoMaxDistance !== undefined ? cfg.gradingOptions.typoMaxDistance : 1);
    els.optTypoCreditRatio.value = String(cfg.gradingOptions.typoCreditRatio !== undefined ? cfg.gradingOptions.typoCreditRatio : 1);
    els.optTypoCreditRatio.disabled = Number(els.optTypoMaxDistance.value) === 0;
    els.optPartial.checked = Boolean(cfg.gradingOptions.allowPartialCredit);
    els.optIgnoreCase.checked = Boolean(cfg.gradingOptions.ignoreCase);
    els.optIgnoreSpaces.checked = Boolean(cfg.gradingOptions.ignoreSpaces);
    els.optStripPunct.checked = Boolean(cfg.gradingOptions.stripEdgePunctuation);
    els.lvlHigh.value = String(cfg.levels.high);
    els.lvlMid.value = String(cfg.levels.mid);

    document.querySelectorAll('.key-point-input').forEach(function (inp) {
      inp.addEventListener('input', updateTotalPointsBadge);
    });
    updateTotalPointsBadge();
  }

  function updateTotalPointsBadge() {
    var sum = 0;
    document.querySelectorAll('.key-point-input').forEach(function (inp) {
      sum += Number(inp.value) || 0;
    });
    els.totalPointsBadge.textContent = '총점 ' + sum + '점';
    els.totalPointsBadge.className = sum === 100 ? 'badge badge-success' : 'badge badge-warning';
  }

  function collectConfigFromForms(markConfigured) {
    var classes = getCheckedClassesFromDom();
    if (!classes.length) classes = state.config.classes.slice();

    var points = {};
    document.querySelectorAll('.key-point-input').forEach(function (inp) {
      points[inp.getAttribute('data-qk')] = Math.max(0, Number(inp.value) || 0);
    });

    var answerKey = {};
    var missingMatching = [];
    ['q1', 'q2', 'q3'].forEach(function (qk, idx) {
      var stKey = state.draftMatchingKey[qk] || { place: '', transport: '' };
      if (!stKey.place || !stKey.transport) {
        missingMatching.push((idx + 1) + '번');
      }
      answerKey[qk] = { place: stKey.place, transport: stKey.transport };
    });
    if (markConfigured && missingMatching.length) {
      showToast(missingMatching.join(', ') + ' 학생의 목적지와 교통수단 정답을 모두 연결해 주세요.', 'error');
      return null;
    }

    ExamData.DIALOGUE_QUESTIONS.forEach(function (dq) {
      var arr = [];
      for (var i = 0; i < dq.blankLabels.length; i += 1) {
        var inp = els.keyDialogueEditor.querySelector('.key-blank-input[data-qk="' + dq.id + '"][data-bidx="' + i + '"]');
        arr.push(inp ? inp.value.trim() : '');
      }
      answerKey[dq.id] = arr;
    });

    return ExamData.mergeConfig({
      examOpen: els.cfgExamOpen.checked,
      showScoreToStudent: els.cfgShowScore.checked,
      duplicatePolicy: els.cfgDuplicatePolicy.value,
      answerKeyConfigured: markConfigured ? true : Boolean(state.config.answerKeyConfigured),
      defaultGrade: Number(els.cfgDefaultGrade.value) || 6,
      classes: classes,
      maxStudentNum: Math.max(1, Math.min(35, Number(els.cfgMaxStudentNum.value) || 28)),
      points: points,
      answerKey: answerKey,
      gradingOptions: {
        allowPartialCredit: els.optPartial.checked,
        ignoreCase: els.optIgnoreCase.checked,
        ignoreSpaces: els.optIgnoreSpaces.checked,
        stripEdgePunctuation: els.optStripPunct.checked,
        typoMaxDistance: Number(els.optTypoMaxDistance.value),
        typoCreditRatio: Number(els.optTypoCreditRatio.value)
      },
      levels: {
        high: Number(els.lvlHigh.value) || 80,
        mid: Number(els.lvlMid.value) || 60
      }
    });
  }

  async function saveConfig(andRegrade, markConfigured) {
    var nextCfg = collectConfigFromForms(markConfigured);
    if (!nextCfg) return;
    state.config = nextCfg;

    if (state.isDemo) {
      if (andRegrade) await refreshFromServer();
      renderAll();
      showToast(andRegrade ? '정답 설정 저장 및 전체 자동 채점을 적용했습니다.' : '데모 설정을 반영했습니다.', 'success');
      return;
    }

    try {
      await withLoading(
        andRegrade ? '정답 저장 및 전체 재채점 중...' : '설정을 서버에 반영 중입니다...',
        andRegrade
          ? '서버에 정답 기준을 저장하고 기존 제출 답안을 모두 다시 채점하고 있습니다.'
          : '잠시만 기다려 주세요. 저장이 완료되면 자동으로 닫힙니다.',
        async function () {
          var res = await ApiClient.saveConfig(state.pin, nextCfg, Boolean(andRegrade));
          if (res && res.submissions) {
            state.submissions = res.submissions;
          } else if (andRegrade) {
            var rgRes = await ApiClient.regradeAll(state.pin);
            state.submissions = rgRes.submissions || [];
          }
          renderAll();
        }
      );
      showToast(
        andRegrade
          ? '정답 설정을 저장하고 전체 답안을 자동 채점했습니다.'
          : '설정을 저장했습니다.',
        'success'
      );
    } catch (err) {
      showToast(err.message || '설정 저장에 실패했습니다.', 'error');
    }
  }

  // =========================================================
  // Tab 3: Results & Analytics
  // =========================================================
  function populateClassSelectors() {
    var classSet = {};
    state.config.classes.forEach(function (c) { classSet[c] = true; });
    state.submissions.forEach(function (s) { classSet[Number(s.class_num)] = true; });
    var classes = Object.keys(classSet).map(Number).sort(function (a, b) { return a - b; });

    var prevFilter = els.filterClassSelect.value || 'all';
    var prevExcel = els.excelScopeSelect.value || 'all';

    var filterHtml = '<option value="all">전체 반</option>' +
      classes.map(function (c) { return '<option value="' + c + '">' + c + '반</option>'; }).join('');
    els.filterClassSelect.innerHTML = filterHtml;
    els.filterClassSelect.value = classes.map(String).indexOf(prevFilter) !== -1 ? prevFilter : 'all';

    var excelHtml = '<option value="all">전체 반 통합 내보내기</option>' +
      classes.map(function (c) { return '<option value="' + c + '">' + c + '반 단독 내보내기</option>'; }).join('');
    els.excelScopeSelect.innerHTML = excelHtml;
    els.excelScopeSelect.value = classes.map(String).indexOf(prevExcel) !== -1 ? prevExcel : 'all';

    var dateSet = {};
    state.submissions.forEach(function (s) {
      var d = ExamData.getExamDate(s);
      if (d) dateSet[d] = true;
    });
    var dates = Object.keys(dateSet).sort().reverse();
    var prevDate = els.filterDateSelect.value || 'all';
    var prevExcelDate = els.excelDateSelect.value || 'all';

    var dateOpts = '<option value="all">전체 날짜</option>' +
      dates.map(function (d) { return '<option value="' + d + '">' + d + '</option>'; }).join('');
    els.filterDateSelect.innerHTML = dateOpts;
    els.filterDateSelect.value = dates.indexOf(prevDate) !== -1 ? prevDate : 'all';
    els.excelDateSelect.innerHTML = dateOpts;
    els.excelDateSelect.value = dates.indexOf(prevExcelDate) !== -1 ? prevExcelDate : 'all';
  }

  function getFilteredSortedSubmissions() {
    var cls = els.filterClassSelect.value || 'all';
    var examDate = els.filterDateSelect.value || 'all';
    var attemptMode = els.attemptViewSelect.value || 'all';
    var sortBy = els.sortSelect.value || 'num';
    var search = els.searchStudentInput.value.trim();

    var list = ExamData.filterSubmissionsByDateAndAttempt(state.submissions, state.config, {
      classNum: cls,
      examDate: examDate,
      attemptMode: attemptMode
    }).filter(function (s) {
      if (search && String(s.student_num).indexOf(search) === -1) return false;
      return true;
    });

    list.sort(function (a, b) {
      if (sortBy === 'score_desc') {
        return ExamData.getEffectiveScore100(b) - ExamData.getEffectiveScore100(a);
      }
      if (sortBy === 'score_asc') {
        return ExamData.getEffectiveScore100(a) - ExamData.getEffectiveScore100(b);
      }
      if (sortBy === 'recent') {
        return String(b.submitted_at || '').localeCompare(String(a.submitted_at || ''));
      }
      if (Number(a.class_num) !== Number(b.class_num)) {
        return Number(a.class_num) - Number(b.class_num);
      }
      if (Number(a.student_num) !== Number(b.student_num)) {
        return Number(a.student_num) - Number(b.student_num);
      }
      return String(b.submitted_at || '').localeCompare(String(a.submitted_at || ''));
    });

    return list;
  }

  function renderResultsTab() {
    var filterCls = els.filterClassSelect.value || 'all';
    var filterDate = els.filterDateSelect.value || 'all';
    var attemptMode = els.attemptViewSelect.value || 'all';
    var scopedSubs = ExamData.filterSubmissionsByDateAndAttempt(state.submissions, state.config, {
      classNum: 'all',
      examDate: filterDate,
      attemptMode: attemptMode
    });
    var analytics = ExamData.computeAnalytics(scopedSubs, state.config, filterCls);
    var list = getFilteredSortedSubmissions();

    // KPI Grid
    var totalLv = analytics.count || 1;
    els.kpiGrid.innerHTML =
      '<div class="kpi-card">' +
        '<div class="kpi-label">응시 기록 / 학생 수</div>' +
        '<div class="kpi-value">' + analytics.count + '건</div>' +
        '<div class="kpi-sub">학생 ' + analytics.uniqueStudentCount + '명 · ' + (filterCls === 'all' ? '전체 반' : filterCls + '반') + (filterDate === 'all' ? '' : ' · ' + filterDate) + '</div>' +
      '</div>' +
      '<div class="kpi-card">' +
        '<div class="kpi-label">평균 점수 (100점 환산)</div>' +
        '<div class="kpi-value">' + analytics.avg + '점</div>' +
        '<div class="kpi-sub">표준편차 ' + analytics.sd + '점</div>' +
      '</div>' +
      '<div class="kpi-card">' +
        '<div class="kpi-label">최고 / 최저 점수</div>' +
        '<div class="kpi-value">' + analytics.max + ' / ' + analytics.min + '</div>' +
        '<div class="kpi-sub">100점 환산 기준</div>' +
      '</div>' +
      '<div class="kpi-card">' +
        '<div class="kpi-label">성취수준 분포 (상/중/하)</div>' +
        '<div class="kpi-value" style="font-size:20px;">' +
          '<span style="color:#059669;">상 ' + analytics.levelCounts['상'] + '</span> · ' +
          '<span style="color:#d97706;">중 ' + analytics.levelCounts['중'] + '</span> · ' +
          '<span style="color:#dc2626;">하 ' + analytics.levelCounts['하'] + '</span>' +
        '</div>' +
        '<div class="kpi-sub">상 ' + Math.round((analytics.levelCounts['상'] / totalLv) * 100) + '% · 중 ' + Math.round((analytics.levelCounts['중'] / totalLv) * 100) + '% · 하 ' + Math.round((analytics.levelCounts['하'] / totalLv) * 100) + '%</div>' +
      '</div>';

    // Missing student numbers
    if (filterCls !== 'all') {
      els.missingCard.classList.remove('hidden');
      els.missingTitle.textContent = filterCls + '반 미응시 번호 현황 (1~' + state.config.maxStudentNum + '번)';
      els.missingCountBadge.textContent = analytics.missingNumbers.length + '명 미응시';
      els.missingNumsWrap.innerHTML = analytics.missingNumbers.length
        ? analytics.missingNumbers.map(function (n) { return '<span class="missing-pill">' + n + '번</span>'; }).join('')
        : '<span class="badge badge-success">전원 응시 완료</span>';
    } else {
      els.missingCard.classList.add('hidden');
    }

    renderTypoReviewPanel(scopedSubs, filterCls);

    // Question accuracy bar chart
    els.questionChart.innerHTML = analytics.questionStats
      .map(function (qs) {
        var cls = qs.accuracy >= 80 ? 'is-good' : qs.accuracy >= 55 ? 'is-mid' : 'is-low';
        return (
          '<div class="bar-row">' +
            '<span>' + escapeHtml(qs.label) + '</span>' +
            '<div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + qs.accuracy + '%;"></div></div>' +
            '<span style="text-align:right;">' + qs.accuracy + '%</span>' +
          '</div>'
        );
      })
      .join('');

    // Per-class average & stacked level bar
    els.classChart.innerHTML = analytics.classSummary
      .map(function (cs) {
        var tot = cs.count || 1;
        var pH = (cs.levels['상'] / tot) * 100;
        var pM = (cs.levels['중'] / tot) * 100;
        var pL = (cs.levels['하'] / tot) * 100;
        return (
          '<div class="bar-row" style="grid-template-columns: 95px minmax(0,1fr) 90px;">' +
            '<span>' + cs.classNum + '반 (' + cs.count + '명)</span>' +
            '<div class="bar-track" title="상 ' + cs.levels['상'] + ' / 중 ' + cs.levels['중'] + ' / 하 ' + cs.levels['하'] + '">' +
              (cs.count
                ? '<div class="stack-high" style="width:' + pH + '%;"></div>' +
                  '<div class="stack-mid" style="width:' + pM + '%;"></div>' +
                  '<div class="stack-low" style="width:' + pL + '%;"></div>'
                : '') +
            '</div>' +
            '<span style="text-align:right;">평균 ' + cs.avg + '점</span>' +
          '</div>'
        );
      })
      .join('');

    // Weakest blanks badge
    if (analytics.count > 0) {
      els.weakestBadgeWrap.innerHTML = analytics.weakestBlanks
        .slice(0, 2)
        .map(function (wb) {
          return '<span class="badge badge-danger" style="margin-left:6px;">취약: ' + escapeHtml(wb.label) + ' (' + wb.accuracy + '%)</span>';
        })
        .join('');
    } else {
      els.weakestBadgeWrap.innerHTML = '';
    }

    // Blank stats grid
    els.blankStatGrid.innerHTML = analytics.blankStats
      .map(function (bs) {
        var topWrongText = bs.topWrong.length
          ? bs.topWrong.map(function (w) { return escapeHtml(w.text) + '(' + w.count + ')'; }).join(', ')
          : '오답 없음';
        var badgeCls = bs.accuracy >= 80 ? 'badge-success' : bs.accuracy >= 55 ? 'badge-warning' : 'badge-danger';
        return (
          '<div class="blank-stat-item">' +
            '<div class="toolbar-row" style="margin-bottom:4px;">' +
              '<strong>' + escapeHtml(bs.label) + '</strong>' +
              '<span class="badge ' + badgeCls + '">' + bs.accuracy + '%</span>' +
            '</div>' +
            '<div class="helper-text" style="margin:0;">정답: <code>' + escapeHtml(bs.expected) + '</code></div>' +
            '<div class="helper-text" style="margin:3px 0 0;">주요 오답: ' + topWrongText + '</div>' +
          '</div>'
        );
      })
      .join('');

    // Student Table
    els.tableCountBadge.textContent = list.length + '건 표시';
    if (!list.length) {
      els.resultsTableBody.innerHTML =
        '<tr><td colspan="14" style="padding: 28px; color: var(--text-light);">표시할 제출 결과가 없습니다.</td></tr>';
      return;
    }

    els.resultsTableBody.innerHTML = list
      .map(function (s) {
        var g = ExamData.ensureSubmissionGrading(s, state.config);
        var eff = ExamData.getEffectiveScore100(s);
        var lv = ExamData.getEffectiveLevel(s, state.config);
        var lvBadge = lv === '상' ? 'badge-success' : lv === '중' ? 'badge-warning' : 'badge-danger';
        var hasOv = s.override_score !== '' && s.override_score !== null && s.override_score !== undefined;
        var typoCount = Number(g.pendingTypoCount) || 0;
        var attNum = ExamData.getAttemptNum(s);

        function cellHtml(qk) {
          var q = g.questions[qk];
          var cls = q.status === 'O' ? 'status-O' : q.status === '△' ? 'status-tri' : 'status-X';
          return '<td class="' + cls + '" title="' + q.score + '/' + q.maxScore + '점">' + q.status + ' (' + q.score + ')</td>';
        }

        return (
          '<tr>' +
            '<td>' + s.grade + '학년 ' + s.class_num + '반</td>' +
            '<td><strong>' + s.student_num + '번</strong>' +
              (typoCount > 0 ? ' <span class="badge badge-warning" style="font-size:10px;">오타 ' + typoCount + '</span>' : '') +
            '</td>' +
            '<td><span class="badge badge-neutral">' + attNum + '차</span></td>' +
            cellHtml('q1') +
            cellHtml('q2') +
            cellHtml('q3') +
            cellHtml('q4') +
            cellHtml('q5') +
            cellHtml('q6') +
            '<td>' + g.rawScore + ' / ' + g.maxScore + '</td>' +
            '<td><strong>' + eff + '점</strong>' + (hasOv ? ' <span class="badge badge-primary" style="font-size:10px;">조정</span>' : '') + '</td>' +
            '<td><span class="badge ' + lvBadge + '">' + lv + '</span></td>' +
            '<td style="font-size:12px; color:var(--text-light);">' + escapeHtml(s.submitted_at || '') + '</td>' +
            '<td><button type="button" class="btn btn-secondary btn-sm view-detail-btn" data-id="' + escapeHtml(s.submission_id) + '">상세·수정</button></td>' +
          '</tr>'
        );
      })
      .join('');

    els.resultsTableBody.querySelectorAll('.view-detail-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openStudentDetailModal(btn.getAttribute('data-id'));
      });
    });
  }

  function renderTypoReviewPanel(sourceSubs, filterCls) {
    var baseList = Array.isArray(sourceSubs) ? sourceSubs : state.submissions;
    var targetSubs = filterCls && filterCls !== 'all'
      ? baseList.filter(function (s) { return Number(s.class_num) === Number(filterCls); })
      : baseList;
    var items = ExamData.collectTypoCandidates(targetSubs, state.config);
    var autoItems = ExamData.collectAutoTypoAccepted(targetSubs, state.config);

    if (els.typoAutoAcceptedBadge) {
      els.typoAutoAcceptedBadge.classList.toggle('hidden', autoItems.length === 0);
      els.typoAutoAcceptedBadge.textContent = '오타 자동인정 ' + autoItems.length + '건 적용됨';
    }

    els.typoCountBadge.textContent = items.length + '건 대기';
    els.typoCountBadge.className = items.length ? 'badge badge-warning' : 'badge badge-success';

    if (!items.length) {
      els.typoReviewList.innerHTML =
        '<div class="helper-text" style="margin:0; color:var(--success); font-weight:700;">검토가 필요한 오타 의심 답안이 없습니다.</div>';
      return;
    }

    els.typoReviewList.innerHTML =
      '<div class="typo-review-list">' +
      items
        .map(function (it) {
          return (
            '<div class="typo-review-item">' +
              '<div class="typo-review-info">' +
                '<strong>' + it.grade + '학년 ' + it.classNum + '반 ' + it.studentNum + '번</strong>' +
                '<span class="badge badge-neutral">' + escapeHtml(it.blankLabel) + '</span>' +
                '<span>학생: <code style="color:#b91c1c; font-weight:800;">' + escapeHtml(it.studentText) + '</code></span>' +
                '<span>정답: <code style="color:#047857; font-weight:800;">' + escapeHtml(it.closestAnswer) + '</code></span>' +
                '<span class="typo-diff-pill">' + escapeHtml(it.reason) + '</span>' +
              '</div>' +
              '<div class="toolbar-group">' +
                '<button type="button" class="btn btn-success btn-sm typo-decision-btn" data-id="' + escapeHtml(it.submissionId) + '" data-bkey="' + escapeHtml(it.blankKey) + '" data-decision="accept">정답 인정</button>' +
                '<button type="button" class="btn btn-secondary btn-sm typo-decision-btn" data-id="' + escapeHtml(it.submissionId) + '" data-bkey="' + escapeHtml(it.blankKey) + '" data-decision="reject">오답 유지</button>' +
              '</div>' +
            '</div>'
          );
        })
        .join('') +
      '</div>';

    els.typoReviewList.querySelectorAll('.typo-decision-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        handleBlankDecision(
          btn.getAttribute('data-id'),
          btn.getAttribute('data-bkey'),
          btn.getAttribute('data-decision'),
          false
        );
      });
    });
  }

  async function handleBlankDecision(subId, blankKey, decision, reopenModal) {
    var sub = state.submissions.find(function (s) { return String(s.submission_id) === String(subId); });
    if (!sub) return;

    if (state.isDemo) {
      var nextBo = Object.assign({}, sub.blank_overrides || {});
      if (decision) {
        nextBo[blankKey] = decision;
      } else {
        delete nextBo[blankKey];
      }
      sub.blank_overrides = nextBo;
      var newG = ExamData.gradeSubmission(sub.answers, state.config, nextBo);
      sub.raw_score = newG.rawScore;
      sub.max_score = newG.maxScore;
      sub.score_100 = newG.score100;
      sub.final_score_100 = sub.override_score !== '' && sub.override_score !== undefined ? Number(sub.override_score) : newG.score100;
      sub.level = ExamData.classifyLevel(sub.final_score_100, state.config.levels);
      sub.grading = newG;
      renderResultsTab();
      if (reopenModal) openStudentDetailModal(subId);
      showToast(decision === 'accept' ? '오타를 정답으로 인정해 점수를 반영했습니다.' : '판정을 반영했습니다.', 'success');
      return;
    }

    try {
      await withLoading(
        '오타 판정 반영 중...',
        '정답 인정 여부와 재채점 결과를 서버에 저장하고 있습니다.',
        async function () {
          var res = await ApiClient.saveBlankDecision(state.pin, subId, blankKey, decision);
          var idx = state.submissions.findIndex(function (x) { return String(x.submission_id) === String(subId); });
          if (idx !== -1 && res.submission) {
            state.submissions[idx] = res.submission;
          }
          renderResultsTab();
          if (reopenModal) openStudentDetailModal(subId);
        }
      );
      showToast(decision === 'accept' ? '정답 인정 및 재채점을 저장했습니다.' : '판정을 저장했습니다.', 'success');
    } catch (err) {
      showToast(err.message || '판정 저장에 실패했습니다.', 'error');
    }
  }

  function openStudentDetailModal(subId) {
    var sub = state.submissions.find(function (s) { return String(s.submission_id) === String(subId); });
    if (!sub) return;
    state.selectedSubmissionId = subId;

    var ans = ExamData.normalizeStudentAnswers(sub.answers);
    var g = ExamData.ensureSubmissionGrading(sub, state.config);
    var key = state.config.answerKey;

    els.detailModalTitle.textContent =
      sub.grade + '학년 ' + sub.class_num + '반 ' + sub.student_num + '번 (' +
      ExamData.getAttemptNum(sub) + '차 · ' + escapeHtml(sub.submitted_at || ExamData.getExamDate(sub)) + ')';

    var matchRows = ['q1', 'q2', 'q3']
      .map(function (qk, i) {
        var q = g.questions[qk];
        var st = ans[qk];
        var k = key[qk];
        return (
          '<tr>' +
            '<td><strong>' + (i + 1) + '번</strong></td>' +
            '<td>' + escapeHtml(ExamData.getPlaceLabel(st.place)) + ' → ' + escapeHtml(ExamData.getTransportLabel(st.transport)) + '</td>' +
            '<td>' + escapeHtml(ExamData.getPlaceLabel(k.place)) + ' → ' + escapeHtml(ExamData.getTransportLabel(k.transport)) + '</td>' +
            '<td><strong>' + q.status + ' (' + q.score + '/' + q.maxScore + ')</strong></td>' +
          '</tr>'
        );
      })
      .join('');

    var blankRows = '';
    ExamData.DIALOGUE_QUESTIONS.forEach(function (dq) {
      var q = g.questions[dq.id];
      var metaArr = (q.details && q.details.blankMeta) || [];
      dq.blankLabels.forEach(function (lbl, idx) {
        var stVal = ans[dq.id][idx] || '(미입력)';
        var ok = q.details.blanks[idx];
        var meta = metaArr[idx] || {};
        var bKey = dq.id + ':' + idx;
        var statusHtml = '';
        var actionHtml = '';

        if (meta.decision === 'accept') {
          statusHtml = '<span class="status-O">O</span> <span class="badge badge-success" style="font-size:10px;">교사 인정</span>';
          actionHtml = '<button type="button" class="btn btn-ghost btn-sm detail-blank-btn" data-bkey="' + bKey + '" data-decision="">취소</button>';
        } else if (meta.decision === 'reject') {
          statusHtml = '<span class="status-X">X</span> <span class="badge badge-danger" style="font-size:10px;">교사 오답처리</span>';
          actionHtml = '<button type="button" class="btn btn-ghost btn-sm detail-blank-btn" data-bkey="' + bKey + '" data-decision="">취소</button>';
        } else if (meta.autoTypo && meta.typo) {
          var mark = meta.credit === 1 ? '<span class="status-O">O</span>' : '<span class="status-tri">△</span>';
          var pctLabel = meta.credit === 1 ? '100%' : '50%';
          statusHtml = mark + ' <span class="badge badge-primary" style="font-size:10px;">오타 자동인정 (' + escapeHtml(meta.typo.reason) + ' · ' + pctLabel + ')</span>';
          actionHtml = '<button type="button" class="btn btn-secondary btn-sm detail-blank-btn" data-bkey="' + bKey + '" data-decision="reject">오답 처리</button>';
        } else if (ok) {
          statusHtml = '<span class="status-O">O</span>';
          actionHtml = '<span class="helper-text" style="margin:0;">자동정답</span>';
        } else if (meta.typo) {
          statusHtml = '<span class="status-X">X</span> <span class="badge badge-warning" style="font-size:10px;">' + escapeHtml(meta.typo.reason) + '</span>';
          actionHtml =
            '<button type="button" class="btn btn-success btn-sm detail-blank-btn" data-bkey="' + bKey + '" data-decision="accept">정답 인정</button> ' +
            '<button type="button" class="btn btn-secondary btn-sm detail-blank-btn" data-bkey="' + bKey + '" data-decision="reject">오답 유지</button>';
        } else {
          statusHtml = '<span class="status-X">X</span>';
          if (ans[dq.id][idx]) {
            actionHtml = '<button type="button" class="btn btn-secondary btn-sm detail-blank-btn" data-bkey="' + bKey + '" data-decision="accept">정답 인정</button>';
          }
        }

        blankRows +=
          '<tr>' +
            '<td>' + escapeHtml(lbl) + '</td>' +
            '<td><code>' + escapeHtml(stVal) + '</code></td>' +
            '<td><code>' + escapeHtml(key[dq.id][idx]) + '</code></td>' +
            '<td>' + statusHtml + '</td>' +
            '<td>' + actionHtml + '</td>' +
          '</tr>';
      });
    });

    els.detailModalBody.innerHTML =
      '<div class="table-wrap" style="margin-bottom: 14px;">' +
        '<table class="data-table">' +
          '<thead><tr><th>문항</th><th>학생 답안</th><th>정답</th><th>결과</th><th>오타/판정</th></tr></thead>' +
          '<tbody>' + matchRows.replace(/<\/tr>/g, '<td>-</td></tr>') + blankRows + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="analytics-grid" style="margin-bottom:0;">' +
        '<div class="form-field" style="margin:0;">' +
          '<label for="overrideScoreInput">교사 조정 점수 (0~100, 비우면 자동 점수 ' + g.score100 + '점 사용)</label>' +
          '<input type="number" id="overrideScoreInput" class="form-input" min="0" max="100" step="0.5" value="' + (sub.override_score !== '' && sub.override_score !== undefined ? sub.override_score : '') + '" />' +
        '</div>' +
        '<div class="form-field" style="margin:0;">' +
          '<label for="teacherNoteInput">교사 메모</label>' +
          '<input type="text" id="teacherNoteInput" class="form-input" value="' + escapeHtml(sub.teacher_note || '') + '" placeholder="예: 철자 근접 인정" />' +
        '</div>' +
      '</div>' +
      '<div class="modal-footer" style="justify-content: space-between;">' +
        '<button type="button" id="deleteSubBtn" class="btn btn-danger btn-sm">이 제출 삭제</button>' +
        '<div class="toolbar-group">' +
          '<button type="button" id="cancelDetailBtn" class="btn btn-secondary">닫기</button>' +
          '<button type="button" id="saveOverrideBtn" class="btn btn-primary">점수/메모 저장</button>' +
        '</div>' +
      '</div>';

    els.detailModal.classList.remove('hidden');

    els.detailModalBody.querySelectorAll('.detail-blank-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        handleBlankDecision(
          subId,
          btn.getAttribute('data-bkey'),
          btn.getAttribute('data-decision'),
          true
        );
      });
    });

    document.getElementById('cancelDetailBtn').addEventListener('click', function () {
      els.detailModal.classList.add('hidden');
    });

    document.getElementById('saveOverrideBtn').addEventListener('click', async function () {
      var ovRaw = document.getElementById('overrideScoreInput').value.trim();
      var ovVal = ovRaw === '' ? '' : Number(ovRaw);
      var note = document.getElementById('teacherNoteInput').value.trim();
      if (ovVal !== '' && (!Number.isFinite(ovVal) || ovVal < 0 || ovVal > 100)) {
        showToast('조정 점수는 0~100 사이여야 합니다.', 'error');
        return;
      }

      if (state.isDemo) {
        sub.override_score = ovVal;
        sub.final_score_100 = ovVal !== '' ? ovVal : g.score100;
        sub.level = ExamData.classifyLevel(sub.final_score_100, state.config.levels);
        sub.teacher_note = note;
        els.detailModal.classList.add('hidden');
        renderResultsTab();
        showToast('데모 학생 점수가 업데이트되었습니다.', 'success');
        return;
      }

      try {
        await withLoading(
          '점수 및 메모 반영 중...',
          '수정된 점수와 교사 메모를 서버에 저장하고 있습니다.',
          async function () {
            var res = await ApiClient.updateOverride(state.pin, subId, ovVal, note);
            var idx = state.submissions.findIndex(function (x) { return String(x.submission_id) === String(subId); });
            if (idx !== -1 && res.submission) {
              state.submissions[idx] = res.submission;
            }
            els.detailModal.classList.add('hidden');
            renderResultsTab();
          }
        );
        showToast('점수 및 메모를 저장했습니다.', 'success');
      } catch (err) {
        showToast(err.message || '저장에 실패했습니다.', 'error');
      }
    });

    document.getElementById('deleteSubBtn').addEventListener('click', async function () {
      if (!window.confirm('정말 이 학생의 제출 기록을 삭제할까요?')) return;
      if (state.isDemo) {
        state.submissions = state.submissions.filter(function (x) { return String(x.submission_id) !== String(subId); });
        els.detailModal.classList.add('hidden');
        renderResultsTab();
        showToast('데모 제출 기록을 삭제했습니다.', 'success');
        return;
      }
      try {
        await withLoading(
          '제출 기록 삭제 중...',
          '선택한 학생의 제출 기록을 서버에서 삭제하고 있습니다.',
          async function () {
            await ApiClient.deleteSubmission(state.pin, subId);
            state.submissions = state.submissions.filter(function (x) { return String(x.submission_id) !== String(subId); });
            els.detailModal.classList.add('hidden');
            renderResultsTab();
          }
        );
        showToast('제출 기록을 삭제했습니다.', 'success');
      } catch (err) {
        showToast(err.message || '삭제에 실패했습니다.', 'error');
      }
    });
  }

  // =========================================================
  // Tab 4: Excel Export
  // =========================================================
  function exportExcel(scopeClass, scopeDate, scopeAttempt) {
    var targetScope = scopeClass || els.excelScopeSelect.value || 'all';
    var targetDate = scopeDate || els.excelDateSelect.value || 'all';
    var targetAttempt = scopeAttempt || els.excelAttemptSelect.value || 'all';
    var filtered = ExamData.filterSubmissionsByDateAndAttempt(state.submissions, state.config, {
      classNum: targetScope,
      examDate: targetDate,
      attemptMode: targetAttempt
    });

    if (!filtered.length) {
      showToast('내보낼 제출 데이터가 없습니다.', 'error');
      return;
    }

    var scopeLabel = (targetScope === 'all' ? '전체 반' : targetScope + '반') + (targetDate === 'all' ? '' : ' (' + targetDate + ')');
    var sheets = ExamData.buildExcelSheetsData(filtered, state.config, scopeLabel);
    var today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    var dateTag = targetDate === 'all' ? today : targetDate.replace(/-/g, '');
    var fileBase = '11단원_수행평가_성적분석_' + (targetScope === 'all' ? '전체' : targetScope + '반') + '_' + dateTag;

    if (window.XLSX && window.XLSX.utils) {
      var wb = window.XLSX.utils.book_new();
      Object.keys(sheets).forEach(function (sheetName) {
        var ws = window.XLSX.utils.aoa_to_sheet(sheets[sheetName]);
        window.XLSX.utils.book_append_sheet(wb, ws, sheetName);
      });
      window.XLSX.writeFile(wb, fileBase + '.xlsx');
      showToast('엑셀 파일(' + fileBase + '.xlsx)을 다운로드했습니다.', 'success');
    } else {
      downloadCsvFallback(sheets['성적표'], fileBase + '.csv');
      showToast('오프라인 상태여서 CSV로 다운로드했습니다.', 'success');
    }
  }

  function downloadCsvFallback(rows, filename) {
    var csv = '\uFEFF' + rows
      .map(function (row) {
        return row
          .map(function (cell) {
            var s = String(cell === undefined || cell === null ? '' : cell);
            return '"' + s.replace(/"/g, '""') + '"';
          })
          .join(',');
      })
      .join('\r\n');

    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  // =========================================================
  // Auto Refresh & Render All
  // =========================================================
  function stopAutoRefresh() {
    if (state.autoRefreshTimer) {
      clearInterval(state.autoRefreshTimer);
      state.autoRefreshTimer = null;
    }
    els.autoRefreshCheck.checked = false;
  }

  function renderAll() {
    els.settingsGasUrl.value = ApiClient.getGasUrl();
    renderQrConfigControls();
    renderQrGrid();
    renderAnswerKeyEditor();
    populateClassSelectors();
    renderResultsTab();
  }

  // =========================================================
  // Init & Event Bindings
  // =========================================================
  async function init() {
    els.loginGasUrl.value = ApiClient.getGasUrl();
    els.settingsGasUrl.value = ApiClient.getGasUrl();
    els.qrBaseUrl.value = defaultStudentBaseUrl();

    // Tab clicks
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    els.loginBtn.addEventListener('click', handleLogin);
    els.loginPin.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') handleLogin();
    });
    els.enterDemoBtn.addEventListener('click', function () {
      enterDashboard(true);
    });
    els.exitDemoBtn.addEventListener('click', logout);
    els.logoutBtn.addEventListener('click', logout);
    if (els.goAnswerTabBtn) {
      els.goAnswerTabBtn.addEventListener('click', function () { switchTab('answer'); });
    }

    els.topRefreshBtn.addEventListener('click', function () {
      refreshFromServer().catch(function (err) { showToast(err.message, 'error'); });
    });

    // QR Tab events
    els.presetClassesBtn.addEventListener('click', function () {
      state.config.classes = [1, 2, 3, 4, 5, 6];
      renderQrConfigControls();
      renderQrGrid();
    });
    els.cfgDefaultGrade.addEventListener('change', renderQrGrid);
    els.cfgMaxStudentNum.addEventListener('change', renderQrGrid);
    els.qrBaseUrl.addEventListener('input', renderQrGrid);
    els.saveQrConfigBtn.addEventListener('click', function () { saveConfig(false); });
    els.printQrBtn.addEventListener('click', function () { window.print(); });

    // Answer Key Tab events
    initAnswerKeyMatchingInteractions();
    els.optTypoMaxDistance.addEventListener('change', function () {
      els.optTypoCreditRatio.disabled = Number(els.optTypoMaxDistance.value) === 0;
    });
    els.saveAnswerConfigBtn.addEventListener('click', function () { saveConfig(true, true); });
    els.saveAndRegradeBtn.addEventListener('click', function () { saveConfig(true, true); });

    // Results Tab events
    els.filterClassSelect.addEventListener('change', renderResultsTab);
    els.filterDateSelect.addEventListener('change', renderResultsTab);
    els.attemptViewSelect.addEventListener('change', renderResultsTab);
    els.sortSelect.addEventListener('change', renderResultsTab);
    els.searchStudentInput.addEventListener('input', renderResultsTab);
    els.resultsRefreshBtn.addEventListener('click', function () {
      refreshFromServer().catch(function (err) { showToast(err.message, 'error'); });
    });
    els.quickExcelBtn.addEventListener('click', function () {
      exportExcel(
        els.filterClassSelect.value || 'all',
        els.filterDateSelect.value || 'all',
        els.attemptViewSelect.value || 'all'
      );
    });
    els.autoRefreshCheck.addEventListener('change', function () {
      if (els.autoRefreshCheck.checked) {
        state.autoRefreshTimer = setInterval(function () {
          refreshFromServer({ silent: true }).catch(function () {});
        }, 15000);
        showToast('15초 자동 새로고침을 켰습니다.', 'success');
      } else {
        stopAutoRefresh();
      }
    });

    // Excel Tab events
    els.downloadExcelBtn.addEventListener('click', function () {
      exportExcel(
        els.excelScopeSelect.value || 'all',
        els.excelDateSelect.value || 'all',
        els.excelAttemptSelect.value || 'all'
      );
    });
    els.downloadCsvBtn.addEventListener('click', function () {
      var scope = els.excelScopeSelect.value || 'all';
      var scopeDate = els.excelDateSelect.value || 'all';
      var scopeAttempt = els.excelAttemptSelect.value || 'all';
      var filtered = ExamData.filterSubmissionsByDateAndAttempt(state.submissions, state.config, {
        classNum: scope,
        examDate: scopeDate,
        attemptMode: scopeAttempt
      });
      if (!filtered.length) {
        showToast('내보낼 제출 데이터가 없습니다.', 'error');
        return;
      }
      var sheets = ExamData.buildExcelSheetsData(filtered, state.config, scope === 'all' ? '전체 반' : scope + '반');
      downloadCsvFallback(sheets['성적표'], '11단원_수행평가_성적표.csv');
      showToast('CSV 파일을 다운로드했습니다.', 'success');
    });

    // Settings Tab events
    els.saveGasUrlBtn.addEventListener('click', async function () {
      var url = els.settingsGasUrl.value.trim();
      ApiClient.setGasUrl(url);
      els.loginGasUrl.value = url;
      if (!url) {
        els.gasTestResult.textContent = 'URL이 비워졌습니다.';
        renderQrGrid();
        return;
      }
      els.gasTestResult.textContent = '연결 테스트 중...';
      try {
        var res = await withLoading(
          '서버 연결 테스트 중...',
          'Google Apps Script 웹앱 응답을 확인하고 있습니다.',
          function () { return ApiClient.healthCheck(url); }
        );
        els.gasTestResult.textContent = '연결 성공! (' + (res.timestamp || 'OK') + ')';
        showToast('Apps Script 연결을 확인했습니다.', 'success');
        renderQrGrid();
      } catch (err) {
        els.gasTestResult.textContent = '연결 실패: ' + err.message;
        showToast('연결 실패: ' + err.message, 'error');
      }
    });

    els.changePinBtn.addEventListener('click', async function () {
      var nextPin = els.newPinInput.value.trim();
      if (nextPin.length < 4) {
        showToast('PIN은 4자리 이상 입력하세요.', 'error');
        return;
      }
      if (state.isDemo) {
        showToast('데모 모드에서는 PIN을 변경할 수 없습니다.', 'error');
        return;
      }
      try {
        await withLoading(
          '교사용 PIN 변경 중...',
          '새 PIN 번호를 서버에 반영하고 있습니다.',
          function () { return ApiClient.changePin(state.pin, nextPin); }
        );
        state.pin = nextPin;
        try { sessionStorage.setItem(SESSION_PIN_KEY, nextPin); } catch (_) {}
        els.newPinInput.value = '';
        showToast('교사용 PIN이 변경되었습니다.', 'success');
      } catch (err) {
        showToast(err.message || 'PIN 변경 실패', 'error');
      }
    });

    // Modals
    els.closeQrModalBtn.addEventListener('click', function () { els.qrModal.classList.add('hidden'); });
    els.qrModal.addEventListener('click', function (e) { if (e.target === els.qrModal) els.qrModal.classList.add('hidden'); });
    els.closeDetailModalBtn.addEventListener('click', function () { els.detailModal.classList.add('hidden'); });
    els.detailModal.addEventListener('click', function (e) { if (e.target === els.detailModal) els.detailModal.classList.add('hidden'); });

    // Auto-restore session if PIN & GAS URL saved
    try {
      var savedPin = sessionStorage.getItem(SESSION_PIN_KEY);
      var savedUrl = ApiClient.getGasUrl();
      if (savedPin && savedUrl) {
        els.loginPin.value = savedPin;
        state.pin = savedPin;
        await withLoading(
          '세션 복원 중...',
          '저장된 로그인 정보로 대시보드를 불러오고 있습니다.',
          async function () {
            var data = await ApiClient.getTeacherData(savedPin);
            state.config = ExamData.mergeConfig(data.config);
            state.submissions = Array.isArray(data.submissions) ? data.submissions : [];
            enterDashboard(false);
          }
        );
      }
    } catch (_) {
      // stay on login screen
    }
  }

  init();
})();
