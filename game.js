
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x899b91);
scene.fog = new THREE.Fog(0x899b91, 25, 100);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  200
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// LIGHTING
scene.add(new THREE.HemisphereLight(0xc7ddff, 0x35402c, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(20, 30, 10);
sun.castShadow = true;
scene.add(sun);

// GROUND
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0x485345 })
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ROAD
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 200),
  new THREE.MeshStandardMaterial({ color: 0x292d2b })
);
road.rotation.x = -Math.PI / 2;
road.position.y = 0.02;
scene.add(road);

// ROAD MARKINGS
for (let i = -90; i < 100; i += 10) {
  const line = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.03, 4),
    new THREE.MeshStandardMaterial({ color: 0xd7d1a1 })
  );
  line.position.set(0, 0.05, i);
  scene.add(line);
}

// BUILDINGS
function createBuilding(x, z, w, h, d) {
  const building = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: 0x777b75 })
  );

  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  building.add(body);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.4, 0.4, d + 0.4),
    new THREE.MeshStandardMaterial({ color: 0x343b38 })
  );

  roof.position.y = h + 0.2;
  building.add(roof);

  for (let y = 2; y < h - 1; y += 3) {
    for (let xx = -w / 2 + 1; xx < w / 2 - 0.5; xx += 2) {
      const windowMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 1, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0x263e47,
          metalness: 0.3,
          roughness: 0.2
        })
      );

      windowMesh.position.set(xx, y, d / 2 + 0.05);
      building.add(windowMesh);
    }
  }

  building.position.set(x, 0, z);
  scene.add(building);
}

createBuilding(-13, -15, 10, 12, 10);
createBuilding(13, -25, 12, 16, 12);
createBuilding(-15, 15, 10, 9, 12);
createBuilding(15, 20, 12, 14, 10);
createBuilding(-25, -40, 15, 18, 15);
createBuilding(25, -45, 14, 11, 12);

// TREES
function createTree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.5, 4),
    new THREE.MeshStandardMaterial({ color: 0x59412b })
  );
  trunk.position.set(x, 2, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x294a31 })
  );
  leaves.position.set(x, 5, z);
  scene.add(leaves);
}

for (let i = 0; i < 35; i++) {
  const x = (Math.random() - 0.5) * 90;
  const z = (Math.random() - 0.5) * 100;

  if (Math.abs(x) > 9) createTree(x, z);
}

// PLAYER
const player = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.BoxGeometry(0.8, 1.2, 0.45),
  new THREE.MeshStandardMaterial({ color: 0x343b45 })
);
body.position.y = 1.1;
body.castShadow = true;
player.add(body);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.32, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xc69b78 })
);
head.position.y = 1.95;
player.add(head);

const legs = [];

for (let i = 0; i < 2; i++) {
  const leg = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.85, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x202832 })
  );

  leg.position.set(i === 0 ? -0.23 : 0.23, 0.43, 0);
  leg.castShadow = true;
  player.add(leg);
  legs.push(leg);
}

player.position.set(0, 0, 5);
scene.add(player);

// CAMERA
camera.position.set(0, 5, 10);

let moveX = 0;
let moveZ = 0;
let velocityY = 0;
let jumping = false;

const speed = 7;

// KEYBOARD
const keys = {};

window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
});

window.addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
});

// MOBILE JOYSTICK
const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');

let joystickId = null;

joystick.addEventListener('pointerdown', e => {
  joystickId = e.pointerId;
  joystick.setPointerCapture(e.pointerId);
});

joystick.addEventListener('pointermove', e => {
  if (joystickId !== e.pointerId) return;

  const rect = joystick.getBoundingClientRect();
  const dx = e.clientX - (rect.left + rect.width / 2);
  const dy = e.clientY - (rect.top + rect.height / 2);

  const max = 35;
  const distance = Math.hypot(dx, dy);
  const scale = Math.min(1, max / Math.max(distance, 1));

  moveX = dx * scale / max;
  moveZ = dy * scale / max;

  stick.style.transform = `translate(${moveX * max}px, ${moveZ * max}px)`;
});

function resetJoystick() {
  joystickId = null;
  moveX = 0;
  moveZ = 0;
  stick.style.transform = 'translate(0,0)';
}

joystick.addEventListener('pointerup', resetJoystick);
joystick.addEventListener('pointercancel', resetJoystick);

// JUMP
document.getElementById('jump').addEventListener('pointerdown', () => {
  if (!jumping) {
    velocityY = 7;
    jumping = true;
  }
});

// RESIZE
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// GAME LOOP
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  let x = moveX;
  let z = moveZ;

  if (keys['w'] || keys['arrowup']) z -= 1;
  if (keys['s'] || keys['arrowdown']) z += 1;
  if (keys['a'] || keys['arrowleft']) x -= 1;
  if (keys['d'] || keys['arrowright']) x += 1;

  const direction = new THREE.Vector3(x, 0, z);

  if (direction.length() > 1) direction.normalize();

  if (direction.length() > 0) {
    player.position.x += direction.x * speed * delta;
    player.position.z += direction.z * speed * delta;

    player.rotation.y = Math.atan2(direction.x, direction.z);

    legs[0].rotation.x = Math.sin(clock.elapsedTime * 10) * 0.5;
    legs[1].rotation.x = -Math.sin(clock.elapsedTime * 10) * 0.5;
  } else {
    legs.forEach(leg => leg.rotation.x = 0);
  }

  // JUMP PHYSICS
  player.position.y += velocityY * delta;
  velocityY -= 18 * delta;

  if (player.position.y <= 0) {
    player.position.y = 0;
    velocityY = 0;
    jumping = false;
  }

  // FOLLOW CAMERA
  const target = new THREE.Vector3(
    player.position.x,
    player.position.y + 2.5,
    player.position.z
  );

  const cameraTarget = new THREE.Vector3(
    player.position.x,
    player.position.y + 5,
    player.position.z + 9
  );

  camera.position.lerp(cameraTarget, 5 * delta);
  camera.lookAt(target);

  renderer.render(scene, camera);
}

document.getElementById('loading').style.display = 'none';

animate();
