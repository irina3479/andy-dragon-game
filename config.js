const GAME_CONFIG = {
    // Физика
    gravity: 1000,
    
    // Тайминги (в секундах)
    levelDuration: 120,        // 2 минуты на уровень
    speedBoostTime: 60,        // ускорение через 1 минуту
    speedBoostMultiplier: 1.25,
    
    // Жизни
    maxLives: 3,
    invulnerabilityTime: 1500,
    
    // Суперсила
    superPowerDuration: 10000,
    
    // Очки
    pointsPerObstacle: 10,
    pointsPerCoin: 10,
    
    // Спавн (в миллисекундах)
    obstacleSpawnMin: 1200,
    obstacleSpawnMax: 2200,
    coinSpawnInterval: 2500,
    butterflySpawnInterval: 15000,
    
    // Скорости
    baseSpeed: 220,
    jumpVelocity: -500,
    
    // Игрок (подгоняй под свою картинку!)
    player: {
        startX: 120,
        scale: 0.35,
        hitboxWidth: 160,
        hitboxHeight: 180,
        hitboxOffsetX: 48,
        hitboxOffsetY: 60
    },
    
    // Уровни
    levels: [
        { name: "Тайланд",  groundColor: 0xf4d03f, skyColor: 0x87ceeb },
        { name: "Мексика",  groundColor: 0xe67e22, skyColor: 0xf39c12 },
        { name: "Горы",     groundColor: 0x7f8c8d, skyColor: 0x95a5a6 },
        { name: "Неон",     groundColor: 0x8e44ad, skyColor: 0x2c003e },
        { name: "Город",    groundColor: 0x34495e, skyColor: 0x1a1a2e }
    ]
};

// Инициализация Telegram Web App
if (window.Telegram && window.Telegram.WebApp) {
    window.Telegram.WebApp.ready();
    window.Telegram.WebApp.expand();
}
