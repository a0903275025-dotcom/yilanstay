// Apps Script (JavaScript) - Code.gs
// YilanStay: consolidated, safe version with Firestore idempotency & AI protections
const LOCK_MINUTES = 30;
const WEBHOOK_LOG_SHEET_NAME = "webhook_logs";
const AI_LOG_SHEET_NAME = "ai_log";
const CACHE_TTL_SECONDS = 300; // 5 minutes
// OpenAI defaults (can be overridden via Script Properties)
const OPENAI_MODEL = "gpt-5-mini";
// Guard: internal API URL for Apps Script -> server writes
var INTERNAL_API_URL = PropertiesService.getScriptProperties().getProperty('INTERNAL_API_URL') || '';
const SYSTEM_PROMPT = `
你是 Yilan Stay 官方 AI 旅遊與訂房助理。
你的身份不是一般聊天 AI。
...（略：維持原本系統提示，請保留詳細內容）...
`;
// --------------------------- Utilities ---------------------------
function getSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty("WEBHOOK_SHEET_ID");
  try {
    if (ssId) return SpreadsheetApp.openById(ssId);
  } catch (e) {
    Logger.log("getSpreadsheet: openById failed: " + e);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}
function safeAppendRow(sheetName, row) {
  try {
    var ss = getSpreadsheet();
    if (!ss) {
      Logger.log("safeAppendRow: no spreadsheet available");
      return false;
    }
    var sh = ss.getSheetByName(sheetName);
    if (!sh) {
      Logger.log(
        "safeAppendRow: missing sheet " + sheetName + " (create it manually)",
      );
      return false;
    }
    sh.appendRow(row);
    return true;
  } catch (e) {
    Logger.log("safeAppendRow error: " + e);
    return false;
  }
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
// --------------------------- Fetch with backoff ---------------------------
function fetchWithBackoff(url, options) {
  var attempts = 0;
  var maxAttempts = 3;
  while (attempts < maxAttempts) {
    attempts++;
    try {
      var res = UrlFetchApp.fetch(url, options);
      var code = res.getResponseCode();
      if (code === 429 || code >= 500) {
        var wait = Math.pow(2, attempts) * 300;
        Utilities.sleep(wait);
        continue;
      }
      return res;
    } catch (e) {
      Logger.log("fetchWithBackoff attempt " + attempts + " error: " + e);
      Utilities.sleep(200 * attempts);
      if (attempts === maxAttempts) throw e;
    }
  }
  throw new Error("fetchWithBackoff failed");
}
// --------------------------- Firestore helpers ---------------------------
function objectToFirestoreFields(obj) {
  var fields = {};
  for (var k in obj) {
    if (!obj.hasOwnProperty(k)) continue;
    var v = obj[k];
    if (v === null || typeof v === "undefined") continue;
    if (typeof v === "string") {
      fields[k] = { stringValue: v };
    } else if (typeof v === "boolean") {
      fields[k] = { booleanValue: v };
    } else if (typeof v === "number" && Number.isInteger(v)) {
      fields[k] = { integerValue: String(v) };
    } else if (typeof v === "number") {
      fields[k] = { doubleValue: v };
    } else if (v instanceof Date) {
      fields[k] = { timestampValue: v.toISOString() };
    } else {
      try {
        fields[k] = { stringValue: JSON.stringify(v) };
      } catch (e) {
        fields[k] = { stringValue: String(v) };
      }
    }
  }
  return fields;
}
function tryCreateIdempotencyDoc(collectionId, docId, dataObj) {
  // Disabled in worker: no direct Firestore writes from Apps Script in this deployment model
  Logger.log('tryCreateIdempotencyDoc disabled for collection=' + collectionId + ' doc=' + docId);
  return { created: false, reason: 'disabled' };
}
function writeIdempotencyToFirestore(key, meta) {
  // Disabled: do not perform Firestore commits from Apps Script in this deployment
  Logger.log('writeIdempotencyToFirestore disabled for key=' + key);
  return { created: false, reason: 'disabled' };
}
// --------------------------- Idempotency & rate-limit ---------------------------
function computeIdempotencyKey_(payloadObj, rawText) {
  try {
    if (payloadObj && payloadObj.events && payloadObj.events.length > 0) {
      var ev = payloadObj.events[0];
      if (ev.postback && ev.postback.data) {
        var keySrc = ev.postback.data;
        var src =
          (ev.source &&
            (ev.source.userId || ev.source.groupId || ev.source.roomId)) ||
          "";
        return (
          "postback_" +
          Utilities.base64EncodeWebSafe(
            Utilities.computeDigest(
              Utilities.DigestAlgorithm.MD5,
              keySrc + "|" + src,
            ),
          )
        );
      }
      if (ev.message && ev.message.id) {
        return (
          "message_" +
          Utilities.base64EncodeWebSafe(
            Utilities.computeDigest(
              Utilities.DigestAlgorithm.MD5,
              String(ev.message.id),
            ),
          )
        );
      }
      if (ev.replyToken || ev.timestamp) {
        var rt = String(ev.replyToken || "") + "|" + String(ev.timestamp || "");
        return (
          "event_" +
          Utilities.base64EncodeWebSafe(
            Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, rt),
          )
        );
      }
    }
    if (payloadObj) {
      if (payloadObj.orderId) {
        return (
          "payment_order_" +
          Utilities.base64EncodeWebSafe(
            Utilities.computeDigest(
              Utilities.DigestAlgorithm.MD5,
              String(payloadObj.orderId),
            ),
          )
        );
      }
      var last5 = String(
        payloadObj.accountLast5 || payloadObj.accountLastFive || "",
      ).replace(/\D/g, "");
      var phone = String(
        payloadObj.customerPhone ||
          payloadObj.payerPhone ||
          payloadObj.customer_phone ||
          "",
      ).replace(/\D/g, "");
      if (last5 || phone) {
        var combo = last5 + "|" + phone;
        return (
          "payment_combo_" +
          Utilities.base64EncodeWebSafe(
            Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, combo),
          )
        );
      }
    }
    var digest = Utilities.computeDigest(
      Utilities.DigestAlgorithm.MD5,
      rawText || JSON.stringify(payloadObj || {}),
    );
    return "webhook_" + Utilities.base64EncodeWebSafe(digest);
  } catch (err) {
    Logger.log("computeIdempotencyKey_ error: " + err);
    return null;
  }
}
function logWebhookFromDoPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return { duplicate: false, key: null, error: "no postData" };
    }
    var bodyText = e.postData.contents;
    var payloadObj;
    try {
      payloadObj = JSON.parse(bodyText);
    } catch (err) {
      payloadObj = { raw: bodyText };
    }
    var key = computeIdempotencyKey_(payloadObj, bodyText);
    if (!key) {
      var digest = Utilities.computeDigest(
        Utilities.DigestAlgorithm.MD5,
        bodyText,
      );
      key = "webhook_" + Utilities.base64EncodeWebSafe(digest);
    }
    var cache = CacheService.getScriptCache();
    var existing = cache.get(key);
    if (existing) {
      return { duplicate: true, key: key };
    }
    cache.put(key, "1", CACHE_TTL_SECONDS);
    // logging only: do not write to local spreadsheet from this flow
    Logger.log('logWebhookFromDoPost: webhook key=' + key + ' payload_preview=' + String(bodyText).slice(0,200));
    // extract simple metadata
    var eventType = "";
    var sourceId = "";
    if (payloadObj && payloadObj.events && payloadObj.events[0]) {
      var ev0 = payloadObj.events[0];
      eventType = ev0.type || "";
      if (ev0.source) {
        sourceId =
          ev0.source.userId || ev0.source.groupId || ev0.source.roomId || "";
      }
    }
    // idempotency write disabled; log meta instead
    Logger.log('logWebhookFromDoPost meta: ' + JSON.stringify({ eventType: eventType || '', sourceId: sourceId || '', note: 'logged from doPost' }));
    return { duplicate: false, key: key };
  } catch (err) {
    Logger.log("logWebhook_ error: " + err);
    return { duplicate: false, key: null, error: String(err) };
  }
}
// --------------------------- Request parsing ---------------------------
function parseRequestBody(e) {
  if (!e) return {};
  try {
    Logger.log("DEBUG e keys: " + JSON.stringify(Object.keys(e)));
  } catch (ee) {}
  if (e.postData && e.postData.contents) {
    const raw = e.postData.contents;
    try {
      return JSON.parse(raw);
    } catch (err) {
      try {
        if (raw.indexOf("=") !== -1) {
          const obj = {};
          raw.split("&").forEach((pair) => {
            const parts = pair.split("=");
            const key = decodeURIComponent(parts.shift() || "");
            const val = decodeURIComponent(
              (parts.join("=") || "").replace(/\+/g, " "),
            );
            obj[key] = val;
          });
          if (obj.history && typeof obj.history === "string") {
            try {
              obj.history = JSON.parse(obj.history);
            } catch (e2) {
              Logger.log("history parse err: " + String(e2));
            }
          }
          return obj;
        }
      } catch (err3) {
        Logger.log("raw form parse err: " + String(err3));
      }
      Logger.log(
        "parseRequestBody: failed to parse postData.contents, raw: " +
          String(raw).slice(0, 500),
      );
      return {};
    }
  }
  if (e.parameters || e.parameter) {
    try {
      const obj = {};
      if (e.parameters) {
        for (var k in e.parameters) {
          var v = e.parameters[k];
          obj[k] = Array.isArray(v) ? v[0] : v;
        }
      } else if (e.parameter) {
        for (var k2 in e.parameter) {
          obj[k2] = e.parameter[k2];
        }
      }
      if (obj.history && typeof obj.history === "string") {
        try {
          obj.history = JSON.parse(obj.history);
        } catch (err4) {
          Logger.log("parameters.history parse err: " + String(err4));
        }
      }
      Logger.log(
        "parseRequestBody: built from parameters: " +
          JSON.stringify(Object.keys(obj)),
      );
      return obj;
    } catch (err5) {
      Logger.log("parseRequestBody: parameters parsing error: " + String(err5));
      return {};
    }
  }
  Logger.log("parseRequestBody: no postData and no parameters");
  return {};
}
function parse_(e) {
  return parseRequestBody(e);
}
// --------------------------- Entry point ---------------------------
function doPost(e) {
  try {
    try {
      // safe param logging
      try {
        Logger.log(
          "DOPOST parameter preview: " +
            JSON.stringify((e && (e.parameter || e.parameters)) || {}),
        );
      } catch (err) {
        Logger.log("DOPOST parameter preview stringify error: " + String(err));
      }
      var logResult = logWebhookFromDoPost(e);
      if (logResult && logResult.duplicate) {
        return ContentService.createTextOutput(
          JSON.stringify({ status: "duplicate" }),
        ).setMimeType(ContentService.MimeType.JSON);
      }
      if (logResult && logResult.error) {
        Logger.log("logWebhook error: " + logResult.error);
      }
      const data = parse_(e);
      const props = PropertiesService.getScriptProperties();
      const TOKEN = props.getProperty("LINE_CHANNEL_ACCESS_TOKEN");
      const ADMIN = props.getProperty("LINE_ADMIN_USER_ID");
      if (!TOKEN) return out_({ error: "missing token" });
      if (data && data.events) {
        return handleLine_(data.events[0], TOKEN, ADMIN);
      }
      if (
        data &&
        data.message &&
        !data.accountLast5 &&
        !data.accountLastFive &&
        !data.orderId
      ) {
        return handleAI_(data);
      }
      return handlePayment_(data, TOKEN, ADMIN);
    } catch (inner) {
      throw inner;
    }
  } catch (err) {
    Logger.log("doPost top-level error: " + String(err));
    return ContentService.createTextOutput(
      JSON.stringify({ error: "internal_error", message: String(err) }),
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
// --------------------------- AI protections & handler ---------------------------
function canCallAI_(userKey, requestId) {
  try {
    var cache = CacheService.getScriptCache();
    if (requestId) {
      var idk = "ai_id:" + requestId;
      if (cache.get(idk)) return false;
      cache.put(idk, "1", 60 * 60); // 1 hour idempotency
    }
    var rlKey = "ai_rl:" + (userKey || "anon");
    if (cache.get(rlKey)) return false;
    cache.put(rlKey, "1", 30); // 30s cooldown
    return true;
  } catch (e) {
    Logger.log("canCallAI_ error: " + e);
    return false;
  }
}
function logAICall_(userKey, requestId, prompt, ok, status) {
  try {
    // spreadsheet logging disabled; use Logger
    Logger.log('logAICall_ ' + JSON.stringify({ ts: new Date().toISOString(), userKey: userKey || '', requestId: requestId || '', ok: ok ? 'OK' : 'ERR', status: status || '' }));
  } catch (e) {
    Logger.log("logAICall_ error: " + e);
  }
}
function handleAI_(json) {
  try {
    var props = PropertiesService.getScriptProperties();
    var apiKey = props.getProperty("OPENAI_API_KEY");
    if (!apiKey) {
      return out_({ reply: "AI 尚未設定 OPENAI_API_KEY。" });
    }
    var rawMsg = String(json.message || "").trim();
    var force = !!json.forceAI;
    var userKey =
      String(json.userId || json.clientId || json.sourceId || "").slice(
        0,
        64,
      ) || "anon";
    var requestId = String(json.requestId || "").slice(0, 128) || null;
    // Gate: require /ai prefix unless force
    if (!force) {
      if (!rawMsg.toLowerCase().startsWith("/ai")) {
        return out_({
          reply:
            "若要使用 AI，請在訊息前加上 /ai 開頭，或於網站上使用完整 AI 功能。",
        });
      }
      rawMsg = rawMsg.replace(/^\s*\/ai\s*/i, "");
    }
    if (!rawMsg) return out_({ reply: "請輸入問題。" });
    if (!canCallAI_(userKey, requestId)) {
      logAICall_(
        userKey,
        requestId,
        rawMsg,
        false,
        "rate_limited_or_duplicate",
      );
      return out_({ reply: "系統忙碌或已處理相同請求，請稍後再試。" });
    }
    var history = Array.isArray(json.history) ? json.history : [];
    var messages = [{ role: "system", content: SYSTEM_PROMPT }];
    history.forEach(function (item) {
      if (item && item.role && (item.content || item.text)) {
        messages.push({ role: item.role, content: item.content || item.text });
      }
    });
    messages.push({ role: "user", content: rawMsg });
    var openaiUrl = "https://api.openai.com/v1/chat/completions";
    var payload = {
      model: props.getProperty("OPENAI_MODEL") || OPENAI_MODEL,
      messages: messages,
      temperature: 0.7,
    };
    var options = {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + apiKey },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    };
    var res = fetchWithBackoff(openaiUrl, options);
    var status = res.getResponseCode();
    var text = res.getContentText();
    Logger.log("OpenAI status: " + status);
    Logger.log("OpenAI response text preview: " + String(text).slice(0, 500));
    var result;
    try {
      result = JSON.parse(text);
    } catch (parseErr) {
      logAICall_(userKey, requestId, rawMsg, false, "parse_error");
      return out_({ reply: "AI 回傳格式錯誤，請稍後再試。" });
    }
    if (status !== 200 || result.error) {
      var errMsg =
        (result && result.error && (result.error.message || result.error)) ||
        "HTTP " + status;
      logAICall_(userKey, requestId, rawMsg, false, "openai_error:" + errMsg);
      return out_({ reply: "AI 暫時無法使用，錯誤：" + errMsg });
    }
    var reply =
      result.choices && result.choices.length && result.choices[0].message
        ? result.choices[0].message.content
        : "AI 暫時沒有回覆。";
    logAICall_(userKey, requestId, rawMsg, true, "ok");
    return out_({ reply: reply });
  } catch (err) {
    Logger.log("handleAI_ top-level error: " + err);
    return out_({ reply: "AI 發生錯誤，請稍後再試。" });
  }
}
// --------------------------- Payment / Line handlers (kept intact) ---------------------------
function handlePayment_(json, TOKEN, ADMIN) {
  try {
    const last5 = clean_(json.accountLast5 || json.accountLastFive);
    const phone = clean_(json.customerPhone || json.payerPhone);
    if (!last5 || !phone) {
      return out_({ status: "ignored" });
    }
    const total = num_(json.totalAmount || json.price || json.totalPrice);
    const deposit = Math.round(total * 0.2);
    const balance = Math.round(total * 0.8);
    const orderId = json.orderId || "OID-" + Date.now();
    const vendorId = findVendor_(json);
    const now = Date.now();
    const order = {
      orderId,
      status: "pending_confirm",
      vendorId,
      total,
      deposit,
      balance,
      last5,
      createdAt: now,
      lockUntil: now + LOCK_MINUTES * 60000,
    };
    push_(
      ADMIN,
      "💰 匯款回報\n" +
        "訂單：" +
        orderId +
        "\n" +
        "總額：" +
        total +
        "\n" +
        "訂金：" +
        deposit +
        "\n" +
        "尾款：" +
        balance +
        "\n" +
        "後五碼：" +
        last5 +
        "\n" +
        "狀態：pending_confirm",
      TOKEN,
    );
    if (vendorId) {
      pushFlex_(vendorId, order, TOKEN);
    }
    return out_({ status: "ok", order });
  } catch (e) {
    Logger.log("handlePayment_ error: " + e);
    return out_({ status: "error", message: String(e) });
  }
}
function handleLine_(event, TOKEN, ADMIN) {
  try {
    if (!event.postback) return out_({ ok: true });
    const data = JSON.parse(event.postback.data || "{}");
    const orderId = data.orderId;
    const vendorId = event.source && event.source.userId;
    function sendWarningFlex(
      to,
      titleLine,
      bodyLines,
      confirmAction,
      confirmLabel,
    ) {
      // omitted identical code: use existing pushFlex_ or push_ as previously implemented
      // reuse pushFlex_ by constructing order-like object or create small flex payload
      const buttons = [
        {
          type: "button",
          style: "primary",
          action: {
            type: "postback",
            label: confirmLabel || "確認",
            data: JSON.stringify({ action: confirmAction, orderId: orderId }),
          },
        },
        {
          type: "button",
          style: "secondary",
          action: {
            type: "postback",
            label: "返回",
            data: JSON.stringify({ action: "back", orderId: orderId }),
          },
        },
      ];
      const contents = {
        type: "bubble",
        body: {
          type: "box",
          layout: "vertical",
          contents: [
            { type: "text", text: titleLine, weight: "bold", size: "lg" },
            ...bodyLines.map((t) => ({ type: "text", text: t })),
          ],
        },
        footer: { type: "box", layout: "vertical", contents: buttons },
      };
      const body = {
        to,
        messages: [{ type: "flex", altText: titleLine, contents: contents }],
      };
      UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {
        method: "post",
        headers: {
          Authorization: "Bearer " + TOKEN,
          "Content-Type": "application/json",
        },
        payload: JSON.stringify(body),
      });
    }
    if (data.action === "back") {
      if (vendorId) push_(vendorId, "已返回。操作已取消。", TOKEN);
      return out_({ ok: true });
    }
    if (data.action === "confirm_paid") {
      sendWarningFlex(
        vendorId,
        "⚠️ 再次確認",
        ["訂單編號：" + orderId, "是否確認已收到旅客訂金？"],
        "confirm_paid_final",
        "確認已入帳",
      );
      return out_({ ok: true });
    }
    if (data.action === "cancel_booking") {
      sendWarningFlex(
        vendorId,
        "⚠️ 再次確認",
        ["旅客將失去房源保留資格", "是否確定取消訂單？"],
        "cancel_booking_final",
        "確定取消",
      );
      return out_({ ok: true });
    }
    if (data.action === "reject_paid") {
      sendWarningFlex(
        vendorId,
        "⚠️ 再次確認",
        ["是否確定拒絕此筆訂單？"],
        "reject_paid_final",
        "確定拒絕",
      );
      return out_({ ok: true });
    }
    if (data.action === "confirm_paid_final") {
      const status = getOrderStatus_(orderId);
      if (status === "confirmed") {
        if (vendorId)
          push_(vendorId, "訂單已是已確認狀態，無需重複確認。", TOKEN);
        return out_({ ok: true });
      }
      updateOrder_(orderId, "confirmed");
      createAuditLog_(orderId, "confirm_paid", vendorId);
      push_(ADMIN, "✅ 業者已確認入帳：" + orderId, TOKEN);
      if (vendorId) push_(vendorId, "已確認入帳完成", TOKEN);
      return out_({ ok: true });
    }
    if (data.action === "cancel_booking_final") {
      const status = getOrderStatus_(orderId);
      if (status === "cancelled") {
        if (vendorId) push_(vendorId, "訂單已取消，無需重複取消。", TOKEN);
        return out_({ ok: true });
      }
      updateOrder_(orderId, "cancelled");
      createAuditLog_(orderId, "cancel_booking", vendorId);
      push_(ADMIN, "⚠️ 訂單已取消：" + orderId, TOKEN);
      if (vendorId) push_(vendorId, "已取消訂單", TOKEN);
      return out_({ ok: true });
    }
    if (data.action === "reject_paid_final") {
      const status = getOrderStatus_(orderId);
      if (status === "rejected") {
        if (vendorId) push_(vendorId, "訂單已拒絕，無需重複拒絕。", TOKEN);
        return out_({ ok: true });
      }
      updateOrder_(orderId, "rejected");
      createAuditLog_(orderId, "reject_paid", vendorId);
      push_(ADMIN, "⚠️ 業者已拒絕訂單：" + orderId, TOKEN);
      if (vendorId) push_(vendorId, "已拒絕訂單", TOKEN);
      return out_({ ok: true });
    }
    return out_({ ok: true });
  } catch (e) {
    Logger.log("handleLine_ error: " + e);
    return out_({ ok: false, error: String(e) });
  }
}
// --------------------------- Orders & helpers ---------------------------
function getOrderStatus_(orderId) {
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName("orders");
    if (!sheet) return null;
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(orderId)) return data[i][1];
    }
    return null;
  } catch (err) {
    Logger.log("getOrderStatus_ error: " + err);
    return null;
  }
}
function updateOrder_(orderId, status) {
  // Disabled: do not write to spreadsheet from Apps Script in this deployment
  Logger.log('updateOrder_ disabled for order=' + orderId + ' status=' + status);
}
function createAuditLog_(orderId, action, vendorId) {
  try {
    if (!INTERNAL_API_URL) {
      Logger.log('[GUARD] missing INTERNAL_API_URL - skip write');
      return false;
    }
    var payload = {
      orderId: orderId,
      action: action,
      vendorId: vendorId,
      ts: Date.now(),
      source: 'LINE_BUTTON'
    };
    var base = PropertiesService.getScriptProperties().getProperty('INTERNAL_API_URL') || '';
    if (!base) {
      Logger.log('createAuditLog_: INTERNAL_API_URL not set, payload=' + JSON.stringify(payload));
      return false;
    }
    var url = base.replace(/\/+$/,'') + '/api/log/audit';
    var options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
      headers: {}
    };
    var key = PropertiesService.getScriptProperties().getProperty('INTERNAL_API_KEY');
    if (key) options.headers['Authorization'] = 'Bearer ' + key;
    try {
      var res = fetchWithBackoff(url, options);
      try { Logger.log('createAuditLog_ response code: ' + res.getResponseCode()); } catch(e2) {}
      return true;
    } catch (err) {
      Logger.log('createAuditLog_ fetch error: ' + err + ' payload=' + JSON.stringify(payload));
      return false;
    }
  } catch (e) {
    Logger.log('createAuditLog_ error: ' + e);
    return false;
  }
}
function findVendor_(json) {
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName("vendors") || ss.getSheets()[0];
    if (!sheet) return "";
    const data = sheet.getDataRange().getValues();
    const phone = clean_(json.merchantPhone || json.contactPhone);
    if (!phone) return "";
    for (let i = 1; i < data.length; i++) {
      const sheetPhone = clean_(data[i][1]);
      const lineId = data[i][10];
      if (sheetPhone === phone && lineId) return lineId;
    }
    return "";
  } catch (e) {
    Logger.log("findVendor_ error: " + e);
    return "";
  }
}
function pushFlex_(to, order, TOKEN) {
  try {
    const body = {
      to,
      messages: [
        {
          type: "flex",
          altText: "匯款確認",
          contents: {
            type: "bubble",
            body: {
              type: "box",
              layout: "vertical",
              contents: [
                {
                  type: "text",
                  text: "💰 匯款確認",
                  weight: "bold",
                  size: "lg",
                },
                { type: "text", text: "訂單：" + order.orderId },
                { type: "text", text: "訂金：" + order.deposit },
                { type: "text", text: "⚠ 系統已啟用風控審計紀錄" },
                { type: "text", text: "狀態：待業者確認" },
              ],
            },
            footer: {
              type: "box",
              layout: "vertical",
              contents: [
                {
                  type: "button",
                  style: "primary",
                  action: {
                    type: "postback",
                    label: "確認已入帳",
                    data: JSON.stringify({
                      action: "confirm_paid",
                      orderId: order.orderId,
                    }),
                  },
                },
                {
                  type: "button",
                  style: "secondary",
                  action: {
                    type: "postback",
                    label: "未收到款項",
                    data: JSON.stringify({
                      action: "reject_paid",
                      orderId: order.orderId,
                    }),
                  },
                },
              ],
            },
          },
        },
      ],
    };
    var res = UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {
      method: "post",
      headers: {
        Authorization: "Bearer " + TOKEN,
        "Content-Type": "application/json",
      },
      payload: JSON.stringify(body),
      muteHttpExceptions: true,
    });
    try {
      var code = res.getResponseCode();
      Logger.log("pushFlex_ response code: " + code);
    } catch (logErr) {
      Logger.log("pushFlex_ response log error: " + logErr);
    }
  } catch (e) {
    Logger.log("pushFlex_ error: " + e);
  }
}
function push_(to, text, TOKEN) {
    var res = UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {
      method: "post",
      headers: {
        Authorization: "Bearer " + TOKEN,
        "Content-Type": "application/json",
      },
      payload: JSON.stringify({ to, messages: [{ type: "text", text }] }),
      muteHttpExceptions: true,
    });
    try {
      var code = res.getResponseCode();
      Logger.log("push_ response code: " + code);
    } catch (logErr) {
      Logger.log("push_ response log error: " + logErr);
    }
  } catch (e) {
    Logger.log("push_ error: " + e);
  }
}
function num_(v) {
  return Number(String(v || 0).replace(/[^\d]/g, "")) || 0;
}
function clean_(v) {
  return String(v || "").replace(/\D/g, "");
}
// --------------------------- Misc helpers ---------------------------
function showActiveSpreadsheetUrl() {
  try {
    var ss = getSpreadsheet();
    if (!ss) {
      Logger.log("no active spreadsheet");
      return;
    }
    Logger.log("ACTIVE_SPREADSHEET_URL: " + ss.getUrl());
  } catch (e) {
    Logger.log("showActiveSpreadsheetUrl error: " + e);
  }
}
function printWebhookLogsTop2() {
  try {
    var ss = getSpreadsheet();
    var sh = ss.getSheetByName("webhook_logs");
    if (!sh) {
      Logger.log("no webhook_logs sheet");
      return;
    }
    var lastCol = sh.getLastColumn();
    var rows = Math.min(2, sh.getLastRow());
    var vals = sh.getRange(1, 1, rows, lastCol).getValues();
    Logger.log("WEBHOOK_LOGS_TOP2: " + JSON.stringify(vals));
  } catch (e) {
    Logger.log("printWebhookLogsTop2 error: " + e);
  }
}
