/* =========================================================
   1. 标题清洗与时间格式化工具
   ========================================================= */
function cleanBiliTitle(rawTitle, defaultArtist) {
  let title = rawTitle
    .replace(/【[^】]*】/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/（[^）]*(?:4K|60fps|Hi-Res|无损|纯享|现场|Live|MV|完整版|歌词版)[^）]*）/gi, "")
    .replace(/\([^)]*(?:4K|60fps|Hi-Res|无损|纯享|现场|Live|MV|Official|Audio|Video)[^)]*\)/gi, "")
    .replace(/《|》/g, "")
    .trim();

  let artist = defaultArtist || "未知歌手";

  const dashMatch = title.match(/^(.+?)\s*[-—–]\s*(.+)$/);
  if (dashMatch) {
    artist = dashMatch[1].trim();
    title = dashMatch[2].trim();
  }

  return {
    title: title || rawTitle,
    artist
  };
}

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatSeconds(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatLrcTimestamp(sec, withBrackets = true) {
  const safeSec = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const totalCs = Math.round(safeSec * 100);
  const mm = String(Math.floor(totalCs / 6000)).padStart(2, "0");
  const ss = String(Math.floor((totalCs % 6000) / 100)).padStart(2, "0");
  const cs = String(totalCs % 100).padStart(2, "0");
  const core = `${mm}:${ss}.${cs}`;
  return withBrackets ? `[${core}]` : core;
}

function parseLrcToLineList(lrcText) {
  if (!lrcText || !lrcText.trim()) return [];
  const timeTagRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  const result = [];

  for (const raw of lrcText.split(/\r?\n/)) {
    const matches = [...raw.matchAll(timeTagRegex)];
    if (matches.length === 0) continue;
    const text = raw.replace(timeTagRegex, "").trim();
    if (!text) continue;

    for (const m of matches) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const msStr = (m[3] || "0").padEnd(3, "0");
      const ms = parseInt(msStr, 10);
      result.push({
        id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        time: Math.round((min * 60 + sec + ms / 1000) * 100) / 100,
        text
      });
    }
  }
  return result.sort((a, b) => a.time - b.time);
}

function formatUploadDate(timestampSec) {
  if (!timestampSec || !Number.isFinite(Number(timestampSec))) return "--";
  const d = new Date(Number(timestampSec) * 1000);
  if (Number.isNaN(d.getTime())) return "--";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function normalizeHttps(url) {
  if (!url) return "";
  if (url.startsWith("//")) return "https:" + url;
  return url.replace(/^http:\/\//i, "https://");
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* =========================================================
   罗马音（假名）与汉语拼音（全拼 / 首字母）字符级映射与搜索索引工具
   ========================================================= */
const KANA_DIGRAPHS = {
  きゃ: "kya", きゅ: "kyu", きょ: "kyo",
  しゃ: "sha", しゅ: "shu", しょ: "sho",
  ちゃ: "cha", ちゅ: "chu", ちょ: "cho",
  にゃ: "nya", にゅ: "nyu", にょ: "nyo",
  ひゃ: "hya", ひゅ: "hyu", ひょ: "hyo",
  みゃ: "mya", みゅ: "myu", みょ: "myo",
  りゃ: "rya", りゅ: "ryu", りょ: "ryo",
  ぎゃ: "gya", ぎゅ: "gyu", ぎょ: "gyo",
  じゃ: "ja",  じゅ: "ju",  じょ: "jo",
  びゃ: "bya", びゅ: "byu", びょ: "byo",
  ぴゃ: "pya", ぴゅ: "pyu", ぴょ: "pyo",
  ふぁ: "fa",  ふぃ: "fi",  ふぇ: "fe",  ふぉ: "fo",
  てぃ: "ti",  でぃ: "di",
  ゔぁ: "va",  ゔぃ: "vi",  ゔぇ: "ve",  ゔぉ: "vo"
};

const KANA_SINGLES = {
  あ: "a",  い: "i",  う: "u",  え: "e",  お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  さ: "sa", し: "shi",す: "su", せ: "se", そ: "so",
  た: "ta", ち: "chi",つ: "tsu",て: "te", と: "to",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", を: "wo", ん: "n",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do",
  ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ぁ: "a",  ぃ: "i",  ぅ: "u",  ぇ: "e",  ぉ: "o",
  ゃ: "ya", ゅ: "yu", ょ: "yo", ゔ: "vu"
};

const PINYIN_BOUNDARY_CHARS = "啊芭擦搭蛾发噶哈击喀垃妈拿哦啪期然撒塌挖昔压匝";
const PINYIN_INITIAL_LETTERS = "abcdefghjklmnopqrstwxyz";

function getSingleCharInitial(ch) {
  for (let i = PINYIN_BOUNDARY_CHARS.length - 1; i >= 0; i--) {
    if (ch.localeCompare(PINYIN_BOUNDARY_CHARS[i], "zh-CN") >= 0) {
      return PINYIN_INITIAL_LETTERS[i];
    }
  }
  return "";
}

function toKunreiRomaji(hepburn) {
  return hepburn
    .replace(/^shi/, "si")
    .replace(/^chi/, "ti")
    .replace(/^tsu/, "tu")
    .replace(/^fu/, "hu")
    .replace(/^j([auo])/, "zy$1")
    .replace(/^ji/, "zi")
    .replace(/^wo$/, "o");
}

function isKanaChar(ch) {
  return /[\u3041-\u3096\u30A1-\u30F6ー]/.test(ch);
}

function toHiraChar(ch) {
  const code = ch.charCodeAt(0);
  return code >= 0x30a1 && code <= 0x30f6 ? String.fromCharCode(code - 0x60) : ch;
}

const PHONETIC_CACHE = new Map();

// 将原始文本拆分为带 [start, end) 字符下标的音译单元
function getPhoneticUnits(text) {
  const raw = String(text ?? "");
  if (PHONETIC_CACHE.has(raw)) return PHONETIC_CACHE.get(raw);

  const units = [];
  const fullPinyinArr = window.pinyinPro?.pinyin
    ? window.pinyinPro.pinyin(raw, { toneType: "none", type: "array" })
    : null;

  const lookupKanaAt = (pos) => {
    const c1 = toHiraChar(raw[pos] || "");
    const c2 = toHiraChar(raw[pos + 1] || "");
    if (c2 && KANA_DIGRAPHS[c1 + c2]) {
      return { len: 2, roma: KANA_DIGRAPHS[c1 + c2] };
    }
    if (KANA_SINGLES[c1]) {
      return { len: 1, roma: KANA_SINGLES[c1] };
    }
    return null;
  };

  let i = 0;
  let cpIdx = 0;

  while (i < raw.length) {
    const codePoint = raw.codePointAt(i);
    const charLen = codePoint > 0xffff ? 2 : 1;
    const ch = raw.slice(i, i + charLen);

    // 1. 假名（支持拗音、促音っ、长音ー、训令式及 ou/uu 简写）
    if (isKanaChar(ch)) {
      const hira = toHiraChar(ch);

      if (hira === "ー") {
        if (units.length > 0 && !units[units.length - 1].isSeparator) {
          units[units.length - 1].end = i + 1;
        }
        i += 1;
        cpIdx += 1;
        continue;
      }

      if (hira === "っ") {
        const next = lookupKanaAt(i + 1);
        const keys = [];
        if (next && /^[bcdfghjklmnpqrstvwxyz]/.test(next.roma)) {
          keys.push(next.roma.startsWith("ch") ? "t" : next.roma[0], next.roma[0]);
        }
        units.push({
          start: i,
          end: i + 1,
          keys: [...new Set(keys)],
          isSeparator: keys.length === 0
        });
        i += 1;
        cpIdx += 1;
        continue;
      }

      const hit = lookupKanaAt(i);
      if (hit) {
        const hepburn = hit.roma;
        const kunrei = toKunreiRomaji(hepburn);
        const keys = [...new Set([hepburn, kunrei])];

        // 合并长音假名 う/ウ（如 とうきょう -> toukyou / tokyo）
        let end = i + hit.len;
        let stepCp = hit.len;
        const nextHira = toHiraChar(raw[end] || "");
        if ((hepburn.endsWith("o") || hepburn.endsWith("u")) && nextHira === "う") {
          keys.unshift(`${hepburn}u`, `${kunrei}u`);
          end += 1;
          stepCp += 1;
        }

        units.push({
          start: i,
          end,
          keys: [...new Set(keys)],
          isSeparator: false
        });
        i = end;
        cpIdx += stepCp;
        continue;
      }
    }

    // 2. 汉字（同时索引完整全拼与声母首字母）
    if (/[\u4e00-\u9fa5]/.test(ch)) {
      const keys = [];
      const py = fullPinyinArr?.[cpIdx]
        ? String(fullPinyinArr[cpIdx]).replace(/[^a-z0-9]/gi, "").toLowerCase()
        : "";
      if (py) {
        keys.push(py, py[0]);
      }
      const fallbackInit = getSingleCharInitial(ch);
      if (fallbackInit) {
        keys.push(fallbackInit);
      }

      units.push({
        start: i,
        end: i + charLen,
        keys: [...new Set(keys)],
        isSeparator: false
      });
      i += charLen;
      cpIdx += 1;
      continue;
    }

    // 3. 连续英文字母或数字作为一个整体词单元（避免英文单词被拆散误匹配）
    if (/[a-z0-9]/i.test(ch)) {
      let end = i + charLen;
      let stepCp = 1;
      while (end < raw.length && /[a-z0-9]/i.test(raw[end])) {
        end += 1;
        stepCp += 1;
      }
      units.push({
        start: i,
        end,
        keys: [raw.slice(i, end).toLowerCase()],
        isSeparator: false
      });
      i = end;
      cpIdx += stepCp;
      continue;
    }

    // 4. 空格、横杠、括号等分隔符号
    units.push({
      start: i,
      end: i + charLen,
      keys: [],
      isSeparator: true
    });
    i += charLen;
    cpIdx += 1;
  }

  PHONETIC_CACHE.set(raw, units);
  return units;
}

// 在音译单元序列中查找匹配的原字符区间 [start, end)
function findPhoneticMatchRanges(text, compactQuery, findAll = true) {
  const q = String(compactQuery ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!q) return [];

  const units = getPhoneticUnits(text);
  const ranges = [];

  for (let startIdx = 0; startIdx < units.length; startIdx++) {
    if (units[startIdx].isSeparator) continue;

    let pos = 0;
    let lastMatchedUnit = -1;

    for (let j = startIdx; j < units.length && pos < q.length; j++) {
      const unit = units[j];
      if (unit.isSeparator) {
        if (pos === 0) break;
        continue;
      }

      const rem = q.slice(pos);
      let bestAdvance = 0;

      for (const key of unit.keys) {
        if (!key) continue;
        if (rem.startsWith(key)) {
          bestAdvance = Math.max(bestAdvance, key.length);
        } else if (key.startsWith(rem)) {
          bestAdvance = Math.max(bestAdvance, rem.length);
        }
      }

      if (bestAdvance === 0) break;
      pos += bestAdvance;
      lastMatchedUnit = j;
    }

    if (pos === q.length && lastMatchedUnit >= startIdx) {
      ranges.push({
        start: units[startIdx].start,
        end: units[lastMatchedUnit].end,
        atStart: startIdx === 0,
        fullCover: startIdx === 0 && lastMatchedUnit === units.length - 1
      });
      if (!findAll) break;
    }
  }

  return ranges;
}

function scorePhoneticMatch(text, compactQuery) {
  if (!text || !compactQuery || !/^[a-z0-9]+$/.test(compactQuery)) return 0;
  const ranges = findPhoneticMatchRanges(text, compactQuery, false);
  if (ranges.length === 0) return 0;

  const hit = ranges[0];
  if (hit.fullCover) return 85;
  if (hit.atStart) return 65;
  return compactQuery.length >= 2 ? 45 : 0;
}

/* =========================================================
   2. IndexedDB 本地歌单与曲库存储层
   ========================================================= */
class MusicDB {
  constructor() {
    this.dbName = "BiliMusicLocalDB";
    this.version = 1;
    this.db = null;
  }

  async init() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, this.version);

      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("playlists")) {
          db.createObjectStore("playlists", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("tracks")) {
          db.createObjectStore("tracks", { keyPath: "id" });
        }
      };

      req.onsuccess = async (e) => {
        this.db = e.target.result;
        await this.ensureDefaultPlaylist();
        resolve();
      };

      req.onerror = () => reject(req.error);
    });
  }

  async ensureDefaultPlaylist() {
    const existing = await this.get("playlists", "fav_default");
    if (!existing) {
      await this.put("playlists", {
        id: "fav_default",
        name: "我喜欢的音乐",
        parentId: null,
        order: 0,
        createdAt: Date.now(),
        trackIds: []
      });
    }
  }

  tx(storeName, mode = "readonly") {
    return this.db.transaction(storeName, mode).objectStore(storeName);
  }

  get(storeName, key) {
    return new Promise((resolve, reject) => {
      const req = this.tx(storeName).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  getAll(storeName) {
    return new Promise((resolve, reject) => {
      const req = this.tx(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  put(storeName, value) {
    return new Promise((resolve, reject) => {
      const req = this.tx(storeName, "readwrite").put(value);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  delete(storeName, key) {
    return new Promise((resolve, reject) => {
      const req = this.tx(storeName, "readwrite").delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async exportBackup(selectedPlaylistIds = null) {
    const allPlaylists = await this.getAll("playlists");
    const allTracks = await this.getAll("tracks");

    const playlists = Array.isArray(selectedPlaylistIds)
      ? allPlaylists.filter((pl) => selectedPlaylistIds.includes(pl.id))
      : allPlaylists;

    const activeTrackIds = new Set();
    playlists.forEach((pl) => {
      (pl.trackIds || []).forEach((id) => activeTrackIds.add(id));
    });

    const tracks = allTracks.filter((t) => activeTrackIds.has(t.id));

    let listeningStats = null;
    try {
      const rawStats = localStorage.getItem("bilimusic_listening_stats");
      if (rawStats) listeningStats = JSON.parse(rawStats);
    } catch {}

    return JSON.stringify(
      {
        version: 2,
        type: "bilimusic_pack",
        exportedAt: Date.now(),
        playlists,
        tracks,
        listeningStats
      },
      null,
      2
    );
  }

  async importBackup(jsonStr) {
    const data = JSON.parse(jsonStr);
    if (!Array.isArray(data.playlists) || !Array.isArray(data.tracks)) {
      throw new Error("无效的歌单 JSON 文件格式");
    }

    let newTracksCount = 0;
    for (const incomingTrack of data.tracks) {
      if (!incomingTrack || !incomingTrack.id) continue;
      const existingTrack = await this.get("tracks", incomingTrack.id);
      if (!existingTrack) {
        await this.put("tracks", incomingTrack);
        newTracksCount += 1;
      } else {
        let changed = false;
        if (!existingTrack.lrcText && incomingTrack.lrcText) {
          existingTrack.lrcText = incomingTrack.lrcText;
          changed = true;
        }
        const incPlays = Number(incomingTrack.playCount) || 0;
        const curPlays = Number(existingTrack.playCount) || 0;
        if (incPlays > curPlays) {
          existingTrack.playCount = incPlays;
          changed = true;
        }
        const incSec = Number(incomingTrack.listenSeconds) || 0;
        const curSec = Number(existingTrack.listenSeconds) || 0;
        if (incSec > curSec) {
          existingTrack.listenSeconds = incSec;
          changed = true;
        }
        if (changed) {
          await this.put("tracks", existingTrack);
        }
      }
    }

    if (data.listeningStats && typeof data.listeningStats === "object") {
      try {
        const rawCur = localStorage.getItem("bilimusic_listening_stats");
        const curStats = rawCur
          ? JSON.parse(rawCur)
          : { totalSeconds: 0, totalPlays: 0, dailySeconds: {}, firstUsedAt: Date.now() };
        const incStats = data.listeningStats;

        curStats.totalSeconds = Math.max(
          Number(curStats.totalSeconds) || 0,
          Number(incStats.totalSeconds) || 0
        );
        curStats.totalPlays = Math.max(
          Number(curStats.totalPlays) || 0,
          Number(incStats.totalPlays) || 0
        );
        if (incStats.firstUsedAt && (!curStats.firstUsedAt || incStats.firstUsedAt < curStats.firstUsedAt)) {
          curStats.firstUsedAt = incStats.firstUsedAt;
        }
        curStats.dailySeconds = curStats.dailySeconds || {};
        if (incStats.dailySeconds && typeof incStats.dailySeconds === "object") {
          for (const [dayKey, secVal] of Object.entries(incStats.dailySeconds)) {
            curStats.dailySeconds[dayKey] = Math.max(
              Number(curStats.dailySeconds[dayKey]) || 0,
              Number(secVal) || 0
            );
          }
        }
        localStorage.setItem("bilimusic_listening_stats", JSON.stringify(curStats));
      } catch {}
    }

    const existingPlaylists = await this.getAll("playlists");
    let nextRootOrder = existingPlaylists.filter((p) => !p.parentId).length;

    const idMap = new Map();
    const baseTime = Date.now();
    data.playlists.forEach((pl, idx) => {
      if (pl && pl.id) {
        idMap.set(pl.id, `pl_imp_${baseTime}_${idx}`);
      }
    });

    let importedPlaylistsCount = 0;
    for (const oldPl of data.playlists) {
      if (!oldPl || !oldPl.id) continue;
      const newId = idMap.get(oldPl.id);

      const mappedParentId =
        oldPl.parentId && idMap.has(oldPl.parentId) ? idMap.get(oldPl.parentId) : null;

      const safeName =
        oldPl.id === "fav_default" ? `${oldPl.name || "我喜欢的音乐"} (导入)` : oldPl.name || "未命名歌单";

      const newPl = {
        id: newId,
        name: safeName,
        parentId: mappedParentId,
        order: mappedParentId === null ? nextRootOrder++ : oldPl.order ?? 0,
        createdAt: Date.now(),
        trackIds: Array.isArray(oldPl.trackIds) ? [...new Set(oldPl.trackIds)] : []
      };

      await this.put("playlists", newPl);
      importedPlaylistsCount += 1;
    }

    return { importedPlaylistsCount, newTracksCount };
  }
}

/* =========================================================
   3. B 站音源解析与 CC 字幕提取服务
   ========================================================= */
class BiliService {
  extractBvid(input) {
    const match = input.match(/BV[1-9A-HJ-NP-Za-km-z]{10}/i);
    return match ? match[0] : null;
  }

  async fetchJsonSafe(url, retries = 1) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const res = await fetch(url);
      const text = await res.text();

      if (text.trim().startsWith("<")) {
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 350));
          continue;
        }
        throw new Error(`B站接口返回了网页拦截页 (HTTP ${res.status})，请稍后重试`);
      }

      try {
        return JSON.parse(text);
      } catch {
        throw new Error(`接口返回数据格式异常 (HTTP ${res.status})`);
      }
    }
  }

  async parseInput(input) {
    const trimmed = input.trim();
    const bvid = this.extractBvid(trimmed);

    if (bvid) {
      return await this.fetchVideoPages(bvid);
    }
    return await this.searchVideos(trimmed);
  }

  async fetchVideoPages(bvid) {
    const json = await this.fetchJsonSafe(
      `https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`
    );
    if (json.code !== 0 || !json.data) {
      throw new Error(json.message || "获取视频信息失败，请检查 BV 号是否正确");
    }

    const v = json.data;
    const coverUrl = normalizeHttps(v.pic);
    const upName = v.owner?.name || "B站UP主";
    const pubdate = v.pubdate || v.ctime || 0;
    const pages = v.pages || [{ cid: v.cid, page: 1, part: v.title, duration: v.duration }];

    return pages.map((p) => {
      const rawName = pages.length > 1 ? `${p.part} (${v.title})` : v.title;
      const cleaned = cleanBiliTitle(pages.length > 1 ? p.part : v.title, upName);
      return {
        id: `${v.bvid}_${p.cid}`,
        bvid: v.bvid,
        cid: p.cid,
        rawTitle: rawName,
        title: cleaned.title,
        artist: cleaned.artist,
        coverUrl,
        pubdate,
        duration: p.duration || v.duration || 0,
        lrcText: ""
      };
    });
  }

  async searchVideos(keyword) {
    const url = `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(keyword)}`;
    const json = await this.fetchJsonSafe(url);
    if (json.code !== 0 || !json.data?.result) {
      throw new Error("关键词搜索受限，建议直接粘贴 B 站视频链接或 BV 号导入");
    }

    const topItems = json.data.result.slice(0, 8);
    const candidates = [];
    for (const item of topItems) {
      const plainTitle = item.title.replace(/<[^>]+>/g, "");
      const cleaned = cleanBiliTitle(plainTitle, item.author);
      candidates.push({
        id: `${item.bvid}_pending`,
        bvid: item.bvid,
        cid: null,
        rawTitle: plainTitle,
        title: cleaned.title,
        artist: cleaned.artist,
        coverUrl: normalizeHttps(item.pic),
        pubdate: item.pubdate || 0,
        duration: 0,
        lrcText: ""
      });
    }
    return candidates;
  }

  async resolveAudioStream(bvid, cid) {
    let targetCid = cid;
    if (!targetCid) {
      const pages = await this.fetchVideoPages(bvid);
      targetCid = pages[0].cid;
    }

    const api = `https://api.bilibili.com/x/player/playurl?bvid=${bvid}&cid=${targetCid}&fnval=16`;
    const json = this.fetchJsonSafe
      ? await this.fetchJsonSafe(api, 1)
      : await (await fetch(api)).json();

    if (json.code !== 0 || !json.data) {
      throw new Error(json.message || "无法获取音频流地址");
    }

    const candidateUrls = [];
    const addUrl = (raw) => {
      const safe = normalizeHttps(raw);
      if (safe && !candidateUrls.includes(safe)) {
        candidateUrls.push(safe);
      }
    };

    const dashAudios = json.data.dash?.audio;
    if (Array.isArray(dashAudios) && dashAudios.length > 0) {
      // 优先选择浏览器原生兼容性最好的 mp4a 编码，再按码率从高到低排序
      const sorted = [...dashAudios].sort((a, b) => {
        const aCompat = !a.codecs || a.codecs.startsWith("mp4a") ? 1 : 0;
        const bCompat = !b.codecs || b.codecs.startsWith("mp4a") ? 1 : 0;
        if (aCompat !== bCompat) return bCompat - aCompat;
        return (b.bandwidth || 0) - (a.bandwidth || 0);
      });

      for (const stream of sorted) {
        addUrl(stream.baseUrl || stream.base_url);
        const backups = stream.backupUrl || stream.backup_url;
        if (Array.isArray(backups)) {
          backups.forEach(addUrl);
        }
      }
    }

    if (Array.isArray(json.data.durl)) {
      for (const item of json.data.durl) {
        addUrl(item.url);
        if (Array.isArray(item.backup_url)) {
          item.backup_url.forEach(addUrl);
        }
      }
    }

    if (candidateUrls.length === 0) {
      throw new Error("未找到可用的音频流轨道");
    }

    // 优先使用标准 mirror CDN 线路，将易触发 403 防盗链的 mcdn 节点排在后面
    candidateUrls.sort((a, b) => {
      const aMcdn = a.includes(".mcdn.") ? 1 : 0;
      const bMcdn = b.includes(".mcdn.") ? 1 : 0;
      return aMcdn - bMcdn;
    });

    return {
      urls: candidateUrls,
      cid: targetCid
    };
  }

  async fetchBiliSubtitleAsLrc(bvid, cid) {
    const json = await this.fetchJsonSafe(
      `https://api.bilibili.com/x/player/v2?bvid=${bvid}&cid=${cid}`
    );
    const subtitles = json.data?.subtitle?.subtitles;

    if (!Array.isArray(subtitles) || subtitles.length === 0) {
      throw new Error("该视频没有挂载 CC 字幕，请手动导入 .lrc 歌词");
    }

    const subUrl = normalizeHttps(subtitles[0].subtitle_url);
    const subJson = await this.fetchJsonSafe(subUrl);
    const body = subJson.body || [];

    return body
      .map((line) => {
        const totalSec = line.from || 0;
        const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
        const ss = (totalSec % 60).toFixed(2).padStart(5, "0");
        return `[${mm}:${ss}] ${line.content}`;
      })
      .join("\n");
  }
}

/* =========================================================
   4. LRC 歌词解析与滚动同步引擎
   ========================================================= */
class LyricEngine {
  constructor(containerEl, onSeekCallback) {
    this.container = containerEl;
    this.onSeek = onSeekCallback;
    this.lines = [];
    this.offset = 0;
    this.activeIndex = -1;
    this.isUserScrolling = false;
    this.scrollLockTimer = null;

    this.bindScrollLock();
  }

  bindScrollLock() {
    const pauseAutoScroll = () => {
      this.isUserScrolling = true;
      clearTimeout(this.scrollLockTimer);
      this.scrollLockTimer = setTimeout(() => {
        this.isUserScrolling = false;
      }, 3500);
    };

    this.container.addEventListener("wheel", pauseAutoScroll, { passive: true });
    this.container.addEventListener("touchstart", pauseAutoScroll, { passive: true });
    this.container.addEventListener("pointerdown", pauseAutoScroll, { passive: true });
  }

  setOffset(offsetSec) {
    const parsed = Number(offsetSec);
    this.offset = Number.isFinite(parsed) ? parsed : 0;
    this.activeIndex = -1;
  }

  parse(lrcText, offset = 0) {
    this.lines = [];
    this.setOffset(offset);
    this.isUserScrolling = false;
    clearTimeout(this.scrollLockTimer);
    this.container.scrollTop = 0;

    if (!lrcText || !lrcText.trim()) {
      this.renderEmpty();
      return;
    }

    const timeTagRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
    const rawLines = lrcText.split(/\r?\n/);

    for (const raw of rawLines) {
      const matches = [...raw.matchAll(timeTagRegex)];
      if (matches.length === 0) continue;

      const text = raw.replace(timeTagRegex, "").trim();
      if (!text) continue;

      for (const m of matches) {
        const min = parseInt(m[1], 10);
        const sec = parseInt(m[2], 10);
        const msStr = (m[3] || "0").padEnd(3, "0");
        const ms = parseInt(msStr, 10);
        const time = min * 60 + sec + ms / 1000;
        this.lines.push({ time, text });
      }
    }

    this.lines.sort((a, b) => a.time - b.time);
    this.renderLines();
  }

  renderEmpty() {
    this.container.innerHTML = `<div class="lyric-empty">暂无歌词，点击上方按钮可导入 .lrc 或提取视频字幕</div>`;
  }

  renderLines() {
    if (this.lines.length === 0) {
      this.renderEmpty();
      return;
    }

    this.container.innerHTML = "";
    this.lines.forEach((line, idx) => {
      const div = document.createElement("div");
      div.className = "lyric-line";
      div.dataset.index = idx;
      div.textContent = line.text;
      div.addEventListener("click", () => {
        this.isUserScrolling = false;
        clearTimeout(this.scrollLockTimer);
        this.onSeek(Math.max(0, line.time + this.offset));
      });
      this.container.appendChild(div);
    });
  }

  scrollToActive(el) {
    if (!el || this.isUserScrolling) return;
    const targetTop = el.offsetTop - this.container.clientHeight / 2 + el.clientHeight / 2;
    this.container.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
  }

  sync(currentTime) {
    if (this.lines.length === 0) return;

    const effectiveTime = currentTime - this.offset;
    let newIndex = -1;
    for (let i = 0; i < this.lines.length; i++) {
      if (effectiveTime >= this.lines[i].time) {
        newIndex = i;
      } else {
        break;
      }
    }

    if (newIndex === this.activeIndex) return;
    this.activeIndex = newIndex;

    const lineEls = this.container.querySelectorAll(".lyric-line");
    lineEls.forEach((el, idx) => {
      if (idx === newIndex) {
        el.classList.add("active");
        this.scrollToActive(el);
      } else {
        el.classList.remove("active");
      }
    });
  }
}

/* =========================================================
   5. 主应用控制器
   ========================================================= */
class App {
  constructor() {
    this.db = new MusicDB();
    this.bili = new BiliService();

    this.playlists = [];
    this.tracksMap = new Map();
    this.activePlaylistId = "fav_default";
    this.activeSearchQuery = "";
    this.expandedIds = new Set(["fav_default"]);

    // 侧边栏文件夹拖拽状态
    this.draggedPlaylistId = null;
    this.dropState = null;

    // 主列表歌曲拖拽状态
    this.draggedTrackId = null;
    this.trackDropState = null;

    // 自选多歌单随机播放范围
    const savedScope = JSON.parse(localStorage.getItem("bilimusic_multi_shuffle_ids") || "[]");
    this.multiShufflePlaylistIds = new Set(Array.isArray(savedScope) ? savedScope : []);

    this.listeningStats = this.loadListeningStats();
    this.statsSortMode = "hours"; // hours | plays
    this.lastPlayTickTime = null;
    this.pendingGlobalSeconds = 0;
    this.pendingTrackSeconds = 0;
    this.sessionTrackId = null;
    this.sessionListenedSeconds = 0;
    this.sessionCountedPlay = false;

    this.autoVolumeEnabled = localStorage.getItem("bilimusic_auto_volume") !== "false";
    this.calibratingTrackIds = new Set();
    this.calibrationAbortController = null;
    this.audioCtx = null;
    this.volumeRampFrame = null;

    this.playRequestId = 0;
    this.consecutivePlayErrors = 0;
    this.queue = [];
    this.queueIndex = -1;
    this.currentTrack = null;
    this.playMode = "order"; // order | loop | shuffle
    this.pendingCandidates = [];
    this.assigningTrackId = null;
    this.editingTrack = null;

    this.syncingTrack = null;
    this.syncLines = [];
    this.syncDraftTimestamp = 0;
    this.syncStampLocked = false;
    this.syncScriptQueue = [];
    this.syncSpeedOptions = [1, 0.75, 1.25];
    this.syncBaseOffset = 0;

    this.audio = document.getElementById("audioPlayer");
    this.lyricEngine = new LyricEngine(
      document.getElementById("lyricContainer"),
      (targetTime) => {
        if (this.audio.src) this.audio.currentTime = targetTime;
      }
    );
  }

  async ensureBiliCdnHeaderRules() {
    if (!chrome?.declarativeNetRequest?.updateSessionRules) return;
    try {
      const ruleId = 95271;
      await chrome.declarativeNetRequest.updateSessionRules({
        removeRuleIds: [ruleId],
        addRules: [
          {
            id: ruleId,
            priority: 100,
            action: {
              type: "modifyHeaders",
              requestHeaders: [
                {
                  header: "Referer",
                  operation: "set",
                  value: "https://www.bilibili.com/"
                },
                {
                  header: "Origin",
                  operation: "set",
                  value: "https://www.bilibili.com"
                }
              ]
            },
            condition: {
              initiatorDomains: [chrome.runtime.id],
              requestDomains: [
                "bilivideo.com",
                "bilivideo.cn",
                "akamaized.net",
                "hdslb.com",
                "szbdyd.com"
              ],
              resourceTypes: ["xmlhttprequest", "media", "other"]
            }
          }
        ]
      });
    } catch (err) {
      console.warn("[BillowGroove] 动态设置 B 站请求头规则失败:", err);
    }
  }

  async start() {
    await this.ensureBiliCdnHeaderRules();
    await this.db.init();
    await this.reloadData();
    this.bindEvents();
    this.setupMediaSession();
    this.updateListeningStatsUI();
    this.updateAutoVolumeUI();
    this.updatePlayModeUI();
    this.renderPlaylistTree();
    this.renderCurrentPlaylist();
  }

  async reloadData() {
    const rawPlaylists = await this.db.getAll("playlists");
    this.playlists = rawPlaylists
      .map((p) => ({ ...p, parentId: p.parentId ?? null }))
      .sort((a, b) => {
        const orderA = a.order ?? a.createdAt ?? 0;
        const orderB = b.order ?? b.createdAt ?? 0;
        if (orderA !== orderB) return orderA - orderB;
        return (a.createdAt || 0) - (b.createdAt || 0);
      });

    const tracks = await this.db.getAll("tracks");
    this.tracksMap.clear();
    tracks.forEach((t) => this.tracksMap.set(t.id, t));

    if (!this.playlists.some((p) => p.id === this.activePlaylistId)) {
      this.activePlaylistId = this.playlists[0]?.id || "fav_default";
    }

    const validIds = new Set(this.playlists.map((p) => p.id));
    let changed = false;
    for (const id of [...this.multiShufflePlaylistIds]) {
      if (!validIds.has(id)) {
        this.multiShufflePlaylistIds.delete(id);
        changed = true;
      }
    }
    if (changed) {
      this.persistMultiShuffleScope();
    }
  }

  persistMultiShuffleScope() {
    localStorage.setItem(
      "bilimusic_multi_shuffle_ids",
      JSON.stringify([...this.multiShufflePlaylistIds])
    );
  }

  updatePlayModeUI() {
    const modeBtn = document.getElementById("modeBtn");
    const scopeBtn = document.getElementById("shuffleScopeBtn");
    const modeLabels = { order: "顺序", loop: "单曲", shuffle: "随机" };

    modeBtn.textContent = modeLabels[this.playMode] || "顺序";

    if (this.playMode === "shuffle") {
      scopeBtn.classList.remove("hidden");
      if (this.multiShufflePlaylistIds.size > 0) {
        scopeBtn.textContent = `范围: 已选 ${this.multiShufflePlaylistIds.size} 个歌单`;
        scopeBtn.classList.add("active-scope");
      } else {
        scopeBtn.textContent = "范围: 当前歌单";
        scopeBtn.classList.remove("active-scope");
      }
    } else {
      scopeBtn.classList.add("hidden");
    }
  }

  getActivePlaylist() {
    return this.playlists.find((p) => p.id === this.activePlaylistId);
  }

  getChildren(parentId) {
    return this.playlists.filter((p) => (p.parentId ?? null) === parentId);
  }

  getDirectItemCount(playlist) {
    if (!playlist) return 0;
    const directChildrenCount = this.getChildren(playlist.id).length;
    const validTracksCount = playlist.trackIds.filter((id) => this.tracksMap.has(id)).length;
    return directChildrenCount + validTracksCount;
  }

  getDescendantIds(playlistId) {
    const result = [];
    const stack = [playlistId];
    while (stack.length > 0) {
      const current = stack.pop();
      const children = this.getChildren(current);
      for (const child of children) {
        result.push(child.id);
        stack.push(child.id);
      }
    }
    return result;
  }

  getRecursiveTracks(playlistId) {
    const allPlaylistIds = [playlistId, ...this.getDescendantIds(playlistId)];
    return this.collectUniqueTracksFromPlaylists(allPlaylistIds);
  }

  collectUniqueTracksFromPlaylists(playlistIds) {
    const tracks = [];
    const seen = new Set();

    for (const pid of playlistIds) {
      const node = this.playlists.find((p) => p.id === pid);
      if (!node) continue;
      for (const tid of node.trackIds) {
        if (!seen.has(tid) && this.tracksMap.has(tid)) {
          seen.add(tid);
          tracks.push(this.tracksMap.get(tid));
        }
      }
    }
    return tracks;
  }

  getBreadcrumbPath(playlistId) {
    const path = [];
    const visited = new Set();
    let cur = this.playlists.find((p) => p.id === playlistId);

    while (cur && !visited.has(cur.id)) {
      visited.add(cur.id);
      path.unshift(cur);
      cur = cur.parentId ? this.playlists.find((p) => p.id === cur.parentId) : null;
    }
    return path;
  }

  buildFlattenedTree(parentId = null, depth = 0, ignoreCollapse = false) {
    const nodes = [];
    const children = this.getChildren(parentId);

    for (const pl of children) {
      const subChildren = this.getChildren(pl.id);
      const hasChildren = subChildren.length > 0;
      const isExpanded = this.expandedIds.has(pl.id);

      nodes.push({ playlist: pl, depth, hasChildren, isExpanded });

      if (hasChildren && (ignoreCollapse || isExpanded)) {
        nodes.push(...this.buildFlattenedTree(pl.id, depth + 1, ignoreCollapse));
      }
    }
    return nodes;
  }

  clearDragIndicators() {
    document.querySelectorAll(".tree-node").forEach((el) => {
      el.classList.remove("drag-before", "drag-after", "drag-inside");
    });
  }

  async movePlaylist(draggedId, targetId, position) {
    if (!draggedId || draggedId === targetId) return;

    const draggedPl = this.playlists.find((p) => p.id === draggedId);
    if (!draggedPl) return;

    if (targetId && this.getDescendantIds(draggedId).includes(targetId)) {
      return;
    }

    let newParentId = null;

    if (!targetId) {
      newParentId = null;
      const siblings = this.getChildren(null).filter((p) => p.id !== draggedId);
      draggedPl.parentId = null;
      siblings.push(draggedPl);

      for (let i = 0; i < siblings.length; i++) {
        siblings[i].order = i;
        await this.db.put("playlists", siblings[i]);
      }
    } else {
      const targetPl = this.playlists.find((p) => p.id === targetId);
      if (!targetPl) return;

      if (position === "inside") {
        newParentId = targetPl.id;
        const siblings = this.getChildren(newParentId).filter((p) => p.id !== draggedId);
        draggedPl.parentId = newParentId;
        siblings.push(draggedPl);

        for (let i = 0; i < siblings.length; i++) {
          siblings[i].order = i;
          await this.db.put("playlists", siblings[i]);
        }
        this.expandedIds.add(targetPl.id);
      } else {
        newParentId = targetPl.parentId ?? null;
        const siblings = this.getChildren(newParentId).filter((p) => p.id !== draggedId);
        const targetIdx = siblings.findIndex((p) => p.id === targetPl.id);
        const insertIdx = position === "before" ? Math.max(0, targetIdx) : targetIdx + 1;

        draggedPl.parentId = newParentId;
        siblings.splice(insertIdx, 0, draggedPl);

        for (let i = 0; i < siblings.length; i++) {
          siblings[i].order = i;
          await this.db.put("playlists", siblings[i]);
        }
      }
    }

    await this.reloadData();
    this.renderPlaylistTree();
    this.renderCurrentPlaylist();
  }

  renderPlaylistTree() {
    const treeEl = document.getElementById("playlistTree");
    treeEl.innerHTML = "";

    const visibleNodes = this.buildFlattenedTree(null, 0, false);

    visibleNodes.forEach(({ playlist: pl, depth, hasChildren, isExpanded }) => {
      const li = document.createElement("li");
      li.className = `tree-node ${pl.id === this.activePlaylistId ? "active" : ""}`;
      li.style.paddingLeft = `${8 + depth * 16}px`;
      li.draggable = true;

      li.addEventListener("dragstart", (e) => {
        e.stopPropagation();
        this.draggedPlaylistId = pl.id;
        this.dropState = null;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", pl.id);
        requestAnimationFrame(() => li.classList.add("dragging"));
      });

      li.addEventListener("dragover", (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!this.draggedPlaylistId || this.draggedPlaylistId === pl.id) return;
        if (this.getDescendantIds(this.draggedPlaylistId).includes(pl.id)) return;

        const rect = li.getBoundingClientRect();
        const offsetY = e.clientY - rect.top;
        const ratio = offsetY / rect.height;

        let position = "inside";
        if (ratio < 0.26) {
          position = "before";
        } else if (ratio > 0.74) {
          position = "after";
        }

        if (this.dropState?.targetId !== pl.id || this.dropState?.position !== position) {
          this.clearDragIndicators();
          li.classList.add(`drag-${position}`);
          this.dropState = { targetId: pl.id, position };
        }
      });

      li.addEventListener("drop", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const draggedId = this.draggedPlaylistId;
        const state = this.dropState;

        this.clearDragIndicators();
        this.draggedPlaylistId = null;
        this.dropState = null;

        if (draggedId && state) {
          await this.movePlaylist(draggedId, state.targetId, state.position);
        }
      });

      li.addEventListener("dragend", () => {
        li.classList.remove("dragging");
        this.clearDragIndicators();
        this.draggedPlaylistId = null;
        this.dropState = null;
      });

      const leftDiv = document.createElement("div");
      leftDiv.className = "tree-node-left";

      const caret = document.createElement("span");
      caret.className = `tree-caret ${hasChildren ? "" : "empty"}`;
      caret.textContent = isExpanded ? "▾" : "▸";
      caret.title = isExpanded ? "收起子歌单" : "展开子歌单";
      caret.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.expandedIds.has(pl.id)) {
          this.expandedIds.delete(pl.id);
        } else {
          this.expandedIds.add(pl.id);
        }
        this.renderPlaylistTree();
      });

      const label = document.createElement("span");
      label.className = "tree-label";
      label.textContent = pl.name;

      const count = document.createElement("span");
      count.className = "tree-count";
      count.textContent = `(${this.getDirectItemCount(pl)})`;

      leftDiv.append(caret, label, count);

      const actionsDiv = document.createElement("div");
      actionsDiv.className = "tree-actions";

      const addSubBtn = document.createElement("button");
      addSubBtn.className = "tree-act-btn";
      addSubBtn.textContent = "+";
      addSubBtn.title = "在此歌单下新建子歌单";
      addSubBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.createPlaylist(pl.id);
      });

      const renameBtn = document.createElement("button");
      renameBtn.className = "tree-act-btn";
      renameBtn.textContent = "✎";
      renameBtn.title = "重命名歌单";
      renameBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.renamePlaylist(pl);
      });

      actionsDiv.append(addSubBtn, renameBtn);

      if (pl.id !== "fav_default") {
        const delBtn = document.createElement("button");
        delBtn.className = "tree-act-btn del";
        delBtn.textContent = "✕";
        delBtn.title = "删除歌单及所有子歌单";
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.deletePlaylist(pl.id);
        });
        actionsDiv.appendChild(delBtn);
      }

      li.append(leftDiv, actionsDiv);
      li.addEventListener("click", () => {
        this.activeSearchQuery = "";
        const searchInput = document.getElementById("localSearchInput");
        if (searchInput) searchInput.value = "";
        document.getElementById("clearLocalSearchBtn")?.classList.add("hidden");
        document.getElementById("localSearchDropdown")?.classList.add("hidden");

        this.activePlaylistId = pl.id;
        this.renderPlaylistTree();
        this.renderCurrentPlaylist();
      });

      treeEl.appendChild(li);
    });
  }

  renderCurrentPlaylist() {
    if (this.activeSearchQuery) {
      this.renderSearchResultsView();
      return;
    }

    const pl = this.getActivePlaylist();
    if (!pl) return;

    const breadcrumbEl = document.getElementById("breadcrumbNav");
    breadcrumbEl.innerHTML = "";
    const path = this.getBreadcrumbPath(pl.id);
    if (path.length > 1) {
      path.forEach((node, idx) => {
        const span = document.createElement("span");
        span.className = "crumb-item";
        span.textContent = node.name;
        span.addEventListener("click", () => {
          this.activePlaylistId = node.id;
          this.renderPlaylistTree();
          this.renderCurrentPlaylist();
        });
        breadcrumbEl.appendChild(span);

        if (idx < path.length - 1) {
          const sep = document.createElement("span");
          sep.className = "crumb-sep";
          sep.textContent = "/";
          breadcrumbEl.appendChild(sep);
        }
      });
    }

    const directChildren = this.getChildren(pl.id);
    const validTracks = pl.trackIds.map((id) => this.tracksMap.get(id)).filter(Boolean);
    const totalDirectItems = directChildren.length + validTracks.length;
    const descendantIds = this.getDescendantIds(pl.id);

    const playRecursiveBtn = document.getElementById("playRecursiveBtn");
    if (descendantIds.length > 0) {
      playRecursiveBtn.classList.remove("hidden");
    } else {
      playRecursiveBtn.classList.add("hidden");
    }

    document.getElementById("currentPlaylistTitle").textContent = pl.name;
    document.getElementById("currentPlaylistCount").textContent =
      directChildren.length > 0
        ? `共 ${totalDirectItems} 项（${directChildren.length} 个子歌单，${validTracks.length} 首歌曲）`
        : `${validTracks.length} 首歌曲`;

    const tbody = document.getElementById("trackTableBody");
    tbody.innerHTML = "";

    let rowNumber = 0;

    // 1. 先渲染直接子歌单
    directChildren.forEach((childPl) => {
      rowNumber += 1;
      const subItemCount = this.getDirectItemCount(childPl);
      const subTracks = this.getRecursiveTracks(childPl.id);
      const totalDuration = subTracks.reduce((sum, t) => sum + (t.duration || 0), 0);

      const tr = document.createElement("tr");
      tr.className = "track-row folder-row";
      tr.innerHTML = `
        <td>${rowNumber}</td>
        <td>
          <div class="track-title-cell">
            <div class="folder-thumb">📁</div>
            <span class="folder-name"></span>
            <span class="folder-badge">子歌单</span>
          </div>
        </td>
        <td></td>
        <td>--</td>
        <td>${totalDuration > 0 ? formatSeconds(totalDuration) : "--:--"}</td>
        <td>
          <div class="row-actions">
            <button class="btn-ghost btn-sm btn-play-folder" title="播放此子歌单">播放</button>
            <button class="btn-ghost btn-sm btn-rename-folder" title="重命名子歌单">重命名</button>
            <button class="btn-ghost btn-sm btn-del-folder" title="删除子歌单">删除</button>
          </div>
        </td>
      `;

      tr.querySelector(".folder-name").textContent = childPl.name;
      tr.children[2].textContent = `子歌单 · ${subItemCount} 项`;

      tr.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-play-folder")) {
          this.playPlaylistRecursive(childPl);
          return;
        }
        if (e.target.classList.contains("btn-rename-folder")) {
          this.renamePlaylist(childPl);
          return;
        }
        if (e.target.classList.contains("btn-del-folder")) {
          this.deletePlaylist(childPl.id);
          return;
        }

        this.activePlaylistId = childPl.id;
        this.expandedIds.add(pl.id);
        this.renderPlaylistTree();
        this.renderCurrentPlaylist();
      });

      tbody.appendChild(tr);
    });

    // 2. 再渲染当前歌单的直接歌曲（支持上下拖拽排序）
    validTracks.forEach((track, trackIdx) => {
      rowNumber += 1;
      const tr = document.createElement("tr");
      const isPlaying = this.currentTrack?.id === track.id;
      tr.className = `track-row ${isPlaying ? "playing" : ""}`;
      tr.draggable = true;
      tr.innerHTML = `
        <td>${isPlaying ? "♪" : rowNumber}</td>
        <td>
          <div class="track-title-cell">
            <img class="track-thumb" src="${track.coverUrl}" alt="" />
            <span></span>
            ${this.buildTrackNoLyricBadgeHtml(track)}
            ${this.buildTrackVolumeBadgeHtml(track)}
          </div>
        </td>
        <td></td>
        <td>${formatUploadDate(track.pubdate)}</td>
        <td>${formatSeconds(track.duration)}</td>
        <td>
          <div class="row-actions">
            <button class="btn-ghost btn-sm btn-assign" title="分配到其他歌单">分配</button>
            <button class="btn-ghost btn-sm btn-edit" title="编辑信息与歌词">编辑</button>
            <button class="btn-ghost btn-sm btn-remove" title="从当前歌单移除">移除</button>
          </div>
        </td>
      `;

      const titleCell = tr.querySelector(".track-title-cell");
      titleCell.querySelector("span").textContent = track.title;
      tr.children[2].textContent = track.artist;

      tr.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-assign")) {
          this.openAssignModal(track);
          return;
        }
        if (e.target.classList.contains("btn-edit")) {
          this.openEditModal(track);
          return;
        }
        if (e.target.classList.contains("btn-remove")) {
          this.removeTrackFromPlaylist(pl.id, track.id);
          return;
        }
        this.playFromPlaylist(pl, trackIdx);
      });

      tr.addEventListener("dragstart", (e) => {
        e.stopPropagation();
        this.draggedTrackId = track.id;
        this.trackDropState = null;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", track.id);
        requestAnimationFrame(() => tr.classList.add("dragging"));
      });

      tr.addEventListener("dragover", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!this.draggedTrackId || this.draggedTrackId === track.id) return;

        const rect = tr.getBoundingClientRect();
        const position = e.clientY - rect.top < rect.height / 2 ? "before" : "after";

        if (
          this.trackDropState?.targetTrackId !== track.id ||
          this.trackDropState?.position !== position
        ) {
          this.clearTrackDragIndicators();
          tr.classList.add(`drag-${position}`);
          this.trackDropState = { targetTrackId: track.id, position };
        }
      });

      tr.addEventListener("drop", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const draggedId = this.draggedTrackId;
        const state = this.trackDropState;

        this.clearTrackDragIndicators();
        this.draggedTrackId = null;
        this.trackDropState = null;

        if (draggedId && state) {
          await this.reorderTrackInPlaylist(pl.id, draggedId, state.targetTrackId, state.position);
        }
      });

      tr.addEventListener("dragend", () => {
        tr.classList.remove("dragging");
        this.clearTrackDragIndicators();
        this.draggedTrackId = null;
        this.trackDropState = null;
      });

      tbody.appendChild(tr);
    });
  }

  /* =========================================================
     本地歌单 / 子歌单 / 歌曲相关度搜索
     ========================================================= */
  highlightMatch(text, query) {
    const raw = String(text ?? "");
    const q = (query || "").trim();
    if (!q || !raw) return escapeHtml(raw);

    const tokens = [...new Set(q.split(/\s+/).filter(Boolean))];
    const rawLower = raw.toLowerCase();
    const intervals = [];

    for (const token of tokens) {
      const tokenLower = token.toLowerCase();
      let foundLiteral = false;

      // 1. 优先匹配原文字面子串
      let searchFrom = 0;
      while (searchFrom < rawLower.length) {
        const idx = rawLower.indexOf(tokenLower, searchFrom);
        if (idx === -1) break;
        intervals.push([idx, idx + tokenLower.length]);
        foundLiteral = true;
        searchFrom = idx + Math.max(1, tokenLower.length);
      }

      // 2. 若字面未命中且输入为字母/数字，匹配对应的罗马音或汉语拼音汉字区间
      if (!foundLiteral && /^[a-z0-9]+$/i.test(token)) {
        const phoneticHits = findPhoneticMatchRanges(raw, tokenLower, true);
        for (const hit of phoneticHits) {
          intervals.push([hit.start, hit.end]);
        }
      }
    }

    if (intervals.length === 0) return escapeHtml(raw);

    // 合并重叠或相邻的高亮区间
    intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [intervals[0]];
    for (let i = 1; i < intervals.length; i++) {
      const prev = merged[merged.length - 1];
      const cur = intervals[i];
      if (cur[0] <= prev[1]) {
        prev[1] = Math.max(prev[1], cur[1]);
      } else {
        merged.push(cur);
      }
    }

    // 拼接转义后的 HTML 与 <mark class="search-hl"> 高亮标签
    let html = "";
    let cursor = 0;
    for (const [start, end] of merged) {
      if (start > cursor) {
        html += escapeHtml(raw.slice(cursor, start));
      }
      html += `<mark class="search-hl">${escapeHtml(raw.slice(start, end))}</mark>`;
      cursor = end;
    }
    if (cursor < raw.length) {
      html += escapeHtml(raw.slice(cursor));
    }
    return html;
  }

  searchLocalLibrary(query) {
    const q = (query || "").trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    const compactQ = q.replace(/\s+/g, "");
    const results = [];

    // 1. 匹配歌单与子歌单
    for (const pl of this.playlists) {
      const nameLower = (pl.name || "").toLowerCase();
      let score = 0;

      if (nameLower === q) score += 130;
      else if (nameLower.startsWith(q)) score += 95;
      else if (nameLower.includes(q)) score += 75;
      else if (tokens.length > 1 && tokens.every((t) => nameLower.includes(t))) score += 55;
      else {
        const matchedTokens = tokens.filter((t) => nameLower.includes(t)).length;
        if (matchedTokens > 0) score += matchedTokens * 22;
      }

      // 叠加罗马音 / 拼音匹配得分
      if (score === 0) {
        score += scorePhoneticMatch(pl.name, compactQ);
      }

      if (score > 0) {
        const pathNodes = this.getBreadcrumbPath(pl.id);
        const pathText =
          pathNodes.length > 1 ? pathNodes.slice(0, -1).map((n) => n.name).join(" / ") : "顶级歌单";
        results.push({
          type: "playlist",
          isSub: Boolean(pl.parentId),
          score,
          playlist: pl,
          pathText
        });
      }
    }

    // 2. 匹配歌曲（歌名、歌手/UP主、原始B站标题、所属歌单 + 罗马音/拼音）
    const trackToPlaylists = new Map();
    for (const pl of this.playlists) {
      for (const tid of pl.trackIds) {
        if (!trackToPlaylists.has(tid)) trackToPlaylists.set(tid, []);
        trackToPlaylists.get(tid).push(pl.name);
      }
    }

    for (const track of this.tracksMap.values()) {
      const titleLower = (track.title || "").toLowerCase();
      const artistLower = (track.artist || "").toLowerCase();
      const rawLower = (track.rawTitle || "").toLowerCase();
      const plNames = trackToPlaylists.get(track.id) || [];
      const plLower = plNames.join(" ").toLowerCase();
      const combined = `${titleLower} ${artistLower} ${rawLower} ${plLower}`;

      let score = 0;
      if (titleLower === q) score += 120;
      else if (titleLower.startsWith(q)) score += 90;
      else if (titleLower.includes(q)) score += 70;

      if (artistLower === q) score += 85;
      else if (artistLower.startsWith(q)) score += 65;
      else if (artistLower.includes(q)) score += 48;

      if (score === 0 && rawLower.includes(q)) score += 35;

      if (tokens.length > 1 && tokens.every((t) => combined.includes(t))) {
        score += 45;
      } else if (score === 0) {
        const matchedTokens = tokens.filter((t) => combined.includes(t)).length;
        if (matchedTokens > 0) score += matchedTokens * 16;
      }

      // 叠加歌名、歌手、B站原标题的罗马音 / 拼音匹配得分
      if (score === 0) {
        const titlePhonetic = scorePhoneticMatch(track.title, compactQ);
        const artistPhonetic = Math.round(scorePhoneticMatch(track.artist, compactQ) * 0.85);
        const rawPhonetic = Math.round(scorePhoneticMatch(track.rawTitle, compactQ) * 0.7);
        score += Math.max(titlePhonetic, artistPhonetic, rawPhonetic);
      }

      if (score > 0) {
        results.push({
          type: "track",
          score,
          track,
          playlistNames: plNames
        });
      }
    }

    results.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.type !== b.type) return a.type === "playlist" ? -1 : 1;
      return 0;
    });

    return results;
  }

  renderLocalSearchDropdown(query) {
    const dropdown = document.getElementById("localSearchDropdown");
    const q = (query || "").trim();
    if (!q) {
      dropdown.classList.add("hidden");
      dropdown.innerHTML = "";
      return;
    }

    const allMatches = this.searchLocalLibrary(q);
    const top5 = allMatches.slice(0, 5);
    dropdown.innerHTML = "";

    if (top5.length === 0) {
      dropdown.innerHTML = `<div class="search-dd-empty">未找到与「${escapeHtml(q)}」相关的歌单或歌曲</div>`;
      dropdown.classList.remove("hidden");
      return;
    }

    top5.forEach((item) => {
      const row = document.createElement("div");
      row.className = "search-dd-item";

      if (item.type === "playlist") {
        const badgeText = item.isSub ? "子歌单" : "歌单";
        const count = this.getDirectItemCount(item.playlist);
        row.innerHTML = `
          <span class="search-type-badge ${item.isSub ? "sub" : "pl"}">${badgeText}</span>
          <div class="search-dd-meta">
            <div class="search-dd-title">${this.highlightMatch(item.playlist.name, q)}</div>
            <div class="search-dd-sub">${escapeHtml(item.pathText)} · ${count} 项</div>
          </div>
        `;
        row.addEventListener("mousedown", (e) => {
          e.preventDefault();
          dropdown.classList.add("hidden");
          this.activeSearchQuery = "";
          this.activePlaylistId = item.playlist.id;
          this.getBreadcrumbPath(item.playlist.id).forEach((n) => this.expandedIds.add(n.id));
          this.renderPlaylistTree();
          this.renderCurrentPlaylist();
        });
      } else {
        const inPlaylists =
          item.playlistNames.length > 0 ? ` · 收录于 ${item.playlistNames.slice(0, 2).join("、")}` : "";
        row.innerHTML = `
          <span class="search-type-badge song">歌曲</span>
          <div class="search-dd-meta">
            <div class="search-dd-title">${this.highlightMatch(item.track.title, q)}</div>
            <div class="search-dd-sub">${this.highlightMatch(item.track.artist, q)}${escapeHtml(inPlaylists)}</div>
          </div>
          <span class="search-dd-dur">${formatSeconds(item.track.duration)}</span>
        `;
        row.addEventListener("mousedown", (e) => {
          e.preventDefault();
          dropdown.classList.add("hidden");
          const matchedTracks = allMatches.filter((m) => m.type === "track").map((m) => m.track);
          this.playFromSearchResults(item.track, matchedTracks);
        });
      }

      dropdown.appendChild(row);
    });

    if (allMatches.length > 5) {
      const footer = document.createElement("div");
      footer.className = "search-dd-footer";
      footer.textContent = `按 Enter 查看全部 ${allMatches.length} 条相关结果`;
      footer.addEventListener("mousedown", (e) => {
        e.preventDefault();
        this.executeFullLocalSearch(q);
      });
      dropdown.appendChild(footer);
    }

    dropdown.classList.remove("hidden");
  }

  executeFullLocalSearch(query) {
    const q = (query || "").trim();
    const dropdown = document.getElementById("localSearchDropdown");
    dropdown.classList.add("hidden");

    if (!q) {
      this.exitLocalSearch();
      return;
    }

    this.activeSearchQuery = q;
    this.renderSearchResultsView();
  }

  exitLocalSearch() {
    this.activeSearchQuery = "";
    const input = document.getElementById("localSearchInput");
    if (input) input.value = "";
    document.getElementById("clearLocalSearchBtn")?.classList.add("hidden");
    document.getElementById("localSearchDropdown")?.classList.add("hidden");
    this.renderCurrentPlaylist();
  }

  async playFromSearchResults(chosenTrack, matchedTracks) {
    if (!chosenTrack) return;
    const pool = matchedTracks.length > 0 ? matchedTracks : [chosenTrack];

    if (this.multiShufflePlaylistIds.size > 0) {
      this.multiShufflePlaylistIds.clear();
      this.persistMultiShuffleScope();
      this.updatePlayModeUI();
    }

    if (this.playMode === "shuffle") {
      const rest = pool.filter((t) => t.id !== chosenTrack.id);
      this.queue = [chosenTrack, ...shuffleArray(rest)];
      this.queueIndex = 0;
    } else {
      this.queue = pool;
      this.queueIndex = Math.max(0, pool.findIndex((t) => t.id === chosenTrack.id));
    }

    await this.playTrack(chosenTrack);
  }

  renderSearchResultsView() {
    const q = this.activeSearchQuery;
    const matches = this.searchLocalLibrary(q);
    const plCount = matches.filter((m) => m.type === "playlist").length;
    const trackMatches = matches.filter((m) => m.type === "track");
    const matchedTracks = trackMatches.map((m) => m.track);

    const activePl = this.getActivePlaylist();
    const breadcrumbEl = document.getElementById("breadcrumbNav");
    breadcrumbEl.innerHTML = "";
    const backSpan = document.createElement("span");
    backSpan.className = "crumb-item";
    backSpan.textContent = `← 返回「${activePl ? activePl.name : "歌单"}」`;
    backSpan.addEventListener("click", () => this.exitLocalSearch());
    breadcrumbEl.appendChild(backSpan);

    document.getElementById("playRecursiveBtn").classList.add("hidden");
    document.getElementById("currentPlaylistTitle").textContent = `搜索结果：“${q}”`;
    document.getElementById("currentPlaylistCount").textContent =
      `按相关度排序 · 共 ${matches.length} 项（${plCount} 个歌单/子歌单，${trackMatches.length} 首歌曲）`;

    const tbody = document.getElementById("trackTableBody");
    tbody.innerHTML = "";

    if (matches.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; padding:42px 16px; color:#8b93a1;">
            未找到与「${escapeHtml(q)}」匹配的歌单、子歌单或歌曲
          </td>
        </tr>
      `;
      return;
    }

    matches.forEach((item, idx) => {
      const tr = document.createElement("tr");

      if (item.type === "playlist") {
        const childPl = item.playlist;
        const subItemCount = this.getDirectItemCount(childPl);
        const subTracks = this.getRecursiveTracks(childPl.id);
        const totalDuration = subTracks.reduce((sum, t) => sum + (t.duration || 0), 0);

        tr.className = "track-row folder-row";
        tr.innerHTML = `
          <td>${idx + 1}</td>
          <td>
            <div class="track-title-cell">
              <div class="folder-thumb">📁</div>
              <span class="folder-name">${this.highlightMatch(childPl.name, q)}</span>
              <span class="folder-badge">${item.isSub ? "子歌单" : "歌单"}</span>
            </div>
          </td>
          <td>${escapeHtml(item.pathText)} · ${subItemCount} 项</td>
          <td>--</td>
          <td>${totalDuration > 0 ? formatSeconds(totalDuration) : "--:--"}</td>
          <td>
            <div class="row-actions">
              <button class="btn-ghost btn-sm btn-open-pl">打开</button>
              <button class="btn-ghost btn-sm btn-play-pl">播放</button>
            </div>
          </td>
        `;

        tr.addEventListener("click", (e) => {
          if (e.target.classList.contains("btn-play-pl")) {
            this.playPlaylistRecursive(childPl);
            return;
          }
          this.activePlaylistId = childPl.id;
          this.getBreadcrumbPath(childPl.id).forEach((n) => this.expandedIds.add(n.id));
          this.exitLocalSearch();
          this.renderPlaylistTree();
        });
      } else {
        const track = item.track;
        const isPlaying = this.currentTrack?.id === track.id;
        const plHint =
          item.playlistNames.length > 0
            ? `<span class="search-pl-tag">${escapeHtml(item.playlistNames[0])}${item.playlistNames.length > 1 ? ` +${item.playlistNames.length - 1}` : ""}</span>`
            : "";

        tr.className = `track-row ${isPlaying ? "playing" : ""}`;
        tr.innerHTML = `
          <td>${isPlaying ? "♪" : idx + 1}</td>
          <td>
            <div class="track-title-cell">
              <img class="track-thumb" src="${track.coverUrl}" alt="" />
              <span>${this.highlightMatch(track.title, q)}</span>
              ${this.buildTrackNoLyricBadgeHtml(track)}
              ${plHint}
              ${this.buildTrackVolumeBadgeHtml(track)}
            </div>
          </td>
          <td>${this.highlightMatch(track.artist, q)}</td>
          <td>${formatUploadDate(track.pubdate)}</td>
          <td>${formatSeconds(track.duration)}</td>
          <td>
            <div class="row-actions">
              <button class="btn-ghost btn-sm btn-assign" title="分配到歌单">分配</button>
              <button class="btn-ghost btn-sm btn-edit" title="编辑信息与歌词">编辑</button>
            </div>
          </td>
        `;

        tr.addEventListener("click", (e) => {
          if (e.target.classList.contains("btn-assign")) {
            this.openAssignModal(track);
            return;
          }
          if (e.target.classList.contains("btn-edit")) {
            this.openEditModal(track);
            return;
          }
          this.playFromSearchResults(track, matchedTracks);
        });
      }

      tbody.appendChild(tr);
    });
  }

  async playFromPlaylist(playlist, index) {
    const rawTracks = playlist.trackIds.map((id) => this.tracksMap.get(id)).filter(Boolean);
    const chosen = rawTracks[index];
    if (!chosen) return;

    const inMultiScope =
      this.multiShufflePlaylistIds.size > 0 && this.multiShufflePlaylistIds.has(playlist.id);

    if (this.multiShufflePlaylistIds.size > 0 && !inMultiScope) {
      this.multiShufflePlaylistIds.clear();
      this.persistMultiShuffleScope();
      this.updatePlayModeUI();
    }

    if (this.playMode === "shuffle") {
      const pool = inMultiScope
        ? this.collectUniqueTracksFromPlaylists([...this.multiShufflePlaylistIds])
        : this.getRecursiveTracks(playlist.id);
      const rest = pool.filter((t) => t.id !== chosen.id);
      this.queue = [chosen, ...shuffleArray(rest)];
      this.queueIndex = 0;
    } else {
      this.queue = rawTracks;
      this.queueIndex = index;
    }

    await this.playTrack(this.queue[this.queueIndex]);
  }

  async playPlaylistRecursive(playlist) {
    const tracks = this.getRecursiveTracks(playlist.id);
    if (tracks.length === 0) {
      alert(`「${playlist.name}」中还没有可播放的歌曲`);
      return;
    }

    if (this.multiShufflePlaylistIds.size > 0) {
      this.multiShufflePlaylistIds.clear();
      this.persistMultiShuffleScope();
      this.updatePlayModeUI();
    }

    this.queue = this.playMode === "shuffle" ? shuffleArray(tracks) : tracks;
    this.queueIndex = 0;
    await this.playTrack(this.queue[0]);
  }

  async playTrack(track) {
    if (!track) return;
    await this.flushListeningProgress(true);
    this.sessionTrackId = track.id;
    this.sessionListenedSeconds = 0;
    this.sessionCountedPlay = false;
    this.lastPlayTickTime = null;

    const requestId = ++this.playRequestId;

    this.audio.pause();
    document.getElementById("playPauseBtn").textContent = "▶";

    this.currentTrack = track;
    this.applyEffectiveVolume();
    this.updateNowPlayingUI(track);
    this.renderCurrentPlaylist();

    let lastError = null;

    // 最多请求 2 轮接口（第 1 轮常规解析，若全部 CDN 均失败则自动模拟重抓 1 次）
    for (let round = 0; round < 2; round++) {
      if (requestId !== this.playRequestId) return;

      try {
        const stream = await this.bili.resolveAudioStream(track.bvid, track.cid);
        if (requestId !== this.playRequestId) return;

        if (!track.cid && stream.cid) {
          track.cid = stream.cid;
          await this.db.put("tracks", track);
        }

        for (const candidateUrl of stream.urls) {
          if (requestId !== this.playRequestId) return;
          try {
            this.audio.src = candidateUrl;
            await this.audio.play();
            if (requestId !== this.playRequestId) return;

            // 播放成功，清零连续失败计数
            this.consecutivePlayErrors = 0;
            document.getElementById("playPauseBtn").textContent = "⏸";
            this.updateMediaSessionMetadata(track);

            // 若开启自动音量均衡且当前歌曲尚未测算响度，则复用已播通的线路在后台测算
            if (this.autoVolumeEnabled && !this.isTrackVolumeCalibrated(track)) {
              const prioritizedUrls = [
                candidateUrl,
                ...stream.urls.filter((u) => u !== candidateUrl)
              ];
              setTimeout(() => {
                if (requestId === this.playRequestId && this.currentTrack?.id === track.id) {
                  this.autoCalibrateTrackVolume(track, prioritizedUrls, requestId);
                }
              }, 1200);
            }

            if (!track.pubdate) {
              this.bili.fetchVideoPages(track.bvid).then(async (pages) => {
                if (pages[0]?.pubdate) {
                  track.pubdate = pages[0].pubdate;
                  await this.db.put("tracks", track);
                  if (this.currentTrack?.id === track.id) {
                    this.updateNowPlayingUI(track);
                  }
                  this.renderCurrentPlaylist();
                }
              }).catch(() => {});
            }
            return;
          } catch (playErr) {
            if (requestId !== this.playRequestId || playErr?.name === "AbortError") {
              return;
            }
            lastError = playErr;
          }
        }
      } catch (apiErr) {
        if (requestId !== this.playRequestId) return;
        lastError = apiErr;
      }

      if (round === 0) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }

    if (requestId !== this.playRequestId) return;

    // 所有线路与重试均失败时的优雅降级（不弹阻塞弹窗，自动跳过失效歌曲）
    this.consecutivePlayErrors += 1;
    const artistEl = document.getElementById("stageArtist");

    if (this.queue.length > 1 && this.consecutivePlayErrors < 5) {
      if (artistEl) {
        artistEl.textContent = `${track.artist}（音源加载失败，已自动跳过）`;
      }
      setTimeout(() => {
        if (requestId === this.playRequestId) {
          this.playNext(true);
        }
      }, 600);
    } else {
      this.consecutivePlayErrors = 0;
      if (artistEl) {
        artistEl.textContent = `播放失败：${lastError?.message || "音源暂时不可用"}`;
      }
    }
  }

  getPlaylistsContainingTrack(trackId) {
    if (!trackId) return [];
    const matched = this.playlists.filter(
      (p) => Array.isArray(p.trackIds) && p.trackIds.includes(trackId)
    );
    // 优先排列子歌单（parentId 非空），其次顶级歌单
    return matched.sort((a, b) => {
      const aIsSub = a.parentId ? 1 : 0;
      const bIsSub = b.parentId ? 1 : 0;
      return bIsSub - aIsSub;
    });
  }

  jumpToCurrentTrackPlaylist() {
    if (!this.currentTrack) return;
    const matched = this.getPlaylistsContainingTrack(this.currentTrack.id);
    if (matched.length === 0) return;

    // 默认跳转到第一个（优先子歌单）；若当前已在该歌单且歌曲属于多个歌单，则循环切换到下一个
    let targetPl = matched[0];
    if (!this.activeSearchQuery && matched.length > 1) {
      const curIdx = matched.findIndex((p) => p.id === this.activePlaylistId);
      if (curIdx !== -1) {
        targetPl = matched[(curIdx + 1) % matched.length];
      }
    }

    // 若正处于搜索视图则先退出搜索
    this.activeSearchQuery = "";
    const searchInput = document.getElementById("localSearchInput");
    if (searchInput) searchInput.value = "";
    document.getElementById("clearLocalSearchBtn")?.classList.add("hidden");
    document.getElementById("localSearchDropdown")?.classList.add("hidden");

    // 切换到目标歌单并展开左侧所有上级父目录
    this.activePlaylistId = targetPl.id;
    this.getBreadcrumbPath(targetPl.id).forEach((node) => this.expandedIds.add(node.id));

    this.renderPlaylistTree();
    this.renderCurrentPlaylist();
    this.updateNowPlayingUI(this.currentTrack);

    // 左侧目录与中间歌曲行自动滚动并闪烁提示
    requestAnimationFrame(() => {
      document
        .querySelector(".tree-node.active")
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });

      const playingRow = document.querySelector("#trackTableBody .track-row.playing");
      if (playingRow) {
        playingRow.scrollIntoView({ block: "center", behavior: "smooth" });
        playingRow.classList.remove("locate-flash");
        void playingRow.offsetWidth;
        playingRow.classList.add("locate-flash");
      }
    });
  }

  updateNowPlayingUI(track) {
    document.getElementById("stageCover").src = track.coverUrl;
    document.getElementById("stageTitle").textContent = track.title;
    document.getElementById("stageArtist").textContent = track.artist;

    const pubdateEl = document.getElementById("stagePubdate");
    if (pubdateEl) {
      const baseDate = track.pubdate ? `上传于 ${formatUploadDate(track.pubdate)}` : "";
      const calHint = this.calibratingTrackIds.has(track.id) ? "音量自动测算中..." : "";
      pubdateEl.textContent = [baseDate, calHint].filter(Boolean).join(" · ");
    }

    document.getElementById("barCover").src = track.coverUrl;
    const barTitleEl = document.getElementById("barTitle");
    barTitleEl.textContent = track.title;

    const matched = this.getPlaylistsContainingTrack(track.id);
    if (matched.length > 0) {
      const pathLabel = this.getBreadcrumbPath(matched[0].id)
        .map((n) => n.name)
        .join(" / ");
      barTitleEl.classList.add("clickable");
      barTitleEl.title =
        matched.length > 1
          ? `点击跳转到所在歌单：${pathLabel}（共属于 ${matched.length} 个歌单，再次点击可切换）`
          : `点击跳转到所在歌单：${pathLabel}`;
    } else {
      barTitleEl.classList.remove("clickable");
      barTitleEl.title = "当前歌曲未归入任何歌单";
    }

    document.getElementById("barArtist").textContent = track.artist;

    document.getElementById("editTrackBtn").disabled = false;
    document.getElementById("syncLyricBtn").disabled = false;
    document.getElementById("fetchSubBtn").disabled = false;

    this.lyricEngine.parse(track.lrcText, track.lrcOffset || 0);
  }

  playNext(manual = false) {
    if (this.queue.length === 0) return;

    if (!manual && this.playMode === "loop") {
      this.audio.currentTime = 0;
      this.audio.play();
      return;
    }

    if (this.playMode === "shuffle") {
      this.queueIndex += 1;
      if (this.queueIndex >= this.queue.length) {
        if (this.multiShufflePlaylistIds.size > 0) {
          const freshPool = this.collectUniqueTracksFromPlaylists([...this.multiShufflePlaylistIds]);
          if (freshPool.length > 0) {
            this.queue = shuffleArray(freshPool);
          } else {
            this.queue = shuffleArray(this.queue);
          }
        } else {
          this.queue = shuffleArray(this.queue);
        }
        this.queueIndex = 0;
      }
    } else {
      this.queueIndex = (this.queueIndex + 1) % this.queue.length;
    }

    this.playTrack(this.queue[this.queueIndex]);
  }

  playPrev() {
    if (this.queue.length === 0) return;
    this.queueIndex = (this.queueIndex - 1 + this.queue.length) % this.queue.length;
    this.playTrack(this.queue[this.queueIndex]);
  }

  async createPlaylist(parentId = null) {
    const parentPl = parentId ? this.playlists.find((p) => p.id === parentId) : null;
    const promptMsg = parentPl
      ? `在「${parentPl.name}」下新建子歌单名称：`
      : "请输入新顶级歌单名称：";

    const name = prompt(promptMsg);
    if (!name || !name.trim()) return;

    const siblings = this.getChildren(parentId);
    const newPl = {
      id: `pl_${Date.now()}`,
      name: name.trim(),
      parentId: parentId,
      order: siblings.length,
      createdAt: Date.now(),
      trackIds: []
    };

    await this.db.put("playlists", newPl);
    if (parentId) {
      this.expandedIds.add(parentId);
    }
    await this.reloadData();
    this.activePlaylistId = newPl.id;
    this.renderPlaylistTree();
    this.renderCurrentPlaylist();
  }

  async renamePlaylist(playlist) {
    const newName = prompt("请输入新的歌单名称：", playlist.name);
    if (!newName || !newName.trim() || newName.trim() === playlist.name) return;

    playlist.name = newName.trim();
    await this.db.put("playlists", playlist);
    await this.reloadData();
    this.renderPlaylistTree();
    this.renderCurrentPlaylist();
  }

  async deletePlaylist(playlistId) {
    const descendants = this.getDescendantIds(playlistId);
    const confirmMsg =
      descendants.length > 0
        ? `确定要删除该歌单及其包含的 ${descendants.length} 个子歌单吗？（已导入的曲库数据不会丢失）`
        : "确定要删除这个歌单吗？（已导入的曲库数据不会丢失）";

    if (!confirm(confirmMsg)) return;

    const toDelete = [playlistId, ...descendants];
    for (const id of toDelete) {
      await this.db.delete("playlists", id);
    }

    await this.reloadData();
    this.updatePlayModeUI();
    this.renderPlaylistTree();
    this.renderCurrentPlaylist();
  }

  async removeTrackFromPlaylist(playlistId, trackId) {
    const pl = await this.db.get("playlists", playlistId);
    if (!pl) return;
    pl.trackIds = pl.trackIds.filter((id) => id !== trackId);
    await this.db.put("playlists", pl);
    await this.reloadData();

    if (this.activePlaylistId === playlistId && this.multiShufflePlaylistIds.size === 0) {
      const removedIdx = this.queue.findIndex((t) => t.id === trackId);
      if (removedIdx !== -1) {
        this.queue.splice(removedIdx, 1);
        if (removedIdx <= this.queueIndex) {
          this.queueIndex = Math.max(-1, this.queueIndex - 1);
        }
      }
    }

    this.renderPlaylistTree();
    this.renderCurrentPlaylist();

    if (this.currentTrack) {
      this.updateNowPlayingUI(this.currentTrack);
    }
  }

  clearTrackDragIndicators() {
    document.querySelectorAll("#trackTableBody .track-row").forEach((el) => {
      el.classList.remove("drag-before", "drag-after");
    });
  }

  async reorderTrackInPlaylist(playlistId, draggedTrackId, targetTrackId, position) {
    if (!draggedTrackId || draggedTrackId === targetTrackId) return;
    const pl = await this.db.get("playlists", playlistId);
    if (!pl) return;

    const list = pl.trackIds.filter((id) => id !== draggedTrackId);
    const targetIdx = list.indexOf(targetTrackId);
    if (targetIdx === -1) return;

    const insertIdx = position === "before" ? targetIdx : targetIdx + 1;
    list.splice(insertIdx, 0, draggedTrackId);

    pl.trackIds = list;
    await this.db.put("playlists", pl);
    await this.reloadData();

    if (this.currentTrack && list.includes(this.currentTrack.id) && this.playMode !== "shuffle") {
      this.queue = list.map((id) => this.tracksMap.get(id)).filter(Boolean);
      this.queueIndex = this.queue.findIndex((t) => t.id === this.currentTrack.id);
    }

    this.renderCurrentPlaylist();
  }

  /* =========================================================
     自选多个歌单或子歌单进行随机播放弹窗
     ========================================================= */
  openMultiShuffleModal() {
    const body = document.getElementById("multiShuffleModalBody");
    body.innerHTML = "";

    const cascadeDefault = document.getElementById("cascadeSubCheck").checked;
    const preselected =
      this.multiShufflePlaylistIds.size > 0
        ? this.multiShufflePlaylistIds
        : new Set(
            cascadeDefault
              ? [this.activePlaylistId, ...this.getDescendantIds(this.activePlaylistId)]
              : [this.activePlaylistId]
          );

    const allNodes = this.buildFlattenedTree(null, 0, true);
    allNodes.forEach(({ playlist: pl, depth }) => {
      const label = document.createElement("label");
      label.className = "assign-row";
      label.style.paddingLeft = `${10 + depth * 18}px`;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = pl.id;
      checkbox.checked = preselected.has(pl.id);

      checkbox.addEventListener("change", () => {
        const cascade = document.getElementById("cascadeSubCheck").checked;
        if (cascade) {
          const descendantSet = new Set(this.getDescendantIds(pl.id));
          body.querySelectorAll("input[type='checkbox']").forEach((cb) => {
            if (descendantSet.has(cb.value)) {
              cb.checked = checkbox.checked;
            }
          });
        }
        this.updateMultiShuffleSummary();
      });

      const text = document.createElement("span");
      text.textContent = `${depth > 0 ? "└ " : ""}${pl.name}`;

      const directSongs = pl.trackIds.filter((id) => this.tracksMap.has(id)).length;
      const hasDescendants = this.getDescendantIds(pl.id).length > 0;
      const totalRecursive = hasDescendants ? this.getRecursiveTracks(pl.id).length : directSongs;
      const countSpan = document.createElement("span");
      countSpan.className = "assign-row-count";
      countSpan.textContent = hasDescendants
        ? `直属 ${directSongs} 首 · 含子歌单 ${totalRecursive} 首`
        : `${directSongs} 首`;

      label.append(checkbox, text, countSpan);
      body.appendChild(label);
    });

    this.updateMultiShuffleSummary();
    document.getElementById("multiShuffleModal").classList.remove("hidden");
  }

  updateMultiShuffleSummary() {
    const checkedIds = [...document.querySelectorAll("#multiShuffleModalBody input[type='checkbox']:checked")].map(
      (cb) => cb.value
    );
    const uniqueTracks = this.collectUniqueTracksFromPlaylists(checkedIds);
    document.getElementById(
      "multiShuffleSummary"
    ).textContent = `已选 ${checkedIds.length} 个歌单，共 ${uniqueTracks.length} 首去重歌曲`;
  }

  async startMultiShufflePlay() {
    const checkedIds = [...document.querySelectorAll("#multiShuffleModalBody input[type='checkbox']:checked")].map(
      (cb) => cb.value
    );

    if (checkedIds.length === 0) {
      alert("请至少勾选 1 个歌单或子歌单");
      return;
    }

    const uniqueTracks = this.collectUniqueTracksFromPlaylists(checkedIds);
    if (uniqueTracks.length === 0) {
      alert("选中的歌单中还没有可播放的歌曲");
      return;
    }

    this.multiShufflePlaylistIds = new Set(checkedIds);
    this.persistMultiShuffleScope();

    this.playMode = "shuffle";
    this.updatePlayModeUI();

    this.queue = shuffleArray(uniqueTracks);
    this.queueIndex = 0;

    document.getElementById("multiShuffleModal").classList.add("hidden");
    await this.playTrack(this.queue[0]);
  }

  async resetMultiShuffleScope() {
    this.multiShufflePlaylistIds.clear();
    this.persistMultiShuffleScope();
    this.updatePlayModeUI();

    const pl = this.getActivePlaylist();
    if (pl) {
      const tracks = pl.trackIds.map((id) => this.tracksMap.get(id)).filter(Boolean);
      if (tracks.length > 0) {
        this.queue = this.playMode === "shuffle" ? shuffleArray(tracks) : tracks;
        this.queueIndex = 0;
      }
    }

    document.getElementById("multiShuffleModal").classList.add("hidden");
  }

  /* =========================================================
     自选歌单 / 子歌单打包导出弹窗
     ========================================================= */
  openExportModal() {
    const body = document.getElementById("exportModalBody");
    body.innerHTML = "";

    const cascadeDefault = document.getElementById("exportCascadeCheck").checked;
    const preselected = new Set(
      cascadeDefault
        ? [this.activePlaylistId, ...this.getDescendantIds(this.activePlaylistId)]
        : [this.activePlaylistId]
    );

    const allNodes = this.buildFlattenedTree(null, 0, true);
    allNodes.forEach(({ playlist: pl, depth }) => {
      const label = document.createElement("label");
      label.className = "assign-row";
      label.style.paddingLeft = `${10 + depth * 18}px`;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = pl.id;
      checkbox.checked = preselected.has(pl.id);

      checkbox.addEventListener("change", () => {
        const cascade = document.getElementById("exportCascadeCheck").checked;
        if (cascade) {
          const descendantSet = new Set(this.getDescendantIds(pl.id));
          body.querySelectorAll("input[type='checkbox']").forEach((cb) => {
            if (descendantSet.has(cb.value)) {
              cb.checked = checkbox.checked;
            }
          });
        }
        this.updateExportSummary();
      });

      const text = document.createElement("span");
      text.textContent = `${depth > 0 ? "└ " : ""}${pl.name}`;

      const directSongs = pl.trackIds.filter((id) => this.tracksMap.has(id)).length;
      const countSpan = document.createElement("span");
      countSpan.className = "assign-row-count";
      countSpan.textContent = `${directSongs} 首`;

      label.append(checkbox, text, countSpan);
      body.appendChild(label);
    });

    this.updateExportSummary();
    document.getElementById("exportModal").classList.remove("hidden");
  }

  updateExportSummary() {
    const checkedIds = [...document.querySelectorAll("#exportModalBody input[type='checkbox']:checked")].map(
      (cb) => cb.value
    );
    const uniqueTracks = this.collectUniqueTracksFromPlaylists(checkedIds);
    document.getElementById(
      "exportSummary"
    ).textContent = `已选 ${checkedIds.length} 个歌单，共 ${uniqueTracks.length} 首去重歌曲`;
  }

  async confirmExportSelected() {
    const checkedIds = [...document.querySelectorAll("#exportModalBody input[type='checkbox']:checked")].map(
      (cb) => cb.value
    );

    if (checkedIds.length === 0) {
      alert("请至少勾选 1 个要导出的歌单或子歌单");
      return;
    }

    const jsonStr = await this.db.exportBackup(checkedIds);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    const singleName =
      checkedIds.length === 1
        ? this.playlists.find((p) => p.id === checkedIds[0])?.name.replace(/[\\/:*?"<>|]/g, "_")
        : `${checkedIds.length}个歌单合集`;

    a.href = url;
    a.download = `BillowGroove_${singleName}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    document.getElementById("exportModal").classList.add("hidden");
  }

  /* =========================================================
     自由分配歌曲到多级歌单弹窗
     ========================================================= */
  openAssignModal(track) {
    this.assigningTrackId = track.id;
    document.getElementById("assignModalTitle").textContent = `分配「${track.title}」`;

    const body = document.getElementById("assignModalBody");
    body.innerHTML = "";

    const allNodes = this.buildFlattenedTree(null, 0, true);
    allNodes.forEach(({ playlist: pl, depth }) => {
      const label = document.createElement("label");
      label.className = "assign-row";
      label.style.paddingLeft = `${10 + depth * 18}px`;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = pl.id;
      checkbox.checked = pl.trackIds.includes(track.id);

      const text = document.createElement("span");
      text.textContent = `${depth > 0 ? "└ " : ""}${pl.name}`;

      label.append(checkbox, text);
      body.appendChild(label);
    });

    document.getElementById("assignModal").classList.remove("hidden");
  }

  async saveAssignChanges() {
    if (!this.assigningTrackId) return;
    const trackId = this.assigningTrackId;
    const checkboxes = document.querySelectorAll("#assignModalBody input[type='checkbox']");

    for (const cb of checkboxes) {
      const pl = await this.db.get("playlists", cb.value);
      if (!pl) continue;

      const hasTrack = pl.trackIds.includes(trackId);
      if (cb.checked && !hasTrack) {
        pl.trackIds.push(trackId);
        await this.db.put("playlists", pl);
      } else if (!cb.checked && hasTrack) {
        pl.trackIds = pl.trackIds.filter((id) => id !== trackId);
        await this.db.put("playlists", pl);
      }
    }

    await this.reloadData();
    this.renderPlaylistTree();
    this.renderCurrentPlaylist();
    if (this.currentTrack) {
      this.updateNowPlayingUI(this.currentTrack);
    }
    document.getElementById("assignModal").classList.add("hidden");
  }

  async handleImportSearch() {
    const input = document.getElementById("searchInput").value;
    if (!input.trim()) return;

    const btn = document.getElementById("importBtn");
    btn.disabled = true;
    btn.textContent = "解析中...";

    try {
      this.pendingCandidates = await this.bili.parseInput(input);
      this.openImportModal();
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "解析";
    }
  }

  openImportModal() {
    const select = document.getElementById("targetPlaylistSelect");
    const allNodes = this.buildFlattenedTree(null, 0, true);

    select.innerHTML = allNodes
      .map(({ playlist: p, depth }) => {
        const prefix = depth > 0 ? `${" ".repeat(depth)}└ ` : "";
        const selected = p.id === this.activePlaylistId ? "selected" : "";
        return `<option value="${p.id}" ${selected}>${prefix}${p.name}</option>`;
      })
      .join("");

    const body = document.getElementById("importModalBody");
    body.innerHTML = "";

    this.pendingCandidates.forEach((item, idx) => {
      const row = document.createElement("label");
      row.className = "candidate-item";
      row.innerHTML = `
        <input type="checkbox" value="${idx}" checked />
        <img class="track-thumb" src="${item.coverUrl}" alt="" />
        <div style="min-width:0; flex:1;">
          <div style="font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"></div>
          <div style="font-size:12px; color:#9aa0ac;"></div>
        </div>
      `;
      const dateTag = item.pubdate ? ` · ${formatUploadDate(item.pubdate)}` : "";
      row.querySelector("div > div:first-child").textContent = item.title;
      row.querySelector("div > div:last-child").textContent = `${item.artist}${dateTag} · ${formatSeconds(item.duration)}`;
      body.appendChild(row);
    });

    document.getElementById("importModal").classList.remove("hidden");
  }

  async confirmImport() {
    const targetPlId = document.getElementById("targetPlaylistSelect").value;
    const pl = await this.db.get("playlists", targetPlId);
    if (!pl) return;

    const checkedBoxes = document.querySelectorAll("#importModalBody input[type='checkbox']:checked");
    for (const box of checkedBoxes) {
      const candidate = this.pendingCandidates[Number(box.value)];
      if (!candidate) continue;

      let trackToSave = candidate;
      if (!candidate.cid) {
        const pages = await this.bili.fetchVideoPages(candidate.bvid);
        trackToSave = pages[0];
      }

      const existing = await this.db.get("tracks", trackToSave.id);
      if (!existing) {
        await this.db.put("tracks", trackToSave);
      }
      if (!pl.trackIds.includes(trackToSave.id)) {
        pl.trackIds.push(trackToSave.id);
      }
    }

    await this.db.put("playlists", pl);
    await this.reloadData();
    this.activePlaylistId = pl.id;

    this.getBreadcrumbPath(pl.id).forEach((node) => this.expandedIds.add(node.id));

    this.renderPlaylistTree();
    this.renderCurrentPlaylist();
    document.getElementById("importModal").classList.add("hidden");
    document.getElementById("searchInput").value = "";
  }

 isTrackVolumeCalibrated(track) {
    if (!track) return true;
    if (track.volumeCalibrated === true) return true;
    const gain = Number(track.volumeGain);
    return Number.isFinite(gain) && gain !== 100;
  }

  buildTrackVolumeBadgeHtml(track) {
    if (!track) return "";
    if (this.calibratingTrackIds.has(track.id)) {
      return `<span class="track-vol-badge calibrating" title="正在后台测算响度...">测算中...</span>`;
    }
    const isAdjusted =
      this.isTrackVolumeCalibrated(track) ||
      track.volumeSource === "auto" ||
      track.volumeSource === "manual";
    if (!isAdjusted) {
      return "";
    }

    const gain = Math.min(140, Math.max(35, Number(track.volumeGain) || 100));
    const sourceLabel = this.formatVolumeSourceLabel(
      track.volumeSource,
      track.measuredLufs
    ).replace(/[()]/g, "");
    const offHint = this.autoVolumeEnabled ? "" : " · 全局均衡已关闭";
    const tooltip = `均衡音量：${gain}%${sourceLabel ? `（${sourceLabel}）` : ""}${offHint}`;
    const offClass = this.autoVolumeEnabled ? "" : " is-off";

    return `<span class="track-vol-badge${offClass}" title="${escapeHtml(tooltip)}">${gain}%</span>`;
  }

  hasTrackLyrics(track) {
    if (!track || typeof track.lrcText !== "string") return false;
    const withoutTimeTags = track.lrcText
      .replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, "")
      .trim();
    return withoutTimeTags.length > 0;
  }

  buildTrackNoLyricBadgeHtml(track) {
    if (!track || this.hasTrackLyrics(track)) return "";
    return `<span class="track-nolyric-badge" title="暂无歌词，点击右侧「编辑」或「听写校对」添加">!无词!</span>`;
  }

  updateAutoVolumeUI() {
    const btn = document.getElementById("autoVolBtn");
    if (!btn) return;
    if (this.autoVolumeEnabled) {
      btn.textContent = "均衡:开";
      btn.classList.add("active-scope");
      btn.title = "自动音量均衡：开启（播放未校准歌曲时后台静默测算并记住最佳音量）";
    } else {
      btn.textContent = "均衡:关";
      btn.classList.remove("active-scope");
      btn.title = "自动音量均衡：关闭（所有歌曲按原始 100% 音量播放）";
    }
  }

  getAudioContext() {
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    }
    return this.audioCtx;
  }

  computeTargetOutputVolume() {
    const volumeBar = document.getElementById("volumeBar");
    const master = this.audio.muted ? 0 : Number(volumeBar?.value ?? 0.8);
    const trackGain =
      this.autoVolumeEnabled && this.currentTrack
        ? (Number(this.currentTrack.volumeGain) || 100) / 100
        : 1;
    // 预留 0.7 基准余量，使偏轻曲目最高可放大至 140% 而不被浏览器 1.0 上限截断
    return Math.min(1, Math.max(0, master * trackGain * 0.7));
  }

  applyEffectiveVolume(smooth = false) {
    if (this.volumeRampFrame) {
      cancelAnimationFrame(this.volumeRampFrame);
      this.volumeRampFrame = null;
    }

    const target = this.computeTargetOutputVolume();
    if (!smooth || this.audio.paused || !this.audio.src) {
      this.audio.volume = target;
      return;
    }

    const startVol = this.audio.volume;
    const diff = target - startVol;
    if (Math.abs(diff) < 0.005) {
      this.audio.volume = target;
      return;
    }

    const durationMs = 600;
    const startTime = performance.now();
    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // 平滑缓动曲线，避免后台测算完成瞬间产生突兀的音量跳跃
      const eased = t * (2 - t);
      this.audio.volume = Math.min(1, Math.max(0, startVol + diff * eased));
      if (t < 1) {
        this.volumeRampFrame = requestAnimationFrame(step);
      } else {
        this.volumeRampFrame = null;
      }
    };
    this.volumeRampFrame = requestAnimationFrame(step);
  }

  async measureStreamLoudness(urls, signal = null) {
    const ctx = this.getAudioContext();
    if (!ctx) {
      throw new Error("当前浏览器不支持 Web Audio 响度分析");
    }

    let audioBuffer = null;
    let lastErr = null;

    for (const url of urls) {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      // 模拟 <audio> 发送 Range 请求头：先尝试前 1.5MB 分片（快速且避开大文件 567 限流），解码失败再试完整流
      for (const rangeVal of ["bytes=0-1572863", "bytes=0-"]) {
        if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
        try {
          const fetchOpts = {
            headers: { Range: rangeVal }
          };
          if (signal) fetchOpts.signal = signal;

          const res = await fetch(url, fetchOpts);
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const arrayBuffer = await res.arrayBuffer();
          if (!arrayBuffer || arrayBuffer.byteLength === 0) {
            throw new Error("空音频流");
          }
          audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
          if (audioBuffer) break;
        } catch (err) {
          if (err?.name === "AbortError") throw err;
          lastErr = err;
          // 如果是 HTTP 403/567 拒绝，直接切换下一条 CDN 线路，不再重复请求同一条链接
          if (/^HTTP \d+/.test(err?.message || "")) break;
        }
      }
      if (audioBuffer) break;
    }

    if (!audioBuffer) {
      throw lastErr || new Error("无法拉取音频流进行响度分析");
    }
    const numChannels = audioBuffer.numberOfChannels;
    const length = audioBuffer.length;
    const sampleRate = audioBuffer.sampleRate;

    if (!numChannels || !length || !sampleRate) {
      return { volumeGain: 100, dbfs: -14.4 };
    }

    const channels = [];
    for (let c = 0; c < numChannels; c++) {
      channels.push(audioBuffer.getChannelData(c));
    }

    // 400ms 积分窗口 + 200ms 步进，仿 EBU R128 门控响度测算
    const blockSize = Math.max(1, Math.floor(sampleRate * 0.4));
    const hopSize = Math.max(1, Math.floor(sampleRate * 0.2));
    const blockPowers = [];

    for (let start = 0; start < length; start += hopSize) {
      const end = Math.min(length, start + blockSize);
      const count = end - start;
      if (count < blockSize * 0.25 && blockPowers.length > 0) break;

      let sumSq = 0;
      for (let c = 0; c < numChannels; c++) {
        const data = channels[c];
        for (let i = start; i < end; i++) {
          const s = data[i];
          sumSq += s * s;
        }
      }

      const meanPower = sumSq / (count * numChannels);
      const blockDb = 10 * Math.log10(meanPower + 1e-12);
      // 绝对静音门限（-60 dBFS）：过滤纯静音前奏、尾奏与停顿
      if (blockDb > -60) {
        blockPowers.push({ power: meanPower, db: blockDb });
      }
    }

    if (blockPowers.length === 0) {
      return { volumeGain: 100, dbfs: -60 };
    }

    const ungatedPower =
      blockPowers.reduce((acc, b) => acc + b.power, 0) / blockPowers.length;
    const ungatedDb = 10 * Math.log10(ungatedPower + 1e-12);

    // 相对门限（-10 dB）：过滤极轻的间奏/气口，避免拉低整首歌的真实主体响度
    const relativeThreshold = ungatedDb - 10;
    const gatedBlocks = blockPowers.filter((b) => b.db >= relativeThreshold);
    const activeBlocks = gatedBlocks.length > 0 ? gatedBlocks : blockPowers;

    const gatedPower =
      activeBlocks.reduce((acc, b) => acc + b.power, 0) / activeBlocks.length;
    const gatedRms = Math.sqrt(gatedPower);
    const dbfs = 20 * Math.log10(gatedRms + 1e-9);

    // 目标基准 RMS = 0.19（约 -14.4 dBFS，贴合流行与二次元曲目标准响度）
    const targetRms = 0.19;
    const rawPct = Math.round((targetRms / Math.max(gatedRms, 0.01)) * 100);
    const snappedPct = rawPct >= 96 && rawPct <= 104 ? 100 : rawPct;
    const clampedPct = Math.min(140, Math.max(35, snappedPct));

    return {
      volumeGain: clampedPct,
      dbfs: Math.round(dbfs * 10) / 10
    };
  }

  async autoCalibrateTrackVolume(track, urls, requestId) {
    if (!track || this.calibratingTrackIds.has(track.id)) return;

    if (this.calibrationAbortController) {
      this.calibrationAbortController.abort();
    }
    const controller = new AbortController();
    this.calibrationAbortController = controller;
    this.calibratingTrackIds.add(track.id);
    this.renderCurrentPlaylist();

    if (this.currentTrack?.id === track.id) {
      this.updateNowPlayingUI(track);
    }

    try {
      const result = await this.measureStreamLoudness(urls, controller.signal);

      // 若用户在测算期间已经手动改过这首歌的音量，则尊重用户手动设置不覆盖
      const latestTrack = (await this.db.get("tracks", track.id)) || track;
      if (latestTrack.volumeSource === "manual") {
        return;
      }

      latestTrack.volumeGain = result.volumeGain;
      latestTrack.volumeCalibrated = true;
      latestTrack.volumeSource = "auto";
      latestTrack.measuredLufs = result.dbfs;

      await this.db.put("tracks", latestTrack);
      this.tracksMap.set(latestTrack.id, latestTrack);

      if (this.currentTrack?.id === latestTrack.id) {
        this.currentTrack = latestTrack;
        this.applyEffectiveVolume(true);
      }
      this.renderCurrentPlaylist();
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.warn("[BillowGroove] 自动音量测算跳过:", err?.message || err);
      }
    } finally {
      this.calibratingTrackIds.delete(track.id);
      if (this.calibrationAbortController === controller) {
        this.calibrationAbortController = null;
      }
      if (this.currentTrack?.id === track.id && requestId === this.playRequestId) {
        this.updateNowPlayingUI(this.currentTrack);
      }
      this.renderCurrentPlaylist();
    }
  }

  formatVolumeSourceLabel(source, dbfs) {
    const dbPart = Number.isFinite(Number(dbfs)) ? ` · ${dbfs} dBFS` : "";
    if (source === "auto") return `(自动测算${dbPart})`;
    if (source === "manual") return `(手动校准${dbPart})`;
    return "";
  }

  openEditModal(track) {
    if (!track) return;
    this.editingTrack = track;
    this.originalEditOffset = Number(track.lrcOffset) || 0;
    this.originalEditVolumeGain = Number(track.volumeGain) || 100;
    this.originalEditVolumeCalibrated = Boolean(track.volumeCalibrated);
    this.originalEditVolumeSource = track.volumeSource || "";
    this.originalEditMeasuredLufs = track.measuredLufs;
    this.draftVolumeSource = track.volumeSource || "";
    this.draftMeasuredLufs = track.measuredLufs;

    document.getElementById("editTitleInput").value = track.title;
    document.getElementById("editArtistInput").value = track.artist;
    document.getElementById("editCoverInput").value = track.coverUrl;
    document.getElementById("editVolumeInput").value = this.originalEditVolumeGain;
    document.getElementById("editVolumeValueText").textContent = `${this.originalEditVolumeGain}%`;
    document.getElementById("editVolumeSourceTag").textContent = this.formatVolumeSourceLabel(
      this.draftVolumeSource,
      this.draftMeasuredLufs
    );
    document.getElementById("editLrcOffsetInput").value = this.originalEditOffset;
    document.getElementById("editLrcInput").value = track.lrcText || "";
    document.getElementById("editVolumeManualPanel")?.classList.add("hidden");
    const foldArrow = document.getElementById("volumeFoldArrow");
    if (foldArrow) foldArrow.textContent = "▸";
    document.getElementById("editModal").classList.remove("hidden");
  }

  /* 累计听歌时长与单曲播放次数追踪引擎 */
  loadListeningStats() {
    try {
      const raw = localStorage.getItem("bilimusic_listening_stats");
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          totalSeconds: Number(parsed.totalSeconds) || 0,
          totalPlays: Number(parsed.totalPlays) || 0,
          dailySeconds:
            parsed.dailySeconds && typeof parsed.dailySeconds === "object"
              ? parsed.dailySeconds
              : {},
          firstUsedAt: Number(parsed.firstUsedAt) || Date.now()
        };
      }
    } catch {}
    return {
      totalSeconds: 0,
      totalPlays: 0,
      dailySeconds: {},
      firstUsedAt: Date.now()
    };
  }

  saveListeningStats() {
    try {
      localStorage.setItem("bilimusic_listening_stats", JSON.stringify(this.listeningStats));
    } catch {}
  }

  formatHoursCompact(seconds) {
    const sec = Math.max(0, Number(seconds) || 0);
    const hours = sec / 3600;
    if (hours >= 100) return `${hours.toFixed(0)} 小时`;
    return `${hours.toFixed(1)} 小时`;
  }

  formatTrackStatBadge(track) {
    if (!track) return null;
    const count = Math.max(0, Math.floor(Number(track.playCount) || 0));
    const sec = Math.max(0, Number(track.listenSeconds) || 0);
    if (count <= 0 && sec < 60) return null;

    const hours = sec / 3600;
    const mins = Math.max(1, Math.round(sec / 60));
    let label = "";
    if (hours >= 0.1) {
      label = count > 0 ? `${count}次 · ${hours.toFixed(1)}h` : `${hours.toFixed(1)}h`;
    } else if (count > 0) {
      label = `${count}次`;
    } else {
      label = `${mins}分钟`;
    }

    const durationText = hours >= 0.1 ? `${hours.toFixed(2)} 小时（${mins} 分钟）` : `${mins} 分钟`;
    const tooltip = `有效播放 ${count} 次 · 累计收听 ${durationText}`;
    return { label, tooltip };
  }

  updateListeningStatsUI() {
    const btn = document.getElementById("openStatsBtn");
    if (!btn) return;
    const totalSec = (Number(this.listeningStats.totalSeconds) || 0) + this.pendingGlobalSeconds;
    btn.textContent = `🎧 ${this.formatHoursCompact(totalSec)}`;
  }

  async flushListeningProgress(forceDbWrite = false) {
    const todayKey = getLocalDateKey();

    if (this.pendingGlobalSeconds > 0) {
      const addGlobal = this.pendingGlobalSeconds;
      this.pendingGlobalSeconds = 0;
      this.listeningStats.totalSeconds = (Number(this.listeningStats.totalSeconds) || 0) + addGlobal;
      this.listeningStats.dailySeconds[todayKey] =
        (Number(this.listeningStats.dailySeconds[todayKey]) || 0) + addGlobal;
      this.saveListeningStats();
      this.updateListeningStatsUI();
    }

    if (this.pendingTrackSeconds > 0 && this.sessionTrackId) {
      const targetTrack =
        this.tracksMap.get(this.sessionTrackId) ||
        (this.currentTrack?.id === this.sessionTrackId ? this.currentTrack : null);
      if (targetTrack) {
        const addTrack = this.pendingTrackSeconds;
        this.pendingTrackSeconds = 0;
        targetTrack.listenSeconds = (Number(targetTrack.listenSeconds) || 0) + addTrack;
        if (forceDbWrite) {
          try {
            await this.db.put("tracks", targetTrack);
          } catch {}
        }
      } else {
        this.pendingTrackSeconds = 0;
      }
    }
  }

  async handlePlaybackTimeTick() {
    if (
      this.audio.paused ||
      this.audio.muted ||
      this.audio.volume <= 0 ||
      !this.currentTrack
    ) {
      this.lastPlayTickTime = null;
      return;
    }

    const now = performance.now();
    if (this.lastPlayTickTime === null) {
      this.lastPlayTickTime = now;
      return;
    }

    const deltaSec = (now - this.lastPlayTickTime) / 1000;
    this.lastPlayTickTime = now;

    if (deltaSec <= 0) return;
    const safeDelta = Math.min(deltaSec, 15);

    this.pendingGlobalSeconds += safeDelta;
    this.pendingTrackSeconds += safeDelta;
    this.sessionListenedSeconds += safeDelta;

    if (!this.sessionCountedPlay && this.sessionTrackId === this.currentTrack.id) {
      const dur = Number(this.audio.duration) || Number(this.currentTrack.duration) || 0;
      const threshold = dur > 0 ? Math.min(30, Math.max(8, dur * 0.5)) : 20;

      if (this.sessionListenedSeconds >= threshold) {
        this.sessionCountedPlay = true;
        this.listeningStats.totalPlays = (Number(this.listeningStats.totalPlays) || 0) + 1;
        this.currentTrack.playCount = (Number(this.currentTrack.playCount) || 0) + 1;
        this.currentTrack.lastPlayedAt = Date.now();
        this.tracksMap.set(this.currentTrack.id, this.currentTrack);

        await this.flushListeningProgress(true);
        return;
      }
    }

    if (this.pendingGlobalSeconds >= 5 || this.pendingTrackSeconds >= 5) {
      await this.flushListeningProgress(true);
      if (!document.getElementById("statsModal")?.classList.contains("hidden")) {
        this.renderStatsModal();
      }
    } else {
      this.updateListeningStatsUI();
    }
  }

  computeListeningStreak() {
    const daily = this.listeningStats.dailySeconds || {};
    const activeDayKeys = Object.keys(daily).filter((k) => (Number(daily[k]) || 0) >= 60);
    const activeSet = new Set(activeDayKeys);

    const today = new Date();
    const todayKey = getLocalDateKey(today);
    const yesterday = new Date(today.getTime() - 86400000);
    const yesterdayKey = getLocalDateKey(yesterday);

    let streak = 0;
    let cursor = null;
    if (activeSet.has(todayKey)) {
      cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    } else if (activeSet.has(yesterdayKey)) {
      cursor = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());
    }

    while (cursor && activeSet.has(getLocalDateKey(cursor))) {
      streak += 1;
      cursor = new Date(cursor.getTime() - 86400000);
    }

    return {
      streakDays: streak,
      activeDays: activeDayKeys.length
    };
  }

  openStatsModal() {
    this.listeningStats = this.loadListeningStats();
    this.renderStatsModal();
    document.getElementById("statsModal").classList.remove("hidden");
  }

  renderStatsModal() {
    const totalSec = (Number(this.listeningStats.totalSeconds) || 0) + this.pendingGlobalSeconds;
    const totalHours = totalSec / 3600;
    const totalMins = Math.round(totalSec / 60);
    const totalPlays = Number(this.listeningStats.totalPlays) || 0;

    const todayKey = getLocalDateKey();
    const todaySec =
      (Number(this.listeningStats.dailySeconds?.[todayKey]) || 0) + this.pendingGlobalSeconds;
    const todayMins = Math.round(todaySec / 60);
    const todayHours = todaySec / 3600;

    const allTracks = [...this.tracksMap.values()];
    const listenedTracks = allTracks.filter(
      (t) => (Number(t.playCount) || 0) > 0 || (Number(t.listenSeconds) || 0) > 0
    );

    const { streakDays, activeDays } = this.computeListeningStreak();

    document.getElementById("statTotalHours").textContent = `${totalHours.toFixed(1)} 小时`;
    document.getElementById("statTotalMinutes").textContent = `共 ${totalMins} 分钟`;
    document.getElementById("statTotalPlays").textContent = `${totalPlays} 次`;
    document.getElementById("statUniqueTracks").textContent = `听过 ${listenedTracks.length} 首歌曲`;
    document.getElementById("statTodayMinutes").textContent = `${todayMins} 分钟`;
    document.getElementById("statTodayHours").textContent = `${todayHours.toFixed(2)} 小时`;
    document.getElementById("statStreakDays").textContent = `${streakDays} 天`;
    document.getElementById("statActiveDays").textContent = `累计活跃 ${activeDays} 天`;

    document.querySelectorAll(".stats-tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.sort === this.statsSortMode);
    });

    const sortedTracks = [...listenedTracks]
      .sort((a, b) => {
        if (this.statsSortMode === "plays") {
          const diff = (Number(b.playCount) || 0) - (Number(a.playCount) || 0);
          return diff !== 0 ? diff : (Number(b.listenSeconds) || 0) - (Number(a.listenSeconds) || 0);
        }
        const diff = (Number(b.listenSeconds) || 0) - (Number(a.listenSeconds) || 0);
        return diff !== 0 ? diff : (Number(b.playCount) || 0) - (Number(a.playCount) || 0);
      })
      .slice(0, 10);

    const tracksListEl = document.getElementById("statsTopTracksList");
    tracksListEl.innerHTML = "";
    if (sortedTracks.length === 0) {
      tracksListEl.innerHTML = `<div class="stats-empty">还没有听歌记录，开始播放音乐后这里会自动生成榜单</div>`;
    } else {
      sortedTracks.forEach((t, idx) => {
        const sec = Number(t.listenSeconds) || 0;
        const count = Number(t.playCount) || 0;
        const hours = sec / 3600;
        const timeStr = hours >= 0.1 ? `${hours.toFixed(1)} 小时` : `${Math.max(1, Math.round(sec / 60))} 分钟`;

        const row = document.createElement("div");
        row.className = "stats-rank-item clickable";
        row.innerHTML = `
          <span class="stats-rank-num ${idx < 3 ? "top3" : ""}">${idx + 1}</span>
          <img class="stats-rank-thumb" src="${t.coverUrl}" alt="" />
          <div class="stats-rank-meta">
            <div class="stats-rank-title">${escapeHtml(t.title)}</div>
            <div class="stats-rank-sub">${escapeHtml(t.artist)}</div>
          </div>
          <span class="stats-rank-metric">${timeStr} · ${count} 次</span>
        `;
        row.addEventListener("click", () => {
          document.getElementById("statsModal").classList.add("hidden");
          this.playFromSearchResults(t, sortedTracks);
        });
        tracksListEl.appendChild(row);
      });
    }

    const artistMap = new Map();
    for (const t of listenedTracks) {
      const name = (t.artist || "未知歌手").trim();
      if (!artistMap.has(name)) {
        artistMap.set(name, { artist: name, seconds: 0, plays: 0, trackCount: 0 });
      }
      const entry = artistMap.get(name);
      entry.seconds += Number(t.listenSeconds) || 0;
      entry.plays += Number(t.playCount) || 0;
      entry.trackCount += 1;
    }

    const sortedArtists = [...artistMap.values()]
      .sort((a, b) => {
        if (this.statsSortMode === "plays") {
          return b.plays !== a.plays ? b.plays - a.plays : b.seconds - a.seconds;
        }
        return b.seconds !== a.seconds ? b.seconds - a.seconds : b.plays - a.plays;
      })
      .slice(0, 5);

    const artistsListEl = document.getElementById("statsTopArtistsList");
    artistsListEl.innerHTML = "";
    if (sortedArtists.length === 0) {
      artistsListEl.innerHTML = `<div class="stats-empty">暂无常听歌手数据</div>`;
    } else {
      sortedArtists.forEach((a, idx) => {
        const hours = a.seconds / 3600;
        const timeStr = hours >= 0.1 ? `${hours.toFixed(1)} 小时` : `${Math.max(1, Math.round(a.seconds / 60))} 分钟`;
        const row = document.createElement("div");
        row.className = "stats-rank-item";
        row.innerHTML = `
          <span class="stats-rank-num ${idx < 3 ? "top3" : ""}">${idx + 1}</span>
          <div class="stats-rank-meta">
            <div class="stats-rank-title">${escapeHtml(a.artist)}</div>
            <div class="stats-rank-sub">听过 ${a.trackCount} 首作品</div>
          </div>
          <span class="stats-rank-metric">${timeStr} · ${a.plays} 次</span>
        `;
        artistsListEl.appendChild(row);
      });
    }
  }

  async createTopTracksPlaylist() {
    const allTracks = [...this.tracksMap.values()].filter(
      (t) => (Number(t.playCount) || 0) > 0 || (Number(t.listenSeconds) || 0) > 0
    );
    if (allTracks.length === 0) {
      alert("还没有足够的听歌记录，多听几首歌再来生成吧！");
      return;
    }

    const top20 = allTracks
      .sort((a, b) => {
        if (this.statsSortMode === "plays") {
          return (Number(b.playCount) || 0) - (Number(a.playCount) || 0);
        }
        return (Number(b.listenSeconds) || 0) - (Number(a.listenSeconds) || 0);
      })
      .slice(0, 20);

    const dateTag = getLocalDateKey().slice(5);
    const newPl = {
      id: `pl_top_${Date.now()}`,
      name: `我的常听 Top ${top20.length} (${dateTag})`,
      parentId: null,
      order: this.getChildren(null).length,
      createdAt: Date.now(),
      trackIds: top20.map((t) => t.id)
    };

    await this.db.put("playlists", newPl);
    await this.reloadData();
    this.activePlaylistId = newPl.id;
    this.renderPlaylistTree();
    this.renderCurrentPlaylist();
    document.getElementById("statsModal").classList.add("hidden");
    alert(`已为你创建歌单「${newPl.name}」，共收录 ${top20.length} 首常听歌曲！`);
  }

  async saveTrackEdit() {
    if (!this.editingTrack) return;
    this.editingTrack.title = document.getElementById("editTitleInput").value.trim() || this.editingTrack.title;
    this.editingTrack.artist = document.getElementById("editArtistInput").value.trim() || this.editingTrack.artist;
    this.editingTrack.coverUrl = normalizeHttps(document.getElementById("editCoverInput").value.trim()) || this.editingTrack.coverUrl;

    const rawVol = parseInt(document.getElementById("editVolumeInput").value, 10);
    const finalVol = Number.isFinite(rawVol) ? Math.min(140, Math.max(35, rawVol)) : 100;
    this.editingTrack.volumeGain = finalVol;
    this.editingTrack.volumeCalibrated = true;
    this.editingTrack.volumeSource =
      this.draftVolumeSource === "auto"
        ? "auto"
        : finalVol !== this.originalEditVolumeGain || this.originalEditVolumeCalibrated
          ? "manual"
          : this.originalEditVolumeSource || "manual";
    if (Number.isFinite(Number(this.draftMeasuredLufs))) {
      this.editingTrack.measuredLufs = Number(this.draftMeasuredLufs);
    }

    const rawOffset = parseFloat(document.getElementById("editLrcOffsetInput").value);
    this.editingTrack.lrcOffset = Number.isFinite(rawOffset) ? Math.round(rawOffset * 100) / 100 : 0;
    this.editingTrack.lrcText = document.getElementById("editLrcInput").value;

    await this.db.put("tracks", this.editingTrack);
    await this.reloadData();

    if (this.currentTrack?.id === this.editingTrack.id) {
      this.currentTrack = this.editingTrack;
      this.applyEffectiveVolume();
      this.updateNowPlayingUI(this.currentTrack);
    }
    this.renderCurrentPlaylist();
    document.getElementById("editModal").classList.add("hidden");
  }

  /* =========================================================
     在线听写打轴与歌词逐行校对工作台
     ========================================================= */
  async openLyricSyncModal(targetTrack = null) {
    const track = targetTrack || this.currentTrack;
    if (!track) return;

    this.syncingTrack = track;
    this.syncScriptQueue = [];
    this.syncStampLocked = false;
    this.audio.playbackRate = 1;

    const speedBtn = document.getElementById("syncSpeedBtn");
    if (speedBtn) speedBtn.textContent = "1.0x";

    document.getElementById("syncTrackTitle").textContent = `听写校对 · ${track.title}`;
    document.getElementById("syncScriptDrawer")?.classList.add("hidden");
    document.getElementById("syncScriptTextarea").value = "";
    document.getElementById("syncScriptQueueStatus").textContent = "未载入底稿队列";

    // 若从编辑弹窗打开，优先读取编辑框中的最新草稿与最新偏移值
    const editModalVisible = !document.getElementById("editModal")?.classList.contains("hidden");
    const sourceLrc =
      editModalVisible && this.editingTrack?.id === track.id
        ? document.getElementById("editLrcInput").value
        : track.lrcText || "";
    const parsedEditOffset = parseFloat(document.getElementById("editLrcOffsetInput")?.value);
    this.syncBaseOffset =
      editModalVisible && this.editingTrack?.id === track.id && Number.isFinite(parsedEditOffset)
        ? parsedEditOffset
        : Number(track.lrcOffset) || 0;

    const offsetNotice = document.getElementById("syncOffsetNotice");
    if (offsetNotice) {
      if (this.syncBaseOffset !== 0) {
        const sign = this.syncBaseOffset > 0 ? "+" : "";
        offsetNotice.textContent = `已自动计入全局偏移 ${sign}${this.syncBaseOffset}s`;
        offsetNotice.classList.remove("hidden");
      } else {
        offsetNotice.classList.add("hidden");
      }
    }

    this.syncLines = parseLrcToLineList(sourceLrc);
    this.renderSyncKeptList();

    document.getElementById("lyricSyncModal").classList.remove("hidden");

    // 自动确保音频流已加载到当前歌曲
    if (this.currentTrack?.id !== track.id || !this.audio.src) {
      await this.playTrack(track);
    }

    this.syncDraftTimestamp = this.computeCapturedLrcTime();
    this.updateSyncStampUI();
    this.updateSyncTransportUI();

    const lineInput = document.getElementById("syncLineInput");
    lineInput.value = "";
    lineInput.focus();
  }

  closeLyricSyncModal() {
    this.audio.playbackRate = 1;
    this.syncingTrack = null;
    document.getElementById("lyricSyncModal").classList.add("hidden");
  }

  computeCapturedLrcTime() {
    const rawCur = this.audio.currentTime || 0;
    const lrcTime = rawCur - this.syncBaseOffset;
    return Math.max(0, Math.round(lrcTime * 100) / 100);
  }

  updateSyncStampUI() {
    const badge = document.getElementById("syncStampBadge");
    if (badge) {
      badge.textContent = formatLrcTimestamp(this.syncDraftTimestamp, false);
    }
  }

  updateSyncTransportUI() {
    if (!this.syncingTrack) return;
    const playBtn = document.getElementById("syncPlayPauseBtn");
    if (playBtn) {
      playBtn.textContent = this.audio.paused ? "▶ 播放" : "⏸ 暂停";
    }

    const cur = this.audio.currentTime || 0;
    const dur = this.audio.duration || 0;
    const curEl = document.getElementById("syncCurrentTimeText");
    const durEl = document.getElementById("syncDurationText");
    const barEl = document.getElementById("syncProgressBar");

    if (curEl) curEl.textContent = formatLrcTimestamp(cur, false);
    if (durEl) durEl.textContent = formatLrcTimestamp(dur, false);
    if (barEl && dur > 0) {
      barEl.value = (cur / dur) * 100;
    }

    // 尚未开始输入当前行时，待命时间点随播放进度实时走动（同步计入手调的全局歌词延迟）
    if (!this.syncStampLocked) {
      this.syncDraftTimestamp = this.computeCapturedLrcTime();
      this.updateSyncStampUI();
    }

    // 高亮已保留列表中当前正在播放到的歌词行（与主舞台 effectiveTime 算法一致）
    const effectiveCur = cur - this.syncBaseOffset;
    let activeIdx = -1;
    for (let i = 0; i < this.syncLines.length; i++) {
      if (effectiveCur >= this.syncLines[i].time) {
        activeIdx = i;
      } else {
        break;
      }
    }
    document.querySelectorAll("#syncKeptList .sync-kept-row").forEach((row, idx) => {
      row.classList.toggle("active", idx === activeIdx);
    });
  }

  commitCurrentSyncLine() {
    const input = document.getElementById("syncLineInput");
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }

    const time = Math.max(0, Math.round(this.syncDraftTimestamp * 100) / 100);
    const newId = `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    this.syncLines.push({ id: newId, time, text });
    this.syncLines.sort((a, b) => a.time - b.time);

    this.renderSyncKeptList(newId);

    // 若载入了纯文本底稿队列，自动弹出下一句供继续编辑打轴
    if (this.syncScriptQueue.length > 0) {
      input.value = this.syncScriptQueue.shift();
      this.updateScriptQueueStatus();
    } else {
      input.value = "";
    }

    this.syncStampLocked = false;
    this.syncDraftTimestamp = this.computeCapturedLrcTime();
    this.updateSyncStampUI();
    input.focus();
  }

  updateScriptQueueStatus() {
    const statusEl = document.getElementById("syncScriptQueueStatus");
    if (!statusEl) return;
    statusEl.textContent =
      this.syncScriptQueue.length > 0
        ? `待打轴队列剩余 ${this.syncScriptQueue.length} 行`
        : "底稿队列已全部校对完成";
  }

  renderSyncKeptList(scrollToId = null) {
    const listEl = document.getElementById("syncKeptList");
    const countEl = document.getElementById("syncKeptCount");
    if (countEl) countEl.textContent = String(this.syncLines.length);

    listEl.innerHTML = "";
    if (this.syncLines.length === 0) {
      listEl.innerHTML = `<div class="stats-empty">还没有保留的歌词行，播放音频并在上方输入框按 Enter 即可逐行保留</div>`;
      return;
    }

    this.syncLines.forEach((line) => {
      const row = document.createElement("div");
      row.className = "sync-kept-row";
      row.dataset.id = line.id;

      const timeBtn = document.createElement("button");
      timeBtn.type = "button";
      timeBtn.className = "sync-time-jump";
      timeBtn.textContent = formatLrcTimestamp(line.time, false);
      timeBtn.title = "点击跳转到此时间点试听";
      timeBtn.addEventListener("click", () => {
        if (this.audio.src) {
          this.audio.currentTime = Math.max(0, line.time + this.syncBaseOffset);
          if (this.audio.paused) this.audio.play().catch(() => {});
        }
      });

      const minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.className = "sync-nudge-btn";
      minusBtn.textContent = "-0.2s";
      minusBtn.title = "该行时间点提前 0.2 秒";
      minusBtn.addEventListener("click", () => {
        line.time = Math.max(0, Math.round((line.time - 0.2) * 100) / 100);
        this.syncLines.sort((a, b) => a.time - b.time);
        this.renderSyncKeptList(line.id);
      });

      const plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.className = "sync-nudge-btn";
      plusBtn.textContent = "+0.2s";
      plusBtn.title = "该行时间点延后 0.2 秒";
      plusBtn.addEventListener("click", () => {
        line.time = Math.round((line.time + 0.2) * 100) / 100;
        this.syncLines.sort((a, b) => a.time - b.time);
        this.renderSyncKeptList(line.id);
      });

      const textInput = document.createElement("input");
      textInput.type = "text";
      textInput.className = "sync-row-text";
      textInput.value = line.text;
      textInput.title = "可直接修改此行文字";
      textInput.addEventListener("input", () => {
        line.text = textInput.value;
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-icon";
      delBtn.textContent = "✕";
      delBtn.title = "删除此行";
      delBtn.addEventListener("click", () => {
        this.syncLines = this.syncLines.filter((item) => item.id !== line.id);
        this.renderSyncKeptList();
      });

      row.append(timeBtn, minusBtn, plusBtn, textInput, delBtn);
      listEl.appendChild(row);
    });

    if (scrollToId) {
      const targetRow = listEl.querySelector(`[data-id="${scrollToId}"]`);
      targetRow?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  async saveLyricSyncResult() {
    if (!this.syncingTrack) return;

    const validLines = this.syncLines
      .map((l) => ({ time: l.time, text: (l.text || "").trim() }))
      .filter((l) => l.text.length > 0)
      .sort((a, b) => a.time - b.time);

    const lrcText = validLines
      .map((l) => `${formatLrcTimestamp(l.time, true)} ${l.text}`)
      .join("\n");

    const track = (await this.db.get("tracks", this.syncingTrack.id)) || this.syncingTrack;
    track.lrcText = lrcText;
    await this.db.put("tracks", track);
    this.tracksMap.set(track.id, track);

    if (this.currentTrack?.id === track.id) {
      this.currentTrack = track;
      this.lyricEngine.parse(lrcText, track.lrcOffset || 0);
      this.lyricEngine.sync(this.audio.currentTime || 0);
    }

    if (this.editingTrack?.id === track.id) {
      this.editingTrack = track;
      const editLrcEl = document.getElementById("editLrcInput");
      if (editLrcEl) editLrcEl.value = lrcText;
    }

    this.renderCurrentPlaylist();
    this.closeLyricSyncModal();
  }

  setupMediaSession() {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.setActionHandler("play", () => this.audio.play());
    navigator.mediaSession.setActionHandler("pause", () => this.audio.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => this.playPrev());
    navigator.mediaSession.setActionHandler("nexttrack", () => this.playNext(true));
  }

  updateMediaSessionMetadata(track) {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      artwork: [{ src: track.coverUrl, sizes: "512x512", type: "image/jpeg" }]
    });
  }

  initPanelResizers() {
    const shell = document.querySelector(".app-shell");
    const sidebar = shell?.querySelector(".sidebar");
    const mainContent = shell?.querySelector(".main-content");
    const lyricPanel = shell?.querySelector(".lyric-panel");
    const leftSplitter = document.getElementById("leftSplitter");
    const rightSplitter = document.getElementById("rightSplitter");

    if (!shell || !sidebar || !mainContent || !lyricPanel || !leftSplitter || !rightSplitter) {
      return;
    }

    let leftRatio = null;
    let rightRatio = null;

    try {
      const saved = JSON.parse(localStorage.getItem("bilimusic_panel_ratios") || "null");
      if (saved && typeof saved === "object") {
        if (typeof saved.left === "number" && saved.left >= 0 && saved.left <= 1) {
          leftRatio = saved.left;
        }
        if (typeof saved.right === "number" && saved.right >= 0 && saved.right <= 1) {
          rightRatio = saved.right;
        }
      }
    } catch {}

    const getSplitterSpace = () =>
      (leftSplitter.offsetWidth || 5) + (rightSplitter.offsetWidth || 5);

    const getDefaultWidths = () => {
      const prevL = shell.style.getPropertyValue("--left-sidebar-width");
      const prevR = shell.style.getPropertyValue("--right-panel-width");
      const prevLCol = sidebar.classList.contains("panel-collapsed");
      const prevRCol = lyricPanel.classList.contains("panel-collapsed");

      shell.style.removeProperty("--left-sidebar-width");
      shell.style.removeProperty("--right-panel-width");
      sidebar.classList.remove("panel-collapsed");
      lyricPanel.classList.remove("panel-collapsed");

      const defaultL = Math.round(sidebar.getBoundingClientRect().width);
      const defaultR = Math.round(lyricPanel.getBoundingClientRect().width);

      if (prevL) shell.style.setProperty("--left-sidebar-width", prevL);
      if (prevR) shell.style.setProperty("--right-panel-width", prevR);
      sidebar.classList.toggle("panel-collapsed", prevLCol);
      lyricPanel.classList.toggle("panel-collapsed", prevRCol);

      return { defaultL, defaultR };
    };

    const applyPanelWidths = (persist = false) => {
      if (window.innerWidth <= 720) {
        shell.style.removeProperty("--left-sidebar-width");
        shell.style.removeProperty("--right-panel-width");
        sidebar.classList.remove("panel-collapsed");
        mainContent.classList.remove("panel-collapsed");
        lyricPanel.classList.remove("panel-collapsed");
        return;
      }

      const shellWidth = shell.getBoundingClientRect().width;
      const avail = Math.max(0, shellWidth - getSplitterSpace());

      let leftPx = null;
      let rightPx = null;

      if (leftRatio !== null && rightRatio !== null) {
        leftPx = Math.round(avail * leftRatio);
        if (Math.abs(1 - leftRatio - rightRatio) < 0.001) {
          rightPx = Math.max(0, avail - leftPx);
        } else {
          rightPx = Math.min(Math.max(0, avail - leftPx), Math.round(avail * rightRatio));
        }
      } else if (leftRatio !== null) {
        const curRight = lyricPanel.getBoundingClientRect().width;
        leftPx = Math.min(Math.max(0, avail - curRight), Math.round(avail * leftRatio));
      } else if (rightRatio !== null) {
        const curLeft = sidebar.getBoundingClientRect().width;
        rightPx = Math.min(Math.max(0, avail - curLeft), Math.round(avail * rightRatio));
      }

      if (leftPx !== null) {
        shell.style.setProperty("--left-sidebar-width", `${leftPx}px`);
      } else {
        shell.style.removeProperty("--left-sidebar-width");
      }

      if (rightPx !== null) {
        shell.style.setProperty("--right-panel-width", `${rightPx}px`);
      } else {
        shell.style.removeProperty("--right-panel-width");
      }

      sidebar.classList.toggle("panel-collapsed", leftRatio === 0);
      lyricPanel.classList.toggle("panel-collapsed", rightRatio === 0);

      const actualLeft = leftPx !== null ? leftPx : sidebar.getBoundingClientRect().width;
      const actualRight = rightPx !== null ? rightPx : lyricPanel.getBoundingClientRect().width;
      const actualMain = Math.max(0, avail - actualLeft - actualRight);
      mainContent.classList.toggle("panel-collapsed", actualMain <= 1);

      if (persist) {
        try {
          localStorage.setItem(
            "bilimusic_panel_ratios",
            JSON.stringify({ left: leftRatio, right: rightRatio })
          );
        } catch {}
      }
    };

    const startDrag = (side, splitterEl, downEvent) => {
      downEvent.preventDefault();
      if (window.innerWidth <= 720) return;

      const initAvail = Math.max(1, shell.getBoundingClientRect().width - getSplitterSpace());
      const otherLeftRatio =
        leftRatio !== null
          ? leftRatio
          : Math.min(1, Math.max(0, sidebar.getBoundingClientRect().width / initAvail));
      const otherRightRatio =
        rightRatio !== null
          ? rightRatio
          : Math.min(1, Math.max(0, lyricPanel.getBoundingClientRect().width / initAvail));

      const { defaultL, defaultR } = getDefaultWidths();

      splitterEl.classList.add("dragging");
      document.body.classList.add("is-resizing-panels");

      const halfSplitter = (splitterEl.offsetWidth || 5) / 2;

      const onMove = (moveEvent) => {
        const rect = shell.getBoundingClientRect();
        const avail = Math.max(1, rect.width - getSplitterSpace());
        const edgeSnap = 26;
        const defaultSnap = 20;

        if (side === "left") {
          const lockedRightPx = Math.round(avail * otherRightRatio);
          const maxL = Math.max(0, avail - lockedRightPx);
          let nextL = moveEvent.clientX - rect.left - halfSplitter;
          let snappedDefault = false;

          if (nextL < edgeSnap) {
            leftRatio = 0;
          } else if (maxL - nextL < edgeSnap) {
            leftRatio = Math.max(0, 1 - otherRightRatio);
          } else if (defaultL <= maxL && Math.abs(nextL - defaultL) <= defaultSnap) {
            leftRatio = null;
            snappedDefault = true;
          } else {
            nextL = Math.max(0, Math.min(nextL, maxL));
            leftRatio = nextL / avail;
          }

          splitterEl.classList.toggle("snapped-default", snappedDefault);
        } else {
          const lockedLeftPx = Math.round(avail * otherLeftRatio);
          const maxR = Math.max(0, avail - lockedLeftPx);
          let nextR = rect.right - moveEvent.clientX - halfSplitter;
          let snappedDefault = false;

          if (nextR < edgeSnap) {
            rightRatio = 0;
          } else if (maxR - nextR < edgeSnap) {
            rightRatio = Math.max(0, 1 - otherLeftRatio);
          } else if (defaultR <= maxR && Math.abs(nextR - defaultR) <= defaultSnap) {
            rightRatio = null;
            snappedDefault = true;
          } else {
            nextR = Math.max(0, Math.min(nextR, maxR));
            rightRatio = nextR / avail;
          }

          splitterEl.classList.toggle("snapped-default", snappedDefault);
        }

        applyPanelWidths(false);
      };

      const onUp = () => {
        splitterEl.classList.remove("dragging", "snapped-default");
        document.body.classList.remove("is-resizing-panels");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        applyPanelWidths(true);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };

    leftSplitter.addEventListener("pointerdown", (e) => startDrag("left", leftSplitter, e));
    rightSplitter.addEventListener("pointerdown", (e) => startDrag("right", rightSplitter, e));

    leftSplitter.addEventListener("dblclick", () => {
      leftRatio = null;
      applyPanelWidths(true);
    });
    rightSplitter.addEventListener("dblclick", () => {
      rightRatio = null;
      applyPanelWidths(true);
    });

    window.addEventListener("resize", () => applyPanelWidths(false));
    applyPanelWidths(false);
  }

  bindEvents() {
    this.initPanelResizers();
    document.getElementById("importBtn").addEventListener("click", () => this.handleImportSearch());
    document.getElementById("searchInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.handleImportSearch();
    });

    // 允许把子歌单拖到侧边栏列表空白处，直接提升为顶级歌单
    const treeEl = document.getElementById("playlistTree");
    treeEl.addEventListener("dragover", (e) => {
      if (this.draggedPlaylistId) {
        e.preventDefault();
        this.clearDragIndicators();
        this.dropState = { targetId: null, position: "root" };
      }
    });
    treeEl.addEventListener("drop", async (e) => {
      if (this.draggedPlaylistId && this.dropState?.targetId === null) {
        e.preventDefault();
        const draggedId = this.draggedPlaylistId;
        this.draggedPlaylistId = null;
        this.dropState = null;
        await this.movePlaylist(draggedId, null, "root");
      }
    });

    // 树形歌单创建与播放按钮
    document.getElementById("newRootPlaylistBtn").addEventListener("click", () => this.createPlaylist(null));
    document.getElementById("newSubPlaylistBtn").addEventListener("click", () => {
      this.createPlaylist(this.activePlaylistId);
    });
    document.getElementById("playAllBtn").addEventListener("click", () => {
      if (this.activeSearchQuery) {
        const matchedTracks = this.searchLocalLibrary(this.activeSearchQuery)
          .filter((m) => m.type === "track")
          .map((m) => m.track);
        if (matchedTracks.length > 0) {
          this.playFromSearchResults(matchedTracks[0], matchedTracks);
        }
        return;
      }
      const pl = this.getActivePlaylist();
      if (!pl) return;
      if (pl.trackIds.length > 0) {
        this.playFromPlaylist(pl, 0);
      } else if (this.getDescendantIds(pl.id).length > 0) {
        this.playPlaylistRecursive(pl);
      }
    });
    document.getElementById("playRecursiveBtn").addEventListener("click", () => {
      const pl = this.getActivePlaylist();
      if (pl) this.playPlaylistRecursive(pl);
    });

    // 本地歌单 / 歌曲搜索栏交互
    const localSearchInput = document.getElementById("localSearchInput");
    const clearLocalSearchBtn = document.getElementById("clearLocalSearchBtn");
    const localSearchDropdown = document.getElementById("localSearchDropdown");

    localSearchInput.addEventListener("input", () => {
      const val = localSearchInput.value;
      clearLocalSearchBtn.classList.toggle("hidden", !val.trim());
      if (!val.trim()) {
        localSearchDropdown.classList.add("hidden");
        if (this.activeSearchQuery) {
          this.exitLocalSearch();
        }
        return;
      }
      this.renderLocalSearchDropdown(val);
    });

    localSearchInput.addEventListener("focus", () => {
      if (localSearchInput.value.trim()) {
        this.renderLocalSearchDropdown(localSearchInput.value);
      }
    });

    localSearchInput.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        this.executeFullLocalSearch(localSearchInput.value);
      } else if (e.key === "Escape") {
        localSearchDropdown.classList.add("hidden");
        localSearchInput.blur();
      }
    });

    clearLocalSearchBtn.addEventListener("click", () => {
      this.exitLocalSearch();
    });

    document.addEventListener("click", (e) => {
      const box = document.getElementById("localSearchBox");
      if (box && !box.contains(e.target)) {
        localSearchDropdown.classList.add("hidden");
      }
    });

    // 自选多歌单随机播放交互
    document.getElementById("openMultiShuffleBtn").addEventListener("click", () => this.openMultiShuffleModal());
    document.getElementById("shuffleScopeBtn").addEventListener("click", () => this.openMultiShuffleModal());
    document.getElementById("closeMultiShuffleModal").addEventListener("click", () => {
      document.getElementById("multiShuffleModal").classList.add("hidden");
    });
    document.getElementById("selectAllShuffleBtn").addEventListener("click", () => {
      document.querySelectorAll("#multiShuffleModalBody input[type='checkbox']").forEach((cb) => {
        cb.checked = true;
      });
      this.updateMultiShuffleSummary();
    });
    document.getElementById("clearAllShuffleBtn").addEventListener("click", () => {
      document.querySelectorAll("#multiShuffleModalBody input[type='checkbox']").forEach((cb) => {
        cb.checked = false;
      });
      this.updateMultiShuffleSummary();
    });
    document.getElementById("startMultiShuffleBtn").addEventListener("click", () => this.startMultiShufflePlay());
    document.getElementById("resetShuffleScopeBtn").addEventListener("click", () => this.resetMultiShuffleScope());

    // 点击左下角歌曲标题跳转到所在子歌单
    document.getElementById("barTitle").addEventListener("click", () => {
      this.jumpToCurrentTrackPlaylist();
    });
    
    // 播放控制
    const playPauseBtn = document.getElementById("playPauseBtn");
    playPauseBtn.addEventListener("click", () => {
      if (!this.currentTrack) return;
      // 若当前没有音频地址或上一次加载出错，点击播放直接重新解析该曲目
      if (!this.audio.src || this.audio.error) {
        this.playTrack(this.currentTrack);
        return;
      }
      if (this.audio.paused) {
        this.audio.play().catch(() => this.playTrack(this.currentTrack));
      } else {
        this.audio.pause();
      }
    });
    
    this.audio.addEventListener("play", () => {
      playPauseBtn.textContent = "⏸";
      this.lastPlayTickTime = performance.now();
      this.updateSyncTransportUI();
    });
    this.audio.addEventListener("pause", () => {
      playPauseBtn.textContent = "▶";
      this.lastPlayTickTime = null;
      this.flushListeningProgress(true);
      this.updateSyncTransportUI();
    });
    this.audio.addEventListener("ended", () => {
      this.lastPlayTickTime = null;
      this.flushListeningProgress(true);
      this.playNext(false);
    });
    window.addEventListener("beforeunload", () => {
      this.flushListeningProgress(false);
    });
    document.getElementById("nextBtn").addEventListener("click", () => this.playNext(true));
    document.getElementById("prevBtn").addEventListener("click", () => this.playPrev());

    // 播放模式切换
    const modeBtn = document.getElementById("modeBtn");
    const modeOrder = ["order", "loop", "shuffle"];
    modeBtn.addEventListener("click", () => {
      const nextIdx = (modeOrder.indexOf(this.playMode) + 1) % modeOrder.length;
      this.playMode = modeOrder[nextIdx];
      this.updatePlayModeUI();

      if (this.playMode === "shuffle") {
        if (this.multiShufflePlaylistIds.size > 0) {
          const pool = this.collectUniqueTracksFromPlaylists([...this.multiShufflePlaylistIds]);
          if (pool.length > 0) {
            const rest = this.currentTrack ? pool.filter((t) => t.id !== this.currentTrack.id) : pool;
            this.queue = this.currentTrack ? [this.currentTrack, ...shuffleArray(rest)] : shuffleArray(pool);
            this.queueIndex = 0;
          }
        } else if (this.queue.length > 1) {
          const rest = this.currentTrack
            ? this.queue.filter((t) => t.id !== this.currentTrack.id)
            : this.queue;
          this.queue = this.currentTrack ? [this.currentTrack, ...shuffleArray(rest)] : shuffleArray(this.queue);
          this.queueIndex = 0;
        }
      }
    });

    // 进度条与歌词同步
    const progressBar = document.getElementById("progressBar");
    this.audio.addEventListener("timeupdate", () => {
      const cur = this.audio.currentTime;
      const dur = this.audio.duration || 0;
      document.getElementById("currentTimeText").textContent = formatSeconds(cur);
      document.getElementById("durationText").textContent = formatSeconds(dur);
      if (dur > 0) {
        progressBar.value = (cur / dur) * 100;
      }
      this.lyricEngine.sync(cur);
      this.handlePlaybackTimeTick();
      this.updateSyncTransportUI();
    });

    progressBar.addEventListener("input", () => {
      const dur = this.audio.duration || 0;
      if (dur > 0) {
        this.audio.currentTime = (Number(progressBar.value) / 100) * dur;
      }
    });

    // 音量控制与全局自动均衡开关
    const autoVolBtn = document.getElementById("autoVolBtn");
    if (autoVolBtn) {
      autoVolBtn.addEventListener("click", () => {
        this.autoVolumeEnabled = !this.autoVolumeEnabled;
        localStorage.setItem("bilimusic_auto_volume", String(this.autoVolumeEnabled));
        this.updateAutoVolumeUI();
        this.applyEffectiveVolume(true);
        this.renderCurrentPlaylist();

        if (
          this.autoVolumeEnabled &&
          this.currentTrack &&
          !this.isTrackVolumeCalibrated(this.currentTrack) &&
          this.audio.src
        ) {
          this.autoCalibrateTrackVolume(this.currentTrack, [this.audio.src], this.playRequestId);
        }
      });
    }

    const volumeWrap = document.getElementById("volumeControlWrap");
    const volumeTooltip = document.getElementById("volumeTooltip");
    const volumeBar = document.getElementById("volumeBar");
    const muteBtn = document.getElementById("muteBtn");

    // 移除原生 title，避免悬停半秒后系统白框叠在自定义气泡上
    muteBtn.removeAttribute("title");
    volumeBar.removeAttribute("title");

    let isAdjustingVolume = false;
    let isHoveringVolumeBar = false;
    let lastHoverClientX = null;

    const positionTooltipOnThumb = () => {
      const ratio = Math.min(1, Math.max(0, Number(volumeBar.value)));
      const pct = Math.round(ratio * 100);
      const isMuted = this.audio.muted || pct === 0;
      muteBtn.textContent = isMuted ? "🔇" : "🔊";

      if (!volumeTooltip) return;
      volumeTooltip.textContent = isMuted ? `静音 (${pct}%)` : `${pct}%`;

      const barWidth = volumeBar.offsetWidth;
      if (barWidth > 0) {
        const thumbRadius = 8;
        const thumbX =
          volumeBar.offsetLeft + thumbRadius + ratio * Math.max(0, barWidth - thumbRadius * 2);
        volumeTooltip.style.left = `${thumbX}px`;
      } else {
        volumeTooltip.style.left = "50%";
      }
    };

    const positionTooltipAtPointer = (clientX) => {
      if (!volumeTooltip || !Number.isFinite(clientX)) return;
      const barRect = volumeBar.getBoundingClientRect();
      const barWidth = volumeBar.offsetWidth;
      if (barRect.width <= 0 || barWidth <= 0) {
        positionTooltipOnThumb();
        return;
      }

      const thumbRadius = 8;
      const usableWidth = Math.max(1, barRect.width - thumbRadius * 2);
      const clampedRelX = Math.min(
        usableWidth,
        Math.max(0, clientX - barRect.left - thumbRadius)
      );
      const rawRatio = clampedRelX / usableWidth;
      const step = Number(volumeBar.step) || 0.02;
      const snappedRatio = Math.min(1, Math.max(0, Math.round(rawRatio / step) * step));
      const hoverPct = Math.round(snappedRatio * 100);

      volumeTooltip.textContent = `${hoverPct}%`;
      const tooltipX =
        volumeBar.offsetLeft +
        thumbRadius +
        (clampedRelX / usableWidth) * Math.max(0, barWidth - thumbRadius * 2);
      volumeTooltip.style.left = `${tooltipX}px`;
    };

    const updateVolumeDisplay = () => {
      if (!isAdjustingVolume && isHoveringVolumeBar && lastHoverClientX !== null) {
        const ratio = Math.min(1, Math.max(0, Number(volumeBar.value)));
        const pct = Math.round(ratio * 100);
        muteBtn.textContent = this.audio.muted || pct === 0 ? "🔇" : "🔊";
        positionTooltipAtPointer(lastHoverClientX);
        return;
      }
      positionTooltipOnThumb();
    };

    this.applyEffectiveVolume();
    positionTooltipOnThumb();

    volumeBar.addEventListener("pointerenter", (e) => {
      isHoveringVolumeBar = true;
      lastHoverClientX = e.clientX;
      if (!isAdjustingVolume) {
        positionTooltipAtPointer(e.clientX);
      }
    });

    volumeBar.addEventListener("pointermove", (e) => {
      isHoveringVolumeBar = true;
      lastHoverClientX = e.clientX;
      if (!isAdjustingVolume) {
        positionTooltipAtPointer(e.clientX);
      }
    });

    volumeBar.addEventListener("pointerleave", () => {
      isHoveringVolumeBar = false;
      lastHoverClientX = null;
      if (!isAdjustingVolume) {
        positionTooltipOnThumb();
      }
    });

    muteBtn.addEventListener("pointerenter", () => {
      if (!isAdjustingVolume) {
        positionTooltipOnThumb();
      }
    });

    window.addEventListener("resize", updateVolumeDisplay);

    const stopAdjusting = (e) => {
      if (!isAdjustingVolume) return;
      isAdjustingVolume = false;
      volumeWrap?.classList.remove("is-adjusting");

      if (e && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        const rect = volumeBar.getBoundingClientRect();
        const stillInsideBar =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        isHoveringVolumeBar = stillInsideBar;
        lastHoverClientX = stillInsideBar ? e.clientX : null;
      }
      updateVolumeDisplay();
    };

    volumeBar.addEventListener("pointerdown", (e) => {
      isAdjustingVolume = true;
      lastHoverClientX = e.clientX;
      volumeWrap?.classList.add("is-adjusting");
      positionTooltipOnThumb();
    });
    window.addEventListener("pointerup", stopAdjusting);
    window.addEventListener("pointercancel", stopAdjusting);

    volumeBar.addEventListener("input", () => {
      this.audio.muted = Number(volumeBar.value) === 0;
      this.applyEffectiveVolume();
      positionTooltipOnThumb();
    });
    muteBtn.addEventListener("click", () => {
      this.audio.muted = !this.audio.muted;
      this.applyEffectiveVolume();
      updateVolumeDisplay();
    });

    // 弹窗交互
    document.getElementById("closeImportModal").addEventListener("click", () => {
      document.getElementById("importModal").classList.add("hidden");
    });
    document.getElementById("confirmImportBtn").addEventListener("click", () => this.confirmImport());

    document.getElementById("editTrackBtn").addEventListener("click", () => this.openEditModal(this.currentTrack));
    document.getElementById("closeEditModal").addEventListener("click", () => {
      if (this.editingTrack && this.currentTrack?.id === this.editingTrack.id) {
        this.lyricEngine.setOffset(this.originalEditOffset || 0);
        this.lyricEngine.sync(this.audio.currentTime);
        this.currentTrack.volumeGain = this.originalEditVolumeGain || 100;
        this.currentTrack.volumeCalibrated = this.originalEditVolumeCalibrated;
        this.currentTrack.volumeSource = this.originalEditVolumeSource;
        this.currentTrack.measuredLufs = this.originalEditMeasuredLufs;
        this.applyEffectiveVolume();
      }
      document.getElementById("editModal").classList.add("hidden");
    });
    document.getElementById("saveEditBtn").addEventListener("click", () => this.saveTrackEdit());

    // 单曲音量滑块、快捷预设与单曲重新自动测算
    const editVolumeInput = document.getElementById("editVolumeInput");
    const editVolumeValueText = document.getElementById("editVolumeValueText");
    const editVolumeSourceTag = document.getElementById("editVolumeSourceTag");
    const applyLiveVolumePreview = (val, source = "manual", dbfs = this.draftMeasuredLufs) => {
      const clamped = Math.min(140, Math.max(35, Number(val) || 100));
      editVolumeInput.value = clamped;
      editVolumeValueText.textContent = `${clamped}%`;
      this.draftVolumeSource = source;
      this.draftMeasuredLufs = dbfs;
      editVolumeSourceTag.textContent = this.formatVolumeSourceLabel(source, dbfs);
      if (this.editingTrack && this.currentTrack?.id === this.editingTrack.id) {
        this.currentTrack.volumeGain = clamped;
        this.applyEffectiveVolume();
      }
    };

    editVolumeInput.addEventListener("input", () => {
      applyLiveVolumePreview(editVolumeInput.value, "manual");
    });

    document.querySelectorAll(".vol-preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyLiveVolumePreview(btn.dataset.vol, "manual");
      });
    });

    const toggleVolumePanelBtn = document.getElementById("toggleVolumePanelBtn");
    const editVolumeManualPanel = document.getElementById("editVolumeManualPanel");
    const volumeFoldArrow = document.getElementById("volumeFoldArrow");
    if (toggleVolumePanelBtn && editVolumeManualPanel) {
      toggleVolumePanelBtn.addEventListener("click", (e) => {
        if (e.target.closest("#recalcVolumeBtn")) return;
        const isCollapsed = editVolumeManualPanel.classList.toggle("hidden");
        if (volumeFoldArrow) {
          volumeFoldArrow.textContent = isCollapsed ? "▸" : "▾";
        }
      });
    }
    
    document.getElementById("openStatsBtn")?.addEventListener("click", () => this.openStatsModal());
    document.getElementById("closeStatsModal")?.addEventListener("click", () => {
      document.getElementById("statsModal").classList.add("hidden");
    });
    document.getElementById("doneStatsBtn")?.addEventListener("click", () => {
      document.getElementById("statsModal").classList.add("hidden");
    });
    document.querySelectorAll(".stats-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.statsSortMode = btn.dataset.sort === "plays" ? "plays" : "hours";
        this.renderStatsModal();
      });
    });
    document.getElementById("createTopPlaylistBtn")?.addEventListener("click", () => {
      this.createTopTracksPlaylist();
    });

    const recalcVolumeBtn = document.getElementById("recalcVolumeBtn");
    if (recalcVolumeBtn) {
      recalcVolumeBtn.addEventListener("click", async () => {
        if (!this.editingTrack) return;
        recalcVolumeBtn.disabled = true;
        recalcVolumeBtn.textContent = "测算中...";
        try {
          const stream = await this.bili.resolveAudioStream(
            this.editingTrack.bvid,
            this.editingTrack.cid
          );
          const candidateUrls =
            this.currentTrack?.id === this.editingTrack.id &&
            this.audio.src &&
            !this.audio.error
              ? [this.audio.src, ...stream.urls.filter((u) => u !== this.audio.src)]
              : stream.urls;
          const result = await this.measureStreamLoudness(candidateUrls);
          applyLiveVolumePreview(result.volumeGain, "auto", result.dbfs);
        } catch (err) {
          alert(`自动测算失败：${err.message}`);
        } finally {
          recalcVolumeBtn.disabled = false;
          recalcVolumeBtn.textContent = "自动测算";
        }
      });
    }

    const offsetInput = document.getElementById("editLrcOffsetInput");
    const applyLiveOffsetPreview = (val) => {
      const num = Number.isFinite(val) ? Math.round(val * 100) / 100 : 0;
      offsetInput.value = num;
      if (this.editingTrack && this.currentTrack?.id === this.editingTrack.id) {
        this.lyricEngine.setOffset(num);
        this.lyricEngine.sync(this.audio.currentTime);
      }
    };

    offsetInput.addEventListener("input", () => {
      applyLiveOffsetPreview(parseFloat(offsetInput.value));
    });

    document.querySelectorAll(".offset-step-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cur = parseFloat(offsetInput.value) || 0;
        const step = parseFloat(btn.dataset.step) || 0;
        applyLiveOffsetPreview(cur + step);
      });
    });

    document.getElementById("resetOffsetBtn").addEventListener("click", () => {
      applyLiveOffsetPreview(0);
    });

    document.getElementById("closeAssignModal").addEventListener("click", () => {
      document.getElementById("assignModal").classList.add("hidden");
    });
    document.getElementById("saveAssignBtn").addEventListener("click", () => this.saveAssignChanges());

    // 导入本地 .lrc 文件
    const lrcFileInput = document.getElementById("lrcFileInput");
    document.getElementById("uploadLrcBtn").addEventListener("click", () => lrcFileInput.click());
    lrcFileInput.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      document.getElementById("editLrcInput").value = await file.text();
      lrcFileInput.value = "";
    });

    // 听写打轴与歌词逐行校对工作台事件
    document.getElementById("syncLyricBtn")?.addEventListener("click", () => {
      this.openLyricSyncModal(this.currentTrack);
    });
    document.getElementById("openSyncFromEditBtn")?.addEventListener("click", () => {
      this.openLyricSyncModal(this.editingTrack);
    });
    document.getElementById("closeLyricSyncModal")?.addEventListener("click", () => {
      this.closeLyricSyncModal();
    });
    document.getElementById("cancelLyricSyncBtn")?.addEventListener("click", () => {
      this.closeLyricSyncModal();
    });
    document.getElementById("saveLyricSyncBtn")?.addEventListener("click", () => {
      this.saveLyricSyncResult();
    });

    document.getElementById("syncPlayPauseBtn")?.addEventListener("click", () => {
      if (!this.audio.src) return;
      if (this.audio.paused) {
        this.audio.play().catch(() => {});
      } else {
        this.audio.pause();
      }
    });
    document.getElementById("syncRewindBtn")?.addEventListener("click", () => {
      if (!this.audio.src) return;
      this.audio.currentTime = Math.max(0, this.audio.currentTime - 3);
      if (!this.syncStampLocked) {
        this.syncDraftTimestamp = Math.round(this.audio.currentTime * 100) / 100;
        this.updateSyncStampUI();
      }
    });
    document.getElementById("syncForwardBtn")?.addEventListener("click", () => {
      if (!this.audio.src || !Number.isFinite(this.audio.duration)) return;
      this.audio.currentTime = Math.min(this.audio.duration, this.audio.currentTime + 3);
    });
    document.getElementById("syncSpeedBtn")?.addEventListener("click", (e) => {
      const curRate = this.audio.playbackRate || 1;
      const idx = this.syncSpeedOptions.indexOf(curRate);
      const nextRate = this.syncSpeedOptions[(idx + 1) % this.syncSpeedOptions.length];
      this.audio.playbackRate = nextRate;
      e.currentTarget.textContent = `${nextRate.toFixed(2).replace(/\.00$/, ".0")}x`;
    });

    document.getElementById("syncProgressBar")?.addEventListener("input", (e) => {
      const dur = this.audio.duration || 0;
      if (dur > 0) {
        this.audio.currentTime = (Number(e.target.value) / 100) * dur;
        this.updateSyncTransportUI();
      }
    });

    document.getElementById("toggleScriptDrawerBtn")?.addEventListener("click", () => {
      document.getElementById("syncScriptDrawer")?.classList.toggle("hidden");
    });
    document.getElementById("loadScriptQueueBtn")?.addEventListener("click", () => {
      const raw = document.getElementById("syncScriptTextarea").value;
      const lines = raw
        .split(/\r?\n/)
        .map((s) => s.replace(/^\[[^\]]+\]\s*/, "").trim())
        .filter(Boolean);
      if (lines.length === 0) {
        alert("请先在文本框中粘贴至少一行歌词底稿");
        return;
      }
      this.syncScriptQueue = lines;
      const lineInput = document.getElementById("syncLineInput");
      lineInput.value = this.syncScriptQueue.shift();
      this.syncStampLocked = false;
      this.updateScriptQueueStatus();
      document.getElementById("syncScriptDrawer")?.classList.add("hidden");
      lineInput.focus();
    });

    document.getElementById("syncRecaptureStampBtn")?.addEventListener("click", () => {
      this.syncDraftTimestamp = this.computeCapturedLrcTime();
      this.syncStampLocked = true;
      this.updateSyncStampUI();
      document.getElementById("syncLineInput")?.focus();
    });
    document.getElementById("syncStampMinusBtn")?.addEventListener("click", () => {
      this.syncDraftTimestamp = Math.max(0, Math.round((this.syncDraftTimestamp - 0.2) * 100) / 100);
      this.syncStampLocked = true;
      this.updateSyncStampUI();
    });
    document.getElementById("syncStampPlusBtn")?.addEventListener("click", () => {
      this.syncDraftTimestamp = Math.round((this.syncDraftTimestamp + 0.2) * 100) / 100;
      this.syncStampLocked = true;
      this.updateSyncStampUI();
    });

    const syncLineInput = document.getElementById("syncLineInput");
    syncLineInput?.addEventListener("input", () => {
      if (syncLineInput.value.trim().length > 0 && !this.syncStampLocked) {
        this.syncDraftTimestamp = this.computeCapturedLrcTime();
        this.syncStampLocked = true;
        this.updateSyncStampUI();
      } else if (syncLineInput.value.trim().length === 0 && this.syncScriptQueue.length === 0) {
        this.syncStampLocked = false;
      }
    });

    syncLineInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.commitCurrentSyncLine();
      } else if (e.altKey && e.code === "Space") {
        e.preventDefault();
        if (this.audio.paused) this.audio.play().catch(() => {});
        else this.audio.pause();
      } else if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        this.audio.currentTime = Math.max(0, (this.audio.currentTime || 0) - 3);
      } else if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        if (Number.isFinite(this.audio.duration)) {
          this.audio.currentTime = Math.min(this.audio.duration, (this.audio.currentTime || 0) + 3);
        }
      }
    });
    document.getElementById("syncCommitLineBtn")?.addEventListener("click", () => {
      this.commitCurrentSyncLine();
    });
    document.getElementById("syncClearAllLinesBtn")?.addEventListener("click", () => {
      if (this.syncLines.length === 0) return;
      if (confirm("确定要清空当前所有已保留的歌词行吗？")) {
        this.syncLines = [];
        this.renderSyncKeptList();
      }
    });

    // 自动提取 B 站 CC 字幕作为歌词
    document.getElementById("fetchSubBtn").addEventListener("click", async () => {
      if (!this.currentTrack) return;
      try {
        const lrc = await this.bili.fetchBiliSubtitleAsLrc(this.currentTrack.bvid, this.currentTrack.cid);
        this.currentTrack.lrcText = lrc;
        await this.db.put("tracks", this.currentTrack);
        this.lyricEngine.parse(lrc, this.currentTrack.lrcOffset || 0);
        this.renderCurrentPlaylist();
        alert("已成功将 B 站视频字幕转换为同步歌词！");
      } catch (err) {
        alert(err.message);
      }
    });

    // 自选歌单打包导出与智能合并导入
    document.getElementById("exportBtn").addEventListener("click", () => this.openExportModal());
    document.getElementById("closeExportModal").addEventListener("click", () => {
      document.getElementById("exportModal").classList.add("hidden");
    });
    document.getElementById("selectAllExportBtn").addEventListener("click", () => {
      document.querySelectorAll("#exportModalBody input[type='checkbox']").forEach((cb) => {
        cb.checked = true;
      });
      this.updateExportSummary();
    });
    document.getElementById("clearAllExportBtn").addEventListener("click", () => {
      document.querySelectorAll("#exportModalBody input[type='checkbox']").forEach((cb) => {
        cb.checked = false;
      });
      this.updateExportSummary();
    });
    document.getElementById("confirmExportBtn").addEventListener("click", () => this.confirmExportSelected());

    const importJsonInput = document.getElementById("importJsonInput");
    document.getElementById("importJsonBtn").addEventListener("click", () => importJsonInput.click());
    importJsonInput.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const result = await this.db.importBackup(await file.text());
        await this.reloadData();
        this.updatePlayModeUI();
        this.renderPlaylistTree();
        this.renderCurrentPlaylist();
        alert(`导入成功！已添加 ${result.importedPlaylistsCount} 个歌单（新增 ${result.newTracksCount} 首歌曲）。`);
      } catch (err) {
        alert(`导入失败：${err.message}`);
      }
      importJsonInput.value = "";
    });

    // 键盘快捷键：空格播放/暂停，上下键切歌，左右键快退/快进 5 秒
    // 键盘快捷键：空格播放/暂停，上下键或 Ctrl+左右键切歌，单独左右键快退/快进 5 秒
    // 键盘快捷键：空格播放/暂停，上下键或 Ctrl/Command + 左右键切歌，单独左右键快退/快进 5 秒
    document.addEventListener("keydown", (e) => {
      const target = e.target;
      const tag = target.tagName;
      const isTextInput =
        (tag === "INPUT" && !["range", "button"].includes(target.type)) ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target.isContentEditable;

      if (isTextInput) return;

      // 空格键：播放 / 暂停
      if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        if (e.repeat || !this.audio.src) return;
        if (this.audio.paused) {
          this.audio.play();
        } else {
          this.audio.pause();
        }
        return;
      }

      // 上下方向键 或 Ctrl / Command(⌘) + 左右方向键：上一首 / 下一首
      const modKey = e.ctrlKey || e.metaKey;
      const isPrevTrack =
        e.key === "ArrowUp" || (modKey && e.key === "ArrowLeft");
      const isNextTrack =
        e.key === "ArrowDown" || (modKey && e.key === "ArrowRight");

      if (isPrevTrack || isNextTrack) {
        e.preventDefault();
        if (e.repeat || this.queue.length === 0) return;
        if (isPrevTrack) {
          this.playPrev();
        } else {
          this.playNext(true);
        }
        return;
      }

      // 单独左右方向键：快退 / 快进 5 秒
      if (!this.audio.src || !Number.isFinite(this.audio.duration)) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.audio.currentTime = Math.max(0, this.audio.currentTime - 5);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this.audio.currentTime = Math.min(this.audio.duration, this.audio.currentTime + 5);
      }
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const app = new App();
  app.start();
});