// ---------------------------------------------------------------------------
// Elements from index.html that the script reads or fills in
// ---------------------------------------------------------------------------
const stage = document.getElementById('stage');
const jointsBox = document.getElementById('joints');
const actsBox = document.getElementById('acts');
const viewsBox = document.getElementById('views');
const campos = document.getElementById('campos');
const speedInput = document.getElementById('speed');
const speedVal = document.getElementById('speedval');
const loopBtn = document.getElementById('loop');
const posesBox = document.getElementById('poses');
const skinsBox = document.getElementById('skins');
const matBox = document.getElementById('mat');
const matPos = new THREE.Vector3();
const matQuat = new THREE.Quaternion();
const matScale = new THREE.Vector3();
const matEuler = new THREE.Euler();

// ---------------------------------------------------------------------------
// Scene, camera and renderer
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050b16);
scene.fog = new THREE.Fog(0x050b16, 12, 32);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
camera.position.set(5, 5, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
stage.appendChild(renderer.domElement);

// Keep the canvas exactly the size of the stage
function resize() {
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
}

addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------------------
// Lights: a soft sky light, a shadow casting sun and a blue rim light
// ---------------------------------------------------------------------------
scene.add(new THREE.HemisphereLight(0x9ecbff, 0x08121f, 0.6));

const sun = new THREE.DirectionalLight(0xffffff, 1.7);
sun.position.set(6, 12, 8);
sun.castShadow = true;
sun.shadow.normalBias = 0.05;
sun.shadow.camera.left = -16;
sun.shadow.camera.right = 16;
sun.shadow.camera.top = 16;
sun.shadow.camera.bottom = -16;
sun.shadow.camera.updateProjectionMatrix();

const rim = new THREE.PointLight(0x3f8bff, 12, 30);
rim.position.set(-7, 5, -7);

scene.add(sun);
scene.add(rim);

// ---------------------------------------------------------------------------
// Floor and the blue perspective grid
// ---------------------------------------------------------------------------
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.MeshStandardMaterial({ color: 0x081326, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.01;
ground.receiveShadow = true;
scene.add(ground);

// One vertical and one horizontal line per grid cell
const gridLines = [];
for (let x = -30; x < 30; x++) {
  for (let z = -30; z < 30; z++) {
    gridLines.push(x, 0, z, x + 1, 0, z);
    gridLines.push(x, 0, z, x, 0, z + 1);
  }
}

const gridGeometry = new THREE.BufferGeometry();
gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(gridLines, 3));

const gridMaterial = new THREE.LineBasicMaterial({ color: 0x4a9bff, transparent: true, opacity: 0.6 });
const grid = new THREE.LineSegments(gridGeometry, gridMaterial);
scene.add(grid);

// ---------------------------------------------------------------------------
// The robot colours and the box helper every part is built from
// ---------------------------------------------------------------------------
const COL = {
  blue: 0x2f6fd6,
  dark: 0x0f2748,
  orange: 0xff9b2f,
  visor: 0x040e1c,
  eye: 0xd8f2ff,
};

// One box shaped part, positioned and casting and receiving shadows
function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.45 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// The robot: one group for the whole robot, one for the upper body, one for the head
// ---------------------------------------------------------------------------
const robot = new THREE.Group();
const upper = new THREE.Group();
const head = new THREE.Group();

upper.position.y = 1.15;
head.position.y = 1.2;

upper.add(head);
robot.add(upper);
scene.add(robot);

// Body parts: width, height, depth, colour, x, y, z
const BODY = [
  [1.35, 1.2, 0.75, COL.blue, 0, 0.6, 0],
  [0.9, 0.66, 0.06, COL.dark, 0, 0.62, 0.39],
  [0.55, 0.1, 0.08, 0x3fa9ff, 0, 1, 0.4],
];

BODY.forEach(part => upper.add(box(...part)));

// Head parts: neck, face block, visor, two eyes, antenna rod and antenna tip
const FACE = [
  [0.3, 0.18, 0.3, COL.dark, 0, 0.06, 0],
  [0.95, 0.72, 0.72, COL.blue, 0, 0.5, 0],
  [0.76, 0.38, 0.06, COL.visor, 0, 0.5, 0.37],
  [0.14, 0.12, 0.05, COL.eye, -0.19, 0.5, 0.4],
  [0.14, 0.12, 0.05, COL.eye, 0.19, 0.5, 0.4],
  [0.07, 0.26, 0.07, COL.orange, 0, 0.98, 0],
  [0.15, 0.15, 0.15, COL.orange, 0, 1.16, 0],
];

FACE.forEach(part => head.add(box(...part)));

// ---------------------------------------------------------------------------
// Arms and legs: each is a joint group with a second joint group hanging from it
// ---------------------------------------------------------------------------
function makeArm(side) {
  const shoulder = new THREE.Group();
  shoulder.position.set(0.8 * side, 1.0, 0);
  shoulder.add(box(0.34, 0.34, 0.34, COL.dark));
  shoulder.add(box(0.3, 0.62, 0.3, COL.blue, 0, -0.34, 0));

  const elbow = new THREE.Group();
  elbow.position.y = -0.64;
  elbow.add(box(0.32, 0.3, 0.32, COL.dark));
  elbow.add(box(0.28, 0.5, 0.28, COL.blue, 0, -0.3, 0));
  elbow.add(box(0.3, 0.24, 0.3, COL.orange, 0, -0.62, 0));

  shoulder.add(elbow);
  upper.add(shoulder);

  return { shoulder, elbow };
}

function makeLeg(side) {
  const hip = new THREE.Group();
  hip.position.set(0.3 * side, 1.08, 0);
  hip.add(box(0.42, 0.45, 0.42, COL.blue, 0, -0.25, 0));

  const knee = new THREE.Group();
  knee.position.y = -0.48;
  knee.add(box(0.38, 0.28, 0.38, COL.dark));
  knee.add(box(0.34, 0.34, 0.34, COL.blue, 0, -0.3, 0));
  knee.add(box(0.42, 0.2, 0.55, COL.orange, 0, -0.5, 0.08));

  hip.add(knee);
  robot.add(hip);

  return { hip, knee };
}

const armR = makeArm(-1);
const armL = makeArm(1);
const legR = makeLeg(-1);
const legL = makeLeg(1);

// ---------------------------------------------------------------------------
// The ten joints: slider key, Arabic label, rotation axis, range, default angle
// ---------------------------------------------------------------------------
const JOINTS = [
  { k: 'head', label: 'دوران الرأس', axis: 'y', min: -70, max: 70, v: 0, wide: true },
  { k: 'torso', label: 'دوران الجذع', axis: 'y', min: -60, max: 60, v: 0, wide: true },
  { k: 'shR', label: 'الكتف الأيمن', axis: 'z', min: -100, max: 100, v: 0 },
  { k: 'shL', label: 'الكتف الأيسر', axis: 'z', min: -100, max: 100, v: 0 },
  { k: 'elR', label: 'الكوع الأيمن', axis: 'x', min: -110, max: 0, v: -15 },
  { k: 'elL', label: 'الكوع الأيسر', axis: 'x', min: -110, max: 0, v: -15 },
  { k: 'hipR', label: 'الفخذ الأيمن', axis: 'x', min: -65, max: 65, v: 0 },
  { k: 'hipL', label: 'الفخذ الأيسر', axis: 'x', min: -65, max: 65, v: 0 },
  { k: 'kneeR', label: 'الركبة اليمنى', axis: 'x', min: 0, max: 85, v: 0 },
  { k: 'kneeL', label: 'الركبة اليسرى', axis: 'x', min: 0, max: 85, v: 0 },
];

// The object each joint turns
const PARTS = {
  head: head,
  torso: upper,
  shR: armR.shoulder,
  shL: armL.shoulder,
  elR: armR.elbow,
  elL: armL.elbow,
  hipR: legR.hip,
  hipL: legL.hip,
  kneeR: legR.knee,
  kneeL: legL.knee,
};

// P holds the angle the sliders set, SWING holds what the walk cycle adds
const P = {};
const SWING = {};
const rad = THREE.MathUtils.degToRad;

// ---------------------------------------------------------------------------
// Build one slider row per joint
// ---------------------------------------------------------------------------
JOINTS.forEach(joint => {
  P[joint.k] = joint.v;
  SWING[joint.k] = joint.v;

  // The row is joined from separate lines so no stray spaces end up in the label
  const row = `<label class="joint${joint.wide ? ' wide' : ''}">` +
    `<span>${joint.label}</span>` +
    `<output>${joint.v}°</output>` +
    `<input type="range" min="${joint.min}" max="${joint.max}" value="${joint.v}">` +
    `</label>`;
  jointsBox.insertAdjacentHTML('beforeend', row);

  const cell = jointsBox.lastElementChild;
  joint.output = cell.children[1];
  joint.input = cell.children[2];

  joint.input.oninput = () => {
    P[joint.k] = +joint.input.value;
    joint.output.textContent = joint.input.value + '°';
  };
});

// ---------------------------------------------------------------------------
// The six movement buttons
// ---------------------------------------------------------------------------
const ACTS = [
  ['walk', 'مشي تفاعلي'],
  ['stop', 'وقوف (إلغاء)'],
  ['right', 'دوران يمين'],
  ['left', 'دوران يسار'],
  ['manual', 'تحريك باليد'],
  ['zero', 'إعادة ضبط المفاصل'],
];

ACTS.forEach(([act, label]) => {
  actsBox.insertAdjacentHTML('beforeend', `<button data-act="${act}">${label}</button>`);
});

// ---------------------------------------------------------------------------
// The four camera views: button label and camera position
// ---------------------------------------------------------------------------
const VIEWS = {
  top: [0.01, 11, 0.01],
  side: [9, 2.6, 0],
  front: [0, 2.6, 9],
  iso: [5, 5, 5],
};

const VIEW_LABELS = {
  top: 'مشهد علوي',
  side: 'جانبي',
  front: 'أمامي',
  iso: '30 درجة',
};

Object.keys(VIEWS).forEach(view => {
  viewsBox.insertAdjacentHTML('beforeend', `<button data-view="${view}">${VIEW_LABELS[view]}</button>`);
});

// ---------------------------------------------------------------------------
// Motion state
// ---------------------------------------------------------------------------
let walking = false;
let turn = 0;
let speed = 1;
let t = 0;

const clock = new THREE.Clock();
const camTarget = new THREE.Vector3().fromArray(VIEWS.iso);

// ---------------------------------------------------------------------------
// Actions shared by several handlers
// ---------------------------------------------------------------------------
function stop() {
  walking = false;
  turn = 0;
  JOINTS.forEach(joint => {
    SWING[joint.k] = 0;
  });
}

function resetPose() {
  robot.position.y = 0;
  JOINTS.forEach(joint => {
    P[joint.k] = joint.v;
    joint.input.value = joint.v;
    joint.output.textContent = joint.v + '°';
  });
}

function setView(name) {
  camTarget.fromArray(VIEWS[name]);
  viewsBox.querySelectorAll('button').forEach(button => {
    button.classList.toggle('active', button.dataset.view === name);
  });
}

// ---------------------------------------------------------------------------
// Orbit: dragging the stage swings the camera all the way around the robot
// ---------------------------------------------------------------------------
let orbiting = false;
let orbitX = 0;
let orbitY = 0;

function orbitStart(event) {
  orbiting = true;
  orbitX = event.clientX;
  orbitY = event.clientY;
}

function orbitMove(event) {
  if (!orbiting) {
    return;
  }
  const radius = Math.hypot(camTarget.x, camTarget.z);
  const angle = Math.atan2(camTarget.z, camTarget.x) - (event.clientX - orbitX) * 0.008;
  camTarget.x = radius * Math.cos(angle);
  camTarget.z = radius * Math.sin(angle);
  camTarget.y = Math.min(11, Math.max(0.8, camTarget.y + (event.clientY - orbitY) * 0.03));
  orbitX = event.clientX;
  orbitY = event.clientY;
  viewsBox.querySelectorAll('button').forEach(button => {
    button.classList.remove('active');
  });
}

function orbitEnd() {
  orbiting = false;
}

stage.style.touchAction = 'pan-y';
stage.addEventListener('pointerdown', orbitStart);
stage.addEventListener('pointermove', orbitMove);
addEventListener('pointerup', orbitEnd);

// ---------------------------------------------------------------------------
// Colour presets: each one restyles the same parts in one click
// ---------------------------------------------------------------------------
const SKINS = {
  blue: { 0x2f6fd6: 0x2f6fd6, 0x0f2748: 0x0f2748, 0xff9b2f: 0xff9b2f },
  fire: { 0x2f6fd6: 0xc93a2f, 0x0f2748: 0x3d0f0c, 0xff9b2f: 0xffd166 },
  emerald: { 0x2f6fd6: 0x2a9d6f, 0x0f2748: 0x0d3a2a, 0xff9b2f: 0xffd166 },
};

const SKIN_LABELS = { blue: 'أزرق', fire: 'ناري', emerald: 'زمردي' };

// Every coloured part of the robot, with the colour it was built with
const SKIN_PARTS = [];
robot.traverse(part => {
  if (part.isMesh) {
    SKIN_PARTS.push({ material: part.material, base: part.material.color.getHex() });
  }
});

function skin(name) {
  SKIN_PARTS.forEach(part => {
    part.material.color.setHex(SKINS[name][part.base] || part.base);
  });
}

Object.keys(SKIN_LABELS).forEach(name => {
  skinsBox.insertAdjacentHTML('beforeend', `<button data-skin="${name}">${SKIN_LABELS[name]}</button>`);
});

skinsBox.onclick = event => {
  if (event.target.dataset.skin) {
    skin(event.target.dataset.skin);
  }
};

// ---------------------------------------------------------------------------
// Preset poses: one click sets the joints with the same angles as the sliders
// ---------------------------------------------------------------------------
const POSES = {
  wave: { shL: 100, elL: -70, head: 18 },
  sit: { hipR: -65, hipL: -65, kneeR: 85, kneeL: 85, y: -0.55 },
  step: { hipR: 26, hipL: -26, kneeR: 8, kneeL: 42, shR: -16, shL: 16 },
};

const POSE_LABELS = { wave: 'تلويح', sit: 'جلوس', step: 'خطوة مشي' };

function pose(name) {
  stop();
  resetPose();
  robot.position.y = POSES[name].y || 0;
  JOINTS.forEach(joint => {
    const angle = POSES[name][joint.k];
    if (angle === undefined) {
      return;
    }
    P[joint.k] = angle;
    joint.input.value = angle;
    joint.output.textContent = angle + '°';
  });
}

Object.keys(POSE_LABELS).forEach(name => {
  posesBox.insertAdjacentHTML('beforeend', `<button data-pose="${name}">${POSE_LABELS[name]}</button>`);
});

posesBox.onclick = event => {
  if (event.target.dataset.pose) {
    pose(event.target.dataset.pose);
  }
};

// ---------------------------------------------------------------------------
// Snapshot: renders the scene once more and downloads it as a PNG file
// ---------------------------------------------------------------------------
document.getElementById('shot').onclick = () => {
  renderer.render(scene, camera);
  const link = document.createElement('a');
  link.download = 'robot-scene.png';
  link.href = renderer.domElement.toDataURL('image/png');
  link.click();
};

// What each movement button does
const ACT = {
  walk: () => {
    walking = true;
    turn = 0;
  },
  stop: stop,
  right: () => (turn = 1),
  left: () => (turn = -1),
  manual: () => {
    stop();
    resetPose();
  },
  zero: resetPose,
};

// ---------------------------------------------------------------------------
// Button and slider handlers
// ---------------------------------------------------------------------------
actsBox.onclick = event => {
  const act = event.target.dataset.act;
  if (!act) {
    return;
  }

  ACT[act]();

  actsBox.querySelectorAll('button').forEach(button => {
    button.classList.toggle('on', button === event.target);
  });
};

viewsBox.onclick = event => {
  if (event.target.dataset.view) {
    setView(event.target.dataset.view);
  }
};

loopBtn.onclick = () => {
  walking = !walking;
  loopBtn.classList.toggle('on', walking);
};

speedInput.oninput = () => {
  speed = +speedInput.value;
  speedVal.textContent = speed.toFixed(1) + 'x';
};

// Full reset: stop everything and put the robot, the sliders and the camera back
document.getElementById('reset').onclick = () => {
  stop();
  resetPose();
  robot.rotation.y = 0;
  speed = 1;
  speedInput.value = 1;
  speedVal.textContent = '1.0x';
  loopBtn.classList.remove('on');
  actsBox.querySelectorAll('button').forEach(button => {
    button.classList.remove('on');
  });
  setView('iso');
};

// ---------------------------------------------------------------------------
// The render loop: walk cycle, turning, joint angles, camera and readout
// ---------------------------------------------------------------------------
function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);

  // Walk cycle: hips swing, knees lift, shoulders swing the other way
  if (walking) {
    t += dt * 3.4 * speed;
    const s = Math.sin(t);
    SWING.hipR = 28 * s;
    SWING.hipL = -28 * s;
    SWING.kneeR = 45 * Math.max(0, -s);
    SWING.kneeL = 45 * Math.max(0, s);
    SWING.shR = -18 * s;
    SWING.shL = 18 * s;
    SWING.elR = -12;
    SWING.elL = -12;
    upper.position.y = 1.15 + Math.abs(s) * 0.05;
  }

  // Turning the whole robot
  if (turn) {
    robot.rotation.y += dt * 1.1 * speed * turn;
  }

  // Apply every joint angle, slider value plus walk swing
  JOINTS.forEach(joint => {
    const angle = Math.min(joint.max, Math.max(joint.min, P[joint.k] + SWING[joint.k]));
    PARTS[joint.k].rotation[joint.axis] = rad(angle);
  });

  // Ease the camera towards the chosen view and show where it is
  camera.position.lerp(camTarget, 0.12);
  camera.lookAt(0, 1.7, 0);
  campos.textContent = `(${camera.position.x.toFixed(1)}, ${camera.position.y.toFixed(1)}, ${camera.position.z.toFixed(1)})`;

  // Live transformation values of the robot: translation, rotation, scaling
  robot.updateMatrixWorld();
  robot.matrixWorld.decompose(matPos, matQuat, matScale);
  matEuler.setFromQuaternion(matQuat);
  const deg = THREE.MathUtils.radToDeg;
  matBox.innerHTML = `<b>T</b> (${matPos.x.toFixed(2)}, ${matPos.y.toFixed(2)}, ${matPos.z.toFixed(2)})<br>` +
    `<b>R</b> (${deg(matEuler.x).toFixed(0)}°, ${deg(matEuler.y).toFixed(0)}°, ${deg(matEuler.z).toFixed(0)}°)<br>` +
    `<b>S</b> (${matScale.x.toFixed(2)}, ${matScale.y.toFixed(2)}, ${matScale.z.toFixed(2)})`;

  renderer.render(scene, camera);
}

// Help panel: opens and closes the Arabic description of every button
document.getElementById('help').onclick = () => {
  const box = document.getElementById('helpbox');
  box.hidden = !box.hidden;
  document.getElementById('help').classList.toggle('on', !box.hidden);
};

// About panel: the project, the course and the requirements it covers
document.getElementById('aboutbtn').onclick = () => {
  const box = document.getElementById('about');
  box.hidden = !box.hidden;
  document.getElementById('aboutbtn').classList.toggle('on', !box.hidden);
};

setView('iso');
animate();
