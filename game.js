const tg = window.Telegram?.WebApp;
if (tg) {
    tg.ready();
    tg.expand();
}

function sendDataToTelegram(score, coins) {
    const payload = JSON.stringify({
        action: "game_over",
        score: score,
        coins: coins,
        timestamp: Date.now()
    });

    if (tg && tg.sendData) {
        tg.sendData(payload);
    } else {
        alert(`Результат готов к отправке в бота:\nОчки: ${score}\nМонеты: ${coins}`);
    }
}

class AudioManager {
    constructor() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = AudioCtx ? new AudioCtx() : null;
    }

    playTone(freq, type, duration, slideFreq = null) {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        if (slideFreq) {
            osc.frequency.exponentialRampToValueAtTime(slideFreq, this.ctx.currentTime + duration);
        }
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    play(soundName) {
        switch (soundName) {
            case 'jump':
                this.playTone(300, 'sine', 0.15, 600);
                break;
            case 'duck':
                this.playTone(150, 'triangle', 0.1, 100);
                break;
            case 'coin':
                this.playTone(987, 'sine', 0.1);
                setTimeout(() => this.playTone(1318, 'sine', 0.2), 80);
                break;
            case 'butterfly':
                this.playTone(500, 'sine', 0.4, 1200);
                break;
            case 'hit':
                this.playTone(120, 'sawtooth', 0.3, 40);
                break;
            case 'smash':
                this.playTone(250, 'square', 0.15, 50);
                break;
            case 'win':
                [523, 659, 783, 1046].forEach((f, i) => {
                    setTimeout(() => this.playTone(f, 'triangle', 0.25), i * 120);
                });
                break;
        }
    }
}
class Particle {
    constructor(x, y, color, speedScale = 1) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = Math.random() * 8 + 4;
        this.vx = (Math.random() - 0.5) * 400 * speedScale;
        this.vy = (Math.random() - 0.5) * 400 * speedScale - 100;
        this.life = 1.0;
        this.decay = Math.random() * 1.5 + 1.0;
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += 800 * dt;
        this.life -= this.decay * dt;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.restore();
    }
}

class Game {
    constructor() {
        this.container = document.getElementById('game-container');
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.audio = new AudioManager();

        this.sprites = {
            run: this.loadImage('run.png'),
            jump: this.loadImage('jump.png'),
            slide: this.loadImage('slide.png'),
            power: this.loadImage('power.png')
        };

        this.player = {
            x: 45,
            y: 0,
            w: 70,
            h: 85,
            normalH: 85,
            duckH: 45,
            vy: 0,
            isGrounded: false,
            isDucking: false,
            invulnTimer: 0,
            superTimer: 0,
            angryAnimTimer: 0
        };

        this.resize();
        window.addEventListener('resize', () => this.resize());

        this.state = 'MENU';
        this.currentLevelIdx = 0;
        this.score = 0;
        this.coins = 0;
        this.lives = GAME_CONFIG.maxLives;
        this.levelTimer = 0;
        
        this.shakeTime = 0;
        this.particles = [];
        this.bgOffset = 0;

        this.obstacles = [];
        this.collectibles = [];
        this.spawnTimer = 0;
        this.collectibleTimer = 0;

        this.bindInputs();
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }

    loadImage(src) {
        const img = new Image();
        img.src = src;
        return img;
    }

    resize() {
        this.canvas.width = this.container.clientWidth || window.innerWidth;
        this.canvas.height = this.container.clientHeight || window.innerHeight;
        this.groundY = this.canvas.height - 115;
        if (this.player) {
            this.player.y = this.groundY - this.player.h;
        }
    }

    bindInputs() {
        const btnUp = document.getElementById('btn-up');
        const btnDown = document.getElementById('btn-down');

        document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

        const triggerJump = (e) => {
            if (e) e.preventDefault();
            btnUp.classList.add('pressed');
            if (this.state === 'PLAYING' && this.player.isGrounded && !this.player.isDucking) {
                this.player.vy = GAME_CONFIG.jumpForce;
                this.player.isGrounded = false;
                this.audio.play('jump');
            }
        };
        const releaseJump = () => btnUp.classList.remove('pressed');

        const startDuck = (e) => {
            if (e) e.preventDefault();
            btnDown.classList.add('pressed');
            if (this.state === 'PLAYING') {
                if (!this.player.isGrounded) {
                    this.player.vy += 600;
                }
                if (!this.player.isDucking) {
                    this.player.isDucking = true;
                    this.player.h = this.player.duckH;
                    this.player.y += (this.player.normalH - this.player.duckH);
                    this.audio.play('duck');
                }
            }
        };
        const stopDuck = (e) => {
            if (e) e.preventDefault();
            btnDown.classList.remove('pressed');
            if (this.player.isDucking) {
                this.player.isDucking = false;
                this.player.y -= (this.player.normalH - this.player.duckH);
                this.player.h = this.player.normalH;
            }
        };

        btnUp.addEventListener('touchstart', triggerJump);
        btnUp.addEventListener('touchend', releaseJump);
        btnUp.addEventListener('mousedown', triggerJump);
        btnUp.addEventListener('mouseup', releaseJump);

        btnDown.addEventListener('touchstart', startDuck);
        btnDown.addEventListener('touchend', stopDuck);
        btnDown.addEventListener('mousedown', startDuck);
        btnDown.addEventListener('mouseup', stopDuck);

        window.addEventListener('keydown', (e) => {
            if (e.code === 'ArrowUp' || e.code === 'Space') triggerJump();
            if (e.code === 'ArrowDown') startDuck();
        });
        window.addEventListener('keyup', (e) => {
            if (e.code === 'ArrowUp' || e.code === 'Space') releaseJump();
            if (e.code === 'ArrowDown') stopDuck();
        });

        document.getElementById('start-btn').addEventListener('click', () => {
            document.getElementById('overlay').classList.remove('active');
            this.startLevel(this.currentLevelIdx);
        });

        document.getElementById('send-tg-btn').addEventListener('click', () => {
            sendDataToTelegram(this.score, this.coins);
        });
    }
startLevel(levelIdx) {
        this.currentLevelIdx = levelIdx % GAME_CONFIG.levels.length;
        this.lives = GAME_CONFIG.maxLives;
        this.levelTimer = 0;
        this.obstacles = [];
        this.collectibles = [];
        this.particles = [];
        this.player.invulnTimer = 0;
        this.player.superTimer = 0;
        this.player.isDucking = false;
        this.player.h = this.player.normalH;
        this.player.y = this.groundY - this.player.h;
        this.player.vy = 0;
        this.state = 'PLAYING';
        this.updateHUD();
    }

    getCurrentSpeed() {
        let speed = GAME_CONFIG.baseSpeed + (this.currentLevelIdx * 40);
        if (this.levelTimer >= GAME_CONFIG.speedBoostTime) {
            speed *= GAME_CONFIG.speedMultiplier;
        }
        return speed;
    }

    spawnObstacle() {
        const levelData = GAME_CONFIG.levels[this.currentLevelIdx];
        const template = levelData.obstacles[Math.floor(Math.random() * levelData.obstacles.length)];
        
        const yPos = template.type === 'high' 
            ? this.groundY - this.player.normalH - 5 
            : this.groundY - template.h;

        this.obstacles.push({
            x: this.canvas.width + 50,
            y: yPos,
            w: template.w,
            h: template.h,
            color: template.color,
            label: template.label,
            type: template.type,
            passed: false
        });
    }

    spawnCollectible() {
        if (Math.random() < 0.25) {
            this.collectibles.push({
                kind: 'butterfly',
                x: this.canvas.width + 50,
                y: this.groundY - 160,
                w: 38,
                h: 38,
                color: '#3b82f6',
                label: 'Бабочка',
                baseY: this.groundY - 160,
                phase: 0
            });
        } else {
            for (let i = 0; i < 3; i++) {
                const arcY = Math.sin((i / 2) * Math.PI) * 70;
                this.collectibles.push({
                    kind: 'coin',
                    x: this.canvas.width + 50 + (i * 45),
                    y: this.groundY - 50 - arcY,
                    w: 26,
                    h: 26,
                    color: '#facc15',
                    label: '🪙'
                });
            }
        }
    }

    createExplosion(x, y, color, count = 15, scale = 1) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color, scale));
        }
    }

    checkCollision(a, b) {
        const pad = 10;
        return (
            a.x + pad < b.x + b.w - pad &&
            a.x + a.w - pad > b.x + pad &&
            a.y + pad < b.y + b.h - pad &&
            a.y + a.h - pad > b.y + pad
        );
    }

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(dt);
            if (this.particles[i].life <= 0) this.particles.splice(i, 1);
        }

        if (this.shakeTime > 0) this.shakeTime -= dt;

        if (this.state === 'GAME_OVER_ANIM') {
            this.player.angryAnimTimer -= dt;
            if (this.player.angryAnimTimer <= 0) {
                this.startLevel(this.currentLevelIdx);
            }
            return;
        }

        if (this.state !== 'PLAYING') return;

        this.levelTimer += dt;
        if (this.levelTimer >= GAME_CONFIG.levelDuration) {
            this.completeLevel();
            return;
        }

        const speed = this.getCurrentSpeed();
        this.bgOffset = (this.bgOffset + speed * 0.3 * dt) % this.canvas.width;

        if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
        if (this.player.superTimer > 0) this.player.superTimer -= dt;

        this.player.vy += GAME_CONFIG.gravity * dt;
        this.player.y += this.player.vy * dt;

        if (this.player.y >= this.groundY - this.player.h) {
            this.player.y = this.groundY - this.player.h;
            this.player.vy = 0;
            this.player.isGrounded = true;
        }

        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawnObstacle();
            this.spawnTimer = (Math.random() * 0.8 + 1.2) * (GAME_CONFIG.baseSpeed / speed);
        }

        this.collectibleTimer -= dt;
        if (this.collectibleTimer <= 0) {
            this.spawnCollectible();
            this.collectibleTimer = Math.random() * 1.5 + 1.8;
        }

        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obs = this.obstacles[i];
            obs.x -= speed * dt;

            if (!obs.passed && obs.x + obs.w < this.player.x) {
                obs.passed = true;
                this.score += GAME_CONFIG.pointsPerObstacle;
            }

            if (this.checkCollision(this.player, obs)) {
                if (this.player.superTimer > 0) {
                    this.audio.play('smash');
                    this.createExplosion(obs.x + obs.w/2, obs.y + obs.h/2, obs.color, 20, 1.5);
                    this.score += GAME_CONFIG.pointsPerObstacle;
                    this.obstacles.splice(i, 1);
                    continue;
                } else if (this.player.invulnTimer <= 0) {
                    this.handleHit();
                }
            }

            if (obs.x + obs.w < -50) {
                this.obstacles.splice(i, 1);
            }
        }

        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const col = this.collectibles[i];
            col.x -= speed * dt;

            if (col.kind === 'butterfly') {
                col.phase += dt * 6;
                col.y = col.baseY + Math.sin(col.phase) * 20;
            }

            if (this.checkCollision(this.player, col)) {
                if (col.kind === 'coin') {
                    this.coins += 1;
                    this.score += GAME_CONFIG.pointsPerCoin;
                    this.audio.play('coin');
                    this.createExplosion(col.x, col.y, '#facc15', 8, 0.7);
                } else if (col.kind === 'butterfly') {
                    this.player.superTimer = GAME_CONFIG.superpowerDuration;
                    this.audio.play('butterfly');
                    this.createExplosion(col.x, col.y, '#3b82f6', 25, 1.3);
                }
                this.collectibles.splice(i, 1);
                continue;
            }

            if (col.x + col.w < -50) {
                this.collectibles.splice(i, 1);
            }
        }

        this.updateHUD();
    }
handleHit() {
        this.lives -= 1;
        this.shakeTime = 0.4;
        this.audio.play('hit');
        this.updateHUD();

        if (tg?.HapticFeedback) {
            tg.HapticFeedback.impactOccurred('heavy');
        }

        if (this.lives <= 0) {
            this.state = 'GAME_OVER_ANIM';
            this.player.angryAnimTimer = 2.5;
            this.player.isDucking = false;
            this.player.h = this.player.normalH;
            this.player.y = this.groundY - this.player.h;
        } else {
            this.player.invulnTimer = GAME_CONFIG.invulnDuration;
        }
    }

    completeLevel() {
        this.state = 'LEVEL_COMPLETE';
        this.audio.play('win');
        
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                const rx = Math.random() * this.canvas.width;
                const ry = Math.random() * (this.canvas.height * 0.5);
                const colors = ['#f43f5e', '#4ade80', '#3b82f6', '#facc15', '#a855f7'];
                this.createExplosion(rx, ry, colors[i % colors.length], 35, 1.5);
            }, i * 300);
        }

        const isLastLevel = this.currentLevelIdx === GAME_CONFIG.levels.length - 1;
        const overlay = document.getElementById('overlay');
        const title = document.getElementById('modal-title');
        const desc = document.getElementById('modal-desc');
        const startBtn = document.getElementById('start-btn');
        const sendTgBtn = document.getElementById('send-tg-btn');

        title.textContent = isLastLevel ? "Победа! Все уровни пройдены!" : `Уровень ${this.currentLevelIdx + 1} пройден!`;
        desc.textContent = `Твои очки: ${this.score} | Собрано монет: ${this.coins}`;
        
        this.currentLevelIdx += 1;
        startBtn.textContent = isLastLevel ? "Играть заново" : "Следующий уровень";
        sendTgBtn.classList.remove('hidden');

        setTimeout(() => {
            overlay.classList.add('active');
        }, 1500);
    }

    updateHUD() {
        document.getElementById('score-val').textContent = this.score;
        document.getElementById('coins-val').textContent = this.coins;

        const levelData = GAME_CONFIG.levels[this.currentLevelIdx];
        document.getElementById('level-name').textContent = `Ур. ${levelData.id}: ${levelData.name}`;

        const timeLeft = Math.max(0, Math.ceil(GAME_CONFIG.levelDuration - this.levelTimer));
        document.getElementById('time-text').textContent = `${timeLeft}с`;
        
        const progressPct = Math.min(100, (this.levelTimer / GAME_CONFIG.levelDuration) * 100);
        const bar = document.getElementById('time-progress');
        bar.style.width = `${progressPct}%`;
        bar.style.background = this.levelTimer >= GAME_CONFIG.speedBoostTime ? '#f97316' : '#4ade80';

        const hearts = document.querySelectorAll('.heart');
        hearts.forEach((h, idx) => {
            if (idx < this.lives) h.classList.remove('lost');
            else h.classList.add('lost');
        });
    }

    drawPlaceholderBox(x, y, w, h, color, text, textColor = '#fff') {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, w, h);
        this.ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, w, h);

        this.ctx.fillStyle = textColor;
        this.ctx.font = 'bold 11px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, x + w / 2, y + h / 2);
    }

    draw() {
        const ctx = this.ctx;
        const levelData = GAME_CONFIG.levels[this.currentLevelIdx];

        ctx.save();

        if (this.shakeTime > 0) {
            const dx = (Math.random() - 0.5) * 16;
            const dy = (Math.random() - 0.5) * 16;
            ctx.translate(dx, dy);
        }

        ctx.fillStyle = levelData.bgSky;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`[ФОН: ${levelData.bgDecor}]`, this.canvas.width / 2 - this.bgOffset * 0.2, this.canvas.height * 0.35);

        ctx.fillStyle = levelData.bgGround;
        ctx.fillRect(0, this.groundY, this.canvas.width, this.canvas.height - this.groundY);

        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        for (let i = -1; i < 10; i++) {
            const gx = (i * 150) - (this.bgOffset % 150);
            ctx.fillRect(gx, this.groundY + 10, 60, 8);
        }

        this.collectibles.forEach(col => {
            if (col.kind === 'coin') {
                ctx.beginPath();
                ctx.arc(col.x + col.w/2, col.y + col.h/2, col.w/2, 0, Math.PI * 2);
                ctx.fillStyle = col.color;
                ctx.fill();
                ctx.strokeStyle = '#b45309';
                ctx.stroke();
            } else {
                this.drawPlaceholderBox(col.x, col.y, col.w, col.h, col.color, 'Бабочка');
            }
        });

        this.obstacles.forEach(obs => {
            this.drawPlaceholderBox(obs.x, obs.y, obs.w, obs.h, obs.color, obs.label);
        });

        const p = this.player;
        const isBlinking = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 15) % 2 === 0;

        if (!isBlinking) {
            if (this.state === 'GAME_OVER_ANIM') {
                this.drawPlaceholderBox(p.x, p.y - 10, p.w + 15, p.h + 10, '#ef4444', '😡 АЙ-ЯЙ-ЯЙ!');
            } else {
                let activeSprite = this.sprites.run;
                if (p.superTimer > 0) {
                    activeSprite = this.sprites.power;
                } else if (!p.isGrounded) {
                    activeSprite = this.sprites.jump;
                } else if (p.isDucking) {
                    activeSprite = this.sprites.slide;
                }

                if (activeSprite && activeSprite.complete && activeSprite.naturalWidth > 0) {
                    ctx.drawImage(activeSprite, p.x, p.y, p.w, p.h);
                } else {
                    const dinoColor = p.superTimer > 0 ? '#2563eb' : '#22c55e';
                    const label = p.superTimer > 0 ? 'СУПЕР ЭНДИ' : (p.isDucking ? 'ПОЛЗЕТ' : 'ЭНДИ');
                    this.drawPlaceholderBox(p.x, p.y, p.w, p.h, dinoColor, label);
                }

                if (p.superTimer > 0) {
                    ctx.strokeStyle = '#60a5fa';
                    ctx.lineWidth = 3;
                    ctx.strokeRect(p.x - 3, p.y - 3, p.w + 6, p.h + 6);
                }
            }
        }

        this.particles.forEach(pt => pt.draw(ctx));

        ctx.restore();
    }

    loop(timestamp) {
        const dt = Math.min(0.05, (timestamp - this.lastTime) / 1000);
        this.lastTime = timestamp;

        this.update(dt);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});
