/**
 * Household Obstacles & Cat Treat Collectibles
 * Complete procedural 3D models with bounding boxes for collision checking
 */
class ObstacleFactory {
  constructor() {
    // Shared materials for efficiency
    this.initMaterials();
  }

  initMaterials() {
    // Obstacle Materials
    this.matRoombaBody = new THREE.MeshStandardMaterial({ color: 0x242428, roughness: 0.3, metalness: 0.4 });
    this.matRoombaBumper = new THREE.MeshLambertMaterial({ color: 0x111114 });
    this.matRoombaLight = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    this.matRoombaWarning = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

    this.matCardboard = new THREE.MeshLambertMaterial({ color: 0xba8d5b });
    this.matCardboardDark = new THREE.MeshLambertMaterial({ color: 0x966838 });
    this.matTape = new THREE.MeshLambertMaterial({ color: 0x4a3b2c });

    this.matWood = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.6 });
    this.matWoodDark = new THREE.MeshStandardMaterial({ color: 0x5e3012, roughness: 0.7 });
    this.matWoodWhite = new THREE.MeshStandardMaterial({ color: 0xede0d4, roughness: 0.5 });

    this.matBookRed = new THREE.MeshLambertMaterial({ color: 0xd90429 });
    this.matBookBlue = new THREE.MeshLambertMaterial({ color: 0x0077b6 });
    this.matBookGold = new THREE.MeshLambertMaterial({ color: 0xffb703 });
    this.matBookPages = new THREE.MeshLambertMaterial({ color: 0xfffae0 });

    this.matMetal = new THREE.MeshStandardMaterial({ color: 0xd3d3d3, metalness: 0.8, roughness: 0.2 });
    this.matWater = new THREE.MeshLambertMaterial({ color: 0x48cae4, transparent: true, opacity: 0.85 });
    this.matKibble = new THREE.MeshLambertMaterial({ color: 0x7f4f24 });

    this.matFabricPink = new THREE.MeshLambertMaterial({ color: 0xff006e });
    this.matFabricYellow = new THREE.MeshLambertMaterial({ color: 0xffbe0b });
    this.matFabricCyan = new THREE.MeshLambertMaterial({ color: 0x00b4d8 });

    this.matSisal = new THREE.MeshLambertMaterial({ color: 0xd4a373 });
    this.matPlush = new THREE.MeshLambertMaterial({ color: 0xe9d8a6 });

    // Golden Cat Treat Materials (Coins)
    this.matTreatGold = new THREE.MeshStandardMaterial({
      color: 0xffb703,
      emissive: 0xff8800,
      emissiveIntensity: 0.45,
      metalness: 0.6,
      roughness: 0.25
    });

    this.matTreatSparkle = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9
    });
  }

  /* ========================================================
     1. ROOMBA ROBOT VACUUM (Ground / Jumpable)
     ======================================================== */
  createRoomba() {
    const group = new THREE.Group();
    group.obstacleType = 'ground'; // Jumpable!

    // Disc Body
    const discGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.22, 24);
    const disc = new THREE.Mesh(discGeo, this.matRoombaBody);
    disc.position.y = 0.11;
    disc.castShadow = true;
    group.add(disc);

    // Front Bumper Ring
    const bumperGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.16, 24, 1, false, 0, Math.PI);
    bumperGeo.rotateY(Math.PI / 2);
    const bumper = new THREE.Mesh(bumperGeo, this.matRoombaBumper);
    bumper.position.y = 0.11;
    group.add(bumper);

    // Center Top Turret / Sensor
    const turretGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.12, 16);
    const turret = new THREE.Mesh(turretGeo, this.matRoombaBumper);
    turret.position.set(0, 0.24, 0.1);
    group.add(turret);

    // Cyan Glowing Status Ring
    const ringGeo = new THREE.TorusGeometry(0.14, 0.02, 6, 16);
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, this.matRoombaLight);
    ring.position.set(0, 0.3, 0.1);
    group.add(ring);

    // Hitbox dimensions
    group.hitbox = {
      width: 1.4,
      height: 0.45, // Low enough that a cat jump clears it easily!
      depth: 1.4,
      canJump: true,
      canSlideUnder: false
    };

    // Moving component
    group.update = (delta, time) => {
      // Subtle gentle side-to-side wiggle
      disc.rotation.y += delta * 2;
    };

    return group;
  }

  /* ========================================================
     2. CARDBOARD DELIVERY BOX (Ground / Jumpable)
     ======================================================== */
  createCardboardBox() {
    const group = new THREE.Group();
    group.obstacleType = 'ground';

    const boxGeo = new THREE.BoxGeometry(1.2, 0.7, 0.9);
    const box = new THREE.Mesh(boxGeo, this.matCardboard);
    box.position.y = 0.35;
    box.castShadow = true;
    group.add(box);

    // Packing tape across center
    const tapeGeo = new THREE.BoxGeometry(0.15, 0.71, 0.91);
    const tape = new THREE.Mesh(tapeGeo, this.matTape);
    tape.position.y = 0.35;
    group.add(tape);

    // Top open flap
    const flapGeo = new THREE.BoxGeometry(0.55, 0.04, 0.9);
    const flap = new THREE.Mesh(flapGeo, this.matCardboardDark);
    flap.position.set(0.3, 0.75, 0);
    flap.rotation.z = -0.35;
    group.add(flap);

    group.hitbox = {
      width: 1.25,
      height: 0.75,
      depth: 0.95,
      canJump: true,
      canSlideUnder: false
    };

    return group;
  }

  /* ========================================================
     3. STACK OF BOOKS & SLIPPER (Ground / Jumpable)
     ======================================================== */
  createBookStack() {
    const group = new THREE.Group();
    group.obstacleType = 'ground';

    // 3 Stumbled books
    const b1Geo = new THREE.BoxGeometry(1.1, 0.16, 0.85);
    const b1 = new THREE.Mesh(b1Geo, this.matBookRed);
    b1.position.y = 0.08;
    b1.castShadow = true;
    group.add(b1);

    const b2Geo = new THREE.BoxGeometry(0.95, 0.14, 0.75);
    const b2 = new THREE.Mesh(b2Geo, this.matBookBlue);
    b2.position.set(0.04, 0.23, 0.02);
    b2.rotation.y = 0.15;
    b2.castShadow = true;
    group.add(b2);

    const b3Geo = new THREE.BoxGeometry(0.85, 0.12, 0.7);
    const b3 = new THREE.Mesh(b3Geo, this.matBookGold);
    b3.position.set(-0.03, 0.36, -0.01);
    b3.rotation.y = -0.2;
    b3.castShadow = true;
    group.add(b3);

    // Fluffy cozy slipper beside books
    const slipperGeo = new THREE.SphereGeometry(0.2, 8, 8);
    slipperGeo.scale(0.8, 0.5, 1.4);
    const slipper = new THREE.Mesh(slipperGeo, this.matFabricPink);
    slipper.position.set(0.48, 0.1, 0.2);
    slipper.rotation.y = 0.4;
    group.add(slipper);

    group.hitbox = {
      width: 1.3,
      height: 0.46,
      depth: 0.9,
      canJump: true,
      canSlideUnder: false
    };

    return group;
  }

  /* ========================================================
     4. DOG BOWL SET (Ground / Jumpable)
     ======================================================== */
  createDogBowls() {
    const group = new THREE.Group();
    group.obstacleType = 'ground';

    // Tray stand
    const trayGeo = new THREE.BoxGeometry(1.1, 0.06, 0.55);
    const tray = new THREE.Mesh(trayGeo, this.matWoodDark);
    tray.position.y = 0.03;
    tray.castShadow = true;
    group.add(tray);

    // Left Bowl (Water)
    const bowlGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.2, 16);
    const bWater = new THREE.Mesh(bowlGeo, this.matMetal);
    bWater.position.set(-0.28, 0.12, 0);
    group.add(bWater);

    const waterGeo = new THREE.CircleGeometry(0.2, 14);
    waterGeo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(waterGeo, this.matWater);
    water.position.set(-0.28, 0.2, 0);
    group.add(water);

    // Right Bowl (Kibble)
    const bFood = new THREE.Mesh(bowlGeo, this.matMetal);
    bFood.position.set(0.28, 0.12, 0);
    group.add(bFood);

    const kibbleGeo = new THREE.SphereGeometry(0.19, 8, 6);
    kibbleGeo.scale(1, 0.4, 1);
    const kibble = new THREE.Mesh(kibbleGeo, this.matKibble);
    kibble.position.set(0.28, 0.18, 0);
    group.add(kibble);

    group.hitbox = {
      width: 1.2,
      height: 0.35,
      depth: 0.6,
      canJump: true,
      canSlideUnder: false
    };

    return group;
  }

  /* ========================================================
     5. LOW COFFEE TABLE (Overhead / Slideable Under!)
     ======================================================== */
  createCoffeeTable() {
    const group = new THREE.Group();
    group.obstacleType = 'overhead'; // MUST SLIDE UNDER OR CHANGE LANE

    const tableWidth = 1.8;
    const tableDepth = 0.9;
    const tableHeight = 1.2;
    const clearance = 0.8; // Cat sliding height is 0.45, so slides right under!

    // Tabletop
    const topGeo = new THREE.BoxGeometry(tableWidth, 0.14, tableDepth);
    const top = new THREE.Mesh(topGeo, this.matWood);
    top.position.y = tableHeight - 0.07;
    top.castShadow = true;
    group.add(top);

    // 4 Corner Legs
    const legGeo = new THREE.CylinderGeometry(0.05, 0.05, tableHeight - 0.14, 8);
    legGeo.translate(0, (tableHeight - 0.14) / 2, 0);

    const legPositions = [
      [-tableWidth / 2 + 0.1, -tableDepth / 2 + 0.1],
      [tableWidth / 2 - 0.1, -tableDepth / 2 + 0.1],
      [-tableWidth / 2 + 0.1, tableDepth / 2 - 0.1],
      [tableWidth / 2 - 0.1, tableDepth / 2 - 0.1],
    ];

    legPositions.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, this.matWoodDark);
      leg.position.set(lx, 0, lz);
      leg.castShadow = true;
      group.add(leg);
    });

    // Cozy potted plant or mug on tabletop
    const mugGeo = new THREE.CylinderGeometry(0.1, 0.08, 0.18, 8);
    const mug = new THREE.Mesh(mugGeo, this.matWoodWhite);
    mug.position.set(0.2, tableHeight + 0.09, 0);
    group.add(mug);

    // Hitbox specifically flags clearance height
    group.hitbox = {
      width: tableWidth,
      height: tableHeight + 0.25,
      depth: tableDepth,
      canJump: false, // Too tall to jump over!
      canSlideUnder: true, // Sliding safely clears!
      clearanceUnder: clearance
    };

    return group;
  }

  /* ========================================================
     6. STEP STOOL / CHAIR (Overhead / Slideable Under!)
     ======================================================== */
  createStepStool() {
    const group = new THREE.Group();
    group.obstacleType = 'overhead';

    const stoolWidth = 1.4;
    const stoolHeight = 1.15;
    const clearance = 0.78;

    // Seat
    const seatGeo = new THREE.BoxGeometry(stoolWidth, 0.1, 0.8);
    const seat = new THREE.Mesh(seatGeo, this.matWoodWhite);
    seat.position.y = stoolHeight - 0.05;
    seat.castShadow = true;
    group.add(seat);

    // Arch legs
    const legGeo = new THREE.CylinderGeometry(0.04, 0.04, stoolHeight - 0.1, 8);
    legGeo.translate(0, (stoolHeight - 0.1) / 2, 0);

    [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(legGeo, this.matWood);
      leg.position.set(x, 0, z);
      group.add(leg);
    });

    group.hitbox = {
      width: stoolWidth,
      height: stoolHeight + 0.2,
      depth: 0.85,
      canJump: false,
      canSlideUnder: true,
      clearanceUnder: clearance
    };

    return group;
  }

  /* ========================================================
     7. HANGING LAUNDRY RACK (Overhead / Slideable Under!)
     ======================================================== */
  createLaundryRack() {
    const group = new THREE.Group();
    group.obstacleType = 'overhead';

    const rackWidth = 2.0;
    const rackHeight = 1.45;
    const clearance = 0.72; // Towels hang down to 0.72 above floor

    // Top horizontal bar
    const barGeo = new THREE.CylinderGeometry(0.04, 0.04, rackWidth, 8);
    barGeo.rotateZ(Math.PI / 2);
    const bar = new THREE.Mesh(barGeo, this.matMetal);
    bar.position.y = rackHeight;
    group.add(bar);

    // Side support poles
    const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, rackHeight, 8);
    poleGeo.translate(0, rackHeight / 2, 0);

    const leftPole = new THREE.Mesh(poleGeo, this.matMetal);
    leftPole.position.x = -rackWidth / 2;
    group.add(leftPole);

    const rightPole = new THREE.Mesh(poleGeo, this.matMetal);
    rightPole.position.x = rackWidth / 2;
    group.add(rightPole);

    // Hanging striped towels
    const towel1Geo = new THREE.BoxGeometry(0.6, 0.65, 0.05);
    const towel1 = new THREE.Mesh(towel1Geo, this.matFabricCyan);
    towel1.position.set(-0.4, rackHeight - 0.33, 0);
    group.add(towel1);

    const towel2Geo = new THREE.BoxGeometry(0.55, 0.65, 0.05);
    const towel2 = new THREE.Mesh(towel2Geo, this.matFabricYellow);
    towel2.position.set(0.35, rackHeight - 0.33, 0);
    group.add(towel2);

    group.hitbox = {
      width: rackWidth,
      height: rackHeight + 0.2,
      depth: 0.5,
      canJump: false,
      canSlideUnder: true,
      clearanceUnder: clearance
    };

    return group;
  }

  /* ========================================================
     8. TALL CAT SCRATCHING TOWER (Full-Lane Blocker - MUST DODGE)
     ======================================================== */
  createCatTower() {
    const group = new THREE.Group();
    group.obstacleType = 'blocker'; // CANNOT JUMP OR SLIDE - MUST DODGE LANE!

    // Base pedestal
    const baseGeo = new THREE.BoxGeometry(1.6, 0.16, 1.4);
    const base = new THREE.Mesh(baseGeo, this.matPlush);
    base.position.y = 0.08;
    base.castShadow = true;
    group.add(base);

    // Tall Sisal Post
    const postGeo = new THREE.CylinderGeometry(0.18, 0.18, 2.8, 12);
    postGeo.translate(0, 1.4, 0);
    const post = new THREE.Mesh(postGeo, this.matSisal);
    post.castShadow = true;
    group.add(post);

    // Mid-level Perch Platform
    const perch1Geo = new THREE.CylinderGeometry(0.55, 0.55, 0.1, 12);
    const perch1 = new THREE.Mesh(perch1Geo, this.matPlush);
    perch1.position.set(0.2, 1.3, 0);
    group.add(perch1);

    // Top Perch Platform with rim
    const perch2Geo = new THREE.CylinderGeometry(0.65, 0.65, 0.12, 12);
    const perch2 = new THREE.Mesh(perch2Geo, this.matPlush);
    perch2.position.set(0, 2.8, 0);
    group.add(perch2);

    // Dangling fuzzy toy ball
    const dangleGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const dangle = new THREE.Mesh(dangleGeo, this.matFabricPink);
    dangle.position.set(-0.35, 2.3, 0);
    group.add(dangle);

    group.hitbox = {
      width: 1.6,
      height: 3.2,
      depth: 1.4,
      canJump: false,
      canSlideUnder: false
    };

    return group;
  }

  /* ========================================================
     9. TALL FLOOR LAMP (Full-Lane Blocker - MUST DODGE)
     ======================================================== */
  createFloorLamp() {
    const group = new THREE.Group();
    group.obstacleType = 'blocker';

    // Weighted brass base
    const baseGeo = new THREE.CylinderGeometry(0.55, 0.6, 0.1, 16);
    const base = new THREE.Mesh(baseGeo, this.matMetal);
    base.position.y = 0.05;
    base.castShadow = true;
    group.add(base);

    // Tall pole
    const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.7, 8);
    poleGeo.translate(0, 1.35, 0);
    const pole = new THREE.Mesh(poleGeo, this.matMetal);
    pole.castShadow = true;
    group.add(pole);

    // Lampshade cone
    const shadeGeo = new THREE.CylinderGeometry(0.3, 0.55, 0.6, 16, 1, true);
    const shade = new THREE.Mesh(shadeGeo, this.matFabricYellow);
    shade.position.y = 2.45;
    group.add(shade);

    group.hitbox = {
      width: 1.2,
      height: 3.0,
      depth: 1.2,
      canJump: false,
      canSlideUnder: false
    };

    return group;
  }

  /* ========================================================
     10. CAT TREAT COLLECTIBLE (Gold Fish / Paw Coin)
     ======================================================== */
  createCatTreat() {
    const group = new THREE.Group();
    group.isTreat = true;
    group.collected = false;

    // Stylized fish treat shape
    const fishBodyGeo = new THREE.SphereGeometry(0.24, 10, 8);
    fishBodyGeo.scale(1.3, 0.7, 0.4);

    const fishBody = new THREE.Mesh(fishBodyGeo, this.matTreatGold);
    fishBody.castShadow = false;
    group.add(fishBody);

    // Fish tail fin
    const tailGeo = new THREE.ConeGeometry(0.18, 0.22, 3);
    tailGeo.rotateZ(Math.PI / 2);
    tailGeo.scale(0.8, 1.2, 0.3);
    const tailFin = new THREE.Mesh(tailGeo, this.matTreatGold);
    tailFin.position.set(-0.32, 0, 0);
    group.add(tailFin);

    // Eye dot
    const eyeGeo = new THREE.SphereGeometry(0.035, 6, 6);
    const eye = new THREE.Mesh(eyeGeo, this.matTreatSparkle);
    eye.position.set(0.18, 0.05, 0.09);
    group.add(eye);

    // Golden halo point light (reused/shared or low radius)
    group.hitbox = {
      radius: 0.55
    };

    // Update spin and bob
    group.update = (delta, time, seed = 0) => {
      group.rotation.y += delta * 3.5;
      group.position.y = group.baseY + Math.sin(time * 5 + seed) * 0.12;
    };

    return group;
  }
}
