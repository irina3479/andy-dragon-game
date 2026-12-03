const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); }

function sendDataToTelegram(score, coins) {
    const payload = JSON.stringify({ action: "game_over", score, coins, timestamp: Date.now() });
    if (tg && tg.sendData) tg.sendData(payload);
    else alert(`Результат готов к отправке в бота:\nОчки: ${score}\nМонеты: ${coins}`);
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
        if (slideFreq) osc.frequency.exponentialRampToValueAtTime(slideFreq, this.ctx.currentTime + duration);
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        osc.connect(gain); gain.connect(this.ctx.destination);
        osc.start(); osc.stop(this.ctx.currentTime + duration);
    }
    play(name) {
        if (name === 'jump') this.playTone(300, 'sine', 0.15, 600);
        if (name === 'duck') this.playTone(150, 'triangle', 0.1, 100);
        if (name === 'coin') { this.playTone(987, 'sine', 0.1); setTimeout(() => this.playTone(1318, 'sine', 0.2), 80); }
        if (name === 'butterfly') this.playTone(500, 'sine', 0.4, 1200);
        if (name === 'hit') this.playTone(120, 'sawtooth', 0.3, 40);
        if (name === 'smash') this.playTone(250, 'square', 0.15, 50);
        if (name === 'firework') this.playTone(140, 'triangle', 0.35, 35);
        if (name === 'win') [523, 659, 783, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 'triangle', 0.3), i * 130));
    }
}

class Particle {
    constructor(x, y, color, scale = 1, isGold = false) {
        this.x = x; this.y = y; this.color = color;
        this.isGold = isGold;
        this.size = isGold ? (Math.random() * 6 + 3) : (Math.random() * 8 + 4);
        const angle = Math.random() * Math.PI * 2;
        const speed = (Math.random() * 260 + 60) * scale;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed - (isGold ? 80 : 100);
        this.life = 1.0;
        this.decay = isGold ? (Math.random() * 0.5 + 0.45) : (Math.random() * 1.5 + 1.0);
    }
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vx *= 0.98;
        this.vy += (this.isGold ? 320 : 800) * dt;
        this.life -= this.decay * dt;
    }
    draw(ctx) {
        ctx.save();
        const flicker = this.isGold ? (0.6 + Math.random() * 0.4) : 1;
        ctx.globalAlpha = Math.max(0, this.life * flicker);
        ctx.fillStyle = this.color;
        if (this.isGold) {
            ctx.shadowBlur = 12;
            ctx.shadowColor = '#fbbf24';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillRect(this.x, this.y, this.size, this.size);
        }
        ctx.restore();
    }
}
class Game {
    constructor() {
        this.container = document.getElementById('game-container');
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.audio = new AudioManager();

        this.imgCache = {};
        this.sprites = {
            run: this.getImg('run.png'),
            jump: this.getImg('jump.png'),
            slide: this.getImg('slide.png'),
            power: this.getImg('power.png'),
            angry: this.getImg('angry.png'),
            butterfly: this.getImg('butterfly.png'),
            coin: this.getImg('coin.png')
        };

        this.player = { x: 45, y: 0, w: 72, h: 88, normalH: 88, duckH: 46, vy: 0, isGrounded: false, isDucking: false, invulnTimer: 0, superTimer: 0, angryAnimTimer: 0 };
        this.resize();
        window.addEventListener('resize', () => this.resize());

        this.state = 'MENU'; this.currentLevelIdx = 0; this.score = 0; this.coins = 0;
        this.lives = GAME_CONFIG.maxLives; this.levelTimer = 0; this.shakeTime = 0;
        this.particles = []; this.groundOffset = 0; this.obstacles = []; this.collectibles = [];
        this.spawnTimer = 0; this.collectibleTimer = 0;

        this.bindInputs();
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }
    getImg(src) {
        if (!src) return null;
        if (!this.imgCache[src]) {
            const img = new Image();
            img.src = src;
            this.imgCache[src] = img;
        }
        return this.imgCache[src];
    }
    resize() {
        this.dpr = Math.min(window.devicePixelRatio || 1, 3);
        this.width = this.container.clientWidth || window.innerWidth;
        this.height = this.container.clientHeight || window.innerHeight;

        this.canvas.width = Math.floor(this.width * this.dpr);
        this.canvas.height = Math.floor(this.height * this.dpr);

        this.groundY = this.height - 115;
        if (this.player) this.player.y = this.groundY - this.player.h;
    }
    bindInputs() {
        const btnUp = document.getElementById('btn-up'), btnDown = document.getElementById('btn-down');
        document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

        const jump = (e) => {
            if (e) e.preventDefault();
            btnUp.classList.add('pressed');
            if (this.state === 'PLAYING' && this.player.isGrounded && !this.player.isDucking) {
                this.player.vy = GAME_CONFIG.jumpForce; this.player.isGrounded = false; this.audio.play('jump');
            }
        };
        const endJump = () => btnUp.classList.remove('pressed');

        const duck = (e) => {
            if (e) e.preventDefault();
            btnDown.classList.add('pressed');
            if (this.state === 'PLAYING') {
                if (!this.player.isGrounded) this.player.vy += 600;
                if (!this.player.isDucking) {
                    this.player.isDucking = true; this.player.h = this.player.duckH;
                    this.player.y += (this.player.normalH - this.player.duckH); this.audio.play('duck');
                }
            }
        };
        const endDuck = (e) => {
            if (e) e.preventDefault();
            btnDown.classList.remove('pressed');
            if (this.player.isDucking) {
                this.player.isDucking = false; this.player.y -= (this.player.normalH - this.player.duckH); this.player.h = this.player.normalH;
            }
        };

        btnUp.addEventListener('touchstart', jump); btnUp.addEventListener('touchend', endJump);
        btnUp.addEventListener('mousedown', jump); btnUp.addEventListener('mouseup', endJump);
        btnDown.addEventListener('touchstart', duck); btnDown.addEventListener('touchend', endDuck);
        btnDown.addEventListener('mousedown', duck); btnDown.addEventListener('mouseup', endDuck);

        window.addEventListener('keydown', (e) => { if (e.code === 'ArrowUp' || e.code === 'Space') jump(); if (e.code === 'ArrowDown') duck(); });
        window.addEventListener('keyup', (e) => { if (e.code === 'ArrowUp' || e.code === 'Space') endJump(); if (e.code === 'ArrowDown') endDuck(); });

        document.getElementById('start-btn').addEventListener('click', () => {
            document.getElementById('overlay').classList.remove('active');
            this.startLevel(this.currentLevelIdx);
        });
        document.getElementById('send-tg-btn').addEventListener('click', () => sendDataToTelegram(this.score, this.coins));
    }
    startLevel(idx) {
        this.currentLevelIdx = idx % GAME_CONFIG.levels.length;
        this.lives = GAME_CONFIG.maxLives; this.levelTimer = 0; this.obstacles = []; this.collectibles = []; this.particles = [];
        this.player.invulnTimer = 0; this.player.superTimer = 0; this.player.isDucking = false;
        this.player.h = this.player.normalH; this.player.y = this.groundY - this.player.h; this.player.vy = 0;
        this.state = 'PLAYING'; this.updateHUD();
    }
    getCurrentSpeed() {
        let speed = GAME_CONFIG.baseSpeed + (this.currentLevelIdx * 40);
        return this.levelTimer >= GAME_CONFIG.speedBoostTime ? speed * GAME_CONFIG.speedMultiplier : speed;
    }
    spawnObstacle() {
        const lvl = GAME_CONFIG.levels[this.currentLevelIdx];
        const t = lvl.obstacles[Math.floor(Math.random() * lvl.obstacles.length)];
        const yPos = t.type === 'high' ? this.groundY - this.player.normalH - 8 : this.groundY - t.h;
        this.obstacles.push({ x: this.width + 50, y: yPos, w: t.w, h: t.h, color: t.color, label: t.label, img: t.img, passed: false });
    }
    spawnCollectible() {
        if (Math.random() < 0.08 && this.player.superTimer <= 0) {
            this.collectibles.push({ kind: 'butterfly', x: this.width + 50, y: this.groundY - 165, w: 52, h: 52, color: '#3b82f6', baseY: this.groundY - 165, phase: 0 });
        } else {
            for (let i = 0; i < 3; i++) {
                const arcY = Math.sin((i / 2) * Math.PI) * 75;
                this.collectibles.push({ kind: 'coin', x: this.width + 50 + (i * 50), y: this.groundY - 55 - arcY, w: 38, h: 38, color: '#facc15' });
            }
        }
    }
    explode(x, y, color, count = 15, scale = 1, isGold = false) {
        for (let i = 0; i < count; i++) this.particles.push(new Particle(x, y, color, scale, isGold));
    }
    hitTest(a, b) {
        const pad = 10;
        return a.x + pad < b.x + b.w - pad && a.x + a.w - pad > b.x + pad && a.y + pad < b.y + b.h - pad && a.y + a.h - pad > b.y + pad;
    }
    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(dt);
            if (this.particles[i].life <= 0) this.particles.splice(i, 1);
        }
        if (this.shakeTime > 0) this.shakeTime -= dt;
        if (this.state === 'GAME_OVER_ANIM') {
            this.player.angryAnimTimer -= dt;
            if (this.player.angryAnimTimer <= 0) this.startLevel(this.currentLevelIdx);
            return;
        }
        if (this.state !== 'PLAYING') return;

        this.levelTimer += dt;
        if (this.levelTimer >= GAME_CONFIG.levelDuration) { this.completeLevel(); return; }

        const speed = this.getCurrentSpeed();
        this.groundOffset = (this.groundOffset + speed * dt) % 150;
        if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
        if (this.player.superTimer > 0) this.player.superTimer -= dt;

        this.player.vy += GAME_CONFIG.gravity * dt;
        this.player.y += this.player.vy * dt;
        if (this.player.y >= this.groundY - this.player.h) {
            this.player.y = this.groundY - this.player.h; this.player.vy = 0; this.player.isGrounded = true;
        }

        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawnObstacle();
            this.spawnTimer = (Math.random() * 0.7 + 1.1) * (GAME_CONFIG.baseSpeed / speed);
        }
        this.collectibleTimer -= dt;
        if (this.collectibleTimer <= 0) {
            this.spawnCollectible();
            this.collectibleTimer = Math.random() * 1.5 + 1.8;
        }

        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obs = this.obstacles[i];
            obs.x -= speed * dt;
            if (!obs.passed && obs.x + obs.w < this.player.x) { obs.passed = true; this.score += GAME_CONFIG.pointsPerObstacle; }
            if (this.hitTest(this.player, obs)) {
                if (this.player.superTimer > 0) {
                    this.audio.play('smash'); this.explode(obs.x + obs.w/2, obs.y + obs.h/2, obs.color, 20, 1.5);
                    this.score += GAME_CONFIG.pointsPerObstacle; this.obstacles.splice(i, 1); continue;
                } else if (this.player.invulnTimer <= 0) { this.handleHit(); }
            }
            if (obs.x + obs.w < -50) this.obstacles.splice(i, 1);
        }

        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const col = this.collectibles[i];
            col.x -= speed * dt;
            if (col.kind === 'butterfly') { col.phase += dt * 6; col.y = col.baseY + Math.sin(col.phase) * 20; }
            if (this.hitTest(this.player, col)) {
                if (col.kind === 'coin') { this.coins++; this.score += GAME_CONFIG.pointsPerCoin; this.audio.play('coin'); this.explode(col.x, col.y, '#facc15', 8, 0.7); }
                else { this.player.superTimer = GAME_CONFIG.superpowerDuration; this.audio.play('butterfly'); this.explode(col.x, col.y, '#3b82f6', 25, 1.3); }
                this.collectibles.splice(i, 1); continue;
            }
            if (col.x + col.w < -50) this.collectibles.splice(i, 1);
        }
        this.updateHUD();
    }
handleHit() {
        this.lives--; this.shakeTime = 0.4; this.audio.play('hit'); this.updateHUD();
        if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred('heavy');
        if (this.lives <= 0) {
            this.state = 'GAME_OVER_ANIM'; this.player.angryAnimTimer = 2.5;
            this.player.isDucking = false; this.player.h = this.player.normalH; this.player.y = this.groundY - this.player.h;
        } else { this.player.invulnTimer = GAME_CONFIG.invulnDuration; }
    }
    completeLevel() {
        this.state = 'LEVEL_COMPLETE';
        this.audio.play('win');
        const isLast = this.currentLevelIdx === GAME_CONFIG.levels.length - 1;
        const salvoCount = isLast ? 18 : 12;
        const goldPalette = ['#FFD700', '#FDE047', '#F59E0B', '#FFFBEB', '#FBBF24'];

        for (let i = 0; i < salvoCount; i++) {
            setTimeout(() => {
                const rx = (0.15 + Math.random() * 0.7) * this.width;
                const ry = (0.12 + Math.random() * 0.45) * this.height;
                const mainColor = goldPalette[i % goldPalette.length];
                this.audio.play('firework');
                this.explode(rx, ry, mainColor, 55, 1.6, true);
                this.explode(rx, ry, '#FFFFFF', 25, 1.0, true);
            }, i * 240);
        }

        document.getElementById('modal-title').textContent = isLast ? "🏆 Победа! Все уровни пройдены!" : `✨ Уровень ${this.currentLevelIdx + 1} пройден!`;
        document.getElementById('modal-desc').textContent = `Очки: ${this.score} | Монеты: ${this.coins}`;
        this.currentLevelIdx++;
        document.getElementById('start-btn').textContent = isLast ? "Играть заново" : "Следующий уровень";
        document.getElementById('send-tg-btn').classList.remove('hidden');

        setTimeout(() => document.getElementById('overlay').classList.add('active'), 3500);
    }
    updateHUD() {
        document.getElementById('score-val').textContent = this.score;
        document.getElementById('coins-val').textContent = this.coins;
        const lvl = GAME_CONFIG.levels[this.currentLevelIdx];
        document.getElementById('level-name').textContent = `Ур. ${lvl.id}: ${lvl.name}`;
        document.getElementById('time-text').textContent = `${Math.max(0, Math.ceil(GAME_CONFIG.levelDuration - this.levelTimer))}с`;
        const bar = document.getElementById('time-progress');
        bar.style.width = `${Math.min(100, (this.levelTimer / GAME_CONFIG.levelDuration) * 100)}%`;
        bar.style.background = this.levelTimer >= GAME_CONFIG.speedBoostTime ? '#f97316' : '#4ade80';
        document.querySelectorAll('.heart').forEach((h, idx) => idx < this.lives ? h.classList.remove('lost') : h.classList.add('lost'));
    }
    drawBox(x, y, w, h, color, text) {
        this.ctx.fillStyle = color; this.ctx.fillRect(x, y, w, h);
        this.ctx.strokeStyle = 'rgba(0,0,0,0.4)'; this.ctx.lineWidth = 2; this.ctx.strokeRect(x, y, w, h);
        this.ctx.fillStyle = '#fff'; this.ctx.font = 'bold 11px sans-serif';
        this.ctx.textAlign = 'center'; this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, x + w / 2, y + h / 2);
    }
    drawSpriteOrBox(img, x, y, w, h, color, text) {
        if (img && img.complete && img.naturalWidth > 0) {
            this.ctx.drawImage(img, x, y, w, h);
        } else {
            this.drawBox(x, y, w, h, color, text);
        }
    }
    draw() {
        const ctx = this.ctx, lvl = GAME_CONFIG.levels[this.currentLevelIdx];
        ctx.save();
        ctx.scale(this.dpr, this.dpr);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        if (this.shakeTime > 0) ctx.translate((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);

        const bgImg = this.getImg(lvl.bgImg);
        if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
            ctx.drawImage(bgImg, 0, 0, this.width, this.height);
        } else {
            ctx.fillStyle = lvl.bgSky; ctx.fillRect(0, 0, this.width, this.height);
            ctx.fillStyle = lvl.bgGround; ctx.fillRect(0, this.groundY, this.width, this.height - this.groundY);
        }

        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        for (let i = -1; i < 10; i++) {
            ctx.fillRect((i * 150) - this.groundOffset, this.groundY + 10, 65, 8);
        }

        this.collectibles.forEach(c => {
            if (c.kind === 'coin') {
                const cImg = this.sprites.coin;
                if (cImg && cImg.complete && cImg.naturalWidth > 0) {
                    ctx.drawImage(cImg, c.x, c.y, c.w, c.h);
                } else {
                    ctx.beginPath(); ctx.arc(c.x + c.w/2, c.y + c.h/2, c.w/2, 0, Math.PI * 2);
                    ctx.fillStyle = c.color; ctx.fill(); ctx.strokeStyle = '#b45309'; ctx.stroke();
                }
            } else {
                this.drawSpriteOrBox(this.sprites.butterfly, c.x, c.y, c.w, c.h, c.color, 'Бабочка');
            }
        });

        this.obstacles.forEach(o => {
            this.drawSpriteOrBox(this.getImg(o.img), o.x, o.y, o.w, o.h, o.color, o.label);
        });

        const p = this.player;
        if (!(p.invulnTimer > 0 && Math.floor(p.invulnTimer * 15) % 2 === 0)) {
            if (this.state === 'GAME_OVER_ANIM') {
                this.drawSpriteOrBox(this.sprites.angry, p.x, p.y - 10, p.w + 15, p.h + 10, '#ef4444', '😡 АЙ-ЯЙ-ЯЙ!');
            } else {
                let spr = p.superTimer > 0 ? this.sprites.power : (!p.isGrounded ? this.sprites.jump : (p.isDucking ? this.sprites.slide : this.sprites.run));
                this.drawSpriteOrBox(spr, p.x, p.y, p.w, p.h, p.superTimer > 0 ? '#2563eb' : '#22c55e', 'ЭНДИ');
            }
        }
        this.particles.forEach(pt => pt.draw(ctx));
        ctx.restore();
    }
    loop(ts) {
        const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
        this.lastTime = ts; this.update(dt); this.draw();
        requestAnimationFrame((t) => this.loop(t));
    }
}

window.addEventListener('DOMContentLoaded', () => { window.game = new Game(); });
