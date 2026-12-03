// The world the game is played in: a renderer, a camera that drifts around the comet, a field of stars
// and a nebula tinted by the stage. Nothing here knows the rules; it only draws.
import * as THREE from '../vendor/three.module.min.js';

function starField(count = 2600) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    // A shell, not a ball: the camera never flies through a star.
    const r = 60 + Math.random() * 190;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.6;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    sizes[i] = Math.random() < 0.08 ? 2.4 : 0.5 + Math.random() * 1.1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.PointsMaterial({
    color: 0xdceaff, size: 1.05, sizeAttenuation: true, transparent: true, opacity: 0.9,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geometry, material);
}

/** A soft round cloud, painted once, used as the nebula behind everything. */
function nebulaTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04060d);

  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 500);
  camera.position.set(0, 2.1, 9.6);
  camera.lookAt(0, 0.35, 0);

  scene.add(starField());

  const nebula = new THREE.Sprite(new THREE.SpriteMaterial({
    map: nebulaTexture(), color: 0x2a6cff, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  nebula.scale.set(120, 120, 1);
  nebula.position.set(-26, 6, -120);
  scene.add(nebula);

  const veil = new THREE.Sprite(new THREE.SpriteMaterial({
    map: nebulaTexture(), color: 0xff7a4d, transparent: true, opacity: 0.32,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  veil.scale.set(90, 90, 1);
  veil.position.set(30, -10, -100);
  scene.add(veil);

  scene.add(new THREE.AmbientLight(0x334466, 1.1));
  const key = new THREE.DirectionalLight(0xcfe4ff, 1.5);
  key.position.set(6, 8, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff9a5a, 0.9);
  rim.position.set(-8, -2, -6);
  scene.add(rim);

  let orbit = 0;
  let paused = false;
  let viewShift = 0;

  /**
   * Slide the whole frame sideways without moving the camera. A panel that sits on the right of the
   * screen would otherwise cover the comet; shifting the view puts the comet in the left third so the
   * 3D scene and the text can share one still. `0` restores the normal centred view.
   */
  function applyViewShift() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    if (viewShift === 0) {
      camera.clearViewOffset();
    } else {
      camera.setViewOffset(width, height, width * viewShift, 0, width, height);
    }
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  /** Tint the backdrop to the stage: the nebula takes its `hue`. */
  function setHue(hue) {
    nebula.material.color.setHex(hue);
    veil.material.color.setHex(hue).multiplyScalar(0.7);
  }

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    applyViewShift();
  }

  /** Drift the camera around the comet; `paused` freezes it so a screenshot holds still. */
  function update(dt) {
    if (paused) return;
    orbit += dt * 0.055;
    camera.position.x = Math.sin(orbit) * 1.15;
    camera.position.y = 2.05 + Math.cos(orbit * 0.7) * 0.25;
    camera.lookAt(0, 0.4, -1.4);
  }

  function render() {
    renderer.render(scene, camera);
  }

  resize();
  window.addEventListener('resize', resize);

  return {
    scene, camera, renderer, update, render, resize, setHue,
    shiftView(frac = 0) { viewShift = frac; applyViewShift(); },
    freeze(value) { paused = value; },
    get orbit() { return orbit; },
    set orbit(value) { orbit = value; },
  };
}
