/**
 * BLUE DOORS SHIFT v0.8.8 — Server Google Apps Script
 * Cara pakai singkat:
 *  1. Tempel seluruh kode ini di Ekstensi > Apps Script (ganti isi Code.gs).
 *  2. Pilih fungsi "setupBlueDoors" lalu klik Run (sekali saja).
 *  3. Deploy > New deployment > Web app: Execute as = Me, Who has access = Anyone.
 *  4. Tambahkan file HTML bernama "Index" (isi dari Index.html) untuk versi iPhone/web.
 *  5. Salin URL Web app ke aplikasi Android (menu Server), atau buka di Safari untuk iPhone.
 */
/* =====================================================================
 * Blue Doors Shift — logika inti (dipakai bersama oleh Apps Script & mode demo)
 * ===================================================================== */
var BD = (function () {
  /* ---------- SHA-256 & HMAC (JS murni, hasil sama di semua tempat) ---------- */
  var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  function utf8(s) { return unescape(encodeURIComponent(String(s))); }
  function hexToBin(h) { var o = ''; for (var i = 0; i < h.length; i += 2) o += String.fromCharCode(parseInt(h.substr(i, 2), 16)); return o; }
  function shaBin(s) {
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var l = s.length, W = [], i;
    for (i = 0; i < l; i++) W[i >> 2] |= (s.charCodeAt(i) & 0xff) << ((3 - i % 4) * 8);
    W[l >> 2] |= 0x80 << ((3 - l % 4) * 8);
    var n = (((l + 8) >> 6) << 4) + 16;
    for (i = 0; i < n; i++) W[i] = W[i] | 0;
    W[n - 1] = l * 8;
    var w = new Array(64);
    for (var j = 0; j < n; j += 16) {
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        if (i < 16) w[i] = W[j + i];
        else {
          var x = w[i - 15], y = w[i - 2];
          var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
          var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H = [(H[0]+a)|0,(H[1]+b)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0];
    }
    var out = '';
    for (i = 0; i < 8; i++) out += ('00000000' + (H[i] >>> 0).toString(16)).slice(-8);
    return out;
  }
  function sha256(s) { return shaBin(utf8(s)); }
  function hmac(key, msg) {
    var k = utf8(key); if (k.length > 64) k = hexToBin(shaBin(k));
    while (k.length < 64) k += '\x00';
    var ip = '', op = '';
    for (var i = 0; i < 64; i++) { ip += String.fromCharCode(k.charCodeAt(i) ^ 0x36); op += String.fromCharCode(k.charCodeAt(i) ^ 0x5c); }
    return shaBin(op + hexToBin(shaBin(ip + utf8(msg))));
  }

  /* ---------- konstanta ---------- */
  var SERVER_VERSION = '0.8.8';
  var WORK = ['AM', 'MD', 'MD1', 'MD2', 'PM', 'EV', 'O'];
  var CODES = WORK.concat(['OFF', 'I', 'C', 'X']);
  var ROLES = ['Super Admin', 'Admin', 'Member'];
  var REQ_TYPES = ['Tukar shift', 'Ganti shift', 'Libur', 'Izin', 'Cuti'];
  var TOKEN_DAYS = 30;
  function rank(r) { return r === 'Super Admin' ? 3 : r === 'Admin' ? 2 : 1; }
  function defaultPassword(nama) { return String(nama).toLowerCase().replace(/[^a-z0-9]/g, '') + '123'; }
  function defRules() {
    return {
      std: 8, lemCasual: false, autoLem: true, locks: { members: [], codes: [] }, special: [], urut: [],
      classes: ['Full Time', 'Part Time', 'Casual', 'Trainee', 'Supervisor'],
      AM: { wd: ['05:30', '13:30'], we: ['05:30', '13:30'] },
      MD: { wd: ['12:00', '20:00'], we: ['12:00', '20:00'] },
      MD1: { wd: ['07:30', '15:30'], we: ['07:30', '15:30'] },
      MD2: { wd: ['13:30', '21:30'], we: ['13:30', '21:30'] },
      PM: { wd: ['14:30', '22:30'], we: ['13:30', '22:30'] },
      EV: { h: 8 }, O: { h: 8 },
      app: { latest: '', min: '', url: '', notes: '' }
    };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymOf(dateStr) { return dateStr.slice(0, 7); }
  function parseDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) throw new Error('Format tanggal tidak valid');
    var p = s.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2]);
    if (d.getMonth() !== p[1] - 1) throw new Error('Tanggal tidak valid');
    return d;
  }
  function fmtDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dateRange(a, b) {
    var s = parseDate(a), e = parseDate(b || a), out = [];
    if (e < s) throw new Error('Tanggal selesai lebih awal dari tanggal mulai');
    for (var d = s; d <= e && out.length < 62; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) out.push(fmtDate(d));
    return out;
  }
  function publicUser(u) { return { username: u.username, nama: u.nama, kode: u.kode, kelas: u.kelas, role: u.role, aktif: u.aktif, tampil: u.tampil !== false }; }
  function cmpVer(a, b) { var x = String(a || '0').split('.'), y = String(b || '0').split('.'); for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0); if (d) return d < 0 ? -1 : 1; } return 0; }
  function err(msg, code) { var e = new Error(msg); e.code = code; return e; }

  /* ---------- Core ---------- */
  function Core(db, opts) {
    this.db = db; this.secret = opts.secret;
    this.now = opts.now || function () { return new Date(); };
    this.rand = opts.rand || function () { return Math.random().toString(36).slice(2) + Date.now().toString(36); };
  }
  Core.prototype.hashPass = function (salt, pass) { return sha256(salt + '|' + pass); };
  Core.prototype.makeToken = function (u) {
    var exp = this.now().getTime() + TOKEN_DAYS * 864e5;
    var body = u.username + '~' + exp + '~' + (u.hash || '').slice(0, 8);
    return body + '~' + hmac(this.secret, body);
  };
  Core.prototype.auth = function (token) {
    var p = String(token || '').split('~');
    if (p.length !== 4) throw err('Sesi tidak valid, silakan login lagi', 'SESSION');
    var body = p[0] + '~' + p[1] + '~' + p[2];
    if (hmac(this.secret, body) !== p[3] || +p[1] < this.now().getTime()) throw err('Sesi berakhir, silakan login lagi', 'SESSION');
    var u = this.findUser(p[0]);
    // token gugur bila password diganti / akun dinonaktifkan
    if (!u || !u.aktif || (u.hash || '').slice(0, 8) !== p[2]) throw err('Sesi berakhir, silakan login lagi', 'SESSION');
    return u;
  };
  Core.prototype.findUser = function (username) {
    var n = String(username || '').trim().toLowerCase();
    var us = this.db.users();
    for (var i = 0; i < us.length; i++) if (us[i].username === n) return us[i];
    return null;
  };
  Core.prototype.need = function (u, r) { if (rank(u.role) < rank(r)) throw err('Akses ditolak untuk role ' + u.role, 'FORBIDDEN'); };

  Core.prototype.handle = function (req) {
    try {
      req = req || {};
      var a = req.action, out;
      var appInfo = this.appInfo();
      if (a === 'ping') return { ok: true, app: 'Blue Doors Shift', time: this.now().getTime(), update: appInfo };
      if (appInfo.min && cmpVer(req.v, appInfo.min) < 0)
        return { ok: false, code: 'UPDATE', update: appInfo,
          error: 'Versi aplikasi ini (' + (req.v || 'lama') + ') sudah tidak bisa dipakai. Update ke versi ' + (appInfo.latest || appInfo.min) + (appInfo.url ? ' lewat link: ' + appInfo.url : ' (minta file APK terbaru ke Admin)') + '.' };
      if (a === 'login') return this.login(req);
      var me = this.auth(req.token);
      switch (a) {
        case 'sync': out = this.sync(me, req.rev); break;
        case 'changePassword': out = this.changePassword(me, req); break;
        case 'saveCells': out = this.saveCells(me, req); break;
        case 'setHoliday': out = this.setHoliday(me, req); break;
        case 'saveRules': out = this.saveRules(me, req); break;
        case 'upsertUser': out = this.upsertUser(me, req); break;
        case 'resetPassword': out = this.resetPassword(me, req); break;
        case 'deleteUser': out = this.deleteUser(me, req); break;
        case 'createRequest': out = this.createRequest(me, req); break;
        case 'cancelRequest': out = this.cancelRequest(me, req); break;
        case 'decideRequest': out = this.decideRequest(me, req); break;
        case 'setOvertime': out = this.setOvertime(me, req); break;
        case 'setEvent': out = this.setEvent(me, req); break;
        case 'setVisible': out = this.setVisible(me, req); break;
        case 'setLocks': out = this.setLocks(me, req); break;
        case 'setOrder': out = this.setOrder(me, req); break;
        case 'setSpecial': out = this.setSpecial(me, req); break;
        default: throw err('Aksi tidak dikenal: ' + a);
      }
      out.ok = true; return out;
    } catch (e) {
      return { ok: false, error: String(e && e.message || e), code: e && e.code || 'ERROR' };
    }
  };

  Core.prototype.appInfo = function () {
    var r = {}; try { r = (this.db.snapshot().rules || {}).app || {}; } catch (e) {}
    return { latest: String(r.latest || ''), min: String(r.min || ''), url: String(r.url || ''), notes: String(r.notes || '') };
  };
  Core.prototype.setVisible = function (me, req) {
    this.need(me, 'Super Admin');
    var self = this;
    return this.db.lock(function () {
      var u = self.findUser(req.username); if (!u) throw err('Akun tidak ditemukan');
      u.tampil = !!req.tampil; u._viewDirty = true; self.db.saveUser(u); delete u._viewDirty;
      return { user: publicUser(u) };
    });
  };
  Core.prototype.login = function (req) {
    var u = this.findUser(req.username);
    if (!u || !u.aktif || this.hashPass(u.salt, String(req.password || '')) !== u.hash)
      return { ok: false, error: 'Username atau password salah', code: 'LOGIN' };
    return { ok: true, token: this.makeToken(u), me: publicUser(u), mustChange: !!u.mustChange };
  };

  Core.prototype.sync = function (me, rev) {
    var snap = this.db.snapshot();
    var reqs = snap.requests, lembur = snap.lembur || [];
    if (rank(me.role) < 2) lembur = lembur.filter(function (l) { return l.username === me.username; });
    if (rank(me.role) < 2) reqs = reqs.filter(function (r) { return r.username === me.username || r.rekan === me.username; });
    var payload = {
      me: publicUser(me), mustChange: !!me.mustChange,
      users: snap.users.map(publicUser), months: snap.months, holidays: snap.holidays,
      rules: snap.rules, requests: reqs, lembur: lembur, events: snap.events || [], srv: SERVER_VERSION
    };
    var r = this.revOf(me, payload);
    if (rev && rev === r) return { same: true, rev: r };
    payload.rev = r; return payload;
  };

  /** revisi data untuk akun ini: murah (nomor revisi server) bila tersedia, kalau tidak hash isi */
  Core.prototype.revOf = function (me, payload) {
    if (this.db.revision) return 'r' + this.db.revision() + ':' + SERVER_VERSION + ':' + (rank(me.role) < 2 ? me.username : 'adm') + ':' + me.role + ':' + (me.mustChange ? 1 : 0);
    return sha256(JSON.stringify(payload));
  };
  Core.prototype.changePassword = function (me, req) {
    var self = this;
    return this.db.lock(function () {
      var u = self.findUser(me.username);
      if (self.hashPass(u.salt, String(req.old || '')) !== u.hash) throw err('Password lama salah');
      var np = String(req.password || '');
      if (np.length < 6) throw err('Password baru minimal 6 karakter');
      if (np === String(req.old)) throw err('Password baru harus berbeda');
      if (np === defaultPassword(u.nama) || np === defaultPassword(u.username)) throw err('Jangan memakai password awal (nama + 123)');
      u.salt = self.rand(); u.hash = self.hashPass(u.salt, np); u.mustChange = false;
      self.db.saveUser(u);
      return { token: self.makeToken(u), me: publicUser(u) };
    });
  };

  Core.prototype.saveCells = function (me, req) {
    this.need(me, 'Admin');
    var ym = String(req.ym || ''), ch = req.changes || [];
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) throw err('Bulan tidak valid');
    var users = this.db.users(), names = {};
    users.forEach(function (u) { names[u.username] = u; });
    var p = ym.split('-').map(Number), n = new Date(p[0], p[1], 0).getDate();
    var clean = ch.map(function (c) {
      var code = String(c.code || '').toUpperCase().trim(), d = +c.d;
      if (!names[c.u]) throw err('Member tidak ditemukan: ' + c.u);
      if (code && CODES.indexOf(code) < 0) throw err('Kode tidak dikenal: ' + code);
      if (!(d >= 1 && d <= n)) throw err('Tanggal tidak valid');
      return { u: c.u, d: d, code: code };
    });
    var db = this.db, self = this, base = String(req.base || ''), rev = null, skipped = [];
    db.lock(function () {
      // revisi baru dikirim balik hanya jika tidak ada perubahan lain sejak sinkron terakhir HP ini
      var same = !!(db.revision && base && base === self.revOf(me, {}));
      var snap = db.snapshot(), L = lockOf(snap.rules), mo = (snap.months || {})[ym] || {};
      var ok = clean.filter(function (c) { var cur = (mo[c.u] || {})[c.d] || ''; if (isLockedCell(L, c.u, cur)) { skipped.push(c); return false; } return true; });
      if (ok.length) db.setCells(ym, ok, users);
      if (same && !skipped.length) rev = self.revOf(me, {});
      clean = ok;
    });
    return { saved: clean.length, skipped: skipped.length, rev: rev };
  };

  Core.prototype.setHoliday = function (me, req) {
    this.need(me, 'Admin'); parseDate(req.date);
    var db = this.db; db.lock(function () { db.setHoliday(req.date, !!req.on, req.ket || ''); });
    return {};
  };

  Core.prototype.saveRules = function (me, req) {
    this.need(me, 'Super Admin');
    var r = req.rules || {}, base = defRules(), re = /^\d{2}:\d{2}$/;
    ['AM', 'MD', 'MD1', 'MD2', 'PM'].forEach(function (k) {
      ['wd', 'we'].forEach(function (w) {
        var v = r[k] && r[k][w];
        if (!v || !re.test(v[0]) || !re.test(v[1])) throw err('Jam ' + k + ' harus format HH:MM');
        base[k][w] = [v[0], v[1]];
      });
    });
    base.EV.h = +r.EV.h || 0; base.O.h = +r.O.h || 0; base.std = +r.std || 8;
    base.lemCasual = !!r.lemCasual; base.autoLem = r.autoLem !== false;
    var ap = r.app || {}, vre = /^$|^\d+(\.\d+){0,3}$/;
    base.app = { latest: String(ap.latest || '').trim(), min: String(ap.min || '').trim(), url: String(ap.url || '').trim(), notes: String(ap.notes || '').slice(0, 300) };
    if (!vre.test(base.app.latest) || !vre.test(base.app.min)) throw err('Format versi harus angka, mis. 0.6 atau 1.0.2');
    if (base.app.url && !/^https:\x2f\x2f/.test(base.app.url)) throw err('Link APK harus diawali https://');
    base.classes = (r.classes || base.classes).map(function (c) { return String(c).trim(); }).filter(Boolean);
    var db = this.db; db.lock(function () { var cur = db.snapshot().rules || {}; base.locks = cur.locks || { members: [], codes: [] }; base.special = cur.special || []; base.urut = cur.urut || []; db.saveRules(base); });
    return { rules: base };
  };

  /* ---------- kunci jadwal: per member (semua tanggal) atau per kode shift (sel berisi kode itu) ---------- */
  function lockOf(rules) { var L = (rules && rules.locks) || {}; return { members: L.members || [], codes: L.codes || [] }; }
  function isLockedCell(L, u, cur) { return L.members.indexOf(u) >= 0 || !!(cur && L.codes.indexOf(cur) >= 0); }
  Core.prototype.setLocks = function (me, req) {
    this.need(me, 'Admin');
    var self = this, us = {}; this.db.users().forEach(function (u) { us[u.username] = 1; });
    var mem = (req.members || []).map(String).filter(function (u, i, a) { return us[u] && a.indexOf(u) === i; });
    var cod = (req.codes || []).map(function (x) { return String(x).toUpperCase(); }).filter(function (x, i, a) { return CODES.indexOf(x) >= 0 && a.indexOf(x) === i; });
    return this.db.lock(function () { var R = JSON.parse(JSON.stringify(self.db.snapshot().rules || defRules())); R.locks = { members: mem, codes: cod }; self.db.saveRules(R); return { locks: R.locks }; });
  };
  /* ---------- urutan akun: member yang tampil di jadwal selalu di atas, lalu menurut rules.urut (yang belum diatur menyusul) ---------- */
  function sortUsers(users, rules) {
    var ix = {}; ((rules && rules.urut) || []).forEach(function (u, i) { ix[u] = i + 1; });
    function key(u) { return (u.tampil !== false && u.aktif ? 0 : 1e6) + (ix[u.username] || 1e5); }
    return users.map(function (u, i) { return [key(u), i, u]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
  }
  Core.prototype.setOrder = function (me, req) {
    this.need(me, 'Admin');
    var db = this.db;
    return db.lock(function () {
      var us = {}; db.users().forEach(function (u) { us[u.username] = 1; });
      var R = JSON.parse(JSON.stringify(db.snapshot().rules || defRules()));
      R.urut = (req.order || []).map(String).filter(function (u, i, a) { return us[u] && a.indexOf(u) === i; });
      db.saveRules(R); if (db.refreshViews) db.refreshViews();
      return { urut: R.urut };
    });
  };
  /* ---------- jam kerja khusus: jam shift berbeda untuk rentang tanggal (mis. hari besar akhir tahun) ---------- */
  var SP_CODES = ['AM', 'MD1', 'MD2', 'MD', 'PM', 'EV', 'O'];
  Core.prototype.setSpecial = function (me, req) {
    this.need(me, 'Admin');
    var re = /^([01]\d|2[0-3]):[0-5]\d$/, list = Array.isArray(req.list) ? req.list : [], out = [], seen = {};
    if (list.length > 30) throw err('Maksimal 30 periode jam khusus');
    list.forEach(function (p, i) {
      var nama = String(p.nama || '').trim().slice(0, 40) || ('Periode ' + (i + 1)), a = String(p.dari || ''), b = String(p.sampai || a);
      parseDate(a); parseDate(b);
      if (b < a) throw err('"' + nama + '": tanggal sampai harus sesudah tanggal dari');
      if ((new Date(b) - new Date(a)) / 864e5 > 62) throw err('"' + nama + '": maksimal 62 hari per periode');
      var jam = {}, n = 0;
      Object.keys(p.jam || {}).forEach(function (k) {
        var c = String(k).toUpperCase(), v = p.jam[k] || [];
        if (SP_CODES.indexOf(c) < 0) throw err('Kode ' + c + ' tidak bisa diberi jam khusus');
        if (!re.test(v[0]) || !re.test(v[1])) throw err('"' + nama + '" ' + c + ': jam harus format HH:MM');
        var d = toMin(v[1]) - toMin(v[0]); if (d <= 0) d += 1440;
        if (d > 16 * 60) throw err('"' + nama + '" ' + c + ': lebih dari 16 jam');
        jam[c] = [v[0], v[1]]; n++;
      });
      if (!n) throw err('"' + nama + '": pilih minimal satu shift');
      // tanggal yang sama tidak boleh punya dua jam khusus untuk shift yang sama
      for (var t = new Date(a + 'T00:00:00Z'); t <= new Date(b + 'T00:00:00Z'); t = new Date(t.getTime() + 864e5)) {
        var ds = t.toISOString().slice(0, 10);
        Object.keys(jam).forEach(function (c) { if (seen[ds + c]) throw err(c + ' tanggal ' + ds + ' sudah diatur di "' + seen[ds + c] + '"'); seen[ds + c] = nama; });
      }
      out.push({ nama: nama, dari: a, sampai: b, jam: jam });
    });
    out.sort(function (x, y) { return x.dari < y.dari ? -1 : 1; });
    var self = this;
    return this.db.lock(function () { var Rr = JSON.parse(JSON.stringify(self.db.snapshot().rules || defRules())); Rr.special = out; self.db.saveRules(Rr); return { special: out }; });
  };
  Core.prototype.canManage = function (me, target, newRole) {
    if (me.role === 'Super Admin') return true;
    if (me.role === 'Admin') return (!target || target.role === 'Member') && (!newRole || newRole === 'Member');
    return false;
  };

  Core.prototype.upsertUser = function (me, req) {
    this.need(me, 'Admin');
    var self = this, d = req.user || {};
    return this.db.lock(function () {
      var uname = String(d.username || '').trim().toLowerCase();
      if (!/^[a-z0-9._]{2,24}$/.test(uname)) throw err('Username 2–24 karakter: huruf kecil, angka, titik atau garis bawah');
      var nama = String(d.nama || '').trim(); if (!nama) throw err('Nama wajib diisi');
      var role = ROLES.indexOf(d.role) >= 0 ? d.role : 'Member';
      var existing = self.findUser(d.original || uname);
      var clash = self.findUser(uname);
      if (clash && clash !== existing) throw err('Username sudah dipakai');
      if (!self.canManage(me, existing, role)) throw err('Admin hanya dapat mengelola akun Member');
      if (existing && existing.username === me.username && (role !== me.role || d.aktif === false)) throw err('Tidak bisa mengubah role / menonaktifkan akun sendiri');
      var u = existing || { salt: self.rand(), dibuat: fmtDate(self.now()) };
      var isNew = !existing, oldName = existing && existing.username;
      u.username = uname; u.nama = nama; u.role = role;
      u.kode = String(d.kode || nama.slice(0, 2)).toUpperCase().slice(0, 4);
      u.kelas = String(d.kelas || 'Full Time'); u.aktif = d.aktif !== false;
      if (isNew) u.tampil = true;
      if (d.tampil !== undefined && me.role === 'Super Admin') u.tampil = !!d.tampil;
      if (isNew || d.password) {
        var pw = String(d.password || defaultPassword(nama));
        if (pw.length < 4) throw err('Password minimal 4 karakter');
        u.salt = self.rand(); u.hash = self.hashPass(u.salt, pw); u.mustChange = true;
      }
      if (!isNew && oldName !== uname) { self.db.renameUser(oldName, uname); u._renamed = oldName; }
      self.db.saveUser(u, isNew);
      var R = self.db.snapshot().rules || {}, at = !isNew && oldName !== uname ? (R.urut || []).indexOf(oldName) : -1;
      if (at >= 0) { R = JSON.parse(JSON.stringify(R)); R.urut[at] = uname; self.db.saveRules(R); }
      return { user: publicUser(u), defaultPassword: isNew && !d.password ? defaultPassword(nama) : undefined };
    });
  };

  Core.prototype.resetPassword = function (me, req) {
    this.need(me, 'Admin');
    var self = this;
    return this.db.lock(function () {
      var u = self.findUser(req.username); if (!u) throw err('Akun tidak ditemukan');
      if (!self.canManage(me, u)) throw err('Admin hanya dapat mereset password Member');
      var pw = String(req.password || defaultPassword(u.nama));
      u.salt = self.rand(); u.hash = self.hashPass(u.salt, pw); u.mustChange = true;
      self.db.saveUser(u);
      return { password: pw };
    });
  };

  Core.prototype.deleteUser = function (me, req) {
    this.need(me, 'Super Admin');
    var self = this;
    return this.db.lock(function () {
      var u = self.findUser(req.username); if (!u) throw err('Akun tidak ditemukan');
      if (u.username === me.username) throw err('Tidak bisa menghapus akun sendiri');
      self.db.deleteUser(u.username);
      return {};
    });
  };

  Core.prototype.createRequest = function (me, req) {
    var self = this, t = req.jenis;
    if (REQ_TYPES.indexOf(t) < 0) throw err('Jenis request tidak dikenal');
    parseDate(req.tanggal);
    var r = {
      id: 'R' + this.now().getTime().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase(),
      dibuat: this.now().toISOString(), username: me.username, nama: me.nama, jenis: t,
      tanggal: req.tanggal, sampai: '', kode: '', rekan: '', alasan: String(req.alasan || '').slice(0, 300),
      status: 'Menunggu', oleh: '', pada: '', catatan: ''
    };
    if (t === 'Tukar shift') {
      var p = this.findUser(req.rekan);
      if (!p || !p.aktif) throw err('Pilih rekan untuk tukar shift');
      if (p.username === me.username) throw err('Tidak bisa tukar dengan diri sendiri');
      r.rekan = p.username;
    } else if (t === 'Ganti shift') {
      var c = String(req.kode || '').toUpperCase();
      if (WORK.indexOf(c) < 0) throw err('Pilih shift yang diminta');
      r.kode = c;
    } else if (t === 'Izin' || t === 'Cuti') {
      r.sampai = req.sampai || req.tanggal; dateRange(r.tanggal, r.sampai);
    }
    this.db.lock(function () { self.db.addRequest(r); });
    return { request: r };
  };

  Core.prototype.cancelRequest = function (me, req) {
    var self = this;
    return this.db.lock(function () {
      var r = self.db.requests().filter(function (x) { return x.id === req.id; })[0];
      if (!r) throw err('Request tidak ditemukan');
      if (r.username !== me.username) throw err('Hanya pengaju yang dapat membatalkan');
      if (r.status !== 'Menunggu') throw err('Request sudah diproses');
      r.status = 'Dibatalkan'; r.pada = self.now().toISOString(); r.oleh = me.username;
      self.db.updateRequest(r); return { request: r };
    });
  };

  Core.prototype.decideRequest = function (me, req) {
    this.need(me, 'Admin');
    var self = this;
    return this.db.lock(function () {
      var r = self.db.requests().filter(function (x) { return x.id === req.id; })[0];
      if (!r) throw err('Request tidak ditemukan');
      if (r.status !== 'Menunggu') throw err('Request sudah diproses');
      if (r.username === me.username && me.role !== 'Super Admin') throw err('Request sendiri harus disetujui admin lain / Super Admin');
      var requester = self.findUser(r.username);
      if (me.role === 'Admin' && requester && requester.role !== 'Member' && r.username !== me.username) {
        // admin boleh memproses request sesama admin; Super Admin bebas
      }
      if (req.approve) self.applyRequest(r);
      r.status = req.approve ? 'Disetujui' : 'Ditolak';
      r.oleh = me.username; r.pada = self.now().toISOString(); r.catatan = String(req.catatan || '').slice(0, 300);
      self.db.updateRequest(r);
      return { request: r };
    });
  };

  Core.prototype.applyRequest = function (r) {
    var users = this.db.users(), byYm = {};
    function put(date, u, code) {
      var ym = ymOf(date); (byYm[ym] = byYm[ym] || []).push({ u: u, d: +date.slice(8, 10), code: code });
    }
    if (r.jenis === 'Tukar shift') {
      var ym = ymOf(r.tanggal), m = this.db.month(ym) || {}, d = +r.tanggal.slice(8, 10);
      var a = (m[r.username] || {})[d] || '', b = (m[r.rekan] || {})[d] || '';
      put(r.tanggal, r.username, b); put(r.tanggal, r.rekan, a);
      r.kode = (a || '-') + ' ⇄ ' + (b || '-');
    } else if (r.jenis === 'Ganti shift') put(r.tanggal, r.username, r.kode);
    else if (r.jenis === 'Libur') put(r.tanggal, r.username, 'OFF');
    else {
      var code = r.jenis === 'Izin' ? 'I' : 'C';
      dateRange(r.tanggal, r.sampai).forEach(function (dt) { put(dt, r.username, code); });
    }
    for (var k in byYm) this.db.setCells(k, byYm[k], users);
  };

  /* ---------- lembur manual ---------- */
  Core.prototype.setOvertime = function (me, req) {
    this.need(me, 'Admin');
    var self = this, date = String(req.date || ''); parseDate(date);
    var u = this.findUser(req.u); if (!u) throw err('Member tidak ditemukan');
    var posisi = req.posisi === 'sesudah' || req.posisi === 'keduanya' ? req.posisi : 'sebelum';
    var awal, akhir, jam;
    if (posisi === 'keduanya') { awal = Number(req.awal || 0); akhir = Number(req.akhir || 0); jam = awal + akhir; }
    else { jam = Number(req.jam || 0); awal = posisi === 'sebelum' ? jam : 0; akhir = posisi === 'sesudah' ? jam : 0; }
    [awal, akhir, jam].forEach(function (x) { if (!(x >= 0) || Math.floor(x) !== x) throw err('Jam lembur dihitung per jam penuh (1, 2, 3, …)'); });
    if (jam > 16) throw err('Jam lembur lebih dari 16 jam per hari, periksa lagi');
    if (posisi === 'keduanya' && jam > 0 && (!awal || !akhir)) posisi = awal ? 'sebelum' : 'sesudah';
    var ket = String(req.ket || '').trim().slice(0, 200);
    return this.db.lock(function () {
      var m = self.db.month(ymOf(date)) || {}, code = (m[u.username] || {})[+date.slice(8, 10)] || '';
      if (jam > 0 && WORK.indexOf(code) < 0) throw err('Tanggal ini belum ada shift kerja. Isi shift dulu, karena lembur dihitung di luar jam shift.');
      if (jam > 0 && code === 'O' && !ket) throw err('Office tidak ada lembur harian. Isi keperluan khusus untuk lembur ini.');
      var rng = jam > 0 ? otRange({ jam: jam, posisi: posisi, awal: awal, akhir: akhir, tanggal: date, username: u.username }, code, self.db.snapshot()) : null;
      var e = { tanggal: date, username: u.username, nama: u.nama, kode: code, jam: jam, posisi: posisi,
        mulai: rng ? rng[0] : '', selesai: rng ? rng[1] : '', ket: ket, oleh: me.username, pada: self.now().toISOString(), awal: awal, akhir: akhir };
      self.db.setOvertime(e);
      return { lembur: jam > 0 ? e : null };
    });
  };

  /* ---------- jam event (EV) per orang per tanggal ---------- */
  Core.prototype.setEvent = function (me, req) {
    this.need(me, 'Admin');
    var self = this, date = String(req.date || ''); parseDate(date);
    var u = this.findUser(req.u); if (!u) throw err('Member tidak ditemukan');
    var a = String(req.mulai || '').trim(), b = String(req.selesai || '').trim(), re = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (a || b) {
      if (!re.test(a) || !re.test(b)) throw err('Jam event harus format HH:MM, mis. 15:00');
      var dmin = toMin(b) - toMin(a); if (dmin <= 0) dmin += 1440;
      if (dmin > 16 * 60) throw err('Durasi event lebih dari 16 jam, periksa lagi');
      if (dmin % 30) throw err('Jam event per 30 menit (mis. 15:00 atau 15:30)');
    }
    return this.db.lock(function () {
      var e = { tanggal: date, username: u.username, nama: u.nama, mulai: a, selesai: b, oleh: me.username, pada: self.now().toISOString() };
      self.db.setEvent(e);
      // perbarui jam lembur yang sudah tercatat agar mengikuti jam event baru
      var snap = self.db.snapshot(), ot = (snap.lembur || []).filter(function (l) { return l.username === u.username && l.tanggal === date; })[0];
      if (ot && ot.kode === 'EV') { var r = otRange(ot, 'EV', snap); if (r) { ot.mulai = r[0]; ot.selesai = r[1]; self.db.setOvertime(ot); } }
      return { event: a ? e : null };
    });
  };

  /* ---------- perhitungan statistik (dipakai aplikasi & tab tampilan) ---------- */
  function isWE(y, m, d) { var w = new Date(y, m - 1, d).getDay(); return w === 0 || w === 5 || w === 6; }
  function dstr(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function hhmm(min) { min = ((min % 1440) + 1440) % 1440; return pad(Math.floor(min / 60)) + ':' + pad(min % 60); }
  function indexEvent(list) { var o = {}; (list || []).forEach(function (l) { if (l.mulai && l.selesai) o[l.username + '|' + l.tanggal] = l; }); return o; }
  function eventOf(u, ds, ctx) { if (!u || !ctx) return null; var ix = ctx._ei || (ctx._ei = indexEvent(ctx.events)); return ix[u + '|' + ds] || null; }
  /** jam khusus untuk kode & tanggal ini → {p: periode, t: [menitMulai, menitSelesai]} atau null */
  function specialOf(code, ds, R) {
    var L = (R && R.special) || [];
    for (var i = 0; i < L.length; i++) {
      var p = L[i], v = p.jam && p.jam[code];
      if (v && ds >= p.dari && ds <= p.sampai) { var a = toMin(v[0]), b = toMin(v[1]); if (b <= a) b += 1440; return { p: p, t: [a, b] }; }
    }
    return null;
  }
  function shiftMin(code, ds, ctx, u) {
    var R = ctx.rules || defRules(), r = R[code]; if (!r) return null;
    if (code === 'EV') {
      var ev = eventOf(u, ds, ctx);
      if (ev) { var a0 = toMin(ev.mulai), b0 = toMin(ev.selesai); if (b0 <= a0) b0 += 1440; return [a0, b0]; }
    }
    var sp = specialOf(code, ds, R); if (sp) return sp.t;
    if (code === 'EV') return [14 * 60, 14 * 60 + (+r.h || 0) * 60];
    if (r.h != null) return null;
    var p = ds.split('-').map(Number), we = isWE(p[0], p[1], p[2]) || (ctx.holidays || []).indexOf(ds) >= 0;
    var t = we ? r.we : r.wd, a = toMin(t[0]), b = toMin(t[1]); if (b < a) b += 1440;
    return [a, b];
  }
  function otSplit(e) {
    var j = +e.jam || 0;
    if (e.posisi === 'keduanya') { var a = +e.awal || 0, b = +e.akhir || 0; if (a + b !== j) b = Math.max(0, j - a); return [a, b]; }
    return e.posisi === 'sesudah' ? [0, j] : [j, 0];
  }
  function otRange(e, code, ctx) {
    var s = shiftMin(code, e.tanggal, ctx, e.username); if (!s) return null;
    var p = otSplit(e);
    // keduanya: mulai lembur awal – selesai lembur akhir; sebelum/sesudah: rentang lembur saja
    if (p[0] && p[1]) return [hhmm(s[0] - p[0] * 60), hhmm(s[1] + p[1] * 60)];
    return p[1] ? [hhmm(s[1]), hhmm(s[1] + p[1] * 60)] : [hhmm(s[0] - p[0] * 60), hhmm(s[0])];
  }
  function durOf(code, ds, ctx, u) {
    var R = ctx.rules || defRules(), r = R[code]; if (!r) return 0;
    if (code === 'EV') { var s0 = shiftMin(code, ds, ctx, u); return (s0[1] - s0[0]) / 60; }
    var sp = specialOf(code, ds, R); if (sp) return (sp.t[1] - sp.t[0]) / 60;
    if (r.h != null) return +r.h;
    var s = shiftMin(code, ds, ctx); return (s[1] - s[0]) / 60;
  }
  function indexLembur(list) { var o = {}; (list || []).forEach(function (l) { if (+l.jam > 0) o[l.username + '|' + l.tanggal] = l; }); return o; }
  /** ctx = {months, holidays, rules, users, lembur, _li} */
  function monthStats(u, y, m, ctx) {
    var R = ctx.rules || defRules(), row = ((ctx.months || {})[y + '-' + pad(m)] || {})[u] || {};
    var li = ctx._li || (ctx._li = indexLembur(ctx.lembur));
    var user = (ctx.users || []).filter(function (x) { return x.username === u; })[0];
    var autoOk = R.autoLem !== false && (R.lemCasual || !(user && user.kelas === 'Casual'));
    var o = { shift: 0, jam: 0, lem: 0, lemJ: 0, autoN: 0, autoJ: 0, manN: 0, manJ: 0, by: {}, off: 0, izin: 0, cuti: 0 };
    for (var d in row) {
      var c = row[d], ds = dstr(y, m, +d);
      if (WORK.indexOf(c) >= 0) {
        var h = durOf(c, ds, ctx, u); o.shift++; o.jam += h; o.by[c] = (o.by[c] || 0) + 1;
        var ex = h - (+R.std || 8);
        if (ex > 0 && autoOk && c !== 'O') { o.autoN++; o.autoJ += ex; }
        var e = li[u + '|' + ds];
        if (e) { o.manN++; o.manJ += +e.jam; }
      } else if (c === 'OFF') o.off++; else if (c === 'I') o.izin++; else if (c === 'C') o.cuti++;
    }
    o.lem = o.autoN + o.manN; o.lemJ = o.autoJ + o.manJ; o.jamTotal = o.jam + o.manJ;
    return o;
  }
  function rangeStats(u, y, m, d1, d2, ctx) {
    var full = ctx.months || {}, key = y + '-' + pad(m), row = (full[key] || {})[u] || {}, cut = {};
    for (var d in row) if (+d >= d1 && +d <= d2) cut[d] = row[d];
    var sub = {}; sub[key] = {}; sub[key][u] = cut;
    return monthStats(u, y, m, { months: sub, holidays: ctx.holidays, rules: ctx.rules, users: ctx.users, lembur: ctx.lembur, _li: ctx._li, events: ctx.events, _ei: ctx._ei });
  }
  function toMin(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }

  return {
    VERSION: SERVER_VERSION, Core: Core, sha256: sha256, hmac: hmac, WORK: WORK, CODES: CODES, ROLES: ROLES, REQ_TYPES: REQ_TYPES,
    rank: rank, cmpVer: cmpVer, defaultPassword: defaultPassword, defRules: defRules, specialOf: specialOf, SP_CODES: SP_CODES, sortUsers: sortUsers, lockOf: lockOf, isLockedCell: isLockedCell, publicUser: publicUser,
    dateRange: dateRange, fmtDate: fmtDate, toMin: toMin, isWE: isWE, dstr: dstr, hhmm: hhmm,
    shiftMin: shiftMin, otRange: otRange, otSplit: otSplit, durOf: durOf, indexLembur: indexLembur, indexEvent: indexEvent, eventOf: eventOf, monthStats: monthStats, rangeStats: rangeStats
  };
})();

/* ---------- penyimpanan di memori (mode demo & pengujian) ---------- */
function MemDB(data, onSave) {
  this.d = data; this.onSave = onSave || function () {};
}
MemDB.prototype.users = function () { return this.d.users; };
MemDB.prototype.saveUser = function (u, isNew) {
  delete u._renamed;
  if (isNew) this.d.users.push(u); this.onSave();
};
MemDB.prototype.setOvertime = function (e) {
  var L = this.d.lembur || (this.d.lembur = []);
  this.d.lembur = L.filter(function (x) { return !(x.username === e.username && x.tanggal === e.tanggal); });
  if (e.jam > 0) this.d.lembur.push(e); this.onSave();
};
MemDB.prototype.setEvent = function (e) {
  var L = this.d.events || [];
  this.d.events = L.filter(function (x) { return !(x.username === e.username && x.tanggal === e.tanggal); });
  if (e.mulai) this.d.events.push(e); this.onSave();
};
MemDB.prototype.renameUser = function (a, b) {
  (this.d.lembur || []).forEach(function (l) { if (l.username === a) l.username = b; });
  (this.d.events || []).forEach(function (l) { if (l.username === a) l.username = b; });
  var m = this.d.months;
  for (var k in m) if (m[k][a]) { m[k][b] = m[k][a]; delete m[k][a]; }
  this.d.requests.forEach(function (r) { if (r.username === a) r.username = b; if (r.rekan === a) r.rekan = b; });
};
MemDB.prototype.deleteUser = function (n) {
  this.d.users = this.d.users.filter(function (u) { return u.username !== n; });
  this.d.lembur = (this.d.lembur || []).filter(function (l) { return l.username !== n; });
  for (var k in this.d.months) delete this.d.months[k][n];
  this.onSave();
};
MemDB.prototype.month = function (ym) { return this.d.months[ym]; };
MemDB.prototype.setCells = function (ym, ch) {
  var m = this.d.months[ym] || (this.d.months[ym] = {});
  ch.forEach(function (c) { var r = m[c.u] || (m[c.u] = {}); if (c.code) r[c.d] = c.code; else delete r[c.d]; });
  this.onSave();
};
MemDB.prototype.setHoliday = function (date, on) {
  var h = this.d.holidays, i = h.indexOf(date);
  if (on && i < 0) h.push(date); if (!on && i >= 0) h.splice(i, 1); this.onSave();
};
MemDB.prototype.saveRules = function (r) { this.d.rules = r; this.onSave(); };
MemDB.prototype.requests = function () { return this.d.requests; };
MemDB.prototype.addRequest = function (r) { this.d.requests.push(r); this.onSave(); };
MemDB.prototype.updateRequest = function () { this.onSave(); };
MemDB.prototype.lock = function (fn) { return fn(); };
MemDB.prototype.snapshot = function () {
  return { users: this.d.users, months: this.d.months, holidays: this.d.holidays, rules: this.d.rules, requests: this.d.requests, lembur: this.d.lembur || [], events: this.d.events || [] };
};

/* ---------- data awal (seed) ---------- */
function bdSeedData(seed, rand, today) {
  rand = rand || function () { return Math.random().toString(36).slice(2) + Date.now().toString(36); };
  var users = seed.users.map(function (s) {
    var salt = rand();
    return { username: s.username, nama: s.nama, kode: s.kode, kelas: s.kelas, role: s.role, aktif: true, tampil: true,
      mustChange: true, salt: salt, hash: BD.sha256(salt + '|' + BD.defaultPassword(s.nama)), dibuat: today || '' };
  });
  return { users: users, months: JSON.parse(JSON.stringify(seed.months)), holidays: [], rules: BD.defRules(), requests: [], lembur: [], events: [] };
}

var BD_SEED = {"users":[{"username":"aditya","nama":"Aditya","kode":"AD","kelas":"Full Time","role":"Admin"},{"username":"ashari","nama":"Ashari","kode":"AS","kelas":"Full Time","role":"Super Admin"},{"username":"ananda","nama":"Ananda","kode":"AN","kelas":"Full Time","role":"Admin"},{"username":"wawan","nama":"Wawan","kode":"WA","kelas":"Full Time","role":"Admin"},{"username":"salfa","nama":"Salfa","kode":"SA","kelas":"Full Time","role":"Member"},{"username":"dinda","nama":"Dinda","kode":"DI","kelas":"Full Time","role":"Member"},{"username":"nathan","nama":"Nathan","kode":"NA","kelas":"Full Time","role":"Member"},{"username":"naufal","nama":"Naufal","kode":"NA","kelas":"Full Time","role":"Member"},{"username":"asrori","nama":"Asrori","kode":"AS","kelas":"Casual","role":"Member"},{"username":"ci","nama":"CI","kode":"CI","kelas":"Casual","role":"Member"},{"username":"da","nama":"DA","kode":"DA","kelas":"Casual","role":"Member"}],"months":{"2026-11":{"aditya":{"1":"AM","2":"AM","3":"AM","4":"O","5":"MD1","6":"AM","7":"OFF","8":"MD","9":"MD2","10":"MD2","11":"O","12":"OFF","13":"PM","14":"PM","15":"PM","16":"PM","17":"PM","18":"O","19":"OFF","20":"OFF","21":"AM","22":"AM","23":"AM","24":"MD1","25":"O","26":"OFF","27":"AM","28":"AM","29":"AM","30":"AM"},"ashari":{"1":"AM","2":"MD1","3":"OFF","4":"AM","5":"PM","6":"PM","7":"PM","8":"PM","9":"OFF","10":"AM","11":"AM","12":"PM","13":"MD","14":"AM","15":"AM","16":"OFF","17":"AM","18":"PM","19":"PM","20":"OFF","21":"MD","22":"MD","23":"PM","24":"MD2","25":"OFF","26":"MD1","27":"PM","28":"PM","29":"PM","30":"OFF"},"ananda":{"1":"MD","2":"OFF","3":"MD1","4":"PM","5":"PM","6":"PM","7":"PM","8":"OFF","9":"AM","10":"MD1","11":"MD1","12":"MD1","13":"OFF","14":"AM","15":"AM","16":"AM","17":"X","18":"MD2","19":"MD2","20":"PM","21":"PM","22":"OFF","23":"AM","24":"AM","25":"AM","26":"AM","27":"EV","28":"MD","29":"MD","30":"OFF"},"wawan":{"1":"PM","2":"MD2","3":"MD2","4":"OFF","5":"AM","6":"PM","7":"PM","8":"PM","9":"OFF","10":"AM","11":"AM","12":"AM","13":"AM","14":"AM","15":"AM","16":"AM","17":"PM","18":"OFF","19":"PM","20":"PM","21":"PM","22":"PM","23":"MD2","24":"OFF","25":"MD2","26":"MD2","27":"PM","28":"PM","29":"OFF","30":"PM"},"salfa":{"1":"PM","2":"PM","3":"OFF","4":"MD1","5":"AM","6":"AM","7":"AM","8":"AM","9":"MD1","10":"OFF","11":"PM","12":"PM","13":"PM","14":"PM","15":"PM","16":"OFF","17":"AM","18":"AM","19":"AM","20":"AM","21":"OFF","22":"AM","23":"AM","24":"AM","25":"AM","26":"AM","27":"X","28":"X","29":"PM","30":"MD2"},"dinda":{"1":"X","2":"X","3":"PM","4":"MD2","5":"MD2","6":"MD","7":"MD","8":"OFF","9":"I","10":"I","11":"MD2","12":"MD2","13":"PM","14":"OFF","15":"MD","16":"MD2","17":"MD2","18":"PM","19":"X","20":"MD","21":"AM","22":"PM","23":"PM","24":"PM","25":"PM","26":"OFF","27":"AM","28":"AM","29":"PM","30":"PM"},"nathan":{"1":"X","2":"OFF","3":"OFF","4":"OFF","5":"OFF","6":"OFF","7":"AM","8":"AM","9":"PM","10":"PM","11":"PM","12":"OFF","13":"AM","14":"MD","15":"X","16":"MD1","17":"MD1","18":"MD1","19":"MD1","20":"AM","21":"OFF","22":"AM","23":"OFF","24":"OFF","25":"MD1","26":"OFF","27":"AM","28":"AM","29":"AM","30":"MD1"},"naufal":{"1":"AM","2":"AM","3":"AM","4":"AM","5":"OFF","6":"AM","7":"AM","8":"AM","9":"AM","10":"OFF","11":"OFF","12":"AM","13":"AM","14":"PM","15":"PM","16":"PM","17":"OFF","18":"AM","19":"AM","20":"AM","21":"AM","22":"PM","23":"OFF","24":"PM","25":"PM","26":"PM","27":"EV","28":"OFF","29":"AM","30":"AM"},"da":{"1":"PM"},"ci":{"2":"PM","3":"PM","4":"PM","8":"PM","9":"PM"},"asrori":{"10":"PM","20":"PM","21":"PM","26":"PM","27":"PM","28":"PM"}}}};

/* =====================================================================
 * Bagian khusus Google Apps Script: spreadsheet sebagai database
 * ===================================================================== */
var TAB_USERS = 'Users', TAB_REQ = 'Request', TAB_RULES = 'Aturan', TAB_HOL = 'Libur', TAB_OT = 'Lembur', TAB_EV = 'Jam Event';
var OT_COLS = ['Tanggal', 'Username', 'Nama', 'Kode Shift', 'Jam Lembur', 'Posisi', 'Mulai', 'Selesai', 'Keterangan', 'Dicatat Oleh', 'Dicatat Pada', 'Jam Awal', 'Jam Akhir'];
var OT_KEYS = ['tanggal', 'username', 'nama', 'kode', 'jam', 'posisi', 'mulai', 'selesai', 'ket', 'oleh', 'pada', 'awal', 'akhir'];
var EV_COLS = ['Tanggal', 'Username', 'Nama', 'Mulai', 'Selesai', 'Dicatat Oleh', 'Dicatat Pada'];
var EV_KEYS = ['tanggal', 'username', 'nama', 'mulai', 'selesai', 'oleh', 'pada'];
var VIEW_PREFIX = 'Tampilan ';
var MS_UP = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
var DAY_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
var USER_COLS = ['Username', 'Nama', 'Kode', 'Kelas', 'Role', 'Aktif', 'Wajib Ganti Password', 'Password Baru (isi untuk reset)', 'Salt', 'Hash', 'Dibuat', 'Tampil di Jadwal'];
var REQ_COLS = ['ID', 'Dibuat', 'Username', 'Nama', 'Jenis', 'Tanggal', 'Sampai', 'Kode', 'Rekan', 'Alasan', 'Status', 'Diproses Oleh', 'Diproses Pada', 'Catatan'];
var REQ_KEYS = ['id', 'dibuat', 'username', 'nama', 'jenis', 'tanggal', 'sampai', 'kode', 'rekan', 'alasan', 'status', 'oleh', 'pada', 'catatan'];
var DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
var CODE_COLORS = {
  AM: ['#FFF1DB', '#B26E06'], MD: ['#EEE9FF', '#5B3FD0'], MD1: ['#E1F2FD', '#1B7DBA'], MD2: ['#DFF6F1', '#16806C'],
  PM: ['#E3EAFB', '#2B50A8'], EV: ['#FCE4EE', '#B8285F'], O: ['#ECEFF5', '#4F5B78'],
  OFF: ['#7A1F1F', '#FFFFFF'], I: ['#FFE3B8', '#9A5A00'], C: ['#FFE0E6', '#B8284A'], X: ['#1D1D1D', '#9A9A9A']
};
var CACHE_KEY = 'bd_snap_v2';

/* ---- cache snapshot dipecah per 90 rb karakter (batas CacheService 100 KB per kunci), berlaku 6 jam ---- */
function bdSnapGet() {
  try {
    var c = CacheService.getScriptCache(), n = +(c.get(CACHE_KEY + '_n') || 0); if (!n) return null;
    var keys = []; for (var i = 0; i < n; i++) keys.push(CACHE_KEY + '_' + i);
    var got = c.getAll(keys), parts = [];
    for (var j = 0; j < n; j++) { var p = got[CACHE_KEY + '_' + j]; if (p === undefined || p === null) return null; parts.push(p); }
    return JSON.parse(parts.join(''));
  } catch (e) { return null; }
}
function bdSnapPut(snap) {
  try {
    var str = JSON.stringify(snap), sz = 90000, n = Math.ceil(str.length / sz), o = {};
    if (n > 60) return;
    for (var i = 0; i < n; i++) o[CACHE_KEY + '_' + i] = str.substr(i * sz, sz);
    o[CACHE_KEY + '_n'] = String(n);
    CacheService.getScriptCache().putAll(o, 21600);
  } catch (e) {}
}
/** nomor revisi data: naik setiap ada perubahan (aplikasi, edit sheet, impor) */
function bdRevBump() { try { var pr = PropertiesService.getScriptProperties(); pr.setProperty('BD_REV', String((+(pr.getProperty('BD_REV') || 0) + 1))); } catch (e) {} }
function bdSnapDrop() { try { CacheService.getScriptCache().remove(CACHE_KEY + '_n'); } catch (e) {} bdRevBump(); }

function SheetDB(ss) { this.ss = ss; this.tz = ss.getSpreadsheetTimeZone(); this._snap = null; }
SheetDB.prototype.sheet = function (name) { return this.ss.getSheetByName(name); };
SheetDB.prototype.str = function (v) {
  if (v === null || v === undefined) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, this.tz, 'yyyy-MM-dd');
  return String(v).trim();
};
SheetDB.prototype.time = function (v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, this.tz, 'HH:mm');
  var s = String(v).trim().replace('.', ':'); if (/^\d:\d{2}$/.test(s)) s = '0' + s; return s;
};
function bdBool(v) { return v === true || /^(true|ya|y|1|aktif)$/i.test(String(v).trim()); }
SheetDB.prototype.invalidate = function () { this._snap = null; bdSnapDrop(); };
SheetDB.prototype.revision = function () {
  var s = this.snapshot(), r = '0'; try { r = PropertiesService.getScriptProperties().getProperty('BD_REV') || '0'; } catch (e) {}
  return r + '.' + (s.stamp || 0);
};
/** perubahan sel: tambal cache (tanpa membaca ulang semua tab) */
SheetDB.prototype.patchCells = function (ym, changes) {
  var s = bdSnapGet();
  if (!s) { bdRevBump(); return; }
  var mo = s.months[ym] || (s.months[ym] = {});
  changes.forEach(function (c) { var row = mo[c.u] || (mo[c.u] = {}); if (c.code) row[c.d] = c.code; else delete row[c.d]; });
  bdSnapPut(s); bdRevBump(); this._snap = null;
};

/* ---- users ---- */
SheetDB.prototype.users = function () {
  if (this._users) return this._users;
  var sh = this.sheet(TAB_USERS), v = sh.getDataRange().getValues(), out = [], dirty = false;
  for (var r = 1; r < v.length; r++) {
    var row = v[r], un = this.str(row[0]).toLowerCase();
    if (!un) continue;
    var u = { _row: r + 1, username: un, nama: this.str(row[1]) || un, kode: this.str(row[2]), kelas: this.str(row[3]) || 'Full Time',
      role: BD.ROLES.indexOf(this.str(row[4])) >= 0 ? this.str(row[4]) : 'Member', aktif: bdBool(row[5]),
      mustChange: bdBool(row[6]), salt: this.str(row[8]), hash: this.str(row[9]), dibuat: this.str(row[10]),
      tampil: row.length < 12 || row[11] === '' || row[11] === null ? true : bdBool(row[11]) };
    var np = this.str(row[7]);
    if (np) { // password diisi manual di spreadsheet -> di-hash lalu dikosongkan
      u.salt = Utilities.getUuid(); u.hash = BD.sha256(u.salt + '|' + np); u.mustChange = true;
      sh.getRange(r + 1, 7, 1, 4).setValues([[true, '', u.salt, u.hash]]); dirty = true;
    } else if (!u.hash) { // akun baru diketik manual tanpa password -> pakai password awal
      u.salt = Utilities.getUuid(); u.hash = BD.sha256(u.salt + '|' + BD.defaultPassword(u.nama)); u.mustChange = true;
      sh.getRange(r + 1, 7, 1, 4).setValues([[true, '', u.salt, u.hash]]); dirty = true;
    }
    out.push(u);
  }
  if (dirty) this.invalidate();
  this._users = out; return out;
};
SheetDB.prototype.saveUser = function (u, isNew) {
  var sh = this.sheet(TAB_USERS);
  var row = [u.username, u.nama, u.kode, u.kelas, u.role, !!u.aktif, !!u.mustChange, '', u.salt, u.hash, u.dibuat || '', u.tampil !== false];
  if (isNew || !u._row) {
    sh.appendRow(row); u._row = sh.getLastRow();
    sh.getRange(u._row, 6, 1, 2).insertCheckboxes(); sh.getRange(u._row, 12).insertCheckboxes(); sh.getRange(u._row, 12).setValue(u.tampil !== false);
    if (this._users) this._users.push(u);
  } else sh.getRange(u._row, 1, 1, row.length).setValues([row]);
  if (u._renamed) { this.renameEverywhere(u._renamed, u.username); this.renameOvertime(u._renamed, u.username); this.renameOvertime(u._renamed, u.username, TAB_EV); delete u._renamed; }
  this.invalidate();
  if (u._viewDirty) { delete u._viewDirty; this._users = null; this.refreshViews(); }
};
SheetDB.prototype.refreshViews = function () { var self = this; this.monthSheets().forEach(function (s) { self.markView(s.getName()); }); };
SheetDB.prototype.renameUser = function () { /* dikerjakan di saveUser via _renamed */ };
SheetDB.prototype.renameEverywhere = function (a, b) {
  var self = this;
  this.monthSheets().forEach(function (sh) {
    var n = sh.getLastRow(); if (n < 3) return;
    var col = sh.getRange(3, 1, n - 2, 1).getValues();
    col.forEach(function (c, i) { if (self.str(c[0]).toLowerCase() === a) sh.getRange(i + 3, 1).setValue(b); });
  });
  var rs = this.sheet(TAB_REQ), m = rs.getLastRow();
  if (m > 1) {
    var vals = rs.getRange(2, 1, m - 1, REQ_COLS.length).getValues(), ch = false;
    vals.forEach(function (r) { if (r[2] === a) { r[2] = b; ch = true; } if (r[8] === a) { r[8] = b; ch = true; } });
    if (ch) rs.getRange(2, 1, m - 1, REQ_COLS.length).setValues(vals);
  }
};
SheetDB.prototype.renameOvertime = function (a, b, tab) {
  var sh = this.sheet(tab || TAB_OT); if (!sh || sh.getLastRow() < 2) return;
  var col = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues();
  col.forEach(function (c, i) { if (String(c[0]).toLowerCase() === a) sh.getRange(i + 2, 2).setValue(b); });
};
SheetDB.prototype.deleteUser = function (un) {
  var u = this.users().filter(function (x) { return x.username === un; })[0];
  if (u) this.sheet(TAB_USERS).deleteRow(u._row);
  this._users = null; this.invalidate();
};

/* ---- month tabs ---- */
SheetDB.prototype.monthSheets = function () {
  return this.ss.getSheets().filter(function (s) { return /^\d{4}-\d{2}$/.test(s.getName()); });
};
SheetDB.prototype.readMonth = function (sh) {
  var v = sh.getDataRange().getValues(); if (v.length < 3) return {};
  var head = v[0], cols = [], out = {};
  for (var c = 2; c < head.length; c++) { var d = parseInt(head[c], 10); if (d >= 1 && d <= 31 && String(head[c]).trim() == d) cols.push([c, d]); }
  for (var r = 2; r < v.length; r++) {
    var un = this.str(v[r][0]).toLowerCase(); if (!un) continue;
    var row = out[un] || (out[un] = {});
    for (var i = 0; i < cols.length; i++) {
      var code = this.str(v[r][cols[i][0]]).toUpperCase();
      if (code) row[cols[i][1]] = code;
    }
  }
  return out;
};
SheetDB.prototype.month = function (ym) { var sh = this.sheet(ym); return sh ? this.readMonth(sh) : {}; };
SheetDB.prototype.ensureMonth = function (ym, users) {
  var sh = this.sheet(ym); if (sh) return sh;
  var p = ym.split('-').map(Number), n = new Date(p[0], p[1], 0).getDate();
  // letakkan tab bulan setelah tab bulan terakhir yang lebih awal
  var idx = 0, all = this.ss.getSheets();
  for (var i = 0; i < all.length; i++) { var nm = all[i].getName().replace(VIEW_PREFIX, ''); if (/^\d{4}-\d{2}$/.test(nm) && nm < ym) idx = i + 1; }
  if (!idx) idx = all.length;
  sh = this.ss.insertSheet(ym, idx);
  var head = ['Username', 'Nama'], wk = ['', ''];
  for (var d = 1; d <= n; d++) { head.push(d); wk.push(DAY_NAMES[new Date(p[0], p[1] - 1, d).getDay()]); }
  head.push('Shift'); wk.push('');
  sh.getRange(1, 1, 2, head.length).setValues([head, wk]).setFontWeight('bold').setHorizontalAlignment('center').setBackground('#F1F4FB');
  sh.getRange(1, 1, 2, 2).setHorizontalAlignment('left');
  var hb = [[], []], hf = [[], []];
  for (d = 1; d <= n; d++) { var w = new Date(p[0], p[1] - 1, d).getDay(), we = w === 0 || w === 5 || w === 6;
    for (var q = 0; q < 2; q++) { hb[q].push(we ? '#DCE5FB' : '#F1F4FB'); hf[q].push(we ? '#2B50A8' : '#000000'); } }
  sh.getRange(1, 3, 2, n).setBackgrounds(hb).setFontColors(hf);
  sh.setFrozenRows(2); sh.setFrozenColumns(2);
  sh.setColumnWidth(1, 90); sh.setColumnWidth(2, 110);
  sh.setColumnWidths(3, n, 44); sh.setColumnWidth(n + 3, 56);
  var act = BD.sortUsers(users || this.users(), this.rules()).filter(function (u) { return u.aktif; });
  if (act.length) {
    sh.getRange(3, 1, act.length, 2).setValues(act.map(function (u) { return [u.username, u.nama]; }));
    var lastCol = bdCol(n + 2);
    sh.getRange(3, n + 3, act.length, 1).setFormulas(act.map(function (u, r) { return ['=SUMPRODUCT(--ISNUMBER(MATCH(C' + (r + 3) + ':' + lastCol + (r + 3) + ',{"AM","MD","MD1","MD2","PM","EV","O"},0)))']; }));
  }
  var rng = sh.getRange(3, 3, Math.max(act.length, 1) + 60, n), rules = [];
  for (var code in CODE_COLORS) rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(code)
    .setBackground(CODE_COLORS[code][0]).setFontColor(CODE_COLORS[code][1]).setRanges([rng]).build());
  sh.setConditionalFormatRules(rules);
  rng.setHorizontalAlignment('center').setFontWeight('bold');
  sh.getRange(3, 3, Math.max(act.length, 1) + 60, n).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(BD.CODES, true).setAllowInvalid(true).build());
  return sh;
};
function bdCol(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
SheetDB.prototype.shiftFormula = function (sh, row, n) {
  var rg = 'C' + row + ':' + bdCol(n + 2) + row;
  sh.getRange(row, n + 3).setFormula('=SUMPRODUCT(--ISNUMBER(MATCH(' + rg + ',{"AM","MD","MD1","MD2","PM","EV","O"},0)))');
};
SheetDB.prototype.setCells = function (ym, changes, users) {
  var sh = this.ensureMonth(ym, users), self = this;
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], colOf = {}, n = 0;
  for (var c = 2; c < head.length; c++) { var d = parseInt(head[c], 10); if (d >= 1 && d <= 31) { colOf[d] = c + 1; n++; } }
  var last = sh.getLastRow(), names = last >= 3 ? sh.getRange(3, 1, last - 2, 1).getValues().map(function (r) { return self.str(r[0]).toLowerCase(); }) : [];
  var byName = {}; (users || this.users()).forEach(function (u) { byName[u.username] = u; });
  changes.forEach(function (ch) {
    if (names.indexOf(ch.u) < 0) {
      var nr = 3 + names.length;
      sh.getRange(nr, 1, 1, 2).setValues([[ch.u, (byName[ch.u] || {}).nama || ch.u]]); self.shiftFormula(sh, nr, n); names.push(ch.u);
    }
    if (!colOf[ch.d]) throw new Error('Kolom tanggal ' + ch.d + ' tidak ada di tab ' + ym);
  });
  if (changes.length === 1) {
    var one = changes[0]; sh.getRange(3 + names.indexOf(one.u), colOf[one.d]).setValue(one.code || '');
  } else if (changes.length) {
    var rng = sh.getRange(3, 3, names.length, n), vals = rng.getValues();
    changes.forEach(function (ch) { vals[names.indexOf(ch.u)][colOf[ch.d] - 3] = ch.code || ''; });
    rng.setValues(vals);
  }
  this.patchCells(ym, changes);
  this.markView(ym);
};

/* ---- libur, aturan, request ---- */
SheetDB.prototype.holidays = function () {
  var sh = this.sheet(TAB_HOL), v = sh.getDataRange().getValues(), out = [];
  for (var r = 1; r < v.length; r++) { var s = this.str(v[r][0]); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) out.push(s); }
  return out;
};
SheetDB.prototype.setHoliday = function (date, on, ket) {
  var sh = this.sheet(TAB_HOL), v = sh.getDataRange().getValues();
  for (var r = v.length - 1; r >= 1; r--) if (this.str(v[r][0]) === date) { if (on) { this.invalidate(); return; } sh.deleteRow(r + 1); }
  if (on) { sh.appendRow([date, ket || '']); sh.getRange(sh.getLastRow(), 1).setNumberFormat('@').setValue(date); }
  this.invalidate();
  this.markView(date.slice(0, 7));
};
SheetDB.prototype.rules = function () {
  var R = BD.defRules(), sh = this.sheet(TAB_RULES); if (!sh) return R;
  var v = sh.getDataRange().getValues(), inSp = false, spIx = {};
  for (var r = 1; r < v.length; r++) {
    var k = this.str(v[r][0]);
    if (k === 'Jam kerja khusus (nama periode)') { inSp = true; continue; }
    if (inSp) {   // baris: Nama | Dari | Sampai | Kode | Mulai | Selesai
      if (!k) continue;
      var a = this.str(v[r][1]), b = this.str(v[r][2]) || a, c = this.str(v[r][3]).toUpperCase(), t1 = this.time(v[r][4]), t2 = this.time(v[r][5]);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b) || BD.SP_CODES.indexOf(c) < 0 || !/^\d{2}:\d{2}$/.test(t1) || !/^\d{2}:\d{2}$/.test(t2)) continue;
      var key = k + '|' + a + '|' + b, p = spIx[key];
      if (!p) { p = spIx[key] = { nama: k, dari: a, sampai: b, jam: {} }; R.special.push(p); }
      p.jam[c] = [t1, t2];
      continue;
    }
    if (['AM', 'MD', 'MD1', 'MD2', 'PM'].indexOf(k) >= 0) {
      R[k] = { wd: [this.time(v[r][1]), this.time(v[r][2])], we: [this.time(v[r][3]), this.time(v[r][4])] };
    } else if (k === 'EV' || k === 'O') R[k] = { h: +v[r][5] || 0 };
    else if (k === 'Jam standar per shift') R.std = +v[r][1] || 8;
    else if (k === 'Casual dihitung lembur') R.lemCasual = bdBool(v[r][1]);
    else if (k === 'Lembur otomatis shift panjang') R.autoLem = bdBool(v[r][1]);
    else if (k === 'Versi terbaru') R.app.latest = this.str(v[r][1]);
    else if (k === 'Versi minimal (wajib update)') R.app.min = this.str(v[r][1]);
    else if (k === 'Link APK') R.app.url = this.str(v[r][1]);
    else if (k === 'Catatan update') R.app.notes = this.str(v[r][1]);
    else if (k === 'Daftar kelas') R.classes = this.str(v[r][1]).split(',').map(function (s) { return s.trim(); }).filter(String);
    else if (k === 'Kunci member') R.locks.members = this.str(v[r][1]).toLowerCase().split(',').map(function (s) { return s.trim(); }).filter(String);
    else if (k === 'Urutan member') R.urut = this.str(v[r][1]).toLowerCase().split(',').map(function (s) { return s.trim(); }).filter(String);
    else if (k === 'Kunci kode shift') R.locks.codes = this.str(v[r][1]).toUpperCase().split(',').map(function (s) { return s.trim(); }).filter(String);
  }
  return R;
};
SheetDB.prototype.saveRules = function (R) {
  var sh = this.sheet(TAB_RULES) || this.ss.insertSheet(TAB_RULES); sh.clear();
  var rows = [['Kode', 'Sen–Kam Mulai', 'Sen–Kam Selesai', 'Jum–Min & Libur Mulai', 'Jum–Min & Libur Selesai', 'Durasi tetap (jam)']];
  ['AM', 'MD', 'MD1', 'MD2', 'PM'].forEach(function (k) { rows.push([k, R[k].wd[0], R[k].wd[1], R[k].we[0], R[k].we[1], '']); });
  rows.push(['EV', '', '', '', '', R.EV.h]); rows.push(['O', '', '', '', '', R.O.h]);
  sh.getRange(2, 2, 5, 4).setNumberFormat('@');
  sh.getRange(1, 1, rows.length, 6).setValues(rows);
  sh.getRange(10, 1, 5, 2).setValues([['Pengaturan', 'Nilai'], ['Jam standar per shift', R.std], ['Casual dihitung lembur', !!R.lemCasual], ['Daftar kelas', R.classes.join(', ')], ['Lembur otomatis shift panjang', R.autoLem !== false]]);
  sh.getRange(12, 2).insertCheckboxes(); sh.getRange(12, 2).setValue(!!R.lemCasual);
  sh.getRange(14, 2).insertCheckboxes(); sh.getRange(14, 2).setValue(R.autoLem !== false);
  var ap = R.app || {};
  sh.getRange(18, 2, 3, 1).setNumberFormat('@');
  sh.getRange(17, 1, 5, 2).setValues([['Update aplikasi', 'Nilai'], ['Versi terbaru', ap.latest || ''], ['Versi minimal (wajib update)', ap.min || ''], ['Link APK', ap.url || ''], ['Catatan update', ap.notes || '']]);
  sh.getRange(17, 1, 1, 2).setFontWeight('bold').setBackground('#F1F4FB');
  sh.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#F1F4FB');
  sh.getRange(10, 1, 1, 2).setFontWeight('bold').setBackground('#F1F4FB');
  sh.getRange(16, 1).setValue('Catatan: EV = Event (default 14.00 + jam EV; jam khusus per orang di tab Jam Event), O = Office. Kode OFF/I/C/X tidak dihitung shift. Lembur otomatis = jam shift di atas jam standar (mis. PM Jum–Min). Lembur tambahan dicatat di tab Lembur, per jam penuh, di luar jam shift.');
  var L = R.locks || {};
  sh.getRange(23, 1, 4, 2).setValues([['Kunci jadwal', 'Nilai'], ['Kunci member', (L.members || []).join(', ')], ['Kunci kode shift', (L.codes || []).join(', ')], ['Urutan member', (R.urut || []).join(', ')]]);
  sh.getRange(23, 1, 1, 2).setFontWeight('bold').setBackground('#F1F4FB');
  sh.getRange(22, 1).setValue('Kunci: username member (semua tanggalnya tidak bisa diubah) dan kode shift (sel berisi kode itu tidak bisa diubah). Pisahkan dengan koma.');
  var sp = [['Jam kerja khusus (nama periode)', 'Dari (YYYY-MM-DD)', 'Sampai', 'Kode', 'Mulai', 'Selesai']];
  (R.special || []).forEach(function (p) { Object.keys(p.jam).forEach(function (c) { sp.push([p.nama, p.dari, p.sampai, c, p.jam[c][0], p.jam[c][1]]); }); });
  sh.getRange(27, 1).setValue('Jam kerja khusus: jam shift berbeda untuk rentang tanggal (mis. hari besar). Diatur dari aplikasi: Akun → Jam kerja khusus. Satu baris per shift.');
  sh.getRange(28, 1, sp.length, 6).setNumberFormat('@').setValues(sp);
  sh.getRange(28, 1, 1, 6).setFontWeight('bold').setBackground('#FFF1DC');
  sh.setColumnWidths(1, 6, 150);
  this.invalidate();
};
SheetDB.prototype.requests = function () {
  if (this._reqs) return this._reqs;
  var sh = this.sheet(TAB_REQ), v = sh.getDataRange().getValues(), out = [], self = this;
  for (var r = 1; r < v.length; r++) {
    if (!self.str(v[r][0])) continue;
    var o = { _row: r + 1 };
    REQ_KEYS.forEach(function (k, i) {
      var x = v[r][i];
      o[k] = (Object.prototype.toString.call(x) === '[object Date]' && (k === 'dibuat' || k === 'pada')) ? x.toISOString() : self.str(x);
    });
    out.push(o);
  }
  this._reqs = out; return out;
};
SheetDB.prototype.reqRow = function (q) { return REQ_KEYS.map(function (k) { return q[k] || ''; }); };
SheetDB.prototype.addRequest = function (q) {
  var sh = this.sheet(TAB_REQ); sh.appendRow(this.reqRow(q));
  var row = sh.getLastRow(); sh.getRange(row, 1, 1, REQ_COLS.length).setNumberFormat('@').setValues([this.reqRow(q)]);
  this._reqs = null; this.invalidate();
};
SheetDB.prototype.updateRequest = function (q) {
  this.sheet(TAB_REQ).getRange(q._row, 1, 1, REQ_COLS.length).setValues([this.reqRow(q)]);
  this.invalidate();
};
SheetDB.prototype.lembur = function () {
  var sh = this.sheet(TAB_OT); if (!sh) return [];
  var v = sh.getDataRange().getValues(), out = [], self = this;
  for (var r = 1; r < v.length; r++) {
    var t = self.str(v[r][0]), u = self.str(v[r][1]).toLowerCase(), jam = parseInt(v[r][4], 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || !u || !(jam > 0)) continue;
    var o = { _row: r + 1 };
    OT_KEYS.forEach(function (k, i) { o[k] = (k === 'pada' && Object.prototype.toString.call(v[r][i]) === '[object Date]') ? v[r][i].toISOString() : (k === 'mulai' || k === 'selesai') ? (v[r][i] === '' ? '' : self.time(v[r][i])) : self.str(v[r][i]); });
    o.tanggal = t; o.username = u; o.jam = jam; o.posisi = o.posisi === 'sesudah' || o.posisi === 'keduanya' ? o.posisi : 'sebelum';
    var aw = parseInt(o.awal, 10), ak = parseInt(o.akhir, 10);
    if (o.posisi === 'keduanya' && aw >= 0 && ak >= 0 && aw + ak === jam) { o.awal = aw; o.akhir = ak; }
    else { if (o.posisi === 'keduanya') o.posisi = 'sebelum'; o.awal = o.posisi === 'sebelum' ? jam : 0; o.akhir = o.posisi === 'sesudah' ? jam : 0; }
    out.push(o);
  }
  return out;
};
SheetDB.prototype.setOvertime = function (e) {
  bdEnsureBase(this.ss, this);
  var sh = this.sheet(TAB_OT), v = sh.getDataRange().getValues();
  for (var r = v.length - 1; r >= 1; r--) if (this.str(v[r][0]) === e.tanggal && this.str(v[r][1]).toLowerCase() === e.username) sh.deleteRow(r + 1);
  if (e.jam > 0) {
    var row = OT_KEYS.map(function (k) { return e[k] === undefined ? '' : e[k]; });
    var n = sh.getLastRow() + 1; sh.getRange(n, 1, 1, row.length).setNumberFormat('@').setValues([row.map(String)]);
    sh.getRange(n, 5).setNumberFormat('0').setValue(e.jam);
  }
  // catatan kecil di sel jadwal bulan
  try {
    var ym = e.tanggal.slice(0, 7), ms = this.sheet(ym);
    if (ms) {
      var mv = ms.getDataRange().getValues(), col = -1, rowN = -1, d = +e.tanggal.slice(8, 10);
      for (var c = 2; c < mv[0].length; c++) if (parseInt(mv[0][c], 10) === d) col = c + 1;
      for (var q = 2; q < mv.length; q++) if (this.str(mv[q][0]).toLowerCase() === e.username) rowN = q + 1;
      if (col > 0 && rowN > 0) ms.getRange(rowN, col).setNote(e.jam > 0 ? 'Lembur +' + e.jam + ' jam' + (e.mulai ? ' (' + e.mulai + '–' + e.selesai + ')' : '') + (e.ket ? '\n' + e.ket : '') : '');
    }
  } catch (x) {}
  this.invalidate();
  this.markView(e.tanggal.slice(0, 7));
};

SheetDB.prototype.events = function () {
  var sh = this.sheet(TAB_EV); if (!sh) return [];
  var v = sh.getDataRange().getValues(), out = [], self = this;
  for (var r = 1; r < v.length; r++) {
    var t = self.str(v[r][0]), u = self.str(v[r][1]).toLowerCase(), a = v[r][3] === '' ? '' : self.time(v[r][3]), b = v[r][4] === '' ? '' : self.time(v[r][4]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || !u || !/^\d{2}:\d{2}$/.test(a) || !/^\d{2}:\d{2}$/.test(b)) continue;
    out.push({ tanggal: t, username: u, nama: self.str(v[r][2]), mulai: a, selesai: b, oleh: self.str(v[r][5]), pada: self.str(v[r][6]) });
  }
  return out;
};
SheetDB.prototype.setEvent = function (e) {
  bdEnsureBase(this.ss, this);
  var sh = this.sheet(TAB_EV), v = sh.getDataRange().getValues();
  for (var r = v.length - 1; r >= 1; r--) if (this.str(v[r][0]) === e.tanggal && this.str(v[r][1]).toLowerCase() === e.username) sh.deleteRow(r + 1);
  if (e.mulai) { var row = EV_KEYS.map(function (k) { return String(e[k] === undefined ? '' : e[k]); }); sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]); }
  this.invalidate();
  this.markView(e.tanggal.slice(0, 7));
};

SheetDB.prototype.lock = function (fn) {
  var l = LockService.getScriptLock(); l.waitLock(20000);
  try { this._users = null; this._reqs = null; return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); }
};
SheetDB.prototype.snapshot = function () {
  if (this._snap) return this._snap;
  var s = bdSnapGet();
  if (s) { s.users = this.users(); this._snap = s; return s; }
  var months = {}, self = this;
  this.monthSheets().forEach(function (sh) { months[sh.getName()] = self.readMonth(sh); });
  var snap = { months: months, holidays: this.holidays(), rules: this.rules(), lembur: this.lembur().map(function (l) { var o = {}; OT_KEYS.forEach(function (k) { o[k] = l[k]; }); return o; }), events: this.events(), requests: this.requests().map(function (r) { var o = {}; REQ_KEYS.forEach(function (k) { o[k] = r[k]; }); return o; }) };
  snap.stamp = Date.now();
  bdSnapPut(snap);
  snap.users = this.users(); this._snap = snap;
  return snap;
};

/* ---- tab tampilan format Excel (hanya untuk dilihat / dicetak) — versi cepat, semua format sekaligus ---- */
SheetDB.prototype.renderView = function (ym, noMirror) {
  if (!/^\d{4}-\d{2}$/.test(ym)) return;
  var p = ym.split('-').map(Number), y = p[0], m = p[1], n = new Date(y, m, 0).getDate();
  var ctx = { months: {}, holidays: this.holidays(), rules: this.rules(), users: this.users(), lembur: this.lembur(), events: this.events() };
  ctx.months[ym] = this.month(ym);
  var users = BD.sortUsers(ctx.users, ctx.rules).filter(function (u) { return u.tampil !== false && (u.aktif || ctx.months[ym][u.username]); });
  ctx._li = BD.indexLembur(ctx.lembur); var li = ctx._li;
  var name = VIEW_PREFIX + ym, sh = this.sheet(name), fresh = false;
  if (!sh) {
    var all = this.ss.getSheets(), idx = all.length;
    for (var i = 0; i < all.length; i++) if (all[i].getName() === ym) idx = i + 1;
    sh = this.ss.insertSheet(name, idx); fresh = true;
  }
  var W = 21, BLUE = '#C9D7F5', GREY = '#BDBDBD', rows = [], bg = [], fc = [], fw = [], borders = [], map = [];
  function line(fill) { var v = [], b = [], c = [], w = []; for (var k = 0; k < W; k++) { v.push(''); b.push(fill || '#ffffff'); c.push('#000000'); w.push('normal'); } rows.push(v); bg.push(b); fc.push(c); fw.push(w); return rows.length - 1; }
  var t = line(BLUE); rows[t][0] = 'SCHEDULE ' + MS_UP[m - 1] + ' ' + y + ' BLUE DOORS SURABAYA'; fw[t][0] = 'bold';
  function block(d1, d2, total) {
    var r1 = line(), r2 = line(BLUE), cnt = d2 - d1 + 1, last = total ? 21 : 19;
    rows[r2][0] = 'NAME'; fw[r1][0] = fw[r2][0] = 'bold';
    for (var d = d1; d <= d2; d++) {
      var c = 1 + d - d1, red = BD.isWE(y, m, d) || ctx.holidays.indexOf(BD.dstr(y, m, d)) >= 0;
      rows[r1][c] = DAY_EN[new Date(y, m - 1, d).getDay()]; rows[r2][c] = d; fw[r1][c] = fw[r2][c] = 'bold';
      if (red) fc[r1][c] = fc[r2][c] = '#C00000';
    }
    rows[r1][18] = 'JUMLAH'; rows[r2][17] = 'LEMBUR'; rows[r2][18] = 'SHIFT';
    if (total) { rows[r1][19] = 'TOTAL'; rows[r2][19] = 'LEMBUR'; rows[r2][20] = 'SHIFT'; }
    for (var k = 17; k < last; k++) { bg[r1][k] = bg[r2][k] = BLUE; fw[r1][k] = fw[r2][k] = 'bold'; }
    var first = rows.length;
    users.forEach(function (u) {
      var r = line(), row = ctx.months[ym][u.username] || {};
      map.push([r + 1, u.username, d1, d2]);
      rows[r][0] = String(u.nama).toUpperCase(); fw[r][0] = 'bold';
      for (var d = d1; d <= d2; d++) {
        var cc = 1 + d - d1, code = row[d] || '', e = li[u.username + '|' + BD.dstr(y, m, d)], col = CODE_COLORS[code];
        rows[r][cc] = code === 'OFF' || code === 'X' ? '' : (code + (e && code ? ' +' + e.jam : ''));
        fw[r][cc] = 'bold'; if (col) { bg[r][cc] = col[0]; fc[r][cc] = col[1]; }
      }
      var s = BD.rangeStats(u.username, y, m, d1, d2, ctx); rows[r][17] = s.lemJ; rows[r][18] = s.shift;
      if (total) { var tt = BD.monthStats(u.username, y, m, ctx); rows[r][19] = tt.lemJ; rows[r][20] = tt.shift; }
      for (var k2 = 17; k2 < last; k2++) { bg[r][k2] = GREY; fw[r][k2] = 'bold'; }
    });
    borders.push([r1 + 1, 1, 2 + users.length, 1 + cnt], [r1 + 1, 18, 2 + users.length, last - 17]);
    var sp = line(BLUE);
  }
  block(1, 15, false); block(16, n, true);
  var R = ctx.rules, lgStart = rows.length;
  [['MON - THU (WEEKDAYS)', '', 'FRI - SUN & PUBLIC HOLIDAY', ''],
   ['AM', R.AM.wd.join(' - '), 'AM', R.AM.we.join(' - ')], ['MD1', R.MD1.wd.join(' - '), 'MD', R.MD.we.join(' - ')],
   ['MD2', R.MD2.wd.join(' - '), 'PM', R.PM.we.join(' - ')], ['PM', R.PM.wd.join(' - '), 'EV', 'jam sesuai event'],
   ['C. ORDER', '22:00', 'C. ORDER', '22:00'], ['C. AREA', '22:00', 'C. AREA', '22:00']].forEach(function (l, i) {
    var r = line(); rows[r][1] = l[0]; rows[r][3] = l[1]; rows[r][7] = l[2]; rows[r][9] = l[3];
    [1, 3, 7, 9].forEach(function (c) { fw[r][c] = 'bold'; });
  });
  borders.push([lgStart + 1, 2, 7, 4], [lgStart + 1, 8, 7, 4]);
  var ms = ym + '-01', me = ym + '-' + ('0' + n).slice(-2);
  (R.special || []).filter(function (p) { return p.sampai >= ms && p.dari <= me; }).forEach(function (p) {
    var r = line(); fw[r][1] = 'bold'; fc[r][1] = '#B45309';
    rows[r][1] = 'JAM KHUSUS ' + p.nama.toUpperCase() + ' (' + p.dari.slice(8) + '/' + p.dari.slice(5, 7) + ' – ' + p.sampai.slice(8) + '/' + p.sampai.slice(5, 7) + '): ' +
      Object.keys(p.jam).map(function (c) { return c + ' ' + p.jam[c][0] + ' - ' + p.jam[c][1]; }).join(' · ');
  });
  var f = line(); rows[f][1] = 'Kode shift bisa diketik langsung di tabel ini (AM, MD1, MD2, MD, PM, EV, O, I, OFF, X = Request off; hapus = kosong). Lembur diatur di aplikasi. "+2" = lembur tambahan 2 jam. LEMBUR dalam jam.'; fc[f][1] = '#666666';
  var H = rows.length;
  var pack = { rows: rows, bg: bg, fc: fc, fw: fw, borders: borders, f: f, W: W };
  bdWriteView(sh, fresh, pack);
  try { PropertiesService.getScriptProperties().setProperty('BD_MAP_' + ym, JSON.stringify(map)); } catch (x) {}
  if (!noMirror) bdMirrorView(ym, y, m, pack);
};

/* ---- menulis tabel Tampilan (nilai + format) ke satu sheet ---- */
function bdWriteView(sh, fresh, P) {
  var rows = P.rows, H = rows.length, W = P.W, f = P.f;
  sh.clear();
  try { sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart(); } catch (x) {}
  var rg = sh.getRange(1, 1, H, W);
  rg.setNumberFormat('@').setValues(rows.map(function (r) { return r.map(function (x) { return x === '' ? '' : String(x); }); }));
  rg.setBackgrounds(P.bg).setFontColors(P.fc).setFontWeights(P.fw).setFontFamily('Arial').setFontSize(9).setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.getRange(1, 1, 1, W).merge();
  P.borders.forEach(function (b) { sh.getRange(b[0], b[1], b[2], b[3]).setBorder(true, true, true, true, true, true); });
  sh.getRange(f + 1, 2).setHorizontalAlignment('left');
  if (fresh) { sh.setColumnWidth(1, 96); sh.setColumnWidths(2, 16, 46); sh.setColumnWidths(18, 4, 58); sh.setColumnWidths(4, 1, 46); sh.setTabColor('#2B50A8'); }   // tanpa freeze: baris judul digabung A:U
}

/* =====================================================================
 * Spreadsheet TAMPILAN (spreadsheet ke-2, hanya untuk dilihat)
 * Tab dinamai "DES 2026", "JAN 2027", … dan diurutkan otomatis.
 * ===================================================================== */
function bdMirrorId() { try { return PropertiesService.getScriptProperties().getProperty('BD_MIRROR_ID') || ''; } catch (x) { return ''; } }
function bdMirrorName(y, m) { return MS_UP[m - 1] + ' ' + y; }
function bdMirrorKey(name) { var p = String(name).split(' '), i = MS_UP.indexOf(p[0]); return (p.length === 2 && i >= 0 && /^\d{4}$/.test(p[1])) ? Number(p[1]) * 100 + i + 1 : 0; }
function bdMirrorView(ym, y, m, P) {
  var id = bdMirrorId(); if (!id) return;
  try {
    var ms = SpreadsheetApp.openById(id), name = bdMirrorName(y, m), sh = ms.getSheetByName(name), fresh = false;
    if (!sh) {
      var key = y * 100 + m, all = ms.getSheets(), idx = 0;
      for (var i = 0; i < all.length; i++) { var k = bdMirrorKey(all[i].getName()); if (k && k < key) idx = i + 1; }
      sh = ms.insertSheet(name, idx); fresh = true;
      sh.setHiddenGridlines(true);
      ms.getSheets().forEach(function (s) { if (!bdMirrorKey(s.getName()) && s.getLastRow() === 0 && ms.getSheets().length > 1) ms.deleteSheet(s); });
    }
    if (P.f !== undefined) P.rows[P.f][1] = 'Sinkron dua arah dengan aplikasi Blue Doors Shift · ' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') + ' WIB. Ketik kode shift langsung di tabel (AM, MD1, MD2, MD, PM, EV, O, I, OFF, X = Request off; hapus = kosong). Lembur diatur di aplikasi. "+2" = lembur 2 jam.';
    bdWriteView(sh, fresh, P);
  } catch (x) { try { PropertiesService.getScriptProperties().setProperty('BD_MIRROR_ERR', String(x && x.message || x)); } catch (y2) {} }
}
function menuHubungkanTampilan() {
  var ui = SpreadsheetApp.getUi(), cur = bdMirrorId();
  var r = ui.prompt('Hubungkan spreadsheet Tampilan', (cur ? 'Sekarang terhubung ke ID: ' + cur + '\n\n' : '') + 'Tempel link spreadsheet ke-2 (yang hanya untuk tampilan). Kosongkan lalu OK untuk memutus.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var t = r.getResponseText().trim(), pr = PropertiesService.getScriptProperties();
  if (!t) { pr.deleteProperty('BD_MIRROR_ID'); bdEnsureMirrorTrigger(); ui.alert('Spreadsheet Tampilan diputus. Spreadsheet ke-2 tidak lagi diperbarui.'); return; }
  var mm = t.match(/\/d\/([\w-]{20,})/), id = mm ? mm[1] : t;
  if (id === SpreadsheetApp.getActiveSpreadsheet().getId()) { ui.alert('Itu spreadsheet ini sendiri. Buat/pakai spreadsheet lain untuk Tampilan.'); return; }
  try { var ms = SpreadsheetApp.openById(id); } catch (x) { ui.alert('Spreadsheet tidak bisa dibuka. Pastikan link benar dan Anda pemiliknya / editor.'); return; }
  pr.setProperty('BD_MIRROR_ID', id); pr.deleteProperty('BD_MIRROR_ERR'); pr.setProperty('BD_MAIN_ID', SpreadsheetApp.getActiveSpreadsheet().getId()); bdEnsureMirrorTrigger();
  bdRefreshAllViews();
  ui.alert('Terhubung ke "' + ms.getName() + '".\nSemua bulan sudah dikirim. Selanjutnya diperbarui otomatis (± 1 menit setelah ada perubahan).\nKode shift juga bisa diketik langsung di spreadsheet ke-2, dan akan masuk ke aplikasi.');
}

/* =====================================================================
 * Update otomatis dari GitHub (repo publik berisi version.json, web/Index.html, apk/, server/Code.gs)
 * ===================================================================== */
var BD_GH_REPO_DEFAULT = 'falassp-gif/blue-doors-shift';
function bdGhRepo() { try { return PropertiesService.getScriptProperties().getProperty('BD_GH_REPO') || BD_GH_REPO_DEFAULT; } catch (x) { return BD_GH_REPO_DEFAULT; } }
function bdGhRaw(path) { return 'https:' + '/' + '/raw.githubusercontent.com/' + bdGhRepo() + '/main/' + path; }
function bdGhManifest(force) {
  var cache = CacheService.getScriptCache(), c = !force && cache.get('bd_gh_manifest');
  if (c) return JSON.parse(c);
  var r = UrlFetchApp.fetch(bdGhRaw('version.json') + '?t=' + Date.now(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('GitHub version.json HTTP ' + r.getResponseCode());
  var j = JSON.parse(r.getContentText()); cache.put('bd_gh_manifest', JSON.stringify(j), 600); return j;
}
function bdGhWeb() {
  if (PropertiesService.getScriptProperties().getProperty('BD_GH_WEB') === 'off') return null;
  var m = bdGhManifest(false);
  if (!m || !m.web || !m.version) return null;
  if (m.server && BD.cmpVer(BD.VERSION, m.server) < 0) return null;   // server terlalu lama untuk versi web ini
  var cache = CacheService.getScriptCache(), key = 'bd_gh_web_' + m.version, n = +(cache.get(key + '_n') || 0);
  if (n) { var parts = []; for (var i = 0; i < n; i++) { var p = cache.get(key + '_' + i); if (p === null) { parts = null; break; } parts.push(p); } if (parts) return parts.join(''); }
  var r = UrlFetchApp.fetch(bdGhRaw(m.web) + '?v=' + encodeURIComponent(m.version), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  var h = r.getContentText('UTF-8'); if (h.indexOf('Blue Doors Shift') < 0) return null;
  try { var sz = 90000, cnt = Math.ceil(h.length / sz), o = {}; for (var k = 0; k < cnt; k++) o[key + '_' + k] = h.substr(k * sz, sz); o[key + '_n'] = String(cnt); cache.putAll(o, 1800); } catch (x) {}
  return h;
}
function menuCekGitHub() {
  var ui = SpreadsheetApp.getUi();
  try {
    var m = bdGhManifest(true), web = bdGhWeb();
    var srvOld = m.server && BD.cmpVer(BD.VERSION, m.server) < 0;
    ui.alert('Update dari GitHub (' + bdGhRepo() + ')',
      'Versi aplikasi terbaru: ' + m.version + (m.min ? ' (minimal ' + m.min + ')' : '') + '\n' +
      'Server Code.gs ini: ' + BD.VERSION + (m.server ? ' · dibutuhkan: ' + m.server : '') + '\n\n' +
      (srvOld ? 'PERLU UPDATE Code.gs: buka ' + 'https:' + '/' + '/github.com/' + bdGhRepo() + '/blob/main/server/Code.gs lalu salin isinya ke Code.gs, simpan, dan Deploy versi baru.\n\n' : '') +
      'Versi web (iPhone/browser): ' + (web ? 'otomatis memakai versi GitHub ' + m.version + '.' : 'memakai file Index.html di proyek ini.') +
      (m.notes ? '\n\nYang baru: ' + m.notes : ''), ui.ButtonSet.OK);
  } catch (x) { ui.alert('Belum bisa mengecek GitHub: ' + (x && x.message || x)); }
}

/* =====================================================================
 * Edit langsung di tabel Tampilan (tab "Tampilan YYYY-MM" di spreadsheet ini,
 * atau tab "DES 2026" dkk. di spreadsheet Tampilan ke-2) → masuk ke database & aplikasi.
 * ===================================================================== */
var BD_ALIAS = { 'LIBUR': 'OFF', 'RO': 'X', 'REQUEST OFF': 'X', 'REQ OFF': 'X', 'OFFICE': 'O', 'IZIN': 'I', 'EVENT': 'EV' };
function bdParseCode(v) {
  var t = String(v === undefined || v === null ? '' : v).toUpperCase().replace(/\s*\+\s*\d+\s*$/, '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (BD_ALIAS[t]) return BD_ALIAS[t];
  return BD.CODES.indexOf(t) >= 0 && t !== 'C' ? t : null;
}
/** sh = sheet tabel yang diedit, range = sel yang diubah. Mengembalikan jumlah perubahan, null jika bukan area jadwal. */
function bdViewEdit(db, ym, range) {
  var r0 = range.getRow(), c0 = range.getColumn(), vals = range.getValues();   // ambil isi dulu sebelum tab digambar ulang
  var pr = PropertiesService.getScriptProperties(), map = JSON.parse(pr.getProperty('BD_MAP_' + ym) || '[]');
  if (!map.length) { db.renderView(ym, true); map = JSON.parse(pr.getProperty('BD_MAP_' + ym) || '[]'); }   // peta baris belum ada → buat
  if (!map.length) return null;
  var byRow = {}; map.forEach(function (x) { byRow[x[0]] = x; });
  var cur = db.month(ym), changes = [], bad = 0, touched = false;
  for (var i = 0; i < vals.length && i < 200; i++) {
    var mp = byRow[r0 + i]; if (!mp) continue;
    for (var j = 0; j < vals[i].length && j < 31; j++) {
      var col = c0 + j, d = mp[2] + col - 2;
      if (col < 2 || d > mp[3]) continue;
      touched = true;
      var code = bdParseCode(vals[i][j]);
      if (code === null) { bad++; continue; }
      var old = ((cur[mp[1]] || {})[d]) || '';
      if (code !== old) { if (BD.isLockedCell(BD.lockOf(db.rules()), mp[1], old)) { bad++; continue; } changes.push({ u: mp[1], d: d, code: code }); }
    }
  }
  if (!touched) return null;
  if (changes.length) db.lock(function () { db.setCells(ym, changes, db.users()); });
  return { changed: changes.length, bad: bad };
}
function bdMainId() { try { return PropertiesService.getScriptProperties().getProperty('BD_MAIN_ID') || ''; } catch (x) { return ''; } }
/** pemicu edit (installable) untuk spreadsheet Tampilan ke-2 */
function bdMirrorOnEdit(e) {
  try {
    if (!e || !e.range) return;
    var sh = e.range.getSheet(), key = bdMirrorKey(sh.getName()); if (!key) return;
    var ym = Math.floor(key / 100) + '-' + ('0' + (key % 100)).slice(-2);
    var main = bdMainId() ? SpreadsheetApp.openById(bdMainId()) : SpreadsheetApp.getActiveSpreadsheet();
    var db = new SheetDB(main), res = bdViewEdit(db, ym, e.range);
    if (!res) return;
    db.renderView(ym);   // warnai ulang tab Tampilan + spreadsheet ke-2 (kode salah dikembalikan)
    if (res.bad) try { e.source.toast(res.bad + ' sel berisi kode yang tidak dikenal dan dikembalikan. Pakai: AM, MD1, MD2, MD, PM, EV, O, I, OFF, X.', 'Blue Doors', 6); } catch (x) {}
  } catch (x) { try { PropertiesService.getScriptProperties().setProperty('BD_MIRROR_ERR', 'edit: ' + (x && x.message || x)); } catch (y) {} }
}
function bdEnsureMirrorTrigger() {
  var pr = PropertiesService.getScriptProperties(), id = bdMirrorId(), cur = pr.getProperty('BD_MIRROR_TRG') || '';
  try { if (!pr.getProperty('BD_MAIN_ID')) pr.setProperty('BD_MAIN_ID', SpreadsheetApp.getActiveSpreadsheet().getId()); } catch (x) {}
  if (cur === id) return;
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'bdMirrorOnEdit') ScriptApp.deleteTrigger(t); });
    if (id) ScriptApp.newTrigger('bdMirrorOnEdit').forSpreadsheet(id).onEdit().create();
    if (id) pr.setProperty('BD_MIRROR_TRG', id); else pr.deleteProperty('BD_MIRROR_TRG');
  } catch (x) {}
}

/* ---- tab Tampilan diperbarui di belakang layar supaya simpan dari aplikasi tetap cepat ---- */
SheetDB.prototype.markView = function (ym) {
  try { var pr = PropertiesService.getScriptProperties(), s = pr.getProperty('BD_VIEW_DIRTY') || ''; if (s.split(',').indexOf(ym) < 0) pr.setProperty('BD_VIEW_DIRTY', (s ? s + ',' : '') + ym); bdEnsureTrigger(); } catch (x) {}
};
function bdRefreshViews() {
  bdEnsureTrigger(); bdEnsureMirrorTrigger();
  var pr = PropertiesService.getScriptProperties(), s = pr.getProperty('BD_VIEW_DIRTY') || '';
  if (!s) return; pr.deleteProperty('BD_VIEW_DIRTY');
  var db = new SheetDB(SpreadsheetApp.getActiveSpreadsheet()), t0 = Date.now(), left = [];
  s.split(',').filter(String).forEach(function (ym) { if (Date.now() - t0 > 50000) { left.push(ym); return; } try { db.renderView(ym); } catch (x) {} });
  if (left.length) pr.setProperty('BD_VIEW_DIRTY', left.join(','));
}
function bdEnsureTrigger() {
  var pr = PropertiesService.getScriptProperties(); if (pr.getProperty('BD_TRIGGER') === '3') return;
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'bdRefreshViews') ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('bdRefreshViews').timeBased().everyMinutes(1).create();   // cek tiap 1 menit (minimum Google)
    pr.setProperty('BD_TRIGGER', '3');
  } catch (x) {}
}

/* ---- tab dasar: dibuat otomatis jika hilang ---- */
function bdEnsureBase(ss, db) {
  var made = [], us = ss.getSheetByName(TAB_USERS);
  if (us && String(us.getRange(1, 12).getValue()) !== 'Tampil di Jadwal') {
    us.getRange(1, 12).setValue('Tampil di Jadwal').setFontWeight('bold').setBackground('#13245A').setFontColor('#FFFFFF');
    var n = us.getLastRow();
    if (n > 1) { var rg = us.getRange(2, 12, n - 1, 1); rg.insertCheckboxes(); rg.setValues(rg.getValues().map(function () { return [true]; })); }
    made.push('kolom Tampil di Jadwal');
  }
  if (!ss.getSheetByName(TAB_HOL)) {
    var h = ss.insertSheet(TAB_HOL); h.getRange(1, 1, 1, 2).setValues([['Tanggal (YYYY-MM-DD)', 'Keterangan']]).setFontWeight('bold').setBackground('#F1F4FB');
    h.getRange('A:A').setNumberFormat('@'); h.setColumnWidths(1, 2, 180); made.push(TAB_HOL);
  }
  if (!ss.getSheetByName(TAB_REQ)) {
    var q = ss.insertSheet(TAB_REQ); q.getRange(1, 1, 1, REQ_COLS.length).setValues([REQ_COLS]).setFontWeight('bold').setBackground('#13245A').setFontColor('#FFFFFF');
    q.setFrozenRows(1); q.getRange('A:N').setNumberFormat('@'); q.setColumnWidths(1, REQ_COLS.length, 115); made.push(TAB_REQ);
  }
  if (!ss.getSheetByName(TAB_RULES)) { (db || new SheetDB(ss)).saveRules(BD.defRules()); made.push(TAB_RULES); }
  if (!ss.getSheetByName(TAB_OT)) {
    var o = ss.insertSheet(TAB_OT); o.getRange(1, 1, 1, OT_COLS.length).setValues([OT_COLS]).setFontWeight('bold').setBackground('#13245A').setFontColor('#FFFFFF');
    o.setFrozenRows(1); o.getRange('A:D').setNumberFormat('@'); o.getRange('F:K').setNumberFormat('@'); o.setColumnWidths(1, OT_COLS.length, 110); o.setColumnWidth(9, 220);
    o.getRange(1, 5).setNote('Jam lembur per jam penuh (1, 2, 3, …). Di luar jam shift. Office hanya untuk keperluan khusus (isi Keterangan).');
    made.push(TAB_OT);
  }
  var ot = ss.getSheetByName(TAB_OT);
  if (ot && String(ot.getRange(1, 12).getValue()) !== 'Jam Awal') {
    ot.getRange(1, 12, 1, 2).setValues([['Jam Awal', 'Jam Akhir']]).setFontWeight('bold').setBackground('#13245A').setFontColor('#FFFFFF');
    ot.getRange(1, 6).setNote('Posisi: sebelum / sesudah / keduanya. Untuk "keduanya" isi Jam Awal (sebelum shift) dan Jam Akhir (sesudah shift); Jam Lembur = jumlah keduanya.');
  }
  if (!ss.getSheetByName(TAB_EV)) {
    var ev = ss.insertSheet(TAB_EV); ev.getRange(1, 1, 1, EV_COLS.length).setValues([EV_COLS]).setFontWeight('bold').setBackground('#13245A').setFontColor('#FFFFFF');
    ev.setFrozenRows(1); ev.getRange('A:G').setNumberFormat('@'); ev.setColumnWidths(1, EV_COLS.length, 110);
    ev.getRange(1, 4).setNote('Jam event khusus per orang per tanggal (format HH:MM). Kalau tidak ada baris di sini, EV memakai jam standar 14:00 + jam EV di tab Aturan.');
    made.push(TAB_EV);
  }
  return made;
}

/* ---- rahasia token ---- */
function bdSecret() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty('BD_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('BD_SECRET', s); }
  return s;
}
function bdCore() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(TAB_USERS)) throw new Error('Tab "Users" tidak ditemukan. Super Admin: jalankan fungsi setupBlueDoors di Apps Script.');
  var db = new SheetDB(ss);
  var usx = ss.getSheetByName(TAB_USERS);
  if (!ss.getSheetByName(TAB_HOL) || !ss.getSheetByName(TAB_REQ) || !ss.getSheetByName(TAB_RULES) || !ss.getSheetByName(TAB_OT) || !ss.getSheetByName(TAB_EV) || usx.getLastColumn() < 12) {
    var l = LockService.getScriptLock(); l.waitLock(20000);
    try { if (bdEnsureBase(ss, db).length) db.invalidate(); } finally { l.releaseLock(); }
  }
  return new BD.Core(db, { secret: bdSecret(), rand: function () { return Utilities.getUuid(); } });
}

/* ---- Web App ---- */
function doPost(e) {
  var req; try { req = JSON.parse(e.postData.contents); } catch (x) { req = {}; }
  var out; try { out = bdCore().handle(req); } catch (x) { out = { ok: false, error: String(x && x.message || x), code: 'SERVER' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(e) {
  if (e && e.parameter && e.parameter.status) {
    return ContentService.createTextOutput(JSON.stringify({ ok: true, app: 'Blue Doors Shift', pesan: 'Server aktif. Salin URL ini ke aplikasi.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  // Tampilan aplikasi untuk iPhone / browser: versi terbaru dari GitHub (jika cocok dengan server ini), cadangan = file Index.html
  var html = null;
  try { html = bdGhWeb(); } catch (x) { html = null; }
  return (html ? HtmlService.createHtmlOutput(html) : HtmlService.createHtmlOutputFromFile('Index'))
    .setTitle('Blue Doors Shift')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover')
    .addMetaTag('apple-mobile-web-app-capable', 'yes')
    .addMetaTag('mobile-web-app-capable', 'yes')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}
/** Dipanggil oleh tampilan web (google.script.run) */
function bdApi(s) {
  var req; try { req = JSON.parse(s); } catch (x) { req = {}; }
  try { return JSON.stringify(bdCore().handle(req)); } catch (x) { return JSON.stringify({ ok: false, error: String(x && x.message || x), code: 'SERVER' }); }
}

/* ---- trigger & menu spreadsheet ---- */
function onEdit(e) {
  bdSnapDrop();
  try {
    if (!e || !e.range) return;
    var sh = e.range.getSheet(), n = sh.getName(), db = new SheetDB(sh.getParent());
    // onEdit (simple trigger) tidak boleh membuka spreadsheet lain: tab Tampilan di sini langsung diperbarui,
    // spreadsheet Tampilan ke-2 menyusul lewat pembaruan otomatis 5 menit (markView).
    if (/^\d{4}-\d{2}$/.test(n)) { db.renderView(n, true); db.markView(n); }
    else if (n.indexOf(VIEW_PREFIX) === 0 && /^\d{4}-\d{2}$/.test(n.slice(VIEW_PREFIX.length))) {
      var ym = n.slice(VIEW_PREFIX.length), res = bdViewEdit(db, ym, e.range);
      if (res) { db.renderView(ym, true); if (res.bad) try { sh.getParent().toast(res.bad + ' sel berisi kode yang tidak dikenal dan dikembalikan.', 'Blue Doors', 5); } catch (x) {} }
    }
    else if (n === TAB_OT || n === TAB_HOL || n === TAB_EV) {
      var v = sh.getRange(e.range.getRow(), 1).getValue(), s = db.str(v);
      if (/^\d{4}-\d{2}/.test(s)) { db.renderView(s.slice(0, 7), true); db.markView(s.slice(0, 7)); }
    } else if (n === TAB_USERS || n === TAB_RULES) db.refreshViews();
  } catch (x) {}
}
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Blue Doors')
    .addItem('1. Setup awal', 'setupBlueDoors')
    .addItem('Buat tab bulan baru…', 'menuBuatBulan')
    .addItem('Perbarui tab Tampilan (format Excel)…', 'menuTampilan')
    .addItem('Perbarui semua tab Tampilan sekarang', 'bdRefreshAllViews')
    .addItem('Segarkan data aplikasi', 'menuSegarkan')
    .addSeparator()
    .addItem('Hubungkan spreadsheet Tampilan (ke-2)…', 'menuHubungkanTampilan')
    .addItem('Cek update dari GitHub', 'menuCekGitHub')
    .addToUi();
}
function menuBuatBulan() {
  var ui = SpreadsheetApp.getUi(), r = ui.prompt('Buat tab bulan', 'Format: TAHUN-BULAN, contoh 2026-12', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var ym = r.getResponseText().trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) { ui.alert('Format salah. Contoh: 2026-12'); return; }
  new SheetDB(SpreadsheetApp.getActiveSpreadsheet()).ensureMonth(ym);
  menuSegarkan();
}
function bdRefreshAllViews() {
  var db = new SheetDB(SpreadsheetApp.getActiveSpreadsheet()), t0 = Date.now(), done = [];
  db.monthSheets().forEach(function (s) { if (Date.now() - t0 < 300000) { db.renderView(s.getName()); done.push(s.getName()); } });
  PropertiesService.getScriptProperties().deleteProperty('BD_VIEW_DIRTY');
  try { SpreadsheetApp.getActive().toast('Tab Tampilan diperbarui: ' + done.join(', ') + (bdMirrorId() ? ' (juga di spreadsheet Tampilan)' : '')); } catch (x) {}
  return done;
}
function menuTampilan() {
  var ui = SpreadsheetApp.getUi(), r = ui.prompt('Perbarui tab Tampilan', 'Bulan (TAHUN-BULAN), contoh 2026-12. Kosongkan untuk semua bulan.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var ym = r.getResponseText().trim(), db = new SheetDB(SpreadsheetApp.getActiveSpreadsheet());
  if (ym) { if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) { ui.alert('Format salah. Contoh: 2026-12'); return; } db.renderView(ym); }
  else db.monthSheets().forEach(function (s) { db.renderView(s.getName()); });
  SpreadsheetApp.getActive().toast('Tab Tampilan diperbarui.');
}
function menuSegarkan() { bdSnapDrop(); SpreadsheetApp.getActive().toast('Data aplikasi akan diperbarui.'); }

/* ---- setup awal: membuat semua tab + akun + jadwal November ---- */
function setupBlueDoors() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone('Asia/Jakarta');
  var db = new SheetDB(ss), today = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
  var created = [];
  var us = db.sheet(TAB_USERS);
  if (!us) {
    us = ss.insertSheet(TAB_USERS, 0); created.push(TAB_USERS);
    var seed = bdSeedData(BD_SEED, function () { return Utilities.getUuid(); }, today);
    var rows = [USER_COLS].concat(seed.users.map(function (u) {
      return [u.username, u.nama, u.kode, u.kelas, u.role, true, true, '', u.salt, u.hash, today, true];
    }));
    us.getRange(1, 1, rows.length, USER_COLS.length).setValues(rows);
    us.getRange(2, 6, rows.length - 1, 2).insertCheckboxes(); us.getRange(2, 12, rows.length - 1, 1).insertCheckboxes();
    us.getRange(1, 1, 1, USER_COLS.length).setFontWeight('bold').setBackground('#13245A').setFontColor('#FFFFFF');
    us.setFrozenRows(1); us.hideColumns(9, 2); us.setColumnWidths(1, 8, 120); us.setColumnWidth(8, 210);
    us.getRange(2, 5, 200, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(BD.ROLES, true).build());
    us.getRange(2, 4, 200, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(BD.defRules().classes, true).setAllowInvalid(true).build());
    us.getRange(1, 8).setNote('Isi kolom ini untuk mengganti password secara manual. Setelah aplikasi membaca, isinya otomatis dihapus dan disimpan dalam bentuk acak (hash).');
  }
  db._users = null;
  if (!db.sheet(TAB_RULES)) { db.saveRules(BD.defRules()); created.push(TAB_RULES); }
  created = created.concat(bdEnsureBase(ss, db));
  for (var ym in BD_SEED.months) {
    if (db.sheet(ym)) continue;
    var users = db.users(), ch = [], m = BD_SEED.months[ym];
    db.ensureMonth(ym, users);
    for (var un in m) for (var d in m[un]) ch.push({ u: un, d: +d, code: m[un][d] });
    db.setCells(ym, ch, users); created.push(ym);
  }
  db.monthSheets().forEach(function (s) { if (!ss.getSheetByName(VIEW_PREFIX + s.getName())) db.markView(s.getName()); });
  try { bdRefreshViews(); } catch (x) {}
  ['Sheet1', 'Lembar1', 'Sheet 1'].forEach(function (n) { var s = ss.getSheetByName(n); if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s); });
  bdSecret(); db.invalidate(); bdEnsureTrigger();
  try { SpreadsheetApp.getUi().alert('Setup selesai', created.length ? 'Tab dibuat: ' + created.join(', ') + '\n\nLangkah berikutnya: Deploy → New deployment → Web app.' : 'Semua tab sudah ada, tidak ada yang diubah.', SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) {}
  return created;
}
