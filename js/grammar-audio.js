/* grammar-audio.js —— 语法模块的英文读音入口：GrammarAudio.play(英文文本)
 * 负责：按读音清单 audio/grammar/manifest.json（{ "<英文原文>": "<文件名>.mp3" }）找到预先生成的 mp3 并用 Snd.clip 播放；
 *       清单取不到 / 没有这一句 / 播放失败，退回设备自带朗读 Snd.say（兜底，行为同改动前）。
 * 不负责：生成 mp3 与清单（另一条任务，在公司 Mac mini 上用 Kokoro 生成）、断网缓存（sw.js 对 audio/grammar/ 做运行时缓存）、拼读单词的读法。
 * 清单不存在不是错误：不抛、不卡，整个模块退化成自带朗读。
 */
(function (G) {
  "use strict";
  const DIR = "audio/grammar/";
  const MANIFEST_TIMEOUT_MS = 4000;
  const RETRY_AFTER_MS = 30000; // 清单取失败后隔多久才再取一次（别每句话都重取）
  let manifest = null; // 取到的对象；null = 还没有成功取到
  let pending = null; // 取清单中的 Promise
  let failedAt = 0;
  let playId = 0;

  // ==== 规范化：界面要念的字符串 → 清单里的键（工具 tools/grammar-audio-list.js 与 play() 共用这一个函数）====
  // 去掉中文括注；「one cat → two cats」「I am = I'm」这类变形题只念箭头 / 等号后面的结果；空白压成一个空格。
  function normalize(text) {
    let s = String(text == null ? "" : text)
      .replace(/（[^）]*）/g, "")
      .replace(/\([^)]*[\u4e00-\u9fff][^)]*\)/g, "");
    const a = Math.max(s.lastIndexOf("→"), s.lastIndexOf(" = ")); // 「I am = I'm」只念缩写 I'm
    if (a >= 0) s = s.slice(a + (s[a] === "→" ? 1 : 3));
    return s.replace(/\s+/g, " ").trim();
  }

  function fetchManifest() {
    if (manifest) return Promise.resolve(manifest);
    if (pending) return pending;
    if (failedAt && Date.now() - failedAt < RETRY_AFTER_MS)
      return Promise.resolve(null);
    const req = new Promise(function (ok) {
      const t = setTimeout(function () {
        ok(null);
      }, MANIFEST_TIMEOUT_MS);
      try {
        fetch(DIR + "manifest.json")
          .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.json();
          })
          .then(
            function (j) {
              clearTimeout(t);
              ok(j && typeof j === "object" ? j : null);
            },
            function () {
              clearTimeout(t);
              ok(null);
            },
          );
      } catch (e) {
        clearTimeout(t);
        ok(null);
      }
    }).then(function (j) {
      pending = null;
      if (j) manifest = j;
      else failedAt = Date.now();
      return j;
    });
    pending = req;
    return req;
  }

  function fallback(text) {
    try {
      const p = G.Snd.say(text);
      return p && p.then
        ? p.then(
            function () {},
            function () {},
          )
        : Promise.resolve();
    } catch (e) {
      return Promise.resolve(); // 没有声音也照常用
    }
  }

  // 念一句英文；返回念完后 resolve 的 Promise（任何情况都不 reject）
  function play(text) {
    const my = ++playId;
    text = normalize(text);
    if (!text) return Promise.resolve();
    return fetchManifest().then(function (m) {
      if (my !== playId) return; // 又点了别的句子：这句作废
      const f =
        m && Object.prototype.hasOwnProperty.call(m, text) ? m[text] : null;
      if (!f || typeof f !== "string" || !G.Snd || !G.Snd.clip)
        return fallback(text);
      return G.Snd.clip(DIR + encodeURIComponent(f)).then(
        function (ok) {
          return ok ? undefined : fallback(text);
        },
        function () {
          return fallback(text);
        },
      );
    });
  }

  G.GrammarAudio = {
    normalize: normalize,
    play: play,
    preload: function () {
      fetchManifest();
    }, // 界面启动时调一次，第一句话就不用等清单
  };
})(typeof window !== "undefined" ? window : globalThis);
if (typeof module !== "undefined" && module.exports)
  module.exports = { normalize: globalThis.GrammarAudio.normalize };
