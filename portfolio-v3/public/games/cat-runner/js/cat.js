/**
 * Procedural 3D Animated Cat Character
 * Built with Three.js primitives - zero external model dependencies!
 */
class CatCharacter {
  constructor(scene) {
    this.scene = scene;
    this.mesh = new THREE.Group();
    this.scene.add(this.mesh);

    // Current State
    this.currentLane = 1; // 0 = Left (-2.2), 1 = Center (0), 2 = Right (+2.2)
    this.targetX = 0;
    this.x = 0;
    this.y = 0;
    this.z = 0;

    // Lanes definition
    this.laneWidth = 2.2;
    this.lanePositions = [-this.laneWidth, 0, this.laneWidth];

    // State machine: 'running', 'jumping', 'sliding', 'stumble'
    this.state = 'running';
    this.stateTimer = 0;

    // Jump Physics
    this.jumpVelocity = 0;
    this.jumpGravity = 42;
    this.jumpInitialSpeed = 14.5;
    this.groundY = 0;

    // Slide duration
    this.slideDuration = 0.7; // seconds

    // Animation & Kinematics
    this.animTime = 0;
    this.bankAngle = 0;

    // Current Skin
    this.skinId = 'ginger';

    // Materials dictionary
    this.materials = {};

    // Build Rig
    this.initMaterials();
    this.buildModel();

    // Particle manager reference
    this.particles = [];
  }

  initMaterials() {
    const skinPalettes = {
      ginger: {
        body: 0xe87a28,
        belly: 0xfdf0d5,
        innerEar: 0xffb5a7,
        nose: 0xff8fa3,
        eyes: 0x52b788,
        collar: 0x0077b6,
        bell: 0xffd166
      },
      black: {
        body: 0x1f1f24,
        belly: 0x2b2b33,
        innerEar: 0x594a4e,
        nose: 0x3d3135,
        eyes: 0xffd166,
        collar: 0xd90429,
        bell: 0xffd166
      },
      calico: {
        body: 0xf4f1de,
        belly: 0xffffff,
        innerEar: 0xffb5a7,
        nose: 0xff8fa3,
        eyes: 0x3a86ff,
        collar: 0x588157,
        bell: 0xffd166
      },
      siamese: {
        body: 0xeee4d7,
        belly: 0xffffff,
        innerEar: 0x6f5241,
        nose: 0x3a2e29,
        eyes: 0x0077b6,
        collar: 0x7209b7,
        bell: 0xffd166
      }
    };

    this.palettes = skinPalettes;
    this.updateSkinMaterials(this.skinId);
  }

  updateSkinMaterials(skinId) {
    this.skinId = skinId;
    const pal = this.palettes[skinId] || this.palettes.ginger;

    // Glossy stylized materials
    this.matBody = new THREE.MeshLambertMaterial({ color: pal.body });
    this.matBelly = new THREE.MeshLambertMaterial({ color: pal.belly });
    this.matInnerEar = new THREE.MeshLambertMaterial({ color: pal.innerEar });
    this.matNose = new THREE.MeshLambertMaterial({ color: pal.nose });
    this.matEyes = new THREE.MeshLambertMaterial({ color: pal.eyes });
    this.matPupil = new THREE.MeshBasicMaterial({ color: 0x0b090a });
    this.matEyeShine = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.matCollar = new THREE.MeshLambertMaterial({ color: pal.collar });
    this.matBell = new THREE.MeshStandardMaterial({
      color: pal.bell,
      metalness: 0.8,
      roughness: 0.2
    });
    this.matWhite = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.matWhisker = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Update existing meshes if model already built
    if (this.bodyMesh) this.bodyMesh.material = this.matBody;
    if (this.headMesh) this.headMesh.material = this.matBody;
    if (this.bellyMesh) this.bellyMesh.material = this.matBelly;
    if (this.collarMesh) this.collarMesh.material = this.matCollar;
    if (this.bellMesh) this.bellMesh.material = this.matBell;
    if (this.leftInnerEar) this.leftInnerEar.material = this.matInnerEar;
    if (this.rightInnerEar) this.rightInnerEar.material = this.matInnerEar;
    if (this.noseMesh) this.noseMesh.material = this.matNose;
    if (this.tailMeshSegments) {
      this.tailMeshSegments.forEach(seg => seg.material = this.matBody);
    }
    if (this.legMeshes) {
      this.legMeshes.forEach(l => l.material = (this.skinId === 'siamese' ? this.matInnerEar : this.matBody));
    }
  }

  buildModel() {
    // Top-level visual container to apply squash, stretch, bank
    this.visual = new THREE.Group();
    this.mesh.add(this.visual);

    // Main Torso / Body Group
    this.torso = new THREE.Group();
    this.torso.position.y = 0.65;
    this.visual.add(this.torso);

    // Main body: sleek rounded cylinder / capsule
    const bodyGeo = new THREE.CylinderGeometry(0.38, 0.42, 1.0, 16);
    bodyGeo.rotateX(Math.PI / 2);
    this.bodyMesh = new THREE.Mesh(bodyGeo, this.matBody);
    this.bodyMesh.castShadow = true;
    this.bodyMesh.receiveShadow = true;
    this.torso.add(this.bodyMesh);

    // Cute lighter Belly patch
    const bellyGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.8, 14, 1, false, Math.PI * 0.1, Math.PI * 0.8);
    bellyGeo.rotateX(Math.PI / 2);
    bellyGeo.rotateZ(Math.PI);
    this.bellyMesh = new THREE.Mesh(bellyGeo, this.matBelly);
    this.bellyMesh.position.y = -0.05;
    this.torso.add(this.bellyMesh);

    // Collar with Bell
    const collarGeo = new THREE.TorusGeometry(0.36, 0.05, 8, 20);
    this.collarMesh = new THREE.Mesh(collarGeo, this.matCollar);
    this.collarMesh.position.set(0, 0.1, 0.48);
    this.torso.add(this.collarMesh);

    const bellGeo = new THREE.SphereGeometry(0.08, 10, 10);
    this.bellMesh = new THREE.Mesh(bellGeo, this.matBell);
    this.bellMesh.position.set(0, -0.22, 0.54);
    this.torso.add(this.bellMesh);

    // Head Group
    this.head = new THREE.Group();
    this.head.position.set(0, 0.28, 0.65);
    this.torso.add(this.head);

    // Head shape: rounded sphere
    const headGeo = new THREE.SphereGeometry(0.42, 16, 14);
    headGeo.scale(1.15, 0.95, 1.05);
    this.headMesh = new THREE.Mesh(headGeo, this.matBody);
    this.headMesh.castShadow = true;
    this.head.add(this.headMesh);

    // Snout / Muzzle
    const snoutGeo = new THREE.SphereGeometry(0.18, 12, 10);
    snoutGeo.scale(1.4, 0.9, 0.9);
    this.snout = new THREE.Mesh(snoutGeo, this.matBelly);
    this.snout.position.set(0, -0.08, 0.35);
    this.head.add(this.snout);

    // Nose
    const noseGeo = new THREE.ConeGeometry(0.06, 0.06, 3);
    noseGeo.rotateX(Math.PI / 2);
    noseGeo.rotateZ(Math.PI);
    this.noseMesh = new THREE.Mesh(noseGeo, this.matNose);
    this.noseMesh.position.set(0, -0.03, 0.49);
    this.head.add(this.noseMesh);

    // Ears
    this.buildEars();

    // Eyes
    this.buildEyes();

    // Whiskers
    this.buildWhiskers();

    // 4 Legs
    this.buildLegs();

    // Articulated Dynamic Tail
    this.buildTail();

    // Shadow blob projector underneath
    this.buildShadowBlob();
  }

  buildEars() {
    const earGeo = new THREE.ConeGeometry(0.18, 0.32, 4);
    earGeo.scale(1.1, 1.0, 0.5);

    const innerEarGeo = new THREE.ConeGeometry(0.12, 0.24, 4);
    innerEarGeo.scale(1.0, 1.0, 0.4);

    // Left Ear
    this.leftEar = new THREE.Group();
    this.leftEar.position.set(-0.28, 0.34, 0.05);
    this.leftEar.rotation.set(-0.15, 0, 0.35);

    const lEarMesh = new THREE.Mesh(earGeo, this.matBody);
    this.leftInnerEar = new THREE.Mesh(innerEarGeo, this.matInnerEar);
    this.leftInnerEar.position.set(0, -0.02, 0.03);
    this.leftEar.add(lEarMesh);
    this.leftEar.add(this.leftInnerEar);
    this.head.add(this.leftEar);

    // Right Ear
    this.rightEar = new THREE.Group();
    this.rightEar.position.set(0.28, 0.34, 0.05);
    this.rightEar.rotation.set(-0.15, 0, -0.35);

    const rEarMesh = new THREE.Mesh(earGeo, this.matBody);
    this.rightInnerEar = new THREE.Mesh(innerEarGeo, this.matInnerEar);
    this.rightInnerEar.position.set(0, -0.02, 0.03);
    this.rightEar.add(rEarMesh);
    this.rightEar.add(this.rightInnerEar);
    this.head.add(this.rightEar);
  }

  buildEyes() {
    // Sclera + Iris + Pupil + Glint
    const eyeGeo = new THREE.SphereGeometry(0.11, 10, 10);
    eyeGeo.scale(0.9, 1.1, 0.5);

    const pupilGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6);
    const glintGeo = new THREE.SphereGeometry(0.03, 6, 6);

    // Left Eye
    this.leftEye = new THREE.Group();
    this.leftEye.position.set(-0.2, 0.08, 0.38);
    this.leftEye.rotation.y = -0.25;

    const lIris = new THREE.Mesh(eyeGeo, this.matEyes);
    const lPupil = new THREE.Mesh(pupilGeo, this.matPupil);
    lPupil.position.set(0, 0, 0.04);
    const lGlint = new THREE.Mesh(glintGeo, this.matEyeShine);
    lGlint.position.set(-0.03, 0.04, 0.06);

    this.leftEye.add(lIris);
    this.leftEye.add(lPupil);
    this.leftEye.add(lGlint);
    this.head.add(this.leftEye);

    // Right Eye
    this.rightEye = new THREE.Group();
    this.rightEye.position.set(0.2, 0.08, 0.38);
    this.rightEye.rotation.y = 0.25;

    const rIris = new THREE.Mesh(eyeGeo, this.matEyes);
    const rPupil = new THREE.Mesh(pupilGeo, this.matPupil);
    rPupil.position.set(0, 0, 0.04);
    const rGlint = new THREE.Mesh(glintGeo, this.matEyeShine);
    rGlint.position.set(-0.03, 0.04, 0.06);

    this.rightEye.add(rIris);
    this.rightEye.add(rPupil);
    this.rightEye.add(rGlint);
    this.head.add(this.rightEye);
  }

  buildWhiskers() {
    const whiskerGeo = new THREE.CylinderGeometry(0.008, 0.005, 0.28, 4);
    whiskerGeo.rotateZ(Math.PI / 2);

    // Left whiskers
    for (let i = 0; i < 3; i++) {
      const w = new THREE.Mesh(whiskerGeo, this.matWhisker);
      w.position.set(-0.32, -0.08 + (i - 1) * 0.04, 0.36);
      w.rotation.y = -0.3;
      w.rotation.z = (i - 1) * 0.15;
      this.head.add(w);
    }

    // Right whiskers
    for (let i = 0; i < 3; i++) {
      const w = new THREE.Mesh(whiskerGeo, this.matWhisker);
      w.position.set(0.32, -0.08 + (i - 1) * 0.04, 0.36);
      w.rotation.y = 0.3;
      w.rotation.z = -(i - 1) * 0.15;
      this.head.add(w);
    }
  }

  buildLegs() {
    this.legs = {};
    this.legMeshes = [];

    const legConfigs = [
      { name: 'fl', x: -0.26, z: 0.35, isFront: true },
      { name: 'fr', x: 0.26, z: 0.35, isFront: true },
      { name: 'bl', x: -0.28, z: -0.35, isFront: false },
      { name: 'br', x: 0.28, z: -0.35, isFront: false },
    ];

    const legGeo = new THREE.CylinderGeometry(0.1, 0.08, 0.45, 10);
    legGeo.translate(0, -0.22, 0);

    const pawGeo = new THREE.SphereGeometry(0.11, 10, 8);
    pawGeo.scale(1.0, 0.6, 1.3);
    pawGeo.translate(0, -0.42, 0.04);

    legConfigs.forEach(cfg => {
      const legPivot = new THREE.Group();
      legPivot.position.set(cfg.x, -0.1, cfg.z);

      const legMesh = new THREE.Mesh(legGeo, this.matBody);
      legMesh.castShadow = true;
      const pawMesh = new THREE.Mesh(pawGeo, this.matWhite);

      legPivot.add(legMesh);
      legPivot.add(pawMesh);
      this.torso.add(legPivot);

      this.legs[cfg.name] = legPivot;
      this.legMeshes.push(legMesh);
    });
  }

  buildTail() {
    this.tailSegments = [];
    this.tailMeshSegments = [];

    let parent = this.torso;
    const segCount = 4;
    const segLength = 0.22;

    const baseTailGroup = new THREE.Group();
    baseTailGroup.position.set(0, 0.15, -0.52);
    baseTailGroup.rotation.x = -0.5;
    this.torso.add(baseTailGroup);

    parent = baseTailGroup;

    for (let i = 0; i < segCount; i++) {
      const radius = 0.09 * (1 - i * 0.15);
      const segGeo = new THREE.CylinderGeometry(radius * 0.85, radius, segLength, 8);
      segGeo.translate(0, segLength / 2, 0);

      const segMesh = new THREE.Mesh(segGeo, this.matBody);
      this.tailMeshSegments.push(segMesh);

      const pivot = new THREE.Group();
      pivot.add(segMesh);
      parent.add(pivot);

      if (i > 0) {
        pivot.position.set(0, segLength, 0);
      }

      this.tailSegments.push(pivot);
      parent = pivot;
    }
  }

  buildShadowBlob() {
    // Dynamic soft ground shadow under cat
    const shadowGeo = new THREE.PlaneGeometry(1.2, 1.8);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 64;
    shadowCanvas.height = 64;
    const sctx = shadowCanvas.getContext('2d');
    const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
    grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.3)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 64, 64);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false
    });

    this.shadowBlob = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowBlob.rotation.x = -Math.PI / 2;
    this.shadowBlob.position.y = 0.02;
    this.mesh.add(this.shadowBlob);
  }

  /* ========================================================
     CONTROLS & ACTIONS
     ======================================================== */
  moveLeft() {
    if (this.state === 'stumble') return;
    if (this.currentLane > 0) {
      this.currentLane--;
      this.targetX = this.lanePositions[this.currentLane];
      this.bankAngle = 0.45; // Bank to the left
      window.soundManager.playLaneSwitch();
      this.createStepParticles();
    }
  }

  moveRight() {
    if (this.state === 'stumble') return;
    if (this.currentLane < 2) {
      this.currentLane++;
      this.targetX = this.lanePositions[this.currentLane];
      this.bankAngle = -0.45; // Bank to the right
      window.soundManager.playLaneSwitch();
      this.createStepParticles();
    }
  }

  jump() {
    if (this.state === 'stumble') return;
    // Allow jumping from running or canceling slide
    if (this.state === 'running' || this.state === 'sliding') {
      this.state = 'jumping';
      this.jumpVelocity = this.jumpInitialSpeed;
      window.soundManager.playJump();
      if (Math.random() < 0.25) window.soundManager.playMeow(1.1);
      this.createJumpParticles();
    }
  }

  slide() {
    if (this.state === 'stumble') return;
    if (this.y > this.groundY) {
      // Fast dive down from mid-air jump into slide!
      this.jumpVelocity = -22;
    }
    this.state = 'sliding';
    this.stateTimer = 0;
    window.soundManager.playSlide();
  }

  triggerStumble() {
    this.state = 'stumble';
    this.stateTimer = 0;
    window.soundManager.playHit();
    window.soundManager.playMeow(0.8);
  }

  reset() {
    this.currentLane = 1;
    this.targetX = 0;
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.mesh.position.set(0, 0, 0);
    this.state = 'running';
    this.stateTimer = 0;
    this.jumpVelocity = 0;
    this.bankAngle = 0;
    this.visual.scale.set(1, 1, 1);
    this.visual.rotation.set(0, 0, 0);
    this.torso.position.y = 0.65;
  }

  /* ========================================================
     HITBOX FOR SUBWAY-SURFERS STYLE COLLISION DETECTION
     ======================================================== */
  getHitbox() {
    // Returns 3D bounding box for collision checking
    let minY = this.y;
    let maxY = this.y + 1.1;
    let width = 0.85;
    let depth = 1.1;

    if (this.state === 'sliding') {
      // Crouch / slide hitbox is flattened against the floor!
      minY = this.y;
      maxY = this.y + 0.42; // Low enough to slide under coffee tables & hanging towels!
      depth = 1.4;
    }

    return {
      minX: this.x - width / 2,
      maxX: this.x + width / 2,
      minY: minY,
      maxY: maxY,
      minZ: this.z - depth / 2,
      maxZ: this.z + depth / 2,
      isSliding: this.state === 'sliding'
    };
  }

  /* ========================================================
     UPDATE & PROCEDURAL ANIMATIONS
     ======================================================== */
  update(delta, currentSpeed) {
    this.animTime += delta * (currentSpeed / 15);

    // Smooth lane interpolation (smooth lerp with dampening)
    this.x += (this.targetX - this.x) * Math.min(1, delta * 15);
    this.bankAngle += (0 - this.bankAngle) * Math.min(1, delta * 8);

    // Vertical Physics (Jump & Dive-Slide)
    if (this.y > this.groundY || this.jumpVelocity !== 0) {
      this.y += this.jumpVelocity * delta;
      this.jumpVelocity -= this.jumpGravity * delta;

      if (this.y <= this.groundY) {
        this.y = this.groundY;
        this.jumpVelocity = 0;
        if (this.state === 'jumping') {
          this.state = 'running';
        }
        this.createStepParticles(); // landing dust
      }
    }

    // Slide state timer
    if (this.state === 'sliding') {
      this.stateTimer += delta;
      if (this.stateTimer >= this.slideDuration && this.y <= this.groundY) {
        this.state = 'running';
      }
    }

    // Update Mesh Coordinates
    this.mesh.position.x = this.x;
    this.mesh.position.y = this.y;
    this.mesh.position.z = this.z;

    // Shadow blob follows on ground floor and shrinks when high up
    const shadowScale = Math.max(0.2, 1 - (this.y / 3.0) * 0.6);
    this.shadowBlob.scale.set(shadowScale, shadowScale, shadowScale);
    this.shadowBlob.material.opacity = Math.max(0.1, 0.6 - (this.y / 3.0) * 0.4);

    // Animate Body parts based on state
    this.animate(delta, currentSpeed);
  }

  animate(delta, currentSpeed) {
    const t = this.animTime * 14;

    if (this.state === 'running') {
      // Normal Gallop / Trot
      this.visual.scale.set(1, 1, 1);
      this.visual.rotation.z = this.bankAngle;
      this.visual.rotation.x = 0;

      // Vertical body bounce
      const bounce = Math.abs(Math.sin(t)) * 0.1;
      this.torso.position.y = 0.65 + bounce;

      // Head bob
      this.head.rotation.x = Math.sin(t) * 0.08;

      // Four Legs trot gait
      this.legs.fl.rotation.x = Math.sin(t) * 0.8;
      this.legs.br.rotation.x = Math.sin(t) * 0.75;
      this.legs.fr.rotation.x = -Math.sin(t) * 0.8;
      this.legs.bl.rotation.x = -Math.sin(t) * 0.75;

      // Tail swish
      this.tailSegments.forEach((seg, i) => {
        seg.rotation.z = Math.sin(t * 0.8 + i * 0.6) * 0.25;
        seg.rotation.x = -0.3 + Math.cos(t + i * 0.4) * 0.15;
      });

      // Bell jiggle
      this.bellMesh.rotation.z = Math.sin(t * 1.5) * 0.3;

    } else if (this.state === 'jumping') {
      // Leap posture: arch back, stretch paws
      this.visual.scale.set(0.9, 1.15, 1.1);
      this.visual.rotation.z = this.bankAngle * 0.5;

      // Nose tilts up on rise, down on fall
      const tilt = (this.jumpVelocity / this.jumpInitialSpeed) * 0.35;
      this.visual.rotation.x = -tilt;
      this.torso.position.y = 0.65;

      // Front legs stretch forward, back legs trail backward
      this.legs.fl.rotation.x = -0.7;
      this.legs.fr.rotation.x = -0.65;
      this.legs.bl.rotation.x = 0.9;
      this.legs.br.rotation.x = 0.85;

      // Tail straightens back
      this.tailSegments.forEach((seg, i) => {
        seg.rotation.x = -0.6;
        seg.rotation.z = 0;
      });

    } else if (this.state === 'sliding') {
      // Flattened belly slide ("sploot")
      this.visual.scale.set(1.2, 0.45, 1.35);
      this.visual.rotation.z = this.bankAngle * 0.3;
      this.visual.rotation.x = 0.1;
      this.torso.position.y = 0.22;

      // Legs splay out
      this.legs.fl.rotation.x = -1.4;
      this.legs.fr.rotation.x = -1.4;
      this.legs.bl.rotation.x = 1.4;
      this.legs.br.rotation.x = 1.4;

      // Ears pin back
      this.leftEar.rotation.x = -0.8;
      this.rightEar.rotation.x = -0.8;

      // Tail trails flat on the ground
      this.tailSegments.forEach((seg, i) => {
        seg.rotation.x = -0.1;
        seg.rotation.z = Math.sin(this.stateTimer * 20 + i) * 0.2;
      });

    } else if (this.state === 'stumble') {
      // Bonk flinch / tumble
      this.stateTimer += delta;
      this.visual.rotation.x += delta * 10;
      this.visual.rotation.y += delta * 8;
      this.visual.position.y = Math.sin(this.stateTimer * 4) * 0.5;
    }
  }

  /* Dust / Step particles */
  createStepParticles() {
    // Will be invoked by particle system
    if (window.gameInstance && window.gameInstance.spawnDust) {
      window.gameInstance.spawnDust(this.x, 0.05, this.z - 0.2);
    }
  }

  createJumpParticles() {
    if (window.gameInstance && window.gameInstance.spawnDust) {
      window.gameInstance.spawnDust(this.x - 0.2, 0.05, this.z);
      window.gameInstance.spawnDust(this.x + 0.2, 0.05, this.z);
    }
  }
}
