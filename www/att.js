// نظام الملحقات — كل سلاح له خانات (منظار، فوهة، سبطانة، مقبض، مخزن، ذخيرة...) وكل خانة فيها اختيارات
// الاختيارات بتتخزن في الجهاز، وبتتطبق على إحصائيات السلاح وقت بدء المهمة (applyAtt بتتندهي من start() في game.js)
(function () {
  const LS = 'tu_att_v1';
  const KEYS = ['rifle', 'sniper', 'pistol', 'shotgun', 'lmg', 'rpg', 'tesla', 'grav', 'revolver'];
  const NAMES = {
    rifle: 'الرشاش',
    sniper: 'القناصة',
    pistol: 'المسدس',
    shotgun: 'الشوزن',
    lmg: 'الرشاش الخفيف',
    rpg: 'القاذف الصاروخي',
    tesla: 'مدفع تسلا',
    grav: 'قاذف الجاذبية',
    revolver: 'ريفولفر .357',
  };
  const ICONS = {
    rifle: '🔫',
    sniper: '🎯',
    pistol: '🔫',
    shotgun: '💥',
    lmg: '⛓️',
    rpg: '🚀',
    tesla: '⚡',
    grav: '🌀',
    revolver: '🔫',
  };

  // نسخة احتياطية من القيم الأصلية (لو game.js ما اتحملش لأي سبب) — الأصل بيتقرا من W نفسها وقت التشغيل
  const BASE_FALLBACK = [
    { dmg: 1, rate: 0.09, rl: 1.6, mag: 30, auto: 1 },
    { dmg: 4, rate: 1.1, rl: 2.2, mag: 7 },
    { dmg: 1.2, rate: 0.28, rl: 1.1, mag: 12 },
    { dmg: 0.7, pel: 9, spr: 0.07, rate: 0.9, rl: 2, mag: 6 },
    { dmg: 0.7, rate: 0.06, rl: 1.5, mag: 40, auto: 1, spr: 0.025 },
    { dmg: 6, splash: 7, rate: 1.4, rl: 3, mag: 2 },
    { dmg: 1.8, rate: 0.5, rl: 2.2, mag: 8, spr: 0.004, chain: 3 },
    { dmg: 4, splash: 5, rate: 1.6, rl: 2.8, mag: 3 },
    { dmg: 3.4, hs: 4, rate: 0.55, rl: 2.6, mag: 6, spr: 0.004 },
  ];
  const BAL_FALLBACK = [
    { v: 380, z: 45 },
    { v: 600, z: 100 },
    { v: 240, z: 20 },
    { v: 200, z: 15 },
    { v: 340, z: 45 },
    { v: 90, z: 0 },
    { v: 900, z: 0 },
    { v: 110, z: 0 },
    { v: 320, z: 30 },
  ];
  const ZF_FALLBACK = { 0: 28.7, 1: 11, 5: 42 };
  const SS_FALLBACK = { 0: 0.0018, 1: 0.0011, 5: 0.0027 };

  let W0 = null,
    BAL0 = null,
    ZF0 = null,
    SS0 = null;
  const safe = (f, fb) => {
    try {
      const v = f();
      return v === undefined ? fb : v;
    } catch (e) {
      return fb;
    }
  };
  function snap() {
    if (W0) return;
    W0 = safe(() => W, BASE_FALLBACK).map((x) => Object.assign({}, x));
    BAL0 = safe(() => BAL, BAL_FALLBACK).map((x) => Object.assign({}, x));
    ZF0 = Object.assign(
      {},
      safe(() => ZF, ZF_FALLBACK),
    );
    SS0 = Object.assign(
      {},
      safe(() => SS, SS_FALLBACK),
    );
  }

  // ================= مفاتيح التأثيرات =================
  // d ضرر ×  | r زمن بين الطلقات ×(أقل=أسرع) | l زمن التعمير ×(أقل=أسرع) | g سعة المخزن ×
  // p انتشار الطلقات ×(أقل=أدق) | k ارتداد ×(أقل=أثبت) | v سرعة الطلقة × | s سرعة الحركة ×
  // f وميض الفوهة × | h زيادة مضاعف ضرر الرأس | x مدى الانفجار × | n زيادة عدد الشظايا
  // z زاوية التقريب (أقل=أقرب) | o منظار نقطة (بدون عدسة) | set قيم مباشرة

  const P = {
    muzzle: [
      [
        'sup',
        '🤫',
        'كاتم الصوت',
        'يخفي وميض الفوهة تقريبًا ويخفف الارتداد، مقابل نقص بسيط في الضرر.',
        { f: 0.25, d: 0.93, k: 0.9 },
      ],
      ['fh', '🔥', 'مخفي اللهب', 'يقلل وميض الإطلاق فتشوف أوضح وانت بتضرب.', { f: 0.3, k: 0.92 }],
      ['comp', '⚖️', 'معوّض الارتداد', 'يثبّت السلاح ويقلل الارتداد والانتشار بشكل ملحوظ.', { k: 0.6, p: 0.88 }],
      ['brake', '🛑', 'فرملة الفوهة', 'تمتص جزءًا كبيرًا من الارتداد.', { k: 0.7, p: 0.94 }],
      ['boost', '💥', 'مضاعف القوة', 'يزوّد الضرر، لكن الوميض أكبر والارتداد أعلى.', { d: 1.1, f: 1.6, k: 1.2 }],
    ],
    barrel: [
      [
        'long',
        '📏',
        'سبطانة طويلة',
        'طلقة أسرع وأدق وضرر أعلى، لكن الحركة أبطأ شوية.',
        { v: 1.3, d: 1.07, p: 0.9, s: 0.94 },
      ],
      [
        'short',
        '✂️',
        'سبطانة قصيرة',
        'حركة أسرع وإطلاق أسرع، مقابل دقة وضرر أقل.',
        { s: 1.07, v: 0.8, d: 0.93, p: 1.15, r: 0.95 },
      ],
      [
        'heavy',
        '🧱',
        'سبطانة ثقيلة',
        'ضرر عالي وارتداد أقل، لكن أبطأ في الإطلاق والحركة.',
        { d: 1.12, k: 0.85, s: 0.92, r: 1.06 },
      ],
      ['light', '🪶', 'سبطانة خفيفة', 'وزن أقل: حركة أسرع وطلقة أسرع، والارتداد أكبر.', { s: 1.08, v: 1.05, k: 1.1 }],
      ['rifled', '🌀', 'سبطانة محززة', 'تحسّن تجمّع الطلقات وسرعتها بشكل واضح.', { p: 0.75, v: 1.1 }],
    ],
    grip: [
      ['vert', '✊', 'مقبض عمودي', 'يقلل الارتداد ويحسّن التصويب من الوسط.', { k: 0.7, p: 0.92 }],
      ['ang', '📐', 'مقبض زاوية', 'تصويب أثبت وانتشار أقل أثناء الإطلاق.', { p: 0.85, k: 0.92 }],
      ['stub', '🧤', 'مقبض قصير', 'خفيف وبيحسّن الحركة مع تقليل بسيط للارتداد.', { s: 1.04, k: 0.9 }],
      ['bipod', '🦵', 'ركيزة ثنائية', 'ثبات عالي جدًا، لكن حركة أبطأ.', { k: 0.5, p: 0.85, s: 0.92 }],
      ['ergo', '🖐️', 'مقبض مريح', 'إمساك أسهل بيسرّع التعمير.', { l: 0.88, s: 1.02 }],
    ],
    mag: [
      ['ext', '📦', 'مخزن ممتد', 'سعة أكبر بنص تقريبًا، والتعمير أبطأ شوية.', { g: 1.5, l: 1.1 }],
      ['fast', '⚡', 'مخزن سريع', 'تعمير أسرع بكتير.', { l: 0.7 }],
      ['drum', '🥁', 'مخزن طبلي', 'سعة هائلة، لكن تعميره تقيل وحركتك أبطأ.', { g: 2.2, l: 1.3, s: 0.95 }],
      ['compact', '🧩', 'مخزن مدمج', 'سعة أقل لكنه أخف وأسرع تعمير.', { g: 0.8, l: 0.8, s: 1.03 }],
    ],
    ammo: [
      ['ap', '🛡️', 'ذخيرة خارقة للدروع', 'ضرر أعلى وإصابات الرأس أقوى.', { d: 1.12, h: 0.3 }],
      ['hp', '🩸', 'ذخيرة مجوّفة', 'ضرر عالي في الجسم، لكن الطلقة أبطأ.', { d: 1.15, v: 0.88 }],
      ['light', '🍃', 'ذخيرة خفيفة', 'طلقة أسرع وإطلاق أسرع مع ضرر أقل.', { v: 1.35, r: 0.92, d: 0.9 }],
      ['hv', '🏹', 'ذخيرة عالية السرعة', 'الطلقة بتوصل أسرع وأوطى في الانحدار.', { v: 1.5, d: 1.03 }],
      ['heavy', '⚫', 'ذخيرة ثقيلة', 'ضرر كبير جدًا مقابل ارتداد وبطء طلقة.', { d: 1.25, v: 0.8, k: 1.2 }],
      ['head', '☠️', 'رأس مدبّب', 'مخصصة للإصابات في الرأس.', { h: 1, d: 0.92 }],
    ],
    laser: [
      ['red', '🔴', 'ليزر أحمر', 'يقلل انتشار الطلقات أثناء الإطلاق من الوسط.', { p: 0.75 }],
      ['green', '🟢', 'ليزر أخضر', 'أوضح في النهار ويقلل الانتشار أكتر.', { p: 0.7 }],
      ['tac', '🔦', 'ضوء تكتيكي', 'تحسّن بسيط في الثبات.', { p: 0.9, k: 0.95 }],
      ['full', '🎛️', 'ليزر + ضوء', 'أقصى دقة من الوسط مع وزن زيادة.', { p: 0.65, s: 0.97 }],
    ],
    stock: [
      ['light', '🪶', 'أخمص خفيف', 'حركة أسرع، ودقة أقل شوية.', { s: 1.06, p: 1.08 }],
      ['heavy', '🪵', 'أخمص ثقيل', 'ثبات ودقة أعلى، لكن حركة أبطأ.', { p: 0.8, k: 0.8, s: 0.95 }],
      ['cheek', '🎖️', 'مسند الخد', 'تصويب أدق وإصابات رأس أقوى.', { p: 0.9, h: 0.2 }],
    ],
  };

  // ================= المناظير =================
  const SIGHT_INFO = {
    rd: ['🔴', 'نقطة حمراء', 'تقريب خفيف ونقطة واضحة، سريعة جدًا في الاستهداف.'],
    holo: ['⭕', 'منظار هولوغرافي', 'دايرة تصويب واسعة وتقريب خفيف.'],
    cq: ['🎯', 'نقطة المدى القريب', 'تقريب خفيف للمواجهات القريبة.'],
    x2: ['🔭', 'منظار 2x', 'تقريب متوسط لكل المسافات.'],
    x3: ['🔭', 'منظار 3x', 'تقريب متوسط مع رؤية واسعة.'],
    x4: ['🔭', 'منظار 4x', 'تقريب قوي للمدى المتوسط والبعيد.'],
    x6: ['🔭', 'منظار 6x', 'تقريب عالي للمدى البعيد.'],
    x8: ['🔭', 'منظار 8x', 'تقريب عالي جدًا، مجال الرؤية ضيق.'],
    x10: ['🔭', 'منظار 10x', 'للمسافات البعيدة جدًا.'],
    x12: ['🔭', 'منظار 12x', 'أقصى تقريب، صعب الاستهداف في الحركة.'],
  };
  function sight(id, fov, dot) {
    const i = SIGHT_INFO[id];
    return [id, i[0], i[1], i[2], Object.assign({ z: fov }, dot ? { o: 1 } : {}, fov < 15 ? { s: 0.98 } : {})];
  }

  // ================= تركيبة كل سلاح =================
  const pick = (pool, ids) => ids.map((id) => P[pool].find((o) => o[0] === id));
  const slot = (id, icon, title, opts) => ({
    id,
    icon,
    title,
    opts: opts.map((o) => ({ id: o[0], icon: o[1], name: o[2], desc: o[3], fx: o[4] })),
  });

  const CFG = {
    rifle: {
      slots: [
        slot('optic', '🔭', 'المنظار', [
          sight('rd', 50, 1),
          sight('holo', 44, 1),
          sight('x2', 36),
          sight('x4', 20),
          sight('x6', 13.5),
          sight('x8', 10),
        ]),
        slot('muzzle', '🔇', 'الفوهة', pick('muzzle', ['sup', 'fh', 'comp', 'brake', 'boost'])),
        slot('barrel', '📏', 'السبطانة', pick('barrel', ['long', 'short', 'heavy', 'light', 'rifled'])),
        slot('grip', '✊', 'المقبض', pick('grip', ['vert', 'ang', 'stub', 'ergo'])),
        slot('mag', '📦', 'المخزن', pick('mag', ['ext', 'fast', 'drum', 'compact'])),
        slot('ammo', '🔸', 'الذخيرة', pick('ammo', ['ap', 'hp', 'light', 'hv', 'head'])),
        slot('laser', '🔴', 'الليزر', pick('laser', ['red', 'green', 'tac', 'full'])),
        slot('stock', '🪵', 'الأخمص', pick('stock', ['light', 'heavy', 'cheek'])),
      ],
      presets: [
        ['🥷', 'تخفّي', { optic: 'rd', muzzle: 'sup', barrel: 'light', grip: 'ergo', mag: 'fast', ammo: 'light' }],
        ['💥', 'قوة نيران', { muzzle: 'boost', barrel: 'heavy', grip: 'vert', mag: 'ext', ammo: 'ap' }],
        ['🎯', 'مدى بعيد', { optic: 'x6', muzzle: 'comp', barrel: 'long', ammo: 'hv', stock: 'cheek' }],
      ],
    },
    sniper: {
      slots: [
        slot('optic', '🔭', 'المنظار', [
          sight('cq', 45, 1),
          sight('x4', 20),
          sight('x6', 14.5),
          sight('x10', 8),
          sight('x12', 6.5),
        ]),
        slot('muzzle', '🔇', 'الفوهة', pick('muzzle', ['sup', 'fh', 'comp', 'brake', 'boost'])),
        slot('barrel', '📏', 'السبطانة', pick('barrel', ['long', 'heavy', 'light', 'rifled', 'short'])),
        slot('bolt', '🔩', 'الترباس', [
          ['fastbolt', '⚡', 'ترباس سريع', 'إطلاق أسرع بشكل واضح.', { r: 0.78 }],
          ['smooth', '🧈', 'ترباس ناعم', 'إطلاق أسرع وارتداد أقل.', { r: 0.88, k: 0.9 }],
          ['match', '🏅', 'ترباس مضبوط', 'ضرر أعلى مع إطلاق أبطأ.', { d: 1.06, r: 1.1 }],
        ]),
        slot('grip', '🦵', 'الركيزة والمقبض', pick('grip', ['bipod', 'vert', 'ergo'])),
        slot('mag', '📦', 'المخزن', pick('mag', ['ext', 'fast', 'compact'])),
        slot('ammo', '🔸', 'الذخيرة', pick('ammo', ['ap', 'hp', 'hv', 'heavy', 'head'])),
        slot('stock', '🪵', 'الأخمص', pick('stock', ['heavy', 'cheek', 'light'])),
      ],
      presets: [
        ['🥷', 'قنّاص صامت', { optic: 'x6', muzzle: 'sup', barrel: 'light', bolt: 'smooth', ammo: 'hv' }],
        ['☠️', 'رؤوس فقط', { optic: 'x10', barrel: 'long', bolt: 'match', ammo: 'head', stock: 'cheek' }],
        ['⚡', 'قنّاص سريع', { optic: 'x4', bolt: 'fastbolt', mag: 'ext', grip: 'ergo', barrel: 'short' }],
      ],
    },
    revolver: {
      slots: [
        slot('optic', '🔭', 'المنظار', [sight('rd', 55, 1), sight('holo', 48, 1), sight('x2', 38)]),
        slot('muzzle', '🔇', 'الفوهة', pick('muzzle', ['fh', 'comp'])),
        slot('barrel', '📏', 'السبطانة', pick('barrel', ['long', 'short', 'heavy', 'rifled'])),
        slot('trigger', '🔘', 'الزناد', [
          ['lightt', '🪶', 'زناد خفيف', 'ضغط أسرع للزناد.', { r: 0.85 }],
          ['matcht', '🏅', 'زناد مضبوط', 'أدق وأقوى لكن أبطأ.', { p: 0.8, r: 1.1, d: 1.05 }],
        ]),
        slot('mag', '📦', 'التعبئة', pick('mag', ['fast', 'compact'])),
        slot('ammo', '🔸', 'الذخيرة', pick('ammo', ['ap', 'hp', 'hv', 'head'])),
        slot('laser', '🔴', 'الليزر', pick('laser', ['red', 'green'])),
        slot('grip', '🧤', 'القبضة', pick('grip', ['ergo', 'stub'])),
      ],
      presets: [
        ['☠️', 'رأس واحدة', { optic: 'rd', barrel: 'rifled', trigger: 'matcht', ammo: 'head' }],
        ['⚡', 'سريع', { trigger: 'lightt', mag: 'fast', barrel: 'short', grip: 'ergo' }],
      ],
    },
    pistol: {
      slots: [
        slot('optic', '🔭', 'المنظار', [sight('rd', 55, 1), sight('holo', 48, 1), sight('x2', 38)]),
        slot('muzzle', '🔇', 'الفوهة', pick('muzzle', ['sup', 'fh', 'comp', 'boost'])),
        slot('barrel', '📏', 'السبطانة', pick('barrel', ['long', 'short', 'heavy', 'rifled'])),
        slot('trigger', '🔘', 'الزناد', [
          ['lightt', '🪶', 'زناد خفيف', 'ضغط أسرع للزناد.', { r: 0.85 }],
          [
            'auto',
            '🔁',
            'إطلاق آلي',
            'المسدس يضرب بالتتابع، لكن الضرر والدقة أقل.',
            { set: { auto: 1 }, d: 0.8, r: 0.55, p: 1.3, k: 1.2 },
          ],
          ['matcht', '🏅', 'زناد مضبوط', 'أدق وأقوى لكن أبطأ.', { p: 0.8, r: 1.1, d: 1.05 }],
        ]),
        slot('mag', '📦', 'المخزن', pick('mag', ['ext', 'fast', 'drum', 'compact'])),
        slot('ammo', '🔸', 'الذخيرة', pick('ammo', ['ap', 'hp', 'light', 'hv', 'head'])),
        slot('laser', '🔴', 'الليزر', pick('laser', ['red', 'green', 'tac', 'full'])),
        slot('grip', '🧤', 'القبضة', pick('grip', ['ergo', 'ang', 'stub'])),
      ],
      presets: [
        ['🥷', 'مسدس صامت', { muzzle: 'sup', barrel: 'short', mag: 'fast', ammo: 'light', laser: 'red' }],
        ['🔁', 'مسدس آلي', { trigger: 'auto', mag: 'drum', muzzle: 'comp', grip: 'ang' }],
        ['🎯', 'دقيق', { optic: 'rd', barrel: 'rifled', trigger: 'matcht', ammo: 'head' }],
      ],
    },
    shotgun: {
      slots: [
        slot('optic', '🔭', 'المنظار', [sight('rd', 55, 1), sight('holo', 48, 1), sight('x2', 38)]),
        slot('choke', '🎚️', 'الخانق / الفوهة', [
          ['ct', '🎯', 'خانق ضيق', 'الشظايا تتجمع في بقعة أصغر ومدى أبعد.', { p: 0.55 }],
          ['cm', '⭕', 'خانق متوسط', 'توازن بين التجمع والتغطية.', { p: 0.75 }],
          ['co', '🌐', 'فوهة مفتوحة', 'انتشار أوسع وشظايا زيادة للمدى القريب.', { p: 1.4, n: 3 }],
          pick('muzzle', ['sup'])[0],
          pick('muzzle', ['fh'])[0],
          pick('muzzle', ['comp'])[0],
        ]),
        slot('barrel', '📏', 'السبطانة', pick('barrel', ['long', 'short', 'heavy', 'light'])),
        slot('tube', '🧪', 'أنبوب الخراطيش', [
          ['t1', '📦', 'أنبوب ممتد', 'تشيل خراطيش أكتر بنص تقريبًا.', { g: 1.5, l: 1.1 }],
          ['t2', '📦', 'أنبوب ممتد جدًا', 'ضعف السعة تقريبًا، وحركة أبطأ شوية.', { g: 2, l: 1.25, s: 0.96 }],
          ['tq', '⚡', 'محمّل سريع', 'تعمير أسرع بكتير.', { l: 0.65 }],
          ['ts', '🎒', 'حامل خراطيش جانبي', 'خرطوش زيادة وتعمير أسرع.', { g: 1.17, l: 0.85 }],
        ]),
        slot('shell', '🔸', 'نوع الخرطوش', [
          [
            'slug',
            '🔘',
            'طلقة منفردة (سلج)',
            'رصاصة واحدة قوية جدًا ودقيقة وسريعة للمدى البعيد.',
            { set: { pel: 1, spr: 0.012 }, d: 7.5, v: 1.7 },
          ],
          ['buck', '⚫', 'بكشوت كبير', 'شظايا أقل وأقوى.', { n: -3, d: 1.4 }],
          ['bird', '🐦', 'خرطوش ناعم', 'شظايا كتير جدًا بضرر أقل، تغطية واسعة.', { n: 6, d: 0.55, p: 1.2 }],
          ['pierce', '🛡️', 'خرطوش خارق', 'ضرر أعلى وإصابات رأس أقوى.', { d: 1.15, h: 0.5 }],
          ['shv', '🏹', 'خرطوش سريع', 'أسرع وأدق قليلًا.', { v: 1.4, p: 0.9 }],
        ]),
        slot('grip', '✊', 'المقبض', pick('grip', ['vert', 'ang', 'stub', 'ergo'])),
        slot('laser', '🔴', 'الليزر', pick('laser', ['red', 'green', 'tac', 'full'])),
        slot('stock', '🪵', 'الأخمص', pick('stock', ['light', 'heavy', 'cheek'])),
      ],
      presets: [
        ['💥', 'اقتحام', { choke: 'co', shell: 'bird', tube: 't1', barrel: 'short', grip: 'stub' }],
        ['🎯', 'مدى بعيد', { choke: 'ct', shell: 'slug', optic: 'x2', barrel: 'long', stock: 'cheek' }],
        ['⚡', 'سريع', { tube: 'tq', barrel: 'light', grip: 'ergo', stock: 'light' }],
      ],
    },
    lmg: {
      slots: [
        slot('optic', '🔭', 'المنظار', [
          sight('rd', 52, 1),
          sight('holo', 46, 1),
          sight('x2', 36),
          sight('x4', 20),
          sight('x6', 13.5),
        ]),
        slot('muzzle', '🔇', 'الفوهة', pick('muzzle', ['sup', 'fh', 'comp', 'brake', 'boost'])),
        slot('barrel', '📏', 'السبطانة', pick('barrel', ['long', 'short', 'heavy', 'light', 'rifled'])),
        slot('grip', '🦵', 'المقبض / الركيزة', pick('grip', ['bipod', 'vert', 'ang', 'stub', 'ergo'])),
        slot('belt', '⛓️', 'الحزام والمخزن', [
          ['ext', '📦', 'حزام ممتد', '60 طلقة تقريبًا مع تعمير أبطأ شوية.', { g: 1.5, l: 1.1 }],
          [
            'b100',
            '🥁',
            'صندوق ذخيرة كبير',
            'سعة هائلة جدًا مقابل تعمير تقيل وحركة أبطأ.',
            { g: 2.5, l: 1.35, s: 0.94 },
          ],
          ['fastb', '⚡', 'تغذية سريعة', 'تعمير أسرع بكتير.', { l: 0.7 }],
          ['cmp', '🧩', 'حزام صغير', 'سعة أقل لكن أخف وأسرع تعمير.', { g: 0.75, l: 0.8, s: 1.04 }],
        ]),
        slot('ammo', '🔸', 'الذخيرة', pick('ammo', ['ap', 'hp', 'light', 'hv', 'heavy', 'head'])),
        slot('laser', '🔴', 'الليزر', pick('laser', ['red', 'green', 'tac', 'full'])),
        slot('stock', '🪵', 'الأخمص', pick('stock', ['light', 'heavy', 'cheek'])),
      ],
      presets: [
        ['🛡️', 'دعم ثابت', { grip: 'bipod', belt: 'b100', muzzle: 'comp', stock: 'heavy', ammo: 'ap' }],
        ['🏃', 'متحرك', { barrel: 'light', belt: 'cmp', grip: 'stub', stock: 'light', laser: 'red' }],
        ['🎯', 'دقة', { optic: 'x4', barrel: 'rifled', muzzle: 'brake', ammo: 'hv' }],
      ],
    },
    rpg: {
      slots: [
        slot('optic', '🔭', 'المنظار', [
          sight('rd', 60, 1),
          sight('holo', 52, 1),
          sight('x3', 30),
          sight('x4', 22),
          sight('x6', 14),
        ]),
        slot('warhead', '🧨', 'الرأس الحربي', [
          ['he', '💣', 'شديد الانفجار', 'مدى انفجار أوسع بضرر مباشر أقل شوية.', { x: 1.35, d: 0.9 }],
          ['apw', '🔩', 'خارق', 'ضرر مباشر عالي لكن مدى أصغر.', { d: 1.4, x: 0.8 }],
          ['frag', '☄️', 'مضاد أفراد', 'مدى انفجار ضخم مع ضرر أقل.', { x: 1.7, d: 0.7 }],
          [
            'thermo',
            '🌋',
            'حراري',
            'انفجار كبير وضرر عالي، لكن تعمير أبطأ وصاروخ أبطأ.',
            { x: 1.5, d: 1.2, l: 1.2, v: 0.85 },
          ],
          ['lightw', '🪶', 'خفيف', 'صاروخ أسرع وإطلاق أسرع، وضرر أقل.', { v: 1.2, r: 0.9, d: 0.85 }],
        ]),
        slot('motor', '🚀', 'المحرك', [
          ['boostm', '🔥', 'محرك معزز', 'الصاروخ بيوصل أسرع بكتير.', { v: 1.6 }],
          ['twin', '🔥', 'محرك ثنائي المرحلة', 'أقصى سرعة، لكن وميض الإطلاق أكبر.', { v: 1.9, f: 1.4 }],
          ['quietm', '🤫', 'محرك هادئ', 'وميض أقل وارتداد أقل.', { f: 0.3, k: 0.8 }],
          ['smoothm', '🧈', 'محرك سلس', 'ارتداد أقل بكتير.', { k: 0.6 }],
        ]),
        slot('tube', '🛠️', 'الأنبوب', [
          ['padded', '🧽', 'أنبوب مبطّن', 'تعمير أسرع وارتداد أقل.', { l: 0.8, k: 0.85 }],
          ['lighttube', '🪶', 'أنبوب خفيف', 'حركة أسرع وطلقة أسرع شوية.', { s: 1.08, v: 1.05 }],
          ['heavytube', '🪨', 'أنبوب ثقيل', 'ضرر أعلى مع حركة أبطأ.', { d: 1.1, s: 0.92 }],
        ]),
        slot('load', '🎒', 'حامل الصواريخ', [
          ['rack', '📦', 'حامل إضافي', 'صاروخ زيادة في الحمولة.', { g: 1.5, l: 1.1 }],
          ['belt3', '🥁', 'حزام صواريخ', 'ضعف الحمولة تقريبًا، لكن تعمير أبطأ.', { g: 2.5, l: 1.25, s: 0.94 }],
          ['quick', '⚡', 'تعمير سريع', 'تعمير أسرع بكتير.', { l: 0.6 }],
          ['autol', '🤖', 'تعمير آلي', 'أسرع تعمير ممكن.', { l: 0.45, s: 0.97 }],
        ]),
        slot('grip', '✊', 'المقبض', pick('grip', ['vert', 'ang', 'bipod', 'ergo'])),
        slot('laser', '🔴', 'الليزر', pick('laser', ['red', 'green', 'tac', 'full'])),
        slot('stock', '🪵', 'الكتف', pick('stock', ['light', 'heavy', 'cheek'])),
      ],
      presets: [
        ['💣', 'دمار شامل', { warhead: 'thermo', tube: 'heavytube', load: 'rack', motor: 'smoothm' }],
        ['🏹', 'قنص صاروخي', { optic: 'x4', warhead: 'apw', motor: 'twin', stock: 'cheek' }],
        ['🏃', 'خفيف سريع', { warhead: 'lightw', tube: 'lighttube', load: 'autol', motor: 'boostm' }],
      ],
    },
    tesla: {
      slots: [
        slot('coil', '🌀', 'الملف', [
          ['arc', '⚡', 'ملف متشعب', 'قفزة برق زيادة على أهداف أكتر، بضرر أقل شوية.', { c: 1, d: 0.9 }],
          ['foc', '🎯', 'ملف مركّز', 'ضرر أعلى من غير قفزات زيادة.', { d: 1.25 }],
          ['storm', '🌩️', 'ملف العاصفة', 'قفزتين زيادة مع تعمير أبطأ.', { c: 2, l: 1.15 }],
        ]),
        slot('cap', '🔋', 'المكثف', [
          ['fastc', '⚡', 'مكثف سريع', 'إطلاق أسرع.', { r: 0.75 }],
          ['hvc', '💥', 'مكثف عالي الجهد', 'ضرر أعلى مع إطلاق أبطأ.', { d: 1.3, r: 1.25 }],
        ]),
        slot('batt', '🔌', 'البطارية', [
          ['big', '📦', 'بطارية كبيرة', 'شحنات أكتر مع تعمير أبطأ.', { g: 1.5, l: 1.1 }],
          ['swap', '🔁', 'تبديل سريع', 'تعمير أسرع بكتير.', { l: 0.6 }],
          ['mini', '🧩', 'بطارية صغيرة', 'شحنات أقل لكن أخف وأسرع.', { g: 0.75, l: 0.8, s: 1.04 }],
        ]),
        slot('grip', '✊', 'المقبض', pick('grip', ['vert', 'ang', 'ergo'])),
        slot('stock', '🪵', 'الكتف', pick('stock', ['light', 'heavy', 'cheek'])),
      ],
      presets: [
        ['🌩️', 'عاصفة', { coil: 'storm', batt: 'big' }],
        ['🎯', 'مركّز', { coil: 'foc', cap: 'hvc' }],
        ['⚡', 'سريع', { cap: 'fastc', batt: 'swap', grip: 'ergo' }],
      ],
    },
    grav: {
      slots: [
        slot('core', '🌀', 'النواة', [
          ['wide', '🕳️', 'نواة واسعة', 'مدى سحب وانفجار أكبر بضرر أقل شوية.', { x: 1.4, d: 0.9 }],
          ['dense', '⚫', 'نواة كثيفة', 'ضرر أعلى بمدى أصغر.', { d: 1.35, x: 0.85 }],
          ['fastc', '💨', 'نواة خفيفة', 'قذيفة أسرع وإطلاق أسرع.', { v: 1.3, r: 0.85 }],
        ]),
        slot('cell', '🔋', 'الخلايا', [
          ['cells', '📦', 'خلايا إضافية', 'قذيفة زيادة في الحمولة.', { g: 1.67, l: 1.1 }],
          ['quick', '⚡', 'تعمير سريع', 'تعمير أسرع بكتير.', { l: 0.6 }],
        ]),
        slot('grip', '✊', 'المقبض', pick('grip', ['vert', 'ang', 'ergo'])),
        slot('stock', '🪵', 'الكتف', pick('stock', ['light', 'heavy', 'cheek'])),
      ],
      presets: [
        ['🕳️', 'ثقب أسود', { core: 'wide', cell: 'cells' }],
        ['⚫', 'سحق', { core: 'dense', stock: 'heavy' }],
        ['💨', 'خاطف', { core: 'fastc', cell: 'quick', grip: 'ergo' }],
      ],
    },
  };

  // ================= الأسعار (ذهب 🪙) =================
  // سعر افتراضي لكل خانة، واستثناءات 'خانة:ملحق'. الملكية في Shop (shop.js) بمفتاح 'سلاح:خانة:ملحق'
  const SLOT_PRICE = { optic: 40, muzzle: 50, choke: 30, barrel: 50, grip: 25, mag: 40, belt: 50, cell: 50, batt: 50, ammo: 80, shell: 60, laser: 30, stock: 35, bolt: 60, trigger: 60, tube: 40, warhead: 100, motor: 80, load: 70, coil: 120, cap: 80, core: 120 };
  const OPT_PRICE = {
    'optic:rd': 20, 'optic:cq': 20, 'optic:holo': 30, 'optic:x2': 40, 'optic:x3': 50, 'optic:x4': 70, 'optic:x6': 100, 'optic:x8': 130, 'optic:x10': 160, 'optic:x12': 200,
    'muzzle:fh': 30, 'muzzle:sup': 60, 'muzzle:boost': 80,
    'barrel:short': 30, 'barrel:light': 30, 'barrel:rifled': 70,
    'grip:stub': 20, 'grip:bipod': 50,
    'mag:compact': 30, 'mag:drum': 90, 'belt:b100': 90, 'belt:cmp': 30,
    'ammo:light': 40, 'ammo:heavy': 100,
    'laser:red': 20, 'laser:full': 60,
    'stock:cheek': 40,
  };
  const priceOf = (sid, oid) => (OPT_PRICE[sid + ':' + oid] !== undefined ? OPT_PRICE[sid + ':' + oid] : SLOT_PRICE[sid] || 50);
  const akey = (wk, sid, oid) => wk + ':' + sid + ':' + oid;
  const hasShop = () => typeof Shop != 'undefined' && Shop.attOwned;
  const owns = (wk, sid, oid) => !hasShop() || Shop.attOwned(akey(wk, sid, oid));
  // الاختيارات المملوكة بس (اللي مش مملوك مبيتطبقش)
  const effSel = (k) => {
    const m = sel[k] || {},
      o = {};
    Object.keys(m).forEach((sid) => owns(k, sid, m[sid]) && (o[sid] = m[sid]));
    return o;
  };

  // ================= الحفظ =================
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(LS) || '{}');
      return o && typeof o === 'object' ? o : {};
    } catch (e) {
      return {};
    }
  }
  function save() {
    try {
      localStorage.setItem(LS, JSON.stringify(sel));
    } catch (e) {}
  }
  let sel = load();
  // تنظيف أي اختيارات قديمة مش موجودة
  KEYS.forEach((k) => {
    const cfg = CFG[k],
      m = sel[k] || {};
    Object.keys(m).forEach((sid) => {
      const s = cfg.slots.find((x) => x.id === sid);
      if (!s || !s.opts.some((o) => o.id === m[sid])) delete m[sid];
    });
    sel[k] = m;
  });
  // أول مرة بعد نظام الأسعار: اللي مركّبه اللاعب بالفعل يفضل ملكه، وبعد كده أي حاجة مش مملوكة بتتشال
  if (hasShop()) {
    const cur0 = [];
    KEYS.forEach((k) => Object.keys(sel[k]).forEach((sid) => cur0.push(akey(k, sid, sel[k][sid]))));
    Shop.grandfather(cur0);
    KEYS.forEach((k) => Object.keys(sel[k]).forEach((sid) => owns(k, sid, sel[k][sid]) || delete sel[k][sid]));
  }
  function chosen(i, m) {
    const cfg = CFG[KEYS[i]],
      out = [];
    cfg.slots.forEach((s) => {
      const o = s.opts.find((x) => x.id === (m || {})[s.id]);
      if (o) out.push(o);
    });
    return out;
  }

  // ================= حساب الإحصائيات =================
  function baseOf(i) {
    snap();
    return W0[i];
  }
  function calc(i, m) {
    snap();
    const b = W0[i];
    const r = {
      dmg: b.dmg,
      pel: b.pel || 1,
      rate: b.rate,
      rl: b.rl,
      mag: b.mag,
      spr: b.spr || 0.01,
      kk: 1,
      v: BAL0[i].v,
      spd: 1,
      fl: 1,
      hs: 0,
      splash: b.splash || 0,
      fov: ZF0[i] || 75,
      rd: 0,
      auto: b.auto || 0,
      chain: b.chain || 0,
    };
    const list = chosen(i, m);
    list.forEach((o) => {
      if (o.fx.set) Object.assign(r, o.fx.set);
    });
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
      if (f.c) r.chain += f.c;
      if (f.n) r.pel = Math.max(1, r.pel + f.n);
      if (f.z) {
        r.fov = f.z;
        r.rd = f.o ? 1 : 0;
      }
    });
    r.mag = Math.max(1, Math.round(b.mag * g));
    return r;
  }

  // تطبيق الملحقات على إحصائيات اللعبة الحقيقية (بتتندهي وقت بدء المهمة)
  // ================= الشكل المرئي للملحقات على السلاح =================
  // مراسي لكل سلاح (إحداثيات مجسّم السلاح): mz فوهة | gr تحت السبطانة | mg مخزن | lz ليزر | sk أخمص | op قاعدة المنظار
  const ANC = [
    {
      mz: [0, 0, -0.51],
      gr: [0, -0.03, -0.3],
      mg: [0, -0.2, -0.01],
      lz: [0.04, 0, -0.34],
      sk: [0, -0.025, 0.41],
      op: null,
    },
    { mz: [0, 0, -0.6], gr: [0, -0.05, -0.25], mg: [0, -0.07, 0.04], lz: null, sk: [0, -0.045, 0.41], op: null },
    { mz: [0, 0.012, -0.205], gr: null, mg: [0, -0.1, 0.065], lz: [0, -0.045, -0.1], sk: null, op: [0, 0.045, 0.08] },
    {
      mz: [0, 0.025, -0.5],
      gr: [0, -0.07, -0.22],
      mg: null,
      lz: [0, -0.07, -0.2],
      sk: [0, -0.02, 0.43],
      op: [0, 0.047, -0.1],
    },
    {
      mz: [0, 0, -0.51],
      gr: [0, -0.06, -0.3],
      mg: [-0.065, -0.12, 0.02],
      lz: [0.045, 0, -0.34],
      sk: [0, -0.03, 0.42],
      op: [0, 0.1, -0.04],
    },
    { mz: null, gr: [0, -0.1, -0.1], mg: null, lz: [0, -0.07, -0.05], sk: null, op: [0, 0.05, 0.05] },
    { mz: null, gr: null, mg: null, lz: null, sk: [0, -0.025, 0.41], op: null },
    { mz: null, gr: null, mg: null, lz: null, sk: [0, -0.025, 0.41], op: null },
    { mz: [0, 0.02, -0.42], gr: null, mg: null, lz: [0, -0.045, -0.12], sk: null, op: [0, 0.05, -0.02] },
  ];
  function visualize(i, m) {
    try {
      const T = THREE,
        g = GM[i],
        A = ANC[i];
      if (!g) return 0;
      if (g.userData.attG) {
        g.remove(g.userData.attG);
        g.userData.attG.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
      }
      const G = new T.Group();
      g.userData.attG = G;
      g.add(G);
      const ph = (c, sh, em) =>
        new T.MeshPhongMaterial({ color: c, shininess: sh || 60, specular: 0x444444, emissive: em || 0 });
      const B = (w, h, d, x, y, z, c, rx, rz, em) => {
        const o = new T.Mesh(new T.BoxGeometry(w, h, d), ph(c, 50, em));
        o.position.set(x, y, z);
        if (rx) o.rotation.x = rx;
        if (rz) o.rotation.z = rz;
        G.add(o);
        return o;
      };
      const Z = (r1, r2, l, x, y, z, c, em) => {
        const o = new T.Mesh(new T.CylinderGeometry(r1, r2, l, 14), ph(c, 70, em));
        o.rotation.x = Math.PI / 2;
        o.position.set(x, y, z);
        G.add(o);
        return o;
      };
      const X = (r, l, x, y, z, c) => {
        const o = new T.Mesh(new T.CylinderGeometry(r, r, l, 16), ph(c, 40));
        o.rotation.z = Math.PI / 2;
        o.position.set(x, y, z);
        G.add(o);
        return o;
      };
      const s = m || {},
        K = 0x141618,
        DK = 0x0c0d0e;
      let ext = 0;
      // السبطانة
      if (A.mz) {
        const [mx, my, mz] = A.mz,
          b = s.barrel || s.choke;
        if (b === 'long') {
          Z(0.011, 0.011, 0.1, mx, my, mz - 0.05, 0x101112);
          ext += 0.1;
        } else if (b === 'heavy') {
          Z(0.02, 0.02, 0.2, mx, my, mz + 0.09, 0x1c1e20);
        }
        const o = mz - ext;
        const mzl = s.muzzle || s.choke;
        if (mzl === 'sup') {
          Z(0.017, 0.017, 0.14, mx, my, o - 0.06, K);
          ext += 0.12;
        } else if (mzl === 'fh') {
          Z(0.018, 0.015, 0.06, mx, my, o - 0.02, 0x1a1c1e);
          for (let k = 0; k < 3; k++) B(0.044, 0.005, 0.008, mx, my, o - 0.035 + k * 0.013, DK);
          ext += 0.05;
        } else if (mzl === 'comp') {
          Z(0.021, 0.021, 0.07, mx, my, o - 0.025, 0x202326);
          B(0.044, 0.02, 0.012, mx, my + 0.004, o - 0.03, DK);
          B(0.044, 0.02, 0.012, mx, my + 0.004, o - 0.05, DK);
          ext += 0.06;
        } else if (mzl === 'brake') {
          Z(0.021, 0.021, 0.055, mx, my, o - 0.02, 0x2a2d30);
          B(0.05, 0.006, 0.04, mx, my, o - 0.02, DK);
          B(0.006, 0.05, 0.04, mx, my, o - 0.02, DK);
          ext += 0.05;
        } else if (mzl === 'boost') {
          Z(0.012, 0.03, 0.08, mx, my, o - 0.035, 0x8a3a1a, 0x2a0c00);
          ext += 0.07;
        } else if (mzl === 'ct') {
          Z(0.016, 0.016, 0.04, mx, my, o - 0.02, 0x1a1c1e);
          ext += 0.03;
        } else if (mzl === 'cm') {
          Z(0.02, 0.02, 0.045, mx, my, o - 0.02, 0x1a1c1e);
          ext += 0.04;
        } else if (mzl === 'co') {
          Z(0.026, 0.026, 0.05, mx, my, o - 0.02, 0x1a1c1e);
          ext += 0.045;
        }
      }
      // المقبض الأمامي
      if (A.gr && s.grip) {
        const [gx, gy, gz] = A.gr;
        if (s.grip === 'vert') B(0.026, 0.09, 0.032, gx, gy - 0.045, gz, 0x1c1e20);
        else if (s.grip === 'ang') B(0.03, 0.06, 0.05, gx, gy - 0.03, gz - 0.02, 0x1c1e20, 0.7);
        else if (s.grip === 'stub') B(0.03, 0.035, 0.045, gx, gy - 0.018, gz, 0x1c1e20);
        else if (s.grip === 'ergo') B(0.032, 0.05, 0.06, gx, gy - 0.025, gz + 0.02, 0x2a2d30, -0.3);
        else if (s.grip === 'bipod') {
          B(0.008, 0.11, 0.008, gx + 0.035, gy - 0.05, gz - 0.03, 0x2a2d30, 0.35, -0.35);
          B(0.008, 0.11, 0.008, gx - 0.035, gy - 0.05, gz - 0.03, 0x2a2d30, 0.35, 0.35);
          B(0.04, 0.012, 0.012, gx, gy - 0.01, gz - 0.03, 0x2a2d30);
        }
      }
      // المخزن / الحزام / الأنبوب
      const mg = s.mag || s.belt;
      if (A.mg && mg) {
        const [mx, my, mz] = A.mg;
        if (mg === 'ext' || mg === 'b100') B(0.044, 0.09, 0.056, mx, my - 0.1, mz, 0x1a1c1e);
        else if (mg === 'fast') {
          B(0.05, 0.02, 0.06, mx, my - 0.1, mz, 0xd9aa3a);
        } else if (mg === 'drum') X(0.06, 0.06, mx, my - 0.08, mz, 0x2a2d30);
        else if (mg === 'fastb') B(0.1, 0.016, 0.16, mx, my - 0.07, mz, 0xd9aa3a);
      }
      if (i === 3 && s.tube) {
        const L = { t1: 0.06, t2: 0.12, tq: 0.2, ts: 0.03 }[s.tube] || 0.06;
        Z(0.017, 0.017, L, 0, -0.028, -0.49 - L / 2 - 0.002, 0x2a2d30);
        ext = Math.max(ext, 0);
      }
      // الليزر
      if (A.lz && s.laser) {
        const [lx, ly, lz] = A.lz,
          col = { red: 0xff2020, green: 0x20ff50, tac: 0xffffff, full: 0xff40ff }[s.laser] || 0xff2020;
        B(0.02, 0.022, 0.06, lx, ly, lz, 0x15171a);
        B(0.008, 0.008, 0.012, lx, ly, lz - 0.036, col, 0, 0, col);
        if (s.laser === 'tac') B(0.02, 0.02, 0.012, lx, ly + 0.018, lz - 0.01, 0xdddddd, 0, 0, 0x888888);
        if (s.laser === 'full') B(0.022, 0.022, 0.04, lx, ly + 0.02, lz - 0.01, 0x2a2d30);
      }
      // الأخمص
      if (A.sk && s.stock) {
        const [kx, ky, kz] = A.sk;
        if (s.stock === 'heavy') B(0.062, 0.13, 0.09, kx, ky, kz + 0.04, 0x1c1e20);
        else if (s.stock === 'cheek') B(0.05, 0.03, 0.14, kx, ky + 0.075, kz - 0.08, 0x2a2d30);
        else if (s.stock === 'light') B(0.04, 0.03, 0.12, kx, ky - 0.03, kz - 0.05, 0x2a2d30);
      }
      // المنظار (الأسلحة اللي مفيهاش منظار ثابت)
      if (A.op && s.optic) {
        const [ox, oy, oz] = A.op,
          o = s.optic;
        if (o === 'rd' || o === 'cq') {
          B(0.03, 0.012, 0.05, ox, oy + 0.006, oz, K);
          B(0.006, 0.036, 0.04, ox + 0.016, oy + 0.028, oz, K);
          B(0.006, 0.036, 0.04, ox - 0.016, oy + 0.028, oz, K);
          B(0.026, 0.03, 0.003, ox, oy + 0.03, oz - 0.02, 0x88b8c8);
          B(0.004, 0.004, 0.002, ox, oy + 0.03, oz - 0.022, 0xff2a2a, 0, 0, 0xff2a2a);
        } else if (o === 'holo') {
          B(0.04, 0.012, 0.07, ox, oy + 0.006, oz, K);
          B(0.007, 0.05, 0.06, ox + 0.024, oy + 0.034, oz, K);
          B(0.007, 0.05, 0.06, ox - 0.024, oy + 0.034, oz, K);
          B(0.05, 0.008, 0.06, ox, oy + 0.06, oz, K);
          B(0.04, 0.04, 0.003, ox, oy + 0.034, oz - 0.03, 0x88b8c8);
        } else {
          const n = +String(o).replace(/\D/g, '') || 2,
            L = 0.1 + Math.min(n, 12) * 0.012,
            R = 0.018 + Math.min(n, 12) * 0.0018;
          Z(R, R, L, ox, oy + 0.045, oz, 0x1c1f1a);
          Z(R * 1.5, R, 0.03, ox, oy + 0.045, oz - L / 2 - 0.008, 0x0d0e0d);
          B(0.02, 0.03, 0.02, ox, oy + 0.02, oz - L * 0.3, K);
          B(0.02, 0.03, 0.02, ox, oy + 0.02, oz + L * 0.3, K);
        }
      }
      return ext;
    } catch (e) {
      console.warn('att visual', e);
      return 0;
    }
  }

  window.applyAtt = function () {
    snap();
    for (let i = 0; i < KEYS.length; i++) {
      const m = calc(i, effSel(KEYS[i]));
      const X = W[i];
      Object.keys(X).forEach((k) => delete X[k]);
      Object.assign(X, W0[i]);
      X.dmg = m.dmg;
      X.rate = m.rate;
      X.rl = m.rl;
      X.mag = m.mag;
      X.spr = m.spr;
      X.kk = m.kk;
      X.spd = m.spd;
      X.fl = m.fl;
      if (m.pel > 1 || W0[i].pel) X.pel = m.pel;
      if (m.hs) X.hs = (W0[i].hs || 2.5) + m.hs;
      if (W0[i].splash) X.splash = m.splash;
      if (W0[i].chain) X.chain = m.chain;
      if (m.auto) X.auto = 1;
      else delete X.auto;
      BAL[i] = Object.assign({}, BAL0[i], { v: m.v });
      const baseF = ZF0[i];
      if (m.fov < 75) {
        ZF[i] = m.fov;
        SS[i] = baseF === m.fov && SS0[i] ? SS0[i] : Math.max(0.0008, (0.005 * m.fov) / 75);
      } else {
        delete ZF[i];
        delete SS[i];
      }
      ZR[i] = m.rd ? 1 : 0;
      {
        const e = visualize(i, effSel(KEYS[i]));
        if (W0[i].fz !== undefined) X.fz = W0[i].fz - e;
      }
    }
  };

  // ================= الواجهة =================
  const $ = (id) => document.getElementById(id);
  let cur = 0,
    focusOpt = null;

  const LABELS = {
    d: 'الضرر',
    r: 'سرعة الإطلاق',
    l: 'سرعة التعمير',
    g: 'السعة',
    p: 'الدقة',
    k: 'الثبات',
    v: 'سرعة الطلقة',
    s: 'الحركة',
    f: 'إخفاء الوميض',
    h: 'ضرر الرأس',
    x: 'مدى الانفجار',
    z: 'التقريب',
  };
  const INVERSE = { r: 1, l: 1, p: 1, k: 1, f: 1 };
  function pctText(r) {
    const p = Math.round((r - 1) * 100);
    return (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + '٪';
  }
  function arabicDigits(s) {
    return String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  }
  const ltr = (t) => '<bdi dir="ltr">' + t + '</bdi>';
  function effectChips(o, i) {
    const out = [],
      f = o.fx;
    Object.keys(f).forEach((k) => {
      if (k === 'set' || k === 'o' || k === 'n' || k === 'c') return;
      let ratio;
      if (k === 'h') ratio = 1 + f.h / 2.5;
      else if (k === 'z') ratio = (ZF0[i] || 75) / f.z;
      else ratio = INVERSE[k] ? 1 / f[k] : f[k];
      const p = Math.round((ratio - 1) * 100);
      if (!p) return;
      out.push({ t: LABELS[k] + ' ' + ltr(arabicDigits(pctText(ratio))), good: p > 0 });
    });
    if (f.n) out.push({ t: 'عدد الشظايا ' + ltr(arabicDigits((f.n > 0 ? '+' : '−') + Math.abs(f.n))), good: f.n > 0 });
    if (f.c) out.push({ t: 'قفزات البرق ' + ltr(arabicDigits((f.c > 0 ? '+' : '−') + Math.abs(f.c))), good: f.c > 0 });
    if (f.set && f.set.pel === 1) out.push({ t: 'رصاصة واحدة', good: true });
    if (f.set && f.set.auto) out.push({ t: 'إطلاق آلي', good: true });
    return out;
  }

  function count(i) {
    return Object.keys(sel[KEYS[i]] || {}).length;
  }

  function renderTabs() {
    $('att-tabs').innerHTML = KEYS.map(
      (k, i) =>
        '<button type="button" class="att-tab' +
        (i === cur ? ' on' : '') +
        '" data-i="' +
        i +
        '">' +
        '<span class="att-tab-ic">' +
        ICONS[k] +
        '</span>' +
        '<span class="att-tab-nm">' +
        NAMES[k] +
        '</span>' +
        (count(i) ? '<b class="att-badge">' + arabicDigits(count(i)) + '</b>' : '') +
        '</button>',
    ).join('');
  }

  function renderSlots() {
    const k = KEYS[cur],
      cfg = CFG[k],
      m = sel[k];
    let h =
      '<div class="att-presets"><span class="att-pre-t">تجهيزات جاهزة:</span>' +
      cfg.presets
        .map((p, j) => '<button type="button" class="att-pre" data-p="' + j + '">' + p[0] + ' ' + p[1] + '</button>')
        .join('') +
      '</div>';
    cfg.slots.forEach((s) => {
      h +=
        '<div class="att-slot"><div class="att-slot-t">' +
        s.icon +
        ' ' +
        s.title +
        '</div><div class="att-opts">' +
        s.opts
          .map(
            (o) =>
              '<button type="button" class="att-opt' +
              (m[s.id] === o.id ? ' on' : '') +
              '" data-s="' +
              s.id +
              '" data-o="' +
              o.id +
              '">' +
              '<span class="att-opt-ic">' +
              o.icon +
              '</span><span class="att-opt-nm">' +
              o.name +
              '</span>' +
              (owns(k, s.id, o.id) ? '' : '<span class="att-pr">🔒 ' + priceOf(s.id, o.id) + ' 🪙</span>') +
              '</button>',
          )
          .join('') +
        '</div></div>';
    });
    $('att-slots').innerHTML = h;
  }

  function renderInfo() {
    const box = $('att-info');
    if (!focusOpt) {
      box.innerHTML =
        '<span class="att-hint">اضغط على أي ملحق لتركيبه، واضغط عليه تاني لإزالته. التفاصيل هتظهر هنا.</span>';
      return;
    }
    const o = focusOpt,
      on = (sel[KEYS[cur]] || {})[o.slot] === o.o.id;
    box.innerHTML =
      '<div class="att-info-h"><b>' +
      o.o.icon +
      ' ' +
      o.o.name +
      '</b>' +
      (on ? '<em class="att-on">مركّب ✓</em>' : '') +
      '</div>' +
      (owns(KEYS[cur], o.slot, o.o.id)
        ? ''
        : '<div class="att-buy"><span>🔒 ' +
          priceOf(o.slot, o.o.id) +
          ' 🪙 · رصيدك ' +
          (hasShop() ? Shop.coins : 0) +
          '</span><button type="button" id="att-buy"' +
          (hasShop() && Shop.coins >= priceOf(o.slot, o.o.id) ? '' : ' disabled') +
          '>شراء وتركيب</button></div>') +
      '<p>' +
      o.o.desc +
      '</p><div class="att-chips">' +
      effectChips(o.o, cur)
        .map((c) => '<span class="att-chip ' + (c.good ? 'pos' : 'neg') + '">' + c.t + '</span>')
        .join('') +
      '</div>';
  }

  function renderStats() {
    const i = cur,
      k = KEYS[i],
      b = baseOf(i),
      m = calc(i, sel[k]);
    const dmgR = (m.dmg * m.pel) / (b.dmg * (b.pel || 1));
    const rows = [
      ['الضرر', dmgR],
      ['سرعة الإطلاق', b.rate / m.rate],
    ];
    if (i !== 1) rows.push(['الدقة', (b.spr || 0.01) / m.spr]);
    rows.push(
      ['الثبات', 1 / m.kk],
      ['سرعة التعمير', b.rl / m.rl],
      ['السعة', m.mag / b.mag, arabicDigits(m.mag) + ' طلقة'],
      ['سرعة الطلقة', m.v / BAL0[i].v],
      ['الحركة', m.spd],
      ['التقريب', (ZF0[i] || 75) / m.fov],
    );
    if (b.splash) rows.push(['مدى الانفجار', m.splash / b.splash]);
    $('att-stats-body').innerHTML = rows
      .map((r) => {
        const ratio = r[1],
          p = Math.round((ratio - 1) * 100),
          w = Math.max(6, Math.min(100, ratio * 50));
        const cls = p > 0 ? 'pos' : p < 0 ? 'neg' : '';
        return (
          '<div class="att-stat"><div class="att-stat-h"><span>' +
          r[0] +
          '</span><span class="' +
          cls +
          '">' +
          (r[2] ? r[2] + ' · ' : '') +
          (p ? ltr(arabicDigits(pctText(ratio))) : 'أساسي') +
          '</span></div>' +
          '<div class="att-bar"><i class="' +
          cls +
          '" style="width:' +
          w +
          '%"></i><u></u></div></div>'
        );
      })
      .join('');
    $('att-stats-title').textContent = NAMES[k];
  }

  function renderAll() {
    renderTabs();
    renderSlots();
    renderStats();
    renderInfo();
  }

  function setOpt(sid, oid) {
    const k = KEYS[cur];
    if (sel[k][sid] === oid) delete sel[k][sid];
    else sel[k][sid] = oid;
    save();
  }

  function init() {
    if (!$('att')) return;
    $('att-open').addEventListener('click', () => {
      $('att').classList.remove('hidden');
      renderAll();
    });
    $('att-back').addEventListener('click', () => $('att').classList.add('hidden'));
    $('att-reset').addEventListener('click', () => {
      sel[KEYS[cur]] = {};
      save();
      focusOpt = null;
      renderAll();
    });
    $('att-reset-all').addEventListener('click', () => {
      KEYS.forEach((k) => {
        sel[k] = {};
      });
      save();
      focusOpt = null;
      renderAll();
    });
    $('att-tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.att-tab');
      if (!b) return;
      cur = +b.dataset.i;
      focusOpt = null;
      renderAll();
    });
    $('att-info').addEventListener('click', (e) => {
      if (!e.target.closest('#att-buy') || !focusOpt || !hasShop()) return;
      const wk = KEYS[cur];
      if (Shop.buyAtt(akey(wk, focusOpt.slot, focusOpt.o.id), priceOf(focusOpt.slot, focusOpt.o.id))) {
        sel[wk][focusOpt.slot] = focusOpt.o.id;
        save();
        renderAll();
      }
    });
    $('att-slots').addEventListener('click', (e) => {
      const p = e.target.closest('.att-pre');
      if (p) {
        const pr = CFG[KEYS[cur]].presets[+p.dataset.p];
        const pm = {};
        Object.keys(pr[2]).forEach((sid) => owns(KEYS[cur], sid, pr[2][sid]) && (pm[sid] = pr[2][sid]));
        sel[KEYS[cur]] = pm; // بيتركّب اللي مملوك بس
        save();
        focusOpt = null;
        renderAll();
        return;
      }
      const b = e.target.closest('.att-opt');
      if (!b) return;
      const s = CFG[KEYS[cur]].slots.find((x) => x.id === b.dataset.s),
        o = s.opts.find((x) => x.id === b.dataset.o);
      if (owns(KEYS[cur], s.id, o.id)) setOpt(s.id, o.id);
      focusOpt = { slot: s.id, o };
      const sc = $('att-slots').scrollTop;
      renderTabs();
      renderSlots();
      renderStats();
      renderInfo();
      $('att-slots').scrollTop = sc;
      try {
        navigator.vibrate && navigator.vibrate(8);
      } catch (_) {}
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // للاختبار
  window.__ATT = { CFG, KEYS, calc, sel: () => sel, priceOf, effSel };
})();
