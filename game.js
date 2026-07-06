// ============================================================================
// ŞERİT DEĞİŞTİR - GELİŞMİŞ İSTANBUL TRAFİK MOTORU (Pixidus SDK v2.0 Entegre)
// ============================================================================

// ============================================================================
// 1. PIXIDUS SDK EL SIKIŞMA (HANDSHAKE) GİRİŞ NOKTASI
// ============================================================================
Pixidus.onReady(function (context) {
    console.log("Pixidus platform bağlantısı başarılı! Bölge:", context.locale || "tr");
    
    // Pixidus'tan onay geldiği an oyunun veritabanını yükle ve altyapıyı çalıştır
    initGameEngine();
});

// ================= Araç Veritabanı ve Teknik Özellikleri =================
const CAR_DATABASE = [
    { id: 'tofas', name: 'Tofaş', price: 0, color: '#2ecc71', baseSpeed: 5, handling: 0.15, fuelCapacity: 100 },
    { id: 'sahin', name: 'Şahin', price: 50, color: '#f39c12', baseSpeed: 5.5, handling: 0.14, fuelCapacity: 105 },
    { id: 'kartal', name: 'Kartal', price: 70, color: '#95a5a6', baseSpeed: 5.2, handling: 0.12, fuelCapacity: 120 },
    { id: 'egea', name: 'Egea', price: 100, color: '#3498db', baseSpeed: 6.0, handling: 0.10, fuelCapacity: 110 },
    { id: 'megane', name: 'Megane', price: 150, color: '#9b59b6', baseSpeed: 6.5, handling: 0.09, fuelCapacity: 115 },
    { id: 'motorsiklet', name: 'Motorsiklet', price: 500, color: '#e67e22', baseSpeed: 8.0, handling: 0.05, fuelCapacity: 80 },
    { id: 'togg', name: 'Togg', price: 1000, color: '#00ced1', baseSpeed: 7.5, handling: 0.07, fuelCapacity: 140 },
    { id: 'tir', name: 'Tır', price: 1500, color: '#1abc9c', baseSpeed: 4.5, handling: 0.20, fuelCapacity: 200 }
];

// Kullanıcı Kayıt Durumu Mimarisi
let userState = {
    totalPoints: 0,
    ownedCars: ['tofas'],
    activeCar: 'tofas',
    carLevels: { tofas: 1, sahin: 1, kartal: 1, egea: 1, megane: 1, motorsiklet: 1, togg: 1, tir: 1 },
    highScore: 0
};

// Aktif Oyun Fiziği ve Durum Yönetimi
let gameEngine = {
    active: false,
    currentLane: 1,
    targetLeft: 0,
    currentLeft: 0,
    score: 0,
    fuel: 100,
    maxFuel: 100,
    speed: 5,
    maxSpeed: 15,
    acceleration: 0.0005,
    spawnRate: 90, 
    difficultyMultiplier: 1.0,
    timers: { gameLoop: null, spawn: 0, seconds: 0 }
};

let trafficLayer = [];
const containerWidth = 450; 

// DOM Elemanları Referansları
let DOM = {};

// ============================================================================
// 2. OYUN ANA BAŞLATMA VE ALTYAPI KURULUMU
// ============================================================================
function initGameEngine() {
    // DOM Elementlerini Bağla
    DOM = {
        screens: {
            mainMenu: document.getElementById('main-menu'),
            gallery: document.getElementById('gallery-screen'),
            garage: document.getElementById('garage-screen'),
            gameplay: document.getElementById('gameplay-screen'),
            gameOver: document.getElementById('game-over-screen')
        },
        menuPoints: document.getElementById('menu-total-points'),
        hud: {
            score: document.getElementById('hud-score'),
            time: document.getElementById('hud-time'),
            fuelBar: document.getElementById('fuel-bar')
        },
        player: document.getElementById('player-car'),
        trafficContainer: document.getElementById('traffic-container'),
        preview: {
            name: document.getElementById('preview-car-name'),
            level: document.getElementById('preview-car-level'),
            visual: document.getElementById('preview-car-visual'),
            upgradeBtn: document.getElementById('upgrade-car-btn')
        }
    };

    // Olay Dinleyicilerini (Listeners) Aktif Et
    setupEventListeners();

    // Tarayıcı Hafızasındaki Kayıtları Yükle
    loadGameData();

    // Arayüzü İlk Kez Güncelle ve Ana Menüyü Aç
    refreshUIElements();
    switchDisplay('mainMenu');
}

// Yerel Depolama (Save-Load)
function loadGameData() {
    try {
        const savedData = localStorage.getItem('serit_degistir_save_v2');
        if (savedData) {
            const parsed = JSON.parse(savedData);
            userState = { ...userState, ...parsed };
        }
    } catch (e) {
        console.error("Kayıt yüklenirken hata, sıfırdan başlanıyor.", e);
    }
}

function saveGameData() {
    localStorage.setItem('serit_degistir_save_v2', JSON.stringify(userState));
}

// Arayüz Geçiş Mantığı
function switchDisplay(targetKey) {
    Object.keys(DOM.screens).forEach(key => {
        if (key === targetKey) DOM.screens[key].classList.remove('hidden');
        else DOM.screens[key].classList.add('hidden');
    });
    refreshUIElements();
}

function refreshUIElements() {
    if (!DOM.menuPoints) return;
    DOM.menuPoints.innerText = `TOPLAM PUAN: ${userState.totalPoints} | EN YÜKSEK: ${userState.highScore || 0}`;
    document.querySelectorAll('.current-points-display').forEach(el => {
        el.innerText = `CÜZDAN: ${userState.totalPoints} PUAN`;
    });
}

// ============================================================================
// 3. OTO GALERİ MODÜLÜ
// ============================================================================
function renderGalleryView() {
    const galleryContainer = document.getElementById('gallery-car-list');
    if (!galleryContainer) return;
    galleryContainer.innerHTML = '';

    CAR_DATABASE.forEach(car => {
        const hasCar = userState.ownedCars.includes(car.id);
        const card = document.createElement('div');
        card.className = `car-item ${hasCar ? 'owned' : ''}`;
        
        card.innerHTML = `
            <div class="car-info-block">
                <span class="car-model-title">${car.name}</span>
                <span class="car-meta-desc">${hasCar ? 'Garajınızda Hazır' : 'Fiyat: ' + car.price + ' Puan'}</span>
                <div class="mini-spec-bar">Hız: ${car.baseSpeed} | Depo: ${car.fuelCapacity}L</div>
            </div>
            <button class="car-buy-btn ${hasCar ? 'disabled' : ''}" onclick="executeCarPurchase('${car.id}', ${car.price})">
                ${hasCar ? 'SEÇİLİ YAP' : 'SATIN AL'}
            </button>
        `;
        galleryContainer.appendChild(card);
    });
}

window.executeCarPurchase = function(carId, price) {
    if (userState.ownedCars.includes(carId)) {
        userState.activeCar = carId;
        saveGameData();
        renderGalleryView();
        return;
    }

    if (userState.totalPoints >= price) {
        userState.totalPoints -= price;
        userState.ownedCars.push(carId);
        userState.activeCar = carId;
        saveGameData();
        renderGalleryView();
    } else {
        alert("İstanbul'un en iyi arabaları için biraz daha puan toplaman lazım!");
    }
};

// ============================================================================
// 4. MODİFİYE ATÖLYESİ (GARAJ) MODÜLÜ
// ============================================================================
function renderGarageView() {
    const currentCar = CAR_DATABASE.find(c => c.id === userState.activeCar);
    const lvl = userState.carLevels[currentCar.id] || 1;
    const cost = lvl * 50;

    DOM.preview.name.innerText = `${currentCar.name} (Modifiyeli)`;
    DOM.preview.level.innerText = `Seviye: ${lvl} / 5 (Maksimum Gelişim)`;
    DOM.preview.visual.style.backgroundColor = currentCar.color;

    DOM.preview.visual.className = ''; 
    if (lvl >= 2) DOM.preview.visual.classList.add('level-up-glow');
    
    if (lvl >= 5) {
        DOM.preview.upgradeBtn.innerText = `MAKSİMUM SEVİYE`;
        DOM.preview.upgradeBtn.disabled = true;
    } else {
        DOM.preview.upgradeBtn.innerText = `SEVİYE ATLAT (+Görsel Efekt) [${cost} Puan]`;
        DOM.preview.upgradeBtn.disabled = false;
    }
}

// ============================================================================
// 5. ŞERİT FİZİĞİ VE TRAFİK YAN MOTORU
// ============================================================================
function calculateLaneLeft(laneIndex) {
    const segment = containerWidth / 3;
    return (segment * laneIndex) + (segment / 2) - 28; 
}

function processPlayerMovement(direction) {
    if (!gameEngine.active) return;
    
    if (direction === 'left' && gameEngine.currentLane > 0) gameEngine.currentLane--;
    else if (direction === 'right' && gameEngine.currentLane < 2) gameEngine.currentLane++;
    
    gameEngine.targetLeft = calculateLaneLeft(gameEngine.currentLane);
}

function generateTrafficUnit() {
    const targetLane = Math.floor(Math.random() * 3);
    const spawnRoll = Math.random();
    
    let type = 'normal';
    if (spawnRoll < 0.25) type = 'maganda_fuel';
    else if (spawnRoll < 0.40) type = 'maganda_agressive';

    const unit = document.createElement('div');
    unit.className = 'traffic-car';
    unit.style.top = '-120px';
    unit.style.left = `${calculateLaneLeft(targetLane)}px`;

    let meta = {
        element: unit,
        lane: targetLane,
        top: -120,
        type: type,
        speedModifier: Math.random() * 1.5 - 0.5, 
        laneSwitchCooldown: Math.random() * 120 + 60 
    };

    if (type === 'maganda_fuel') {
        unit.classList.add('maganda-car');
        unit.style.backgroundColor = '#ff3333';
        unit.innerHTML = `<div style="text-align:center; font-size:10px; color:#fff; font-weight:bold; margin-top:40px;">BENZİN</div>`;
    } else if (type === 'maganda_agressive') {
        unit.classList.add('maganda-car');
        unit.style.backgroundColor = '#d35400';
        unit.innerHTML = `<div style="text-align:center; font-size:9px; color:#fff; font-weight:bold; margin-top:40px;">MAKASÇI</div>`;
    } else {
        const trafficColors = ['#34495e', '#7f8c8d', '#2c3e50', '#16a085', '#bdc3c7'];
        unit.style.backgroundColor = trafficColors[Math.floor(Math.random() * trafficColors.length)];
    }

    DOM.trafficContainer.appendChild(unit);
    trafficLayer.push(meta);
}

// ============================================================================
// 6. ANA OYUN DÖNGÜSÜ VE ÇARPIŞMA FİZİĞİ
// ============================================================================
function runGamePipeline() {
    if (!gameEngine.active) return;

    // Şerit Geçiş İvmelenmesi (Handling Kontrolü)
    const diff = gameEngine.targetLeft - gameEngine.currentLeft;
    const currentCarStats = CAR_DATABASE.find(c => c.id === userState.activeCar);
    gameEngine.currentLeft += diff * (currentCarStats.handling || 0.15);
    DOM.player.style.left = `${gameEngine.currentLeft}px`;

    // Hızlanma ve Doğma Hesaplamaları
    gameEngine.speed = Math.min(gameEngine.maxSpeed, gameEngine.speed + gameEngine.acceleration);
    gameEngine.timers.spawn++;

    if (gameEngine.timers.spawn >= gameEngine.spawnRate) {
        generateTrafficUnit();
        gameEngine.timers.spawn = 0;
        gameEngine.score += Math.floor(10 * gameEngine.difficultyMultiplier);
        DOM.hud.score.innerText = `SKOR: ${gameEngine.score}`;
        
        if (gameEngine.score % 100 === 0) {
            gameEngine.difficultyMultiplier += 0.1;
            gameEngine.spawnRate = Math.max(40, gameEngine.spawnRate - 5);
        }
    }

    // Kronometre Güncelleme
    const sessionTime = Math.floor((Date.now() - gameEngine.timers.seconds) / 1000);
    const mm = String(Math.floor(sessionTime / 60)).padStart(2, '0');
    const ss = String(sessionTime % 60).padStart(2, '0');
    DOM.hud.time.innerText = `SÜRE: ${mm}:${ss}`;

    // Depo Boşalması (Modifiyeli araçlar az yakar)
    const activeLvl = userState.carLevels[userState.activeCar] || 1;
    const fuelBurnRate = 0.07 - (activeLvl * 0.005);
    gameEngine.fuel -= Math.max(0.02, fuelBurnRate);
    DOM.hud.fuelBar.style.width = `${(gameEngine.fuel / gameEngine.maxFuel) * 100}%`;

    if (gameEngine.fuel <= 25) DOM.hud.fuelBar.style.backgroundColor = '#e74c3c';
    else DOM.hud.fuelBar.style.backgroundColor = '#f1c40f';

    if (gameEngine.fuel <= 0) {
        terminateGameSession();
        return;
    }

    // Araçların İlerlemesi ve Çarpışma Algılaması
    const playerBox = DOM.player.getBoundingClientRect();

    for (let i = trafficLayer.length - 1; i >= 0; i--) {
        const item = trafficLayer[i];
        item.top += (gameEngine.speed + item.speedModifier);
        item.element.style.top = `${item.top}px`;

        // Makasçılar Şerit Değiştiriyor
        if (item.type === 'maganda_agressive') {
            item.laneSwitchCooldown--;
            if (item.laneSwitchCooldown <= 0 && item.top < 300 && item.top > 0) {
                const newLane = Math.max(0, Math.min(2, item.lane + (Math.random() > 0.5 ? 1 : -1)));
                item.lane = newLane;
                item.element.style.left = `${calculateLaneLeft(newLane)}px`;
                item.laneSwitchCooldown = 150;
            }
        }

        const enemyBox = item.element.getBoundingClientRect();

        // Kutu Çarpışma Kontrolü
        if (
            playerBox.left < enemyBox.right &&
            playerBox.right > enemyBox.left &&
            playerBox.top < enemyBox.bottom &&
            playerBox.bottom > enemyBox.top
        ) {
            if (item.type === 'maganda_fuel' || item.type === 'maganda_agressive') {
                const fuelBonus = item.type === 'maganda_fuel' ? 40 : 15;
                gameEngine.fuel = Math.min(gameEngine.maxFuel, gameEngine.fuel + fuelBonus);
                gameEngine.score += 25;
                DOM.hud.score.innerText = `SKOR: ${gameEngine.score}`;
                
                item.element.remove();
                trafficLayer.splice(i, 1);
                continue;
            } else {
                terminateGameSession();
                return;
            }
        }

        if (item.top > window.innerHeight) {
            item.element.remove();
            trafficLayer.splice(i, 1);
        }
    }

    gameEngine.timers.gameLoop = requestAnimationFrame(runGamePipeline);
}

// ============================================================================
// 7. SEANS BAŞLATMA VE BİTİRME
// ============================================================================
function initializeGameSession() {
    const selectedCar = CAR_DATABASE.find(c => c.id === userState.activeCar);
    const selectedLevel = userState.carLevels[selectedCar.id] || 1;

    gameEngine.active = true;
    gameEngine.score = 0;
    gameEngine.maxFuel = selectedCar.fuelCapacity || 100;
    gameEngine.fuel = gameEngine.maxFuel;
    gameEngine.currentLane = 1;
    gameEngine.speed = selectedCar.baseSpeed || 5;
    gameEngine.spawnRate = 85;
    gameEngine.difficultyMultiplier = 1.0;
    trafficLayer = [];
    
    DOM.trafficContainer.innerHTML = '';
    gameEngine.timers.seconds = Date.now();
    gameEngine.timers.spawn = 0;

    gameEngine.currentLeft = calculateLaneLeft(1);
    gameEngine.targetLeft = gameEngine.currentLeft;
    DOM.player.style.left = `${gameEngine.currentLeft}px`;
    DOM.player.style.backgroundColor = selectedCar.color;

    if (selectedLevel > 1) DOM.player.classList.add('level-up-glow');
    else DOM.player.classList.remove('level-up-glow');

    DOM.hud.score.innerText = "SKOR: 0";
    runGamePipeline();
}

function terminateGameSession() {
    gameEngine.active = false;
    cancelAnimationFrame(gameEngine.timers.gameLoop);

    userState.totalPoints += gameEngine.score;
    if (gameEngine.score > (userState.highScore || 0)) {
        userState.highScore = gameEngine.score;
    }
    saveGameData();

    document.getElementById('final-score').innerText = `Bu Tur Kazanılan Puan: ${gameEngine.score}`;
    switchDisplay('gameOver');
}

// ============================================================================
// 8. OLAY DİNLEYİCİLERİ BAĞLANTISI
// ============================================================================
function setupEventListeners() {
    document.getElementById('nav-play-btn').addEventListener('click', () => { switchDisplay('gameplay'); initializeGameSession(); });
    document.getElementById('nav-gallery-btn').addEventListener('click', () => { renderGalleryView(); switchDisplay('gallery'); });
    document.getElementById('nav-garage-btn').addEventListener('click', () => { renderGarageView(); switchDisplay('garage'); });
    document.getElementById('back-from-gallery').addEventListener('click', () => switchDisplay('mainMenu'));
    document.getElementById('back-from-garage').addEventListener('click', () => switchDisplay('mainMenu'));
    document.getElementById('menu-game-btn').addEventListener('click', () => switchDisplay('mainMenu'));
    document.getElementById('restart-game-btn').addEventListener('click', () => { switchDisplay('gameplay'); initializeGameSession(); });

    DOM.preview.upgradeBtn.addEventListener('click', () => {
        const currentCar = CAR_DATABASE.find(c => c.id === userState.activeCar);
        const lvl = userState.carLevels[currentCar.id] || 1;
        const cost = lvl * 50;

        if (lvl < 5 && userState.totalPoints >= cost) {
            userState.totalPoints -= cost;
            userState.carLevels[currentCar.id] = lvl + 1;
            saveGameData();
            renderGarageView();
        }
    });

    document.getElementById('left-control-zone').addEventListener('click', () => processPlayerMovement('left'));
    document.getElementById('right-control-zone').addEventListener('click', () => processPlayerMovement('right'));

    window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') processPlayerMovement('left');
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') processPlayerMovement('right');
    });
}    }
}

function saveGameData() {
    localStorage.setItem('serit_degistir_save_v2', JSON.stringify(userState));
}

// ================= Aktif Oyun Fiziği ve Durum Yönetimi =================
let gameEngine = {
    active: false,
    currentLane: 1,
    targetLeft: 0,
    currentLeft: 0,
    score: 0,
    fuel: 100,
    maxFuel: 100,
    speed: 5,
    maxSpeed: 15,
    acceleration: 0.0005,
    distance: 0,
    spawnRate: 90, // Kare cinsinden yeni araç gelme sıklığı
    difficultyMultiplier: 1.0,
    timers: { gameLoop: null, spawn: 0, seconds: 0 }
};

let trafficLayer = [];
const laneWidthPercentage = 33.33;
const containerWidth = 450; // Standart simüle mobil genişlik

// ================= DOM Elemanları Yönetimi =================
const DOM = {
    screens: {
        mainMenu: document.getElementById('main-menu'),
        gallery: document.getElementById('gallery-screen'),
        garage: document.getElementById('garage-screen'),
        gameplay: document.getElementById('gameplay-screen'),
        gameOver: document.getElementById('game-over-screen')
    },
    menuPoints: document.getElementById('menu-total-points'),
    hud: {
        score: document.getElementById('hud-score'),
        time: document.getElementById('hud-time'),
        fuelBar: document.getElementById('fuel-bar')
    },
    player: document.getElementById('player-car'),
    trafficContainer: document.getElementById('traffic-container'),
    preview: {
        name: document.getElementById('preview-car-name'),
        level: document.getElementById('preview-car-level'),
        visual: document.getElementById('preview-car-visual'),
        upgradeBtn: document.getElementById('upgrade-car-btn')
    }
};

// ================= Arayüz Geçiş Mantığı =================
function switchDisplay(targetKey) {
    Object.keys(DOM.screens).forEach(key => {
        if (key === targetKey) {
            DOM.screens[key].classList.remove('hidden');
        } else {
            DOM.screens[key].classList.add('hidden');
        }
    });
    refreshUIElements();
}

function refreshUIElements() {
    DOM.menuPoints.innerText = `TOPLAM PUAN: ${userState.totalPoints} | EN YÜKSEK: ${userState.highScore || 0}`;
    document.querySelectorAll('.current-points-display').forEach(el => {
        el.innerText = `CÜZDAN: ${userState.totalPoints} PUAN`;
    });
}

// ================= Dinamik Galeri Ekranı Modülü =================
function renderGalleryView() {
    const galleryContainer = document.getElementById('gallery-car-list');
    if (!galleryContainer) return;
    galleryContainer.innerHTML = '';

    CAR_DATABASE.forEach(car => {
        const hasCar = userState.ownedCars.includes(car.id);
        const card = document.createElement('div');
        card.className = `car-item ${hasCar ? 'owned' : ''}`;
        
        card.innerHTML = `
            <div class="car-info-block">
                <span class="car-model-title">${car.name}</span>
                <span class="car-meta-desc">${hasCar ? 'Garajınızda Hazır' : 'Fiyat: ' + car.price + ' Puan'}</span>
                <div class="mini-spec-bar">Hız: ${car.baseSpeed} | Depo: ${car.fuelCapacity}L</div>
            </div>
            <button class="car-buy-btn ${hasCar ? 'disabled' : ''}" ${hasCar ? 'disabled' : ''} onclick="executeCarPurchase('${car.id}', ${car.price})">
                ${hasCar ? 'SEÇİLEBİLİR' : 'SATIN AL'}
            </button>
        `;
        galleryContainer.appendChild(card);
    });
}

window.executeCarPurchase = function(carId, price) {
    if (userState.ownedCars.includes(carId)) {
        userState.activeCar = carId;
        saveGameData();
        renderGalleryView();
        return;
    }

    if (userState.totalPoints >= price) {
        userState.totalPoints -= price;
        userState.ownedCars.push(carId);
        userState.activeCar = carId;
        saveGameData();
        renderGalleryView();
    } else {
        alert("İstanbul'un en iyi arabaları için biraz daha puan toplaman lazım!");
    }
};

// ================= Dinamik Garaj ve Seviye Yükseltme Gelişmiş Modülü =================
function renderGarageView() {
    const currentCar = CAR_DATABASE.find(c => c.id === userState.activeCar);
    const lvl = userState.carLevels[currentCar.id] || 1;
    const cost = lvl * 50;

    DOM.preview.name.innerText = `${currentCar.name} (Modifiyeli)`;
    DOM.preview.level.innerText = `Seviye: ${lvl} / 5 (Maksimum Gelişim)`;
    DOM.preview.visual.style.backgroundColor = currentCar.color;

    // Seviyeye göre görsel efekt derinliğini CSS sınıflarıyla yönetme
    DOM.preview.visual.className = ''; 
    if (lvl >= 2) DOM.preview.visual.classList.add('level-up-glow');
    
    if (lvl >= 5) {
        DOM.preview.upgradeBtn.innerText = `MAKSİMUM SEVİYE`;
        DOM.preview.upgradeBtn.disabled = true;
    } else {
        DOM.preview.upgradeBtn.innerText = `SEVİYE ATLAT (+Görsel Efekt) [${cost} Puan]`;
        DOM.preview.upgradeBtn.disabled = false;
    }
}

DOM.preview.upgradeBtn.addEventListener('click', () => {
    const currentCar = CAR_DATABASE.find(c => c.id === userState.activeCar);
    const lvl = userState.carLevels[currentCar.id] || 1;
    const cost = lvl * 50;

    if (lvl < 5 && userState.totalPoints >= cost) {
        userState.totalPoints -= cost;
        userState.carLevels[currentCar.id] = lvl + 1;
        saveGameData();
        renderGarageView();
    } else if (lvl >= 5) {
        alert("Bu araç zaten İstanbul sokaklarının zirvesinde!");
    } else {
        alert("Modifiye masrafları için puanın yetersiz!");
    }
});

// ================= Gelişmiş Şerit ve Akıcı Fizik Hesaplamaları =================
function calculateLaneLeft(laneIndex) {
    // 450px genişliğe göre pikselsel hassas şerit ortalaması
    const segment = containerWidth / 3;
    return (segment * laneIndex) + (segment / 2) - 28; 
}

function processPlayerMovement(direction) {
    if (!gameEngine.active) return;
    
    if (direction === 'left' && gameEngine.currentLane > 0) {
        gameEngine.currentLane--;
    } else if (direction === 'right' && gameEngine.currentLane < 2) {
        gameEngine.currentLane++;
    }
    
    gameEngine.targetLeft = calculateLaneLeft(gameEngine.currentLane);
}

// ================= Detaylı Trafik ve Yapay Zekalı Maganda Simülasyonu =================
function generateTrafficUnit() {
    const targetLane = Math.floor(Math.random() * 3);
    // %35 şansla benzin taşıyan agresif maganda, %15 şansla makas atan çılgın maganda, %50 normal trafik
    const spawnRoll = Math.random();
    
    let type = 'normal';
    if (spawnRoll < 0.25) type = 'maganda_fuel';
    else if (spawnRoll < 0.40) type = 'maganda_agressive';

    const unit = document.createElement('div');
    unit.className = 'traffic-car';
    unit.style.top = '-120px';
    unit.style.left = `${calculateLaneLeft(targetLane)}px`;

    let meta = {
        element: unit,
        lane: targetLane,
        top: -120,
        type: type,
        speedModifier: Math.random() * 1.5 - 0.5, // Trafikteki araçların hızları birbirinden farklı olsun
        laneSwitchCooldown: Math.random() * 120 + 60 // Agresif araçlar için şerit değiştirme zamanlaması
    };

    if (type === 'maganda_fuel') {
        unit.classList.add('maganda-car');
        unit.style.backgroundColor = '#ff3333';
        unit.innerHTML = `<div style="text-align:center; font-size:10px; color:#fff; font-weight:bold; margin-top:40px;">BENZİN</div>`;
    } else if (type === 'maganda_agressive') {
        unit.classList.add('maganda-car');
        unit.style.backgroundColor = '#d35400';
        unit.innerHTML = `<div style="text-align:center; font-size:9px; color:#fff; font-weight:bold; margin-top:40px;">MAKASÇI</div>`;
    } else {
        const trafficColors = ['#34495e', '#7f8c8d', '#2c3e50', '#16a085', '#bdc3c7'];
        unit.style.backgroundColor = trafficColors[Math.floor(Math.random() * trafficColors.length)];
    }

    DOM.trafficContainer.appendChild(unit);
    trafficLayer.push(meta);
}

// ================= Gelişmiş Oyun Döngüsü ve Çarpışma Testleri =================
function runGamePipeline() {
    if (!gameEngine.active) return;

    // 1. Akıcı İnterpolasyonlu Şerit Değişimi (Yumuşak Geçiş Fiziği)
    const diff = gameEngine.targetLeft - gameEngine.currentLeft;
    const currentCarStats = CAR_DATABASE.find(c => c.id === userState.activeCar);
    
    // Araçların yol tutuş (handling) değerine göre şerit değiştirme hızı değişir
    gameEngine.currentLeft += diff * (currentCarStats.handling || 0.15);
    DOM.player.style.left = `${gameEngine.currentLeft}px`;

    // 2. Zaman ve Hız Skalası Artışı
    gameEngine.speed = Math.min(gameEngine.maxSpeed, gameEngine.speed + gameEngine.acceleration);
    gameEngine.timers.spawn++;

    if (gameEngine.timers.spawn >= gameEngine.spawnRate) {
        generateTrafficUnit();
        gameEngine.timers.spawn = 0;
        // Puanlama motoru hayatta kaldıkça işler
        gameEngine.score += Math.floor(10 * gameEngine.difficultyMultiplier);
        DOM.hud.score.innerText = `SKOR: ${gameEngine.score}`;
        
        // Dinamik olarak zorluğu ve araç sıklığını ayarla
        if (gameEngine.score % 100 === 0) {
            gameEngine.difficultyMultiplier += 0.1;
            gameEngine.spawnRate = Math.max(40, gameEngine.spawnRate - 5);
        }
    }

    // 3. Kronometre Hesaplaması
    const sessionTime = Math.floor((Date.now() - gameEngine.timers.seconds) / 1000);
    const mm = String(Math.floor(sessionTime / 60)).padStart(2, '0');
    const ss = String(sessionTime % 60).padStart(2, '0');
    DOM.hud.time.innerText = `SÜRE: ${mm}:${ss}`;

    // 4. Benzin Tüketim Mekanizması
    // Seviye arttıkça yakıt verimliliği bir miktar iyileşir
    const activeLvl = userState.carLevels[userState.activeCar] || 1;
    const fuelBurnRate = 0.07 - (activeLvl * 0.005);
    gameEngine.fuel -= Math.max(0.02, fuelBurnRate);
    DOM.hud.fuelBar.style.width = `${(gameEngine.fuel / gameEngine.maxFuel) * 100}%`;

    if (gameEngine.fuel <= 25) DOM.hud.fuelBar.style.backgroundColor = '#e74c3c';
    else DOM.hud.fuelBar.style.backgroundColor = '#f1c40f';

    if (gameEngine.fuel <= 0) {
        terminateGameSession("Benzinin bitti! İstanbul trafiğinde yolda kaldın.");
        return;
    }

    // 5. Trafik Hareketi ve Gelişmiş Çarpışma Algoritması
    const playerBox = DOM.player.getBoundingClientRect();

    for (let i = trafficLayer.length - 1; i >= 0; i--) {
        const item = trafficLayer[i];
        
        // Her aracın kendine has hızı var
        item.top += (gameEngine.speed + item.speedModifier);
        item.element.style.top = `${item.top}px`;

        // Makasçı Maganda Yapay Zekası: Oyuncuya yaklaştığında şerit değiştirebilir!
        if (item.type === 'maganda_agressive') {
            item.laneSwitchCooldown--;
            if (item.laneSwitchCooldown <= 0 && item.top < 300 && item.top > 0) {
                const newLane = Math.max(0, Math.min(2, item.lane + (Math.random() > 0.5 ? 1 : -1)));
                item.lane = newLane;
                item.element.style.left = `${calculateLaneLeft(newLane)}px`;
                item.laneSwitchCooldown = 150; // reset cooldown
            }
        }

        const enemyBox = item.element.getBoundingClientRect();

        // Gelişmiş Çarpışma (AABB Overlap) Kontrolü
        if (
            playerBox.left < enemyBox.right &&
            playerBox.right > enemyBox.left &&
            playerBox.top < enemyBox.bottom &&
            playerBox.bottom > enemyBox.top
        ) {
            if (item.type === 'maganda_fuel' || item.type === 'maganda_agressive') {
                // Magandaya arkadan vurdun veya sıkıştırdın -> Benzini aldın!
                const fuelBonus = item.type === 'maganda_fuel' ? 40 : 15;
                gameEngine.fuel = Math.min(gameEngine.maxFuel, gameEngine.fuel + fuelBonus);
                gameEngine.score += 25;
                DOM.hud.score.innerText = `SKOR: ${gameEngine.score}`;
                
                userState.stats.totalFuelCollected++;
                userState.stats.totalMagandasSmashed++;

                // Efekt yaratıp arabayı kaldır
                item.element.remove();
                trafficLayer.splice(i, 1);
                continue;
            } else {
                // Normal masum bir vatandaşa çarptın -> Kaza ve Oyun Biter!
                terminateGameSession("Kaza yaptın! İstanbul trafiğinde makas atmak zordur.");
                return;
            }
        }

        // Ekran dışına çıkanları temizleme
        if (item.top > window.innerHeight) {
            item.element.remove();
            trafficLayer.splice(i, 1);
        }
    }

    gameEngine.timers.gameLoop = requestAnimationFrame(runGamePipeline);
}

// ================= Seans Başlatma ve Bitirme Operasyonları =================
function initializeGameSession() {
    const selectedCar = CAR_DATABASE.find(c => c.id === userState.activeCar);
    const selectedLevel = userState.carLevels[selectedCar.id] || 1;

    // Motor parametrelerini arabaya göre ayarla
    gameEngine.active = true;
    gameEngine.score = 0;
    gameEngine.maxFuel = selectedCar.fuelCapacity || 100;
    gameEngine.fuel = gameEngine.maxFuel;
    gameEngine.currentLane = 1;
    gameEngine.speed = selectedCar.baseSpeed || 5;
    gameEngine.spawnRate = 85;
    gameEngine.difficultyMultiplier = 1.0;
    trafficLayer = [];
    
    DOM.trafficContainer.innerHTML = '';
    gameEngine.timers.seconds = Date.now();
    gameEngine.timers.spawn = 0;

    // Oyuncu görsel yerleşimi ve seviye senkronizasyonu
    gameEngine.currentLeft = calculateLaneLeft(1);
    gameEngine.targetLeft = gameEngine.currentLeft;
    DOM.player.style.left = `${gameEngine.currentLeft}px`;
    DOM.player.style.backgroundColor = selectedCar.color;

    if (selectedLevel > 1) DOM.player.classList.add('level-up-glow');
    else DOM.player.classList.remove('level-up-glow');

    DOM.hud.score.innerText = "SKOR: 0";
    runGamePipeline();
}

function terminateGameSession(reasonMessage) {
    gameEngine.active = false;
    cancelAnimationFrame(gameEngine.timers.gameLoop);

    userState.stats.totalGames++;
    userState.totalPoints += gameEngine.score;
    
    if (gameEngine.score > (userState.highScore || 0)) {
        userState.highScore = gameEngine.score;
    }

    saveGameData();

    document.getElementById('final-score').innerText = `Bu Tur Kazanılan Puan: ${gameEngine.score}`;
    switchDisplay('gameOver');
}

// ================= Global Olay Dinleyicileri (Event Listeners) =================
document.getElementById('nav-play-btn').addEventListener('click', () => { switchDisplay('gameplay'); initializeGameSession(); });
document.getElementById('nav-gallery-btn').addEventListener('click', () => { renderGalleryView(); switchDisplay('gallery'); });
document.getElementById('nav-garage-btn').addEventListener('click', () => { renderGarageView(); switchDisplay('garage'); });
document.getElementById('back-from-gallery').addEventListener('click', () => switchDisplay('mainMenu'));
document.getElementById('back-from-garage').addEventListener('click', () => switchDisplay('mainMenu'));
document.getElementById('menu-game-btn').addEventListener('click', () => switchDisplay('mainMenu'));
document.getElementById('restart-game-btn').addEventListener('click', () => { switchDisplay('gameplay'); initializeGameSession(); });

// Dokunmatik Kontroller (Sol ve Sağ Alanlar)
document.getElementById('left-control-zone').addEventListener('click', () => processPlayerMovement('left'));
document.getElementById('right-control-zone').addEventListener('click', () => processPlayerMovement('right'));

// Klavye Yön Tuşları Entegrasyonu
window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') processPlayerMovement('left');
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') processPlayerMovement('right');
});

// Oyunu İlk Kez Ayağa Kaldır
loadGameData();
refreshUIElements();
