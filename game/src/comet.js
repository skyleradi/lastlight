// The comet itself: a burning nucleus, a halo, and a tail that is literally the words already spelled.
// Every word becomes a lit plaque hanging off the tail, on a glowing tether that runs back through the
// chain, so a long chain is a long tail and the screen always shows what the player has built.
import * as THREE from '../vendor/three.module.min.js';

const PLAQUE_W = 512;
const PLAQUE_H = 160;

function plaqueTexture(word, gain) {
  const canvas = document.createElement('canvas');
  canvas.width = PLAQUE_W;
  canvas.height = PLAQUE_H;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, PLAQUE_W, PLAQUE_H);

  // A warm ember slab with a bright edge, the word cut into it.
  const grad = g.createLinearGradient(0, 0, PLAQUE_W, PLAQUE_H);
  grad.addColorStop(0, 'rgba(52, 22, 6, 0.94)');
  grad.addColorStop(1, 'rgba(24, 12, 26, 0.94)');
  g.fillStyle = grad;
  g.fillRect(0, 0, PLAQUE_W, PLAQUE_H);

  g.strokeStyle = 'rgba(255, 176, 87, 0.85)';
  g.lineWidth = 5;
  g.strokeRect(3, 3, PLAQUE_W - 6, PLAQUE_H - 6);

  g.font = '700 84px ui-monospace, Menlo, Consolas, monospace';
  g.fillStyle = '#ffe6bf';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(word.toUpperCase(), PLAQUE_W / 2, PLAQUE_H / 2 + 4);

  g.font = '600 30px ui-monospace, Menlo, Consolas, monospace';
  g.fillStyle = 'rgba(255, 176, 87, 0.95)';
  g.textAlign = 'right';
  g.fillText(`+${gain}`, PLAQUE_W - 18, PLAQUE_H - 22);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function glowSprite(size, inner, outer) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(size, size, 1);
  return sprite;
}

export function createComet(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.02, 1),
    new THREE.MeshStandardMaterial({
      color: 0xffd9a0, emissive: 0xff7a1a, emissiveIntensity: 1.05, roughness: 0.45, metalness: 0.1, flatShading: true,
    }),
  );
  group.add(core);

  const cage = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.62, 1)),
    new THREE.LineBasicMaterial({ color: 0xffb057, transparent: true, opacity: 0.28 }),
  );
  group.add(cage);

  const halo = glowSprite(7, 'rgba(255, 214, 150, 0.85)', 'rgba(255, 128, 40, 0.35)');
  halo.material.depthTest = false;
  halo.renderOrder = -1;
  group.add(halo);

  // Sits in front of the core, not inside it: a light at the centre of the sphere blows the sphere out.
  const glow = new THREE.PointLight(0xffa852, 4.5, 26, 2);
  glow.position.set(0, 0.3, 2.2);
  group.add(glow);

  // The tether: one line strip through the nucleus and every plaque anchor.
  const tetherPositions = new Float32Array(3 * 24);
  const tetherGeometry = new THREE.BufferGeometry();
  tetherGeometry.setAttribute('position', new THREE.BufferAttribute(tetherPositions, 3));
  tetherGeometry.setDrawRange(0, 0);
  const tether = new THREE.Line(tetherGeometry, new THREE.LineBasicMaterial({ color: 0xffb057, transparent: true, opacity: 0.5 }));
  group.add(tether);

  const plaques = [];
  let flash = 0;

  /** Where plaque `i` hangs: back along the tail in a slow spiral, so the chain recedes into the dark. */
  function anchor(i) {
    const t = i + 1;
    return new THREE.Vector3(
      0.9 + t * 1.22 + Math.cos(t * 0.7) * 0.16,
      -0.1 - t * 0.52 + Math.sin(t * 0.9) * 0.12,
      -1.5 - t * 0.62,
    );
  }

  function addWord(word, gain) {
    const size = Math.max(1.05, 2.05 - plaques.length * 0.07);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size * (PLAQUE_H / PLAQUE_W)),
      new THREE.MeshBasicMaterial({ map: plaqueTexture(word, gain), transparent: true, depthWrite: false, toneMapped: false }),
    );
    const a = anchor(plaques.length);
    mesh.position.copy(a);
    mesh.rotation.set(0.05, 0.42, -0.07);
    mesh.renderOrder = 2;
    group.add(mesh);
    plaques.push({ mesh, born: performance.now() });
    flash = Math.min(1.6, flash + 0.9);
    rebuildTether();
  }

  function rebuildTether() {
    const points = [new THREE.Vector3(0, 0, 0), ...plaques.map((p) => p.mesh.position)];
    const n = points.length;
    for (let i = 0; i < n; i += 1) {
      tetherPositions[i * 3] = points[i].x;
      tetherPositions[i * 3 + 1] = points[i].y;
      tetherPositions[i * 3 + 2] = points[i].z;
    }
    tetherGeometry.setDrawRange(0, n);
    tetherGeometry.attributes.position.needsUpdate = true;
    tetherGeometry.computeBoundingSphere();
  }

  function clearTail() {
    for (const p of plaques) {
      group.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.map.dispose();
      p.mesh.material.dispose();
    }
    plaques.length = 0;
    rebuildTether();
  }

  function flare(amount = 1) {
    flash = Math.min(1.8, flash + amount);
  }

  function update(dt, elapsed, camera) {
    flash = Math.max(0, flash - dt * 1.7);
    const pulse = 1 + flash * 0.35;
    core.rotation.y += dt * 0.22;
    core.rotation.x += dt * 0.08;
    cage.rotation.y -= dt * 0.12;
    core.scale.setScalar(0.98 + Math.sin(elapsed * 1.6) * 0.02 + flash * 0.1);
    halo.scale.set(7 * pulse, 7 * pulse, 1);
    halo.material.opacity = 0.45 + flash * 0.22;
    glow.intensity = 4.5 + flash * 5;

    plaques.forEach((p, i) => {
      const a = anchor(i);
      // Plaques settle into place rather than snapping there.
      p.mesh.position.lerp(a, Math.min(1, dt * 5.5));
      p.mesh.position.z += Math.sin(elapsed * 0.9 + i) * 0.0015;
      if (camera) p.mesh.quaternion.copy(camera.quaternion);
    });
    if (plaques.length) rebuildTether();
  }

  return { group, addWord, clearTail, flare, update, get count() { return plaques.length; } };
}
