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

  async function requestPost(body, overrideUrl) {
    var baseUrl = String(overrideUrl || getGasUrl()).trim();
    if (!baseUrl) {
      throw new Error('Google Apps Script 웹앱 URL이 설정되지 않았습니다.');
    }
    // IMPORTANT: text/plain avoids CORS preflight (OPTIONS) rejected by Google Apps Script
    var res = await fetch(baseUrl, {
      method: 'POST',
      mode: 'cors',
      cache: 'no-store',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(body)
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

  global.ApiClient = {
    getGasUrl: getGasUrl,
    setGasUrl: setGasUrl,
    healthCheck: function (overrideUrl) {
      return requestGet({ action: 'health' }, overrideUrl);
    },
    getPublicConfig: function (overrideUrl) {
      return requestGet({ action: 'publicConfig' }, overrideUrl);
    },
    submitExam: function (payload, overrideUrl) {
      return requestPost({ action: 'submitExam', payload: payload }, overrideUrl);
    },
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
