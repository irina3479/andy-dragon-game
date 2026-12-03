const GAME_CONFIG = {
    gravity: 1000,
    
    levelDuration: 120,
    speedBoostTime: 60,
    speedBoostMultiplier: 1.25,
    
    maxLives: 3,
    invulnerabilityTime: 1500,
    superPowerDuration: 10000,
    
    pointsPerObstacle: 10,
    pointsPerCoin: 10,
    
    obstacleSpawnMin: 1200,
    obstacleSpawnMax: 2200,
    coinSpawnInterval: 2500,
    butterflySpawnInterval: 15000,
    
    baseSpeed: 220,
    jumpVelocity: -500,
    
    // Хитбоксы под округлого монстрика
    player: {
        startX: 120,
        scale: 0.4,              // чуть крупнее, он милый
        hitboxWidth: 140,        // уже чем у дракона (он круглый)
        hitboxHeight: 160,
        hitboxOffsetX: 55,
        hitboxOffsetY: 50
    },
    
    levels: [
        { name: "Тайланд",  groundColor: 0xf4d03f, skyColor: 0x87ceeb },
        { name: "Мексика",  groundColor: 0xe67e22, skyColor: 0xf39c12 },
        { name: "Горы",     groundColor: 0x7f8c8d, skyColor: 0x95a5a6 },
        { name: "Неон",     groundColor: 0x8e44ad, skyColor: 0x2c003e },
        { name: "Город",    groundColor: 0x34495e, skyColor: 0x1a1a2e }
    ]
};

if (window.Telegram && window.Telegram.WebApp) {
    window.Telegram.WebApp.ready();
    window.Telegram.WebApp.expand();
}
