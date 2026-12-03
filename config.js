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
            bgImg: "bg_1.png",
            obstacles: [
                { type: "low", label: "Краб", img: "crab.png", color: "#ef4444", w: 72, h: 60 },
                { type: "high", label: "Кокос", img: "coconut.png", color: "#78350f", w: 60, h: 60 },
                { type: "low", label: "Замок", img: "castle.png", color: "#d97706", w: 85, h: 72 }
            ]
        },
        {
            id: 2,
            name: "Мексика",
            bgSky: "#fb923c",
            bgGround: "#f59e0b",
            bgImg: "bg_2.png",
            obstacles: [
                { type: "low", label: "Ящерица", img: "lizard.png", color: "#65a30d", w: 80, h: 55 },
                { type: "low", label: "Кактус", img: "cactus.png", color: "#15803d", w: 65, h: 90 },
                { type: "high", label: "Сомбреро", img: "sombrero.png", color: "#eab308", w: 90, h: 55 }
            ]
        },
        {
            id: 3,
            name: "Горы",
            bgSky: "#94a3b8",
            bgGround: "#475569",
            bgImg: "bg_3.png",
            obstacles: [
                { type: "low", label: "Козел", img: "goat.png", color: "#f8fafc", w: 78, h: 78 },
                { type: "high", label: "Камень", img: "rock.png", color: "#334155", w: 70, h: 65 },
                { type: "low", label: "Цветок", img: "flower_blue.png", color: "#2563eb", w: 68, h: 72 }
            ]
        },
        {
            id: 4,
            name: "Неон/Ночь",
            bgSky: "#090d16",
            bgGround: "#1e1b4b",
            bgImg: "bg_4.png",
            obstacles: [
                { type: "high", label: "Неон куб", img: "neon_cube.png", color: "#d946ef", w: 65, h: 65 },
                { type: "low", label: "Злой цветок", img: "flower_evil.png", color: "#f43f5e", w: 72, h: 72 },
                { type: "low", label: "Мухомор", img: "mushroom.png", color: "#06b6d4", w: 68, h: 68 }
            ]
        },
        {
            id: 5,
            name: "Ночной город",
            bgSky: "#0f172a",
            bgGround: "#1e293b",
            bgImg: "bg_5.png",
            obstacles: [
                { type: "high", label: "Колесо", img: "wheel.png", color: "#64748b", w: 70, h: 70 },
                { type: "low", label: "Машина", img: "car.png", color: "#dc2626", w: 110, h: 65 },
                { type: "low", label: "Мотоцикл", img: "moto.png", color: "#f97316", w: 90, h: 65 }
            ]
        }
    ]
};
