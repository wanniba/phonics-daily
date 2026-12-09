/* grammar.js —— 「语法」模块的排课与判定逻辑（没有界面）
 * 负责：生成某关某套的卡片序列、回顾选题、小测 / 过关判定、抽查（第 3 / 7 / 21 天）与状态流转、摸底跳关、
 *       每套用时记录与「该再切开」标记、按错因标签汇总「错在哪」、「复制给老师」文本、grammar.* 存储读写。
 * 不负责：内容（grammar-data.js）、界面（还没做）、拼读的任何存储（phonics.*，本文件一个字都不碰）。
 * 日期：所有函数收一个 today 参数（"YYYY-MM-DD" 或 Date），模块内不读系统时间，便于测试。
 * 存储：每次操作现读现写 localStorage（不在内存里缓存），所以「关掉页面再打开」天然成立；读写全部 try/catch，存不了照常用。
 * 块顺序：存储 → 日期与随机 → 进度 → 出卡 → 回顾选题 → 生成一套 → 做完一套 → 摸底 → 家长面板（汇总 / 文本）
 */
(function (G) {
  "use strict";
  const D = G.GrammarData,
    R = D.RULES;

  // ==== 存储（键与格式见 README「语法模块」）====
  const KEYS = {
    progress: "grammar.progress.v1",
    answers: "grammar.answers.v1",
    schedule: "grammar.schedule.v1",
    log: "grammar.log.v1",
  };
  function load(k, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(k) || "null");
      if (v === null || v === undefined) return fallback;
      // 类型不对（被写坏 / 被别的东西改过）就当没有：数组要数组，对象要对象
      if (Array.isArray(fallback) ? !Array.isArray(v) : typeof v !== "object" || Array.isArray(v)) return fallback;
      return v;
    } catch (e) {
      return fallback;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* 存不了也照常用，只是刷新后不保留 */
    }
  }
  function resetAll() {
    Object.keys(KEYS).forEach((n) => {
      try {
        localStorage.removeItem(KEYS[n]);
      } catch (e) {
        /* 忽略 */
      }
    });
  }

  // ==== 日期与随机（可复现：同一状态、同一天，生成的一套永远一样）====
  function iso(d) {
    if (typeof d === "string") return d.slice(0, 10);
    const z = (n) => (n < 10 ? "0" : "") + n;
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
  }
  function addDays(s, n) {
    const a = s.split("-").map(Number);
    return new Date(Date.UTC(a[0], a[1] - 1, a[2] + n))
      .toISOString()
      .slice(0, 10);
  }
  function rngOf(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++)
      h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    let a = h >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ==== 进度 ====
  // grammar.progress.v1 = { v:1, placed:bool, levels:{ "<关号>": { st, set, variant, remedial, needRemedial, seen:[题id], prev:[题id], passDate, via } } }
  //   st: none 没学 / learning 在学 / passed 过关 / solid 记牢 / relearn 要再练
  //   set: 当前做到 sets 的第几套（0 起）；variant: 这一套的第几个换题版；prev: 这一套失败过的版本里出现过的题（换题版要避开）
  const STATUS_TEXT = {
    none: "没学",
    learning: "在学",
    passed: "过关",
    solid: "记牢",
    relearn: "要再练",
  };
  const CHOICE = { c2: 1, c3: 1, qa: 1, ord: 1, nm: 1, gp: 1 }; // 能判对错的题型（speak / find 由家长判）
  // 有内容的关，按路线图顺序（D.ORDER）排；「当前关」「前面的关」都按这个顺序，不按编号大小
  const readyLevels = () => D.ORDER.map((id) => D.level(id)).filter((l) => l && l.ready);
  function blankLevel() {
    return {
      st: "none",
      set: 0,
      variant: 0,
      remedial: 0,
      needRemedial: false,
      seen: [],
      prev: [],
      passDate: null,
      via: null,
    };
  }
  function getProgress() {
    const p = load(KEYS.progress, null) || {};
    p.v = 1;
    p.placed = !!p.placed;
    if (!p.levels || typeof p.levels !== "object") p.levels = {};
    readyLevels().forEach(
      (l) =>
        (p.levels[l.id] = Object.assign(blankLevel(), p.levels[l.id] || {})),
    );
    return p;
  }
  function currentLevelOf(p) {
    const l = readyLevels().find(
      (x) => p.levels[x.id].st === "none" || p.levels[x.id].st === "learning",
    );
    return l ? l.id : null;
  }
  const currentLevel = () => currentLevelOf(getProgress());
  function setTypeOf(level, st) {
    return st.needRemedial
      ? "补练"
      : level.sets[Math.min(st.set, level.sets.length - 1)];
  }
  const isPassSet = (level, st) =>
    !st.needRemedial && st.set >= level.sets.length - 1;
  function ensureSchedule(sched, lv, date) {
    sched[lv] = {
      passDate: date,
      checks: R.CHECK_DAYS.map((d) => ({
        day: d,
        due: addDays(date, d),
        res: null,
        done: null,
        ids: [],
        requeued: false,
      })),
    };
  }
  // 下一次要抽查的：没做的里面到期最早的（抽查错了重排的那条，到期会比原来排在后面的 21 天那条更早）
  function nextPending(s) {
    return s.checks.filter((c) => c.res === null).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))[0] || null;
  }
  function dueChecks(today, p, sched) {
    const out = [];
    Object.keys(sched).forEach((k) => {
      const s = sched[k];
      if (!p.levels[k] || p.levels[k].st !== "passed" || !s.checks) return;
      const chk = nextPending(s);
      if (chk && chk.due <= today) out.push({ lv: +k, chk });
    });
    return out.sort((a, b) =>
      a.chk.due < b.chk.due ? -1 : a.chk.due > b.chk.due ? 1 : D.noOf(a.lv) - D.noOf(b.lv),
    );
  }

  // ==== 出卡：把题库里的一项变成界面要显示的一张卡 ====
  function makeCard(it, step, seedKey) {
    const lv = D.level(it.lv);
    const r = rngOf(seedKey + "|" + it.id);
    const base = {
      id: it.id,
      step,
      kind: it.k,
      tag: it.tag,
      lv: it.lv,
      q: it.q,
      scene: it.scene,
      parent: it.p || (lv && lv.tags[it.tag] ? lv.tags[it.tag].p : ""),
    };
    if (it.k === "ord") {
      const words = it.a.split(" ");
      let sh = shuffle(words, r),
        n = 0;
      while (sh.join(" ") === it.a && n++ < 20) sh = shuffle(words, r);
      return Object.assign(base, { words: sh, ans: it.a, parts: it.parts || null, vn: it.vn || null });
    }
    if (it.k === "speak") return Object.assign(base, { model: it.a });
    if (it.k === "find") return base;
    const opts = shuffle([it.a].concat(it.w), r);
    const extra = it.parts ? { parts: it.parts, at: it.at, gap: it.gap, vn: it.vn, sub: it.k } : {}; // 骨架关的 nm / gp：按块画句子，选项判对错与普通三选一完全一样
    return Object.assign(base, extra, { kind: it.parts ? "c3" : it.k, opts, a: opts.indexOf(it.a) });
  }
  function learnCards(level, type, first) {
    const src = level.learn[type] || level.learn["练熟"] || [];
    return src.map((c, i) =>
      Object.assign({}, c, {
        id: "L" + level.id + ".learn." + type + "." + i,
        step: "learn",
        kind: c.t === "ex" ? "ex" : "rule",
        lv: level.id,
      }),
    );
  }
  // 判对错：choice 传选项下标或文字；ord 传词数组或整句
  function check(card, resp) {
    if (card.kind === "ord")
      return (Array.isArray(resp) ? resp.join(" ") : String(resp)) === card.ans;
    if (card.opts)
      return (
        (typeof resp === "number" ? resp : card.opts.indexOf(resp)) === card.a
      );
    return false;
  }

  // 从一关的题库里挑 n 道：先不重复本套已用 / 失败版本用过的，再优先没见过的、本套该用的组
  const slotKind = (it) => (it.k === "nm" || it.k === "gp" ? "c3" : it.k); // 骨架关的 nm / gp 是三选一，占 c3 的位
  function pickOwn(level, st, groups, kinds, used, r) {
    const seen = new Set(st.seen),
      prev = new Set(st.prev);
    const bank = level.bank.filter((it) => CHOICE[it.k] && it.g > 0);
    const out = [];
    function run(hard) {
      const ok = (it) =>
        !used.has(it.id) && !out.includes(it) && !(hard && prev.has(it.id));
      const inG = shuffle(
          bank.filter((it) => groups.includes(it.g)),
          r,
        ),
        outG = shuffle(
          bank.filter((it) => !groups.includes(it.g)),
          r,
        );
      const tiers = [
        inG.filter((it) => !seen.has(it.id)),
        inG.filter((it) => seen.has(it.id)),
        outG.filter((it) => !seen.has(it.id)),
        outG.filter((it) => seen.has(it.id)),
      ];
      while (out.length < kinds.length) {
        const want = kinds[out.length];
        let pick = null;
        for (const t of tiers) {
          pick = t.find((it) => ok(it) && slotKind(it) === want);
          if (pick) break;
        }
        if (!pick) for (const t of tiers) if ((pick = t.find(ok))) break;
        if (!pick) return;
        out.push(pick);
      }
    }
    run(true);
    if (out.length < kinds.length) {
      // 失败版本用过的题不够换：放宽，允许重复（题库里本组题不足时才会走到）
      const got = out.slice();
      out.length = 0;
      got.forEach((x) => out.push(x));
      run(false);
    }
    out.forEach((it) => used.add(it.id));
    return out;
  }
  // 从前面的关里挑 n 道（「混着练」和过关套用）：各关轮流取，不告诉孩子考的是哪一关
  function pickEarlier(levelId, n, used, r, preferLevels) {
    const lvls = shuffle(
      readyLevels().filter((l) => D.noOf(l.id) < D.noOf(levelId)),
      r,
    );
    if (!lvls.length || n <= 0) return [];
    const pools = lvls.map((l) =>
      shuffle(
        l.bank.filter((it) => CHOICE[it.k] && it.g > 0 && !used.has(it.id)),
        r,
      ),
    );
    const out = [];
    for (let i = 0; out.length < n && pools.some((x) => x.length); i++) {
      const pl = pools[i % pools.length];
      if (pl.length) out.push(pl.shift());
    }
    out.forEach((it) => used.add(it.id));
    return out;
  }
  function pickSimple(level, k, n, st, used, r) {
    const seen = new Set(st.seen);
    const all = shuffle(
      level.bank.filter((it) => it.k === k),
      r,
    );
    const pool = all
      .filter((it) => !seen.has(it.id))
      .concat(all.filter((it) => seen.has(it.id)));
    const out = pool.filter((it) => !used.has(it.id)).slice(0, n);
    out.forEach((it) => used.add(it.id));
    return out;
  }

  // ==== 回顾选题 ====
  // 顺序：到抽查日的（每关 2 张，最多 2 关）→ 要再练的加练（3 张）→ 昨天小测错的 → 补满（本关见过的、前面关的）；一共 4 张。
  // 没有任何旧内容可回顾就返回空（这一步跳过）。review-only（没有当前关）的一套不用「补满」凑数。
  function pickCheckItems(lv, chk, sched, r) {
    const level = D.level(lv);
    const usedBefore = new Set();
    ((sched[lv] || {}).checks || []).forEach((c) =>
      (c.ids || []).forEach((id) => usedBefore.add(id)),
    );
    const all = level.bank.filter((it) => CHOICE[it.k] && it.g > 0);
    const hard = all.filter((it) => it.g >= 2);
    const pool = shuffle(hard.length >= R.CHECK_ITEMS ? hard : all, r);
    const fresh = pool.filter((it) => !usedBefore.has(it.id));
    return (fresh.length >= R.CHECK_ITEMS ? fresh : pool)
      .slice(0, R.CHECK_ITEMS)
      .map((it) => it.id);
  }
  function buildRecall(today, p, sched, log, used, curLv, curSeen) {
    const ids = [],
      checks = [],
      relearn = [];
    const room = () => R.REVIEW - ids.length;
    const push = (id) => {
      if (!used.has(id) && !ids.includes(id) && ids.length < R.REVIEW)
        ids.push(id);
    };
    dueChecks(today, p, sched).forEach((d) => {
      if (room() < R.CHECK_ITEMS || checks.length >= 2) return;
      const picked = pickCheckItems(
        d.lv,
        d.chk,
        sched,
        rngOf("chk|" + d.lv + "|" + d.chk.day + "|" + d.chk.due),
      );
      picked.forEach(push);
      checks.push({ lv: d.lv, day: d.chk.day, ids: picked });
    });
    readyLevels().forEach((l) => {
      if (p.levels[l.id].st !== "relearn" || room() <= 0) return;
      const pool = shuffle(
        l.bank.filter((it) => CHOICE[it.k] && it.g > 0 && !ids.includes(it.id)),
        rngOf("relearn|" + l.id + "|" + today),
      );
      const picked = pool
        .slice(0, Math.min(R.RELEARN_EXTRA, room()))
        .map((it) => it.id);
      picked.forEach(push);
      relearn.push({ lv: l.id, ids: picked });
    });
    let last = null;
    log.forEach((e) => {
      if (e.full && e.d < today && (!last || e.d >= last.d)) last = e;
    });
    ((last && last.wrong) || []).forEach((id) => D.byId(id) && push(id));
    if (curLv) {
      // 补满：先本关见过的，再前面各关（近的关优先），都只取能判对错的题
      const cand = [];
      curSeen.forEach((id) => D.byId(id) && cand.push(id));
      const r = rngOf("pad|" + today + "|" + curSeen.length);
      const earlier = readyLevels()
        .filter((l) => l.id !== curLv && p.levels[l.id].st !== "none")
        .reverse();
      earlier.forEach((l) =>
        shuffle(
          l.bank.filter((it) => CHOICE[it.k] && it.g > 0),
          r,
        )
          .slice(0, 2)
          .forEach((it) => cand.push(it.id)),
      );
      shuffle(cand, r)
        .filter((id) => CHOICE[D.byId(id).k])
        .forEach(push);
    }
    return { ids, checks, relearn };
  }

  // ==== 生成一套 ====
  // opts（只给测试 / 预览用）：{ level, set（下标或类型名）, variant }；不给就按进度走。返回 null = 今天没有内容可做。
  function buildSession(today, opts) {
    today = iso(today);
    opts = opts || {};
    const p = getProgress(),
      sched = load(KEYS.schedule, {}),
      log = load(KEYS.log, []);
    let lvId = opts.level || currentLevelOf(p);
    let level = lvId ? D.level(lvId) : null;
    if (level && !level.ready) return null;
    let st = level ? Object.assign({}, p.levels[lvId]) : null;
    if (level && opts.set !== undefined) {
      const idx =
        typeof opts.set === "number" ? opts.set : level.sets.indexOf(opts.set);
      st.set = Math.max(0, idx);
      st.needRemedial = opts.set === "补练";
      st.variant = opts.variant || 0;
      st.prev = [];
    }
    const used = new Set();
    const cur = level ? st.seen : [];
    // 过关套不含回顾（抽查 / 加练顺延到下一天，不能在这里记成「已做」）
    const rc = level && isPassSet(level, st) ? { ids: [], checks: [], relearn: [] } : buildRecall(today, p, sched, log, used, lvId, cur);
    rc.ids.forEach((id) => used.add(id));
    const recallCards = rc.ids.map((id) =>
      makeCard(D.byId(id), "review", "rc|" + today),
    );
    const steps = [];
    const add = (id, name, cards) =>
      cards.length && steps.push({ id, name, cards });
    let meta;
    if (!level) {
      if (!recallCards.length) return null;
      add("review", "回顾", recallCards);
      meta = {
        kind: "review",
        lv: null,
        set: null,
        setType: "回顾",
        variant: 0,
        title: "今天只做回顾",
      };
    } else {
      const type = setTypeOf(level, st);
      const seedBase = [
        "s",
        lvId,
        type,
        st.needRemedial ? "r" + st.remedial : st.set,
        st.variant,
      ].join("|");
      const r = rngOf(seedBase);
      if (isPassSet(level, st)) {
        const earlier = pickEarlier(lvId, R.PASS_EARLIER, used, r);
        const own = pickOwn(
          level,
          st,
          level.pools["过关"],
          new Array(R.PASS_CHOICE - earlier.length).fill("c3"),
          used,
          r,
        );
        const choice = shuffle(own.concat(earlier), r);
        add(
          "pass",
          "过关测",
          choice.map((it) => makeCard(it, "pass", seedBase)),
        );
        add(
          "speak",
          "会说",
          pickSimple(level, "speak", R.PASS_SPEAK, st, used, r).map((it) =>
            makeCard(it, "speak", seedBase),
          ),
        );
        add(
          "find",
          "会找",
          pickSimple(level, "find", R.PASS_FIND, st, used, r).map((it) =>
            makeCard(it, "find", seedBase),
          ),
        );
        meta = { kind: "pass", setType: "过关" };
      } else {
        const groups = level.pools[type] || level.pools["补练"];
        const mix = type === "混着练" && lvId > 1;
        const quizN = mix ? R.QUIZ - R.MIX_QUIZ : R.QUIZ,
          pracN = mix ? R.PRACTICE - R.MIX_PRACTICE : R.PRACTICE;
        const quizSlots = ["c2", "c2", "c3", "c3", "ord"].slice(0, quizN),
          pracSlots = ["c2", "c2", "c3", "c3", "ord", "qa"].slice(0, pracN);
        let quiz = pickOwn(level, st, groups, quizSlots, used, r);
        let prac = pickOwn(level, st, groups, pracSlots, used, r);
        if (mix) {
          quiz = shuffle(
            quiz.concat(pickEarlier(lvId, R.MIX_QUIZ, used, r)),
            r,
          );
          prac = shuffle(
            prac.concat(pickEarlier(lvId, R.MIX_PRACTICE, used, r)),
            r,
          );
        }
        add("review", "回顾", recallCards);
        add(
          "learn",
          "看例子找规律",
          learnCards(level, type, st.set === 0 && !st.needRemedial).slice(
            0,
            st.set === 0 && !st.needRemedial ? R.LEARN_FIRST : R.LEARN_REST,
          ),
        );
        add(
          "practice",
          "练",
          prac.map((it) => makeCard(it, "practice", seedBase)),
        );
        add(
          "speak",
          "开口说",
          pickSimple(level, "speak", R.SPEAK, st, used, r).map((it) =>
            makeCard(it, "speak", seedBase),
          ),
        );
        add(
          "quiz",
          "小测",
          quiz.map((it) => makeCard(it, "quiz", seedBase)),
        );
        meta = { kind: st.needRemedial ? "remedial" : "learn", setType: type };
      }
      Object.assign(meta, {
        lv: lvId,
        set: st.set,
        variant: st.variant,
        title:
          "第 " +
          D.noOf(lvId) +
          " 关 · " +
          level.title +
          " · " +
          meta.setType +
          (st.variant ? "（换题版 " + st.variant + "）" : ""),
      });
    }
    const cards = [];
    steps.forEach((s) => s.cards.forEach((c) => cards.push(c)));
    return Object.assign(
      {
        date: today,
        steps,
        cards,
        total: cards.length,
        checks: rc.checks,
        relearn: rc.relearn,
      },
      meta,
    );
  }

  // 今天打开：做过了就给「当天结果」，没做就生成一套
  function startToday(today) {
    today = iso(today);
    const e = load(KEYS.log, []).find((x) => x.d === today && x.full);
    if (e) return { done: true, result: e };
    const s = buildSession(today);
    return s ? { done: false, session: s } : { done: false, session: null };
  }

  // 路线图只要知道「今天做完没 / 有没有得做」，不必真的出一整套题（每次重画都出题是白花力气）。
  // 有当前关一定有得做；没有当前关（1～6 关全过 / 摸底全对）时只剩到期的抽查：此时才试出一套看有没有内容。
  function todayStatus(today) {
    today = iso(today);
    const e = load(KEYS.log, []).find((x) => x.d === today && x.full);
    if (e) return { done: true, result: e, canStart: true };
    if (currentLevelOf(getProgress())) return { done: false, canStart: true };
    return { done: false, canStart: !!buildSession(today) };
  }

  // ==== 做完一套 ====
  // result = { answers:[{id, ok}]（ok = 第一次作答是否对；回顾 / 练 / 小测 / 过关选择题都在里面）, speak:[bool…], find:[bool…], mins: 实际用时（分钟）}
  function need(total, full) {
    return total >= full ? full : Math.ceil(total * 0.8);
  }
  function completeSession(today, session, result) {
    today = iso(today);
    result = result || {};
    const log = load(KEYS.log, []);
    const dup = log.find((e) => e.d === today && e.full);
    if (dup) return Object.assign({ already: true }, dup);
    const p = getProgress(),
      sched = load(KEYS.schedule, {});
    const amap = {};
    (result.answers || []).forEach((a) => (amap[a.id] = !!a.ok));
    const okOf = (c) => !!amap[c.id];
    const byStep = (s) => session.cards.filter((c) => c.step === s);
    const entry = {
      d: today,
      kind: session.kind,
      lv: session.lv,
      set: session.set,
      setType: session.setType,
      variant: session.variant,
      mins: typeof result.mins === "number" ? result.mins : null,
      full: true,
      cards: session.total,
      wrong: [],
      checks: [],
    };

    // 答题记录（错在哪的原料）
    const ans = load(KEYS.answers, []);
    session.cards.forEach((c) => {
      if (!CHOICE[c.kind]) return; // 学习卡、开口说、找句子不进答题记录
      ans.push({
        d: today,
        lv: c.lv,
        id: c.id,
        tag: c.tag,
        ok: okOf(c) ? 1 : 0,
        st: c.step,
      });
    });
    save(KEYS.answers, ans.length > 3000 ? ans.slice(-3000) : ans);

    // 回顾里的抽查 / 加练
    (session.checks || []).forEach((ch) => {
      const ok = ch.ids.every((id) => amap[id]);
      const s = sched[ch.lv];
      const c = s && s.checks.find((x) => x.day === ch.day && x.res === null);
      if (c) {
        c.res = ok ? 1 : 0;
        c.done = today;
        c.ids = ch.ids;
      }
      const ls = p.levels[ch.lv];
      if (ok) {
        const allDone = R.CHECK_DAYS.every((d) => {
          const arr = s.checks.filter((x) => x.day === d);
          return arr.length && arr[arr.length - 1].res === 1;
        });
        if (allDone) ls.st = "solid";
      } else ls.st = "relearn";
      entry.checks.push({ lv: ch.lv, day: ch.day, ok });
    });
    (session.relearn || []).forEach((rl) => {
      const ls = p.levels[rl.lv];
      if (
        ls.st === "relearn" &&
        rl.ids.length &&
        rl.ids.every((id) => amap[id])
      ) {
        ls.st = "passed";
        const failed = sched[rl.lv].checks
          .filter((x) => x.res === 0 && !x.requeued)
          .pop();
        if (failed) {
          failed.requeued = true;
          sched[rl.lv].checks.push({
            day: failed.day,
            due: addDays(today, 3),
            res: null,
            done: null,
            ids: [],
            requeued: false,
          });
        }
      }
    });

    // 这一套本身
    if (session.kind === "learn" || session.kind === "remedial") {
      const quiz = byStep("quiz"),
        score = quiz.filter(okOf).length;
      const pass = score >= need(quiz.length, R.QUIZ_PASS);
      const ls = p.levels[session.lv];
      if (ls.st === "none") ls.st = "learning";
      const shown = session.cards
        .filter((c) => c.step === "practice" || c.step === "quiz")
        .map((c) => c.id);
      if (session.kind === "remedial") {
        if (pass)
          Object.assign(ls, { needRemedial: false, variant: 0, prev: [] });
        else
          Object.assign(ls, {
            variant: ls.variant + 1,
            prev: ls.prev.concat(shown),
          });
      } else if (pass)
        Object.assign(ls, { set: ls.set + 1, variant: 0, prev: [] });
      else
        Object.assign(ls, {
          variant: ls.variant + 1,
          prev: ls.prev.concat(shown),
        });
      entry.wrong = quiz.filter((c) => !okOf(c)).map((c) => c.id);
      Object.assign(entry, { score, total: quiz.length, pass });
    } else if (session.kind === "pass") {
      const ch = byStep("pass"),
        sc = ch.filter(okOf).length,
        sp = (result.speak || []).filter(Boolean).length,
        fd = (result.find || []).filter(Boolean).length;
      const nSp = byStep("speak").length,
        nFd = byStep("find").length;
      const pass =
        sc >= need(ch.length, R.PASS_NEED.choice) &&
        sp >= Math.min(R.PASS_NEED.speak, nSp) &&
        fd >= Math.min(R.PASS_NEED.find, nFd);
      const ls = p.levels[session.lv];
      if (pass) {
        Object.assign(ls, {
          st: "passed",
          passDate: today,
          via: "pass",
          variant: 0,
          prev: [],
        });
        ensureSchedule(sched, session.lv, today);
      } else {
        const shown = ch.map((c) => c.id);
        Object.assign(ls, {
          st: "learning",
          needRemedial: true,
          remedial: ls.remedial + 1,
          variant: ls.variant + 1,
          prev: ls.prev.concat(shown),
        });
      }
      entry.wrong = ch.filter((c) => !okOf(c)).map((c) => c.id);
      Object.assign(entry, {
        score: sc,
        total: ch.length,
        pass,
        speak: { ok: sp, total: nSp },
        find: { ok: fd, total: nFd },
      });
    }
    // 见过的题（换题版 / 下一套挑题时优先别的）
    session.cards.forEach((c) => {
      if (c.kind === "ex" || c.kind === "rule" || !p.levels[c.lv]) return;
      const seen = p.levels[c.lv].seen;
      if (!seen.includes(c.id)) seen.push(c.id);
    });
    log.push(entry);
    save(KEYS.log, log.length > 400 ? log.slice(-400) : log);
    save(KEYS.progress, p);
    save(KEYS.schedule, sched);
    return Object.assign({ next: nextPreview() }, entry);
  }
  // 明天做什么
  function nextPreview() {
    const p = getProgress(),
      id = currentLevelOf(p);
    if (!id) return { level: null, title: "第 1 段做完了" };
    const level = D.level(id),
      st = p.levels[id];
    return {
      level: id,
      setType: setTypeOf(level, st),
      variant: st.variant,
      again: st.variant > 0,
      title:
        "第 " +
        D.noOf(id) +
        " 关 · " +
        setTypeOf(level, st) +
        (st.variant ? "（换题版）" : ""),
    };
  }

  // ==== 摸底：每关 3 题，一关 3 题全对 → 该关直接「过关」 ====
  function placementCards() {
    return D.PLACEMENT.map((it) => makeCard(it, "place", "place"));
  }
  function applyPlacement(today, answers) {
    today = iso(today);
    const p = getProgress(),
      sched = load(KEYS.schedule, {});
    const amap = {};
    (answers || []).forEach((a) => (amap[a.id] = !!a.ok));
    const ans = load(KEYS.answers, []);
    D.PLACEMENT.forEach((it) =>
      ans.push({
        d: today,
        lv: it.lv,
        id: it.id,
        tag: it.tag,
        ok: amap[it.id] ? 1 : 0,
        st: "place",
      }),
    );
    save(KEYS.answers, ans.length > 3000 ? ans.slice(-3000) : ans);
    const passed = [];
    readyLevels().forEach((l) => {
      const items = D.PLACEMENT.filter((it) => it.lv === l.id);
      const ls = p.levels[l.id];
      if (
        items.length &&
        items.every((it) => amap[it.id]) &&
        (ls.st === "none" || ls.st === "learning")
      ) {
        Object.assign(ls, { st: "passed", passDate: today, via: "placement" });
        ensureSchedule(sched, l.id, today); // 摸底只有 3 题，证据弱：同样走第 3 / 7 / 21 天抽查
        passed.push(l.id);
      }
    });
    p.placed = true;
    save(KEYS.progress, p);
    save(KEYS.schedule, sched);
    return { passed, current: currentLevelOf(p) };
  }

  // ==== 家长面板：路线图状态、错在哪、用时、复制给老师 ====
  function longRun(lvId, log) {
    const arr = (log || load(KEYS.log, [])).filter(
      (e) =>
        e.lv === lvId &&
        e.full &&
        e.mins !== null &&
        (e.kind === "learn" || e.kind === "remedial" || e.kind === "pass"),
    );
    const tail = arr.slice(-R.LONG_RUN);
    return (
      tail.length === R.LONG_RUN && tail.every((e) => e.mins > R.LONG_MINUTES)
    );
  }
  // ans：已经读出来的答题记录（家长面板一次读好、各处共用，不给就自己读）
  function weakSpots(ans) {
    const m = {};
    (ans || load(KEYS.answers, [])).forEach((a) => {
      const k = a.lv + "|" + a.tag;
      const o =
        m[k] ||
        (m[k] = { lv: a.lv, tag: a.tag, label: "", total: 0, wrong: 0 });
      o.total++;
      if (!a.ok) o.wrong++;
      const l = D.level(a.lv);
      o.label = l && l.tags[a.tag] ? l.tags[a.tag].label : a.tag;
    });
    return Object.keys(m)
      .map((k) => m[k])
      .sort((a, b) => b.wrong - a.wrong || b.total - a.total || D.noOf(a.lv) - D.noOf(b.lv));
  }
  function errorLines(lvId, allSpots) {
    const spots = (allSpots || weakSpots()).filter((s) => s.lv === lvId);
    const bad = spots
      .filter((s) => s.wrong > 0)
      .map((s) => s.label + "：" + s.total + " 次里错 " + s.wrong + " 次");
    const clean = spots
      .filter((s) => s.wrong === 0)
      .map((s) => s.label.replace(/[（(].*$/, ""));
    return { bad, clean };
  }
  function levelOverview(pre) {
    pre = pre || {};
    const p = pre.p || getProgress(),
      sched = pre.sched || load(KEYS.schedule, {}),
      log = pre.log || load(KEYS.log, []);
    return D.ORDER.map((id) => D.level(id)).map((l) => {
      if (!l.ready)
        return {
          id: l.id,
          no: D.noOf(l.id),
          title: l.title,
          stage: l.stage,
          ready: false,
          status: "none",
          statusText: STATUS_TEXT.none,
        };
      const st = p.levels[l.id];
      let last = null;
      log.forEach((e) => e.lv === l.id && e.full && e.total && (last = e));
      const nc = sched[l.id] ? nextPending(sched[l.id]) : null;
      return {
        id: l.id,
        no: D.noOf(l.id),
        title: l.title,
        stage: l.stage,
        ready: true,
        status: st.st,
        statusText: STATUS_TEXT[st.st],
        setNo: Math.min(st.set, l.sets.length - 1) + 1,
        setTotal: l.sets.length,
        setType: setTypeOf(l, st),
        passDate: st.passDate,
        via: st.via,
        lastResult: last
          ? last.setType +
            "：" +
            last.score +
            "/" +
            last.total +
            (last.pass ? "（过）" : "（没过）")
          : null,
        nextCheck: nc ? { day: nc.day, due: nc.due } : null,
        splitHint: longRun(l.id, log),
      };
    });
  }
  // 只读：某关最近几套的实际用时（分钟，旧→新；没记到用时的跳过）
  function levelMins(lvId, n, preLog) {
    return (preLog || load(KEYS.log, []))
      .filter(
        (e) =>
          e.lv === lvId &&
          e.full &&
          e.mins !== null &&
          (e.kind === "learn" || e.kind === "remedial" || e.kind === "pass"),
      )
      .slice(-(n || 3))
      .map((e) => e.mins);
  }
  // 只读：最近 days 天（含今天）全部关合计的错在哪，错得多的在前；只列错过的
  function recentErrors(today, days, preAns) {
    const from = addDays(iso(today), -((days || 21) - 1)),
      m = {};
    (preAns || load(KEYS.answers, [])).forEach((a) => {
      if (a.ok || a.d < from || a.d > iso(today)) return;
      const k = a.lv + "|" + a.tag;
      const l = D.level(a.lv);
      const o =
        m[k] ||
        (m[k] = {
          lv: a.lv,
          tag: a.tag,
          label: l && l.tags[a.tag] ? l.tags[a.tag].label : a.tag,
          wrong: 0,
        });
      o.wrong++;
    });
    return Object.keys(m)
      .map((k) => m[k])
      .sort((a, b) => b.wrong - a.wrong || D.noOf(a.lv) - D.noOf(b.lv));
  }
  // 家长面板一次要的全部汇总：progress / schedule / log / answers 各只读、只解析一遍，再分头算（以前每关各读一遍答题记录，共 7 遍）
  function masterySnapshot(today, days) {
    const log = load(KEYS.log, []),
      ans = load(KEYS.answers, []),
      ov = levelOverview({ p: getProgress(), sched: load(KEYS.schedule, {}), log });
    const spots = weakSpots(ans);
    const lines = {},
      mins = {};
    ov.forEach((o) => {
      if (!o.ready) return;
      lines[o.id] = errorLines(o.id, spots);
      mins[o.id] = levelMins(o.id, 3, log);
    });
    return { ov, lines, mins, errors: recentErrors(today, days || 21, ans) };
  }
  const splitFlags = () => levelOverview().filter((o) => o.splitHint);
  function reportText(today) {
    today = iso(today);
    const ov = levelOverview().filter((o) => o.ready);
    const spots = weakSpots();
    const L = ["【语法】截至 " + today];
    ov.forEach((o) => {
      let line = "第 " + o.no + " 关 " + o.title + "：" + o.statusText;
      if (o.status === "learning" || o.status === "none")
        line +=
          "（第 " + o.setNo + "/" + o.setTotal + " 套 " + o.setType + "）";
      if (o.lastResult) line += "，最近 " + o.lastResult;
      if (o.passDate)
        line +=
          "，" + (o.via === "placement" ? "摸底" : "") + "过关 " + o.passDate;
      if (o.nextCheck)
        line +=
          "，下次抽查 " + o.nextCheck.due + "（第 " + o.nextCheck.day + " 天）";
      L.push(line);
      const e = errorLines(o.id, spots);
      if (e.bad.length)
        L.push(
          "　错在哪：" +
            e.bad.join("；") +
            (e.clean.length ? "；没错过：" + e.clean.join("、") : ""),
        );
      if (o.splitHint)
        L.push(
          "　⚠ 这一关连续 " +
            R.LONG_RUN +
            " 套都超过 " +
            R.LONG_MINUTES +
            " 分钟，该再切开",
        );
    });
    const mins = load(KEYS.log, [])
      .filter((e) => e.full && e.mins !== null)
      .slice(-5);
    if (mins.length)
      L.push("最近几套用时（分钟）：" + mins.map((e) => e.mins).join("、"));
    return L.join("\n");
  }

  G.Grammar = {
    KEYS,
    STATUS_TEXT,
    startToday,
    todayStatus,
    masterySnapshot,
    buildSession,
    completeSession,
    check,
    nextPreview,
    placementCards,
    applyPlacement,
    progress: getProgress,
    currentLevel,
    levelOverview,
    weakSpots,
    errorLines,
    longRun,
    levelMins,
    recentErrors,
    splitFlags,
    reportText,
    resetAll,
    addDays,
  };
  if (typeof module !== "undefined" && module.exports)
    module.exports = G.Grammar;
})(typeof window !== "undefined" ? window : globalThis);
