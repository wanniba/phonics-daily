/* grammar-ui.js —— 「语法」模块的界面：首页语法卡的数据、路线图、做一套、做完一套、摸底
 * 负责：把 window.Grammar 的入口接到页面上；一套的逐张卡流程（点选 / 排句子 / 家长判开口说与找句子）、顶上五步点与用时、结果屏。
 * 不负责：排课与判定（grammar.js）、内容（grammar-data.js）、场景图（grammar-scenes.js；缺了就显示文字占位框）、读音（grammar-audio.js）、
 *         家长面板里的语法掌握情况（见 app.js 的 gramParentHTML，只读 Grammar 的汇总入口）、拼读的任何东西。
 * 接入：app.js 在 sideHTML / mainHTML / render / 点击分发里调用本文件；本文件只返回 HTML 字符串，状态变了就调 env.render()。
 * 块顺序：工具 → 路线图（首页主区）→ 一张卡 → 做一套的流程 → 结果屏 → 家长面板里的语法掌握情况 → 对外入口
 */
(function (G) {
  "use strict";
  const Gm = G.Grammar,
    D = G.GrammarData;
  let env = null; // { render, esc, svgIc, I, owlSVG, Snd, todayKey }
  let R = null; // 进行中：{mode:'run', place, session, cards, i, ans:{id:ok}, speak:[], find:[], t0, cs, peek} 或 {mode:'result', entry}
  let parentOpen = false; // 家长条是展开还是一粒小药丸；整套里记住
  let timerId = 0;
  // 用时只算「屏幕亮着、页面在前台」的时间：息屏 / 切后台的时间不计（否则做到一半被叫去吃饭会误报「该再切开」）
  function elapsed() {
    if (!R || !R.t0) return 0;
    const now = Date.now();
    return Math.max(0, now - R.t0 - (R.idle || 0) - (R.hidAt ? now - R.hidAt : 0));
  }
  function onVisibility() {
    if (!R || R.mode !== "run") return;
    if (document.hidden) {
      if (!R.hidAt) R.hidAt = Date.now();
    } else if (R.hidAt) {
      R.idle = (R.idle || 0) + (Date.now() - R.hidAt);
      R.hidAt = 0;
    }
  }

  // ==== 工具 ====
  function esc(s) {
    return env.esc(s);
  }
  function ic(id) {
    return env.svgIc(id);
  }
  function mark(cls, id) {
    return (
      '<svg class="ic ' +
      cls +
      '" viewBox="0 0 64 64" aria-hidden="true"><use href="#t-' +
      id +
      '"/></svg>'
    );
  }
  function today() {
    return env.todayKey();
  }
  // 念英文：走 GrammarAudio（预生成 mp3，缺了退回自带朗读）；没有这个模块就直接自带朗读
  function say(t) {
    try {
      const p = G.GrammarAudio
        ? G.GrammarAudio.play(t)
        : env.Snd.say(t);
      if (p && p.catch) p.catch(function () {});
    } catch (e) {
      /* 没有声音也照常用 */
    }
  }
  function fmt(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    return (
      (s >= 600 ? "" : "0") +
      Math.floor(s / 60) +
      ":" +
      (s % 60 < 10 ? "0" : "") +
      (s % 60)
    );
  }
  function startTimer() {
    stopTimer();
    timerId = setInterval(function () {
      const el = document.getElementById("gtimer");
      if (el && R && R.mode === "run") el.textContent = fmt(elapsed());
    }, 1000);
  }
  function stopTimer() {
    clearInterval(timerId);
    timerId = 0;
  }
  const STEP_IC = {
    review: "review",
    learn: "search",
    practice: "blocks",
    speak: "say",
    quiz: "quiz",
    pass: "trophy",
    find: "bookmark",
    place: "quiz",
  };

  // ==== 路线图（首页主区）与首页语法卡 ====
  function passedCount(ov) {
    return (ov || Gm.levelOverview()).filter(function (o) {
      return o.status === "passed" || o.status === "solid";
    }).length;
  }
  // 首页左侧模块栏里那张卡的数据（app.js 的 sideHTML 按它画，和别的模块卡同一个组件）
  function sideCard() {
    const n = passedCount(),
      cur = Gm.currentLevel();
    return {
      id: "gram",
      ic: "gram",
      ac: "--c-gram",
      n: n,
      of: D.LEVELS.length,
      sub: cur ? "语法 · 第 " + D.noOf(cur) + " 关" : "语法",
      bar: (n / D.LEVELS.length) * 100,
      aria: "语法，过关 " + n + " / " + D.LEVELS.length + " 关",
    };
  }
  function tileHTML(o, cur, prog) {
    let cls = "lsq",
      inner = "";
    if (o.id === cur) cls += " cur";
    else if (o.status === "solid") cls += " firm";
    else if (o.status === "passed") cls += " t-hi";
    else if (o.status === "relearn") cls += " t-lo";
    if (o.status === "passed") inner += mark("lmark", "check");
    else if (o.status === "solid") inner += mark("lmark", "star");
    else if (o.status === "relearn") inner += mark("lmark", "review");
    inner +=
      '<span class="lno">' +
      o.no +
      '</span><span class="lg">' +
      esc(o.title) +
      "</span>";
    if (o.id === cur) {
      let dots = "";
      for (let k = 0; k < o.setTotal; k++)
        dots +=
          '<i class="' +
          (k < o.setNo - 1 ? "done" : k === o.setNo - 1 ? "on" : "") +
          '"></i>';
      inner += '<div class="mini-dots" aria-hidden="true">' + dots + "</div>";
    }
    return (
      '<div class="' +
      cls +
      '" role="img" aria-label="第 ' +
      o.no +
      " 关 " +
      esc(o.title) +
      "，" +
      o.statusText +
      '">' +
      inner +
      "</div>"
    );
  }
  // 一关的套进度圆点：做完的 ✓ / 现在这套 / 后面的 / 最后一格过关；again = 这一套要换题版重做
  function setsHTML(lvId, again) {
    const lv = D.level(lvId),
      st = Gm.progress().levels[lvId];
    if (!lv || !st) return "";
    const n = lv.sets.length,
      idx = Math.min(st.set, n - 1);
    let h = "";
    for (let k = 0; k < n; k++) {
      const end = k === n - 1;
      let cls = "dot lg" + (end ? " end" : ""),
        inner;
      if (k < idx) {
        cls += " done";
        inner = mark("ic", "check");
      } else if (k === idx) {
        cls += " on" + (again ? " again" : "");
        inner = again
          ? mark("ic", "review")
          : end
            ? mark("ic", "trophy")
            : String(k + 1);
      } else inner = end ? mark("ic", "trophy") : String(k + 1);
      if (k) h += '<span class="sl' + (k <= idx ? " done" : "") + '"></span>';
      h += '<span class="' + cls + '">' + inner + "</span>";
    }
    return '<div class="dots lg" aria-hidden="true">' + h + "</div>";
  }
  function mapHTML() {
    const ov = Gm.levelOverview(),
      prog = Gm.progress(),
      cur = Gm.currentLevel(),
      n = passedCount(ov),
      N = D.LEVELS.length;
    let h =
      '<div class="gmap"><div class="sh2"><div class="total g" aria-label="语法过关 ' +
      n +
      " / " +
      N +
      ' 关"><b>' +
      n +
      "</b><span>/ " +
      N +
      '</span><span class="tbar"><i style="width:' +
      Math.round((n / N) * 100) +
      '%"></i></span></div></div>';
    D.STAGES.forEach(function (sg) {
      h +=
        '<div class="gseg"><b>第 ' +
        sg.id +
        ' 段</b><i></i></div><div class="lgrid" style="--c:var(--c-gram)">';
      sg.levels.forEach(function (id) {
        h += tileHTML(
          ov.find(function (x) {
            return x.id === id;
          }),
          cur,
          prog,
        );
      });
      h += "</div>";
    });
    // 当前关面板：开始钮 + 套进度；今天已做完则钮变成对勾，点开看今天的结果
    let btn = "",
      panel = "";
    // 只问「今天做完没 / 有没有得做」，不为画路线图真的出一整套题；没有当前关时也要问（只剩抽查的终态）
    const t = prog.placed ? Gm.todayStatus(today()) : { done: false, canStart: true };
    if (!prog.placed) {
      btn =
        '<button class="big-btn gram" data-act="g-start" aria-label="开始摸底">' +
        env.I.play +
        "</button>";
      panel = '<div class="gcur"><h4>摸一摸底</h4></div>';
    } else if (cur) {
      const lv = D.level(cur),
        st = prog.levels[cur],
        again = !!(st.needRemedial || st.variant > 0);
      btn = t.done
        ? '<button class="big-btn" data-act="g-start" aria-label="看今天的结果">' +
          env.I.check +
          "</button>"
        : '<button class="big-btn gram" data-act="g-start" aria-label="开始今天这一套">' +
          env.I.play +
          "</button>";
      panel =
        '<div class="gcur"><h4>第 <span>' +
        D.noOf(cur) +
        "</span> 关 <small>" +
        esc(lv.title) +
        "</small></h4>" +
        setsHTML(cur, again && !t.done) +
        "</div>";
    } else {
      btn = t.done
        ? '<button class="big-btn" data-act="g-start" aria-label="看今天的结果">' +
          env.I.check +
          "</button>"
        : t.canStart
          ? '<button class="big-btn gram" data-act="g-start" aria-label="今天只做回顾">' +
            env.I.play +
            "</button>"
          : '<span class="big-btn">' + ic("trophy") + "</span>";
      panel = '<div class="gcur"><h4>' + ic("trophy") + "</h4></div>";
    }
    h +=
      '<div class="curpanel">' +
      btn +
      panel +
      '<div class="owlbtn" aria-hidden="true">' +
      env.owlSVG("") +
      "</div></div></div>";
    return h;
  }

  // ==== 一张卡 ====
  function sceneHTML(id) {
    if (!id) return "";
    let svg = "";
    try {
      svg =
        (G.GrammarScenes && G.GrammarScenes.svg && G.GrammarScenes.svg(id)) ||
        "";
    } catch (e) {
      svg = "";
    }
    if (svg)
      return (
        '<div class="scene" role="img" aria-label="' +
        esc(D.SCENES[id] || "") +
        '">' +
        svg +
        "</div>"
      );
    return (
      '<div class="scene ph" role="img">' + esc(D.SCENES[id] || id) + "</div>"
    ); // 场景图还没画好时的占位
  }
  // 把句子里要标色的词包起来（不区分大小写，只标第一处）
  function markedSentence(en, key) {
    const i = key ? en.toLowerCase().indexOf(key.toLowerCase()) : -1;
    if (i < 0) return esc(en);
    return (
      esc(en.slice(0, i)) +
      '<span class="key">' +
      esc(en.slice(i, i + key.length)) +
      "</span>" +
      esc(en.slice(i + key.length))
    );
  }
  // ==== 句子骨架关：成分色块（组件 .sp；颜色在 style.css 的 --p-* 令牌里）====
  // parts = [[文字, 成分],…]；mode："color" 全部上色并写名称 / "neutral" 全灰，只有第 lit 块描金边（名称留空位）/ "gap" 第 gap 块是虚线空格。
  const SP_NAME = { s: "主语", v: "系动词", o: "宾语", c: "表语" };
  function skHTML(parts, o) {
    o = o || {};
    const last = parts.length - 1;
    const pn = (parts[last][0].match(/[.?!]+$/) || [""])[0];
    const blocks = parts
      .map(function (p, i) {
        const txt = p[0].replace(/[.?!]+$/, "");
        const name = p[1] === "v" ? o.vn || SP_NAME.v : SP_NAME[p[1]];
        let cls = "sp " + p[1];
        let inner = txt,
          nm = name;
        if (o.mode === "neutral") {
          cls = "sp n" + (i === o.lit ? " lit" : "");
          nm = "·";
        } else if (o.mode === "gap") {
          // 答前：缺的位置是虚线空格，其余块全灰不写名称（否则排除法就能选对）；答后全句上色、写名称
          if (i === o.gap) {
            if (!o.filled) (cls = "sp gap n"), (nm = "·");
          } else if (!o.filled) (cls = "sp n"), (nm = "·");
        }
        return (
          '<span class="' +
          cls +
          '">' +
          (cls.indexOf("gap") >= 0 ? '<span class="slot wide">&nbsp;</span>' : "<b>" + esc(inner) + "</b>") +
          "<i>" +
          esc(nm) +
          "</i></span>"
        );
      })
      .join("");
    return '<span class="sk">' + blocks + (pn ? '<span class="pn">' + pn + "</span>" : "") + "</span>";
  }
  // 规则卡（三块公式）：每块名称写在色块里，下面一行小白话；再画一句例子
  function skRuleHTML(c) {
    const cols = c.blocks
      .map(function (b) {
        return (
          '<div><span class="sp ' +
          b[0] +
          '"><b>' +
          esc(b[0] === "v" ? c.vn : SP_NAME[b[0]]) +
          "</b><i></i></span>" +
          '<span class="zh">' +
          esc(b[1]) +
          "</span></div>"
        );
      })
      .join("");
    return (
      '<div class="rtitle">' +
      esc(c.title) +
      '</div><div class="rule3 pl" style="--n:' +
      c.blocks.length +
      '">' +
      cols +
      '</div><div class="sent">' +
      skHTML(c.eg, { vn: c.vn }) +
      "</div>"
    );
  }
  // 骨架关的 nm / gp 题干：没答对时全灰（nm 点亮一块）/ 缺一块的虚线格；答对后整句上色并写名称
  function skStem(card) {
    const done = R.cs.good >= 0,
      gp = card.sub === "gp";
    return (
      '<div class="sent">' +
      skHTML(card.parts, { vn: card.vn, mode: gp ? "gap" : done ? "color" : "neutral", lit: card.at, gap: card.gap, filled: done }) +
      "</div>"
    );
  }
  // 有 ___ 的题干：空格画成虚线框，答对后填上答案
  function stemHTML(card, filled) {
    const q = card.q;
    if (q.indexOf("___") < 0) return '<div class="sent">' + esc(q) + "</div>";
    const parts = q.split("___");
    const slot = filled
      ? '<span class="slot fill">' + esc(filled) + "</span>"
      : '<span class="slot">&nbsp;</span>';
    return '<div class="sent">' + parts.map(esc).join(slot) + "</div>";
  }
  function ruleOf(card) {
    if (card && card.kind === "rule") return card;
    const lvId = R.session ? R.session.lv : null;
    const fromSession =
      R.session &&
      R.session.cards.filter(function (c) {
        return c.kind === "rule";
      })[0];
    if (fromSession) return fromSession;
    const lv = lvId && D.level(lvId);
    return lv && lv.learn["认识"]
      ? lv.learn["认识"].filter(function (c) {
          return c.t === "rule";
        })[0]
      : null;
  }
  function ruleHTML(c) {
    // body 里两个以上空格 / 全角空格隔开的是并列的几条；「A → B」拆成小字 + 大字
    const segs = c.body.split(/[　]+|\s{2,}/).filter(Boolean);
    const tiles = segs
      .map(function (s) {
        const m = s.split("→");
        const big = (m.length > 1 ? m.slice(1).join("→") : s).trim();
        return (
          "<div>" +
          (m.length > 1
            ? '<span class="zh">' + esc(m[0].trim()) + "</span>"
            : "") +
          '<b class="' +
          (big.length > 14 ? "lo" : big.length > 6 ? "mid" : "") +
          '">' +
          esc(big) +
          "</b></div>"
        );
      })
      .join("");
    return (
      '<div class="rtitle">' +
      esc(c.title) +
      '</div><div class="rule3" style="--n:' +
      Math.min(segs.length, 3) +
      '">' +
      tiles +
      '</div><div class="trick">' +
      esc(c.memo) +
      "</div>"
    );
  }
  function parentHTML(card, force, acts) {
    if (R.place || card.step === "quiz" || card.step === "pass") {
      return acts
        ? '<div class="parentbar"><div class="ppanel">' + acts + "</div></div>"
        : ""; // 小测 / 过关 / 摸底里不放家长条（开口说与找句子要家长判，另当别论）
    }
    const txt =
      card.kind === "ex" || card.kind === "rule" ? card.p : card.parent;
    const open = parentOpen || force;
    if (!open)
      return '<div class="parentbar"><button class="ppill" data-act="g-par" aria-expanded="false">家长</button></div>';
    return (
      '<div class="parentbar"><div class="ppanel">' +
      (card.kind === "ex" && card.zh
        ? '<div class="gzh">' + esc(card.zh) + "</div>"
        : "") +
      (txt ? '<div class="tell">' + esc(txt) + "</div>" : "") +
      (acts || "") +
      "</div>" +
      (force
        ? ""
        : '<button class="ppill" data-act="g-par" aria-expanded="true">收起</button>') +
      "</div>"
    );
  }
  function nextBtn(label) {
    return (
      '<div class="nextbar"><button class="big-btn gram" data-act="g-next" aria-label="' +
      label +
      '">' +
      env.I.next +
      "</button></div>"
    );
  }
  function cardBody(card) {
    const cs = R.cs;
    const hasRule =
      !R.place &&
      card.step !== "quiz" &&
      card.step !== "pass" &&
      card.kind !== "rule" &&
      ruleOf(card);
    const peekBtn = hasRule
      ? '<button class="round" data-act="g-peek" aria-label="再看一眼规则">' +
        ic("bookmark") +
        "</button>"
      : "";
    if (card.kind === "ex") {
      return (
        '<div class="flash g">' +
        sceneHTML(card.scene) +
        '<button class="sent" data-act="g-say" aria-label="听一遍">' +
        (card.parts ? skHTML(card.parts, { vn: card.vn }) : markedSentence(card.en, card.mark)) +
        env.I.speaker +
        "</button></div>" +
        parentHTML(card, false) +
        nextBtn("下一张")
      );
    }
    if (card.kind === "rule") {
      return (
        '<div class="flash g"><div class="rulebox">' +
        (card.blocks ? skRuleHTML(card) : ruleHTML(card)) +
        "</div></div>" +
        parentHTML(card, false) +
        nextBtn("下一张")
      );
    }
    if (card.kind === "speak") {
      const acts =
        '<div class="tell">' +
        esc(card.q) +
        "</div>" +
        '<div class="acts"><button class="pill sm ok" data-act="g-ok" aria-label="说对了">' +
        ic("check") +
        '</button><button class="pill sm again" data-act="g-again" aria-label="再来一次">' +
        ic("review") +
        "</button></div>";
      return (
        '<div class="flash g"><span class="gsay">' +
        ic("say") +
        "</span>" +
        sceneHTML(card.scene) +
        '<button class="sent" data-act="g-say" aria-label="听示范">' +
        esc(card.model) +
        env.I.speaker +
        "</button></div>" +
        parentHTML(card, true, acts)
      );
    }
    if (card.kind === "find") {
      const acts =
        '<div class="tell">' +
        esc(card.q) +
        "</div>" +
        '<div class="acts"><button class="pill sm ok" data-act="g-found" aria-label="找到了">' +
        ic("check") +
        '</button><button class="pill sm again" data-act="g-nf" aria-label="没找到">' +
        ic("review") +
        "</button></div>";
      return (
        '<div class="flash g"><span class="gsay">' +
        ic("read") +
        "</span></div>" +
        parentHTML(card, true, acts)
      );
    }
    if (card.kind === "ord") {
      const w = card.words;
      let slots = "";
      for (let k = 0; k < w.length; k++) {
        const t = cs.placed[k];
        slots +=
          t === undefined
            ? '<span class="slot">&nbsp;</span>'
            : '<button class="slot fill' +
              (cs.wrong ? " dim" : "") +
              '" data-act="g-unplace" data-k="' +
              k +
              '" aria-label="拿回 ' +
              esc(w[t]) +
              '">' +
              esc(w[t]) +
              "</button>";
      }
      let tiles = "";
      w.forEach(function (x, k) {
        if (cs.placed.indexOf(k) < 0)
          tiles +=
            '<button class="tile" data-act="g-tile" data-k="' +
            k +
            '">' +
            esc(x) +
            "</button>";
      });
      return (
        '<div class="flash g ord">' +
        sceneHTML(card.scene) +
        (card.parts && cs.good > 0
          ? '<div class="sent">' + skHTML(card.parts, { vn: card.vn }) + "</div>"
          : '<div class="slots' + (cs.good > 0 ? " good" : "") + '">' + slots + "</div>") +
        '<div class="tiles">' +
        tiles +
        "</div></div>" +
        '<div class="parentbar-row">' +
        peekBtn +
        "</div>" +
        parentHTML(card, false)
      );
    }
    // 二选一 / 三选一 / 问答配对
    const long = card.opts.some(function (o) {
      return o.length > 12;
    });
    const filled = cs.good >= 0 ? card.opts[cs.good] : "";
    const opts = card.opts
      .map(function (o, k) {
        return (
          '<button class="opt' +
          (long ? " long" : "") +
          (cs.dis.indexOf(k) >= 0 ? " dim" : "") +
          (cs.good === k ? " good" : "") +
          '" data-act="g-pick" data-i="' +
          k +
          '">' +
          esc(o) +
          "</button>"
        );
      })
      .join("");
    return (
      '<div class="flash g">' +
      sceneHTML(card.scene) +
      (card.parts ? skStem(card) : stemHTML(card, filled)) +
      "</div>" +
      '<div class="opts g ' +
      (card.opts.length === 3 && !long ? "n3" : long ? "n1" : "") +
      (cs.locked ? " lock" : "") +
      '">' +
      opts +
      "</div>" +
      '<div class="parentbar-row">' +
      peekBtn +
      "</div>" +
      parentHTML(card, false)
    );
  }
  function topbar(card) {
    const steps = R.place ? [{ id: "place", cards: R.cards }] : R.session.steps;
    const si = Math.max(
      0,
      steps.findIndex(function (s) {
        return s.id === card.step;
      }),
    );
    const dots = steps
      .map(function (s, k) {
        return (
          '<span class="dot' +
          (k < si ? " done" : k === si ? " on" : "") +
          '"></span>'
        );
      })
      .join("");
    const inStep = R.cards.filter(function (c) {
      return c.step === card.step;
    });
    const at = R.cards.slice(0, R.i).filter(function (c) {
      return c.step === card.step;
    }).length;
    let md = "";
    for (let k = 0; k < inStep.length; k++)
      md += '<i class="' + (k < at ? "done" : k === at ? "on" : "") + '"></i>';
    return (
      '<div class="lesson-top"><button class="round" data-act="g-close" aria-label="回路线图">' +
      env.I.back +
      "</button>" +
      '<div class="stepc"><div class="dots" aria-hidden="true">' +
      (R.place ? "" : dots) +
      '</div><div class="step-ico">' +
      ic(STEP_IC[card.step] || "quiz") +
      '<div class="mini-dots" aria-hidden="true">' +
      md +
      "</div></div></div>" +
      '<div class="timer" role="timer">' +
      ic("clock") +
      '<span id="gtimer">' +
      fmt(elapsed()) +
      "</span></div></div>"
    );
  }

  // ==== 做一套的流程 ====
  function runHTML() {
    if (!R) return "";
    if (R.mode === "result") return resultHTML(R.entry);
    const card = R.cards[R.i];
    if (R.peek) {
      const rc = ruleOf(null);
      return (
        '<div class="lesson-top"><button class="round" data-act="g-peek-close" aria-label="回到题目">' +
        env.I.back +
        '</button></div><div class="stage-body gstage"><div class="flash g"><div class="rulebox">' +
        (rc ? ruleHTML(rc) : "") +
        "</div></div></div>"
      );
    }
    return (
      topbar(card) +
      '<div class="stage-body gstage">' +
      cardBody(card) +
      "</div>"
    );
  }
  function enterCard() {
    R.cs = {
      dis: [],
      good: -1,
      locked: false,
      placed: [],
      wrong: false,
      good2: false,
      again: false,
    };
    const c = R.cards[R.i];
    if (c.kind === "ex") say(c.en);
  }
  function later(ms, fn) {
    const my = R,
      i = R.i;
    setTimeout(function () {
      if (R === my && R.i === i) fn();
    }, ms);
  }
  function begin(opts) {
    R = Object.assign(
      {
        mode: "run",
        i: 0,
        ans: {},
        speak: [],
        find: [],
        t0: Date.now(),
        cs: null,
        peek: false,
      },
      opts,
    );
    enterCard();
    startTimer();
    window.scrollTo(0, 0);
    env.render();
  }
  function goNext() {
    R.i++;
    R.peek = false;
    if (R.i >= R.cards.length) return finish();
    enterCard();
    env.render();
  }
  function finish() {
    const answers = Object.keys(R.ans).map(function (id) {
      return { id: id, ok: R.ans[id] };
    });
    stopTimer();
    if (R.place) {
      Gm.applyPlacement(today(), answers);
      R = null;
    } else {
      const mins = Math.round((elapsed() / 60000) * 10) / 10;
      const entry = Gm.completeSession(today(), R.session, {
        answers: answers,
        speak: R.speak,
        find: R.find,
        mins: mins,
      });
      R = { mode: "result", entry: entry };
    }
    window.scrollTo(0, 0);
    env.render();
  }
  function record(card, ok) {
    if (!(card.id in R.ans)) R.ans[card.id] = ok;
  }
  const acts = {
    "g-start": function () {
      const prog = Gm.progress();
      if (!prog.placed)
        return begin({
          place: true,
          cards: Gm.placementCards(),
          session: null,
        });
      const t = Gm.startToday(today());
      if (t.done) {
        R = { mode: "result", entry: t.result };
        env.render();
      } else if (t.session)
        begin({ place: false, session: t.session, cards: t.session.cards });
    },
    "g-close": function () {
      stopTimer();
      R = null;
      env.Snd.stopAll();
      env.render();
    },
    "g-par": function () {
      parentOpen = !parentOpen;
      env.render();
    },
    "g-peek": function () {
      R.peek = true;
      env.render();
    },
    "g-peek-close": function () {
      R.peek = false;
      env.render();
    },
    "g-say": function () {
      const c = R.cards[R.i];
      say(c.kind === "speak" ? c.model : c.en);
    },
    "g-next": goNext,
    "g-pick": function (el) {
      const card = R.cards[R.i],
        cs = R.cs;
      if (cs.locked) return;
      const k = +el.dataset.i,
        ok = Gm.check(card, k);
      record(card, ok);
      if (ok) {
        cs.good = k;
        cs.locked = true;
        const t = card.parts
          ? card.parts
              .map(function (x) {
                return x[0];
              })
              .join(" ")
          : card.q.indexOf("___") >= 0
            ? card.q.replace("___", card.opts[k])
            : card.opts[k];
        if (/[A-Za-z]/.test(t)) say(t); // 选项是中文名称（主语 / 表语…）的摸底题不念
        later(1100, goNext);
      } else cs.dis.push(k);
      env.render();
    },
    "g-tile": function (el) {
      const card = R.cards[R.i],
        cs = R.cs;
      if (cs.locked || cs.wrong) return;
      cs.placed.push(+el.dataset.k);
      if (cs.placed.length === card.words.length) {
        const ok = Gm.check(
          card,
          cs.placed.map(function (k) {
            return card.words[k];
          }),
        );
        record(card, ok);
        cs.locked = true;
        if (ok) {
          cs.good = 1;
          say(card.ans);
          later(1100, goNext);
        } else {
          cs.wrong = true;
          later(900, function () {
            R.cs.placed = [];
            R.cs.wrong = false;
            R.cs.locked = false;
            env.render();
          });
        }
      }
      env.render();
    },
    "g-unplace": function (el) {
      const cs = R.cs;
      if (cs.locked) return;
      cs.placed = cs.placed.slice(0, +el.dataset.k); // 点哪个，从它起往后的词都拿回去
      env.render();
    },
    "g-ok": function () {
      R.speak.push(!R.cs.again); // 第一次就说对才算「会说」
      goNext();
    },
    "g-again": function () {
      R.cs.again = true;
      say(R.cards[R.i].model);
    },
    "g-found": function () {
      R.find.push(true);
      goNext();
    },
    "g-nf": function () {
      R.find.push(false);
      goNext();
    },
  };

  // ==== 结果屏 ====
  function resultHTML(e) {
    const ok = e.pass !== false;
    const total = e.total || 0,
      lit = total ? Math.round((e.score / total) * 5) : 5;
    let stars = "";
    for (let k = 0; k < 5; k++)
      stars += mark("ic" + (k < lit ? " on" : ""), "star");
    const seenW = {};
    const wrong = (e.wrong || [])
      .map(function (id) {
        const it = D.byId(id);
        if (!it || seenW[it.a]) return ""; // 同一个词错两次只显示一块
        seenW[it.a] = 1;
        return (
          '<div class="tile wt t-lo">' +
          esc(it.a) +
          mark("ic", "review") +
          "</div>"
        );
      })
      .join("");
    const nx = Gm.nextPreview();
    const prog = Gm.progress();
    const again = !!(
      nx.level &&
      (prog.levels[nx.level].needRemedial || prog.levels[nx.level].variant > 0)
    );
    return (
      '<div class="top"><span></span><span></span><span></span></div><div class="done-box">' +
      '<div class="owlrow"><div class="owlbtn" aria-hidden="true">' +
      env.owlSVG(ok ? "happy" : "") +
      '</div><div class="bubble">' +
      (ok ? "🎉" : "💪") +
      "</div></div>" +
      '<div class="big-btn ' +
      (ok ? "gram" : "rv") +
      '" role="img" aria-label="' +
      (ok ? "过了" : "再练练") +
      '">' +
      (ok ? env.I.check : ic("review")) +
      "</div>" +
      (total
        ? '<div class="stars sv" role="img" aria-label="' +
          e.score +
          " / " +
          total +
          '">' +
          stars +
          "</div>"
        : "") +
      (wrong ? '<div class="wtiles">' + wrong + "</div>" : "") +
      (nx.level
        ? '<div class="gnext"><span>' +
          ic("sun") +
          "</span>" +
          setsHTML(nx.level, again) +
          "</div>"
        : "") +
      '<button class="pill sm" data-act="g-close" aria-label="回路线图">' +
      ic("back") +
      "</button></div>"
    );
  }

  // ==== 家长面板里的语法掌握情况（D 屏）：每关状态 / 最近 / 错在哪 / 每套用时 / 该再切开 / 近 3 周合计 / 复制给老师 ====
  // 只读 Grammar 的汇总入口（levelOverview / errorLines / levelMins / recentErrors / reportText），不另算；折叠块与表格沿用家长面板现成的。
  let copyState = ""; // "" | "ok" | "fail"
  const ST_CLS = {
    none: "none",
    learning: "learn",
    passed: "pass",
    solid: "firm",
    relearn: "again",
  };
  const ST_IC = { learning: "play", passed: "check", solid: "star", relearn: "review" };
  function stHTML(o) {
    const c = ST_CLS[o.status] || "none";
    return (
      '<span class="st ' +
      c +
      '">' +
      (ST_IC[o.status] ? mark("ic", ST_IC[o.status]) : "") +
      esc(o.statusText) +
      "</span>"
    );
  }
  // 升序的关序号 → "11、13–40"（连续的合成一段，单个的单列）
  function rangesText(nums) {
    const out = [];
    let i = 0;
    while (i < nums.length) {
      let j = i;
      while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
      out.push(j > i ? nums[i] + "–" + nums[j] : String(nums[i]));
      i = j + 1;
    }
    return out.join("、");
  }
  function masteryHTML() {
    const snap = Gm.masterySnapshot(today(), 21), // 答题记录 / 日志只读一遍，下面各关共用
      ov = snap.ov,
      ready = ov.filter(function (o) {
        return o.ready;
      }),
      N = D.LEVELS.length;
    let rows = "";
    ready.forEach(function (o) {
      const e = snap.lines[o.id],
        mins = snap.mins[o.id];
      const last = [];
      if (o.lastResult) last.push(o.lastResult);
      else if (o.status === "passed" || o.status === "solid")
        last.push(o.via === "placement" ? "摸底过关" : "过关");
      if (o.nextCheck) last.push("下次抽查 " + o.nextCheck.due);
      const bad = e.bad.length
        ? esc(e.bad.join("；")) +
          (e.clean.length ? "；没错过：" + esc(e.clean.join("、")) : "")
        : "—";
      rows +=
        '<tr><td>' +
        o.no +
        "</td><td>" +
        stHTML(o) +
        "</td><td>" +
        (esc(last.join("；")) || "—") +
        "</td><td>" +
        bad +
        "</td><td>" +
        (mins.length
          ? mins
              .map(function (m) {
                return Math.round(m) + " 分";
              })
              .join(" · ")
          : "—") +
        (o.splitHint
          ? ' <span class="st gold">' + mark("ic", "cut") + "这一关该再切开</span>"
          : "") +
        "</td></tr>";
    });
    // 「没学」行：按路线图位置（o.no = D.noOf）列，不按数量推区间——后补的新关穿插在路线图中间
    const todo = ov
      .filter(function (o) {
        return !o.ready;
      })
      .map(function (o) {
        return o.no;
      })
      .sort(function (x, y) {
        return x - y;
      });
    if (todo.length)
      rows += '<tr><td colspan="5">第 ' + rangesText(todo) + " 关：没学</td></tr>";
    const errs = snap.errors.slice(0, 8),
      top = errs.length ? errs[0].wrong : 1;
    const bars = errs.length
      ? '<div class="bars">' +
        errs
          .map(function (x) {
            return (
              "<div><span>" +
              esc(x.label) +
              '</span><i style="width:' +
              Math.round((x.wrong / top) * 100) +
              '%"></i><b>' +
              x.wrong +
              "</b></div>"
            );
          })
          .join("") +
        "</div>"
      : '<p class="tiny">近 3 周没有答错的记录</p>';
    return (
      "<details open><summary>语法 · 掌握情况</summary>" +
      '<div class="row"><b>过关 ' +
      passedCount(ov) +
      " / " +
      N +
      '</b><button class="pbtn on" data-act="g-copy">复制给老师</button>' +
      (copyState === "ok" ? '<span class="tiny">已复制 ✓</span>' : "") +
      "</div>" +
      (copyState === "fail"
        ? '<p class="tiny">这台设备不让网页写剪贴板，请长按下面的文字全选后复制：</p><textarea id="gcopybox" readonly rows="10">' +
          esc(Gm.reportText(today())) +
          "</textarea>"
        : "") +
      '<table class="gt"><tr><th>关</th><th>状态</th><th>最近</th>'+"<th>错在哪</th><th>每套实际用时</th></tr>" +
      rows +
      "</table>" +
      '<p class="gh">近 3 周错在哪（全部关合计）</p>' +
      bars +
      "</details>"
    );
  }
  function copyReport() {
    const text = Gm.reportText(today());
    const fail = function () {
      copyState = "fail";
      env.render();
      const t = document.getElementById("gcopybox");
      if (t) {
        t.focus();
        t.select();
      }
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(text).then(function () {
          copyState = "ok";
          env.render();
        }, fail);
      else fail();
    } catch (e) {
      fail();
    }
  }

  // ==== 对外入口（app.js 用）====
  G.GrammarUI = {
    init: function (e) {
      env = e;
      if (G.GrammarAudio) G.GrammarAudio.preload();
      document.addEventListener("visibilitychange", onVisibility);
    },
    running: function () {
      return !!R;
    },
    sideCard: sideCard,
    mapHTML: mapHTML,
    runHTML: runHTML,
    masteryHTML: masteryHTML,
    handles: function (act) {
      return !!acts[act] || act === "g-copy";
    },
    act: function (act, el) {
      if (act === "g-copy") return copyReport();
      if (R || act === "g-start") acts[act](el);
    },
  };
})(window);
