let selectedMode = 'tdm';
let selectedWeapons = ['rifle', 'sniper'];
let selectedSidearm = 'pistol'; // المسدس الجانبي (ثالث سلاح): pistol أو revolver
const SIDEARMS = ['pistol', 'revolver'];

const modeButtons = document.querySelectorAll('.tu-mode-btn:not(.tu-mapb)');
const weaponCards = document.querySelectorAll('.tu-weapon-card[data-weapon]');
const countBadge = document.getElementById('weapon-count-badge');

function refreshWeaponUI() {
  weaponCards.forEach((card) => {
    const key = card.dataset.weapon;
    const idx = selectedWeapons.indexOf(key);
    const slotTag = card.querySelector('.tu-weapon-slot');

    if (SIDEARMS.indexOf(key) >= 0) {
      const on = key === selectedSidearm;
      card.classList.toggle('selected', on);
      slotTag.textContent = on ? 'جانبي' : '';
    } else if (idx === 0) {
      card.classList.add('selected');
      slotTag.textContent = 'أساسي';
    } else if (idx === 1) {
      card.classList.add('selected');
      slotTag.textContent = 'ثانوي';
    } else {
      card.classList.remove('selected');
      slotTag.textContent = '';
    }
  });

  countBadge.textContent = `تم اختيار ${selectedWeapons.length} / 2 + جانبي: ${selectedSidearm === 'revolver' ? 'ريفولفر' : 'مسدس'}`;
  // عدّاد الأسلحة المختارة على كل قسم
  document.querySelectorAll('.tu-cat').forEach((t) => {
    const n = document.querySelectorAll('.tu-cat-sec[data-cat="' + t.dataset.cat + '"] .tu-weapon-card.selected').length;
    t.querySelector('.tu-cat-n').textContent = n ? n : '';
  });
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    modeButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedMode = btn.dataset.mode;
  });
});

weaponCards.forEach((card) => {
  card.addEventListener('click', () => {
    const key = card.dataset.weapon;
    if (typeof Shop != 'undefined') Shop.decorate();
    if (typeof Shop != 'undefined' && !Shop.owned(key)) {
      Shop.open(key); // سلاح مقفول: افتح المتجر على السلاح ده
      return;
    }
    if (SIDEARMS.indexOf(key) >= 0) {
      selectedSidearm = key; // المسدسات بتتختار كسلاح جانبي منفصل عن الاتنين الأساسيين
      refreshWeaponUI();
      return;
    }
    const idx = selectedWeapons.indexOf(key);

    if (idx !== -1) {
      if (selectedWeapons.length > 1) selectedWeapons.splice(idx, 1);
    } else if (selectedWeapons.length < 2) {
      selectedWeapons.push(key);
    } else {
      // استبدال السلاح الثانوي تلقائياً لسرعة التبديل على الموبايل
      selectedWeapons[1] = key;
    }
    refreshWeaponUI();
  });
});

// تبويبات أقسام الأسلحة
document.querySelectorAll('.tu-cat').forEach((t) => {
  t.addEventListener('click', () => {
    document.querySelectorAll('.tu-cat').forEach((x) => x.classList.toggle('active', x === t));
    document.querySelectorAll('.tu-cat-sec').forEach((s) => s.classList.toggle('active', s.dataset.cat === t.dataset.cat));
  });
});

// زرار البدء: إخفاء القائمة (تشغيل المعركة نفسه في game.js: start())
document.getElementById('start-game-btn').addEventListener('click', () => {
  if (typeof Shop != 'undefined') {
    Shop.sanitize(selectedWeapons);
    if (!Shop.owned(selectedSidearm)) selectedSidearm = 'pistol';
  }
  if (selectedWeapons.length < 2) return;
  document.getElementById('main-menu').classList.add('hidden');
});

if (typeof Shop != 'undefined') Shop.sanitize(selectedWeapons);
refreshWeaponUI();
typeof Shop != 'undefined' && Shop.decorate();

let selectedMap = 'airport';
document.querySelectorAll('.tu-mapb').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.tu-mapb').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    selectedMap = b.dataset.map;
  });
});

// ===== شاشة القائمة: أوفلاين (المهمة العادية) / العتاد — واحدة بس ظاهرة في المرة =====
(function () {
  const body = document.getElementById('tu-body');
  const bOff = document.getElementById('offline-open');
  const bLd = document.getElementById('loadout-open');
  if (!body || !bOff || !bLd) return;
  function view(v) {
    body.dataset.view = v;
    bOff.classList.toggle('on', v === 'offline');
    bLd.classList.toggle('on', v === 'loadout');
  }
  bOff.addEventListener('click', () => view('offline'));
  bLd.addEventListener('click', () => view('loadout'));
  // زرار بدء المهمة جوّه شاشة العتاد (نفس زرار «ابدأ المهمة»)
  const st = document.getElementById('ld-start');
  if (st) st.addEventListener('click', () => document.getElementById('start-game-btn').click());
  view('offline');
})();
