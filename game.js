class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    preload() {
        // Загружаем 4 позы монстра
        this.load.image('run', 'assets/sprites/run.png');
        this.load.image('jump', 'assets/sprites/jump.png');
        this.load.image('slide', 'assets/sprites/slide.png');
        this.load.image('power', 'assets/sprites/power.png');
        
        this.createPlaceholderGraphics();
    }

    createPlaceholderGraphics() {
        // Заглушки на случай если картинки не загрузятся
        const makeBox = (key, color) => {
            const g = this.add.graphics();
            g.fillStyle(color, 1);
            g.fillRect(0, 0, 200, 200);
            g.generateTexture(key, 200, 200);
            g.destroy();
        };
        makeBox('run', 0x00ff00);
        makeBox('jump', 0x00cc00);
        makeBox('slide', 0x009900);
        makeBox('power', 0x8800ff);

        const obs = this.add.graphics();
        obs.fillStyle(0xff0000, 1);
        obs.fillRect(0, 0, 50, 50);
        obs.generateTexture('obstacle', 50, 50);
        obs.destroy();

        const coin = this.add.graphics();
        coin.fillStyle(0xffd700, 1);
        coin.fillCircle(15, 15, 15);
        coin.generateTexture('coin', 30, 30);
        coin.destroy();

        const bf = this.add.graphics();
        bf.fillStyle(0x00ffff, 1);
        bf.fillTriangle(15, 0, 0, 15, 15, 30);
        bf.fillTriangle(15, 0, 30, 15, 15, 30);
        bf.generateTexture('butterfly', 30, 30);
        bf.destroy();
    }

    create() {
        this.W = this.scale.width;
        this.H = this.scale.height;

        this.score = 0;
        this.coinCount = 0;
        this.lives = GAME_CONFIG.maxLives;
        this.currentLevel = 0;
        this.levelTime = GAME_CONFIG.levelDuration;
        this.isInvulnerable = false;
        this.hasSuperPower = false;
        this.isSliding = false;
        this.speedBoosted = false;
        this.gameStarted = true;

        this.createBackground();
        this.createPlayer();

        this.obstacles = this.physics.add.group();
        this.coins = this.physics.add.group();
        this.butterflies = this.physics.add.group();

        this.physics.add.collider(this.obstacles, this.ground);
        this.physics.add.overlap(this.player, this.obstacles, this.hitObstacle, null, this);
        this.physics.add.overlap(this.player, this.coins, this.collectCoin, null, this);
        this.physics.add.overlap(this.player, this.butterflies, this.collectButterfly, null, this);

        this.createUI();
        this.createControls();
        this.setupTimers();

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-UP', () => this.jump());
        this.input.keyboard.on('keydown-DOWN', () => this.slide());
    }

    createBackground() {
        const levelData = GAME_CONFIG.levels[this.currentLevel];
        this.cameras.main.setBackgroundColor(levelData.skyColor);

        const groundGfx = this.add.graphics();
        groundGfx.fillStyle(levelData.groundColor, 1);
        groundGfx.fillRect(0, 0, this.W, 60);
        groundGfx.generateTexture('ground_tex', this.W, 60);
        groundGfx.destroy();

        this.ground = this.physics.add.staticImage(this.W / 2, this.H - 30, 'ground_tex');
        this.ground.refreshBody();

        this.levelNameText = this.add.text(this.W / 2, 60, levelData.name, {
            fontSize: '28px', fill: '#fff', fontStyle: 'bold',
            stroke: '#000', strokeThickness: 4
        }).setOrigin(0.5).setAlpha(0.8);
    }

    createPlayer() {
        const cfg = GAME_CONFIG.player;
        this.player = this.physics.add.sprite(cfg.startX, this.H - 150, 'run');
        this.player.setScale(cfg.scale);
        this.player.setCollideWorldBounds(true);
        this.player.setBounce(0);
        this.player.body.setSize(cfg.hitboxWidth, cfg.hitboxHeight);
        this.player.body.setOffset(cfg.hitboxOffsetX, cfg.hitboxOffsetY);

        // Покачивание при беге
        this.idleTween = this.tweens.add({
            targets: this.player,
            scaleX: cfg.scale * 1.03,
            scaleY: cfg.scale * 0.95,
            duration: 180,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    // ========== НОВАЯ ФУНКЦИЯ: переключение позы ==========
    setPlayerPose(poseName) {
        if (this.player.texture.key !== poseName) {
            this.player.setTexture(poseName);
        }
    }

    createUI() {
        const textStyle = {
            fontSize: '20px', fill: '#fff',
            stroke: '#000', strokeThickness: 3, fontFamily: 'Arial'
        };
        this.scoreText = this.add.text(16, 16, '⭐ 0', textStyle);
        this.coinText = this.add.text(16, 46, '🪙 0', textStyle);
        this.livesText = this.add.text(16, 76, '♥♥♥', { ...textStyle, fontSize: '24px', fill: '#ff4444' });
        this.timerText = this.add.text(this.W - 16, 16, '2:00', { ...textStyle, fontSize: '24px' }).setOrigin(1, 0);
    }

    updateLivesText() {
        let hearts = '';
        for (let i = 0; i < this.lives; i++) hearts += '♥';
        for (let i = this.lives; i < GAME_CONFIG.maxLives; i++) hearts += '♡';
        this.livesText.setText(hearts);
    }

    updateTimerText() {
        const min = Math.floor(this.levelTime / 60);
        const sec = this.levelTime % 60;
        this.timerText.setText(`${min}:${sec < 10 ? '0' : ''}${sec}`);
    }

    createControls() {
        const btnStyle = {
            fontSize: '40px', fill: '#fff', fontStyle: 'bold',
            backgroundColor: '#000000aa', padding: { x: 30, y: 20 }
        };
        this.jumpBtn = this.add.text(this.W - 100, this.H - 180, '↑', btnStyle)
            .setOrigin(0.5).setInteractive().setAlpha(0.6)
            .on('pointerdown', () => this.jump());
        this.slideBtn = this.add.text(this.W - 100, this.H - 80, '↓', btnStyle)
            .setOrigin(0.5).setInteractive().setAlpha(0.6)
            .on('pointerdown', () => this.slide());
    }

    jump() {
        if (!this.gameStarted) return;
        if (!this.player.body.touching.down) return;
        if (this.isSliding) return;

        this.player.setVelocityY(GAME_CONFIG.jumpVelocity);
        
        // === МЕНЯЕМ ПОЗУ НА ПРЫЖОК ===
        this.setPlayerPose('jump');

        this.tweens.add({
            targets: this.player,
            angle: -10,
            duration: 150,
            yoyo: true
        });

        if (this.idleTween) this.idleTween.pause();
    }

    slide() {
        if (!this.gameStarted) return;
        if (this.isSliding) return;
        if (!this.player.body.touching.down) return;

        this.isSliding = true;
        const cfg = GAME_CONFIG.player;

        // === МЕНЯЕМ ПОЗУ НА ПОДКАТ ===
        this.setPlayerPose('slide');

        this.player.setScale(cfg.scale * 1.4, cfg.scale * 0.55);
        this.player.body.setSize(cfg.hitboxWidth * 1.4, cfg.hitboxHeight * 0.45);
        this.player.body.setOffset(cfg.hitboxOffsetX - 30, cfg.hitboxOffsetY + 130);

        this.time.delayedCall(600, () => {
            this.player.setScale(cfg.scale, cfg.scale);
            this.player.body.setSize(cfg.hitboxWidth, cfg.hitboxHeight);
            this.player.body.setOffset(cfg.hitboxOffsetX, cfg.hitboxOffsetY);
            this.isSliding = false;
            // Возврат к бегу
            if (this.player.body.touching.down) {
                this.setPlayerPose(this.hasSuperPower ? 'power' : 'run');
            }
        });
    }

    hitObstacle(player, obstacle) {
        if (this.hasSuperPower) {
            this.explodeObstacle(obstacle);
            this.score += GAME_CONFIG.pointsPerObstacle;
            this.scoreText.setText('⭐ ' + this.score);
            return;
        }
        if (this.isInvulnerable) return;

        this.lives--;
        this.updateLivesText();
        obstacle.destroy();

        this.cameras.main.shake(300, 0.012);

        this.isInvulnerable = true;
        this.player.setTint(0xff3333);
        this.tweens.add({
            targets: this.player,
            alpha: 0.3,
            duration: 100,
            yoyo: true,
            repeat: 7,
            onComplete: () => {
                this.isInvulnerable = false;
                this.player.alpha = 1;
                if (!this.hasSuperPower) this.player.clearTint();
            }
        });

        if (this.lives <= 0) {
            this.gameOver();
        }
    }

    explodeObstacle(obstacle) {
        for (let i = 0; i < 8; i++) {
            const part = this.add.rectangle(obstacle.x, obstacle.y, 8, 8, 0xffff00);
            this.tweens.add({
                targets: part,
                x: obstacle.x + Phaser.Math.Between(-100, 100),
                y: obstacle.y + Phaser.Math.Between(-100, 50),
                alpha: 0,
                angle: Phaser.Math.Between(-360, 360),
                duration: 500,
                onComplete: () => part.destroy()
            });
        }
        obstacle.destroy();
    }

    collectCoin(player, coin) {
        coin.destroy();
        this.coinCount++;
        this.score += GAME_CONFIG.pointsPerCoin;
        this.coinText.setText('🪙 ' + this.coinCount);
        this.scoreText.setText('⭐ ' + this.score);

        this.tweens.add({
            targets: this.coinText,
            scaleX: 1.3, scaleY: 1.3,
            duration: 100, yoyo: true
        });
    }

    collectButterfly(player, butterfly) {
        butterfly.destroy();
        this.player.setTint(0x4488ff);
        this.hasSuperPower = true;

        // === МЕНЯЕМ ПОЗУ НА СУПЕРСИЛУ ===
        this.setPlayerPose('power');

        this.tweens.add({
            targets: this.player,
            y: this.player.y - 30,
            duration: 150,
            yoyo: true
        });

        this.time.delayedCall(GAME_CONFIG.superPowerDuration, () => {
            this.hasSuperPower = false;
            this.player.clearTint();
            this.setPlayerPose('run');
        });
    }

    setupTimers() {
        this.levelTimer = this.time.addEvent({
            delay: 1000,
            callback: this.tickTimer,
            callbackScope: this,
            loop: true
        });
        this.scheduleObstacle();
        this.coinTimer = this.time.addEvent({
            delay: GAME_CONFIG.coinSpawnInterval,
            callback: this.spawnCoin,
            callbackScope: this,
            loop: true
        });
        this.butterflyTimer = this.time.addEvent({
            delay: GAME_CONFIG.butterflySpawnInterval,
            callback: this.spawnButterfly,
            callbackScope: this,
            loop: true
        });
    }

    tickTimer() {
        if (!this.gameStarted) return;
        this.levelTime--;
        this.updateTimerText();

        const boostAt = GAME_CONFIG.levelDuration - GAME_CONFIG.speedBoostTime;
        if (this.levelTime === boostAt && !this.speedBoosted) {
            this.speedBoosted = true;
            this.cameras.main.flash(300, 255, 255, 0);
            this.obstacles.children.iterate(ob => {
                if (ob && ob.body) {
                    ob.body.velocity.x *= GAME_CONFIG.speedBoostMultiplier;
                }
            });
        }

        if (this.levelTime <= 0) {
            this.levelComplete();
        }
    }

    scheduleObstacle() {
        if (!this.gameStarted) return;
        const delay = Phaser.Math.Between(GAME_CONFIG.obstacleSpawnMin, GAME_CONFIG.obstacleSpawnMax);
        this.time.delayedCall(delay, () => {
            this.spawnObstacle();
            this.scheduleObstacle();
        });
    }

    spawnObstacle() {
        const speed = GAME_CONFIG.baseSpeed * (this.speedBoosted ? GAME_CONFIG.speedBoostMultiplier : 1);
        const obs = this.obstacles.create(this.W + 50, this.H - 80, 'obstacle');
        obs.setVelocityX(-speed);
        obs.setImmovable(true);
    }

    spawnCoin() {
        const speed = GAME_CONFIG.baseSpeed * (this.speedBoosted ? GAME_CONFIG.speedBoostMultiplier : 1);
        const y = Phaser.Math.Between(this.H - 250, this.H - 120);
        const coin = this.coins.create(this.W + 50, y, 'coin');
        coin.setVelocityX(-speed * 0.8);
    }

    spawnButterfly() {
        const speed = GAME_CONFIG.baseSpeed * (this.speedBoosted ? GAME_CONFIG.speedBoostMultiplier : 1);
        const y = Phaser.Math.Between(this.H - 350, this.H - 200);
        const bf = this.butterflies.create(this.W + 50, y, 'butterfly');
        bf.setVelocityX(-speed * 0.6);
        this.tweens.add({
            targets: bf,
            y: y - 30,
            duration: 500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    update() {
        if (!this.gameStarted) return;

        this.obstacles.children.iterate(ob => {
            if (ob && ob.x < -60) {
                ob.destroy();
                this.score += GAME_CONFIG.pointsPerObstacle;
                this.scoreText.setText('⭐ ' + this.score);
            }
        });
        this.coins.children.iterate(c => c && c.x < -40 && c.destroy());
        this.butterflies.children.iterate(b => b && b.x < -40 && b.destroy());

        // === ВОЗВРАТ К ПОЗЕ БЕГА ПОСЛЕ ПРИЗЕМЛЕНИЯ ===
        if (this.player.body.touching.down && !this.isSliding && !this.hasSuperPower) {
            if (this.player.texture.key !== 'run') {
                this.setPlayerPose('run');
                if (this.idleTween && !this.idleTween.isPlaying()) {
                    this.idleTween.resume();
                }
            }
        }

        if (this.player.body.touching.down && this.player.angle !== 0) {
            this.player.angle = Phaser.Math.Linear(this.player.angle, 0, 0.2);
        }
    }

    levelComplete() {
        this.gameStarted = false;
        this.levelTimer.remove();
        this.coinTimer.remove();
        this.butterflyTimer.remove();
        this.fireworks();

        this.time.delayedCall(3000, () => {
            this.currentLevel = (this.currentLevel + 1) % GAME_CONFIG.levels.length;
            this.lives = GAME_CONFIG.maxLives;
            this.scene.restart();
        });
    }

    fireworks() {
        this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x000000, 0.5);
        this.add.text(this.W / 2, this.H / 2 - 40, '🎉 УРОВЕНЬ ПРОЙДЕН! 🎉', {
            fontSize: '36px', fill: '#fff', fontStyle: 'bold',
            stroke: '#000', strokeThickness: 6
        }).setOrigin(0.5);

        for (let i = 0; i < 6; i++) {
            this.time.delayedCall(i * 400, () => {
                const x = Phaser.Math.Between(100, this.W - 100);
                const y = Phaser.Math.Between(100, this.H / 2);
                const color = Phaser.Display.Color.RandomRGB().color;
                for (let j = 0; j < 12; j++) {
                    const p = this.add.circle(x, y, 5, color);
                    this.tweens.add({
                        targets: p,
                        x: x + Phaser.Math.Between(-120, 120),
                        y: y + Phaser.Math.Between(-120, 120),
                        alpha: 0, scale: 0,
                        duration: 800,
                        onComplete: () => p.destroy()
                    });
                }
            });
        }
    }

    gameOver() {
        this.gameStarted = false;
        this.levelTimer.remove();
        this.coinTimer.remove();
        this.butterflyTimer.remove();

        this.player.setTint(0xff0000);
        this.cameras.main.shake(500, 0.02);

        this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x000000, 0.6);
        this.add.text(this.W / 2, this.H / 2 - 30, '☝️ ГРОЗИТ ПАЛЬЦЕМ!', {
            fontSize: '32px', fill: '#ff4444', fontStyle: 'bold',
            stroke: '#000', strokeThickness: 5
        }).setOrigin(0.5);
        this.add.text(this.W / 2, this.H / 2 + 30, 'Перезапуск уровня...', {
            fontSize: '20px', fill: '#fff'
        }).setOrigin(0.5);

        if (window.Telegram && window.Telegram.WebApp) {
            window.Telegram.WebApp.sendData(JSON.stringify({
                event: 'gameover',
                score: this.score,
                coins: this.coinCount,
                level: this.currentLevel + 1
            }));
        }

        this.time.delayedCall(3000, () => {
            this.lives = GAME_CONFIG.maxLives;
            this.scene.restart();
        });
    }
}

window.addEventListener('load', () => {
    GAME_CONFIG.width = window.innerWidth;
    GAME_CONFIG.height = window.innerHeight;

    const config = {
        type: Phaser.AUTO,
        width: GAME_CONFIG.width,
        height: GAME_CONFIG.height,
        parent: 'game-container',
        physics: {
            default: 'arcade',
            arcade: {
                gravity: { y: GAME_CONFIG.gravity },
                debug: false  // true = видеть хитбоксы
            }
        },
        scale: {
            mode: Phaser.Scale.RESIZE,
            autoCenter: Phaser.Scale.CENTER_BOTH
        },
        scene: [GameScene]
    };

    new Phaser.Game(config);
});
