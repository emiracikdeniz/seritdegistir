// ================= OYUN VERİLERİ VE ARABA LİSTESİ =================
const CAR_DATABASE = [
    { id: 'tofas', name: 'Tofaş', price: 0, color: '#2ecc71', speedBonus: 0 },
    { id: 'sahin', name: 'Şahin', price: 50, color: '#f39c12', speedBonus: 0.5 },
    { id: 'kartal', name: 'Kartal', price: 70, color: '#95a5a6', speedBonus: 0.8 },
    { id: 'egea', name: 'Egea', price: 100, color: '#3498db', speedBonus: 1.2 },
    { id: 'megane', name: 'Megane', price: 150, color: '#9b59b6', speedBonus: 1.8 },
    { id: 'motorsiklet', name: 'Motorsiklet', price: 500, color: '#e67e22', speedBonus: 3.0 },
    { id: 'togg', name: 'Togg', price: 1000, color: '#00ced1', speedBonus: 4.0 },
    { id: 'tir', name: 'Tır', price: 1500, color: '#1abc9c', speedBonus: 2.5 }
];

// Kalıcı Durum (Kullanıcı Verileri - Tarayıcı Hafızası)
let userState = {
    totalPoints: 0,
    ownedCars: ['tofas'],
    activeCar: 'tofas',
    carLevels: { tofas: 1, sahin: 1, kartal: 1, egea: 1, megane: 1, motorsiklet: 1, togg: 1, tir: 1 }
};

// Yerel hafızadan yükleme yap
if (localStorage.getItem('serit_degistir_save')) {
    userState = JSON.parse(localStorage.getItem('serit_degistir_save'));
}

function saveGame() {
    localStorage.setItem('serit_degistir_save', JSON.stringify(userState));
}

// ================= AKTİF OYUN DEĞİŞKENLERİ =================
let gameActive = false;
let currentLane = 1; // 0: Sol, 1: Orta, 2: Sağ
const lanePositions = ['calc(16.66% - 28px)', 'calc(50% - 28px)', 'calc(83.33% - 28px)'];

let score = 0;
let fuel = 100;
let startTime = 0;
let gameSpeed = 5;
let traffic = [];
let spawnTimer = 0;
let gameLoopId = null;

// ================= DOM ELEMENTLERİ =================
const screens = {
    mainMenu: document.getElementById('main-menu'),
    gallery: document.getElementById('gallery-screen'),
    garage: document.getElementById('garage-screen'),
    gameplay: document.getElementById('gameplay-screen'),
    gameOver: document.getElementById('game-over-screen')
};

// UI Güncelleme Elemanları
const menuTotalPoints = document.getElementById('menu-total-points');
const hudScore = document.getElementById('hud-score');
const hudTime = document.getElementById('hud-time');
const fuelBar = document.getElementById('fuel-bar');
const playerCar = document.getElementById('player-car');
const trafficContainer = document.getElementById('traffic-container');

// ================= EKRAN GEÇİŞLERİ VE YÖNLENDİRME =================
function showScreen(screenKey) {
    Object.keys(screens).forEach(key => {
        if (key === screenKey) screens[key].classList.remove('hidden');
        else screens[key].classList.add('hidden');
    });
    updatePointsDisplays();
}

function updatePointsDisplays() {
    menuTotalPoints.innerText = `TOPLAM PUAN: ${userState.totalPoints}`;
    document.querySelectorAll('.current-points-display').forEach(el => {
        el.innerText = `PUAN: ${userState.totalPoints}`;
    });
}

// Navigasyon Tetikleyicileri
document.getElementById('nav-play-btn').addEventListener('click', () => { initGame(); showScreen('gameplay'); });
document.getElementById('nav-gallery-btn').addEventListener('click', () => { renderGallery(); showScreen('gallery'); });
document.getElementById('nav-garage-btn').addEventListener('click', () => { renderGarage(); showScreen('garage'); });
document.getElementById('back-from-gallery').addEventListener('click', () => showScreen('mainMenu'));
document.getElementById('back-from-garage').addEventListener('click', () => showScreen('mainMenu'));
document.getElementById('menu-game-btn').addEventListener('click', () => showScreen('mainMenu'));
document.getElementById('restart-game-btn').addEventListener('click', () => { initGame(); showScreen('gameplay'); });

// ================= GALERİ SİSTEMİ =================
function renderGallery() {
    const listContainer = document.getElementById('gallery-car-list');
    listContainer.innerHTML = '';

    CAR_DATABASE.forEach(car => {
        const isOwned = userState.ownedCars.includes(car.id);
        const item = document.createElement('div');
        item.className = `car-item ${isOwned ? 'owned' : ''}`;
        
        item.innerHTML = `
            <div>
                <strong>${car.name}</strong><br>
                <span style="font-size:12px; color:#aaa;">${isOwned ? 'Satın Alındı' : car.price + ' Puan'}</span>
            </div>
            <button class="car-buy-btn ${isOwned ? 'disabled' : ''}" ${isOwned ? 'disabled' : ''} onclick="buyCar('${car.id}', ${car.price})">
                ${isOwned ? 'SAHİPSİN' : 'SATIN AL'}
            </button>
        `;
        listContainer.appendChild(item);
    });
}

window.buyCar = function(carId, price) {
    if (userState.totalPoints >= price && !userState.ownedCars.includes(carId)) {
        userState.totalPoints -= price;
        userState.ownedCars.push(carId);
        userState.activeCar = carId; // Otomatik seç
        saveGame();
        renderGallery();
    } else {
        alert("Yetersiz puan veya arabaya zaten sahipsiniz!");
    }
};

// ================= GARAJ & SEVİYE ATLATMA =================
function renderGarage() {
    const activeCarData = CAR_DATABASE.find(c => c.id === userState.activeCar);
    const currentLevel = userState.carLevels[activeCarData.id] || 1;
    const upgradeCost = currentLevel * 50; // Seviye başına maliyet artışı

    document.getElementById('preview-car-name').innerText = activeCarData.name;
    document.getElementById('preview-car-level').innerText = `Seviye: ${currentLevel}`;
    
    const visual = document.getElementById('preview-car-visual');
    visual.style.backgroundColor = activeCarData.color;
    
    // Seviye 2 ve üzeriyse animasyon parlama efektini aç
    if (currentLevel > 1) {
        visual.classList.add('level-up-glow');
    } else {
        visual.classList.remove('level-up-glow');
    }

    const upgradeBtn = document.getElementById('upgrade-car-btn');
    upgradeBtn.innerText = `SEVİYE ATLAT (${upgradeCost} Puan)`;
}

document.getElementById('upgrade-car-btn').addEventListener('click', () => {
    const activeCarData = CAR_DATABASE.find(c => c.id === userState.activeCar);
    const currentLevel = userState.carLevels[activeCarData.id] || 1;
    const upgradeCost = currentLevel * 50;

    if (userState.totalPoints >= upgradeCost) {
        userState.totalPoints -= upgradeCost;
        userState.carLevels[activeCarData.id] = currentLevel + 1;
        saveGame();
        renderGarage();
    } else {
        alert("Seviye atlamak için yeterli puanınız yok!");
    }
});

// ================= OYUN MOTORU (GAMEPLAY) =================
function initGame() {
    gameActive = true;
    score = 0;
    fuel = 100;
    currentLane = 1;
    gameSpeed = 5;
    spawnTimer = 0;
    traffic = [];
    trafficContainer.innerHTML = '';
    startTime = Date.now();

    // Aktif aracın renk ve seviye tasarımını yükle
    const activeCarData = CAR_DATABASE.find(c => c.id === userState.activeCar);
    const currentLevel = userState.carLevels[userState.activeCar] || 1;
    
    playerCar.style.backgroundColor = activeCarData.color;
    playerCar.style.left = lanePositions[currentLane];
    
    if (currentLevel > 1) {
        playerCar.classList.add('level-up-glow');
    } else {
        playerCar.classList.remove('level-up-glow');
    }

    gameLoop();
}

// Şerit Değiştirme Tetikleyicileri
function moveLeft() {
    if (gameActive && currentLane > 0) {
        currentLane--;
        playerCar.style.left = lanePositions[currentLane];
    }
}

function moveRight() {
    if (gameActive && currentLane < 2) {
        currentLane++;
        playerCar.style.left = lanePositions[currentLane];
    }
}

// Kontrol Alanları Ataması
document.getElementById('left-control-zone').addEventListener('click', moveLeft);
document.getElementById('right-control-zone').addEventListener('click', moveRight);
window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') moveLeft();
    if (e.key === 'ArrowRight') moveRight();
});

// Trafik ve Maganda Oluşturma
function spawnTraffic() {
    const lane = Math.floor(Math.random() * 3);
    const isMaganda = Math.random() < 0.35; // %35 şansla Maganda gelir ve benzin taşır!

    const carEl = document.createElement('div');
    carEl.className = `traffic-car ${isMaganda ? 'maganda-car' : ''}`;
    carEl.style.left = lanePositions[lane];
    carEl.style.top = '-110px';
    
    if (isMaganda) {
        carEl.style.backgroundColor = '#ff3333'; // Magandalar kırmızı alev gibi parlar
        carEl.innerHTML = `<div style="text-align:center; font-size:10px; color:#fff; font-weight:bold; margin-top:40px;">BENZİN</div>`;
    } else {
        const colors = ['#34495e', '#7f8c8d', '#16a085', '#2c3e50'];
        carEl.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    }

    trafficContainer.appendChild(carEl);
    traffic.push({
        element: carEl,
        lane: lane,
        top: -110,
        isMaganda: isMaganda
    });
}

// Ana Oyun Döngüsü
function gameLoop() {
    if (!gameActive) return;

    // Süre hesaplama
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(elapsed % 60).padStart(2, '0');
    hudTime.innerText = `SÜRE: ${mins}:${secs}`;

    // Zaman geçtikçe skor artışı ve zorluk artışı
    spawnTimer++;
    if (spawnTimer > Math.max(35, 80 - gameSpeed * 3)) {
        spawnTraffic();
        spawnTimer = 0;
        score += 5; // Hayatta kalındıkça düzenli skor ekle
        hudScore.innerText = `SKOR: ${score}`;
        gameSpeed += 0.1; // Kademe kademe hızlanma
    }

    // Benzin Azalması
    fuel -= 0.08;
    fuelBar.style.width = `${fuel}%`;
    if (fuel <= 30) fuelBar.style.backgroundColor = '#e74c3c';
    else fuelBar.style.backgroundColor = '#f1c40f';

    if (fuel <= 0) {
        endGame();
        return;
    }

    // Çarpışma ve Hareket Kontrolleri
    const playerRect = playerCar.getBoundingClientRect();

    for (let i = traffic.length - 1; i >= 0; i--) {
        const tCar = traffic[i];
        tCar.top += gameSpeed;
        tCar.element.style.top = `${tCar.top}px`;

        const tRect = tCar.element.getBoundingClientRect();

        // Kutu Çarpışma Testi
        if (
            playerRect.left < tRect.right &&
            playerRect.right > tRect.left &&
            playerRect.top < tRect.bottom &&
            playerRect.bottom > tRect.top
        ) {
            if (tCar.isMaganda) {
                // Magandaya çarptın! Benzini aldın ama tehlikeli hamle!
                fuel = Math.min(100, fuel + 35); // Benzini doldur
                score += 15; // Ekstra makas/maganda puanı
                hudScore.innerText = `SKOR: ${score}`;
                tCar.element.remove();
                traffic.splice(i, 1);
                continue;
            } else {
                // Normal arabaya çarptın, kaza!
                endGame();
                return;
            }
        }

        // Ekrandan çıkan araçları temizle
        if (tCar.top > window.innerHeight) {
            tCar.element.remove();
            traffic.splice(i, 1);
        }
    }

    gameLoopId = requestAnimationFrame(gameLoop);
}

// Oyunun Bitmesi (Kaza / Benzin Bitmesi)
function endGame() {
    gameActive = false;
    cancelAnimationFrame(gameLoopId);
    
    // Kazanılan skoru kalıcı toplam puana aktar ve kaydet
    userState.totalPoints += score;
    saveGame();

    document.getElementById('final-score').innerText = `Bu Tur Kazanılan Skor: ${score}`;
    showScreen('gameOver');
}

// İlk açılış puan güncellemesi
updatePointsDisplays();
