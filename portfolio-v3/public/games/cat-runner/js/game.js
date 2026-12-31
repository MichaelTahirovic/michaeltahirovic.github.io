/**
 * Core Game Engine: Whiskers Rush
 * Three.js scene, camera kinematics, speed scaling, state loop & HUD
 */
class Game {
  constructor() {
    window.gameInstance = this;

    // Game Configuration
    this.baseSpeed = 18.0; // Base running speed
    this.maxSpeed = this.baseSpeed * 2.0; // Max cap 2x base speed
    this.currentSpeed = this.baseSpeed;
    this.accelerationDistance = 650; // Distance in meters to reach max speed (gradual ramping)

    // Run Stats
    this.distance = 0;
    this.score = 0;
    this.treatCount = 0;
    this.highScore = parseInt(localStorage.getItem('cat_runner_high_score') || '0', 10);
    this.totalTreats = parseInt(localStorage.getItem('cat_runner_total_treats') || '0', 10);
    this.isNewRecord = false;

    // Game State: 'start', 'playing', 'paused', 'gameover'
    this.state = 'start';

    // Particle System
    this.particles = [];

    // Setup Components
    this.initThree();
    this.initLighting();
    this.initGameObjects();
    this.initUI();
    this.input = new InputManager(this);

    // Clock
    this.clock = new THREE.Clock();

    // Start Main Render Loop
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  /* ========================================================
     THREE.JS SETUP & RESIZE
     ======================================================== */
  initThree() {
    this.canvas = document.getElementById('game-canvas');
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1524);
    // Soft atmospheric fog
    this.scene.fog = new THREE.FogExp2(0x1a1524, 0.016);

    // Camera: Third person behind cat
    this.camera = new THREE.PerspectiveCamera(60, this.width / this.height, 0.1, 200);
    this.camera.position.set(0, 3.2, 6.2);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Resize listener
    window.addEventListener('resize', () => {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.width, this.height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });

    // Confetti canvas setup
    this.confettiCanvas = document.getElementById('confetti-canvas');
    if (this.confettiCanvas) {
      this.confettiCtx = this.confettiCanvas.getContext('2d');
      this.confettiParticles = [];
      this.confettiCanvas.width = this.width;
      this.confettiCanvas.height = this.height;
      window.addEventListener('resize', () => {
        this.confettiCanvas.width = window.innerWidth;
        this.confettiCanvas.height = window.innerHeight;
      });
    }
  }

  initLighting() {
    // Warm Ambient Light
    const ambient = new THREE.AmbientLight(0xffeedb, 0.65);
    this.scene.add(ambient);

    // Directional Sunlight streaming in through windows
    this.sunLight = new THREE.DirectionalLight(0xfff3e0, 0.95);
    this.sunLight.position.set(8, 14, 10);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 40;
    this.sunLight.shadow.camera.left = -10;
    this.sunLight.shadow.camera.right = 10;
    this.sunLight.shadow.camera.top = 10;
    this.sunLight.shadow.camera.bottom = -10;
    this.scene.add(this.sunLight);

    // Hemisphere light for soft ground bounce
    const hemi = new THREE.HemisphereLight(0xffe3d8, 0x473355, 0.45);
    this.scene.add(hemi);
  }

  initGameObjects() {
    this.obstacleFactory = new ObstacleFactory();
    this.cat = new CatCharacter(this.scene);
    this.yarn = new YarnBall(this.scene);
    this.track = new TrackManager(this.scene, this.obstacleFactory);
  }

  /* ========================================================
     UI & DOM BINDINGS
     ======================================================== */
  initUI() {
    // Buttons
    this.btnStart = document.getElementById('btn-start');
    this.btnPause = document.getElementById('btn-pause');
    this.btnResume = document.getElementById('btn-resume');
    this.btnRestartPause = document.getElementById('btn-restart-pause');
    this.btnRetry = document.getElementById('btn-retry');
    this.btnMenu = document.getElementById('btn-menu');
    this.btnSound = document.getElementById('btn-sound');

    // Screens
    this.screenStart = document.getElementById('screen-start');
    this.screenPause = document.getElementById('screen-pause');
    this.screenGameOver = document.getElementById('screen-gameover');
    this.hud = document.getElementById('hud');

    // HUD Elements
    this.hudScore = document.getElementById('hud-score');
    this.hudTreats = document.getElementById('hud-treats');
    this.hudDistance = document.getElementById('hud-distance');
    this.hudSpeedText = document.getElementById('hud-speed-text');
    this.speedBarFill = document.getElementById('speed-bar-fill');

    // Start High Score Display
    const startHighScoreElem = document.getElementById('start-high-score');
    if (startHighScoreElem) startHighScoreElem.textContent = this.highScore.toLocaleString();

    // Bind Button Events
    this.btnStart.addEventListener('click', () => this.startGame());
    this.btnPause.addEventListener('click', () => this.togglePause());
    this.btnResume.addEventListener('click', () => this.togglePause());
    this.btnRestartPause.addEventListener('click', () => this.startGame());
    this.btnRetry.addEventListener('click', () => this.startGame());
    this.btnMenu.addEventListener('click', () => this.showStartScreen());

    // Sound Toggle
    this.btnSound.addEventListener('click', () => {
      const isMuted = window.soundManager.toggleMute();
      this.btnSound.textContent = isMuted ? '🔇' : '🔊';
    });
    this.btnSound.textContent = window.soundManager.muted ? '🔇' : '🔊';

    // Cat Skin Selector Buttons
    const skinButtons = document.querySelectorAll('.skin-btn');
    skinButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        skinButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const skin = btn.dataset.skin;
        this.cat.updateSkinMaterials(skin);
        window.soundManager.playMeow(1.2);
      });
    });
  }

  /* ========================================================
     GAME STATE TRANSITIONS
     ======================================================== */
  startGame() {
    window.soundManager.ensureContext();
    window.soundManager.startMusic();
    window.soundManager.playMeow(1.0);

    // Reset gameplay stats
    this.distance = 0;
    this.score = 0;
    this.treatCount = 0;
    this.currentSpeed = this.baseSpeed;
    this.isNewRecord = false;

    // Reset entities
    this.cat.reset();
    this.yarn.reset();
    this.track.reset();
    this.particles = [];

    // Switch UI screens
    this.state = 'playing';
    this.screenStart.classList.add('hidden');
    this.screenStart.classList.remove('active');
    this.screenPause.classList.add('hidden');
    this.screenPause.classList.remove('active');
    this.screenGameOver.classList.add('hidden');
    this.screenGameOver.classList.remove('active');
    this.hud.classList.remove('hidden');

    this.updateHUD();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      document.getElementById('pause-score').textContent = this.score.toLocaleString();
      document.getElementById('pause-treats').textContent = this.treatCount.toLocaleString();
      this.screenPause.classList.remove('hidden');
      this.screenPause.classList.add('active');
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.screenPause.classList.add('hidden');
      this.screenPause.classList.remove('active');
      this.clock.getDelta(); // Clear delta jump
    }
  }

  gameOver() {
    this.state = 'gameover';
    this.cat.triggerStumble();
    this.input.hapticFeedback('heavy');

    // Check High Score
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewRecord = true;
      localStorage.setItem('cat_runner_high_score', this.highScore.toString());
      window.soundManager.playFanfare();
      this.triggerConfetti();
    }

    // Save total treats
    this.totalTreats += this.treatCount;
    localStorage.setItem('cat_runner_total_treats', this.totalTreats.toString());

    // Update Game Over Modal
    setTimeout(() => {
      document.getElementById('go-score').textContent = this.score.toLocaleString();
      document.getElementById('go-high-score').textContent = this.highScore.toLocaleString();
      document.getElementById('go-distance').textContent = `${Math.floor(this.distance)}m`;
      document.getElementById('go-treats').textContent = this.treatCount.toLocaleString();

      const newRecordTag = document.getElementById('new-record-tag');
      if (this.isNewRecord) {
        newRecordTag.classList.remove('hidden');
      } else {
        newRecordTag.classList.add('hidden');
      }

      this.hud.classList.add('hidden');
      this.screenGameOver.classList.remove('hidden');
      this.screenGameOver.classList.add('active');
    }, 700);
  }

  showStartScreen() {
    this.state = 'start';
    this.screenGameOver.classList.add('hidden');
    this.screenGameOver.classList.remove('active');
    this.screenPause.classList.add('hidden');
    this.screenPause.classList.remove('active');
    this.hud.classList.add('hidden');
    this.screenStart.classList.remove('hidden');
    this.screenStart.classList.add('active');

    const startHighScoreElem = document.getElementById('start-high-score');
    if (startHighScoreElem) startHighScoreElem.textContent = this.highScore.toLocaleString();
  }

  /* ========================================================
     COLLECTIBLES & SCORING
     ======================================================== */
  onTreatCollected(tx, ty, tz) {
    this.treatCount++;
    this.score += 50;
    window.soundManager.playTreatCollect();
    this.input.hapticFeedback('light');
    this.spawnTreatSparkles(tx, ty, tz);
    this.updateHUD();
  }

  updateHUD() {
    this.hudScore.textContent = this.score.toLocaleString();
    this.hudTreats.textContent = this.treatCount.toLocaleString();
    this.hudDistance.textContent = Math.floor(this.distance);

    // Speed Multiplier calculation (1.0x to 2.0x)
    const speedRatio = (this.currentSpeed - this.baseSpeed) / (this.maxSpeed - this.baseSpeed);
    const speedMultiplier = (this.currentSpeed / this.baseSpeed).toFixed(1);
    this.hudSpeedText.textContent = `${speedMultiplier}x`;
    this.speedBarFill.style.width = `${Math.min(100, Math.round(speedRatio * 100))}%`;
  }

  /* ========================================================
     PARTICLE EFFECTS (DUST, SPARKLES, CONFETTI)
     ======================================================== */
  spawnDust(x, y, z) {
    const geo = new THREE.SphereGeometry(0.08, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe0d6cc,
      transparent: true,
      opacity: 0.7
    });

    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(geo, mat.clone());
      p.position.set(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3);
      p.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 1.5,
        Math.random() * 1.2 + 0.5,
        Math.random() * 1.5
      );
      p.life = 0.35;
      p.maxLife = 0.35;
      this.scene.add(p);
      this.particles.push(p);
    }
  }

  spawnTreatSparkles(x, y, z) {
    const geo = new THREE.SphereGeometry(0.09, 6, 6);
    const colors = [0xffbe0b, 0xff006e, 0x3a86ff, 0xffffff];

    for (let i = 0; i < 8; i++) {
      const col = colors[Math.floor(Math.random() * colors.length)];
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 1
      });
      const p = new THREE.Mesh(geo, mat);
      p.position.set(x, y, z);
      p.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 3.5,
        Math.random() * 3.0 + 1.0,
        (Math.random() - 0.5) * 3.5
      );
      p.life = 0.45;
      p.maxLife = 0.45;
      this.scene.add(p);
      this.particles.push(p);
    }
  }

  updateParticles(delta) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= delta;

      if (p.life <= 0) {
        this.scene.remove(p);
        this.particles.splice(i, 1);
      } else {
        p.position.addScaledVector(p.velocity, delta);
        p.velocity.y -= 7.0 * delta; // Gravity
        const scale = p.life / p.maxLife;
        p.scale.set(scale, scale, scale);
        p.material.opacity = scale;
      }
    }
  }

  triggerConfetti() {
    if (!this.confettiCtx) return;
    this.confettiParticles = [];
    const colors = ['#ffbe0b', '#ff006e', '#3a86ff', '#38b000', '#ff6b35', '#ffffff'];

    for (let i = 0; i < 100; i++) {
      this.confettiParticles.push({
        x: this.width * 0.5 + (Math.random() - 0.5) * 200,
        y: this.height * 0.3,
        vx: (Math.random() - 0.5) * 12,
        vy: -Math.random() * 10 - 4,
        size: Math.random() * 8 + 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10,
        alpha: 1
      });
    }
  }

  updateConfetti(delta) {
    if (!this.confettiCtx || this.confettiParticles.length === 0) return;
    this.confettiCtx.clearRect(0, 0, this.width, this.height);

    for (let i = this.confettiParticles.length - 1; i >= 0; i--) {
      const c = this.confettiParticles[i];
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 22 * delta; // Gravity
      c.rotation += c.rotSpeed;
      c.alpha -= 0.35 * delta;

      if (c.alpha <= 0 || c.y > this.height) {
        this.confettiParticles.splice(i, 1);
        continue;
      }

      this.confettiCtx.save();
      this.confettiCtx.globalAlpha = Math.max(0, c.alpha);
      this.confettiCtx.translate(c.x, c.y);
      this.confettiCtx.rotate((c.rotation * Math.PI) / 180);
      this.confettiCtx.fillStyle = c.color;
      this.confettiCtx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.6);
      this.confettiCtx.restore();
    }
  }

  /* ========================================================
     MAIN LOOP & KINEMATICS
     ======================================================== */
  animate() {
    requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.1); // Clamp delta to avoid huge physics spikes

    if (this.state === 'playing') {
      // 1. Advance Speed gradually over distance up to 2x max cap!
      const progress = Math.min(1.0, this.distance / this.accelerationDistance);
      this.currentSpeed = this.baseSpeed + (this.maxSpeed - this.baseSpeed) * progress;

      // 2. Advance Distance & Position
      const stepZ = this.currentSpeed * delta;
      this.distance += stepZ;
      this.cat.z -= stepZ;

      // 3. Update Points
      this.score = Math.floor(this.distance * 5) + (this.treatCount * 50);

      // 4. Update Entities
      this.cat.update(delta, this.currentSpeed);
      this.yarn.update(delta, this.cat.z, this.currentSpeed, this.cat.currentLane);
      this.track.update(this.cat.z, delta);

      // 5. Check Collisions
      this.track.checkCollisions(
        this.cat,
        (tx, ty, tz) => this.onTreatCollected(tx, ty, tz),
        (hitObstacle) => this.gameOver()
      );

      // 6. Camera Follow Kinematics (Subway Surfers camera tracking)
      const targetCamX = this.cat.x * 0.35;
      const targetCamY = 2.9 + (this.cat.y * 0.25);
      const targetCamZ = this.cat.z + 5.8;

      this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(1, delta * 8);
      this.camera.position.y += (targetCamY - this.camera.position.y) * Math.min(1, delta * 8);
      this.camera.position.z += (targetCamZ - this.camera.position.z) * Math.min(1, delta * 15);

      // Smooth camera look-ahead
      this.camera.lookAt(
        this.cat.x * 0.2,
        1.1 + (this.cat.y * 0.15),
        this.cat.z - 5.0
      );

      // Dynamic FOV speed sensation (widens subtly as speed doubles)
      const targetFov = 60 + progress * 10;
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, delta * 4);
      this.camera.updateProjectionMatrix();

      // Keep Sunlight following near cat
      this.sunLight.position.set(8, 14, this.cat.z + 10);
      this.sunLight.target.position.set(0, 0, this.cat.z);
      this.sunLight.target.updateMatrixWorld();

      // 7. Update HUD
      this.updateHUD();

    } else if (this.state === 'start' || this.state === 'paused') {
      // Idle gentle bob on start/pause screen
      const idleTime = this.clock.getElapsedTime();
      this.camera.position.x = Math.sin(idleTime * 0.5) * 0.6;
      this.camera.position.y = 2.9 + Math.cos(idleTime * 0.6) * 0.15;
      this.camera.lookAt(0, 1.0, -4.0);
    } else if (this.state === 'gameover') {
      // Tumble update for cat
      this.cat.update(delta, 0);
    }

    // Particle and Confetti updates
    this.updateParticles(delta);
    this.updateConfetti(delta);

    // WebGL Render
    this.renderer.render(this.scene, this.camera);
  }
}

// Instantiate game on page load with safety check
window.addEventListener('DOMContentLoaded', () => {
  if (typeof THREE === 'undefined') {
    console.error('Three.js failed to load. Please verify internet connection.');
    const banner = document.createElement('div');
    banner.style.cssText = 'position:fixed;top:0;left:0;width:100%;background:#ff3b30;color:white;padding:12px;text-align:center;font-weight:bold;z-index:9999;';
    banner.textContent = 'Unable to load 3D graphics engine (Three.js). Please check internet connection and reload.';
    document.body.appendChild(banner);
    return;
  }
  new Game();
});
