// نظام الملحقات — كل سلاح له خانات (منظار، فوهة، سبطانة، مقبض، مخزن، ذخيرة...) وكل خانة فيها اختيارات
// الاختيارات بتتخزن في الجهاز، وبتتطبق على إحصائيات السلاح وقت بدء المهمة (applyAtt بتتندهي من start() في game.js)
(function () {
  const LS = "tu_att_v1";
  const KEYS = ["rifle", "sniper", "pistol", "shotgun", "lmg", "rpg"];
  const NAMES = { rifle: "الرشاش", sniper: "القناصة", pistol: "المسدس", shotgun: "الشوزن", lmg: "الرشاش الخفيف", rpg: "القاذف الصاروخي" };
  const ICONS = { rifle: "🔫", sniper: "🎯", pistol: "🔫", shotgun: "💥", lmg: "⛓️", rpg: "🚀" };

  // نسخة احتياطية من القيم الأصلية (لو game.js ما اتحملش لأي سبب) — الأصل بيتقرا من W نفسها وقت التشغيل
  const BASE_FALLBACK = [
    { dmg: 1, rate: .09, rl: 1.6, mag: 30, auto: 1 },
    { dmg: 4, rate: 1.1, rl: 2.2, mag: 7 },
    { dmg: 1.2, rate: .28, rl: 1.1, mag: 12 },
    { dmg: .7, pel: 9, spr: .07, rate: .9, rl: 2, mag: 6 },
    { dmg: .7, rate: .06, rl: 1.5, mag: 40, auto: 1, spr: .025 },
    { dmg: 6, splash: 7, rate: 1.4, rl: 3, mag: 2 }
  ];
  const BAL_FALLBACK = [{ v: 380, z: 45 }, { v: 600, z: 100 }, { v: 240, z: 20 }, { v: 200, z: 15 }, { v: 340, z: 45 }, { v: 90, z: 0 }];
  const ZF_FALLBACK = { 0: 28.7, 1: 11, 5: 42 };
  const SS_FALLBACK = { 0: .0018, 1: .0011, 5: .0027 };

  let W0 = null, BAL0 = null, ZF0 = null, SS0 = null;
  const safe = (f, fb) => { try { const v = f(); return v === undefined ? fb : v; } catch (e) { return fb; } };
  function snap() {
    if (W0) return;
    W0 = safe(() => W, BASE_FALLBACK).map((x) => Object.assign({}, x));
    BAL0 = safe(() => BAL, BAL_FALLBACK).map((x) => Object.assign({}, x));
    ZF0 = Object.assign({}, safe(() => ZF, ZF_FALLBACK));
    SS0 = Object.assign({}, safe(() => SS, SS_FALLBACK));
  }

  // ================= مفاتيح التأثيرات =================
  // d ضرر ×  | r زمن بين الطلقات ×(أقل=أسرع) | l زمن التعمير ×(أقل=أسرع) | g سعة المخزن ×
  // p انتشار الطلقات ×(أقل=أدق) | k ارتداد ×(أقل=أثبت) | v سرعة الطلقة × | s سرعة الحركة ×
  // f وميض الفوهة × | h زيادة مضاعف ضرر الرأس | x مدى الانفجار × | n زيادة عدد الشظايا
  // z زاوية التقريب (أقل=أقرب) | o منظار نقطة (بدون عدسة) | set قيم مباشرة

  const P = {
    muzzle: [
      ["sup", "🤫", "كاتم الصوت", "يخفي وميض الفوهة تقريبًا ويخفف الارتداد، مقابل نقص بسيط في الضرر.", { f: .25, d: .93, k: .9 }],
      ["fh", "🔥", "مخفي اللهب", "يقلل وميض الإطلاق فتشوف أوضح وانت بتضرب.", { f: .3, k: .92 }],
      ["comp", "⚖️", "معوّض الارتداد", "يثبّت السلاح ويقلل الارتداد والانتشار بشكل ملحوظ.", { k: .6, p: .88 }],
      ["brake", "🛑", "فرملة الفوهة", "تمتص جزءًا كبيرًا من الارتداد.", { k: .7, p: .94 }],
      ["boost", "💥", "مضاعف القوة", "يزوّد الضرر، لكن الوميض أكبر والارتداد أعلى.", { d: 1.1, f: 1.6, k: 1.2 }]
    ],
    barrel: [
      ["long", "📏", "سبطانة طويلة", "طلقة أسرع وأدق وضرر أعلى، لكن الحركة أبطأ شوية.", { v: 1.3, d: 1.07, p: .9, s: .94 }],
      ["short", "✂️", "سبطانة قصيرة", "حركة أسرع وإطلاق أسرع، مقابل دقة وضرر أقل.", { s: 1.07, v: .8, d: .93, p: 1.15, r: .95 }],
      ["heavy", "🧱", "سبطانة ثقيلة", "ضرر عالي وارتداد أقل، لكن أبطأ في الإطلاق والحركة.", { d: 1.12, k: .85, s: .92, r: 1.06 }],
      ["light", "🪶", "سبطانة خفيفة", "وزن أقل: حركة أسرع وطلقة أسرع، والارتداد أكبر.", { s: 1.08, v: 1.05, k: 1.1 }],
      ["rifled", "🌀", "سبطانة محززة", "تحسّن تجمّع الطلقات وسرعتها بشكل واضح.", { p: .75, v: 1.1 }]
    ],
    grip: [
      ["vert", "✊", "مقبض عمودي", "يقلل الارتداد ويحسّن التصويب من الوسط.", { k: .7, p: .92 }],
      ["ang", "📐", "مقبض زاوية", "تصويب أثبت وانتشار أقل أثناء الإطلاق.", { p: .85, k: .92 }],
      ["stub", "🧤", "مقبض قصير", "خفيف وبيحسّن الحركة مع تقليل بسيط للارتداد.", { s: 1.04, k: .9 }],
      ["bipod", "🦵", "ركيزة ثنائية", "ثبات عالي جدًا، لكن حركة أبطأ.", { k: .5, p: .85, s: .92 }],
      ["ergo", "🖐️", "مقبض مريح", "إمساك أسهل بيسرّع التعمير.", { l: .88, s: 1.02 }]
    ],
    mag: [
      ["ext", "📦", "مخزن ممتد", "سعة أكبر بنص تقريبًا، والتعمير أبطأ شوية.", { g: 1.5, l: 1.1 }],
      ["fast", "⚡", "مخزن سريع", "تعمير أسرع بكتير.", { l: .7 }],
      ["drum", "🥁", "مخزن طبلي", "سعة هائلة، لكن تعميره تقيل وحركتك أبطأ.", { g: 2.2, l: 1.3, s: .95 }],
      ["compact", "🧩", "مخزن مدمج", "سعة أقل لكنه أخف وأسرع تعمير.", { g: .8, l: .8, s: 1.03 }]
    ],
    ammo: [
      ["ap", "🛡️", "ذخيرة خارقة للدروع", "ضرر أعلى وإصابات الرأس أقوى.", { d: 1.12, h: .3 }],
      ["hp", "🩸", "ذخيرة مجوّفة", "ضرر عالي في الجسم، لكن الطلقة أبطأ.", { d: 1.15, v: .88 }],
      ["light", "🍃", "ذخيرة خفيفة", "طلقة أسرع وإطلاق أسرع مع ضرر أقل.", { v: 1.35, r: .92, d: .9 }],
      ["hv", "🏹", "ذخيرة عالية السرعة", "الطلقة بتوصل أسرع وأوطى في الانحدار.", { v: 1.5, d: 1.03 }],
      ["heavy", "⚫", "ذخيرة ثقيلة", "ضرر كبير جدًا مقابل ارتداد وبطء طلقة.", { d: 1.25, v: .8, k: 1.2 }],
      ["head", "☠️", "رأس مدبّب", "مخصصة للإصابات في الرأس.", { h: 1, d: .92 }]
    ],
    laser: [
      ["red", "🔴", "ليزر أحمر", "يقلل انتشار الطلقات أثناء الإطلاق من الوسط.", { p: .75 }],
      ["green", "🟢", "ليزر أخضر", "أوضح في النهار ويقلل الانتشار أكتر.", { p: .7 }],
      ["tac", "🔦", "ضوء تكتيكي", "تحسّن بسيط في الثبات.", { p: .9, k: .95 }],
      ["full", "🎛️", "ليزر + ضوء", "أقصى دقة من الوسط مع وزن زيادة.", { p: .65, s: .97 }]
    ],
    stock: [
      ["light", "🪶", "أخمص خفيف", "حركة أسرع، ودقة أقل شوية.", { s: 1.06, p: 1.08 }],
      ["heavy", "🪵", "أخمص ثقيل", "ثبات ودقة أعلى، لكن حركة أبطأ.", { p: .8, k: .8, s: .95 }],
      ["cheek", "🎖️", "مسند الخد", "تصويب أدق وإصابات رأس أقوى.", { p: .9, h: .2 }]
    ]
  };

  // ================= المناظير =================
  const SIGHT_INFO = {
    rd: ["🔴", "نقطة حمراء", "تقريب خفيف ونقطة واضحة، سريعة جدًا في الاستهداف."],
    holo: ["⭕", "منظار هولوغرافي", "دايرة تصويب واسعة وتقريب خفيف."],
    cq: ["🎯", "نقطة المدى القريب", "تقريب خفيف للمواجهات القريبة."],
    x2: ["🔭", "منظار 2x", "تقريب متوسط لكل المسافات."],
    x3: ["🔭", "منظار 3x", "تقريب متوسط مع رؤية واسعة."],
    x4: ["🔭", "منظار 4x", "تقريب قوي للمدى المتوسط والبعيد."],
    x6: ["🔭", "منظار 6x", "تقريب عالي للمدى البعيد."],
    x8: ["🔭", "منظار 8x", "تقريب عالي جدًا، مجال الرؤية ضيق."],
    x10: ["🔭", "منظار 10x", "للمسافات البعيدة جدًا."],
    x12: ["🔭", "منظار 12x", "أقصى تقريب، صعب الاستهداف في الحركة."]
  };
  function sight(id, fov, dot) {
    const i = SIGHT_INFO[id];
    return [id, i[0], i[1], i[2], Object.assign({ z: fov }, dot ? { o: 1 } : {}, fov < 15 ? { s: .98 } : {})];
  }

  // ================= تركيبة كل سلاح =================
  const pick = (pool, ids) => ids.map((id) => P[pool].find((o) => o[0] === id));
  const slot = (id, icon, title, opts) => ({ id, icon, title, opts: opts.map((o) => ({ id: o[0], icon: o[1], name: o[2], desc: o[3], fx: o[4] })) });

  const CFG = {
    rifle: {
      slots: [
        slot("optic", "🔭", "المنظار", [sight("rd", 50, 1), sight("holo", 44, 1), sight("x2", 36), sight("x4", 20), sight("x6", 13.5), sight("x8", 10)]),
        slot("muzzle", "🔇", "الفوهة", pick("muzzle", ["sup", "fh", "comp", "brake", "boost"])),
        slot("barrel", "📏", "السبطانة", pick("barrel", ["long", "short", "heavy", "light", "rifled"])),
        slot("grip", "✊", "المقبض", pick("grip", ["vert", "ang", "stub", "ergo"])),
        slot("mag", "📦", "المخزن", pick("mag", ["ext", "fast", "drum", "compact"])),
        slot("ammo", "🔸", "الذخيرة", pick("ammo", ["ap", "hp", "light", "hv", "head"])),
        slot("laser", "🔴", "الليزر", pick("laser", ["red", "green", "tac", "full"])),
        slot("stock", "🪵", "الأخمص", pick("stock", ["light", "heavy", "cheek"]))
      ],
      presets: [
        ["🥷", "تخفّي", { optic: "rd", muzzle: "sup", barrel: "light", grip: "ergo", mag: "fast", ammo: "light" }],
        ["💥", "قوة نيران", { muzzle: "boost", barrel: "heavy", grip: "vert", mag: "ext", ammo: "ap" }],
        ["🎯", "مدى بعيد", { optic: "x6", muzzle: "comp", barrel: "long", ammo: "hv", stock: "cheek" }]
      ]
    },
    sniper: {
      slots: [
        slot("optic", "🔭", "المنظار", [sight("cq", 45, 1), sight("x4", 20), sight("x6", 14.5), sight("x10", 8), sight("x12", 6.5)]),
        slot("muzzle", "🔇", "الفوهة", pick("muzzle", ["sup", "fh", "comp", "brake", "boost"])),
        slot("barrel", "📏", "السبطانة", pick("barrel", ["long", "heavy", "light", "rifled", "short"])),
        slot("bolt", "🔩", "الترباس", [
          ["fastbolt", "⚡", "ترباس سريع", "إطلاق أسرع بشكل واضح.", { r: .78 }],
          ["smooth", "🧈", "ترباس ناعم", "إطلاق أسرع وارتداد أقل.", { r: .88, k: .9 }],
          ["match", "🏅", "ترباس مضبوط", "ضرر أعلى مع إطلاق أبطأ.", { d: 1.06, r: 1.1 }]
        ]),
        slot("grip", "🦵", "الركيزة والمقبض", pick("grip", ["bipod", "vert", "ergo"])),
        slot("mag", "📦", "المخزن", pick("mag", ["ext", "fast", "compact"])),
        slot("ammo", "🔸", "الذخيرة", pick("ammo", ["ap", "hp", "hv", "heavy", "head"])),
        slot("stock", "🪵", "الأخمص", pick("stock", ["heavy", "cheek", "light"]))
      ],
      presets: [
        ["🥷", "قنّاص صامت", { optic: "x6", muzzle: "sup", barrel: "light", bolt: "smooth", ammo: "hv" }],
        ["☠️", "رؤوس فقط", { optic: "x10", barrel: "long", bolt: "match", ammo: "head", stock: "cheek" }],
        ["⚡", "قنّاص سريع", { optic: "x4", bolt: "fastbolt", mag: "ext", grip: "ergo", barrel: "short" }]
      ]
    },
    pistol: {
      slots: [
        slot("optic", "🔭", "المنظار", [sight("rd", 55, 1), sight("holo", 48, 1), sight("x2", 38)]),
        slot("muzzle", "🔇", "الفوهة", pick("muzzle", ["sup", "fh", "comp", "boost"])),
        slot("barrel", "📏", "السبطانة", pick("barrel", ["long", "short", "heavy", "rifled"])),
        slot("trigger", "🔘", "الزناد", [
          ["lightt", "🪶", "زناد خفيف", "ضغط أسرع للزناد.", { r: .85 }],
          ["auto", "🔁", "إطلاق آلي", "المسدس يضرب بالتتابع، لكن الضرر والدقة أقل.", { set: { auto: 1 }, d: .8, r: .55, p: 1.3, k: 1.2 }],
          ["matcht", "🏅", "زناد مضبوط", "أدق وأقوى لكن أبطأ.", { p: .8, r: 1.1, d: 1.05 }]
        ]),
        slot("mag", "📦", "المخزن", pick("mag", ["ext", "fast", "drum", "compact"])),
        slot("ammo", "🔸", "الذخيرة", pick("ammo", ["ap", "hp", "light", "hv", "head"])),
        slot("laser", "🔴", "الليزر", pick("laser", ["red", "green", "tac", "full"])),
        slot("grip", "🧤", "القبضة", pick("grip", ["ergo", "ang", "stub"]))
      ],
      presets: [
        ["🥷", "مسدس صامت", { muzzle: "sup", barrel: "short", mag: "fast", ammo: "light", laser: "red" }],
        ["🔁", "مسدس آلي", { trigger: "auto", mag: "drum", muzzle: "comp", grip: "ang" }],
        ["🎯", "دقيق", { optic: "rd", barrel: "rifled", trigger: "matcht", ammo: "head" }]
      ]
    },
    shotgun: {
      slots: [
        slot("optic", "🔭", "المنظار", [sight("rd", 55, 1), sight("holo", 48, 1), sight("x2", 38)]),
        slot("choke", "🎚️", "الخانق / الفوهة", [
          ["ct", "🎯", "خانق ضيق", "الشظايا تتجمع في بقعة أصغر ومدى أبعد.", { p: .55 }],
          ["cm", "⭕", "خانق متوسط", "توازن بين التجمع والتغطية.", { p: .75 }],
          ["co", "🌐", "فوهة مفتوحة", "انتشار أوسع وشظايا زيادة للمدى القريب.", { p: 1.4, n: 3 }],
          pick("muzzle", ["sup"])[0], pick("muzzle", ["fh"])[0], pick("muzzle", ["comp"])[0]
        ]),
        slot("barrel", "📏", "السبطانة", pick("barrel", ["long", "short", "heavy", "light"])),
        slot("tube", "🧪", "أنبوب الخراطيش", [
          ["t1", "📦", "أنبوب ممتد", "تشيل خراطيش أكتر بنص تقريبًا.", { g: 1.5, l: 1.1 }],
          ["t2", "📦", "أنبوب ممتد جدًا", "ضعف السعة تقريبًا، وحركة أبطأ شوية.", { g: 2, l: 1.25, s: .96 }],
          ["tq", "⚡", "محمّل سريع", "تعمير أسرع بكتير.", { l: .65 }],
          ["ts", "🎒", "حامل خراطيش جانبي", "خرطوش زيادة وتعمير أسرع.", { g: 1.17, l: .85 }]
        ]),
        slot("shell", "🔸", "نوع الخرطوش", [
          ["slug", "🔘", "طلقة منفردة (سلج)", "رصاصة واحدة قوية جدًا ودقيقة وسريعة للمدى البعيد.", { set: { pel: 1, spr: .012 }, d: 7.5, v: 1.7 }],
          ["buck", "⚫", "بكشوت كبير", "شظايا أقل وأقوى.", { n: -3, d: 1.4 }],
          ["bird", "🐦", "خرطوش ناعم", "شظايا كتير جدًا بضرر أقل، تغطية واسعة.", { n: 6, d: .55, p: 1.2 }],
          ["pierce", "🛡️", "خرطوش خارق", "ضرر أعلى وإصابات رأس أقوى.", { d: 1.15, h: .5 }],
          ["shv", "🏹", "خرطوش سريع", "أسرع وأدق قليلًا.", { v: 1.4, p: .9 }]
        ]),
        slot("grip", "✊", "المقبض", pick("grip", ["vert", "ang", "stub", "ergo"])),
        slot("laser", "🔴", "الليزر", pick("laser", ["red", "green", "tac", "full"])),
        slot("stock", "🪵", "الأخمص", pick("stock", ["light", "heavy", "cheek"]))
      ],
      presets: [
        ["💥", "اقتحام", { choke: "co", shell: "bird", tube: "t1", barrel: "short", grip: "stub" }],
        ["🎯", "مدى بعيد", { choke: "ct", shell: "slug", optic: "x2", barrel: "long", stock: "cheek" }],
        ["⚡", "سريع", { tube: "tq", barrel: "light", grip: "ergo", stock: "light" }]
      ]
    },
    lmg: {
      slots: [
        slot("optic", "🔭", "المنظار", [sight("rd", 52, 1), sight("holo", 46, 1), sight("x2", 36), sight("x4", 20), sight("x6", 13.5)]),
        slot("muzzle", "🔇", "الفوهة", pick("muzzle", ["sup", "fh", "comp", "brake", "boost"])),
        slot("barrel", "📏", "السبطانة", pick("barrel", ["long", "short", "heavy", "light", "rifled"])),
        slot("grip", "🦵", "المقبض / الركيزة", pick("grip", ["bipod", "vert", "ang", "stub", "ergo"])),
        slot("belt", "⛓️", "الحزام والمخزن", [
          ["ext", "📦", "حزام ممتد", "60 طلقة تقريبًا مع تعمير أبطأ شوية.", { g: 1.5, l: 1.1 }],
          ["b100", "🥁", "صندوق ذخيرة كبير", "سعة هائلة جدًا مقابل تعمير تقيل وحركة أبطأ.", { g: 2.5, l: 1.35, s: .94 }],
          ["fastb", "⚡", "تغذية سريعة", "تعمير أسرع بكتير.", { l: .7 }],
          ["cmp", "🧩", "حزام صغير", "سعة أقل لكن أخف وأسرع تعمير.", { g: .75, l: .8, s: 1.04 }]
        ]),
        slot("ammo", "🔸", "الذخيرة", pick("ammo", ["ap", "hp", "light", "hv", "heavy", "head"])),
        slot("laser", "🔴", "الليزر", pick("laser", ["red", "green", "tac", "full"])),
        slot("stock", "🪵", "الأخمص", pick("stock", ["light", "heavy", "cheek"]))
      ],
      presets: [
        ["🛡️", "دعم ثابت", { grip: "bipod", belt: "b100", muzzle: "comp", stock: "heavy", ammo: "ap" }],
        ["🏃", "متحرك", { barrel: "light", belt: "cmp", grip: "stub", stock: "light", laser: "red" }],
        ["🎯", "دقة", { optic: "x4", barrel: "rifled", muzzle: "brake", ammo: "hv" }]
      ]
    },
    rpg: {
      slots: [
        slot("optic", "🔭", "المنظار", [sight("rd", 60, 1), sight("holo", 52, 1), sight("x3", 30), sight("x4", 22), sight("x6", 14)]),
        slot("warhead", "🧨", "الرأس الحربي", [
          ["he", "💣", "شديد الانفجار", "مدى انفجار أوسع بضرر مباشر أقل شوية.", { x: 1.35, d: .9 }],
          ["apw", "🔩", "خارق", "ضرر مباشر عالي لكن مدى أصغر.", { d: 1.4, x: .8 }],
          ["frag", "☄️", "مضاد أفراد", "مدى انفجار ضخم مع ضرر أقل.", { x: 1.7, d: .7 }],
          ["thermo", "🌋", "حراري", "انفجار كبير وضرر عالي، لكن تعمير أبطأ وصاروخ أبطأ.", { x: 1.5, d: 1.2, l: 1.2, v: .85 }],
          ["lightw", "🪶", "خفيف", "صاروخ أسرع وإطلاق أسرع، وضرر أقل.", { v: 1.2, r: .9, d: .85 }]
        ]),
        slot("motor", "🚀", "المحرك", [
          ["boostm", "🔥", "محرك معزز", "الصاروخ بيوصل أسرع بكتير.", { v: 1.6 }],
          ["twin", "🔥", "محرك ثنائي المرحلة", "أقصى سرعة، لكن وميض الإطلاق أكبر.", { v: 1.9, f: 1.4 }],
          ["quietm", "🤫", "محرك هادئ", "وميض أقل وارتداد أقل.", { f: .3, k: .8 }],
          ["smoothm", "🧈", "محرك سلس", "ارتداد أقل بكتير.", { k: .6 }]
        ]),
        slot("tube", "🛠️", "الأنبوب", [
          ["padded", "🧽", "أنبوب مبطّن", "تعمير أسرع وارتداد أقل.", { l: .8, k: .85 }],
          ["lighttube", "🪶", "أنبوب خفيف", "حركة أسرع وطلقة أسرع شوية.", { s: 1.08, v: 1.05 }],
          ["heavytube", "🪨", "أنبوب ثقيل", "ضرر أعلى مع حركة أبطأ.", { d: 1.1, s: .92 }]
        ]),
        slot("load", "🎒", "حامل الصواريخ", [
          ["rack", "📦", "حامل إضافي", "صاروخ زيادة في الحمولة.", { g: 1.5, l: 1.1 }],
          ["belt3", "🥁", "حزام صواريخ", "ضعف الحمولة تقريبًا، لكن تعمير أبطأ.", { g: 2.5, l: 1.25, s: .94 }],
          ["quick", "⚡", "تعمير سريع", "تعمير أسرع بكتير.", { l: .6 }],
          ["autol", "🤖", "تعمير آلي", "أسرع تعمير ممكن.", { l: .45, s: .97 }]
        ]),
        slot("grip", "✊", "المقبض", pick("grip", ["vert", "ang", "bipod", "ergo"])),
        slot("laser", "🔴", "الليزر", pick("laser", ["red", "green", "tac", "full"])),
        slot("stock", "🪵", "الكتف", pick("stock", ["light", "heavy", "cheek"]))
      ],
      presets: [
        ["💣", "دمار شامل", { warhead: "thermo", tube: "heavytube", load: "rack", motor: "smoothm" }],
        ["🏹", "قنص صاروخي", { optic: "x4", warhead: "apw", motor: "twin", stock: "cheek" }],
        ["🏃", "خفيف سريع", { warhead: "lightw", tube: "lighttube", load: "autol", motor: "boostm" }]
      ]
    }
  };

  // ================= الحفظ =================
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(LS) || "{}");
      return o && typeof o === "object" ? o : {};
    } catch (e) { return {}; }
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(sel)); } catch (e) {} }
  let sel = load();
  // تنظيف أي اختيارات قديمة مش موجودة
  KEYS.forEach((k) => {
    const cfg = CFG[k], m = sel[k] || {};
    Object.keys(m).forEach((sid) => {
      const s = cfg.slots.find((x) => x.id === sid);
      if (!s || !s.opts.some((o) => o.id === m[sid])) delete m[sid];
    });
    sel[k] = m;
  });
  function chosen(i, m) {
    const cfg = CFG[KEYS[i]], out = [];
    cfg.slots.forEach((s) => { const o = s.opts.find((x) => x.id === (m || {})[s.id]); if (o) out.push(o); });
    return out;
  }

  // ================= حساب الإحصائيات =================
  function baseOf(i) { snap(); return W0[i]; }
  function calc(i, m) {
    snap();
    const b = W0[i];
    const r = {
      dmg: b.dmg, pel: b.pel || 1, rate: b.rate, rl: b.rl, mag: b.mag, spr: b.spr || .01, kk: 1,
      v: BAL0[i].v, spd: 1, fl: 1, hs: 0, splash: b.splash || 0, fov: ZF0[i] || 75, rd: 0, auto: b.auto || 0
    };
    const list = chosen(i, m);
    list.forEach((o) => { if (o.fx.set) Object.assign(r, o.fx.set); });
    let g = 1;
    list.forEach((o) => {
      const f = o.fx;
      if (f.d) r.dmg *= f.d;
      if (f.r) r.rate *= f.r;
      if (f.l) r.rl *= f.l;
      if (f.g) g *= f.g;
      if (f.p) r.spr *= f.p;
      if (f.k) r.kk *= f.k;
      if (f.v) r.v *= f.v;
      if (f.s) r.spd *= f.s;
      if (f.f) r.fl *= f.f;
      if (f.h) r.hs += f.h;
      if (f.x) r.splash *= f.x;
      if (f.n) r.pel = Math.max(1, r.pel + f.n);
      if (f.z) { r.fov = f.z; r.rd = f.o ? 1 : 0; }
    });
    r.mag = Math.max(1, Math.round(b.mag * g));
    return r;
  }

  // تطبيق الملحقات على إحصائيات اللعبة الحقيقية (بتتندهي وقت بدء المهمة)
  window.applyAtt = function () {
    snap();
    for (let i = 0; i < KEYS.length; i++) {
      const m = calc(i, sel[KEYS[i]] || {});
      const X = W[i];
      Object.keys(X).forEach((k) => delete X[k]);
      Object.assign(X, W0[i]);
      X.dmg = m.dmg; X.rate = m.rate; X.rl = m.rl; X.mag = m.mag; X.spr = m.spr;
      X.kk = m.kk; X.spd = m.spd; X.fl = m.fl;
      if (m.pel > 1 || W0[i].pel) X.pel = m.pel;
      if (m.hs) X.hs = 2.5 + m.hs;
      if (W0[i].splash) X.splash = m.splash;
      if (m.auto) X.auto = 1; else delete X.auto;
      BAL[i] = Object.assign({}, BAL0[i], { v: m.v });
      const baseF = ZF0[i];
      if (m.fov < 75) {
        ZF[i] = m.fov;
        SS[i] = baseF === m.fov && SS0[i] ? SS0[i] : Math.max(.0008, .005 * m.fov / 75);
      } else {
        delete ZF[i];
        delete SS[i];
      }
      ZR[i] = m.rd ? 1 : 0;
    }
  };

  // ================= الواجهة =================
  const $ = (id) => document.getElementById(id);
  let cur = 0, focusOpt = null;

  const LABELS = { d: "الضرر", r: "سرعة الإطلاق", l: "سرعة التعمير", g: "السعة", p: "الدقة", k: "الثبات", v: "سرعة الطلقة", s: "الحركة", f: "إخفاء الوميض", h: "ضرر الرأس", x: "مدى الانفجار", z: "التقريب" };
  const INVERSE = { r: 1, l: 1, p: 1, k: 1, f: 1 };
  function pctText(r) {
    const p = Math.round((r - 1) * 100);
    return (p > 0 ? "+" : p < 0 ? "−" : "") + Math.abs(p) + "٪";
  }
  function arabicDigits(s) { return String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]); }
  const ltr = (t) => '<bdi dir="ltr">' + t + "</bdi>";
  function effectChips(o, i) {
    const out = [], f = o.fx;
    Object.keys(f).forEach((k) => {
      if (k === "set" || k === "o" || k === "n") return;
      let ratio;
      if (k === "h") ratio = 1 + f.h / 2.5;
      else if (k === "z") ratio = (ZF0[i] || 75) / f.z;
      else ratio = INVERSE[k] ? 1 / f[k] : f[k];
      const p = Math.round((ratio - 1) * 100);
      if (!p) return;
      out.push({ t: LABELS[k] + " " + ltr(arabicDigits(pctText(ratio))), good: p > 0 });
    });
    if (f.n) out.push({ t: "عدد الشظايا " + ltr(arabicDigits((f.n > 0 ? "+" : "−") + Math.abs(f.n))), good: f.n > 0 });
    if (f.set && f.set.pel === 1) out.push({ t: "رصاصة واحدة", good: true });
    if (f.set && f.set.auto) out.push({ t: "إطلاق آلي", good: true });
    return out;
  }

  function count(i) { return Object.keys(sel[KEYS[i]] || {}).length; }

  function renderTabs() {
    $("att-tabs").innerHTML = KEYS.map((k, i) =>
      '<button type="button" class="att-tab' + (i === cur ? " on" : "") + '" data-i="' + i + '">' +
      '<span class="att-tab-ic">' + ICONS[k] + "</span>" +
      '<span class="att-tab-nm">' + NAMES[k] + "</span>" +
      (count(i) ? '<b class="att-badge">' + arabicDigits(count(i)) + "</b>" : "") + "</button>").join("");
  }

  function renderSlots() {
    const k = KEYS[cur], cfg = CFG[k], m = sel[k];
    let h = '<div class="att-presets"><span class="att-pre-t">تجهيزات جاهزة:</span>' +
      cfg.presets.map((p, j) => '<button type="button" class="att-pre" data-p="' + j + '">' + p[0] + " " + p[1] + "</button>").join("") + "</div>";
    cfg.slots.forEach((s) => {
      h += '<div class="att-slot"><div class="att-slot-t">' + s.icon + " " + s.title + "</div><div class=\"att-opts\">" +
        s.opts.map((o) => '<button type="button" class="att-opt' + (m[s.id] === o.id ? " on" : "") + '" data-s="' + s.id + '" data-o="' + o.id + '">' +
          '<span class="att-opt-ic">' + o.icon + "</span><span class=\"att-opt-nm\">" + o.name + "</span></button>").join("") + "</div></div>";
    });
    $("att-slots").innerHTML = h;
  }

  function renderInfo() {
    const box = $("att-info");
    if (!focusOpt) {
      box.innerHTML = '<span class="att-hint">اضغط على أي ملحق لتركيبه، واضغط عليه تاني لإزالته. التفاصيل هتظهر هنا.</span>';
      return;
    }
    const o = focusOpt, on = (sel[KEYS[cur]] || {})[o.slot] === o.o.id;
    box.innerHTML = '<div class="att-info-h"><b>' + o.o.icon + " " + o.o.name + "</b>" + (on ? '<em class="att-on">مركّب ✓</em>' : "") + "</div><p>" + o.o.desc + "</p><div class=\"att-chips\">" +
      effectChips(o.o, cur).map((c) => '<span class="att-chip ' + (c.good ? "pos" : "neg") + '">' + c.t + "</span>").join("") + "</div>";
  }

  function renderStats() {
    const i = cur, k = KEYS[i], b = baseOf(i), m = calc(i, sel[k]);
    const dmgR = (m.dmg * m.pel) / (b.dmg * (b.pel || 1));
    const rows = [
      ["الضرر", dmgR],
      ["سرعة الإطلاق", b.rate / m.rate]
    ];
    if (i !== 1) rows.push(["الدقة", (b.spr || .01) / m.spr]);
    rows.push(["الثبات", 1 / m.kk], ["سرعة التعمير", b.rl / m.rl], ["السعة", m.mag / b.mag, arabicDigits(m.mag) + " طلقة"],
      ["سرعة الطلقة", m.v / BAL0[i].v], ["الحركة", m.spd], ["التقريب", (ZF0[i] || 75) / m.fov]);
    if (b.splash) rows.push(["مدى الانفجار", m.splash / b.splash]);
    $("att-stats-body").innerHTML = rows.map((r) => {
      const ratio = r[1], p = Math.round((ratio - 1) * 100), w = Math.max(6, Math.min(100, ratio * 50));
      const cls = p > 0 ? "pos" : p < 0 ? "neg" : "";
      return '<div class="att-stat"><div class="att-stat-h"><span>' + r[0] + '</span><span class="' + cls + '">' + (r[2] ? r[2] + " · " : "") + (p ? ltr(arabicDigits(pctText(ratio))) : "أساسي") + "</span></div>" +
        '<div class="att-bar"><i class="' + cls + '" style="width:' + w + '%"></i><u></u></div></div>';
    }).join("");
    $("att-stats-title").textContent = NAMES[k];
  }

  function renderAll() { renderTabs(); renderSlots(); renderStats(); renderInfo(); }

  function setOpt(sid, oid) {
    const k = KEYS[cur];
    if (sel[k][sid] === oid) delete sel[k][sid]; else sel[k][sid] = oid;
    save();
  }

  function init() {
    if (!$("att")) return;
    $("att-open").addEventListener("click", () => { $("att").classList.remove("hidden"); renderAll(); });
    $("att-back").addEventListener("click", () => $("att").classList.add("hidden"));
    $("att-reset").addEventListener("click", () => { sel[KEYS[cur]] = {}; save(); focusOpt = null; renderAll(); });
    $("att-reset-all").addEventListener("click", () => { KEYS.forEach((k) => { sel[k] = {}; }); save(); focusOpt = null; renderAll(); });
    $("att-tabs").addEventListener("click", (e) => {
      const b = e.target.closest(".att-tab");
      if (!b) return;
      cur = +b.dataset.i; focusOpt = null; renderAll();
    });
    $("att-slots").addEventListener("click", (e) => {
      const p = e.target.closest(".att-pre");
      if (p) {
        const pr = CFG[KEYS[cur]].presets[+p.dataset.p];
        sel[KEYS[cur]] = Object.assign({}, pr[2]); save(); focusOpt = null; renderAll();
        return;
      }
      const b = e.target.closest(".att-opt");
      if (!b) return;
      const s = CFG[KEYS[cur]].slots.find((x) => x.id === b.dataset.s), o = s.opts.find((x) => x.id === b.dataset.o);
      setOpt(s.id, o.id);
      focusOpt = { slot: s.id, o };
      const sc = $("att-slots").scrollTop;
      renderTabs(); renderSlots(); renderStats(); renderInfo();
      $("att-slots").scrollTop = sc;
      try { navigator.vibrate && navigator.vibrate(8); } catch (_) {}
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  // للاختبار
  window.__ATT = { CFG, KEYS, calc, sel: () => sel };
})();
