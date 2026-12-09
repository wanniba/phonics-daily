/* grammar-scenes.js —— 「语法」模块的场景小插画（内联 SVG，方案甲）
 * 负责：把 grammar-data.js 里 SCENES 的每个场景标识画成一张 viewBox 0 0 320 200 的 SVG 字符串。
 * 不负责：场景清单本身（在 grammar-data.js）、卡片布局与显示（grammar.js / 界面）、题目内容。
 *
 * ==== 接口 ====
 * window.GrammarScenes = { svg(id) → SVG 字符串（未知标识返回 ""）, has(id), ids() }；node 下 module.exports 同。
 * 颜色一律 var(--令牌, 备用色)：在 App 里取现有令牌（和猫头鹰同色系），单独打开 / node 里用备用色。
 * 没有 id 属性、没有外部资源，所以同一页放几十张也不会 id 冲突。
 *
 * ==== 画法约定（判对错靠它，改图前先读）====
 * 近：东西大、在孩子脚边、孩子的手落在它旁边（this / these / here）。
 * 远：东西小、在远处地平线上、孩子手臂向前伸直指过去（that / those / there）。
 * on / in / under：东西与容器的遮挡关系各不相同——
 *   on = 东西整个在容器上面，容器盖着；in = 容器开口、东西下半截被前壁挡住；
 *   under = 容器被垫高，东西整个在下面的空当里。
 * 单数画 1 个，复数画 3 个（cats-three 恰好 3，boxes-two 恰好 2）；第 21 关数数图：balls-four 4、dogs-three 3、birds-two 2。
 *
 * ==== 区域 ====
 * 令牌与绘图小函数 → 零件（kid / cat / dog / bird / tree / pen / book / bag / box / ball / bed / desk / car / egg / bus …）
 * → 场景表（标识 → [中文说明, 画法]）→ 导出
 */
(function (G) {
  "use strict";

  // ==== 令牌（和 style.css / design-v2 同名同值；括号里是 App 外的备用色）====
  const TOK = {
    bg: ["--bg", "#fff7e6"],
    card: ["--card", "#ffffff"],
    sunken: ["--sunken", "#f4f0e6"],
    line: ["--line", "#f0e3c8"],
    ink: ["--ink", "#2b2b3a"],
    edge: ["--edge", "#7c7690"],
    doneBg: ["--done-bg", "#d9f7e5"],
    doneLine: ["--done-line", "#2fbf71"],
    gold: ["--gold", "#f2c500"],
    goldBg: ["--gold-bg", "#fff3b0"],
    goldInk: ["--gold-ink", "#6b4e00"],
    phon: ["--c-phon", "#2563c9"],
    read: ["--c-read", "#b45f06"],
    say: ["--c-say", "#d6336c"],
    write: ["--c-write", "#9333ea"],
    gram: ["--c-gram", "#0b7b7f"],
    wing: ["--owl-wing", "#8a5a33"],
    body: ["--owl-body", "#a9794a"],
    belly: ["--owl-belly", "#f3dcb4"],
  };
  const v = (k) => "var(" + TOK[k][0] + "," + TOK[k][1] + ")";

  // ==== 绘图小函数（所有形状都用 style 写颜色，才能吃到 var()）====
  // o = { s: 描边色, w: 描边宽, op: 不透明度, dash: 虚线 }
  function st(f, o) {
    o = o || {};
    let s = "fill:" + (f ? v(f) : "none") + ";";
    if (o.s)
      s +=
        "stroke:" +
        v(o.s) +
        ";stroke-width:" +
        (o.w || 3) +
        ";stroke-linecap:round;stroke-linejoin:round;";
    if (o.dash) s += "stroke-dasharray:" + o.dash + ";";
    if (o.op != null) s += "opacity:" + o.op + ";";
    return ' style="' + s + '"';
  }
  const R = (x, y, w, h, f, o, rx) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '"' +
    (rx ? ' rx="' + rx + '"' : "") +
    st(f, o) +
    "/>";
  const C = (cx, cy, r, f, o) =>
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"' + st(f, o) + "/>";
  const E = (cx, cy, rx, ry, f, o) =>
    '<ellipse cx="' +
    cx +
    '" cy="' +
    cy +
    '" rx="' +
    rx +
    '" ry="' +
    ry +
    '"' +
    st(f, o) +
    "/>";
  const P = (d, f, o) => '<path d="' + d + '"' + st(f, o) + "/>";
  // 把一个零件（原点在它脚下正中）摆到 (x,y)，缩放 s，可选旋转 rot
  const at = (x, y, s, inner, rot) =>
    '<g transform="translate(' +
    x +
    " " +
    y +
    ")" +
    (rot ? " rotate(" + rot + ")" : "") +
    (s !== 1 ? " scale(" + s + ")" : "") +
    '">' +
    inner +
    "</g>";

  // ==== 零件（原点 = 脚下正中，向上为负；near 大小为 1）====
  // kid：armR / armL 取 "down"（手落在脚边东西旁）、"point"（向前伸直指远处）、"scratch"（挠头，仅 armR）
  function kid(armR, armL) {
    const arm = (side, mode) => {
      const m = side; // 1 = 右、-1 = 左
      let d, hx, hy;
      if (mode === "down")
        ((d = "M" + 14 * m + " -72L" + 34 * m + " -42L" + 48 * m + " -16"),
          (hx = 48 * m),
          (hy = -14));
      else if (mode === "point")
        ((d = "M" + 14 * m + " -72L" + 72 * m + " -78"),
          (hx = 74 * m),
          (hy = -78));
      else ((d = "M14 -72L32 -96L12 -112"), (hx = 12), (hy = -112)); // scratch
      return P(d, null, { s: "belly", w: 8 }) + C(hx, hy, 5.5, "belly");
    };
    return (
      P("M-8 -34v34M8 -34v34", null, { s: "ink", w: 7 }) +
      R(-17, -80, 34, 50, "phon", null, 12) +
      (armR ? arm(1, armR) : "") +
      (armL ? arm(-1, armL) : "") +
      C(0, -96, 16, "belly") +
      P("M-16 -98a16 16 0 0 1 32 0q-16-10-32 0z", "ink") +
      C(-5, -95, 2, "ink") +
      C(6, -95, 2, "ink") +
      P("M-4 -88q4 3 8 0", null, { s: "ink", w: 2 })
    );
  }
  function cat(noTail) {
    return (
      (noTail ? "" : P("M-20 -16q-18 -6 -12 -24", null, { s: "body", w: 7 })) +
      E(0, -16, 22, 14, "body") +
      P("M-12 -6v6M12 -6v6", null, { s: "wing", w: 6 }) +
      C(23, -30, 12, "body") +
      P("M14 -38l2 -12 8 8zM32 -40l-1 -11 -8 8z", "body") +
      C(19, -31, 2, "ink") +
      C(28, -31, 2, "ink") +
      P("M23 -26l-2 2h4z", "say")
    );
  }
  // 狗：金黄 + 垂耳 + 长鼻子，和猫（棕色尖耳）一眼分得开
  function dog(noTail) {
    return (
      (noTail ? "" : P("M-24 -22q-14 -10 -8 -26", null, { s: "gold", w: 7 })) +
      E(0, -18, 24, 14, "gold") +
      P("M-12 -8v8M12 -8v8", null, { s: "wing", w: 6 }) +
      C(25, -32, 12, "gold") +
      E(36, -28, 8, 6, "belly") +
      P("M18 -41q-13 4 -7 20q9 -2 10 -14z", "wing") +
      C(27, -35, 2, "ink") +
      C(41, -30, 2.6, "ink")
    );
  }
  function bird() {
    return (
      P("M-12 -14l-9 -5M-12 -10l-10 1", null, { s: "phon", w: 3 }) +
      E(0, -12, 13, 10, "phon") +
      C(10, -21, 7, "phon") +
      P("M16 -22l8 2.5-8 3z", "gold") +
      C(11.5, -23, 1.8, "card") +
      P("M-7 -12q6 -8 13 0q-7 5 -13 0z", "card", { op: 0.85 }) +
      P("M-2 -2v2M3 -2v2", null, { s: "goldInk", w: 2 })
    );
  }
  function tree() {
    return (
      R(-8, -60, 16, 60, "wing", null, 4) +
      C(0, -86, 38, "doneLine") +
      C(-26, -70, 24, "doneLine") +
      C(26, -70, 24, "doneLine")
    );
  }
  // 笔：横躺，原点在笔身中心
  function pen(col) {
    return (
      R(-30, -4, 46, 8, col, { s: "ink", w: 1.5 }, 2) +
      R(-30, -4, 11, 8, "ink", null, 2) +
      P("M16 -4L31 0L16 4z", "belly", { s: "ink", w: 1.5 }) +
      P("M27 -1.2L31 0L27 1.2z", "ink")
    );
  }
  // 竖着的笔（放进包里用），原点在笔尖向下的底端，笔尖朝上
  function penUp(col) {
    return (
      R(-4, -46, 8, 38, col, { s: "ink", w: 1.5 }, 2) +
      R(-4, -12, 8, 10, "ink", null, 2) +
      P("M-4 -46L0 -60L4 -46z", "belly", { s: "ink", w: 1.5 })
    );
  }
  // 书：立着，封面朝前
  function book(col) {
    return (
      R(-22, -58, 44, 58, col, null, 4) +
      R(-22, -58, 8, 58, "ink", { op: 0.25 }, 3) +
      R(22, -55, 4, 52, "card", { s: "edge", w: 1.5 }) +
      R(-6, -44, 22, 6, "card", null, 2) +
      R(-6, -32, 15, 4, "card", null, 2)
    );
  }
  function shelf() {
    let bs = "";
    const cols = ["phon", "say", "write", "read"];
    [-38, -4].forEach((by, r) => {
      cols.forEach(
        (c, i) =>
          (bs += at(-30 + i * 20, by, 0.5, book(cols[(i + r * 2) % 4]))),
      );
    });
    return (
      R(-44, -72, 88, 72, "wing", null, 4) +
      R(-40, -68, 80, 64, "sunken") +
      bs +
      R(-40, -38, 80, 4, "wing")
    );
  }
  // 包：open = 开口（里面能放东西），否则是盖上的
  function bagBack() {
    return E(0, -52, 21, 7, "ink");
  }
  function bagFront(col, open) {
    return (
      R(-22, -52, 44, 52, col, null, open ? 6 : 12) +
      R(-13, -26, 26, 16, "card", { op: 0.9 }, 5) +
      (open
        ? ""
        : R(-22, -52, 44, 20, col, { s: "ink", w: 1.5 }, 10) +
          C(0, -32, 3.2, "gold") +
          P("M-10 -52q10 -18 20 0", null, { s: "ink", w: 5 }))
    );
  }
  function bag(col) {
    return bagFront(col, false);
  }
  // 盒子：closed = 盖着的；开口盒子分成 后（里面的黑洞）和 前（前壁 + 口沿），中间夹住里面的东西
  function boxClosed(w, h) {
    return (
      R(-w / 2, -h, w, h, "goldBg", { s: "goldInk", w: 4 }, 4) +
      R(-w / 2, -h, w, 10, "gold", { s: "goldInk", w: 3 }, 3) +
      R(-7, -h, 14, h, "goldInk", { op: 0.18 })
    );
  }
  function boxBack(w, h) {
    return E(0, -h, w / 2, 10, "goldInk");
  }
  function boxFront(w, h) {
    return (
      R(-w / 2, -h, w, h, "goldBg", { s: "goldInk", w: 4 }, 4) +
      R(-7, -h + 1, 14, h - 1, "goldInk", { op: 0.18 }) +
      P("M" + -w / 2 + " " + -h + "h" + w, null, { s: "goldInk", w: 5 })
    );
  }
  function ball(col, r) {
    r = r || 20;
    return (
      C(0, -r, r, col) +
      P(
        "M" +
          -r * 0.68 +
          " " +
          -r * 1.2 +
          "Q" +
          -r * 0.55 +
          " " +
          -r * 1.62 +
          " " +
          -r * 0.1 +
          " " +
          -r * 1.72,
        null,
        { s: "card", w: r * 0.16 },
      )
    );
  }
  // 床：宽 ±64，床板离地 44（猫能钻进去），床头 / 床尾落地
  function bed() {
    return (
      R(-76, -108, 12, 108, "wing", null, 4) +
      R(64, -66, 10, 66, "wing", null, 4) +
      R(-64, -52, 128, 8, "wing") +
      R(-64, -72, 128, 20, "card", { s: "edge", w: 2 }, 6) +
      R(-14, -78, 78, 26, "gram", null, 6) +
      E(-44, -78, 17, 8, "card", { s: "edge", w: 2 })
    );
  }
  // 桌：桌面厚 10，离地 54（包 / 笔能放到桌下），原点在桌脚正中
  function desk() {
    return (
      R(-70, -64, 140, 10, "body", null, 3) +
      R(-64, -54, 9, 54, "wing", null, 2) +
      R(55, -54, 9, 54, "wing", null, 2)
    );
  }
  function car() {
    return (
      R(-34, -20, 68, 16, "say", null, 6) +
      P("M-18 -20l8 -16h22l10 16z", "say") +
      P("M-12 -22l6 -11h8v11zM4 -22v-11h6l8 11z", "card") +
      C(-18, -6, 8, "ink") +
      C(18, -6, 8, "ink") +
      C(-18, -6, 3, "edge") +
      C(18, -6, 3, "edge")
    );
  }
  function egg() {
    return (
      P(
        "M0 -68C26 -68 36 -34 30 -14C26 -2 12 0 0 0C-12 0 -26 -2 -30 -14C-36 -34 -26 -68 0 -68z",
        "belly",
        { s: "wing", w: 3 },
      ) + P("M-17 -46q4 -12 14 -16", null, { s: "card", w: 5 })
    );
  }
  function bus() {
    let wins = "";
    for (let i = 0; i < 4; i++)
      wins += R(-78 + i * 30, -62, 24, 22, "card", { s: "ink", w: 2 }, 4);
    return (
      R(-92, -74, 184, 58, "gold", { s: "goldInk", w: 3 }, 14) +
      R(-92, -34, 184, 6, "phon") +
      wins +
      R(46, -62, 30, 46, "card", { s: "ink", w: 2 }, 4) +
      C(-54, -14, 14, "ink") +
      C(54, -14, 14, "ink") +
      C(-54, -14, 5, "edge") +
      C(54, -14, 5, "edge")
    );
  }

  // ==== 场景底（天 + 地，地平线在 y=128）====
  const HORIZON = 128;
  const NEAR_Y = 182; // 近处东西脚下
  const FAR_Y = 138; // 远处东西脚下（贴着地平线）
  const KID = { x: 60, y: 182, s: 0.95 };
  const frame = (label, inner) =>
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" role="img" aria-label="' +
    label +
    '">' +
    R(0, 0, 320, 200, "bg") +
    R(-4, HORIZON, 328, 80, "doneBg", { s: "doneLine", w: 4 }) +
    inner +
    "</svg>";
  const shadow = (x, y, rx) => E(x, y, rx, 5, "doneLine", { op: 0.4 });
  const kidAt = (x, armR, armL) => at(x, KID.y, KID.s, kid(armR, armL));
  const farTree = (x) => at(x, FAR_Y, 0.5, tree());

  // 近 / 远的通用写法
  // 近：孩子手落在脚边，东西大
  const nearScene = (items) => kidAt(KID.x, "down") + items;
  // 远：孩子伸直手指向前方，东西小在地平线上
  const farScene = (items, noTree) =>
    (noTree ? "" : farTree(290)) + kidAt(KID.x, "point") + items;
  const row3 = (fn, xs, y, s) => xs.map((x) => at(x, y, s, fn())).join("");

  // ==== 场景表：标识 → [中文说明, 画法]（标识清单以 grammar-data.js 的 SCENES 为准，test-grammar-scenes.js 会核对）====
  const SCENES = {
    // —— 第 2 关
    "cat-big": [
      "一只大猫",
      () => shadow(160, 178, 100) + at(160, 178, 2.5, cat()),
    ],
    "ball-blue": [
      "一个蓝色的球",
      () => shadow(160, 176, 40) + at(160, 176, 3.1, ball("phon")),
    ],
    // —— 第 3 关（数量）
    "cats-three": [
      "三只猫",
      () =>
        [70, 160, 250]
          .map((x) => shadow(x, 176, 38) + at(x, 176, 1.1, cat()))
          .join(""),
    ],
    "boxes-two": [
      "两个盒子",
      () =>
        [100, 220]
          .map((x) => shadow(x, 176, 56) + at(x, 176, 1, boxClosed(90, 80)))
          .join(""),
    ],
    "egg-one": [
      "一个鸡蛋",
      () => shadow(160, 178, 54) + at(160, 178, 2.2, egg()),
    ],
    "bus-one": [
      "一辆公共汽车",
      () => shadow(160, 180, 110) + at(160, 180, 1.4, bus()),
    ],
    // —— 第 4 关（近 / 远 / 单数 / 复数）
    "pen-near": [
      "孩子手边一支笔",
      () => nearScene(at(158, 176, 1.5, pen("say"), -4)),
    ],
    "pens-near": [
      "孩子手边几支笔",
      () =>
        nearScene(
          at(172, 160, 1.3, pen("say"), -4) +
            at(176, 174, 1.3, pen("phon"), 2) +
            at(172, 188, 1.3, pen("write"), -3),
        ),
    ],
    "bird-far": [
      "远处树上一只鸟",
      () =>
        kidAt(KID.x, "point") +
        at(258, FAR_Y, 1, tree()) +
        at(258, 36, 0.7, bird()),
    ],
    "birds-far": [
      "远处树上几只鸟",
      () =>
        kidAt(KID.x, "point") +
        at(258, FAR_Y, 1, tree()) +
        at(240, 44, 0.62, bird()) +
        at(264, 34, 0.62, bird()) +
        at(284, 52, 0.62, bird()),
    ],
    "birds-near": [
      "孩子手边（笼子里）几只鸟",
      () => {
        // 笼子：底座 + 三只鸟 + 竖条 + 圆顶
        const bars = [-36, -18, 0, 18, 36]
          .map((x) => P("M" + x + " -8V-62", null, { s: "ink", w: 2 }))
          .join("");
        const cage =
          R(-44, -8, 88, 8, "wing", null, 3) +
          at(-27, -8, 0.8, bird()) +
          at(0, -8, 0.8, bird()) +
          at(27, -8, 0.8, bird()) +
          bars +
          P("M-44 -62q44 -34 88 0", null, { s: "ink", w: 2.5 }) +
          P("M-44 -8V-62M44 -8V-62", null, { s: "ink", w: 2.5 });
        return nearScene(at(196, NEAR_Y, 1.5, cage));
      },
    ],
    "cat-near": ["猫在孩子脚边", () => nearScene(at(152, NEAR_Y, 1.3, cat()))],
    "cat-far": [
      "猫在远处，孩子伸手指",
      () => farScene(at(220, FAR_Y, 0.48, cat())),
    ],
    "cats-far": [
      "远处几只猫",
      () => farScene(row3(cat, [172, 212, 252], FAR_Y, 0.48)),
    ],
    "cats-near": [
      "脚边几只猫",
      () => nearScene(row3(cat, [128, 196, 264], NEAR_Y, 0.8)),
    ],
    "bag-near": [
      "包在孩子脚边",
      () => nearScene(at(146, NEAR_Y, 1.35, bag("write"))),
    ],
    "bag-far": [
      "包在远处，孩子伸手指",
      () => farScene(at(220, FAR_Y, 0.5, bag("write"))),
    ],
    "bags-far": [
      "远处几个包",
      () => farScene(row3(() => bag("write"), [172, 212, 252], FAR_Y, 0.5)),
    ],
    "book-near": [
      "孩子手边一本书",
      () => nearScene(at(150, NEAR_Y, 1.3, book("say"))),
    ],
    "books-near": [
      "孩子手边几本书",
      () =>
        nearScene(
          at(130, NEAR_Y, 1, book("say")) +
            at(176, NEAR_Y, 1, book("phon")) +
            at(222, NEAR_Y, 1, book("write")),
        ),
    ],
    "books-far": [
      "远处书架上几本书",
      () => farScene(at(240, FAR_Y, 0.8, shelf()), true),
    ],
    "car-far": ["远处一辆小汽车", () => farScene(at(220, FAR_Y, 0.62, car()))],
    "ball-near": [
      "球在孩子脚边",
      () =>
        nearScene(shadow(152, NEAR_Y, 26) + at(152, NEAR_Y, 1.3, ball("say"))),
    ],
    "balls-near": [
      "脚边几个球",
      () =>
        nearScene(
          [130, 176, 222]
            .map((x) => shadow(x, NEAR_Y, 20) + at(x, NEAR_Y, 1, ball("say")))
            .join(""),
        ),
    ],
    "dog-far": [
      "狗在远处，孩子伸手指",
      () => farScene(at(220, FAR_Y, 0.48, dog())),
    ],
    "dogs-near": [
      "脚边几只狗",
      () => nearScene(row3(dog, [128, 196, 264], NEAR_Y, 0.8)),
    ],
    "dogs-far": [
      "远处几只狗",
      () => farScene(row3(dog, [172, 212, 252], FAR_Y, 0.48)),
    ],
    // 两只手：左手落在脚边的东西旁，右手伸直指远处
    "dog-near-cat-far": [
      "近处一只狗、远处一只猫",
      () =>
        farTree(292) +
        at(170, KID.y, KID.s, kid("point", "down")) +
        at(70, NEAR_Y, 1.15, dog()) +
        at(246, FAR_Y, 0.48, cat()),
    ],
    "pens-near-books-far": [
      "近处几支笔、远处几本书",
      () =>
        at(250, FAR_Y, 0.7, shelf()) +
        at(170, KID.y, KID.s, kid("point", "down")) +
        at(66, 160, 1.1, pen("say"), -4) +
        at(70, 174, 1.1, pen("phon"), 2) +
        at(66, 188, 1.1, pen("write"), -3),
    ],
    // —— 第 5 关（近 / 远 / 找不到 / 在…里、上、下）
    "ball-far": [
      "球在远处，孩子伸手指",
      () => farScene(at(220, FAR_Y, 0.5, ball("say"))),
    ],
    "book-far": [
      "书在远处，孩子伸手指",
      () => farScene(at(220, FAR_Y, 0.5, book("say"))),
    ],
    "cat-gone": [
      "猫不见了，孩子挠头",
      () =>
        farTree(290) +
        at(
          215,
          166,
          1,
          E(0, 0, 30, 13, null, { s: "edge", w: 4, dash: "4 8" }),
        ) +
        at(110, KID.y, KID.s, kid("scratch")) +
        P("M150 70l-12 14l22 -6z", "card", { s: "gram", w: 3 }) +
        R(150, 22, 64, 52, "card", { s: "gram", w: 4 }, 14) +
        P("M177 40a8 8 0 1 1 11 7c-3 2-3 4-3 8M185 63v.1", null, {
          s: "gram",
          w: 5,
        }) +
        "",
    ],
    "ball-in-box": [
      "球在盒子里",
      () =>
        shadow(160, 182, 70) +
        at(
          160,
          182,
          1.3,
          boxBack(90, 56) + at(0, -46, 1, ball("say", 19)) + boxFront(90, 56),
        ),
    ],
    "ball-on-box": [
      "球在盒子上面",
      () =>
        shadow(160, 182, 70) +
        at(160, 182, 1.3, boxClosed(90, 56) + at(0, -56, 1, ball("say", 19))),
    ],
    // 盒子垫高在两块木块上，球整个在下面的空当里
    "ball-under-box": [
      "球在盒子下面",
      () => {
        const blocks =
          R(-44, -34, 16, 34, "wing", null, 3) +
          R(28, -34, 16, 34, "wing", null, 3);
        return (
          shadow(160, 180, 60) +
          at(
            160,
            180,
            1,
            blocks +
              at(0, -34, 1, boxClosed(100, 54)) +
              at(0, 0, 1, ball("say", 15)),
          )
        );
      },
    ],
    "cat-on-bed": [
      "猫在床上",
      () =>
        shadow(160, 180, 78) +
        at(160, 180, 1, bed()) +
        at(176, 180 - 72, 0.85, cat()),
    ],
    "cat-under-bed": [
      "猫在床下面",
      () =>
        shadow(160, 180, 78) +
        at(160, 180, 1, bed()) +
        at(150, 178, 0.8, cat()),
    ],
    "cat-in-box": [
      "猫在盒子里",
      () =>
        shadow(160, 180, 60) +
        at(
          160,
          180,
          1,
          boxBack(100, 70) + at(-16, -42, 1.15, cat(true)) + boxFront(100, 70),
        ),
    ],
    "dog-in-box": [
      "狗在盒子里",
      () =>
        shadow(160, 180, 60) +
        at(
          160,
          180,
          1,
          boxBack(100, 70) + at(-28, -44, 1.15, dog(true)) + boxFront(100, 70),
        ),
    ],
    "pen-in-bag": [
      "笔在包里",
      () =>
        shadow(160, 180, 56) +
        at(
          160,
          180,
          1.5,
          bagBack() + at(2, -34, 1, penUp("say")) + bagFront("write", true),
        ),
    ],
    "pen-under-desk": [
      "笔在桌子下面",
      () =>
        shadow(160, 180, 90) +
        at(160, 180, 1.1, desk()) +
        at(160, 172, 1.4, pen("say"), -3),
    ],
    "bag-on-desk": [
      "包在桌子上",
      () =>
        shadow(160, 180, 90) +
        at(160, 180, 1.1, desk() + at(0, -64, 0.95, bag("write"))),
    ],
    "bag-under-desk": [
      "包在桌子下面",
      () =>
        shadow(160, 180, 90) +
        at(160, 180, 1.1, desk() + at(0, 0, 0.9, bag("write"))),
    ],
    "book-on-desk": [
      "书在桌子上",
      () =>
        shadow(160, 180, 90) +
        at(160, 180, 1.1, desk() + at(0, -64, 0.8, book("say"))),
    ],
  };

  // —— 第 20 关（方位：next to / behind / in front of / between）
  // 画法：next to = 同一条地线、并排、不遮挡；behind = 东西在盒子后面（脚线更高、被盒子遮住一半，从旁边露出来）；
  // in front of = 东西在盒子前面（脚线更低、更大、盖住盒子下半截）；between = 左右各一个盒子、东西在正中间。
  const boxAt = (x, y, s, w, h) =>
    shadow(x, y + 2, (w * s) / 2 + 6) + at(x, y, s, boxClosed(w, h));
  const NEXT_BOX = (obj) => boxAt(100, 182, 1.3, 90, 56) + obj;
  const BEHIND_BOX = (obj) => obj + boxAt(150, 184, 1.3, 100, 50);
  const FRONT_BOX = (obj) => boxAt(160, 150, 1.1, 90, 56) + obj;
  const BETWEEN_BOX = (obj) =>
    boxAt(62, 182, 1, 90, 70) + boxAt(258, 182, 1, 90, 70) + obj;
  Object.assign(SCENES, {
    "ball-next-to-box": [
      "球在盒子旁边",
      () => NEXT_BOX(shadow(240, 182, 28) + at(240, 182, 1.3, ball("say", 19))),
    ],
    "ball-behind-box": [
      "球在盒子后面",
      () => BEHIND_BOX(at(200, 164, 1.6, ball("say", 19))),
    ],
    "ball-in-front-of-box": [
      "球在盒子前面",
      () =>
        FRONT_BOX(shadow(165, 192, 34) + at(165, 192, 1.5, ball("say", 19))),
    ],
    "ball-between-boxes": [
      "球在两个盒子中间",
      () =>
        BETWEEN_BOX(shadow(160, 182, 28) + at(160, 182, 1.4, ball("say", 19))),
    ],
    "cat-next-to-box": [
      "猫在盒子旁边",
      () => NEXT_BOX(shadow(232, 182, 44) + at(232, 182, 1.5, cat())),
    ],
    "cat-behind-box": [
      "猫在盒子后面",
      () => BEHIND_BOX(at(215, 164, 1.6, cat())),
    ],
    "cat-in-front-of-box": [
      "猫在盒子前面",
      () => FRONT_BOX(shadow(150, 192, 52) + at(150, 192, 1.6, cat())),
    ],
    "cat-between-boxes": [
      "猫在两个盒子中间",
      () => BETWEEN_BOX(shadow(145, 182, 46) + at(145, 182, 1.4, cat())),
    ],
    "dog-next-to-box": [
      "狗在盒子旁边",
      () => NEXT_BOX(shadow(232, 182, 48) + at(232, 182, 1.4, dog())),
    ],
    "dog-in-front-of-box": [
      "狗在盒子前面",
      () => FRONT_BOX(shadow(150, 192, 54) + at(150, 192, 1.5, dog())),
    ],
  });

  // —— 第 21 关（How many 数数）：每张图恰好画 N 个，数量一眼数得清（球 4、狗 3、鸟 2）
  Object.assign(SCENES, {
    "balls-four": [
      "四个球",
      () =>
        [48, 125, 202, 279]
          .map((x) => shadow(x, 176, 28) + at(x, 176, 1.3, ball("say", 19)))
          .join(""),
    ],
    "dogs-three": [
      "三只狗",
      () =>
        [70, 160, 250]
          .map((x) => shadow(x, 176, 40) + at(x, 176, 1.1, dog()))
          .join(""),
    ],
    "birds-two": [
      "两只鸟",
      () =>
        [100, 220]
          .map((x) => shadow(x, 176, 34) + at(x, 176, 2.4, bird()))
          .join(""),
    ],
  });

  // —— 第 22 关（样子：大 / 小 / 颜色）
  // 画法：大 = 东西占满画面（和 cat-big 同比例）；小 = 同一种东西缩到约 1/2.5、孤零零放在地面上；颜色整个球涂同一种令牌色。
  Object.assign(SCENES, {
    "dog-big": [
      "一只大狗",
      () => shadow(160, 178, 110) + at(160, 178, 2.3, dog()),
    ],
    "dog-small": [
      "一只小狗",
      () => shadow(160, 178, 30) + at(160, 178, 0.9, dog()),
    ],
    "cat-small": [
      "一只小猫",
      () => shadow(160, 178, 28) + at(160, 178, 0.9, cat()),
    ],
    "ball-small": [
      "一个小小的蓝色的球",
      () => shadow(160, 178, 12) + at(160, 177, 0.8, ball("phon")),
    ],
    "ball-green": [
      "一个绿色的球",
      () => shadow(160, 176, 40) + at(160, 176, 3.1, ball("doneLine")),
    ],
    "ball-yellow": [
      "一个黄色的球",
      () => shadow(160, 176, 40) + at(160, 176, 3.1, ball("gold")),
    ],
  });

  // —— 第 23 关（句子骨架①）：只新增「一个小孩」一张图（dog-small 沿用第 22 关的那张）
  // 画法：kid-one = 一个孩子站在正中、不指也不挠头。
  Object.assign(SCENES, {
    "kid-one": ["一个小孩站着，笑", () => shadow(160, 184, 46) + at(160, 184, 1.5, kid())],
  });

  G.GrammarScenes = {
    svg: (id) => (SCENES[id] ? frame(SCENES[id][0], SCENES[id][1]()) : ""),
    has: (id) => !!SCENES[id],
    ids: () => Object.keys(SCENES),
    label: (id) => (SCENES[id] ? SCENES[id][0] : ""),
  };
  if (typeof module !== "undefined" && module.exports)
    module.exports = G.GrammarScenes;
})(typeof window !== "undefined" ? window : globalThis);
