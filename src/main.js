import "./style.css";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import GUI from "lil-gui";

const canvas = document.querySelector("#scene");
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x05070f, 12, 60);

const renderer = new THREE.WebGLRenderer({ antialias: true, canvas });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x05070f, 1);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(14, 16, 18);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 6, 0);

scene.add(new THREE.AmbientLight(0xffffff, 0.45));
const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
keyLight.position.set(10, 18, 6);
scene.add(keyLight);

const towerGroup = new THREE.Group();
scene.add(towerGroup);

const params = {
  floors: 36,
  totalHeight: 18,
  baseSize: 6,
  slabThickness: 0.35,
  twistMin: -45,
  twistMax: 85,
  twistGradient: "Ease In-Out",
  scaleMin: 0.55,
  scaleMax: 1.0,
  scaleGradient: "Ease Out",
  colorBottom: "#1a8cff",
  colorTop: "#ffcc70"
};

const gradientMap = {
  Linear: (t) => t,
  "Ease In": (t) => t * t,
  "Ease Out": (t) => 1 - (1 - t) * (1 - t),
  "Ease In-Out": (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
};

let slabMesh = null;

function buildTower() {
  towerGroup.clear();

  const floors = Math.max(1, Math.round(params.floors));
  const step = params.totalHeight / floors;
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({
    roughness: 0.35,
    metalness: 0.15,
    vertexColors: true
  });

  slabMesh = new THREE.InstancedMesh(geometry, material, floors);
  slabMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const tempMatrix = new THREE.Matrix4();
  const tempPosition = new THREE.Vector3();
  const tempQuaternion = new THREE.Quaternion();
  const tempScale = new THREE.Vector3();

  const colorBottom = new THREE.Color(params.colorBottom);
  const colorTop = new THREE.Color(params.colorTop);

  for (let i = 0; i < floors; i += 1) {
    const t = floors === 1 ? 0 : i / (floors - 1);
    const twistT = gradientMap[params.twistGradient](t);
    const scaleT = gradientMap[params.scaleGradient](t);

    const twist = THREE.MathUtils.degToRad(
      THREE.MathUtils.lerp(params.twistMin, params.twistMax, twistT)
    );
    const scale = THREE.MathUtils.lerp(params.scaleMin, params.scaleMax, scaleT);

    tempPosition.set(0, i * step - params.totalHeight / 2 + params.slabThickness / 2, 0);
    tempQuaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), twist);
    tempScale.set(params.baseSize * scale, params.slabThickness, params.baseSize * scale);

    tempMatrix.compose(tempPosition, tempQuaternion, tempScale);
    slabMesh.setMatrixAt(i, tempMatrix);

    const slabColor = colorBottom.clone().lerp(colorTop, t);
    slabMesh.setColorAt(i, slabColor);
  }

  slabMesh.instanceColor.needsUpdate = true;
  slabMesh.instanceMatrix.needsUpdate = true;

  towerGroup.add(slabMesh);
}

function resize() {
  const { innerWidth, innerHeight } = window;
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);

const gui = new GUI({ width: 320, title: "Tower Controls" });

const structureFolder = gui.addFolder("Structure");
structureFolder.add(params, "floors", 1, 120, 1).onFinishChange(buildTower);
structureFolder.add(params, "totalHeight", 4, 40, 0.1).onFinishChange(buildTower);
structureFolder.add(params, "baseSize", 2, 14, 0.1).onFinishChange(buildTower);
structureFolder.add(params, "slabThickness", 0.1, 1.2, 0.05).onFinishChange(buildTower);

const twistFolder = gui.addFolder("Twist Gradient");
twistFolder.add(params, "twistMin", -180, 180, 1).onFinishChange(buildTower);
twistFolder.add(params, "twistMax", -180, 180, 1).onFinishChange(buildTower);
twistFolder.add(params, "twistGradient", Object.keys(gradientMap)).onFinishChange(buildTower);

const scaleFolder = gui.addFolder("Scale Gradient");
scaleFolder.add(params, "scaleMin", 0.1, 2.0, 0.01).onFinishChange(buildTower);
scaleFolder.add(params, "scaleMax", 0.1, 2.0, 0.01).onFinishChange(buildTower);
scaleFolder.add(params, "scaleGradient", Object.keys(gradientMap)).onFinishChange(buildTower);

const colorFolder = gui.addFolder("Color Gradient");
colorFolder.addColor(params, "colorBottom").onChange(buildTower);
colorFolder.addColor(params, "colorTop").onChange(buildTower);

buildTower();
resize();

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();
