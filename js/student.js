(function () {
  'use strict';

  var ExamData = window.ExamData;
  var ApiClient = window.ApiClient;
  var AppConfig = window.APP_CONFIG || {};

  var params = new URLSearchParams(window.location.search);
  var isPreviewMode = params.get('preview') === '1';

  var state = {
    config: ExamData.mergeConfig({
      defaultGrade: Number(params.get('grade')) || AppConfig.DEFAULT_GRADE || 6,
      maxStudentNum: Number(params.get('maxNum')) || AppConfig.DEFAULT_MAX_STUDENT_NUM || 30
    }),
    grade: Number(params.get('grade')) || AppConfig.DEFAULT_GRADE || 6,
    classNum: params.get('class') ? Number(params.get('class')) : 0,
    classLocked: Boolean(params.get('class')),
    studentNum: 0,
    activeStudentId: null,
    drag: null,
    submitting: false,
    pendingSubmissionId: null,
    answers: {
      q1: { place: '', transport: '' },
      q2: { place: '', transport: '' },
      q3: { place: '', transport: '' },
      q4: ['', '', ''],
      q5: ['', '', '', '', ''],
      q6: ['', '', '', '']
    }
  };

  // DOM References
  var els = {
    previewBanner: document.getElementById('previewBanner'),
    closedBanner: document.getElementById('closedBanner'),
    noApiBanner: document.getElementById('noApiBanner'),
    resetPreviewBtn: document.getElementById('resetPreviewBtn'),
    examMain: document.getElementById('examMain'),
    stickyFooter: document.getElementById('stickyFooter'),
    receiptSection: document.getElementById('receiptSection'),
    receiptTitle: document.getElementById('receiptTitle'),
    receiptSubtitle: document.getElementById('receiptSubtitle'),
    receiptDetails: document.getElementById('receiptDetails'),
    receiptScoreBox: document.getElementById('receiptScoreBox'),
    retakeBtn: document.getElementById('retakeBtn'),

    gradeSelect: document.getElementById('gradeSelect'),
    classSelect: document.getElementById('classSelect'),
    studentNumSelect: document.getElementById('studentNumSelect'),
    unlockClassBtn: document.getElementById('unlockClassBtn'),
    qrClassBadge: document.getElementById('qrClassBadge'),
    identityPreviewText: document.getElementById('identityPreviewText'),

    matchingBoard: document.getElementById('matchingBoard'),
    matchingSvg: document.getElementById('matchingSvg'),
    colStudents: document.getElementById('colStudents'),
    colPlaces: document.getElementById('colPlaces'),
    colTransports: document.getElementById('colTransports'),
    matchingActiveBadge: document.getElementById('matchingActiveBadge'),
    clearAllMatchingBtn: document.getElementById('clearAllMatchingBtn'),

    refTableHead: document.getElementById('refTableHead'),
    refTableBody: document.getElementById('refTableBody'),
    dialogueList: document.getElementById('dialogueList'),

    progressText: document.getElementById('progressText'),
    progressBarFill: document.getElementById('progressBarFill'),
    openSubmitModalBtn: document.getElementById('openSubmitModalBtn'),

    confirmModal: document.getElementById('confirmModal'),
    confirmBody: document.getElementById('confirmBody'),
    submitStatusBox: document.getElementById('submitStatusBox'),
    closeConfirmBtn: document.getElementById('closeConfirmBtn'),
    cancelConfirmBtn: document.getElementById('cancelConfirmBtn'),
    confirmSubmitBtn: document.getElementById('confirmSubmitBtn'),
    toast: document.getElementById('toast')
  };

  var toastTimer = null;
  function showToast(msg, type) {
    els.toast.textContent = msg;
    els.toast.className = 'toast' + (type ? ' is-' + type : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.add('hidden');
    }, 3200);
  }

  function createClientSubmissionId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return 'sub_' + window.crypto.randomUUID();
    }
    return 'sub_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  function invalidatePendingSubmissionId() {
    state.pendingSubmissionId = null;
  }

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================
  // Identity Dropdowns
  // =========================================================
  function populateIdentityDropdowns() {
    // Grade 1~6
    var gradeHtml = '';
    for (var g = 1; g <= 6; g += 1) {
      gradeHtml += '<option value="' + g + '">' + g + '학년</option>';
    }
    els.gradeSelect.innerHTML = gradeHtml;
    els.gradeSelect.value = String(state.grade);

    // Class 1~15 (ensure configured classes + URL class)
    var maxClass = 15;
    if (state.classNum > maxClass) maxClass = state.classNum;
    var classHtml = '<option value="">반 선택</option>';
    for (var c = 1; c <= maxClass; c += 1) {
      classHtml += '<option value="' + c + '">' + c + '반</option>';
    }
    els.classSelect.innerHTML = classHtml;
    els.classSelect.value = state.classNum ? String(state.classNum) : '';

    if (state.classLocked && state.classNum) {
      els.classSelect.disabled = true;
      els.qrClassBadge.classList.remove('hidden');
      els.unlockClassBtn.classList.remove('hidden');
    } else {
      els.classSelect.disabled = false;
      els.qrClassBadge.classList.add('hidden');
      els.unlockClassBtn.classList.add('hidden');
    }

    // Student Number 1..maxStudentNum
    var maxNum = Number(params.get('maxNum')) || state.config.maxStudentNum || 30;
    var numHtml = '<option value="">번호 선택</option>';
    for (var n = 1; n <= maxNum; n += 1) {
      numHtml += '<option value="' + n + '">' + n + '번</option>';
    }
    els.studentNumSelect.innerHTML = numHtml;
    if (state.studentNum && state.studentNum <= maxNum) {
      els.studentNumSelect.value = String(state.studentNum);
    } else {
      state.studentNum = 0;
    }

    updateIdentityPreview();
  }

  function updateIdentityPreview() {
    if (state.grade && state.classNum && state.studentNum) {
      els.identityPreviewText.textContent = state.grade + '학년 ' + state.classNum + '반 ' + state.studentNum + '번';
      els.identityPreviewText.className = 'badge badge-primary';
    } else {
      els.identityPreviewText.textContent = '학년·반·번호를 모두 선택하세요';
      els.identityPreviewText.className = 'badge badge-neutral';
    }
  }

  // =========================================================
  // Part 1: Matching Board
  // =========================================================
  function getStudentColor(studentId) {
    var st = ExamData.MATCHING_ITEMS.students.find(function (s) { return s.id === String(studentId); });
    return st ? st.color : '#2563eb';
  }

  function renderMatchingBoard() {
    // Students column
    els.colStudents.innerHTML = ExamData.MATCHING_ITEMS.students
      .map(function (st) {
        return (
          '<div class="match-node" data-col="student" data-id="' + st.id + '" id="node-student-' + st.id + '" tabindex="0" role="button" aria-label="' + escapeHtml(st.name) + '">' +
            '<span class="match-num-badge">' + st.label + '</span>' +
            '<img class="match-thumb" src="' + st.img + '" alt="' + escapeHtml(st.name) + '" />' +
            '<span class="anchor-dot anchor-dot-right" data-anchor="student-' + st.id + '" data-col="student" data-id="' + st.id + '" title="끌어서 연결"></span>' +
          '</div>'
        );
      })
      .join('');

    // Places column
    els.colPlaces.innerHTML = ExamData.MATCHING_ITEMS.places
      .map(function (pl) {
        return (
          '<div class="match-node" data-col="place" data-id="' + pl.id + '" id="node-place-' + pl.id + '" tabindex="0" role="button" aria-label="목적지 ' + pl.symbol + ' ' + escapeHtml(pl.name) + '">' +
            '<span class="anchor-dot anchor-dot-left" data-anchor="place-left-' + pl.id + '" data-col="place" data-id="' + pl.id + '"></span>' +
            '<span class="match-num-badge">' + pl.symbol + '</span>' +
            '<img class="match-thumb" src="' + pl.img + '" alt="' + escapeHtml(pl.name) + '" />' +
            '<span class="anchor-dot anchor-dot-right" data-anchor="place-right-' + pl.id + '" data-col="place" data-id="' + pl.id + '" title="끌어서 교통수단에 연결"></span>' +
          '</div>'
        );
      })
      .join('');

    // Transports column
    els.colTransports.innerHTML = ExamData.MATCHING_ITEMS.transports
      .map(function (tr) {
        return (
          '<div class="match-node" data-col="transport" data-id="' + tr.id + '" id="node-transport-' + tr.id + '" tabindex="0" role="button" aria-label="교통수단 ' + tr.symbol + ' ' + escapeHtml(tr.name) + '">' +
            '<span class="anchor-dot anchor-dot-left" data-anchor="transport-' + tr.id + '" data-col="transport" data-id="' + tr.id + '"></span>' +
            '<span class="match-num-badge">' + tr.symbol + '</span>' +
            '<img class="match-thumb" src="' + tr.img + '" alt="' + escapeHtml(tr.name) + '" />' +
          '</div>'
        );
      })
      .join('');

    // Keep nodes nicely spaced vertically inside .match-col
    [els.colStudents, els.colPlaces, els.colTransports].forEach(function (colEl) {
      colEl.style.display = 'flex';
      colEl.style.flexDirection = 'column';
      colEl.style.gap = '18px';
    });

    // Attach image load listeners so SVG lines recompute once images finish loading
    els.matchingBoard.querySelectorAll('img').forEach(function (imgEl) {
      imgEl.addEventListener('load', drawMatchingLines);
    });

    updateMatchingVisuals();
  }

  function updateMatchingVisuals() {
    // Update active badge
    if (state.activeStudentId) {
      els.matchingActiveBadge.textContent = state.activeStudentId + '번 학생 연결 중';
      els.matchingActiveBadge.className = 'badge badge-primary';
    } else {
      els.matchingActiveBadge.textContent = '학생(1·2·3)을 먼저 선택하세요';
      els.matchingActiveBadge.className = 'badge badge-neutral';
    }

    // Highlight nodes
    els.matchingBoard.querySelectorAll('.match-node').forEach(function (node) {
      node.classList.remove('is-active', 'is-connected-1', 'is-connected-2', 'is-connected-3');
      var col = node.getAttribute('data-col');
      var id = node.getAttribute('data-id');
      if (col === 'student' && state.activeStudentId === id) {
        node.classList.add('is-active');
      }
      if (col === 'student' && (state.answers['q' + id].place || state.answers['q' + id].transport)) {
        node.classList.add('is-connected-' + id);
      }
    });

    drawMatchingLines();
    updateProgress();
  }

  function setMatchAnswerPlace(studentId, placeId) {
    var pk = 'q' + studentId;
    state.answers[pk].place = placeId;
    invalidatePendingSubmissionId();
  }

  function setMatchAnswerTransport(studentId, transportId) {
    var qk = 'q' + studentId;
    state.answers[qk].transport = transportId;
    invalidatePendingSubmissionId();
  }

  function getAnchorPoint(selector) {
    var dot = els.matchingBoard.querySelector(selector);
    if (!dot) return null;
    var boardRect = els.matchingBoard.getBoundingClientRect();
    var dotRect = dot.getBoundingClientRect();
    return {
      x: dotRect.left - boardRect.left + dotRect.width / 2,
      y: dotRect.top - boardRect.top + dotRect.height / 2
    };
  }

  function createCurvePath(p1, p2) {
    var dx = Math.abs(p2.x - p1.x) * 0.45;
    return 'M ' + p1.x + ' ' + p1.y + ' C ' + (p1.x + dx) + ' ' + p1.y + ', ' + (p2.x - dx) + ' ' + p2.y + ', ' + p2.x + ' ' + p2.y;
  }

  function drawMatchingLines() {
    var svg = els.matchingSvg;
    var rect = els.matchingBoard.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    svg.setAttribute('viewBox', '0 0 ' + rect.width + ' ' + rect.height);

    var html = '';
    ExamData.MATCHING_ITEMS.students.forEach(function (st, idx) {
      var qk = 'q' + st.id;
      var ans = state.answers[qk];
      var yOffset = (idx - 1) * 5; // Prevent identical endpoint overlap if 2 students connect to same place/transport

      if (ans.place) {
        var pStart = getAnchorPoint('[data-anchor="student-' + st.id + '"]');
        var pPlaceIn = getAnchorPoint('[data-anchor="place-left-' + ans.place + '"]');
        if (pStart && pPlaceIn) {
          var pEnd = { x: pPlaceIn.x, y: pPlaceIn.y + yOffset };
          html += '<path d="' + createCurvePath(pStart, pEnd) + '" fill="none" stroke="' + st.color + '" stroke-width="4" stroke-linecap="round" opacity="0.9" />';
          html += '<circle cx="' + pEnd.x + '" cy="' + pEnd.y + '" r="4.5" fill="' + st.color + '" />';
        }
      }

      if (ans.place && ans.transport) {
        var pPlaceOut = getAnchorPoint('[data-anchor="place-right-' + ans.place + '"]');
        var pTrIn = getAnchorPoint('[data-anchor="transport-' + ans.transport + '"]');
        if (pPlaceOut && pTrIn) {
          var sPt = { x: pPlaceOut.x, y: pPlaceOut.y + yOffset };
          var ePt = { x: pTrIn.x, y: pTrIn.y + yOffset };
          html += '<path d="' + createCurvePath(sPt, ePt) + '" fill="none" stroke="' + st.color + '" stroke-width="4" stroke-linecap="round" opacity="0.9" />';
          html += '<circle cx="' + ePt.x + '" cy="' + ePt.y + '" r="4.5" fill="' + st.color + '" />';
        }
      }
    });

    if (state.drag && state.drag.currentX !== undefined) {
      var dragColor = getStudentColor(state.drag.studentId);
      var fromPt = { x: state.drag.startX, y: state.drag.startY };
      var toPt = { x: state.drag.currentX, y: state.drag.currentY };
      html += '<path d="' + createCurvePath(fromPt, toPt) + '" fill="none" stroke="' + dragColor + '" stroke-width="3.5" stroke-dasharray="6 5" stroke-linecap="round" />';
    }

    svg.innerHTML = html;
  }

  function handleNodeClick(col, id) {
    if (col === 'student') {
      state.activeStudentId = state.activeStudentId === id ? null : id;
      updateMatchingVisuals();
      return;
    }

    if (col === 'place') {
      if (!state.activeStudentId) {
        // If no student selected, select the first incomplete student or warn
        var firstEmpty = ExamData.MATCHING_ITEMS.students.find(function (s) {
          return !state.answers['q' + s.id].place;
        });
        if (firstEmpty) {
          state.activeStudentId = firstEmpty.id;
        } else {
          showToast('먼저 왼쪽에서 연결할 학생 번호(1·2·3)를 선택하세요.', 'error');
          return;
        }
      }
      var placeKey = 'q' + state.activeStudentId;
      setMatchAnswerPlace(state.activeStudentId, state.answers[placeKey].place === id ? '' : id);
      updateMatchingVisuals();
      return;
    }

    if (col === 'transport') {
      if (!state.activeStudentId) {
        var firstNeedTr = ExamData.MATCHING_ITEMS.students.find(function (s) {
          return state.answers['q' + s.id].place && !state.answers['q' + s.id].transport;
        });
        if (firstNeedTr) {
          state.activeStudentId = firstNeedTr.id;
        } else {
          showToast('먼저 왼쪽에서 학생 번호(1·2·3)를 선택하세요.', 'error');
          return;
        }
      }
      var qk = 'q' + state.activeStudentId;
      setMatchAnswerTransport(state.activeStudentId, state.answers[qk].transport === id ? '' : id);
      // Auto-advance to next incomplete student if current student now has both
      if (state.answers[qk].place && state.answers[qk].transport) {
        var nextEmpty = ExamData.MATCHING_ITEMS.students.find(function (s) {
          return !state.answers['q' + s.id].place || !state.answers['q' + s.id].transport;
        });
        state.activeStudentId = nextEmpty ? nextEmpty.id : null;
      }
      updateMatchingVisuals();
    }
  }

  function initMatchingInteractions() {
    els.matchingBoard.addEventListener('click', function (e) {
      if (state.drag && state.drag.moved) return;
      var node = e.target.closest('.match-node');
      if (!node) return;
      handleNodeClick(node.getAttribute('data-col'), node.getAttribute('data-id'));
    });

    els.matchingBoard.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var node = e.target.closest('.match-node');
      if (!node) return;
      e.preventDefault();
      handleNodeClick(node.getAttribute('data-col'), node.getAttribute('data-id'));
    });

    // Pointer drag-to-connect
    els.matchingBoard.addEventListener('pointerdown', function (e) {
      var dot = e.target.closest('.anchor-dot');
      if (!dot) return;
      var col = dot.getAttribute('data-col');
      var id = dot.getAttribute('data-id');
      var studentId = null;
      var stage = null;

      if (col === 'student') {
        studentId = id;
        stage = 'place';
      } else if (col === 'place' && dot.classList.contains('anchor-dot-right')) {
        // Find which student currently uses this place (or active student)
        if (state.activeStudentId && state.answers['q' + state.activeStudentId].place === id) {
          studentId = state.activeStudentId;
        } else {
          var owner = ExamData.MATCHING_ITEMS.students.find(function (s) {
            return state.answers['q' + s.id].place === id;
          });
          studentId = owner ? owner.id : state.activeStudentId;
        }
        stage = 'transport';
      }

      if (!studentId) return;
      e.preventDefault();
      state.activeStudentId = studentId;
      var boardRect = els.matchingBoard.getBoundingClientRect();
      var dotRect = dot.getBoundingClientRect();
      state.drag = {
        studentId: studentId,
        stage: stage,
        startX: dotRect.left - boardRect.left + dotRect.width / 2,
        startY: dotRect.top - boardRect.top + dotRect.height / 2,
        currentX: e.clientX - boardRect.left,
        currentY: e.clientY - boardRect.top,
        moved: false
      };
      if (dot.setPointerCapture) {
        try { dot.setPointerCapture(e.pointerId); } catch (_) {}
      }
      updateMatchingVisuals();
    });

    window.addEventListener('pointermove', function (e) {
      if (!state.drag) return;
      var boardRect = els.matchingBoard.getBoundingClientRect();
      state.drag.currentX = e.clientX - boardRect.left;
      state.drag.currentY = e.clientY - boardRect.top;
      state.drag.moved = true;
      drawMatchingLines();
    });

    window.addEventListener('pointerup', function (e) {
      if (!state.drag) return;
      var dragInfo = state.drag;
      state.drag = null;

      var targetEl = document.elementFromPoint(e.clientX, e.clientY);
      var targetNode = targetEl ? targetEl.closest('.match-node') : null;
      if (targetNode) {
        var tCol = targetNode.getAttribute('data-col');
        var tId = targetNode.getAttribute('data-id');
        if (dragInfo.stage === 'place' && tCol === 'place') {
          setMatchAnswerPlace(dragInfo.studentId, tId);
        } else if (dragInfo.stage === 'transport' && tCol === 'transport') {
          setMatchAnswerTransport(dragInfo.studentId, tId);
        }
      }
      updateMatchingVisuals();
    });

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(drawMatchingLines);
      ro.observe(els.matchingBoard);
    }
    window.addEventListener('resize', drawMatchingLines);

    els.clearAllMatchingBtn.addEventListener('click', function () {
      state.answers.q1 = { place: '', transport: '' };
      state.answers.q2 = { place: '', transport: '' };
      state.answers.q3 = { place: '', transport: '' };
      state.activeStudentId = null;
      invalidatePendingSubmissionId();
      updateMatchingVisuals();
    });
  }

  // =========================================================
  // Part 2: Reference Table & Dialogue Questions (4~6)
  // =========================================================
  function renderPart2() {
    els.refTableHead.innerHTML =
      '<tr>' +
      ExamData.REFERENCE_TABLE.headers.map(function (h) { return '<th>' + escapeHtml(h) + '</th>'; }).join('') +
      '</tr>';

    els.refTableBody.innerHTML = ExamData.REFERENCE_TABLE.rows
      .map(function (row) {
        return '<tr>' + row.map(function (cell) { return '<td>' + escapeHtml(cell) + '</td>'; }).join('') + '</tr>';
      })
      .join('');

    els.dialogueList.innerHTML = ExamData.DIALOGUE_QUESTIONS
      .map(function (dq) {
        var blankIndex = 0;
        var lineBHtml = dq.segments
          .map(function (seg) {
            if (seg.type === 'text') {
              return '<span>' + escapeHtml(seg.value) + '</span>';
            }
            var idx = blankIndex;
            blankIndex += 1;
            var label = dq.blankLabels[idx] || dq.num + '번 빈칸';
            var widthClass = 'blank-' + (seg.width || 'md');
            var randName = 'ans_blank_' + dq.id + '_' + idx + '_' + Math.random().toString(36).slice(2, 7);
            return (
              '<input type="text" ' +
                'name="' + randName + '" ' +
                'class="blank-input ' + widthClass + '" ' +
                'data-qid="' + dq.id + '" ' +
                'data-bidx="' + idx + '" ' +
                'aria-label="' + escapeHtml(label) + '" ' +
                'aria-autocomplete="none" ' +
                'placeholder="" ' +
                'autocomplete="new-password" autocorrect="off" autocapitalize="none" spellcheck="false" ' +
                'data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" data-ms-editor="false" ' +
                'enterkeyhint="next" />'
            );
          })
          .join('');

        return (
          '<article class="dialogue-card" data-question="' + dq.id + '">' +
            '<div class="dialogue-head">' +
              '<span class="dialogue-num">' + dq.num + '번. ' + escapeHtml(dq.targetLabel) + '</span>' +
              '<span class="badge badge-neutral" id="badge-' + dq.id + '">0/' + dq.blankLabels.length + ' 입력</span>' +
            '</div>' +
            '<div class="dialogue-line-a">' + escapeHtml(dq.questionText) + '</div>' +
            '<div class="dialogue-line-b">' + lineBHtml + '</div>' +
          '</article>'
        );
      })
      .join('');

    var inputs = Array.from(els.dialogueList.querySelectorAll('.blank-input'));
    inputs.forEach(function (inp, flatIdx) {
      inp._lastValidValue = '';

      inp.addEventListener('paste', function (e) {
        e.preventDefault();
        showToast('붙여넣기는 사용할 수 없습니다. 직접 입력해 주세요.', 'error');
      });

      inp.addEventListener('drop', function (e) {
        e.preventDefault();
      });

      inp.addEventListener('contextmenu', function (e) {
        e.preventDefault();
      });

      inp.addEventListener('beforeinput', function (e) {
        if (
          e.inputType === 'insertReplacementText' ||
          e.inputType === 'insertFromPaste' ||
          e.inputType === 'insertFromDrop'
        ) {
          e.preventDefault();
          showToast('키보드 자동완성·붙여넣기 대신 직접 입력해 주세요.', 'error');
          return;
        }
        if (e.inputType === 'insertText' && e.data && e.data.length > 1) {
          e.preventDefault();
          showToast('단어 자동완성 대신 한 글자씩 직접 입력해 주세요.', 'error');
        }
      });

      inp.addEventListener('input', function () {
        var prev = inp._lastValidValue || '';
        if (inp.value.length - prev.length >= 2) {
          inp.value = prev;
          showToast('키보드 자동완성 대신 알파벳을 직접 입력해 주세요.', 'error');
          return;
        }
        inp._lastValidValue = inp.value;
        var qid = inp.getAttribute('data-qid');
        var bidx = Number(inp.getAttribute('data-bidx'));
        state.answers[qid][bidx] = inp.value;
        invalidatePendingSubmissionId();
        inp.classList.toggle('is-filled', Boolean(inp.value.trim()));
        updateDialogueBadges();
        updateProgress();
      });

      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          var next = inputs[flatIdx + 1];
          if (next) next.focus();
        }
      });
    });
  }

  function updateDialogueBadges() {
    ExamData.DIALOGUE_QUESTIONS.forEach(function (dq) {
      var filled = state.answers[dq.id].filter(function (v) { return Boolean(String(v || '').trim()); }).length;
      var total = dq.blankLabels.length;
      var badge = document.getElementById('badge-' + dq.id);
      if (!badge) return;
      badge.textContent = filled + '/' + total + ' 입력';
      badge.className = filled === total ? 'badge badge-success' : 'badge badge-neutral';
    });
  }

  // =========================================================
  // Progress & Submission
  // =========================================================
  function countCompletion() {
    var matchDone = ['q1', 'q2', 'q3'].filter(function (qk) {
      return state.answers[qk].place && state.answers[qk].transport;
    }).length;

    var blanksDone = 0;
    ['q4', 'q5', 'q6'].forEach(function (qk) {
      state.answers[qk].forEach(function (v) {
        if (String(v || '').trim()) blanksDone += 1;
      });
    });

    return {
      matchDone: matchDone,
      matchTotal: 3,
      blanksDone: blanksDone,
      blanksTotal: 12
    };
  }

  function updateProgress() {
    var c = countCompletion();
    var pct = Math.round(((c.matchDone + c.blanksDone) / (c.matchTotal + c.blanksTotal)) * 100);
    els.progressText.textContent = '연결 ' + c.matchDone + '/' + c.matchTotal + ' · 빈칸 ' + c.blanksDone + '/' + c.blanksTotal + ' (' + pct + '%)';
    els.progressBarFill.style.width = pct + '%';
  }

  function openConfirmModal() {
    if (!state.config.examOpen && !isPreviewMode) {
      showToast('현재 시험 응시가 마감되어 제출할 수 없습니다.', 'error');
      return;
    }
    if (!state.grade || !state.classNum || !state.studentNum) {
      showToast('상단에서 학년, 반, 번호를 모두 선택해주세요.', 'error');
      els.studentNumSelect.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    var c = countCompletion();
    var warnings = [];
    if (c.matchDone < c.matchTotal) {
      warnings.push('1~3번 연결 중 ' + (c.matchTotal - c.matchDone) + '문항이 완성되지 않았습니다.');
    }
    if (c.blanksDone < c.blanksTotal) {
      warnings.push('4~6번 빈칸 중 ' + (c.blanksTotal - c.blanksDone) + '칸이 비어 있습니다.');
    }

    var html =
      '<div class="receipt-details" style="margin: 0 0 12px;">' +
        '<div class="receipt-row"><span>응시자 정보</span><strong>' + state.grade + '학년 ' + state.classNum + '반 ' + state.studentNum + '번</strong></div>' +
        '<div class="receipt-row"><span>1~3번 연결 완료</span><strong>' + c.matchDone + ' / ' + c.matchTotal + '</strong></div>' +
        '<div class="receipt-row"><span>4~6번 빈칸 작성</span><strong>' + c.blanksDone + ' / ' + c.blanksTotal + '</strong></div>' +
      '</div>';

    if (warnings.length) {
      html += '<div class="banner banner-warning" style="margin-bottom:0;"><span>' + warnings.join('<br/>') + '</span></div>';
    } else {
      html += '<p style="margin:0; color:var(--text-muted);">모든 문항을 입력했습니다. 최종 제출하면 선생님께 답안이 전송됩니다.</p>';
    }

    if (isPreviewMode) {
      html += '<p class="helper-text" style="margin-top:8px;">※ 체험 모드에서는 서버 DB에 저장되지 않습니다.</p>';
    }

    els.confirmBody.innerHTML = html;
    if (els.submitStatusBox) {
      els.submitStatusBox.className = 'banner banner-info hidden';
      els.submitStatusBox.textContent = '';
    }
    els.confirmSubmitBtn.textContent = '최종 제출';
    els.confirmSubmitBtn.disabled = false;
    els.cancelConfirmBtn.disabled = false;
    els.closeConfirmBtn.disabled = false;
    els.confirmModal.classList.remove('hidden');
  }

  function closeConfirmModal() {
    if (state.submitting) return;
    els.confirmModal.classList.add('hidden');
  }

  function setSubmitStatus(kind, message) {
    if (!els.submitStatusBox) return;
    if (!message) {
      els.submitStatusBox.className = 'banner banner-info hidden';
      els.submitStatusBox.textContent = '';
      return;
    }
    els.submitStatusBox.className = 'banner ' + (kind === 'error' ? 'banner-danger' : (kind === 'warning' ? 'banner-warning' : 'banner-info'));
    els.submitStatusBox.textContent = message;
  }

  async function submitAssessment() {
    if (state.submitting) return;
    state.submitting = true;
    els.confirmSubmitBtn.disabled = true;
    els.cancelConfirmBtn.disabled = true;
    els.closeConfirmBtn.disabled = true;
    els.confirmSubmitBtn.textContent = '저장 확인 중...';

    try {
      if (isPreviewMode) {
        var c = countCompletion();
        showReceipt({
          preview: true,
          submission: {
            grade: state.grade,
            class_num: state.classNum,
            student_num: state.studentNum,
            submitted_at: new Date().toLocaleString('ko-KR')
          },
          showScoreToStudent: false,
          completion: c
        });
        state.submitting = false;
        closeConfirmModal();
        return;
      }

      if (!ApiClient.getGasUrl()) {
        throw new Error('연결된 서버 주소(API)가 없습니다. 교사 QR 코드로 다시 접속해주세요.');
      }

      if (!state.pendingSubmissionId) {
        state.pendingSubmissionId = createClientSubmissionId();
      }

      var res = await ApiClient.submitExam(
        {
          grade: state.grade,
          classNum: state.classNum,
          studentNum: state.studentNum,
          clientSubmissionId: state.pendingSubmissionId,
          answers: state.answers
        },
        undefined,
        {
          onStatus: function (info) {
            if (info.phase === 'sending') {
              setSubmitStatus('info', '답안을 서버에 저장하고 있습니다... (' + info.attempt + '/' + info.maxAttempts + '차 시도) 잠시만 기다려 주세요.');
              els.confirmSubmitBtn.textContent = '저장 확인 중 (' + info.attempt + '/' + info.maxAttempts + ')';
            } else if (info.phase === 'retrying') {
              var sec = (info.waitMs / 1000).toFixed(1);
              setSubmitStatus('warning', '동시 제출이 몰려 ' + sec + '초 후 자동으로 다시 시도합니다... (' + info.nextAttempt + '/' + info.maxAttempts + '차 시도)');
              els.confirmSubmitBtn.textContent = '자동 재시도 대기...';
            }
          }
        }
      );

      if (!res || res.ok !== true || !res.submission || !res.submission.submission_id) {
        throw new Error('서버 저장 완료 확인을 받지 못했습니다. 다시 제출해 주세요.');
      }

      state.pendingSubmissionId = null;
      state.submitting = false;
      closeConfirmModal();
      showReceipt(res);
    } catch (err) {
      var errMsg = (err && err.message) || '제출 중 오류가 발생했습니다.';
      setSubmitStatus('error', '저장이 완료되지 않았습니다: ' + errMsg + ' 입력한 답안은 그대로 유지되니 [다시 제출하기]를 눌러 주세요.');
      showToast(errMsg, 'error');
      els.confirmSubmitBtn.textContent = '다시 제출하기';
    } finally {
      state.submitting = false;
      els.confirmSubmitBtn.disabled = false;
      els.cancelConfirmBtn.disabled = false;
      els.closeConfirmBtn.disabled = false;
    }
  }

  function showReceipt(res) {
    els.examMain.classList.add('hidden');
    els.stickyFooter.classList.add('hidden');
    els.receiptSection.classList.remove('hidden');

    var sub = res.submission || {};
    if (res.preview) {
      els.receiptTitle.textContent = '체험 제출 확인 (서버 미전송)';
      els.receiptSubtitle.textContent = '실제 학생 화면과 동일하게 동작하며, 채점 기록은 저장되지 않았습니다.';
    } else {
      els.receiptTitle.textContent = '답안 제출이 완료되었습니다!';
      els.receiptSubtitle.textContent = '선생님이 결과를 확인할 수 있습니다. 수고했습니다!';
    }

    els.receiptDetails.innerHTML =
      '<div class="receipt-row"><span>학생</span><strong>' + sub.grade + '학년 ' + sub.class_num + '반 ' + sub.student_num + '번</strong></div>' +
      (sub.attempt_num ? '<div class="receipt-row"><span>응시 회차</span><strong>' + sub.attempt_num + '차 응시</strong></div>' : '') +
      '<div class="receipt-row"><span>제출 시각</span><strong>' + escapeHtml(sub.submitted_at || '') + '</strong></div>' +
      (sub.submission_id ? '<div class="receipt-row"><span>접수 번호</span><strong style="font-size:12px;">' + escapeHtml(sub.submission_id) + '</strong></div>' : '');

    if (res.showScoreToStudent && res.grading) {
      var g = res.grading;
      els.receiptScoreBox.classList.remove('hidden');
      els.receiptScoreBox.innerHTML =
        '<div class="receipt-row"><span>점수 (100점 환산)</span><strong>' + g.score100 + '점 (' + g.level + ')</strong></div>' +
        '<div class="receipt-row"><span>문항별 결과</span><strong>' +
        ['q1', 'q2', 'q3', 'q4', 'q5', 'q6']
          .map(function (qk, i) { return (i + 1) + '번:' + g.questions[qk].status; })
          .join(' · ') +
        '</strong></div>';
    } else {
      els.receiptScoreBox.classList.add('hidden');
      els.receiptScoreBox.innerHTML = '';
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetExamInputs() {
    state.answers = {
      q1: { place: '', transport: '' },
      q2: { place: '', transport: '' },
      q3: { place: '', transport: '' },
      q4: ['', '', ''],
      q5: ['', '', '', '', ''],
      q6: ['', '', '', '']
    };
    state.activeStudentId = null;
    els.dialogueList.querySelectorAll('.blank-input').forEach(function (inp) {
      inp.value = '';
      inp._lastValidValue = '';
      inp.classList.remove('is-filled');
    });
    updateDialogueBadges();
    updateMatchingVisuals();
  }

  // =========================================================
  // Initialization
  // =========================================================
  async function init() {
    if (isPreviewMode) {
      els.previewBanner.classList.remove('hidden');
    }

    populateIdentityDropdowns();
    renderMatchingBoard();
    renderPart2();
    initMatchingInteractions();
    updateProgress();

    // Identity events
    els.gradeSelect.addEventListener('change', function () {
      state.grade = Number(els.gradeSelect.value) || 6;
      invalidatePendingSubmissionId();
      updateIdentityPreview();
    });
    els.classSelect.addEventListener('change', function () {
      state.classNum = Number(els.classSelect.value) || 0;
      invalidatePendingSubmissionId();
      updateIdentityPreview();
    });
    els.studentNumSelect.addEventListener('change', function () {
      state.studentNum = Number(els.studentNumSelect.value) || 0;
      invalidatePendingSubmissionId();
      updateIdentityPreview();
    });
    els.unlockClassBtn.addEventListener('click', function () {
      state.classLocked = false;
      els.classSelect.disabled = false;
      els.unlockClassBtn.classList.add('hidden');
      els.classSelect.focus();
    });

    // Submit & Modal events
    els.openSubmitModalBtn.addEventListener('click', openConfirmModal);
    els.closeConfirmBtn.addEventListener('click', closeConfirmModal);
    els.cancelConfirmBtn.addEventListener('click', closeConfirmModal);
    els.confirmSubmitBtn.addEventListener('click', submitAssessment);
    els.retakeBtn.addEventListener('click', function () {
      invalidatePendingSubmissionId();
      els.receiptSection.classList.add('hidden');
      els.examMain.classList.remove('hidden');
      els.stickyFooter.classList.remove('hidden');
      if (isPreviewMode) resetExamInputs();
      drawMatchingLines();
    });
    els.resetPreviewBtn.addEventListener('click', function () {
      resetExamInputs();
      showToast('체험 응답이 초기화되었습니다.', 'success');
    });

    // Load public config from GAS if URL available
    var gasUrl = ApiClient.getGasUrl();
    if (!gasUrl) {
      if (!isPreviewMode) els.noApiBanner.classList.remove('hidden');
      return;
    }

    try {
      var res = await ApiClient.getPublicConfig();
      if (res && res.config) {
        state.config = ExamData.mergeConfig(res.config);
        if (!params.get('grade') && state.config.defaultGrade) {
          state.grade = Number(state.config.defaultGrade);
        }
        populateIdentityDropdowns();
        if (!state.config.examOpen && !isPreviewMode) {
          els.closedBanner.classList.remove('hidden');
          els.openSubmitModalBtn.disabled = true;
          els.openSubmitModalBtn.textContent = '응시 마감됨';
        }
      }
    } catch (err) {
      if (!isPreviewMode) {
        showToast('시험 설정을 불러오지 못했습니다: ' + err.message, 'error');
      }
    }
  }

  init();
})();
