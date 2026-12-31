/**
 * Rolling Ball of Yarn (The Goal Target ahead of the Cat)
 * Bounces, rolls, and leaves a whimsical thread ribbon trail
 */
class YarnBall {
  constructor(scene) {
    this.scene = scene;
    this.mesh = new THREE.Group();
    this.scene.add(this.mesh);

    this.radius = 0.45;
    this.distanceAhead = 12; // Units ahead of cat
    this.x = 0;
    this.targetX = 0;
    this.y = this.radius;
    this.z = -this.distanceAhead;

    this.laneWidth = 2.2;
    this.time = 0;
    this.laneSwitchTimer = 0;

    this.buildYarn();
    this.buildTrail();
  }

  buildYarn() {
    // Stylized magenta/pink wool yarn ball
    const yarnGeo = new THREE.SphereGeometry(this.radius, 18, 18);
    this.yarnMat = new THREE.MeshLambertMaterial({
      color: 0xff007f, // Hot vibrant pink/magenta
      emissive: 0x4a0026,
      emissiveIntensity: 0.3
    });

    this.ballMesh = new THREE.Mesh(yarnGeo, this.yarnMat);
    this.ballMesh.castShadow = true;
    this.mesh.add(this.ballMesh);

    // Wool wraps / winding bands
    const ringMat = new THREE.MeshLambertMaterial({ color: 0xff54a4 });
    for (let i = 0; i < 4; i++) {
      const ringGeo = new THREE.TorusGeometry(this.radius * 0.98, 0.035, 6, 24);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.random() * Math.PI;
      ring.rotation.y = Math.random() * Math.PI;
      this.ballMesh.add(ring);
    }

    // Little loose thread knot on top
    const knotGeo = new THREE.TorusGeometry(0.08, 0.02, 6, 12);
    const knot = new THREE.Mesh(knotGeo, ringMat);
    knot.position.set(0, this.radius * 0.9, 0);
    this.ballMesh.add(knot);

    // Subtle soft light emanating from the yarn
    this.glowLight = new THREE.PointLight(0xff007f, 0.8, 6);
    this.mesh.add(this.glowLight);
  }

  buildTrail() {
    // Trailing loose yarn thread (Line with 20 points)
    this.trailPointsCount = 24;
    this.trailPositions = new Float32Array(this.trailPointsCount * 3);

    for (let i = 0; i < this.trailPointsCount; i++) {
      this.trailPositions[i * 3] = 0;
      this.trailPositions[i * 3 + 1] = 0.1;
      this.trailPositions[i * 3 + 2] = -this.distanceAhead + (i / this.trailPointsCount) * 6;
    }

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));

    const trailMat = new THREE.LineBasicMaterial({
      color: 0xff409a,
      linewidth: 3,
      transparent: true,
      opacity: 0.75
    });

    this.trailLine = new THREE.Line(trailGeo, trailMat);
    this.scene.add(this.trailLine);

    this.history = [];
  }

  reset() {
    this.x = 0;
    this.targetX = 0;
    this.z = -this.distanceAhead;
    this.time = 0;
    this.laneSwitchTimer = 0;
    this.history = [];
    this.mesh.position.set(0, this.radius, this.z);
  }

  update(delta, catZ, currentSpeed, catLane) {
    this.time += delta;
    this.laneSwitchTimer += delta;

    // Periodically switch lanes to playfully tempt the player
    if (this.laneSwitchTimer > 2.8) {
      this.laneSwitchTimer = 0;
      // Either match cat lane or tease next lane
      const options = [-this.laneWidth, 0, this.laneWidth];
      this.targetX = options[Math.floor(Math.random() * options.length)];
    }

    // Smooth lane glide
    this.x += (this.targetX - this.x) * Math.min(1, delta * 3.5);

    // Roll rotation around horizontal axis
    this.ballMesh.rotation.x -= (currentSpeed / this.radius) * delta;
    this.ballMesh.rotation.z += delta * 1.5;

    // Playful bouncing
    const bounceHeight = Math.abs(Math.sin(this.time * 7)) * 0.35;
    this.y = this.radius + bounceHeight;

    // Maintain position ahead of cat
    this.z = catZ - this.distanceAhead;

    this.mesh.position.set(this.x, this.y, this.z);

    // Update ribbon trail history
    this.history.unshift({ x: this.x, y: Math.max(0.08, this.y * 0.4), z: this.z });
    if (this.history.length > this.trailPointsCount) {
      this.history.pop();
    }

    // Update line buffer
    const posAttr = this.trailLine.geometry.attributes.position;
    for (let i = 0; i < this.trailPointsCount; i++) {
      if (this.history[i]) {
        // Add subtle sine wobble to thread
        const wobble = Math.sin(this.time * 10 + i * 0.4) * 0.08;
        posAttr.setXYZ(
          i,
          this.history[i].x + wobble,
          Math.max(0.04, this.history[i].y - (i * 0.02)),
          this.history[i].z + i * 0.45
        );
      }
    }
    posAttr.needsUpdate = true;
  }
}
