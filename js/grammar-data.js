/* grammar-data.js —— 「语法」模块的内容数据（唯一内容来源，内容依据 ../english/grammar-summary.md）
 * 负责：路线图（3 段 19 关；17～19 是后补的代词三关，显示顺序由 STAGES 定）、第 1 段 9 关的题库 / 例句卡 / 规则卡 / 错因标签表、摸底 18 题、场景标识清单、全局数值（RULES）。
 * 不负责：排课与判定（grammar.js）、界面（还没做）、存储（grammar.js）。第 2、3 段只登记 id 与标题（ready:false）。
 *
 * ==== 数据格式 ====
 * 关（level）：{ id, title, sub, stage, ready,
 *               tags: { 标签id: { label:"错在哪（家长面板里的话）", p:"答错时的「家长这样说」默认话" } },
 *               sets: ["认识","练熟","变一变",…,"混着练","过关"]   // 一关的套序，默认 5 套，内容多 6～7 套；最后一套永远是「过关」
 *               pools: { 套类型: [组号…] }                        // 这一类套从题库的哪几组（g）里抽题
 *               learn: { 套类型: [卡…] }                          // 「看例子找规律」那几张：认识 = 3 例句 + 1 规则，其余 2 张
 *               bank: [题…] }                                     // 题库，id 在文件末尾统一生成：L<关号>.<序号>
 * 套（set）类型：认识 / 练熟 / 变一变（有第二块新内容时再加「变一变2」）/ 混着练 / 过关；过关没过会插一套「补练」（grammar.js 管，不写在 sets 里）。
 * 卡（card）：
 *   学习卡  E(...) 例句卡 {t:"ex", en, mark, zh, scene, p}（mark = 要标色的词）   R(...) 规则卡 {t:"rule", title, body, memo, p}
 *   题卡    由题库里的题生成：二选一 c2 / 三选一 c3 / 排句子 ord / 问答配对 qa / 开口说 speak / 找句子 find
 * 题（bank 里的一项）：{ k:"c2|c3|ord|qa|speak|find", tag, g, q, a, w, scene, p }
 *   c2 / c3 / qa：q = 题干（___ 是空），a = 唯一正确答案，w = 干扰项（c2 一个，c3 两个，qa 两个）；界面里选项顺序由 grammar.js 洗牌
 *   ord：a = 完整正确句子（空格分词；标点跟在词后），界面里把词打乱让孩子排；q 固定「把词排成一句话」
 *   speak：q = 给孩子的指令，a = 示范句（说错那句时 App 念一遍），家长判；find：q = 指令（在读过的书里找），家长判
 *   tag = 错因标签（必须在该关 tags 里）；g = 组号（1 起，供 pools 选）；scene = 场景标识（必须在下面 SCENES 里）；
 *   p = 这一题的「家长这样说」，不写就用 tags[tag].p
 * 摸底 PLACEMENT：每关 3 题，格式同 c2 / c3，多一个 lv（关号）。id 形如 P<关号>.<序号>。
 *
 * ⚠️ 题 id 会存进孩子的答题记录：bank 里的题**只许往后追加，不许改顺序、不许中间删**；要废弃的题把 g 改成 0（不会再被抽到）。
 * ⚠️ 英文只用二年级常见词；每题只有一个正确答案，干扰项不能也说得通；第 5 关不出现 There is 句型（留到第 8 关）。
 *
 * ==== 场景标识 SCENES ====
 * 需要画面的卡（近 / 远 / 指着 / 找不到 / 在…上、里、下 / 数量）只写一个标识，画法由界面那边定。
 * 标识 = <东西>-<状态>。清单与「画什么」如下（grammar-data 测试会核对：用到的都在清单里，清单里的都被用到）。
 */
(function (G) {
  "use strict";

  const SCENES = {
    // —— 第 2 关
    "cat-big": "一只大猫",
    "ball-blue": "一个蓝色的球",
    // —— 第 3 关（数量）
    "cats-three": "三只猫",
    "boxes-two": "两个盒子",
    "egg-one": "一个鸡蛋",
    "bus-one": "一辆公共汽车",
    // —— 第 4 关（近 / 远 / 单数 / 复数）
    "pen-near": "孩子手边一支笔",
    "pens-near": "孩子手边几支笔",
    "bird-far": "远处树上一只鸟",
    "birds-far": "远处树上几只鸟",
    "birds-near": "孩子手边（笼子里）几只鸟",
    "cat-near": "猫在孩子脚边",
    "cat-far": "猫在远处，孩子伸手指",
    "cats-far": "远处几只猫",
    "cats-near": "脚边几只猫",
    "bag-near": "包在孩子脚边",
    "bag-far": "包在远处，孩子伸手指",
    "bags-far": "远处几个包",
    "book-near": "孩子手边一本书",
    "books-near": "孩子手边几本书",
    "books-far": "远处书架上几本书",
    "car-far": "远处一辆小汽车",
    "ball-near": "球在孩子脚边",
    "balls-near": "脚边几个球",
    "dog-far": "狗在远处，孩子伸手指",
    "dogs-near": "脚边几只狗",
    "dogs-far": "远处几只狗",
    "dog-near-cat-far": "近处一只狗、远处一只猫",
    "pens-near-books-far": "近处几支笔、远处几本书",
    // —— 第 5 关（近 / 远 / 找不到 / 在…里、上、下）
    "ball-far": "球在远处，孩子伸手指",
    "book-far": "书在远处，孩子伸手指",
    "cat-gone": "猫不见了，孩子挠头",
    "ball-in-box": "球在盒子里",
    "ball-on-box": "球在盒子上面",
    "ball-under-box": "球在盒子下面",
    "cat-on-bed": "猫在床上",
    "cat-under-bed": "猫在床下面",
    "cat-in-box": "猫在盒子里",
    "pen-in-bag": "笔在包里",
    "pen-under-desk": "笔在桌子下面",
    "bag-on-desk": "包在桌子上",
    "bag-under-desk": "包在桌子下面",
    "dog-in-box": "狗在盒子里",
    "book-on-desk": "书在桌子上",
  };

  // ==== 构造函数：把一道题写成一行 ====
  const C = (tag, g, q, a, w, scene, p) => ({ k: w.length >= 2 ? "c3" : "c2", tag, g, q, a, w, scene: scene || null, p: p || null });
  const O = (tag, g, a, scene, p) => ({ k: "ord", tag, g, q: "把词排成一句话", a, w: [], scene: scene || null, p: p || null });
  const Q = (tag, g, q, a, w, scene, p) => ({ k: "qa", tag, g, q, a, w, scene: scene || null, p: p || null });
  const S = (tag, q, a, p, scene) => ({ k: "speak", tag, g: 1, q, a, w: [], scene: scene || null, p });
  const F = (tag, q, p) => ({ k: "find", tag, g: 1, q, a: "", w: [], scene: null, p });
  const E = (en, mark, zh, p, scene) => ({ t: "ex", en, mark, zh, p, scene: scene || null });
  const R = (title, body, memo, p) => ({ t: "rule", title, body, memo, p });
  const WHICH = "哪一句是对的？";

  const LEVELS = [];

  // ================= 第 1 关 · I am / You are / He is =================
  LEVELS.push({
    id: 1,
    title: "I am / You are / He is",
    sub: "是什么：am / are / is",
    stage: 1,
    ready: true,
    tags: {
      iam: { label: "I 后面没用 am", p: "错了先别说答案。问：「说我自己，后面跟哪个词？」让他自己改。" },
      youare: { label: "you 后面没用 are", p: "问：「这是在跟谁说话？说『你』，后面跟哪个词？」让他念一遍 You are。" },
      heis: { label: "he / she / it / 一个东西 后面没用 is", p: "问：「说的是一个人（一个东西），是他、她、它吗？一个的时候用哪个词？」" },
      plural: { label: "we / they / 好几个 没用 are", p: "问：「是一个，还是好几个？好几个的时候用哪个词？」" },
      short: { label: "缩写写错（I'm / you're / he's）", p: "让他把两个词合起来念一遍，再看撇号替掉了哪个字母。" },
    },
    sets: ["认识", "练熟", "变一变", "混着练", "过关"],
    pools: { 认识: [1], 练熟: [1], 变一变: [2], 混着练: [2, 3], 补练: [1, 2], 过关: [1, 2, 3] },
    learn: {
      认识: [
        E("I am Tom.", "am", "我是汤姆", "「他是谁？他在说自己吗？」", null),
        E("You are my friend.", "are", "你是我的朋友", "「他在跟谁说话？用的是哪个词？」", null),
        E("She is my mom.", "is", "她是我的妈妈", "「说的是一个人。是他、她，还是你、我？」", null),
        R("I am · You are · He / She / It is", "I → am　　You → are　　he / she / it → is", "口诀：我用 am，你用 are，is 跟着他她它", "「你来说说，说我自己用哪个？说你呢？说他呢？」他说完再翻这张"),
      ],
      练熟: [E("I am seven.", "am", "我七岁", "「这句话里，am 是跟谁一起的？」", null), E("It is a dog.", "is", "它是一只狗", "「说的是一个东西，用哪个词？」", null)],
      变一变: [E("We are friends.", "are", "我们是朋友", "「是一个人还是好几个人？这时候用哪个词？」", null), R("好几个用 are；两个词可以缩成一个", "we / they / 好几个 → are　　I am → I'm　you are → you're　he is → he's", "一个 is，好几个 are；撇号替掉被省掉的字母", "「让他读一遍 I am，再读一遍 I'm，哪个更快？」")],
      混着练: [E("Tom and Sam are nine.", "are", "汤姆和山姆九岁", "「是两个人，用 is 还是 are？」", null), E("She's six.", "She's", "她六岁", "「She's 是哪两个词合起来的？」", null)],
    },
    bank: [
      // g1 认识 / 练熟：am / are / is 的基本句
      C("iam", 1, "I ___ seven.", "am", ["is", "are"]),
      C("iam", 1, "I ___ a student.", "am", ["is", "are"]),
      C("iam", 1, "___ am happy.", "I", ["You", "He"]),
      C("iam", 1, "I ___ at home.", "am", ["is"]),
      C("youare", 1, "You ___ my friend.", "are", ["is", "am"]),
      C("youare", 1, "___ are tall.", "You", ["I", "He"]),
      C("youare", 1, "You ___ a good helper.", "are", ["am"]),
      C("youare", 1, "You ___ six.", "are", ["is"]),
      C("heis", 1, "He ___ my dad.", "is", ["are", "am"]),
      C("heis", 1, "She ___ my teacher.", "is", ["am", "are"]),
      C("heis", 1, "It ___ a cat.", "is", ["are"]),
      C("heis", 1, "___ is my sister.", "She", ["I", "You"]),
      C("heis", 1, "___ is a dog.", "It", ["I", "You"]),
      C("heis", 1, "Tom ___ a boy.", "is", ["am", "are"]),
      C("heis", 1, "The dog ___ big.", "is", ["are"]),
      C("heis", 1, "Mom ___ at home.", "is", ["am", "are"]),
      O("iam", 1, "I am a boy."),
      O("youare", 1, "You are my friend."),
      O("heis", 1, "She is my mom."),
      Q("iam", 1, "Who are you?", "I am Tom.", ["I is Tom.", "I are Tom."]),
      Q("heis", 1, "Who is she?", "She is my mom.", ["She am my mom.", "She are my mom."]),
      // g2 变一变：缩写、we / they / 好几个
      C("short", 2, "I am = ___", "I'm", ["Im", "I'am"]),
      C("short", 2, "You are = ___", "You're", ["Your", "Youre"]),
      C("short", 2, "He is = ___", "He's", ["Hes", "He'is"]),
      C("short", 2, "She is = ___", "She's", ["Shes", "She'is"]),
      C("short", 2, "It is = ___", "It's", ["Its", "It'is"]),
      C("short", 2, "We are = ___", "We're", ["Were", "We'are"]),
      C("short", 2, "They are = ___", "They're", ["Their", "Theyre"]),
      C("plural", 2, "We ___ friends.", "are", ["is", "am"]),
      C("plural", 2, "They ___ my dogs.", "are", ["is", "am"]),
      C("plural", 2, "My cats ___ small.", "are", ["is"]),
      C("plural", 2, "Tom and I ___ friends.", "are", ["is", "am"]),
      C("plural", 2, "Mom and Dad ___ at home.", "are", ["is", "am"]),
      C("plural", 2, "The boys ___ in the car.", "are", ["is"]),
      C("heis", 2, "The ball ___ red.", "is", ["are"]),
      C("plural", 2, "The books ___ new.", "are", ["is"]),
      C("plural", 2, "___ are my friends.", "They", ["It", "He"]),
      C("plural", 2, "___ are good friends.", "We", ["I", "He"]),
      O("short", 2, "I'm a boy."),
      O("short", 2, "She's my mom."),
      O("plural", 2, "They are my friends."),
      O("plural", 2, "We are in the car."),
      Q("plural", 2, "Who are they?", "They are my friends.", ["They is my friends.", "They am my friends."]),
      C("plural", 2, "Tom and Sam ___ nine.", "are", ["is"]),
      C("short", 2, "___ my brother.", "He's", ["Hes", "His"]),
      // g3 混着练：挑对的那一句、代词接上
      C("iam", 3, WHICH, "I am Sam.", ["I is Sam.", "I are Sam."]),
      C("youare", 3, WHICH, "You are tall.", ["You is tall.", "You am tall."]),
      C("heis", 3, WHICH, "He is ten.", ["He are ten.", "He am ten."]),
      C("plural", 3, WHICH, "They are happy.", ["They is happy.", "They am happy."]),
      C("heis", 3, WHICH, "My mom is nice.", ["My mom are nice.", "My mom am nice."]),
      C("plural", 3, WHICH, "Tom and Sam are boys.", ["Tom and Sam is boys.", "Tom and Sam am boys."]),
      C("heis", 3, "Tom is a boy. ___ is nine.", "He", ["She", "It"]),
      C("heis", 3, "Amy is a girl. ___ is seven.", "She", ["He", "It"]),
      C("plural", 3, "Tom and Amy are friends. ___ are happy.", "They", ["He", "She"]),
      C("short", 3, WHICH, "I'm nine.", ["I'am nine.", "Im nine."]),
      C("short", 3, WHICH, "She's six.", ["Shes six.", "She'is six."]),
      // 开口说 / 找句子
      S("iam", "指着自己，说：我是（你的名字）。", "I am Tom.", "听他说，说对了点「说对了」；说错了点「再来一次」，App 念一遍。"),
      S("youare", "指着爸爸（妈妈），说：你是我的爸爸（妈妈）。", "You are my dad.", "他指着你说。说错就点「再来一次」。"),
      S("heis", "指着照片里的一个人，说：他（她）是我的爷爷（奶奶 / 老师）。", "He is my grandpa.", "男生用 He，女生用 She，让他自己选。"),
      S("plural", "指着照片里的两个人，说：他们是我的朋友。", "They are my friends.", "听他说「他们」用的是不是 are。"),
      S("youare", "小游戏：家长扮一只小动物（猫、狗…），孩子猜了说：你是一只猫。", "You are a cat.", "你先学一声叫，他说 You are a …。"),
      S("heis", "拿起一个玩具，说：它是一只小熊（小狗…）。", "It is a bear.", "东西是一个，要用 is。"),
      F("iam", "在读过的书里，找一句里面有 am 的话，指给家长看。", "他指出来后，让他念一遍；am 前面一般跟着 I。"),
      F("youare", "在读过的书里，找一句里面有 are 的话。", "看 are 前面是 you / we / they 吗？"),
      F("heis", "在读过的书里，找一句里面有 is 的话。", "看 is 前面是不是一个他、她、它。"),
    ],
  });

  // ================= 第 2 关 · isn't · Is he…? =================
  LEVELS.push({
    id: 2,
    title: "isn't · Is he…?",
    sub: "否定和提问",
    stage: 1,
    ready: true,
    tags: {
      neg: { label: "否定句：be 后面要加 not", p: "问：「这句话是『不是』的意思，be 后面要加哪个小词？」" },
      negform: { label: "isn't / aren't / am not 配错", p: "问：「前面是 I、you 还是他她它？它们各自后面跟哪个 be？」" },
      q: { label: "提问：be 要提到句子最前面", p: "问：「提问的时候，is / are 站在句子的哪里？」" },
      qform: { label: "Is / Are / Am 和主语配错", p: "问：「后面说的是一个还是好几个？I 用 Am，you 和好几个用 Are，一个用 Is。」" },
      ans: { label: "回答 Yes / No 配错", p: "问：「问的是 Is 就答 is，问的是 Are 就答 are；不是就加 not。」" },
    },
    sets: ["认识", "练熟", "变一变", "混着练", "过关"],
    pools: { 认识: [1], 练熟: [1], 变一变: [2], 混着练: [2, 3], 补练: [1, 2], 过关: [1, 2, 3] },
    learn: {
      认识: [
        E("It isn't a dog.", "isn't", "它不是狗", "「这句是『是』还是『不是』？哪个词告诉你的？」", null),
        E("I'm not a cat.", "not", "我不是猫", "「这句话在说自己。be 后面多了哪个词？」", null),
        E("Is he a boy?", "Is", "他是男孩吗？", "「这句话是在说，还是在问？哪个词跑到最前面了？」", null),
        R("isn't · aren't · am not · Is…? Are…?", "否定：be 后面加 not　　提问：be 提到句子最前面", "He is a boy. → He isn't a boy. / Is he a boy?", "「你来说说，把 He is a boy 变成『不是』怎么说？变成问句呢？」他说完再翻这张"),
      ],
      练熟: [E("She isn't my sister.", "isn't", "她不是我的姐姐", "「isn't 是哪两个词合起来的？」", null), E("Are you a student?", "Are", "你是学生吗？", "「问 you 的时候，站在最前面的是哪个词？」", null)],
      变一变: [E("Is she a nurse? — Yes, she is.", "is", "她是护士吗？——是的", "「问的是 Is，回答里用哪个词？」", null), R("怎么回答", "Is…? → Yes, … is. / No, … isn't.　　Are…? → Yes, … are. / No, … aren't.", "回答里的 be 和问句里的一样；肯定回答不能缩写（Yes, I am.）", "「问 Are you…? 孩子答 Yes, I am. 对不对？」")],
      混着练: [E("They aren't dogs.", "aren't", "它们不是狗", "「好几个，否定用 isn't 还是 aren't？」", null), E("Are they your friends?", "Are", "他们是你的朋友吗？", "「好几个，问句最前面用 Is 还是 Are？」", null)],
    },
    bank: [
      // g1 认识 / 练熟
      C("negform", 1, "It is a dog. It ___ a cat.", "isn't", ["aren't", "am not"]),
      C("negform", 1, "I am a boy. I ___ a girl.", "am not", ["isn't", "aren't"]),
      C("negform", 1, "You are a student. You ___ a teacher.", "aren't", ["isn't", "am not"]),
      C("negform", 1, "She is Mary. She ___ Jane.", "isn't", ["aren't", "am not"]),
      C("negform", 1, "They are dogs. They ___ cats.", "aren't", ["isn't", "am not"]),
      C("negform", 1, "Tom is a boy. He ___ a girl.", "isn't", ["aren't"]),
      C("negform", 1, "We are boys. We ___ girls.", "aren't", ["isn't"]),
      C("neg", 1, "The cat is big. It ___ small.", "isn't", ["aren't"]),
      C("qform", 1, "___ he a boy?", "Is", ["Are", "Am"]),
      C("qform", 1, "___ you a student?", "Are", ["Is", "Am"]),
      C("qform", 1, "___ she your mom?", "Is", ["Are", "Am"]),
      C("qform", 1, "___ it a dog?", "Is", ["Are"]),
      C("qform", 1, "___ I late?", "Am", ["Is", "Are"]),
      C("qform", 1, "___ they your friends?", "Are", ["Is", "Am"]),
      O("q", 1, "Is he a boy?"),
      O("q", 1, "Are you a student?"),
      O("q", 1, "Is she your mom?"),
      O("neg", 1, "He isn't a cat."),
      O("neg", 1, "It isn't a dog."),
      Q("ans", 1, "Is a cat a dog?", "No, it isn't.", ["Yes, it is.", "No, it is."]),
      // g2 变一变：挑对的一句、回答
      C("neg", 2, WHICH, "She isn't a nurse.", ["She not is a nurse.", "She aren't a nurse."]),
      C("neg", 2, WHICH, "I'm not a cat.", ["I amn't a cat.", "I isn't a cat."]),
      C("neg", 2, WHICH, "They aren't at home.", ["They isn't at home.", "They not are at home."]),
      C("q", 2, WHICH, "Is she tall?", ["Are she tall?", "Is tall she?"]),
      C("q", 2, WHICH, "Are they your friends?", ["Is they your friends?", "Are your friends they?"]),
      C("qform", 2, "___ Tom and Sam your friends?", "Are", ["Is"]),
      C("qform", 2, "___ the cat big?", "Is", ["Are"]),
      C("qform", 2, "___ your bags new?", "Are", ["Is"]),
      C("qform", 2, "___ Mom at home?", "Is", ["Are"]),
      C("ans", 2, "Is it a cat? — No, ___.", "it isn't", ["it not", "it aren't"]),
      C("ans", 2, "Are you a student? — Yes, ___.", "I am", ["I'm", "I is"]),
      C("ans", 2, "Is she your mom? — Yes, ___.", "she is", ["she's", "she am"]),
      C("ans", 2, "Are they dogs? — No, they ___.", "aren't", ["isn't", "not"]),
      O("q", 2, "Are they your friends?"),
      O("q", 2, "Is the cat big?"),
      O("neg", 2, "She isn't my sister."),
      O("neg", 2, "They aren't dogs."),
      O("neg", 2, "I'm not a teacher."),
      Q("ans", 2, "Is the cat big?", "Yes, it is.", ["No, it isn't.", "Yes, it isn't."], "cat-big"),
      Q("ans", 2, "Is the ball red?", "No, it isn't.", ["Yes, it is.", "No, it is."], "ball-blue"),
      Q("ans", 2, "Are you a robot?", "No, I'm not.", ["Yes, I am.", "No, I amn't."]),
      Q("ans", 2, "Is ice cold?", "Yes, it is.", ["No, it isn't.", "Yes, it isn't."]),
      C("negform", 2, "Mom ___ at school. She is at home.", "isn't", ["aren't", "am not"]),
      C("qform", 2, "___ Amy a girl?", "Is", ["Are", "Am"]),
      C("negform", 2, "Tom and Sam ___ girls.", "aren't", ["isn't", "am not"]),
      C("q", 2, WHICH, "Is Tom your brother?", ["Are Tom your brother?", "Am Tom your brother?"]),
      // g3 混着练
      C("ans", 3, "Is Tom your brother? — No, ___.", "he isn't", ["he not", "he aren't"]),
      C("ans", 3, "Are you and Tom friends? — Yes, we ___.", "are", ["is", "am"]),
      C("ans", 3, "Is she a teacher? — ___, she is.", "Yes", ["No"]),
      C("ans", 3, "Are you a cat? — ___, I'm not.", "No", ["Yes"]),
      C("negform", 3, "Tom is nine. He ___ ten.", "isn't", ["aren't", "am not"]),
      C("qform", 3, "Tom and Amy are at school. ___ they happy?", "Are", ["Is", "Am"]),
      C("ans", 3, "Is the dog big? — Yes, it ___.", "is", ["isn't", "are"]),
      C("ans", 3, "Are the cats small? — No, they ___.", "aren't", ["isn't", "am not"]),
      O("ans", 3, "Yes, he is."),
      O("ans", 3, "No, I'm not."),
      // 开口说 / 找句子
      S("ans", "家长问：Are you a cat? 孩子答：No, I'm not. I'm a boy（girl）.", "No, I'm not.", "你来问，他来答。答「不是」要加 not。"),
      S("neg", "拿起一个玩具狗，说：它不是猫，它是狗。", "It isn't a cat. It is a dog.", "isn't 说得清不清楚？"),
      S("q", "孩子问家长一个问题：你累吗？家长答。", "Are you tired?", "问句里 Are 要放在最前面。"),
      S("neg", "说一句「我不是…」：我不是老师。", "I'm not a teacher.", "I 后面的否定是 I'm not。"),
      S("q", "指着照片里的人问：她是你的妈妈吗？", "Is she your mom?", "你来答 Yes, she is. / No, she isn't."),
      S("ans", "猜玩具游戏：孩子问 Is it a ball? 家长答 Yes, it is. / No, it isn't.（两轮）", "Is it a ball?", "你把玩具藏在手里，让他连问两次。"),
      F("neg", "在读过的书里，找一句里有 isn't 或 aren't 的话。", "看 not 前后是哪个词。"),
      F("q", "在读过的书里，找一句 Is / Are 开头的问句。", "看句尾是不是问号。"),
      F("ans", "在读过的书里，找一句 Yes, … 或 No, … 的回答。", "看回答里的 be 和问句里的是不是一样。"),
    ],
  });
// ================= 第 3 关 · a / an · 一个和多个 =================
LEVELS.push({
  id: 3,
  title: "a / an · 一个和多个",
  sub: "cat → cats",
  stage: 1,
  ready: true,
  tags: {
    art: {
      label: "a 和 an 选错（要看读音，不看字母）",
      p: "问：「后面那个词，开头读出来是 a e i o u 的音吗？是就用 an。」",
    },
    pl: {
      label: "好几个，名词后面忘了加 -s",
      p: "问：「是一个还是好几个？好几个，词的尾巴要变什么？」",
    },
    es: {
      label: "box / bus / dish 这类要加 -es",
      p: "问：「box 加 s 念起来顺口吗？s、x、ch、sh 结尾的词要加 -es。」",
    },
    isare: {
      label: "一个用 is，好几个用 are，配错",
      p: "问：「是一个还是好几个？一个配 is，好几个配 are。」",
    },
    nopl: {
      label: "好几个前面用了 a / an",
      p: "问：「a 和 an 是『一个』的意思，好几个前面还能用吗？」",
    },
  },
  sets: ["认识", "练熟", "变一变", "变一变2", "混着练", "过关"],
  pools: {
    认识: [1],
    练熟: [1],
    变一变: [2],
    变一变2: [3],
    混着练: [2, 3, 4],
    补练: [1, 2, 3],
    过关: [1, 2, 3, 4],
  },
  learn: {
    认识: [
      E(
        "It is a cat.",
        "a",
        "它是一只猫",
        "「cat 开头读出来是什么音？」",
        null,
      ),
      E(
        "It is an apple.",
        "an",
        "它是一个苹果",
        "「apple 开头读出来是什么音？和 cat 一样吗？」",
        null,
      ),
      E(
        "I have an egg.",
        "an",
        "我有一个鸡蛋",
        "「egg 前面用了哪个词？」",
        null,
      ),
      R(
        "a 还是 an",
        "后面的词读出来以 a e i o u 的音开头 → an　　其余 → a",
        "看读音，不看字母：an apple，an egg，a cat，a dog",
        "「你来猜猜，umbrella 前面用 a 还是 an？」他说完再翻这张",
      ),
    ],
    练熟: [
      E(
        "I have an orange.",
        "an",
        "我有一个橙子",
        "「orange 开头读出来是什么音？」",
        null,
      ),
      E(
        "It is a dog.",
        "a",
        "它是一只狗",
        "「dog 前面用 a 还是 an？为什么？」",
        null,
      ),
    ],
    变一变: [
      E(
        "Two cats are big.",
        "cats",
        "两只猫很大",
        "「是一只还是两只？cat 的尾巴变了吗？用 is 还是 are？」",
        null,
      ),
      R(
        "一个和好几个",
        "一个：a / an + 词，用 is　　好几个：词后面加 -s，用 are，前面不再用 a / an",
        "cat → cats　　一个 is，好几个 are",
        "「他说一说 a cat 变成两只怎么说？」",
      ),
    ],
    变一变2: [
      E(
        "Two boxes are big.",
        "boxes",
        "两个盒子很大",
        "「box 加 -s 念起来顺口吗？它是怎么变的？」",
        null,
      ),
      R(
        "-es",
        "s、x、ch、sh 结尾的词，加 -es",
        "box → boxes　bus → buses　dish → dishes　watch → watches",
        "「让他读一读 boxs 和 boxes，哪个顺口？」",
      ),
    ],
    混着练: [
      E(
        "It is a big dog.",
        "a",
        "它是一只大狗",
        "「big 开头读出来是什么音？所以用 a 还是 an？」",
        null,
      ),
      E(
        "It is an old bag.",
        "an",
        "它是一个旧包",
        "「old 开头读出来是什么音？」",
        null,
      ),
    ],
  },
  bank: [
    // g1 认识 / 练熟：a 还是 an
    C("art", 1, "It is ___ apple.", "an", ["a"]),
    C("art", 1, "It is ___ cat.", "a", ["an"]),
    C("art", 1, "I have ___ egg.", "an", ["a"]),
    C("art", 1, "I have ___ dog.", "a", ["an"]),
    C("art", 1, "It is ___ orange.", "an", ["a"]),
    C("art", 1, "It is ___ book.", "a", ["an"]),
    C("art", 1, "I see ___ umbrella.", "an", ["a"]),
    C("art", 1, "I have ___ bag.", "a", ["an"]),
    C("art", 1, "It is ___ ant.", "an", ["a"]),
    C("art", 1, "It is ___ box.", "a", ["an"]),
    C("art", 1, "I see ___ owl.", "an", ["a"]),
    C("art", 1, "I have ___ pen.", "a", ["an"]),
    C("art", 1, "It is ___.", "an apple", ["a apple", "two apple"]),
    C("art", 1, "I have ___.", "an egg", ["a egg", "an eggs"]),
    C("art", 1, "I see ___.", "a cat", ["an cat", "a cats"]),
    O("art", 1, "It is an apple."),
    O("art", 1, "I have a cat."),
    O("art", 1, "I see an owl."),
    Q(
      "art",
      1,
      "What is it?",
      "It is an egg.",
      ["It is a egg.", "It is an eggs."],
      "egg-one",
    ),
    Q(
      "art",
      1,
      "What is it?",
      "It is a bus.",
      ["It is an bus.", "It is a buses."],
      "bus-one",
    ),
    // g2 变一变：加 -s，一个 is 好几个 are
    C("pl", 2, "one cat → two ___", "cats", ["cat", "cates"]),
    C("pl", 2, "one dog → three ___", "dogs", ["dog", "doges"]),
    C("pl", 2, "one book → two ___", "books", ["book", "bookes"]),
    C("pl", 2, "one pen → four ___", "pens", ["pen", "penes"]),
    C("pl", 2, "one bed → two ___", "beds", ["bed", "bedes"]),
    C("pl", 2, "one car → three ___", "cars", ["car", "cares"]),
    C("pl", 2, "I have two ___.（pen）", "pens", ["pen", "penes"]),
    C("isare", 2, "One cat ___ big.", "is", ["are"]),
    C("isare", 2, "Two cats ___ big.", "are", ["is"]),
    C("isare", 2, "Three books ___ new.", "are", ["is"]),
    C("isare", 2, "A dog ___ small.", "is", ["are"]),
    C("nopl", 2, "I see ___.（好几只猫）", "cats", ["a cats", "an cats"]),
    C("nopl", 2, "I have ___.（好几个苹果）", "apples", [
      "a apples",
      "an apples",
    ]),
    O("isare", 2, "Two cats are big."),
    O("pl", 2, "I see three dogs."),
    O("isare", 2, "Two books are new."),
    // g3 变一变2：-es
    C("es", 3, "one box → two ___", "boxes", ["boxs", "box"]),
    C("es", 3, "one bus → two ___", "buses", ["buss", "bus"]),
    C("es", 3, "one dish → two ___", "dishes", ["dishs", "dish"]),
    C("es", 3, "one watch → two ___", "watches", ["watchs", "watch"]),
    C("es", 3, "one fox → two ___", "foxes", ["foxs", "fox"]),
    C("es", 3, "one brush → two ___", "brushes", ["brushs", "brush"]),
    C("es", 3, "I have a box. Tom has two ___.", "boxes", ["boxs", "box"]),
    C("es", 3, "哪个是对的？", "two boxes", ["two box", "two boxs"]),
    O("es", 3, "I have two boxes."),
    O("es", 3, "Two buses are big."),
    Q(
      "es",
      3,
      "How many cats?",
      "Three cats.",
      ["Three cat.", "Three cates."],
      "cats-three",
    ),
    Q(
      "es",
      3,
      "How many boxes?",
      "Two boxes.",
      ["Two box.", "Two boxs."],
      "boxes-two",
    ),
    // g4 混着练
    C("art", 4, WHICH, "It is an umbrella.", [
      "It is a umbrella.",
      "It is umbrellas.",
    ]),
    C("pl", 4, WHICH, "I have two boxes.", [
      "I have two box.",
      "I have two boxs.",
    ]),
    C("isare", 4, WHICH, "The cats are big.", [
      "The cats is big.",
      "The cat are big.",
    ]),
    C("isare", 4, WHICH, "A bus is big.", [
      "A bus are big.",
      "A buses is big.",
    ]),
    C("pl", 4, "I have a cat. Tom has three ___.", "cats", ["cat", "cates"]),
    C("art", 4, "I have an apple and ___ egg.", "an", ["a"]),
    C("isare", 4, "Two buses ___ big.", "are", ["is"]),
    C("art", 4, "It is ___ big dog.", "a", ["an"]),
    C("art", 4, "It is ___ old bag.", "an", ["a"]),
    C("art", 4, "It is ___ red apple.", "a", ["an"]),
    C("es", 4, WHICH, "Two dishes are new.", [
      "Two dishs are new.",
      "Two dish are new.",
    ]),
    O("art", 4, "It is a big dog."),
    // 开口说 / 找句子
    S(
      "art",
      "拿起一个苹果，说：它是一个苹果。",
      "It is an apple.",
      "听他 an 说得对不对。说对了点「说对了」。",
    ),
    S(
      "art",
      "指着一只猫（图 / 玩具），说：它是一只猫。",
      "It is a cat.",
      "一只猫，用 a。",
    ),
    S(
      "pl",
      "数你的铅笔，说：我有三支铅笔。",
      "I have three pens.",
      "听他 pens 尾巴有没有 s。",
    ),
    S(
      "es",
      "家长摆 2 个盒子，孩子说：两个盒子。",
      "Two boxes.",
      "听他 boxes 的尾巴。",
    ),
    S(
      "art",
      "说说你书包里有什么：我有一本书。",
      "I have a book.",
      "他换一件别的东西再说一遍。",
    ),
    F(
      "art",
      "在读过的书里，找一句里面有 a 或 an 的话。",
      "看后面那个词开头读什么音。",
    ),
    F(
      "pl",
      "在读过的书里，找一个加了 -s 的词（好几个的）。",
      "看是不是好几个东西。",
    ),
    F(
      "es",
      "在读过的书里，找一个加了 -es 的词；找不到就说一个自己会的。",
      "box、bus、dish 这类。",
    ),
  ],
});

// ================= 第 4 关 · this / that / these / those =================
LEVELS.push({
  id: 4,
  title: "this / that / these / those",
  sub: "近的、远的、一个的、好几个的",
  stage: 1,
  ready: true,
  tags: {
    ths: {
      label: "this 和 that 分不清（近用 this，远用 that）",
      p: "问：「这个东西在他手边，还是在远处要伸手指？」",
    },
    tt: {
      label: "these 和 those 分不清（近用 these，远用 those）",
      p: "问：「这些东西离他近，还是在远处要伸手指？」",
    },
    plur: {
      label: "单数 / 复数配错（一个 this / that，好几个 these / those）",
      p: "问：「是一个，还是好几个？」",
    },
    isare: {
      label: "is / are 和 this / these 配错",
      p: "问：「this 和 that 配 is，these 和 those 配 are。这句是哪一个？」",
    },
    qa: {
      label: "问和答对不上（What is this? / What are those?）",
      p: "问：「问的是一个还是好几个？回答要跟着问变：It is… / They are…」",
    },
  },
  sets: ["认识", "练熟", "变一变", "混着练", "过关"],
  pools: {
    认识: [1],
    练熟: [1],
    变一变: [2],
    混着练: [2, 3],
    补练: [1, 2],
    过关: [1, 2, 3],
  },
  learn: {
    认识: [
      E(
        "This is a pen.",
        "This",
        "这是一支笔（在手边）",
        "「笔在他手边，还是在远处？」",
        "pen-near",
      ),
      E(
        "That is a bird.",
        "That",
        "那是一只鸟（在远处）",
        "「这回鸟在哪里？这句和上一句哪个词不一样？」",
        "bird-far",
      ),
      E(
        "These are pens.",
        "These",
        "这些是笔（在手边，好几支）",
        "「这回是一支还是好几支？这个词长什么样？」",
        "pens-near",
      ),
      R(
        "this · that · these · those",
        "近：this（一个）/ these（好几个）　　远：that（一个）/ those（好几个）",
        "手边的用 this / these，伸手指的用 that / those",
        "「你来说说，手边一个用哪个？远处好几个呢？」他说完再翻这张",
      ),
    ],
    练熟: [
      E(
        "This is my cat.",
        "This",
        "这是我的猫",
        "「猫在哪里？所以用 this 还是 that？」",
        "cat-near",
      ),
      E(
        "Those are birds.",
        "Those",
        "那些是鸟",
        "「鸟在哪里，是一只还是好几只？」",
        "birds-far",
      ),
    ],
    变一变: [
      E(
        "These are my pens.",
        "are",
        "这些是我的笔",
        "「these 后面跟 is 还是 are？」",
        null,
      ),
      R(
        "this is · these are",
        "this / that + is　　these / those + are",
        "一个 is，好几个 are；问 What is this? 答 It is…；问 What are those? 答 They are…",
        "「他问 What are these? 你应该怎么答？」",
      ),
    ],
    混着练: [
      E(
        "That is a big dog.",
        "That",
        "那是一只大狗",
        "「狗在哪里？一只还是好几只？」",
        null,
      ),
      E(
        "What are those?",
        "those",
        "那些是什么？",
        "「问的是远处好几个，回答用 It 还是 They？」",
        null,
      ),
    ],
  },
  bank: [
    // g1 认识 / 练熟：近远、单复数
    C("ths", 1, "___ is a pen.", "This", ["That"], "pen-near"),
    C("ths", 1, "___ is a bird.", "That", ["This"], "bird-far"),
    C("ths", 1, "___ is my cat.", "This", ["That"], "cat-near"),
    C("ths", 1, "___ is my bag.", "That", ["This"], "bag-far"),
    C("ths", 1, "___ is a book.", "This", ["That"], "book-near"),
    C("ths", 1, "___ is a car.", "That", ["This"], "car-far"),
    C("ths", 1, "___ is a ball.", "This", ["That"], "ball-near"),
    C("ths", 1, "___ is a dog.", "That", ["This"], "dog-far"),
    C("tt", 1, "___ are pens.", "These", ["Those"], "pens-near"),
    C("tt", 1, "___ are birds.", "Those", ["These"], "birds-far"),
    C("tt", 1, "___ are my dogs.", "These", ["Those"], "dogs-near"),
    C("tt", 1, "___ are books.", "Those", ["These"], "books-far"),
    C("tt", 1, "___ are balls.", "These", ["Those"], "balls-near"),
    C("tt", 1, "___ are bags.", "Those", ["These"], "bags-far"),
    C("plur", 1, "___ are books.", "These", ["This", "That"]),
    C("plur", 1, "___ is a pen.", "This", ["These", "Those"]),
    C("plur", 1, "___ are dogs.", "Those", ["This", "That"]),
    C("plur", 1, "___ is a cat.", "That", ["These", "Those"]),
    O("ths", 1, "This is my bag."),
    O("ths", 1, "That is a bird."),
    O("tt", 1, "These are my pens."),
    O("tt", 1, "Those are birds."),
    // g2 变一变：is / are，What is this?
    C("isare", 2, "This ___ my book.", "is", ["are"]),
    C("isare", 2, "These ___ my pens.", "are", ["is"]),
    C("isare", 2, "That ___ a bag.", "is", ["are"]),
    C("isare", 2, "Those ___ birds.", "are", ["is"]),
    C("plur", 2, "___ is a bag.", "This", ["These", "Those"], "bag-near"),
    C("plur", 2, "___ are cats.", "Those", ["This", "That"], "cats-far"),
    C("ths", 2, "___ is a cat.", "That", ["This", "Those"], "cat-far"),
    C("tt", 2, "___ are birds.", "These", ["This", "That"], "birds-near"),
    Q(
      "qa",
      2,
      "What is this?",
      "It is a pen.",
      ["They are pens.", "It is a bird."],
      "pen-near",
    ),
    Q(
      "qa",
      2,
      "What is that?",
      "It is a bird.",
      ["They are birds.", "It is a pen."],
      "bird-far",
    ),
    Q(
      "qa",
      2,
      "What are these?",
      "They are pens.",
      ["It is a pen.", "They are birds."],
      "pens-near",
    ),
    Q(
      "qa",
      2,
      "What are those?",
      "They are birds.",
      ["It is a bird.", "They are pens."],
      "birds-far",
    ),
    Q(
      "qa",
      2,
      "What is this?",
      "It is a cat.",
      ["They are cats.", "It is a dog."],
      "cat-near",
    ),
    Q(
      "qa",
      2,
      "What are those?",
      "They are dogs.",
      ["It is a dog.", "They are cats."],
      "dogs-far",
    ),
    O("isare", 2, "These are my books."),
    O("isare", 2, "That is a big dog."),
    O("qa", 2, "What is this?"),
    O("qa", 2, "What are those?"),
    C("isare", 2, "That ___ a car.", "is", ["are", "am"]),
    C("isare", 2, "Those ___ my bags.", "are", ["is", "am"]),
    Q(
      "qa",
      2,
      "What is that?",
      "It is a car.",
      ["They are cars.", "It is a book."],
      "car-far",
    ),
    Q(
      "qa",
      2,
      "What are these?",
      "They are books.",
      ["It is a book.", "They are dogs."],
      "books-near",
    ),
    // g3 混着练
    C(
      "ths",
      3,
      WHICH,
      "This is a cat.",
      ["That is a cat.", "These are a cat."],
      "cat-near",
    ),
    C(
      "tt",
      3,
      WHICH,
      "Those are birds.",
      ["These are birds.", "That are birds."],
      "birds-far",
    ),
    C("plur", 3, WHICH, "These are pens.", [
      "This are pens.",
      "These is pens.",
    ]),
    C("plur", 3, WHICH, "That is a bag.", [
      "That are a bag.",
      "Those is a bag.",
    ]),
    C(
      "ths",
      3,
      "This is a dog. ___ is a cat.",
      "That",
      ["This", "These"],
      "dog-near-cat-far",
    ),
    C(
      "tt",
      3,
      "These are pens. ___ are books.",
      "Those",
      ["These", "That"],
      "pens-near-books-far",
    ),
    C("isare", 3, WHICH, "Those are my books.", [
      "Those is my books.",
      "That are my books.",
    ]),
    Q(
      "qa",
      3,
      "Is this a pen?",
      "Yes, it is.",
      ["No, it isn't.", "Yes, it isn't."],
      "pen-near",
    ),
    Q(
      "qa",
      3,
      "Are those cats?",
      "Yes, they are.",
      ["No, they aren't.", "Yes, they aren't."],
      "cats-far",
    ),
    Q(
      "qa",
      3,
      "Are these dogs?",
      "No, they aren't.",
      ["Yes, they are.", "No, they are."],
      "cats-near",
    ),
    C(
      "ths",
      3,
      WHICH,
      "That is my bag.",
      ["This is my bag.", "These are my bag."],
      "bag-far",
    ),
    O("qa", 3, "Is that a bird?"),
    // 开口说 / 找句子
    S(
      "ths",
      "拿起一支笔，说：这是一支笔。",
      "This is a pen.",
      "东西在手里，用 this。",
    ),
    S(
      "ths",
      "指着远处的一棵树（或一个东西），说：那是一棵树。",
      "That is a tree.",
      "要伸手指，用 that。",
    ),
    S(
      "tt",
      "拿起两个玩具，说：这些是我的玩具。",
      "These are my toys.",
      "好几个，用 these。",
    ),
    S(
      "tt",
      "指着远处的几本书，说：那些是书。",
      "Those are books.",
      "远处好几个，用 those。",
    ),
    S(
      "qa",
      "家长拿起东西问 What is this? 孩子答 It is a …（两轮）",
      "It is a pen.",
      "你问，他答；答案里的 It is 要说对。",
    ),
    S(
      "qa",
      "家长指着远处几个东西问 What are those? 孩子答 They are …",
      "They are books.",
      "好几个，回答用 They are。",
    ),
    F(
      "ths",
      "在读过的书里，找一句里有 this 或 that 的话。",
      "看是不是在指东西。",
    ),
    F(
      "tt",
      "在读过的书里，找一句里有 these 或 those 的话。",
      "看后面是不是好几个东西。",
    ),
    F(
      "qa",
      "在读过的书里，找一句 What is this? / What is that? 这样的问句。",
      "没有的话，让他说一句自己的。",
    ),
  ],
});

  // ================= 第 5 关 · here / there / where（+ in / on / under） =================
  // 注意：There is / There are 句型留到第 8 关，这一关任何题、任何卡都不出现。
  LEVELS.push({
    id: 5,
    title: "here / there / where",
    sub: "这里、那里、哪里 + in / on / under",
    stage: 1,
    ready: true,
    tags: {
      wt: { label: "where 和 there 混", p: "问：「wh 开头是在问。这句是在问地方，还是在告诉别人地方？」" },
      ht: { label: "here 和 there 远近混", p: "问：「东西在他脚边，还是在远处要伸手指？近用 here，远用 there。」" },
      wq: { label: "问地方时没用 where", p: "问：「他想知道东西在哪里，是在问吗？问地方用 wh 开头的那个词。」" },
      prep: { label: "in / on / under 选错", p: "问：「东西是在里面、上面，还是下面？」让他用手比一比。" },
      qa: { label: "问和答对不上", p: "问：「问的是 Where（哪里），回答就要说『在哪里』：It's here / there / in / on / under…」" },
    },
    sets: ["认识", "练熟", "变一变", "变一变2", "混着练", "过关"],
    pools: { 认识: [1], 练熟: [1], 变一变: [2], 变一变2: [3], 混着练: [2, 3, 4], 补练: [1, 2, 3], 过关: [1, 2, 3, 4] },
    learn: {
      认识: [
        E("The cat is here.", "here", "猫在这里（脚边）", "「猫在哪？离他近还是远？」", "cat-near"),
        E("The cat is there.", "there", "猫在那里（远处）", "「这回呢？这句和上一句哪个词不一样？」", "cat-far"),
        E("Where is the cat?", "Where", "猫在哪里？", "「他找不到猫了，他在干什么？（在问）」", "cat-gone"),
        R("here 这里 👇　there 那里 👉　where 哪里 ❓", "here：脚下这一块　　there：伸手指过去　　where：在问地方", "记法：wh 开头就是在问（和 what、who 一家）；t 开头要伸手指（和 that 一家）", "「你来说说，这三个词分别是什么意思？」他说完再翻这张"),
      ],
      练熟: [E("The ball is here.", "here", "球在这里", "「球离他近还是远？」", "ball-near"), E("Where is the ball? — It's there.", "there", "球在哪里？——在那里", "「问的是 where，回答用 here 还是 there？球在哪？」", "ball-far")],
      变一变: [E("The cat is on the bed.", "on", "猫在床上", "「猫在床的里面、上面，还是下面？」", "cat-on-bed"), R("in · on · under", "in：在里面　　on：在上面（贴着）　　under：在下面", "用手比一比：手在盒子里 = in，手放在盒子上 = on，手放在盒子下 = under", "「他把一支笔放在盒子里、上面、下面，让他说出来。」")],
      变一变2: [E("Where is the cat? — It's under the bed.", "under", "猫在哪里？——在床下面", "「问地方，回答是哪一个小词？」", "cat-under-bed"), R("问地方，答地方", "Where is …? — It's here / there / in … / on … / under …", "问 where，答的是『在哪里』", "「他问 Where is my pen? 你把笔放在桌子下面，他怎么答？」")],
      混着练: [E("The ball is in the box.", "in", "球在盒子里", "「球在盒子的哪里？」", "ball-in-box"), E("Where is my bag? — It's there.", "there", "我的包在哪里？——在那里", "「回答里为什么用 there，不是 where？」", "bag-far")],
    },
    bank: [
      // g1 认识 / 练熟：here / there / where
      C("ht", 1, "The ball is ___.", "here", ["there"], "ball-near"),
      C("ht", 1, "The ball is ___.", "there", ["here"], "ball-far"),
      C("ht", 1, "My bag is ___.", "here", ["there"], "bag-near"),
      C("ht", 1, "The cat is ___.", "here", ["there"], "cat-near"),
      C("ht", 1, "The cat is ___.", "there", ["here"], "cat-far"),
      C("ht", 1, "The book is ___.", "here", ["there"], "book-near"),
      C("wq", 1, "___ is my bag?", "Where", ["Here", "There"]),
      C("wq", 1, "___ is the dog?", "Where", ["Here", "There"]),
      C("wq", 1, "___ is my pen?", "Where", ["Here", "There"]),
      C("wt", 1, "___ is the cat? — It's here.", "Where", ["There", "Here"], "cat-near"),
      C("wt", 1, "Where is the ball? — It's ___.", "there", ["where", "here"], "ball-far"),
      C("wt", 1, "Where is the ball? — It's ___.", "here", ["where", "there"], "ball-near"),
      O("wq", 1, "Where is the cat?"),
      O("wq", 1, "Where is my bag?"),
      O("wq", 1, "Where is the dog?"),
      O("ht", 1, "The ball is here.", "ball-near"),
      O("ht", 1, "The cat is there.", "cat-far"),
      Q("qa", 1, "Where is the ball?", "It's here.", ["It's there.", "It's where."], "ball-near"),
      Q("qa", 1, "Where is the cat?", "It's there.", ["It's here.", "It's where."], "cat-far"),
      Q("qa", 1, "Where is my bag?", "It's here.", ["It's there.", "It's where."], "bag-near"),
      // g2 变一变：in / on / under
      C("prep", 2, "The ball is ___ the box.", "in", ["on", "under"], "ball-in-box"),
      C("prep", 2, "The ball is ___ the box.", "on", ["in", "under"], "ball-on-box"),
      C("prep", 2, "The ball is ___ the box.", "under", ["in", "on"], "ball-under-box"),
      C("prep", 2, "The cat is ___ the bed.", "on", ["in", "under"], "cat-on-bed"),
      C("prep", 2, "The cat is ___ the bed.", "under", ["in", "on"], "cat-under-bed"),
      C("prep", 2, "The pen is ___ my bag.", "in", ["on", "under"], "pen-in-bag"),
      C("prep", 2, "The bag is ___ the desk.", "on", ["in", "under"], "bag-on-desk"),
      C("prep", 2, "The bag is ___ the desk.", "under", ["in", "on"], "bag-under-desk"),
      C("prep", 2, "The dog is ___ the box.", "in", ["on", "under"], "dog-in-box"),
      O("prep", 2, "The cat is on the bed.", "cat-on-bed"),
      O("prep", 2, "The ball is in the box.", "ball-in-box"),
      O("prep", 2, "The bag is under the desk.", "bag-under-desk"),
      C("prep", 2, "The book is ___ the desk.", "on", ["under"], "book-on-desk"),
      C("prep", 2, "My pen is ___ the bag.", "in", ["on"], "pen-in-bag"),
      // g3 变一变2：Where…? — It's in / on / under…
      Q("qa", 3, "Where is the cat?", "It's on the bed.", ["It's under the bed.", "It's in the box."], "cat-on-bed"),
      Q("qa", 3, "Where is the cat?", "It's under the bed.", ["It's on the bed.", "It's under the box."], "cat-under-bed"),
      Q("qa", 3, "Where is the ball?", "It's in the box.", ["It's on the box.", "It's under the box."], "ball-in-box"),
      Q("qa", 3, "Where is my pen?", "It's in my bag.", ["It's on my bag.", "It's under my bag."], "pen-in-bag"),
      Q("qa", 3, "Where is the bag?", "It's on the desk.", ["It's under the desk.", "It's in the box."], "bag-on-desk"),
      Q("qa", 3, "Where is the dog?", "It's in the box.", ["It's on the box.", "It's under the box."], "dog-in-box"),
      C("wt", 3, "___ is the ball? — It's under the box.", "Where", ["Here", "There"], "ball-under-box"),
      O("wq", 3, "Where is the pen?"),
      O("prep", 3, "It's under the bed.", "cat-under-bed"),
      O("prep", 3, "It's in my bag.", "pen-in-bag"),
      C("prep", 3, "Where is the cat? — It's ___ the bed.", "under", ["in", "on"], "cat-under-bed"),
      C("prep", 3, "Where is the ball? — It's ___ the box.", "on", ["in", "under"], "ball-on-box"),
      C("wt", 3, "Where is the book? — It's ___.", "there", ["where", "here"], "book-far"),
      // g4 混着练
      C("wt", 4, WHICH, "Where is my pen?", ["Is where my pen?", "Where my pen is?"]),
      C("ht", 4, WHICH, "The cat is here.", ["The cat is there.", "The cat is where."], "cat-near"),
      C("ht", 4, WHICH, "The cat is there.", ["The cat is here.", "The cat is where."], "cat-far"),
      C("prep", 4, WHICH, "The bag is under the desk.", ["The bag is on the desk.", "The bag is in the desk."], "bag-under-desk"),
      C("wt", 4, "___ is the car? — It's there.", "Where", ["Here", "There"], "car-far"),
      C("wq", 4, "___ is my book? — It's on the desk.", "Where", ["Here", "There"], "book-on-desk"),
      O("prep", 4, "The ball is on the box.", "ball-on-box"),
      O("ht", 4, "The car is there.", "car-far"),
      C("prep", 4, "The pen is ___ the desk.", "under", ["in"], "pen-under-desk"),
      Q("qa", 4, "Where is the dog?", "It's there.", ["It's here.", "It's where."], "dog-far"),
      C("prep", 4, "The cat is ___ the box.", "in", ["on", "under"], "cat-in-box"),
      O("ht", 4, "My bag is here.", "bag-near"),
      // 开口说 / 找句子
      S("wq", "藏东西游戏：家长把一个玩具藏起来，孩子问 Where is the car?", "Where is the car?", "家长把它放到他手边或指远处，孩子说 It's here. / It's there.（两轮）"),
      S("ht", "换过来：家长问 Where is your book? 孩子指着答。", "It's here.", "书在手边答 here，在远处答 there。"),
      S("wq", "孩子问家长：我的包在哪里？家长指着远处回答。", "Where is my bag?", "你答 It's there.，让他听一遍再复述。"),
      S("prep", "把一支铅笔放在盒子里 / 上面 / 下面，孩子说出来：铅笔在盒子里。", "The pen is in the box.", "放三次，每次换一个位置。"),
      S("prep", "说说你的玩具（枕头 / 书）在哪里：它在床下面。", "It's under the bed.", "他自己选一个位置说。"),
      S("qa", "家长问 Where is the cat? 孩子看图答（猫在床上 / 床下 / 盒子里）。", "It's on the bed.", "换三张图，每张换一个位置。"),
      F("wq", "在读过的书里，找一句 Where 开头的问句。", "找到后念一遍，看句尾是不是问号。"),
      F("ht", "在读过的书里，找一个 here 或 there（告诉你地点的那种）。", "看它是不是在告诉你地方。"),
      F("prep", "在读过的书里，找一句里有 in / on / under 的话。", "看它在说东西放在哪里。"),
    ],
  });

  // ================= 第 6 关 · 谁的：my / your / his / her / Tom's =================
  LEVELS.push({
    id: 6,
    title: "谁的：my / your / his / her",
    sub: "my / your / his / her / Tom's",
    stage: 1,
    ready: true,
    tags: {
      my: { label: "my 和 your 混（我的用 my，你的用 your）", p: "问：「这是谁的？我的，还是你的？」" },
      hh: { label: "his 和 her 混（男的用 his，女的用 her）", p: "问：「说的是男生还是女生？男生的用 his，女生的用 her。」" },
      pron: { label: "把 I / he / she 当成 my / his / her 用", p: "问：「『我的书』里，I 和 my 哪个是『我的』？后面跟名词的要用『的』那个词。」" },
      poss: { label: "Tom's 忘了加 's", p: "问：「汤姆的包，名字后面少了什么？加上 's 就是『…的』。」" },
      whose: { label: "Whose 问句对不上", p: "问：「问的是『谁的』，用哪个词开头？回答里也要说『…的』。」" },
    },
    sets: ["认识", "练熟", "变一变", "变一变2", "混着练", "过关"],
    pools: { 认识: [1], 练熟: [1], 变一变: [2], 变一变2: [3], 混着练: [2, 3, 4], 补练: [1, 2, 3], 过关: [1, 2, 3, 4] },
    learn: {
      认识: [
        E("This is my book.", "my", "这是我的书", "「书是谁的？哪个词告诉你的？」", null),
        E("That is your bag.", "your", "那是你的包", "「包是谁的？」", null),
        E("My dog is big.", "My", "我的狗很大", "「my 后面跟的是什么？」", null),
        R("my · your", "I → my（我的）　　you → your（你的）　　后面一定跟一个名词", "I 是『我』，my 是『我的』；you 是『你』，your 是『你的』", "「你来说说，『我的书』怎么说？『你的包』呢？」他说完再翻这张"),
      ],
      练熟: [E("Is this your pen?", "your", "这是你的笔吗？", "「问的是谁的笔？」", null), E("I like my cat.", "my", "我喜欢我的猫", "「my 后面是什么？」", null)],
      变一变: [E("This is his bag.", "his", "这是他的包", "「说的是男生还是女生？」", null), R("his · her", "he → his（他的）　　she → her（她的）", "男生用 his，女生用 her", "「汤姆是男生，他的包怎么说？艾米呢？」")],
      变一变2: [E("This is Tom's pen.", "Tom's", "这是汤姆的笔", "「汤姆的笔，汤姆后面多了什么？」", null), R("Tom's · Whose", "名字 + 's = 某人的　　问『谁的』用 Whose", "Whose bag is this? — It's Tom's.", "「他问 Whose pen is this? 你说是妈妈的，他怎么答？」")],
      混着练: [E("Her bag is red.", "Her", "她的包是红色的", "「说的是男生还是女生？」", null), E("Whose cat is that? — It's Amy's.", "Amy's", "那是谁的猫？——艾米的", "「回答里 Amy 后面多了什么？」", null)],
    },
    bank: [
      // g1 认识 / 练熟：my / your
      C("my", 1, "This is ___ book.（我的）", "my", ["your", "his"]),
      C("my", 1, "That is ___ bag.（你的）", "your", ["my", "her"]),
      C("my", 1, "___ dog is big.（我的）", "My", ["Your", "Her"]),
      C("my", 1, "___ cat is small.（你的）", "Your", ["My", "His"]),
      C("my", 1, "I have ___ pen.（我的）", "my", ["your", "his"]),
      C("my", 1, "You have ___ pen.（你的）", "your", ["my", "her"]),
      C("my", 1, "This is ___ mom.（我的）", "my", ["your", "his"]),
      C("my", 1, "Is this ___ bag?（你的）", "your", ["my", "her"]),
      C("pron", 1, "I have a dog. ___ dog is big.", "My", ["I", "Me"]),
      C("pron", 1, "You have a bag. ___ bag is red.", "Your", ["You", "Yours"]),
      C("pron", 1, WHICH, "This is my book.", ["This is I book.", "This is me book."]),
      C("pron", 1, WHICH, "That is your pen.", ["That is you pen.", "That is yours pen."]),
      O("my", 1, "This is my bag."),
      O("my", 1, "That is your pen."),
      O("my", 1, "My dog is big."),
      O("my", 1, "Is this your book?"),
      C("my", 1, "___ bag is blue.（你的）", "Your", ["My", "His"]),
      C("my", 1, "I like ___ cat.（我的）", "my", ["your", "her"]),
      C("pron", 1, "I have a ball. ___ ball is red.", "My", ["I", "Me"]),
      C("pron", 1, "You have a cat. ___ cat is big.", "Your", ["You", "Yours"]),
      // g2 变一变：his / her
      C("hh", 2, "Tom is a boy. ___ bag is blue.", "His", ["Her", "He"]),
      C("hh", 2, "Amy is a girl. ___ cat is white.", "Her", ["His", "She"]),
      C("hh", 2, "Dad has a car. ___ car is big.", "His", ["Her", "He"]),
      C("hh", 2, "Mom has a bag. ___ bag is red.", "Her", ["His", "She"]),
      C("hh", 2, "This is Sam. This is ___ dog.", "his", ["her", "he"]),
      C("hh", 2, "This is Lily. This is ___ book.", "her", ["his", "she"]),
      C("hh", 2, "Tom has a dog. ___ dog is small.", "His", ["Her", "Him"]),
      C("hh", 2, "Amy has a pen. ___ pen is new.", "Her", ["His", "She"]),
      C("hh", 2, WHICH, "This is his book.", ["This is he book.", "This is him book."]),
      C("hh", 2, WHICH, "That is her bag.", ["That is she bag.", "That is hers bag."]),
      O("hh", 2, "This is his bag."),
      O("hh", 2, "That is her dog."),
      O("hh", 2, "Her cat is big."),
      O("hh", 2, "Is this his pen?"),
      // g3 变一变2：Tom's / Whose
      C("poss", 3, "This is Tom. This is ___ bag.", "Tom's", ["Tom", "Toms"]),
      C("poss", 3, "Amy has a cat. It is ___ cat.", "Amy's", ["Amy", "Amys"]),
      C("poss", 3, WHICH, "This is Tom's pen.", ["This is Tom pen.", "This is Toms pen."]),
      C("poss", 3, WHICH, "That is Amy's bag.", ["That is Amy bag.", "That is Amys bag."]),
      C("whose", 3, "Whose bag is this? — It's ___.", "Tom's", ["Tom", "Toms"]),
      C("whose", 3, "Whose pen is that? — It's ___.", "Amy's", ["Amy", "Amys"]),
      Q("whose", 3, "Whose book is this?", "It's Sam's.", ["It's Sam.", "It's Sams."]),
      Q("whose", 3, "Whose cat is that?", "It's Lily's.", ["It's Lily.", "It's Lilys."]),
      O("poss", 3, "This is Tom's bag."),
      O("whose", 3, "Whose bag is this?"),
      O("whose", 3, "Whose pen is that?"),
      O("poss", 3, "It's Amy's cat."),
      C("whose", 3, "___ bag is this?", "Whose", ["Who", "Who's"]),
      C("whose", 3, "___ pen is that?", "Whose", ["Who", "Who's"]),
      // g4 混着练
      C("hh", 4, "Tom is a boy. ___ sister is Amy.", "His", ["Her", "He"]),
      C("hh", 4, "Amy is a girl. ___ brother is Tom.", "Her", ["His", "She"]),
      C("my", 4, "This is my cat. That is ___ cat.（你的）", "your", ["my", "his"]),
      C("poss", 4, "This is Dad. That is ___ car.", "Dad's", ["Dad", "Dads"]),
      C("hh", 4, WHICH, "His mom is nice.", ["He mom is nice.", "Him mom is nice."]),
      O("hh", 4, "Her bag is on the bed."),
      O("poss", 4, "Is that Tom's dog?"),
      C("poss", 4, "Tom's bag is big. ___ bag is small.（Amy 的）", "Amy's", ["Amy", "Amys"]),
      C("hh", 4, "Lily is a girl. This is ___ cat.", "her", ["his", "she"]),
      C("my", 4, "Is this ___ pen?（对你说）", "your", ["my", "his"]),
      C("hh", 4, "Tom has a ball. It is ___ ball.", "his", ["her", "he"]),
      C("whose", 4, "Whose dog is that? — It's ___.（Sam 的）", "Sam's", ["Sam", "Sams"]),
      // 开口说 / 找句子
      S("my", "拿起自己的书，说：这是我的书。", "This is my book.", "他拿着自己的东西说，用 my。"),
      S("my", "指着家长的包，说：那是你的包。", "That is your bag.", "他指着你的东西说，用 your。"),
      S("hh", "指着爸爸的杯子，对妈妈说：这是他的杯子。", "This is his cup.", "男的用 his。"),
      S("hh", "指着妈妈的包，对爸爸说：这是她的包。", "This is her bag.", "女的用 her。"),
      S("whose", "拿起一个东西问家长：这是谁的笔？家长答：It's Dad's.", "Whose pen is this?", "你每次换一个家人的名字答。"),
      S("poss", "说一句关于家人的：这是妈妈的包。", "This is Mom's bag.", "名字后面要有 's。"),
      F("my", "在读过的书里，找一句里有 my 或 your 的话。", "看后面是不是跟着一个名词。"),
      F("hh", "在读过的书里，找一句里有 his 或 her 的话。", "看说的是男生还是女生。"),
      F("poss", "在读过的书里，找一个「名字 + 's」。", "有 Whose 问句的话更好。"),
    ],
  });

  // ================= 第 17 关 · 人称：I / we / you / he she it / they（路线图排在第 1 关后面） =================
  // 编号 17～19 是后补的代词三关：老编号与题号不能动，所以新关排在 16 后面，路线图顺序由 STAGES 决定。
  // 这一段只用 am / is / are，不出现动作词。
  LEVELS.push({
    id: 17,
    title: "人称：I / you / he / they",
    sub: "I / we / you / he / she / it / they",
    stage: 1,
    ready: true,
    tags: {
      first: {
        label: "说自己、说「我和别人」没用 I / we",
        p: "问：「说话的人在不在里面？有说话的人自己，就是第一人称：一个人说 I，我和别人一起说 we。」",
      },
      second: {
        label: "对面那个人没用 you",
        p: "问：「这句话是在跟谁说？对着说话的那个人，用 you；一个人、好几个人都是 you。」",
      },
      third: {
        label: "说别人 / 别的东西，he / she / it 选错",
        p: "问：「说的是男生、女生，还是一个东西？男生 he，女生 she，东西 it。」",
      },
      plural: {
        label: "好几个人 / 好几个东西没用 they",
        p: "问：「说的是一个，还是好几个？不是我们、也不是你，好几个就是 they。」",
      },
      group: {
        label: "「名字 + 名字」换成人称换错（we / they）",
        p: "问：「这几个人里有没有说话的『我』？有就是 we，没有就是 they。」",
      },
      be: {
        label: "人称后面的 am / is / are 选错",
        p: "问：「I 用 am，you、we、they 用 are，he、she、it 用 is。你来背一遍。」",
      },
    },
    sets: ["认识", "练熟", "变一变", "变一变2", "混着练", "过关"],
    pools: {
      认识: [1],
      练熟: [1],
      变一变: [2],
      变一变2: [3],
      混着练: [2, 3, 4],
      补练: [1, 2, 3],
      过关: [1, 2, 3, 4],
    },
    learn: {
      认识: [
        E(
          "I am Tom.",
          "I",
          "我是汤姆",
          "「他在说谁？说话的人在说自己吗？」",
          null,
        ),
        E(
          "We are friends.",
          "We",
          "我们是朋友",
          "「说话的人在不在里面？是一个人，还是好几个人？」",
          null,
        ),
        E(
          "They are nine.",
          "They",
          "他们九岁",
          "「说的人在不在他们里面？是一个，还是好几个？」",
          null,
        ),
        R(
          "人称：谁在说，说给谁，说的谁",
          "第一人称（说自己）：I / we　　第二人称（说对面的人）：you　　第三人称（说别人、说东西）：he / she / it / they",
          "说话的人 = 第一人称；对着说 = 第二人称；说别人 = 第三人称",
          "「让他说：说自己用哪个？对着你说用哪个？说爸爸呢？说好几只猫呢？」他说完再翻这张",
        ),
      ],
      练熟: [
        E(
          "You are my friend.",
          "You",
          "你是我的朋友",
          "「他在对谁说话？」",
          null,
        ),
        E(
          "She is nine.",
          "She",
          "她九岁",
          "「说的是一个人，是男生还是女生？」",
          null,
        ),
      ],
      变一变: [
        E(
          "Tom and I are friends.",
          "Tom and I",
          "汤姆和我是朋友（合起来就是 we）",
          "「说话的『我』在不在里面？在，就用哪个词？」",
          null,
        ),
        R(
          "名字 + 名字，换成哪个词",
          "Tom and I → we　　Tom and Amy → they　　the cats → they　　you 一个人、好几个人都是 you",
          "有『我』就是 we，没有『我』就是 they",
          "「Tom and I 换成一个词是什么？Tom and Amy 呢？」",
        ),
      ],
      变一变2: [
        E(
          "The box is big. It is blue.",
          "It",
          "盒子很大。它是蓝色的",
          "「前一句说的是什么？换成哪个词？」",
          null,
        ),
        R(
          "一个人、一个东西、好几个",
          "男生 → he　　女生 → she　　一个东西 → it　　好几个 → they",
          "he、she、it 是一个；they 是好几个",
          "「Dad 换成哪个词？the box 呢？the cats 呢？」",
        ),
      ],
      混着练: [
        E(
          "Mom and I are at home. We are happy.",
          "We",
          "妈妈和我在家。我们很高兴",
          "「Mom and I 换成哪个词？」",
          null,
        ),
        E(
          "The cats are small. They are cute.",
          "They",
          "猫很小。它们很可爱",
          "「the cats 是一个还是好几个？」",
          null,
        ),
      ],
    },
    bank: [
      // g1 认识 / 练熟：选对人称
      C("first", 1, "___ am nine.", "I", ["We", "They"]),
      C("first", 1, "I am Sam. ___ am a boy.", "I", ["He", "We"]),
      C("first", 1, "Tom and I are friends. ___ are nine.", "We", [
        "They",
        "You",
      ]),
      C("first", 1, "Mom and I are at home. ___ are happy.", "We", [
        "They",
        "You",
      ]),
      C("second", 1, "Dad, ___ are tall.", "you", ["I", "she"]),
      C("second", 1, "___ are my friend.（对一个人说）", "You", ["I", "He"]),
      C("third", 1, "Tom is a boy. ___ is nine.", "He", ["She", "It"]),
      C("third", 1, "Amy is a girl. ___ is nine.", "She", ["He", "It"]),
      C("third", 1, "The box is big. ___ is blue.", "It", ["He", "She"]),
      C("third", 1, "My mom is nice. ___ is a nurse.", "She", ["He", "It"]),
      C("third", 1, "My dad is tall. ___ is a teacher.", "He", ["She", "It"]),
      C("plural", 1, "Tom and Amy are friends. ___ are nine.", "They", [
        "We",
        "He",
      ]),
      C("plural", 1, "The cats are small. ___ are cute.", "They", ["It", "We"]),
      C("plural", 1, "The boxes are big. ___ are blue.", "They", ["It", "She"]),
      O("be", 1, "We are friends."),
      O("be", 1, "They are nine."),
      O("be", 1, "She is my aunt."),
      // g2 变一变：人称 + am / is / are；you 一个、好几个
      C("be", 2, "We ___ friends.", "are", ["is", "am"]),
      C("be", 2, "They ___ nine.", "are", ["is", "am"]),
      C("be", 2, "She ___ my aunt.", "is", ["are", "am"]),
      C("be", 2, "It ___ a box.", "is", ["are", "am"]),
      C("be", 2, "I ___ happy.", "am", ["is", "are"]),
      C("be", 2, "Tom and I ___ nine.", "are", ["is", "am"]),
      C("be", 2, "Tom and Amy ___ nine.", "are", ["is", "am"]),
      C("be", 2, "The cats ___ small.", "are", ["is", "am"]),
      C("be", 2, "He ___ my friend.", "is", ["are", "am"]),
      C("second", 2, "___ are nine.（对一个人说）", "You", ["He", "I"]),
      C("second", 2, "___ are my friends.（对好几个朋友说）", "You", [
        "I",
        "He",
      ]),
      C("second", 2, WHICH, "You are nine.", ["You is nine."]),
      C("second", 2, WHICH, "You are friends.", ["You am friends."]),
      C("group", 2, WHICH, "Tom and I are friends.", ["Tom and I is friends."]),
      C("group", 2, WHICH, "Tom and Amy are nine.", ["Tom and Amy is nine."]),
      // g3 变一变2：换成一个词
      C("group", 3, "Tom and I = ___", "we", ["they", "you"]),
      C("group", 3, "Mom and I = ___", "we", ["they", "you"]),
      C("group", 3, "Amy and I = ___", "we", ["they", "she"]),
      C("group", 3, "Tom and Amy = ___", "they", ["we", "you"]),
      C("group", 3, "Dad and Mom = ___", "they", ["we", "you"]),
      C("group", 3, "Sam and Tom = ___", "they", ["we", "he"]),
      C("plural", 3, "The cats = ___", "they", ["it", "we"]),
      C("plural", 3, "The pens = ___", "they", ["it", "we"]),
      C("third", 3, "My dad = ___", "he", ["she", "it"]),
      C("third", 3, "My mom = ___", "she", ["he", "it"]),
      C("third", 3, "The box = ___", "it", ["he", "she"]),
      C("third", 3, "Tom = ___", "he", ["she", "it"]),
      C("third", 3, "Amy = ___", "she", ["he", "it"]),
      C("third", 3, "The ball = ___", "it", ["he", "she"]),
      O("group", 3, "Tom and I are friends."),
      O("group", 3, "Tom and Amy are nine."),
      // g4 混着练
      C("group", 4, "Amy and I are friends. ___ are six.", "We", [
        "They",
        "You",
      ]),
      C("group", 4, "Sam and Tom are boys. ___ are nine.", "They", [
        "We",
        "He",
      ]),
      C("first", 4, "I am Amy. ___ am a girl.", "I", ["She", "We"]),
      C("third", 4, "Tom is my friend. ___ is nine.", "He", ["She", "They"]),
      C("plural", 4, "The pens are red. ___ are new.", "They", ["It", "We"]),
      C("be", 4, "Tom and I ___ at home.", "are", ["is", "am"]),
      C("be", 4, "My cat is small. It ___ cute.", "is", ["are", "am"]),
      C("second", 4, "Mom, ___ are nice.", "you", ["I", "he"]),
      C("group", 4, WHICH, "We are nine.", ["We is nine."]),
      O("third", 4, "He is my brother."),
      // 开口说 / 找句子
      S(
        "group",
        "指着自己和朋友（或家人），说：我们是朋友。",
        "We are friends.",
        "有『我』在里面，用 we。",
      ),
      S(
        "plural",
        "指着爸爸和妈妈，对别人说：他们是我的爸爸妈妈。",
        "They are my mom and dad.",
        "说别人、好几个，用 they。",
      ),
      S(
        "third",
        "指着妈妈，说：她是我的妈妈。",
        "She is my mom.",
        "一个女生，用 she。",
      ),
      F(
        "first",
        "在读过的书里，找一句里有 I 或 we 的话。",
        "问他：这是说话的人在说自己吗？",
      ),
      F(
        "third",
        "在读过的书里，找一句里有 he / she / they 的话。",
        "问他：这说的是谁？是一个还是好几个？",
      ),
      F(
        "second",
        "在读过的书里，找一句里有 you 的话。",
        "问他：这是在对谁说话？",
      ),
    ],
  });

  // ================= 第 18 关 · 宾格：me / us / him / her / them（for / with 后面） =================
  // 这一段只用 am / is / are：宾格靠 for / with 带出，不出现动作词。
  LEVELS.push({
    id: 18,
    title: "宾格：me / him / them",
    sub: "跟在 for / with 后面",
    stage: 1,
    ready: true,
    tags: {
      mu: {
        label: "for / with 后面没用 me / us",
        p: "问：「for 后面说的是『我』，要换成哪个？说『我们』呢？I、we 只能放在句子开头。」",
      },
      hht: {
        label: "for / with 后面没用 him / her / them",
        p: "问：「说的是一个男生、一个女生，还是好几个人？男生 him，女生 her，好几个 them。」",
      },
      subj: {
        label:
          "该用 I / he / she / they 的地方用了 me / him / her / them（或反过来）",
        p: "问：「这个词在句子开头做主人，还是在 for / with 后面？开头用 I、he、she、they、we，后面用 me、him、her、them、us。」",
      },
      swap: {
        label: "把名字换成宾格换错",
        p: "问：「名字是男生、女生，还是好几个人？换成对应的那个词：him、her、them；有『我』就是 us。」",
      },
      same: {
        label: "you / it 不用变，却乱换了",
        p: "问：「you 和 it 在 for / with 后面长得和前面一样，不用变。」",
      },
    },
    sets: ["认识", "练熟", "变一变", "变一变2", "混着练", "过关"],
    pools: {
      认识: [1],
      练熟: [1],
      变一变: [2],
      变一变2: [3],
      混着练: [2, 3, 4],
      补练: [1, 2, 3],
      过关: [1, 2, 3, 4],
    },
    learn: {
      认识: [
        E(
          "It is for me.",
          "me",
          "这是给我的",
          "「for 后面说的是谁？是 I，还是 me？」",
          null,
        ),
        E(
          "The cake is for us.",
          "us",
          "蛋糕是给我们的",
          "「给谁的？是一个人，还是好几个？」",
          null,
        ),
        E(
          "Tom is with them.",
          "them",
          "汤姆和他们在一起",
          "「with 后面是几个人？」",
          null,
        ),
        R(
          "跟在 for / with 后面，换一张脸",
          "I → me　　we → us　　he → him　　she → her　　they → them",
          "I、we、he、she、they 站在句子开头；for / with 后面要换成 me、us、him、her、them",
          "「说自己，句子开头说 I，for 后面说什么？」他说完再翻这张",
        ),
      ],
      练熟: [
        E(
          "The bag is for him.",
          "him",
          "包是给他的",
          "「给谁的？男生还是女生？」",
          null,
        ),
        E(
          "Amy is with her.",
          "her",
          "艾米和她在一起",
          "「with 后面是男生还是女生？」",
          null,
        ),
      ],
      变一变: [
        E(
          "The cake is for Tom. It is for him.",
          "him",
          "蛋糕是给汤姆的。是给他的",
          "「Tom 换成哪个词？」",
          null,
        ),
        R(
          "名字换成宾格",
          "Tom → him　　Amy → her　　Tom and Amy → them　　Tom and me → us",
          "男生 him，女生 her，好几个 them，有『我』是 us",
          "「Tom 放在 for 后面换成什么？Tom and me 呢？」",
        ),
      ],
      变一变2: [
        E(
          "The cake is for you.",
          "you",
          "蛋糕是给你的",
          "「you 和 me 一样要变吗？」",
          null,
        ),
        R(
          "开头 / 后面，你和它不变",
          "开头：I　we　he　she　they　　for / with 后面：me　us　him　her　them　　you 和 it 前后都不变",
          "只有 you 和 it 前后长得一样",
          "「你自己说一句 for 开头的，我听你用对了没有。」",
        ),
      ],
      混着练: [
        E(
          "Dad is with us.",
          "us",
          "爸爸和我们在一起",
          "「with 后面是『我们』，要用哪个词？」",
          null,
        ),
        E(
          "It is for them.",
          "them",
          "这是给他们的",
          "「给的是一个人，还是好几个？」",
          null,
        ),
      ],
    },
    bank: [
      // g1 认识 / 练熟：me us him her them（for / with 后面；括号里是中文意思）
      C("mu", 1, "It is for ___.（我）", "me", ["I", "him"]),
      C("mu", 1, "The cake is for ___.（我）", "me", ["I", "her"]),
      C("mu", 1, "Tom is with ___.（我）", "me", ["I", "them"]),
      C("mu", 1, "The cake is for ___.（我们）", "us", ["we", "them"]),
      C("mu", 1, "Amy is with ___.（我们）", "us", ["we", "her"]),
      C("mu", 1, "It is for ___.（我们）", "us", ["we", "him"]),
      C("hht", 1, "The bag is for ___.（他）", "him", ["he", "her"]),
      C("hht", 1, "Amy is with ___.（他）", "him", ["he", "them"]),
      C("hht", 1, "It is for ___.（他）", "him", ["he", "her"]),
      C("hht", 1, "The book is for ___.（她）", "her", ["she", "him"]),
      C("hht", 1, "Tom is with ___.（她）", "her", ["she", "them"]),
      C("hht", 1, "It is for ___.（她）", "her", ["she", "him"]),
      C("hht", 1, "The pen is for ___.（他们）", "them", ["they", "us"]),
      C("hht", 1, "Sam is with ___.（他们）", "them", ["they", "us"]),
      C("hht", 1, "It is for ___.（她们）", "them", ["they", "us"]),
      O("mu", 1, "It is for me."),
      O("hht", 1, "Tom is with them."),
      O("mu", 1, "The cake is for us."),
      // g2 变一变：名字换成宾格；开头还是后面
      C("swap", 2, "The cake is for Tom. It is for ___.", "him", ["he", "her"]),
      C("swap", 2, "The cake is for Amy. It is for ___.", "her", [
        "she",
        "him",
      ]),
      C("swap", 2, "The cake is for Tom and Amy. It is for ___.", "them", [
        "they",
        "us",
      ]),
      C("swap", 2, "The cake is for Tom and me. It is for ___.", "us", [
        "we",
        "them",
      ]),
      C("swap", 2, "The bag is for Mom. It is for ___.", "her", ["she", "him"]),
      C("swap", 2, "The bag is for Dad. It is for ___.", "him", ["he", "her"]),
      C("swap", 2, "Sam is with Tom. Sam is with ___.", "him", ["he", "them"]),
      C("swap", 2, "Amy is with Mom and Dad. Amy is with ___.", "them", [
        "they",
        "her",
      ]),
      C("swap", 2, "Tom is with Amy. Tom is with ___.", "her", ["she", "him"]),
      C("swap", 2, "Mom is with Sam and me. Mom is with ___.", "us", [
        "we",
        "them",
      ]),
      C("subj", 2, "Amy is a girl. ___ is nine.", "She", ["Her", "Him"]),
      C("subj", 2, "Tom is a boy. ___ is my friend.", "He", ["Him", "Her"]),
      C("subj", 2, "Tom and Amy are here. ___ are nine.", "They", [
        "Them",
        "Him",
      ]),
      C("subj", 2, WHICH, "It is for me.", ["It is for I."]),
      C("subj", 2, WHICH, "Tom is with them.", ["Tom is with they."]),
      C("subj", 2, WHICH, "The cake is for us.", ["The cake is for we."]),
      C("subj", 2, WHICH, "She is with him.", ["She is with he."]),
      // g3 变一变2：you / it 不变；开头 / 后面
      C("same", 3, "The cake is for ___.（你）", "you", ["me", "him"]),
      C("same", 3, "Mom is with ___.（你）", "you", ["me", "her"]),
      C("same", 3, "The book is for ___.（你们）", "you", ["us", "them"]),
      C("same", 3, WHICH, "It is for you.", ["It is for yous."]),
      C("subj", 3, "___ is my friend.（他）", "He", ["Him", "Her"]),
      C("subj", 3, "Dad is with ___.（她）", "her", ["she", "him"]),
      C("subj", 3, "___ are friends.（我们）", "We", ["Us", "Them"]),
      C("subj", 3, "Dad is with ___.（我们）", "us", ["we", "them"]),
      C("subj", 3, "___ are nine.（他们）", "They", ["Them", "Us"]),
      C("subj", 3, "Sam is with ___.（我）", "me", ["I", "him"]),
      C("subj", 3, "The cake is for ___.（他们）", "them", ["they", "us"]),
      C("subj", 3, "___ am nine.（我）", "I", ["Me", "Him"]),
      C("mu", 3, "It is for ___ and Tom.（我）", "me", ["I", "us"]),
      C("subj", 3, WHICH, "It is for him.", ["It is for he."]),
      C("subj", 3, WHICH, "Tom is with her.", ["Tom is with she."]),
      C("subj", 3, WHICH, "They are my friends.", ["Them are my friends."]),
      C("subj", 3, WHICH, "We are friends.", ["Us are friends."]),
      // g4 混着练
      C("subj", 4, "My sister is nine. The book is for ___.", "her", [
        "she",
        "him",
      ]),
      C("subj", 4, "My brother is six. ___ is my friend.", "He", [
        "Him",
        "Her",
      ]),
      C("swap", 4, "The cake is for Dad and Mom. It is for ___.", "them", [
        "they",
        "us",
      ]),
      C("swap", 4, "Amy is with Tom and me. Amy is with ___.", "us", [
        "we",
        "them",
      ]),
      C("subj", 4, "Tom and I are nine. ___ are friends.", "We", [
        "Us",
        "They",
      ]),
      C("mu", 4, "The pen is for ___.（我）", "me", ["I", "us"]),
      C("same", 4, "Dad is with ___.（你们）", "you", ["us", "them"]),
      C("subj", 4, WHICH, "Sam is with us.", ["Sam is with we."]),
      C("subj", 4, WHICH, "The cake is for them.", ["The cake is for they."]),
      O("hht", 4, "Tom is with her."),
      // 开口说 / 找句子
      S(
        "same",
        "把一个杯子递给家长，说：这个是给你的。",
        "This is for you.",
        "对面的人用 you，for 后面也不变。",
      ),
      S(
        "mu",
        "指着自己的杯子，说：这个是给我的。",
        "It is for me.",
        "for 后面说自己，用 me，不用 I。",
      ),
      S(
        "hht",
        "指着爸爸，说：这个蛋糕是给他的。",
        "The cake is for him.",
        "男生用 him。",
      ),
      F(
        "mu",
        "在读过的书里，找一句里有 me 或 us 的话。",
        "问他：这个词在句子开头，还是在后面？",
      ),
      F(
        "hht",
        "在读过的书里，找一句里有 him / her / them 的话。",
        "问他：这说的是谁？",
      ),
      F(
        "subj",
        "在读过的书里，找一个 for 或 with 后面跟着的小词。",
        "看它是不是 me、us、him、her、them。",
      ),
    ],
  });

  // ================= 第 19 关 · 物主代词全表：our / their / its · mine / yours / hers / ours / theirs =================
  // 这一段只用 am / is / are。我的 / 你的 / 他的 / 她的 my your his her 已在第 6 关学过，这里补全并加上「后面不跟名词」的那一族。
  LEVELS.push({
    id: 19,
    title: "物主：our / their / mine",
    sub: "后面跟名词 / 后面不跟名词",
    stage: 1,
    ready: true,
    tags: {
      adj: {
        label: "our / their / its 选错（后面跟名词的那一族）",
        p: "问：「后面跟着名词，要用『…的』那个词：我们的 our，他们的 their，它的 its。」",
      },
      its: {
        label: "its 和 it's 分不清",
        p: "问：「it's 是 it is 的缩写，能拆成两个词吗？能拆就用 it's；表示『它的』用 its，后面跟名词。」",
      },
      mine: {
        label: "后面不跟名词时没用 mine / yours / hers / ours / theirs",
        p: "问：「这个词后面还跟名词吗？不跟，就要用带 s 的那一族：mine、yours、hers、ours、theirs。」",
      },
      pair: {
        label: "my / mine 这类成对的词用混",
        p: "问：「后面跟名词用 my，后面没有名词用 mine；其他也一样。」",
      },
      four: {
        label: "四张脸（主格 / 宾格 / 跟名词 / 不跟名词）用混",
        p: "问：「这个词在句子开头，在 for / with 后面，在名词前面，还是单独站着？四张脸各用哪个词？」",
      },
    },
    sets: ["认识", "练熟", "变一变", "变一变2", "混着练", "过关"],
    pools: {
      认识: [1],
      练熟: [1],
      变一变: [2],
      变一变2: [3],
      混着练: [2, 3, 4],
      补练: [1, 2, 3],
      过关: [1, 2, 3, 4],
    },
    learn: {
      认识: [
        E(
          "This is our house.",
          "our",
          "这是我们的房子",
          "「房子是谁的？一个人的，还是我们的？」",
          null,
        ),
        E(
          "That is their dog.",
          "their",
          "那是他们的狗",
          "「狗是谁的？一个人的，还是好几个人的？」",
          null,
        ),
        E(
          "The cat is here. Its bed is here.",
          "Its",
          "猫在这里。它的床在这里",
          "「床是谁的？是猫的，用哪个词？」",
          null,
        ),
        R(
          "后面跟名词：我们的 · 他们的 · 它的",
          "we → our　　they → their　　it → its　　（my　your　his　her 在「谁的」那关学过）",
          "our、their、its 后面一定跟一个名词",
          "「我们的房子怎么说？他们的狗呢？」他说完再翻这张",
        ),
      ],
      练熟: [
        E(
          "These are our books.",
          "our",
          "这些是我们的书",
          "「our 后面跟的是什么？」",
          null,
        ),
        E(
          "Their bag is red.",
          "Their",
          "他们的包是红色的",
          "「包是谁的？」",
          null,
        ),
      ],
      变一变: [
        E(
          "It's a cat.",
          "It's",
          "它是一只猫（It's = It is）",
          "「It's 能拆成哪两个词？」",
          null,
        ),
        R(
          "its 和 it's",
          "its = 它的（后面跟名词）　　it's = it is（能拆成两个词）",
          "能拆成 it is 就用 it's；说『它的』就用 its",
          "「It's a ball. 拆开是 It is a ball，对吗？Its ball？」",
        ),
      ],
      变一变2: [
        E(
          "This is my pen. This pen is mine.",
          "mine",
          "这是我的笔。这支笔是我的",
          "「mine 后面还有名词吗？」",
          null,
        ),
        R(
          "后面不跟名词：mine · yours · hers · ours · theirs",
          "my → mine　　your → yours　　her → hers　　our → ours　　their → theirs　　his 不变",
          "后面不跟名词，就换成带 s 的那一族",
          "「This is my book.，换成 This book is ___. 填什么？」",
        ),
      ],
      混着练: [
        E(
          "The pink bag is hers.",
          "hers",
          "粉色的包是她的",
          "「hers 后面有名词吗？」",
          null,
        ),
        R(
          "代词四张脸",
          "主格（站开头）：I　you　he　she　it　we　they　　宾格（for / with 后面）：me　you　him　her　it　us　them　　跟名词：my　your　his　her　its　our　their　　不跟名词：mine　yours　his　hers　—　ours　theirs",
          "一个人有四张脸：开头、for 后面、名词前面、单独站着",
          "「说『我』：开头用什么？for 后面呢？『我的』呢？单独站着呢？」",
        ),
      ],
    },
    bank: [
      // g1 认识 / 练熟：our / their / its（后面跟名词）
      C("adj", 1, "This is ___ cat.（我们的）", "our", ["we", "their"]),
      C("adj", 1, "That is ___ house.（我们的）", "our", ["we", "their"]),
      C("adj", 1, "These are ___ books.（我们的）", "our", ["us", "their"]),
      C("adj", 1, "___ bag is blue.（我们的）", "Our", ["We", "Their"]),
      C("adj", 1, "Tom and Amy are here. This is ___ dog.", "their", [
        "they",
        "them",
      ]),
      C("adj", 1, "Dad and Mom are here. That is ___ car.", "their", [
        "they",
        "them",
      ]),
      C("adj", 1, "These are ___ books.（他们的）", "their", ["they", "our"]),
      C("adj", 1, "___ bag is red.（他们的）", "Their", ["They", "Our"]),
      C("adj", 1, "The cat is small. ___ bed is small.", "Its", [
        "It",
        "Their",
      ]),
      C("adj", 1, "The bird is here. This is ___ egg.", "its", ["it", "their"]),
      C("adj", 1, "The dog is big. ___ ball is red.", "Its", ["It", "Their"]),
      C("adj", 1, "The box is here. ___ top is blue.", "Its", ["It", "Their"]),
      C("adj", 1, "This is ___ pen.（我的）", "my", ["me", "our"]),
      C("adj", 1, "That is ___ bag.（你的）", "your", ["you", "our"]),
      O("adj", 1, "This is our house."),
      O("adj", 1, "That is their dog."),
      O("adj", 1, "Its bed is big."),
      // g2 变一变：its 和 it's
      C("its", 2, "___ a ball.（It is）", "It's", ["Its"]),
      C("its", 2, "___ bed is small.（猫的床）", "Its", ["It's"]),
      C("its", 2, "___ my bag.（It is）", "It's", ["Its"]),
      C("its", 2, "The ball is red. ___ color is red.", "Its", ["It's"]),
      C("its", 2, "The cat is here. ___ bed is here.", "Its", ["It's"]),
      C("its", 2, "___ blue.（It is）", "It's", ["Its"]),
      C("its", 2, "___ tail is long.（狗的尾巴）", "Its", ["It's"]),
      C("its", 2, "It's = It ___", "is", ["are", "am"]),
      C("its", 2, WHICH, "It's a dog.", ["Its a dog."]),
      C("its", 2, WHICH, "Its bag is blue.", ["It's bag is blue."]),
      C("its", 2, WHICH, "It's blue.", ["Its blue."]),
      C("its", 2, WHICH, "It's my bag.", ["Its my bag."]),
      C("adj", 2, "Tom and Amy are here. ___ bag is blue.", "Their", [
        "Its",
        "They",
      ]),
      O("its", 2, "It's a cat."),
      O("its", 2, "Its bag is blue."),
      // g3 变一变2：mine yours hers ours theirs（后面不跟名词）
      C("pair", 3, "This is my pen. This pen is ___.", "mine", ["my", "me"]),
      C("pair", 3, "That is your bag. That bag is ___.", "yours", [
        "your",
        "you",
      ]),
      C("pair", 3, "This is her book. This book is ___.", "hers", [
        "her",
        "him",
      ]),
      C("pair", 3, "This is our house. This house is ___.", "ours", [
        "our",
        "us",
      ]),
      C("pair", 3, "That is their car. That car is ___.", "theirs", [
        "their",
        "them",
      ]),
      C("pair", 3, "This is his bag. This bag is ___.", "his", ["him", "he"]),
      C("mine", 3, "The bag is ___.（我的）", "mine", ["my", "me"]),
      C("mine", 3, "The red pen is ___.（你的）", "yours", ["your", "you"]),
      C("mine", 3, "The big house is ___.（我们的）", "ours", ["our", "us"]),
      C("mine", 3, "The blue car is ___.（他们的）", "theirs", [
        "their",
        "them",
      ]),
      C("mine", 3, "The pink bag is ___.（她的）", "hers", ["her", "she"]),
      C("mine", 3, "Is this bag yours? — Yes, it is ___.", "mine", [
        "my",
        "me",
      ]),
      C("mine", 3, "Whose pen is that? — It's ___.（你的）", "yours", [
        "your",
        "you",
      ]),
      C("pair", 3, "This is ___ bag.（我的）", "my", ["mine", "me"]),
      C("pair", 3, "This bag is ___.（我的）", "mine", ["my", "me"]),
      C("pair", 3, "This is ___ pen.（你的）", "your", ["yours", "you"]),
      C("pair", 3, "That pen is ___.（你的）", "yours", ["your", "you"]),
      // g4 混着练：四张脸
      C("four", 4, "___ is my friend.（他）", "He", ["Him", "His"]),
      C("four", 4, "The cake is for ___.（他）", "him", ["he", "his"]),
      C("four", 4, "This is ___ bag.（他的）", "his", ["he", "him"]),
      C("four", 4, "___ are friends.（我们）", "We", ["Us", "Our"]),
      C("four", 4, "Sam is with ___.（我们）", "us", ["we", "ours"]),
      C("four", 4, "This is ___ house.（我们的）", "our", ["us", "ours"]),
      C("four", 4, "The old house is ___.（我们的）", "ours", ["our", "us"]),
      C("four", 4, "The bird is here. ___ egg is white.", "Its", [
        "It's",
        "Them",
      ]),
      C("four", 4, "___ are my friends.（他们）", "They", ["Them", "Their"]),
      C("four", 4, "The book is for ___.（他们）", "them", ["they", "theirs"]),
      C("four", 4, "The big car is ___.（他们的）", "theirs", [
        "their",
        "them",
      ]),
      C("four", 4, WHICH, "This book is mine.", ["This book is my."]),
      // 开口说 / 找句子
      S(
        "pair",
        "拿起自己的书，说：这是我的书。再说：这本书是我的。",
        "This is my book. This book is mine.",
        "先说跟名词的，再说单独站着的。",
      ),
      S(
        "adj",
        "指着你们一家的房子照片，说：这是我们的家。",
        "This is our house.",
        "我们的 = our。",
      ),
      S(
        "mine",
        "指着家长的杯子，说：这个杯子是你的。",
        "This cup is yours.",
        "后面没有名词，用 yours。",
      ),
      F(
        "adj",
        "在读过的书里，找一句里有 our / their / its 的话。",
        "看它后面是不是跟着一个名词。",
      ),
      F(
        "mine",
        "在读过的书里，找一句里有 mine / yours / hers / ours / theirs 的话。",
        "看后面还有没有名词。",
      ),
      F(
        "its",
        "在读过的书里，找一个 it's 或 its，说说它是哪一种。",
        "能拆成 it is 的是 it's。",
      ),
    ],
  });

    // ================= 第 2、3 段：只登记 id 与标题（没有内容，路线图上显示「没学」） =================
  const PLAN = [
    [7, "have got / has got", "某人有", 2],
    [8, "There is / There are", "某处有；there 的第二个用法", 2],
    [9, "can / can't", "会不会做", 2],
    [10, "Let's… / Don't…", "一起做 / 别做", 2],
    [11, "is playing", "正在做", 3],
    [12, "Is he playing? · -ing 怎么拼", "正在做的问句和拼写", 3],
    [13, "I like / He likes", "经常做", 3],
    [14, "don't / doesn't · Do / Does", "否定和提问", 3],
    [15, "用 be 还是用 do", "混在一起练", 3],
    [16, "总复习过关", "", 3],
  ];
  PLAN.forEach((r) => LEVELS.push({ id: r[0], title: r[1], sub: r[2], stage: r[3], ready: false, tags: {}, sets: [], pools: {}, learn: {}, bank: [] }));

  const STAGES = [
    { id: 1, title: "是什么、在哪里", note: "只用 am / is / are，不出现动作词", levels: [1, 17, 2, 3, 4, 5, 6, 18, 19] }, // 17～19 是后补的代词三关，编号排在最后、路线图里插在这里
    { id: 2, title: "有什么、会什么", note: "第一期不写内容", levels: [7, 8, 9, 10] },
    { id: 3, title: "做什么", note: "第一期不写内容", levels: [11, 12, 13, 14, 15, 16] },
  ];

  // ================= 摸底 27 题（每关 3 题，格式同 c2 / c3） =================
  const P = (lv, tag, q, a, w, scene) => Object.assign(C(tag, 0, q, a, w, scene), { lv });
  const PLACEMENT = [
    P(1, "iam", "___ am nine.", "I", ["You", "He"]),
    P(1, "youare", "You ___ tall.", "are", ["is", "am"]),
    P(1, "heis", "She ___ my aunt.", "is", ["are", "am"]),
    P(17, "first", "Tom and I are friends. ___ are nine.", "We", ["They", "You"]),
    P(17, "third", "Amy is a girl. ___ is nine.", "She", ["He", "It"]),
    P(17, "plural", "The cats are small. ___ are cute.", "They", ["It", "We"]),
    P(2, "negform", "It is a cat. It ___ a dog.", "isn't", ["aren't", "am not"]),
    P(2, "qform", "___ she a nurse?", "Is", ["Are", "Am"]),
    P(2, "ans", "Is it a dog? — No, ___.", "it isn't", ["it not", "it aren't"]),
    P(3, "art", "It is ___ egg.", "an", ["a"]),
    P(3, "es", "one box → two ___", "boxes", ["boxs", "box"]),
    P(3, "isare", "Two dogs ___ big.", "are", ["is"]),
    P(4, "ths", "___ is a cat.", "This", ["That"], "cat-near"),
    P(4, "tt", "___ are birds.", "Those", ["These"], "birds-far"),
    P(4, "plur", "___ are pens.", "These", ["This", "That"]),
    P(5, "ht", "The ball is ___.", "there", ["here"], "ball-far"),
    P(5, "wq", "___ is my bag?", "Where", ["Here", "There"]),
    P(5, "prep", "The cat is ___ the bed.", "under", ["in", "on"], "cat-under-bed"),
    P(6, "my", "This is ___ book.（我的）", "my", ["your", "his"]),
    P(6, "hh", "Amy is a girl. ___ cat is white.", "Her", ["His", "She"]),
    P(6, "poss", "This is Tom. This is ___ bag.", "Tom's", ["Tom", "Toms"]),
    P(18, "mu", "The cake is for ___.（我）", "me", ["I", "him"]),
    P(18, "hht", "Amy is with ___.（他）", "him", ["he", "them"]),
    P(18, "swap", "The cake is for Tom and Amy. It is for ___.", "them", ["they", "us"]),
    P(19, "adj", "This is ___ house.（我们的）", "our", ["we", "their"]),
    P(19, "its", "The cat is here. ___ bed is here.", "Its", ["It's"]),
    P(19, "mine", "This is my pen. This pen is ___.", "mine", ["my", "me"]),
  ];

  // ================= 全局数值（grammar.js 读这里，别处不写死） =================
  const RULES = {
    MAX_CARDS: 21, // 一套最多几张卡（估时不超过 22 分钟，给 30 分钟留余量）
    REVIEW: 4, // 回顾
    LEARN_FIRST: 4, // 找规律：每关第 1 套 3 例句 + 1 规则
    LEARN_REST: 2, // 每关第 2 套起
    PRACTICE: 6,
    SPEAK: 2,
    QUIZ: 5,
    QUIZ_PASS: 4, // 小测 5 对 4 算过
    PASS_CHOICE: 10, // 过关套：10 题选择
    PASS_SPEAK: 3,
    PASS_FIND: 2,
    PASS_NEED: { choice: 8, speak: 2, find: 2 }, // 会选 8/10、会说 2/3、会找 2/2
    PASS_EARLIER: 3, // 过关套里有几题取自前面的关
    MIX_PRACTICE: 2, // 「混着练」套练习里取自前面关的题数
    MIX_QUIZ: 1, // 「混着练」套小测里取自前面关的题数
    CHECK_DAYS: [3, 7, 21], // 过关后第几天抽查
    CHECK_ITEMS: 2, // 每次抽查占回顾几张
    RELEARN_EXTRA: 3, // 「要再练」次日回顾加练几张
    LONG_MINUTES: 30, // 一套实际用时超过它算「长」
    LONG_RUN: 2, // 连续几套都长 → 该再切开
  };

  // ================= 收尾：给每道题生成 id；校验放在 tools/test-grammar.js =================
  LEVELS.forEach((lv) => lv.bank.forEach((it, i) => ((it.id = "L" + lv.id + "." + (i + 1)), (it.lv = lv.id))));
  PLACEMENT.forEach((it, i) => (it.id = "P" + it.lv + "." + ((i % 3) + 1)));
  const ORDER = [].concat(...STAGES.map((sg) => sg.levels));
  const BY_LEVEL = {};
  LEVELS.forEach((lv) => (BY_LEVEL[lv.id] = lv));
  const BY_ID = {};
  LEVELS.forEach((lv) => lv.bank.forEach((it) => (BY_ID[it.id] = it)));
  PLACEMENT.forEach((it) => (BY_ID[it.id] = it));

  G.GrammarData = {
    version: 1,
    SCENES,
    STAGES,
    LEVELS,
    PLACEMENT,
    RULES,
    ORDER, // 路线图顺序（按 STAGES 展开的关 id）；排课、判定、显示都按它，不按 id 大小
    level: (n) => BY_LEVEL[n] || null, // 按编号查表（编号不再等于数组下标）
    noOf: (n) => ORDER.indexOf(n) + 1, // 路线图上显示的第几关（0 = 不在路线图里）
    byId: (id) => BY_ID[id] || null,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = G.GrammarData;
})(typeof window !== "undefined" ? window : globalThis);
