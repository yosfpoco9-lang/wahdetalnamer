const weaponNames = {
  rifle: "الرشاش",
  sniper: "القناصة",
  pistol: "المسدس",
  shotgun: "الشوزن",
  lmg: "الرشاش الخفيف",
  rpg: "القاذف الصاروخي"
};

let selectedMode = "tdm";
let selectedWeapons = ["rifle", "sniper"];

const modeButtons = document.querySelectorAll(".tu-mode-btn:not(.tu-mapb)");
const weaponCards = document.querySelectorAll(".tu-weapon-card");
const primaryLabel = document.getElementById("primary-weapon-label");
const secondaryLabel = document.getElementById("secondary-weapon-label");
const countBadge = document.getElementById("weapon-count-badge");

function refreshWeaponUI() {
  weaponCards.forEach((card) => {
    const key = card.dataset.weapon;
    const idx = selectedWeapons.indexOf(key);
    const slotTag = card.querySelector(".tu-weapon-slot");

    if (idx === 0) {
      card.classList.add("selected");
      slotTag.textContent = "أساسي";
    } else if (idx === 1) {
      card.classList.add("selected");
      slotTag.textContent = "ثانوي";
    } else {
      card.classList.remove("selected");
      slotTag.textContent = "";
    }
  });

  primaryLabel.textContent = weaponNames[selectedWeapons[0]] || "—";
  secondaryLabel.textContent = weaponNames[selectedWeapons[1]] || "—";
  countBadge.textContent = `تم اختيار ${selectedWeapons.length} / 2`;
}

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedMode = btn.dataset.mode;
  });
});

weaponCards.forEach((card) => {
  card.addEventListener("click", () => {
    const key = card.dataset.weapon;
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

// زرار البدء: إخفاء القائمة (تشغيل المعركة نفسه في game.js: start())
document.getElementById("start-game-btn").addEventListener("click", () => {
  if (selectedWeapons.length < 2) return;
  document.getElementById("main-menu").classList.add("hidden");
});

refreshWeaponUI();

let selectedMap = "airport";
document.querySelectorAll(".tu-mapb").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".tu-mapb").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    selectedMap = b.dataset.map;
  });
});
