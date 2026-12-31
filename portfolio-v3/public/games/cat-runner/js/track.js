/**
 * Track & Environment Manager
 * Procedural infinite hallway, household decorations, obstacle spawning & collision handling
 */
class TrackManager {
  constructor(scene, obstacleFactory) {
    this.scene = scene;
    this.factory = obstacleFactory;

    this.segmentLength = 36;
    this.numSegments = 6;
    this.laneWidth = 2.2;
    this.lanes = [-this.laneWidth, 0, this.laneWidth];

    this.segments = [];
    this.obstacles = [];
    this.treats = [];
    this.decorations = [];

    this.nextSpawnZ = 0;
    this.time = 0;

    this.initMaterials();
    this.initTrack();
  }

  initMaterials() {
    // Floor: Warm polished oak wood
    this.matFloor = new THREE.MeshStandardMaterial({
      color: 0x9c6644,
      roughness: 0.4,
      metalness: 0.1
    });

    // Floor runner carpet (decorative rugs)
    this.matRug1 = new THREE.MeshLambertMaterial({ color: 0x7b2cbf }); // Persian purple/indigo
    this.matRug2 = new THREE.MeshLambertMaterial({ color: 0x9d0208 }); // Warm crimson red
    this.matRugBorder = new THREE.MeshLambertMaterial({ color: 0xffbe0b });

    // Walls: Cozy warm cream / sage green
    this.matWall = new THREE.MeshStandardMaterial({
      color: 0xe8e4d9,
      roughness: 0.8
    });

    // Baseboard trim
    this.matTrim = new THREE.MeshLambertMaterial({ color: 0xffffff });

    // Wall Art frames
    this.matFrame = new THREE.MeshLambertMaterial({ color: 0x582f0e });
    this.matArt = [
      new THREE.MeshBasicMaterial({ color: 0xff8fa3 }),
      new THREE.MeshBasicMaterial({ color: 0x48cae4 }),
      new THREE.MeshBasicMaterial({ color: 0xffb703 }),
      new THREE.MeshBasicMaterial({ color: 0x52b788 })
    ];

    // Houseplants
    this.matPot = new THREE.MeshLambertMaterial({ color: 0xbc6c25 });
    this.matPlant = new THREE.MeshLambertMaterial({ color: 0x2d6a4f });

    // Window light glow
    this.matWindowGlass = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  }

  initTrack() {
    // Build initial pool of segments
    for (let i = 0; i < this.numSegments; i++) {
      const segZ = -i * this.segmentLength;
      this.createSegment(segZ, i === 0); // First segment is empty safe starting area
    }
  }

  /* ========================================================
     TRACK SEGMENT CREATION
     ======================================================== */
  createSegment(zPos, isSafeStartingArea = false) {
    const segment = new THREE.Group();
    segment.position.z = zPos;
    segment.zPos = zPos;
    segment.obstacles = [];
    segment.treats = [];

    const segL = this.segmentLength;
    const trackWidth = 8.6;
    const wallHeight = 5.0;

    // 1. Hardwood Floor
    const floorGeo = new THREE.PlaneGeometry(trackWidth, segL);
    floorGeo.rotateX(-Math.PI / 2);
    const floor = new THREE.Mesh(floorGeo, this.matFloor);
    floor.receiveShadow = true;
    segment.add(floor);

    // Decorative Carpet Runner on random segments
    if (Math.random() < 0.6) {
      const rugGeo = new THREE.PlaneGeometry(2.4, segL * 0.7);
      rugGeo.rotateX(-Math.PI / 2);
      const rugMat = Math.random() < 0.5 ? this.matRug1 : this.matRug2;
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.01, 0);
      rug.receiveShadow = true;
      segment.add(rug);
    }

    // 2. Left Wall & Right Wall
    const wallGeo = new THREE.PlaneGeometry(segL, wallHeight);

    // Left Wall
    const lWall = new THREE.Mesh(wallGeo, this.matWall);
    lWall.rotation.y = Math.PI / 2;
    lWall.position.set(-trackWidth / 2, wallHeight / 2, 0);
    segment.add(lWall);

    // Right Wall
    const rWall = new THREE.Mesh(wallGeo, this.matWall);
    rWall.rotation.y = -Math.PI / 2;
    rWall.position.set(trackWidth / 2, wallHeight / 2, 0);
    segment.add(rWall);

    // Baseboards
    const trimGeo = new THREE.BoxGeometry(0.12, 0.28, segL);
    const lTrim = new THREE.Mesh(trimGeo, this.matTrim);
    lTrim.position.set(-trackWidth / 2 + 0.06, 0.14, 0);
    segment.add(lTrim);

    const rTrim = new THREE.Mesh(trimGeo, this.matTrim);
    rTrim.position.set(trackWidth / 2 - 0.06, 0.14, 0);
    segment.add(rTrim);

    // 3. Wall Art & Windows
    this.addWallDecorations(segment, trackWidth, wallHeight, segL);

    // 4. Houseplants on the sides (off-track)
    this.addHouseplants(segment, trackWidth, segL);

    this.scene.add(segment);
    this.segments.push(segment);

    // 5. Populate Obstacles & Treats (skip safe starting area)
    if (!isSafeStartingArea) {
      this.populateObstaclesAndTreats(segment, zPos);
    }
  }

  addWallDecorations(segment, trackWidth, wallHeight, segL) {
    // Add 2-3 pictures or arched windows on each wall
    const zOffsets = [-segL * 0.3, segL * 0.1, segL * 0.35];

    zOffsets.forEach(zOff => {
      // Left Wall item (Window or Picture)
      if (Math.random() < 0.4) {
        // Arched Window with cozy sunlight
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.2), this.matWindowGlass);
        win.rotation.y = Math.PI / 2;
        win.position.set(-trackWidth / 2 + 0.02, 2.4, zOff);
        segment.add(win);
      } else {
        // Picture Frame with cute art
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.9), this.matFrame);
        frame.position.set(-trackWidth / 2 + 0.04, 2.2, zOff);
        segment.add(frame);

        const art = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), this.matArt[Math.floor(Math.random() * this.matArt.length)]);
        art.rotation.y = Math.PI / 2;
        art.position.set(-trackWidth / 2 + 0.08, 2.2, zOff);
        segment.add(art);
      }

      // Right Wall item
      if (Math.random() < 0.4) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.2), this.matWindowGlass);
        win.rotation.y = -Math.PI / 2;
        win.position.set(trackWidth / 2 - 0.02, 2.4, -zOff);
        segment.add(win);
      } else {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.9), this.matFrame);
        frame.position.set(trackWidth / 2 - 0.04, 2.2, -zOff);
        segment.add(frame);

        const art = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), this.matArt[Math.floor(Math.random() * this.matArt.length)]);
        art.rotation.y = -Math.PI / 2;
        art.position.set(trackWidth / 2 - 0.08, 2.2, -zOff);
        segment.add(art);
      }
    });
  }

  addHouseplants(segment, trackWidth, segL) {
    const plantZ = [-segL * 0.25, segL * 0.25];
    plantZ.forEach(pz => {
      // Left side plant
      const lPot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 8), this.matPot);
      lPot.position.set(-trackWidth / 2 + 0.5, 0.25, pz);
      const lFoliage = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), this.matPlant);
      lFoliage.position.set(-trackWidth / 2 + 0.5, 0.75, pz);
      segment.add(lPot);
      segment.add(lFoliage);

      // Right side plant
      const rPot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 8), this.matPot);
      rPot.position.set(trackWidth / 2 - 0.5, 0.25, -pz);
      const rFoliage = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), this.matPlant);
      rFoliage.position.set(trackWidth / 2 - 0.5, 0.75, -pz);
      segment.add(rPot);
      segment.add(rFoliage);
    });
  }

  /* ========================================================
     OBSTACLES & TREAT PATTERNS
     ======================================================== */
  populateObstaclesAndTreats(segment, baseZ) {
    // Generate 2 obstacle encounters per 36-unit segment
    const spawnOffsets = [-8, 8];

    spawnOffsets.forEach(localZ => {
      const worldZ = baseZ + localZ;

      // Choose a pattern that is ALWAYS fair and fun!
      const patternType = Math.floor(Math.random() * 5);

      if (patternType === 0) {
        // PATTERN A: Jump Challenge
        // Ground obstacle on 1 or 2 lanes with an arc of treats over it!
        const targetLane = Math.floor(Math.random() * 3);
        const obs = this.spawnRandomGroundObstacle();
        obs.position.set(this.lanes[targetLane], 0, worldZ);
        this.addObstacle(obs, segment);

        // Spawn arc of 3-4 treats over obstacle to reward jumping!
        this.spawnTreatArc(this.lanes[targetLane], worldZ, segment);

        // Spawn straight line of treats in an open lane
        const openLane = (targetLane + 1) % 3;
        this.spawnTreatLine(this.lanes[openLane], worldZ - 3, 3, segment);

      } else if (patternType === 1) {
        // PATTERN B: Slide Challenge
        // Overhead obstacle (Coffee table or Laundry rack) that must be slid under!
        const targetLane = Math.floor(Math.random() * 3);
        const obs = this.spawnRandomOverheadObstacle();
        obs.position.set(this.lanes[targetLane], 0, worldZ);
        this.addObstacle(obs, segment);

        // Place treats directly under the table to entice sliding!
        this.spawnTreatsUnder(this.lanes[targetLane], worldZ, segment);

      } else if (patternType === 2) {
        // PATTERN C: Tall Blocker + Ground Obstacle
        // Blocker in one lane (Cat Tower), Ground in another (Roomba), Third lane is safe!
        const blockerLane = Math.floor(Math.random() * 3);
        let groundLane = (blockerLane + 1) % 3;
        const safeLane = (blockerLane + 2) % 3;

        const blocker = this.spawnRandomBlockerObstacle();
        blocker.position.set(this.lanes[blockerLane], 0, worldZ);
        this.addObstacle(blocker, segment);

        const ground = this.spawnRandomGroundObstacle();
        ground.position.set(this.lanes[groundLane], 0, worldZ + 2);
        this.addObstacle(ground, segment);

        // Rewarding line of treats down the safe lane
        this.spawnTreatLine(this.lanes[safeLane], worldZ - 4, 4, segment);

      } else if (patternType === 3) {
        // PATTERN D: Two Jumpables + Open Middle Lane
        // Left & Right have ground obstacles, Middle is wide open with treats
        const obs1 = this.spawnRandomGroundObstacle();
        obs1.position.set(this.lanes[0], 0, worldZ);
        this.addObstacle(obs1, segment);

        const obs2 = this.spawnRandomGroundObstacle();
        obs2.position.set(this.lanes[2], 0, worldZ);
        this.addObstacle(obs2, segment);

        this.spawnTreatLine(this.lanes[1], worldZ - 4, 4, segment);

      } else {
        // PATTERN E: Treat Feast!
        // Gentle single obstacle + zigzag or double line of treats
        const obs = this.spawnRandomGroundObstacle();
        const obsLane = Math.random() < 0.5 ? 0 : 2;
        obs.position.set(this.lanes[obsLane], 0, worldZ);
        this.addObstacle(obs, segment);

        this.spawnTreatLine(this.lanes[1], worldZ - 5, 5, segment);
      }
    });
  }

  spawnRandomGroundObstacle() {
    const roll = Math.random();
    if (roll < 0.3) return this.factory.createRoomba();
    if (roll < 0.6) return this.factory.createCardboardBox();
    if (roll < 0.8) return this.factory.createBookStack();
    return this.factory.createDogBowls();
  }

  spawnRandomOverheadObstacle() {
    const roll = Math.random();
    if (roll < 0.45) return this.factory.createCoffeeTable();
    if (roll < 0.75) return this.factory.createStepStool();
    return this.factory.createLaundryRack();
  }

  spawnRandomBlockerObstacle() {
    return Math.random() < 0.6 ? this.factory.createCatTower() : this.factory.createFloorLamp();
  }

  addObstacle(obs, segment) {
    this.scene.add(obs);
    this.obstacles.push(obs);
    segment.obstacles.push(obs);
  }

  /* Treat Spawning Helpers */
  spawnTreatLine(laneX, startZ, count, segment) {
    for (let i = 0; i < count; i++) {
      const treat = this.factory.createCatTreat();
      const z = startZ + i * 2.2;
      treat.baseY = 0.5;
      treat.position.set(laneX, treat.baseY, z);
      this.scene.add(treat);
      this.treats.push(treat);
      segment.treats.push(treat);
    }
  }

  spawnTreatArc(laneX, centerZ, segment) {
    // 3 treats forming a parabola over obstacle
    const count = 3;
    const offsets = [-2.0, 0, 2.0];
    const heights = [0.8, 1.8, 0.8];

    for (let i = 0; i < count; i++) {
      const treat = this.factory.createCatTreat();
      treat.baseY = heights[i];
      treat.position.set(laneX, treat.baseY, centerZ + offsets[i]);
      this.scene.add(treat);
      this.treats.push(treat);
      segment.treats.push(treat);
    }
  }

  spawnTreatsUnder(laneX, centerZ, segment) {
    // 2 treats low to the ground for sliding under
    [-1.2, 1.2].forEach(off => {
      const treat = this.factory.createCatTreat();
      treat.baseY = 0.28;
      treat.position.set(laneX, treat.baseY, centerZ + off);
      this.scene.add(treat);
      this.treats.push(treat);
      segment.treats.push(treat);
    });
  }

  /* ========================================================
     TRACK RECYCLING (ENDLESS LOOP)
     ======================================================== */
  update(catZ, delta) {
    this.time += delta;

    // Update active obstacles (e.g. spinning roomba)
    this.obstacles.forEach(obs => {
      if (obs.update) obs.update(delta, this.time);
    });

    // Update active treats (spinning and bobbing)
    this.treats.forEach((treat, idx) => {
      if (!treat.collected && treat.update) {
        treat.update(delta, this.time, idx * 0.4);
      }
    });

    // Check if oldest segment is far behind the cat
    const oldestSeg = this.segments[0];
    if (oldestSeg && oldestSeg.zPos > catZ + this.segmentLength * 1.5) {
      // Remove oldest segment's obstacles and treats
      oldestSeg.obstacles.forEach(obs => {
        this.scene.remove(obs);
        const idx = this.obstacles.indexOf(obs);
        if (idx !== -1) this.obstacles.splice(idx, 1);
      });
      oldestSeg.treats.forEach(tr => {
        this.scene.remove(tr);
        const idx = this.treats.indexOf(tr);
        if (idx !== -1) this.treats.splice(idx, 1);
      });

      // Move segment to front of the track
      const frontZ = this.segments[this.segments.length - 1].zPos - this.segmentLength;
      oldestSeg.position.z = frontZ;
      oldestSeg.zPos = frontZ;
      oldestSeg.obstacles = [];
      oldestSeg.treats = [];

      // Re-populate with fresh obstacles & treats
      this.populateObstaclesAndTreats(oldestSeg, frontZ);

      // Rotate array
      this.segments.shift();
      this.segments.push(oldestSeg);
    }
  }

  /* ========================================================
     COLLISION CHECKING (SUBWAY SURFERS STYLE)
     ======================================================== */
  checkCollisions(cat, onTreatCollected, onObstacleHit) {
    const catBox = cat.getHitbox();
    const catCenterZ = cat.z;

    // 1. Check Treats Collection
    for (let i = 0; i < this.treats.length; i++) {
      const treat = this.treats[i];
      if (treat.collected) continue;

      // Distance check
      const dx = treat.position.x - cat.x;
      const dy = treat.position.y - cat.y;
      const dz = treat.position.z - cat.z;
      const distSq = dx * dx + dy * dy + dz * dz;

      // Generous collection radius so mobile play feels rewarding!
      if (distSq < 1.4 * 1.4) {
        treat.collected = true;
        this.scene.remove(treat);
        onTreatCollected(treat.position.x, treat.position.y, treat.position.z);
      }
    }

    // 2. Check Obstacles Collision
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      const hb = obs.hitbox;
      if (!hb) continue;

      const obsX = obs.position.x;
      const obsY = obs.position.y;
      const obsZ = obs.position.z;

      // Check Z overlap first (most common cull)
      const zHalf = hb.depth / 2;
      const obsMinZ = obsZ - zHalf;
      const obsMaxZ = obsZ + zHalf;

      if (catBox.maxZ < obsMinZ || catBox.minZ > obsMaxZ) {
        continue; // No Z overlap
      }

      // Check X overlap
      const xHalf = hb.width / 2;
      const obsMinX = obsX - xHalf;
      const obsMaxX = obsX + xHalf;

      if (catBox.maxX < obsMinX || catBox.minX > obsMaxX) {
        continue; // In a different lane!
      }

      // Check Y overlap / Obstacle clearance logic
      if (hb.canJump) {
        // Ground obstacle: if cat bottom is higher than obstacle top, safe leap!
        if (catBox.minY > hb.height * 0.85) {
          continue; // Cleared with jump!
        }
      }

      if (hb.canSlideUnder) {
        // High/Overhead obstacle: if cat is sliding, safe slide!
        if (catBox.isSliding) {
          continue; // Slid safely underneath!
        }
      }

      // If we reached here, cat collided with the obstacle!
      onObstacleHit(obs);
      return true;
    }

    return false;
  }

  reset() {
    // Clear all existing obstacles & treats
    this.obstacles.forEach(obs => this.scene.remove(obs));
    this.treats.forEach(tr => this.scene.remove(tr));
    this.segments.forEach(seg => this.scene.remove(seg));

    this.obstacles = [];
    this.treats = [];
    this.segments = [];

    // Rebuild track
    this.initTrack();
  }
}
