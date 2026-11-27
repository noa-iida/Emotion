/**
 * 感情の動き実験 — Google Apps Script（スプレッドシートに紐づけて使う）
 * シート：configs（実験設定）/ sessions（参加者の基礎情報）/ trials（全試行）/ generated（参加者ごとに推定した動き）
 * デプロイ：ウェブアプリ、実行ユーザー＝自分、アクセス＝全員
 * 管理キー：プロジェクトの設定 → スクリプト プロパティ に ADMIN_KEY を追加
 */
const SHEETS = {
  configs:   ['savedAt', 'id', 'name', 'robot', 'emotions', 'config_json'],
  sessions:  ['timestamp', 'session_id', 'participant', 'gender', 'age', 'config_id', 'condition', 'robot', 'emotion_order', 'user_agent'],
  trials:    ['timestamp', 'session_id', 'participant', 'gender', 'age', 'config_id', 'condition', 'robot', 'emotion', 'block', 'trial', 'phase', 'rating', 'rt_ms', 'params_json'],
  generated: ['timestamp', 'session_id', 'participant', 'gender', 'age', 'config_id', 'condition', 'robot', 'emotion', 'block', 'n_trials', 'mean_rating', 'best_rating', 'predicted', 'r2', 'params_json', 'best_params_json']
};

function doGet(e) {
  const p = e.parameter || {};
  try {
    if (p.action === 'config') return out_(getConfig_(p.id));
    return out_({ ok: true, msg: 'emotion-motion experiment API' });
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad json' }); }
  try {
    switch (b.action) {
      case 'submit':      return out_(submit_(b));
      case 'checkKey':    auth_(b); return out_({ ok: true });
      case 'saveConfig':  auth_(b); return out_(saveConfig_(b.config));
      case 'listConfigs': auth_(b); return out_(listConfigs_());
      case 'query':       auth_(b); return out_(query_(b));
    }
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}

/* ---------- helpers ---------- */
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function auth_(b) {
  const k = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!k) throw new Error('ADMIN_KEY がスクリプト プロパティに設定されていません');
  if (b.key !== k) throw new Error('管理キーが違います');
}
function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(SHEETS[name]); sh.setFrozenRows(1); }
  return sh;
}
/** オブジェクトの配列を追記。知らない列名（パラメータ名など）は見出しに自動で足す */
function append_(name, objs) {
  if (!objs.length) return;
  const sh = sheet_(name);
  let head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].filter(String);
  const extra = [];
  objs.forEach(o => Object.keys(o).forEach(k => { if (head.indexOf(k) < 0 && extra.indexOf(k) < 0) extra.push(k); }));
  if (extra.length) { sh.getRange(1, head.length + 1, 1, extra.length).setValues([extra]); head = head.concat(extra); }
  const rows = objs.map(o => head.map(h => (o[h] === undefined || o[h] === null) ? '' : o[h]));
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, head.length).setValues(rows);
}
function read_(name) {
  const sh = sheet_(name), n = sh.getLastRow();
  if (n < 2) return [];
  const v = sh.getRange(1, 1, n, sh.getLastColumn()).getValues(), h = v[0];
  return v.slice(1).map(r => { const o = {}; h.forEach((k, i) => { if (k) o[k] = r[i] instanceof Date ? r[i].toISOString() : r[i]; }); return o; });
}

/* ---------- actions ---------- */
function getConfig_(id) {
  const rows = read_('configs');
  const hit = id ? rows.filter(r => r.id === id).pop() : rows[rows.length - 1];
  if (!hit) throw new Error(id ? '設定が見つかりません: ' + id : 'まだ実験設定が保存されていません');
  return { ok: true, config: JSON.parse(hit.config_json) };
}
function saveConfig_(c) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    c.id = c.id || ('C' + Date.now().toString(36));
    c.savedAt = new Date().toISOString();
    append_('configs', [{ savedAt: c.savedAt, id: c.id, name: c.name || '', robot: c.robot, emotions: (c.emotions || []).join(' '), config_json: JSON.stringify(c) }]);
    return { ok: true, id: c.id };
  } finally { lock.releaseLock(); }
}
function listConfigs_() {
  return { ok: true, configs: read_('configs').reverse().map(r => ({ id: r.id, savedAt: r.savedAt, name: r.name, config: JSON.parse(r.config_json) })) };
}
function submit_(b) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ts = new Date();
    if (b.kind === 'session') append_('sessions', [Object.assign({ timestamp: ts }, b.session)]);
    if (b.kind === 'block') {
      // 同じブロックの二重送信（再送）を防ぐ
      const dup = read_('generated').some(r => r.session_id === b.generated.session_id && String(r.block) === String(b.generated.block));
      if (dup) return { ok: true, duplicate: true };
      append_('trials', b.trials.map(r => Object.assign({ timestamp: ts }, r)));
      append_('generated', [Object.assign({ timestamp: ts }, b.generated)]);
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function query_(b) {
  if (b.type === 'summary') {
    const m = {};
    read_('generated').forEach(r => { const k = r.robot + '|' + r.emotion; m[k] = (m[k] || 0) + 1; });
    return { ok: true, summary: m, sessions: Math.max(0, sheet_('sessions').getLastRow() - 1) };
  }
  if (b.type !== 'generated' && b.type !== 'trials') throw new Error('bad type');
  const rows = read_(b.type).filter(r => (!b.robot || r.robot === b.robot) && (!b.emotion || r.emotion === b.emotion))
    .map(r => ({ session_id: r.session_id, participant: r.participant, gender: r.gender, age: r.age, condition: r.condition, robot: r.robot, emotion: r.emotion,
                 block: r.block, trial: r.trial, phase: r.phase, rating: r.rating, rt_ms: r.rt_ms, n_trials: r.n_trials, mean_rating: r.mean_rating,
                 best_rating: r.best_rating, predicted: r.predicted, r2: r.r2, params_json: r.params_json, best_params_json: r.best_params_json, timestamp: r.timestamp }));
  return { ok: true, rows: rows };
}
