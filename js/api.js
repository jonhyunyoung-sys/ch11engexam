(function (global) {
  'use strict';

  var STORAGE_GAS_URL_KEY = 'lesson11_gas_url';

  function getUrlParam(name) {
    try {
      var params = new URLSearchParams(global.location.search);
      return params.get(name) || '';
    } catch (_) {
      return '';
    }
  }

  function getGasUrl() {
    var fromQuery = getUrlParam('api').trim();
    if (fromQuery) return fromQuery;
    try {
      var fromStorage = (global.localStorage.getItem(STORAGE_GAS_URL_KEY) || '').trim();
      if (fromStorage) return fromStorage;
    } catch (_) {
      // ignore storage access issues
    }
    var cfg = global.APP_CONFIG || {};
    return String(cfg.DEFAULT_GAS_URL || '').trim();
  }

  function setGasUrl(url) {
    var clean = String(url || '').trim();
    try {
      if (clean) {
        global.localStorage.setItem(STORAGE_GAS_URL_KEY, clean);
      } else {
        global.localStorage.removeItem(STORAGE_GAS_URL_KEY);
      }
    } catch (_) {
      // ignore
    }
    return clean;
  }

  function buildGetUrl(baseUrl, params) {
    var sep = baseUrl.indexOf('?') === -1 ? '?' : '&';
    var qs = Object.keys(params)
      .map(function (k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
      })
      .join('&');
    return baseUrl + sep + qs;
  }

  async function requestGet(params, overrideUrl) {
    var baseUrl = String(overrideUrl || getGasUrl()).trim();
    if (!baseUrl) {
      throw new Error('Google Apps Script 웹앱 URL이 설정되지 않았습니다.');
    }
    var url = buildGetUrl(baseUrl, params);
    var res = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      redirect: 'follow'
    });
    if (!res.ok) {
      throw new Error('서버 응답 오류 (HTTP ' + res.status + ')');
    }
    var data = await res.json();
    if (!data || data.ok === false) {
      var err = new Error((data && data.message) || '요청 처리에 실패했습니다.');
      err.code = data && data.code;
      throw err;
    }
    return data;
  }

  async function requestPost(body, overrideUrl, timeoutMs) {
    var baseUrl = String(overrideUrl || getGasUrl()).trim();
    if (!baseUrl) {
      throw new Error('Google Apps Script 웹앱 URL이 설정되지 않았습니다.');
    }
    var limitMs = Number(timeoutMs) > 0 ? Number(timeoutMs) : 35000;
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timerId = controller
      ? setTimeout(function () {
          controller.abort();
        }, limitMs)
      : null;

    try {
      // IMPORTANT: text/plain avoids CORS preflight (OPTIONS) rejected by Google Apps Script
      var res = await fetch(baseUrl, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-store',
        redirect: 'follow',
        signal: controller ? controller.signal : undefined,
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        var httpErr = new Error('서버 응답 오류 (HTTP ' + res.status + ')');
        httpErr.status = res.status;
        throw httpErr;
      }
      var data = await res.json();
      if (!data || data.ok === false) {
        var err = new Error((data && data.message) || '요청 처리에 실패했습니다.');
        err.code = data && data.code;
        err.retryable = Boolean(data && data.retryable);
        throw err;
      }
      return data;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        var timeoutErr = new Error('서버 응답 시간이 초과되었습니다.');
        timeoutErr.name = 'AbortError';
        timeoutErr.retryable = true;
        throw timeoutErr;
      }
      throw err;
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }

  function isRetryableSubmitError(err) {
    if (!err) return false;
    var nonRetryCodes = ['EXAM_CLOSED', 'ALREADY_SUBMITTED', 'INVALID_INPUT', 'UNAUTHORIZED'];
    if (err.code && nonRetryCodes.indexOf(err.code) !== -1) return false;
    if (err.code === 'LOCK_BUSY' || err.retryable === true) return true;
    if (err.name === 'AbortError' || err.name === 'TypeError') return true;
    if (err.status === 429 || (err.status >= 500 && err.status < 600)) return true;
    var msg = String(err.message || '');
    if (msg.indexOf('잠금 시간초과') !== -1 || msg.indexOf('Lock') !== -1 || msg.indexOf('Failed to fetch') !== -1) {
      return true;
    }
    return false;
  }

  function sleepMs(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  async function submitExamWithRetry(payload, overrideUrl, options) {
    var opts = options || {};
    var maxAttempts = Math.max(1, Number(opts.maxAttempts) || 4);
    var baseDelayMs = Number(opts.baseDelayMs) > 0 ? Number(opts.baseDelayMs) : 600;
    var maxDelayMs = Number(opts.maxDelayMs) > 0 ? Number(opts.maxDelayMs) : 5000;
    var initialJitterMs = opts.initialJitterMs !== undefined ? Number(opts.initialJitterMs) : 250;
    var timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : 35000;
    var onStatus = typeof opts.onStatus === 'function' ? opts.onStatus : function () {};

    if (initialJitterMs > 0) {
      await sleepMs(Math.floor(Math.random() * initialJitterMs));
    }

    var lastErr = null;
    for (var attempt = 1; attempt <= maxAttempts; attempt += 1) {
      onStatus({ phase: 'sending', attempt: attempt, maxAttempts: maxAttempts });
      try {
        var res = await requestPost({ action: 'submitExam', payload: payload }, overrideUrl, timeoutMs);
        if (!res || res.ok !== true || !res.submission || !res.submission.submission_id) {
          var badRes = new Error('서버 저장 확인 정보를 받지 못했습니다.');
          badRes.retryable = true;
          throw badRes;
        }
        return res;
      } catch (err) {
        lastErr = err;
        if (attempt >= maxAttempts || !isRetryableSubmitError(err)) {
          throw err;
        }
        var exp = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt - 1));
        var jitter = Math.floor(Math.random() * Math.max(400, baseDelayMs * 2));
        var waitMs = exp + jitter;
        onStatus({
          phase: 'retrying',
          attempt: attempt,
          nextAttempt: attempt + 1,
          maxAttempts: maxAttempts,
          waitMs: waitMs,
          error: err
        });
        await sleepMs(waitMs);
      }
    }
    throw lastErr || new Error('제출에 실패했습니다.');
  }

  global.ApiClient = {
    getGasUrl: getGasUrl,
    setGasUrl: setGasUrl,
    healthCheck: function (overrideUrl) {
      return requestGet({ action: 'health' }, overrideUrl);
    },
    getPublicConfig: function (overrideUrl) {
      return requestGet({ action: 'publicConfig' }, overrideUrl);
    },
    submitExam: function (payload, overrideUrl, options) {
      return submitExamWithRetry(payload, overrideUrl, options);
    },
    isRetryableSubmitError: isRetryableSubmitError,
    verifyPin: function (pin, overrideUrl) {
      return requestPost({ action: 'verifyPin', pin: pin }, overrideUrl);
    },
    getTeacherData: function (pin, overrideUrl) {
      return requestPost({ action: 'getTeacherData', pin: pin }, overrideUrl);
    },
    saveConfig: function (pin, config, regradeExisting, overrideUrl) {
      return requestPost(
        { action: 'saveConfig', pin: pin, config: config, regradeExisting: Boolean(regradeExisting) },
        overrideUrl
      );
    },
    regradeAll: function (pin, overrideUrl) {
      return requestPost({ action: 'regradeAll', pin: pin }, overrideUrl);
    },
    saveBlankDecision: function (pin, submissionId, blankKey, decision, overrideUrl) {
      return requestPost(
        {
          action: 'saveBlankDecision',
          pin: pin,
          submissionId: submissionId,
          blankKey: blankKey,
          decision: decision
        },
        overrideUrl
      );
    },
    updateOverride: function (pin, submissionId, overrideScore, teacherNote, overrideUrl) {
      return requestPost(
        {
          action: 'updateOverride',
          pin: pin,
          submissionId: submissionId,
          overrideScore: overrideScore,
          teacherNote: teacherNote
        },
        overrideUrl
      );
    },
    deleteSubmission: function (pin, submissionId, overrideUrl) {
      return requestPost(
        {
          action: 'deleteSubmission',
          pin: pin,
          submissionId: submissionId
        },
        overrideUrl
      );
    },
    changePin: function (currentPin, newPin, overrideUrl) {
      return requestPost(
        {
          action: 'changePin',
          pin: currentPin,
          newPin: newPin
        },
        overrideUrl
      );
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
