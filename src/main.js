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
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(14, 16, 18);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 6, 0);

scene.add(new THREE.AmbientLight(0xffffff, 0.65));
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x2a2f4a, 0.7);
scene.add(hemiLight);
const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
keyLight.position.set(12, 18, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 80;
keyLight.shadow.camera.left = -25;
keyLight.shadow.camera.right = 25;
keyLight.shadow.camera.top = 25;
keyLight.shadow.camera.bottom = -25;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
fillLight.position.set(-10, 10, -8);
scene.add(fillLight);

const grid = new THREE.GridHelper(60, 60, 0xb9b9b9, 0xb9b9b9);
grid.material.opacity = 0.35;
grid.material.transparent = true;
scene.add(grid);

const towerGroup = new THREE.Group();
scene.add(towerGroup);

const params = {
  floors: 36,
  totalHeight: 18,
  baseSize: 6,
  slabThickness: 0.35,
  floorSides: 6,
  rotationMin: -45,
  rotationMax: 85,
  rotationGradient: "Ease In-Out",
  enableRotationCurve: false,
  scaleMin: 0.55,
  scaleMax: 1.0,
  scaleGradient: "Ease Out",
  enableScaleCurve: false,
  colorBottom: "#1a8cff",
  colorTop: "#ffcc70",
  background: "#05070f",
  shadows: true
};

const gradientMap = {
  Linear: (t) => t,
  "Ease In": (t) => t * t,
  "Ease Out": (t) => 1 - (1 - t) * (1 - t),
  "Ease In-Out": (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
};

function createCurve(p1, p2) {
  return {
    p1: { x: p1.x, y: p1.y },
    p2: { x: p2.x, y: p2.y },
    samples: []
  };
}

function bezierPoint(t, p0, p1, p2, p3) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return uuu * p0 + 3 * uu * t * p1 + 3 * u * tt * p2 + ttt * p3;
}

function updateCurveSamples(curve) {
  const samples = [];
  const steps = 200;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = bezierPoint(t, 0, curve.p1.x, curve.p2.x, 1);
    const y = bezierPoint(t, 0, curve.p1.y, curve.p2.y, 1);
    samples.push({ x, y });
  }
  samples.sort((a, b) => a.x - b.x);
  curve.samples = samples;
}

function mapCurveValue(curve, x) {
  const samples = curve.samples;
  if (!samples.length) {
    return x;
  }
  if (x <= samples[0].x) {
    return samples[0].y;
  }
  const last = samples[samples.length - 1];
  if (x >= last.x) {
    return last.y;
  }
  for (let i = 0; i < samples.length - 1; i += 1) {
    const a = samples[i];
    const b = samples[i + 1];
    if (x >= a.x && x <= b.x) {
      const span = b.x - a.x || 1;
      const localT = (x - a.x) / span;
      return a.y + (b.y - a.y) * localT;
    }
  }
  return x;
}

const rotationCurve = createCurve({ x: 0.25, y: 0.05 }, { x: 0.75, y: 0.95 });
const scaleCurve = createCurve({ x: 0.2, y: 0.0 }, { x: 0.8, y: 1.0 });
updateCurveSamples(rotationCurve);
updateCurveSamples(scaleCurve);

function buildTower() {
  towerGroup.clear();

  const floors = Math.max(1, Math.round(params.floors));
  const step = params.totalHeight / floors;
  const floorSides = Math.max(3, Math.round(params.floorSides));
  const geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, floorSides, 1, false);
  const tempPosition = new THREE.Vector3();
  const tempQuaternion = new THREE.Quaternion();
  const tempScale = new THREE.Vector3();

  const colorBottom = new THREE.Color(params.colorBottom);
  const colorTop = new THREE.Color(params.colorTop);

  for (let i = 0; i < floors; i += 1) {
    const t = floors === 1 ? 0 : i / (floors - 1);
    const rotationT = params.enableRotationCurve
      ? mapCurveValue(rotationCurve, t)
      : gradientMap[params.rotationGradient](t);
    const scaleT = params.enableScaleCurve
      ? mapCurveValue(scaleCurve, t)
      : gradientMap[params.scaleGradient](t);

    const rotation = THREE.MathUtils.degToRad(
      THREE.MathUtils.lerp(params.rotationMin, params.rotationMax, rotationT)
    );
    const scale = THREE.MathUtils.lerp(params.scaleMin, params.scaleMax, scaleT);

    tempPosition.set(0, i * step - params.totalHeight / 2 + params.slabThickness / 2, 0);
    tempQuaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
    tempScale.set(params.baseSize * scale, params.slabThickness, params.baseSize * scale);

    const slabColor = colorBottom.clone().lerp(colorTop, t);
    const material = new THREE.MeshStandardMaterial({
      color: slabColor,
      roughness: 0.35,
      metalness: 0.15
    });
    const slab = new THREE.Mesh(geometry, material);
    slab.castShadow = params.shadows;
    slab.receiveShadow = params.shadows;
    slab.position.copy(tempPosition);
    slab.quaternion.copy(tempQuaternion);
    slab.scale.copy(tempScale);
    towerGroup.add(slab);
  }

  grid.position.y = -params.totalHeight / 2;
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
structureFolder.add(params, "floorSides", 3, 30, 1).onFinishChange(buildTower);

const rotationFolder = gui.addFolder("Rotation Gradient");
rotationFolder.add(params, "rotationMin", -180, 180, 1).onFinishChange(buildTower);
rotationFolder.add(params, "rotationMax", -180, 180, 1).onFinishChange(buildTower);
rotationFolder.add(params, "rotationGradient", Object.keys(gradientMap)).onFinishChange(buildTower);
const rotationCurveController = rotationFolder.add(params, "enableRotationCurve").onChange((value) => {
  buildTower();
  if (value) {
    openCurveEditor("rotation");
  } else {
    closeCurveEditor("rotation");
  }
});

const scaleFolder = gui.addFolder("Scale Gradient");
scaleFolder.add(params, "scaleMin", 0.1, 2.0, 0.01).onFinishChange(buildTower);
scaleFolder.add(params, "scaleMax", 0.1, 2.0, 0.01).onFinishChange(buildTower);
scaleFolder.add(params, "scaleGradient", Object.keys(gradientMap)).onFinishChange(buildTower);
const scaleCurveController = scaleFolder.add(params, "enableScaleCurve").onChange((value) => {
  buildTower();
  if (value) {
    openCurveEditor("scale");
  } else {
    closeCurveEditor("scale");
  }
});

const colorFolder = gui.addFolder("Color Gradient");
colorFolder.addColor(params, "colorBottom").onChange(buildTower);
colorFolder.addColor(params, "colorTop").onChange(buildTower);

const sceneFolder = gui.addFolder("Scene");
sceneFolder.addColor(params, "background").onChange((value) => {
  renderer.setClearColor(value, 1);
});
sceneFolder.add(params, "shadows").onChange((value) => {
  renderer.shadowMap.enabled = value;
  keyLight.castShadow = value;
  buildTower();
});

const curveModal = document.querySelector("#curve-editor");
const rotationCard = document.querySelector('[data-curve="rotation"]');
const scaleCard = document.querySelector('[data-curve="scale"]');
const rotationCanvas = document.querySelector("#rotation-curve-canvas");
const scaleCanvas = document.querySelector("#scale-curve-canvas");
const rotationClose = document.querySelector("#rotation-curve-close");
const scaleClose = document.querySelector("#scale-curve-close");

const curveEditors = {
  rotation: {
    type: "rotation",
    curve: rotationCurve,
    card: rotationCard,
    header: rotationCard.querySelector(".curve-header"),
    canvas: rotationCanvas,
    ctx: rotationCanvas.getContext("2d"),
    dragging: null,
    cardDrag: null
  },
  scale: {
    type: "scale",
    curve: scaleCurve,
    card: scaleCard,
    header: scaleCard.querySelector(".curve-header"),
    canvas: scaleCanvas,
    ctx: scaleCanvas.getContext("2d"),
    dragging: null,
    cardDrag: null
  }
};

const curveCards = [rotationCard, scaleCard];

function toCanvas(canvas, point) {
  const padding = 24;
  const width = canvas.width - padding * 2;
  const height = canvas.height - padding * 2;
  return {
    x: padding + point.x * width,
    y: padding + (1 - point.y) * height
  };
}

function toCurveSpace(canvas, point) {
  const padding = 24;
  const width = canvas.width - padding * 2;
  const height = canvas.height - padding * 2;
  return {
    x: THREE.MathUtils.clamp((point.x - padding) / width, 0, 1),
    y: THREE.MathUtils.clamp(1 - (point.y - padding) / height, 0, 1)
  };
}

function drawCurveEditor(editor) {
  const { canvas, ctx, curve } = editor;
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#e7e1d8";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(0, 0, 0, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i += 1) {
    const t = i / 6;
    const v = toCanvas(canvas, { x: t, y: t });
    ctx.beginPath();
    ctx.moveTo(v.x, 24);
    ctx.lineTo(v.x, height - 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, v.y);
    ctx.lineTo(width - 24, v.y);
    ctx.stroke();
  }

  const start = toCanvas(canvas, { x: 0, y: 0 });
  const end = toCanvas(canvas, { x: 1, y: 1 });
  const p1 = toCanvas(canvas, curve.p1);
  const p2 = toCanvas(canvas, curve.p2);

  ctx.strokeStyle = "rgba(203, 64, 60, 0.8)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 200; i += 1) {
    const t = i / 200;
    const x = bezierPoint(t, 0, curve.p1.x, curve.p2.x, 1);
    const y = bezierPoint(t, 0, curve.p1.y, curve.p2.y, 1);
    const p = toCanvas(canvas, { x, y });
    if (i === 0) {
      ctx.moveTo(p.x, p.y);
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();

  const handleStyle = (point) => {
    const p = toCanvas(canvas, point);
    ctx.fillStyle = "#fdfcf9";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#1a1a1a";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  };
  handleStyle(curve.p1);
  handleStyle(curve.p2);
}

function hitTestHandle(editor, point) {
  const { canvas, curve } = editor;
  const handleRadius = 12;
  const p1 = toCanvas(canvas, curve.p1);
  const p2 = toCanvas(canvas, curve.p2);
  const dist1 = Math.hypot(point.x - p1.x, point.y - p1.y);
  const dist2 = Math.hypot(point.x - p2.x, point.y - p2.y);
  if (dist1 <= handleRadius) {
    return "p1";
  }
  if (dist2 <= handleRadius) {
    return "p2";
  }
  return null;
}

function openCurveEditor(type) {
  const editor = curveEditors[type];
  editor.card.classList.remove("hidden");
  curveModal.classList.remove("hidden");
  curveModal.setAttribute("aria-hidden", "false");
  if (!editor.card.dataset.positioned) {
    editor.card.style.transform = "translate(-50%, -50%)";
    editor.card.style.left = type === "rotation" ? "35%" : "65%";
    editor.card.style.top = "50%";
    editor.card.dataset.positioned = "true";
  }
  drawCurveEditor(editor);
}

function closeCurveEditor(type) {
  const editor = curveEditors[type];
  editor.card.classList.add("hidden");
  editor.dragging = null;
  editor.cardDrag = null;
  const allHidden = curveCards.every((card) => card.classList.contains("hidden"));
  if (allHidden) {
    curveModal.classList.add("hidden");
    curveModal.setAttribute("aria-hidden", "true");
  }
}

function attachCurveHandlers(editor) {
  const { canvas, curve } = editor;

  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    editor.dragging = hitTestHandle(editor, point);
    if (editor.dragging) {
      canvas.style.cursor = "grabbing";
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (editor.dragging) {
      const normalized = toCurveSpace(canvas, point);
      curve[editor.dragging].x = normalized.x;
      curve[editor.dragging].y = normalized.y;
      updateCurveSamples(curve);
      drawCurveEditor(editor);
      buildTower();
      return;
    }
    const hovering = hitTestHandle(editor, point);
    canvas.style.cursor = hovering ? "grab" : "default";
  });

  canvas.addEventListener("pointerup", (event) => {
    editor.dragging = null;
    canvas.style.cursor = "default";
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener("pointerleave", () => {
    editor.dragging = null;
    canvas.style.cursor = "default";
  });

  editor.header.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) {
      return;
    }
    const rect = editor.card.getBoundingClientRect();
    editor.cardDrag = {
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top
    };
    editor.header.setPointerCapture(event.pointerId);
  });

  editor.header.addEventListener("pointermove", (event) => {
    if (!editor.cardDrag) {
      return;
    }
    editor.card.style.transform = "none";
    editor.card.style.left = `${event.clientX - editor.cardDrag.offsetX}px`;
    editor.card.style.top = `${event.clientY - editor.cardDrag.offsetY}px`;
  });

  editor.header.addEventListener("pointerup", (event) => {
    editor.cardDrag = null;
    if (editor.header.hasPointerCapture(event.pointerId)) {
      editor.header.releasePointerCapture(event.pointerId);
    }
  });
}

attachCurveHandlers(curveEditors.rotation);
attachCurveHandlers(curveEditors.scale);

rotationClose.addEventListener("click", () => {
  params.enableRotationCurve = false;
  rotationCurveController.updateDisplay();
  closeCurveEditor("rotation");
  buildTower();
});

scaleClose.addEventListener("click", () => {
  params.enableScaleCurve = false;
  scaleCurveController.updateDisplay();
  closeCurveEditor("scale");
  buildTower();
});

buildTower();
resize();

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();
