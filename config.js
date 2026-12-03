const GAME_CONFIG = {
    levelDuration: 120,
    speedBoostTime: 60,
    speedMultiplier: 1.2,
    baseSpeed: 360,
    gravity: 2200,
    jumpForce: -820,
    maxLives: 3,
    invulnDuration: 1.5,
    superpowerDuration: 10,
    pointsPerObstacle: 25,
    pointsPerCoin: 10,

    levels: [
        {
            id: 1,
            name: "Тайланд",
            bgSky: "#38bdf8",
            bgGround: "#fde047",
            bgDecor: "Пляж и пальмы",
            obstacles: [
                { type: "low", label: "Краб", color: "#ef4444", w: 50, h: 40 },
                { type: "high", label: "Кокос", color: "#78350f", w: 40, h: 40 },
                { type: "low", label: "Замок", color: "#d97706", w: 60, h: 50 }
            ]
        },
        {
            id: 2,
            name: "Мексика",
            bgSky: "#fb923c",
            bgGround: "#f59e0b",
            bgDecor: "Пустыня и каньоны",
            obstacles: [
                { type: "low", label: "Ящерица", color: "#65a30d", w: 55, h: 35 },
                { type: "low", label: "Кактус", color: "#15803d", w: 45, h: 65 },
                { type: "high", label: "Сомбреро", color: "#eab308", w: 65, h: 35 }
            ]
        },
        {
            id: 3,
            name: "Горы",
            bgSky: "#94a3b8",
            bgGround: "#475569",
            bgDecor: "Скалы и снег",
            obstacles: [
                { type: "low", label: "Козел", color: "#f8fafc", w: 55, h: 55 },
                { type: "high", label: "Камень", color: "#334155", w: 50, h: 45 },
                { type: "low", label: "Злой цветок", color: "#2563eb", w: 45, h: 50 }
            ]
        },
        {
            id: 4,
            name: "Неон/Ночь",
            bgSky: "#090d16",
            bgGround: "#1e1b4b",
            bgDecor: "Киберпанк",
            obstacles: [
                { type: "high", label: "Неон куб", color: "#d946ef", w: 45, h: 45 },
                { type: "low", label: "Кибер-цветок", color: "#f43f5e", w: 50, h: 50 },
                { type: "low", label: "Мухомор", color: "#06b6d4", w: 45, h: 45 }
            ]
        },
        {
            id: 5,
            name: "Ночной город",
            bgSky: "#0f172a",
            bgGround: "#1e293b",
            bgDecor: "Ночной город",
            obstacles: [
                { type: "high", label: "Колесо", color: "#64748b", w: 50, h: 50 },
                { type: "low", label: "Машина", color: "#dc2626", w: 80, h: 45 },
                { type: "low", label: "Мотоцикл", color: "#f97316", w: 65, h: 45 }
            ]
        }
    ]
};
