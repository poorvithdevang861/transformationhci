/**
 * Transformation Lab - Google Drive storage backend (Google Apps Script web app)
 *
 * Everything is stored in ONE Drive folder owned by the account that deploys this script:
 *   TransformationLab/
 *     index.json                 light summary of every session (fast admin list)
 *     problem_sets.json, study_config.json
 *     sessions/
 *       session_<pid>.json       full session incl. raw gaze samples
 *       results_<pid>.txt        human-readable results (open straight from Drive)
 *
 * Script Properties to set (Project Settings -> Script properties):
 *   ADMIN_PASSWORD   required. Admin login password.
 *   ADMIN_USER       optional, default "Admin".
 *   ROOT_FOLDER_ID   optional. Use an existing Drive folder instead of auto-creating one.
 */

var TOKEN_TTL_MS = 12 * 3600 * 1000;
var PID_RE = /^[A-Za-z0-9_-]{1,40}$/;
var MAX_BODY_CHARS = 40 * 1024 * 1024;

var ADMIN_ACTIONS = { listSessions: 1, getSession: 1, clearSessions: 1, deleteSession: 1, saveProblemSet: 1, deleteProblemSet: 1, saveConfig: 1 };
var WRITE_ACTIONS = { saveResults: 1, clearSessions: 1, deleteSession: 1, nextId: 1, saveProblemSet: 1, deleteProblemSet: 1, saveConfig: 1 };

function doGet() {
  return out_({ ok: true, service: 'Transformation Lab storage', time: new Date().toISOString() });
}

function doPost(e) {
  var req;
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > MAX_BODY_CHARS) return out_({ ok: false, error: 'Payload too large' });
    req = JSON.parse(raw);
  } catch (err) {
    return out_({ ok: false, error: 'Bad request' });
  }

  var handler = HANDLERS[req.action];
  if (!handler) return out_({ ok: false, error: 'Unknown action' });

  var lock = null;
  try {
    if (WRITE_ACTIONS[req.action]) {
      lock = LockService.getScriptLock();
      lock.waitLock(25000);
    }
    return out_(handler(req));
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    if (lock) lock.releaseLock();
  }
}

// ---------------------------------------------------------------------------------------
var HANDLERS = {
  login: function (req) {
    var props = PropertiesService.getScriptProperties();
    var pass = props.getProperty('ADMIN_PASSWORD');
    if (!pass) return { ok: false, error: 'ADMIN_PASSWORD is not set in Script Properties' };
    var user = props.getProperty('ADMIN_USER') || 'Admin';
    var okUser = safeEq_(String(req.username || '').trim().toLowerCase(), user.toLowerCase());
    var okPass = safeEq_(String(req.password || ''), pass);
    if (okUser && okPass) return { ok: true, token: makeToken_(user), username: user };
    Utilities.sleep(600); // slow down brute force
    return { ok: false, error: 'Invalid credentials' };
  },

  saveResults: function (req) {
    var session = req.session;
    var pid = String(req.id || (session && session.id) || '');
    if (!PID_RE.test(pid) || !session) return { ok: false, error: 'Invalid participant id' };

    var sessions = sub_('sessions');
    var partFolder = subIn_(sessions, pid);
    var folderUrl = partFolder.getUrl();

    var sessionToSave = {};
    Object.keys(session).forEach(function (k) { sessionToSave[k] = session[k]; });
    sessionToSave.driveFolderUrl = folderUrl;

    writeFile_(partFolder, 'session_' + pid + '.json', JSON.stringify(sessionToSave));
    if (req.txt) writeFile_(partFolder, 'results_' + pid + '.txt', String(req.txt));

    var root = root_();
    var index = readJson_(root, 'index.json', {});
    var light = lightSession_(sessionToSave);
    light.driveFolderUrl = folderUrl;
    index[pid] = light;
    writeFile_(root, 'index.json', JSON.stringify(index));

    return { ok: true, participant: pid, folderUrl: folderUrl, trialsSaved: (session.trials || []).length, completed: !!session.completedAt };
  },

  listSessions: function (req) {
    var index = readJson_(root_(), 'index.json', {});
    var list = Object.keys(index).map(function (k) { return index[k]; });
    if (req.full) {
      var sessions = sub_('sessions');
      list = list.map(function (s) {
        var partIt = sessions.getFoldersByName(s.id);
        if (partIt.hasNext()) {
          return readJson_(partIt.next(), 'session_' + s.id + '.json', s);
        }
        return readJson_(sessions, 'session_' + s.id + '.json', s);
      });
    }
    list.sort(function (a, b) {
      return String(b.completedAt || b.createdAt || '').localeCompare(String(a.completedAt || a.createdAt || ''));
    });
    return { ok: true, data: list };
  },

  getSession: function (req) {
    var pid = String(req.id || '');
    if (!PID_RE.test(pid)) return { ok: false, error: 'Invalid participant id' };
    var sessions = sub_('sessions');
    var partIt = sessions.getFoldersByName(pid);
    var s = partIt.hasNext()
      ? readJson_(partIt.next(), 'session_' + pid + '.json', null)
      : readJson_(sessions, 'session_' + pid + '.json', null);
    return s ? { ok: true, data: s } : { ok: false, error: 'Session not found' };
  },

  clearSessions: function () {
    var sessions = sub_('sessions');
    var files = sessions.getFiles();
    var n = 0;
    while (files.hasNext()) { files.next().setTrashed(true); n++; }
    var folders = sessions.getFolders();
    while (folders.hasNext()) { folders.next().setTrashed(true); n++; }
    writeFile_(root_(), 'index.json', '{}');
    return { ok: true, clearedFiles: n };
  },

  deleteSession: function (req) {
    var ids = Array.isArray(req.ids) ? req.ids : (req.id ? [req.id] : []);
    if (ids.length === 0) return { ok: false, error: 'Missing participant id(s)' };
    var sessions = sub_('sessions');
    var root = root_();
    var index = readJson_(root, 'index.json', {});
    var deleted = 0;

    ids.forEach(function (rawId) {
      var pid = String(rawId || '');
      if (!PID_RE.test(pid)) return;
      var partIt = sessions.getFoldersByName(pid);
      while (partIt.hasNext()) { partIt.next().setTrashed(true); deleted++; }
      ['session_' + pid + '.json', 'results_' + pid + '.txt'].forEach(function (fname) {
        var fit = sessions.getFilesByName(fname);
        while (fit.hasNext()) { fit.next().setTrashed(true); deleted++; }
      });
      if (index[pid]) { delete index[pid]; }
    });

    writeFile_(root, 'index.json', JSON.stringify(index));
    return { ok: true, deleted: deleted };
  },

  // Server-side numbering so two laptops never both become P-ID001.
  nextId: function () {
    var props = PropertiesService.getScriptProperties();
    var last = parseInt(props.getProperty('PID_LAST') || '0', 10);
    var index = readJson_(root_(), 'index.json', {});
    Object.keys(index).forEach(function (k) {
      var m = /^P-?ID(\d+)$/i.exec(k);
      if (m) last = Math.max(last, parseInt(m[1], 10));
    });
    last += 1;
    props.setProperty('PID_LAST', String(last));
    return { ok: true, id: 'P-ID' + ('000' + last).slice(-3) };
  },

  getProblemSets: function () {
    var sets = readJson_(root_(), 'problem_sets.json', []);
    return { ok: true, data: sets };
  },

  saveProblemSet: function (req) {
    var set = req.set;
    if (!set || !set.id || !Array.isArray(set.problems) || set.problems.length === 0) {
      return { ok: false, error: 'Problem set needs an id and at least one problem' };
    }
    var root = root_();
    var sets = readJson_(root, 'problem_sets.json', []).filter(function (s) { return s.id !== set.id; });
    sets.unshift(set);
    writeFile_(root, 'problem_sets.json', JSON.stringify(sets));
    return { ok: true };
  },

  deleteProblemSet: function (req) {
    var root = root_();
    var sets = readJson_(root, 'problem_sets.json', []).filter(function (s) { return s.id !== req.id; });
    writeFile_(root, 'problem_sets.json', JSON.stringify(sets));
    return { ok: true };
  },

  getConfig: function () {
    return { ok: true, data: readJson_(root_(), 'study_config.json', {}) };
  },

  saveConfig: function (req) {
    writeFile_(root_(), 'study_config.json', JSON.stringify(req.config || {}));
    return { ok: true };
  }
};

// ---- helpers ---------------------------------------------------------------------------
function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Light copy for the admin list: raw gaze samples & event logs stay only in the full file. */
function lightSession_(session) {
  var copy = {};
  Object.keys(session).forEach(function (k) { copy[k] = session[k]; });
  copy.trials = (session.trials || []).map(function (t) {
    var t2 = {};
    Object.keys(t).forEach(function (k) { if (k !== 'samples' && k !== 'journeyEvents') t2[k] = t[k]; });
    t2.sampleCount = (t.samples || []).length;
    return t2;
  });
  return copy;
}

function root_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('ROOT_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  var it = DriveApp.getFoldersByName('TransformationLab');
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder('TransformationLab');
  props.setProperty('ROOT_FOLDER_ID', folder.getId());
  return folder;
}

function sub_(name) {
  return subIn_(root_(), name);
}

function subIn_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function readJson_(folder, name, fallback) {
  var it = folder.getFilesByName(name);
  if (!it.hasNext()) return fallback;
  try { return JSON.parse(it.next().getBlob().getDataAsString()); } catch (e) { return fallback; }
}

function writeFile_(folder, name, content) {
  var it = folder.getFilesByName(name);
  if (it.hasNext()) it.next().setContent(content);
  else folder.createFile(name, content, MimeType.PLAIN_TEXT);
}

function safeEq_(a, b) {
  if (a.length !== b.length) return false;
  var r = 0;
  for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function secret_() {
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty('AUTH_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('AUTH_SECRET', s); }
  return s;
}

function sign_(payload) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(payload, secret_()));
}

function makeToken_(user) {
  var payload = Utilities.base64EncodeWebSafe(JSON.stringify({ u: user, exp: Date.now() + TOKEN_TTL_MS }));
  return payload + '.' + sign_(payload);
}

function verifyToken_(token) {
  try {
    if (!token) return false;
    var parts = String(token).split('.');
    if (parts.length !== 2 || !safeEq_(parts[1], sign_(parts[0]))) return false;
    var data = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString());
    return data.exp > Date.now();
  } catch (e) {
    return false;
  }
}
