import * as THREE from "three";

const canvas = document.querySelector("#world");
const loading = document.querySelector("#loading");
const errorMessage = document.querySelector("#errorMessage");
const introPanel = document.querySelector("#introPanel");
const destinationPanel = document.querySelector(".destination-panel");
const toast = document.querySelector("#toast");
const clock = document.querySelector("#clock");
const weatherLabel = document.querySelector("#weatherLabel");
const locationName = document.querySelector("#locationName");

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x737e7b, 0.005);
const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.1, 700);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const clockTick = new THREE.Clock();
const palette = {
  day: { sky: 0x92a89c, horizon: 0xc8c3a7, fog: 0xb5b4a0, sun: 0xffe4b2, intensity: 2.5, hemi: 1.65, density: 0.0035, time: "12:18" },
  dusk: { sky: 0x3d4a52, horizon: 0xd09270, fog: 0x92847b, sun: 0xff9d64, intensity: 1.5, hemi: 0.72, density: 0.005, time: "17:42" },
  night: { sky: 0x111c2a, horizon: 0x495465, fog: 0x4b5763, sun: 0xa9bbdf, intensity: 0.24, hemi: 0.28, density: 0.0065, time: "22:06" },
};
let currentTime = "dusk";
let currentWeather = "clear";
let isPlaying = false;
let drag = false;
let lastPointer = { x: 0, y: 0 };
let yaw = 0;
let pitch = 0.17;
let cameraDistance = 9.2;
let toastTimer;
const keys = new Set();
const touchStick = { x: 0, y: 0, active: false, pointerId: null };
const lamps = [];
const steamPuffs = [];
const rainPositions = [];
const destinations = [];
const moveTarget = new THREE.Vector3();

const world = new THREE.Group();
scene.add(world);

function mat(color, roughness = 0.82, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, ...extra });
}

function box(parent, size, position, material, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  if (options.rotation) mesh.rotation.set(...options.rotation);
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, height, position, material, segments = 8) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent, scale, position, material, segments = 16) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, segments, Math.max(8, Math.floor(segments * 0.7))), material);
  mesh.scale.set(...scale);
  mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeSky() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(420, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { top: { value: new THREE.Color(palette.dusk.sky) }, horizon: { value: new THREE.Color(palette.dusk.horizon) } },
      vertexShader: `varying vec3 vWorld; void main(){ vec4 p=modelMatrix*vec4(position,1.0); vWorld=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying vec3 vWorld; void main(){ float h=normalize(vWorld-cameraPosition).y; float t=smoothstep(-0.2,0.52,h); gl_FragColor=vec4(mix(horizon,top,t),1.0); }`,
    }),
  );
  sky.frustumCulled = false;
  scene.add(sky);
  return sky.material;
}
const skyMaterial = makeSky();

const hemiLight = new THREE.HemisphereLight(0xe6e6d4, 0x343a31, 0.72);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xffc58e, 1.5);
sunLight.position.set(-35, 60, -20);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -65;
sunLight.shadow.camera.right = 65;
sunLight.shadow.camera.top = 65;
sunLight.shadow.camera.bottom = -65;
sunLight.shadow.bias = -0.0002;
scene.add(sunLight);
scene.add(sunLight.target);

const groundMat = mat(0x66705e, 1);
const roadMat = mat(0x303739, 0.2);
const stripeMat = mat(0xd6c496, 0.72);
const concreteMat = mat(0x85867b, 0.95);
const warmGlass = new THREE.MeshStandardMaterial({ color: 0xf2c77e, emissive: 0xffa842, emissiveIntensity: 0.05, roughness: 0.28 });
const darkGlass = mat(0x354c4b, 0.3, { metalness: 0.12 });
const lampMaterial = new THREE.MeshStandardMaterial({ color: 0xf5ca7c, emissive: 0xffac45, emissiveIntensity: 1.6 });
const puddleMaterial = new THREE.MeshStandardMaterial({ color: 0x73858a, roughness: 0.09, metalness: 0.32, transparent: true, opacity: 0.25 });

function addRoads() {
  box(world, [220, 0.24, 220], [0, -0.2, 0], groundMat, { receiveShadow: true });
  box(world, [13, 0.15, 200], [0, -0.05, 0], roadMat);
  box(world, [200, 0.15, 13], [0, -0.045, 0], roadMat);

  for (let i = -8; i <= 8; i++) {
    const p = i * 7.2;
    box(world, [0.16, 0.025, 2.1], [0, 0.04, p], stripeMat, { castShadow: false });
    box(world, [2.1, 0.025, 0.16], [p, 0.045, 0], stripeMat, { castShadow: false });
  }

  for (let i = -10; i <= 10; i++) {
    const p = i * 8.2;
    if (Math.abs(p) > 12) {
      box(world, [2.4, 0.2, 5.8], [-8.4, -0.02, p], concreteMat);
      box(world, [2.4, 0.2, 5.8], [8.4, -0.02, p], concreteMat);
      box(world, [5.8, 0.2, 2.4], [p, -0.02, -8.4], concreteMat);
      box(world, [5.8, 0.2, 2.4], [p, -0.02, 8.4], concreteMat);
    }
  }

  for (let i = 0; i < 26; i++) {
    const x = THREE.MathUtils.randFloat(-23, 23);
    const z = THREE.MathUtils.randFloat(-23, 23);
    if (Math.abs(x) < 7 || Math.abs(z) < 7) continue;
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(THREE.MathUtils.randFloat(0.35, 1.4), 14), puddleMaterial);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(x, 0.035, z);
    puddle.scale.set(1.5, 0.65, 1);
    world.add(puddle);
  }
}

function signTexture(label, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255,255,255,.12)";
  ctx.fillRect(0, 0, 9, canvas.height);
  ctx.fillStyle = "#fff7e7";
  ctx.font = "700 37px 'DM Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label.toUpperCase(), 256, 64, 476);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.45, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.28 });
}

const shopData = [
  { name: "Warung Bu Sri", type: "WARUNG", x: -22, z: -22, turn: 0, color: 0xa75d3c, sign: "#315c3e", w: 8.8, d: 6.5, h: 4.5 },
  { name: "Minimarket", type: "MINIMARKET", x: 22, z: -22, turn: 0, color: 0x547d9a, sign: "#3563a2", w: 9.2, d: 6.8, h: 5 },
  { name: "Kopdes", type: "KOPERASI DESA", x: -22, z: 22, turn: Math.PI, color: 0xa78b58, sign: "#9c612d", w: 9.2, d: 6.8, h: 4.8 },
  { name: "Bengkel Pak Joko", type: "BENGKEL", x: 22, z: 22, turn: Math.PI, color: 0x777c79, sign: "#a34435", w: 9.5, d: 7, h: 4.5 },
  { name: "Rumah Dzaky", type: "RUMAH DZAKY", x: -37, z: 1, turn: Math.PI / 2, color: 0xc5ae86, sign: "#606c7c", w: 7.2, d: 7, h: 4.7, house: true },
  { name: "Rumah NPC", type: "RUMAH WARGA", x: 37, z: 1, turn: -Math.PI / 2, color: 0x94a083, sign: "#586d54", w: 7.5, d: 7, h: 4.5, house: true },
  { name: "Rumah Warga", type: "RUMAH WARGA", x: -36, z: -29, turn: 0, color: 0x987c6b, sign: "#744f3e", w: 7.2, d: 6.5, h: 4.2, house: true },
  { name: "Rumah Warga", type: "RUMAH WARGA", x: 36, z: -29, turn: 0, color: 0xb69b6a, sign: "#65784e", w: 7.2, d: 6.5, h: 4.2, house: true },
];

function createBuilding(data) {
  const group = new THREE.Group();
  group.position.set(data.x, 0, data.z);
  group.rotation.y = data.turn;
  const w = data.w;
  const d = data.d;
  const h = data.h;
  const wall = mat(data.color, 0.88);
  const trim = mat(0xe3d4b8, 0.82);
  const roofMat = mat(data.house ? 0x55453c : 0x403a33, 0.85);

  box(group, [w, h, d], [0, h / 2, 0], wall);
  if (data.house) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.76, 2.8, 4), roofMat);
    roof.position.set(0, h + 1.35, 0);
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = d / w;
    roof.castShadow = true;
    group.add(roof);
  } else {
    box(group, [w + 0.7, 0.38, d + 0.6], [0, h + 0.18, 0], roofMat);
    box(group, [w * 0.76, 0.52, 0.55], [0, h * 0.68, d / 2 + 0.12], mat(data.sign, 0.58));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.73, 0.43), signTexture(data.type, data.sign));
    sign.position.set(0, h * 0.68, d / 2 + 0.405);
    group.add(sign);
  }

  const faceZ = d / 2 + 0.09;
  const door = box(group, [1.15, 2.55, 0.18], [0, 1.28, faceZ], mat(0x594333, 0.72));
  if (!data.house) {
    box(group, [w * 0.25, 1.8, 0.16], [-w * 0.25, 1.92, faceZ + 0.02], darkGlass);
    box(group, [w * 0.25, 1.8, 0.16], [w * 0.25, 1.92, faceZ + 0.02], darkGlass);
    box(group, [w * 0.25 + 0.14, 0.1, 0.2], [-w * 0.25, 1.92, faceZ + 0.11], trim);
    box(group, [w * 0.25 + 0.14, 0.1, 0.2], [w * 0.25, 1.92, faceZ + 0.11], trim);
    box(group, [w * 0.64, 0.5, 1.5], [0, 3.18, d / 2 + 0.42], mat(data.sign, 0.4));
    box(group, [w * 0.66, 0.2, 1.7], [0, 3.42, d / 2 + 0.42], trim);
  } else {
    const windowMat = new THREE.MeshStandardMaterial({ color: 0xe4c88e, emissive: 0xf0aa53, emissiveIntensity: 0.08, roughness: 0.24 });
    for (const side of [-1, 1]) {
      box(group, [1.1, 1.05, 0.18], [side * w * 0.29, 2.35, faceZ], windowMat);
      box(group, [1.22, 0.08, 0.2], [side * w * 0.29, 2.35, faceZ + 0.11], trim);
    }
    box(group, [1.35, 0.13, 0.5], [0, 2.66, faceZ + 0.14], mat(0x806442));
  }

  box(group, [w + 1.6, 0.3, d + 1.6], [0, 0.15, 0], concreteMat);
  world.add(group);
  destinations.push({ name: data.name, x: data.x, z: data.z, object: group });
}

function makeDzaky() {
  const player = new THREE.Group();
  player.position.set(2.7, 0, 10);
  world.add(player);
  const avatar = new THREE.Group();
  player.add(avatar);

  const skin = mat(0xf0bd86, 0.83);
  const black = mat(0x17151c, 0.65);
  const ink = mat(0x211b34, 0.45);
  const blush = mat(0xe87e76, 0.64);
  const white = mat(0xf4eee2, 0.65);
  const pants = mat(0x273349, 0.82);
  const shoes = mat(0xeae8df, 0.62);
  const orange = mat(0xf07928, 0.6);
  const yellow = mat(0xe5ae36, 0.65);

  box(avatar, [0.88, 1.12, 0.66], [0, 1.42, 0], black);
  box(avatar, [0.91, 0.105, 0.68], [0, 1.51, 0.345], orange);
  box(avatar, [0.91, 0.06, 0.68], [0, 1.34, 0.347], white);
  box(avatar, [0.91, 0.11, 0.68], [0, 1.21, 0.348], yellow);
  box(avatar, [0.84, 0.17, 0.63], [0, 0.82, 0], pants);
  for (const side of [-1, 1]) {
    box(avatar, [0.36, 0.64, 0.35], [side * 0.24, 0.43, 0], pants);
    const shoe = sphere(avatar, [0.34, 0.2, 0.42], [side * 0.24, 0.13, 0.11], shoes);
    shoe.scale.z = 0.42;
    const sleeve = sphere(avatar, [0.24, 0.47, 0.3], [side * 0.52, 1.65, 0], black);
    box(avatar, [0.32, 0.09, 0.34], [side * 0.52, 1.42, 0.02], orange);
    box(avatar, [0.32, 0.05, 0.34], [side * 0.52, 1.33, 0.02], white);
    cylinder(avatar, 0.13, 0.16, 0.7, [side * 0.55, 1.0, 0], skin, 12);
    sphere(avatar, [0.2, 0.18, 0.2], [side * 0.55, 0.64, 0.01], skin);
    sphere(avatar, [0.17, 0.2, 0.13], [side * 0.71, 2.66, 0], skin);
  }
  cylinder(avatar, 0.14, 0.17, 0.28, [0, 2.13, 0], skin, 14);
  sphere(avatar, [0.65, 0.75, 0.59], [0, 2.84, 0], skin, 24);
  sphere(avatar, [0.68, 0.4, 0.61], [-0.04, 3.23, -0.02], black, 24);
  sphere(avatar, [0.25, 0.22, 0.23], [-0.08, 3.56, -0.1], black, 16);

  for (const side of [-1, 1]) {
    sphere(avatar, [0.1, 0.14, 0.09], [side * 0.24, 2.91, 0.54], ink, 16);
    sphere(avatar, [0.035, 0.04, 0.025], [side * 0.265, 2.965, 0.625], white, 12);
    cylinder(avatar, 0.035, 0.035, 0.28, [side * 0.24, 3.12, 0.54], ink, 8).rotation.z = Math.PI / 2;
    sphere(avatar, [0.16, 0.12, 0.04], [side * 0.37, 2.68, 0.51], blush, 16);
  }
  sphere(avatar, [0.12, 0.075, 0.035], [0, 2.65, 0.57], ink, 16);

  player.userData.avatar = avatar;
  return player;
}

function addLamp(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  cylinder(group, 0.055, 0.09, 4.2, [0, 2.1, 0], mat(0x363a37, 0.62), 8);
  cylinder(group, 0.04, 0.045, 1.05, [0.39, 4.1, 0], mat(0x363a37, 0.62), 8).rotation.z = Math.PI / 2;
  sphere(group, [0.22, 0.13, 0.18], [0.78, 3.93, 0], lampMaterial, 12);
  world.add(group);
  const point = new THREE.PointLight(0xffc47b, 22, 13, 2);
  point.position.set(x + 0.78, 3.8, z);
  point.castShadow = false;
  scene.add(point);
  lamps.push({ mesh: point, base: 22 });
}

function addSteam(x, z) {
  const group = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const puffMat = new THREE.MeshBasicMaterial({ color: 0xe4dfd3, transparent: true, opacity: 0.14, depthWrite: false });
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.35 + i * 0.025, 10, 8), puffMat);
    puff.position.set(Math.sin(i * 2) * 0.22, i * 0.29, Math.cos(i) * 0.11);
    group.add(puff);
  }
  group.position.set(x, 2.3, z);
  group.userData.offset = Math.random() * 5;
  world.add(group);
  steamPuffs.push(group);
}

function buildTown() {
  addRoads();
  shopData.forEach(createBuilding);

  const houseRows = [
    [-50, -42, 0xc1ab84], [50, -42, 0x8c9b7b], [-51, 32, 0xa58573], [51, 34, 0xb8a270],
    [-36, 47, 0x8b9c8a], [36, 48, 0xb09b79], [-49, 8, 0x9b8d76], [49, 8, 0x8c9a82],
  ];
  houseRows.forEach(([x, z, color], i) => createBuilding({
    name: `Rumah Warga ${i + 1}`, type: "RUMAH WARGA", x, z, turn: x < 0 ? Math.PI / 2 : -Math.PI / 2,
    color, sign: "#626d57", w: 6.8, d: 6.5, h: 4.1, house: true,
  }));

  for (const n of [-5, -1, 3, 7]) {
    addLamp(-8.7, n * 5.6);
    addLamp(8.7, n * 5.6);
    addLamp(n * 5.6, -8.7);
    addLamp(n * 5.6, 8.7);
  }
  addSteam(-22, -18);
  addSteam(22, 19);

  for (let i = 0; i < 8; i++) {
    const treeX = i % 2 ? -13.5 : 13.5;
    const treeZ = -32 + Math.floor(i / 2) * 18;
    cylinder(world, 0.12, 0.2, 1.2, [treeX, 0.58, treeZ], mat(0x65513c), 7);
    sphere(world, [1.2, 1.65, 1.1], [treeX, 2.05, treeZ], mat(i % 2 ? 0x51614a : 0x66704b), 12);
  }

  destinations.push({ name: "Jalan Kenanga", x: 0, z: 0 });
}

function makeRain() {
  const count = 850;
  const positions = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const x = THREE.MathUtils.randFloatSpread(55);
    const y = THREE.MathUtils.randFloat(1, 27);
    const z = THREE.MathUtils.randFloatSpread(55);
    positions.set([x, y, z, x - 0.08, y - 0.65, z], i * 6);
    rainPositions.push({ offset: i * 6, x, y, z, speed: THREE.MathUtils.randFloat(9, 17) });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const rain = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0xb9cbd2, transparent: true, opacity: 0.43 }));
  rain.visible = false;
  scene.add(rain);
  return rain;
}

buildTown();
const player = makeDzaky();
const rain = makeRain();
const starsGeometry = new THREE.BufferGeometry();
const starPositions = new Float32Array(300 * 3);
for (let i = 0; i < 300; i++) {
  starPositions[i * 3] = THREE.MathUtils.randFloatSpread(360);
  starPositions[i * 3 + 1] = THREE.MathUtils.randFloat(32, 110);
  starPositions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(360);
}
starsGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starsGeometry, new THREE.PointsMaterial({ color: 0xffefcb, size: 0.35, transparent: true, opacity: 0.8 }));
stars.visible = false;
scene.add(stars);

function setTimeOfDay(time) {
  currentTime = time;
  const colors = palette[time];
  skyMaterial.uniforms.top.value.setHex(colors.sky);
  skyMaterial.uniforms.horizon.value.setHex(colors.horizon);
  scene.fog.color.setHex(colors.fog);
  scene.fog.density = currentWeather === "fog" ? colors.density * 2.3 : colors.density;
  sunLight.color.setHex(colors.sun);
  sunLight.intensity = colors.intensity;
  hemiLight.intensity = colors.hemi;
  stars.visible = time === "night";
  lamps.forEach(({ mesh, base }) => { mesh.intensity = time === "day" ? 2 : base; });
  clock.textContent = colors.time;
  document.querySelectorAll(".time-button").forEach((button) => button.classList.toggle("active", button.dataset.time === time));
  showToast(time === "day" ? "Siang yang teduh" : time === "dusk" ? "Sore mulai turun" : "Malam di Kota Dzaky");
}

function setWeather(weather) {
  currentWeather = weather;
  rain.visible = weather === "rain";
  const colors = palette[currentTime];
  scene.fog.density = weather === "fog" ? colors.density * 2.3 : colors.density;
  weatherLabel.textContent = weather === "rain" ? "HUJAN DI KOTA" : weather === "fog" ? "KABUT TIPIS" : "UDARA TENANG";
  document.querySelectorAll(".weather-button").forEach((button) => button.classList.toggle("active", button.dataset.weather === weather));
  showToast(weather === "rain" ? "Hujan turun, jalanan basah" : weather === "fog" ? "Kabut menyelimuti jalan" : "Cuaca cerah");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 1900);
}

function updateCamera(delta) {
  const horizontal = Math.cos(pitch) * cameraDistance;
  moveTarget.set(
    player.position.x + Math.sin(yaw) * horizontal,
    2.2 + Math.sin(pitch) * cameraDistance + 0.7,
    player.position.z - Math.cos(yaw) * horizontal,
  );
  camera.position.lerp(moveTarget, 1 - Math.exp(-5 * delta));
  const target = new THREE.Vector3(player.position.x, 2.05, player.position.z);
  camera.lookAt(target);
}

function updateMovement(delta) {
  if (!isPlaying) return;
  const forward = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - touchStick.y;
  const sideways = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) + touchStick.x;
  const length = Math.hypot(forward, sideways);
  if (!length) return;
  const speed = (keys.has("ShiftLeft") ? 7.2 : 4.8) * delta / length;
  const dx = (Math.sin(yaw) * forward + Math.cos(yaw) * sideways) * speed;
  const dz = (Math.cos(yaw) * forward - Math.sin(yaw) * sideways) * speed;
  const nextX = THREE.MathUtils.clamp(player.position.x + dx, -72, 72);
  const nextZ = THREE.MathUtils.clamp(player.position.z + dz, -72, 72);
  const blocked = shopData.some((place) => {
    const halfW = place.w / 2 + 1.2;
    const halfD = place.d / 2 + 1.2;
    const localX = nextX - place.x;
    const localZ = nextZ - place.z;
    const cos = Math.cos(-place.turn);
    const sin = Math.sin(-place.turn);
    return Math.abs(localX * cos - localZ * sin) < halfW && Math.abs(localX * sin + localZ * cos) < halfD;
  });
  if (!blocked) player.position.set(nextX, 0, nextZ);
  player.rotation.y = Math.atan2(dx, dz);
  player.userData.avatar.position.y = Math.abs(Math.sin(performance.now() * 0.012)) * (length ? 0.055 : 0.008);
}

function updateLocation() {
  const nearby = destinations.reduce((closest, place) => {
    const distance = Math.hypot(player.position.x - place.x, player.position.z - place.z);
    return distance < closest.distance ? { place, distance } : closest;
  }, { place: destinations[0], distance: Infinity });
  locationName.textContent = nearby.distance < 11 ? nearby.place.name : "Jalan Kenanga";
  document.querySelectorAll(".destination").forEach((button) => button.classList.toggle("active", button.dataset.destination === locationName.textContent));
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clockTick.getDelta(), 0.04);
  const elapsed = clockTick.elapsedTime;
  updateMovement(delta);
  updateCamera(delta);
  updateLocation();

  steamPuffs.forEach((group) => {
    group.children.forEach((puff, i) => {
      const phase = elapsed * 0.75 + group.userData.offset + i * 0.5;
      puff.position.y = i * 0.29 + Math.sin(phase) * 0.14;
      puff.position.x = Math.sin(phase * 0.7 + i) * 0.25;
      puff.material.opacity = 0.08 + Math.sin(phase) * 0.04;
    });
  });
  if (rain.visible) {
    const attr = rain.geometry.attributes.position;
    for (const drop of rainPositions) {
      drop.y -= drop.speed * delta;
      if (drop.y < 0.5) drop.y = THREE.MathUtils.randFloat(15, 28);
      attr.array[drop.offset + 1] = drop.y;
      attr.array[drop.offset + 4] = drop.y - 0.65;
    }
    attr.needsUpdate = true;
    rain.position.set(player.position.x, 0, player.position.z);
  }
  renderer.render(scene, camera);
}

function startGame() {
  isPlaying = true;
  document.querySelector("#game").classList.add("playing");
  introPanel.classList.add("dismissed");
  destinationPanel.classList.add("mobile-open");
  document.querySelector(".location-card").style.display = "flex";
  document.querySelector(".crosshair").style.display = "block";
  showToast("Selamat datang di Kota Dzaky");
}

document.querySelector("#startButton").addEventListener("click", startGame);
document.querySelectorAll(".time-button").forEach((button) => button.addEventListener("click", () => setTimeOfDay(button.dataset.time)));
document.querySelectorAll(".weather-button").forEach((button) => button.addEventListener("click", () => setWeather(button.dataset.weather)));
document.querySelectorAll(".destination").forEach((button) => {
  button.addEventListener("click", () => {
    const place = destinations.find((item) => item.name === button.dataset.destination);
    if (!place) return;
    player.position.set(place.x + (place.x < 0 ? 5 : -5), 0, place.z + (place.z < 0 ? 6 : -6));
    isPlaying = true;
    introPanel.classList.add("dismissed");
    showToast(`Tiba di ${place.name}`);
  });
});

window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  if (event.code === "Digit1") setTimeOfDay("day");
  if (event.code === "Digit2") setTimeOfDay("dusk");
  if (event.code === "Digit3") setTimeOfDay("night");
  if (event.code === "KeyF") setWeather(currentWeather === "fog" ? "clear" : "fog");
  if (event.code === "KeyR") setWeather(currentWeather === "rain" ? "clear" : "rain");
  if (event.code === "Escape") {
    isPlaying = false;
    document.querySelector("#game").classList.remove("playing");
    destinationPanel.classList.remove("mobile-open");
    touchStick.x = 0;
    touchStick.y = 0;
    introPanel.classList.remove("dismissed");
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.code));
window.addEventListener("blur", () => keys.clear());
canvas.addEventListener("pointerdown", (event) => { drag = true; lastPointer = { x: event.clientX, y: event.clientY }; canvas.setPointerCapture(event.pointerId); });
canvas.addEventListener("pointerup", () => { drag = false; });
canvas.addEventListener("pointermove", (event) => {
  if (!drag) return;
  yaw -= (event.clientX - lastPointer.x) * 0.004;
  pitch = THREE.MathUtils.clamp(pitch + (event.clientY - lastPointer.y) * 0.003, -0.05, 0.56);
  lastPointer = { x: event.clientX, y: event.clientY };
});
canvas.addEventListener("wheel", (event) => {
  cameraDistance = THREE.MathUtils.clamp(cameraDistance + event.deltaY * 0.008, 5.5, 15);
}, { passive: true });
document.querySelector("#fullscreenButton").addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.querySelector("#game").requestFullscreen();
  } catch (error) {
    showToast("Mode layar penuh tidak tersedia di browser ini");
  }
});

const joystick = document.querySelector("#joystick");
const joystickThumb = joystick.querySelector(".joystick-thumb");
function updateJoystick(event) {
  const bounds = joystick.getBoundingClientRect();
  const radius = 28;
  const dx = event.clientX - (bounds.left + bounds.width / 2);
  const dy = event.clientY - (bounds.top + bounds.height / 2);
  const distance = Math.hypot(dx, dy);
  const scale = distance > radius ? radius / distance : 1;
  const x = dx * scale;
  const y = dy * scale;
  touchStick.x = x / radius;
  touchStick.y = y / radius;
  joystickThumb.style.transform = `translate(${x}px, ${y}px)`;
}
joystick.addEventListener("pointerdown", (event) => {
  if (!isPlaying) return;
  touchStick.active = true;
  touchStick.pointerId = event.pointerId;
  joystick.setPointerCapture(event.pointerId);
  updateJoystick(event);
});
joystick.addEventListener("pointermove", (event) => {
  if (touchStick.active && touchStick.pointerId === event.pointerId) updateJoystick(event);
});
function releaseJoystick(event) {
  if (touchStick.pointerId !== event.pointerId) return;
  touchStick.active = false;
  touchStick.pointerId = null;
  touchStick.x = 0;
  touchStick.y = 0;
  joystickThumb.style.transform = "";
}
joystick.addEventListener("pointerup", releaseJoystick);
joystick.addEventListener("pointercancel", releaseJoystick);
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
});

try {
  setTimeOfDay("dusk");
  setWeather("clear");
  updateCamera(1);
  loading.classList.add("done");
  animate();
} catch (error) {
  console.error(error);
  loading.classList.add("done");
  errorMessage.hidden = false;
}
