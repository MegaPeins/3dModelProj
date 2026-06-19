import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let scene, camera, renderer, controls;
let brainGroup = new THREE.Group();
let selectedObject = null;

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const brainData = {
  frontal: {
    title: "Лобная доля",
    desc: "Отвечает за осознанные движения, речь, планирование, принятие решений и абстрактное мышление."
  },
  parietal: {
    title: "Теменная доля",
    desc: "Обрабатывает сенсорную информацию: осязание, давление, боль, температуру, а также отвечает за пространственную ориентацию."
  },
  occipital: {
    title: "Затылочная доля",
    desc: "Главный зрительный центр. Воспринимает и детально обрабатывает всю поступающую от глаз информацию."
  },
  temporal: {
    title: "Височная доля",
    desc: "Управляет слухом, восприятием речи, участвует в механизмах памяти и распознавания лиц."
  },
  cingulate: {
    title: "Поясная извилина",
    desc: "Важнейшая часть лимбической системы. Регулирует эмоции, поведение, внимание и вегетативные функции."
  },
  corpus: {
    title: "Мозолистое тело",
    desc: "Сплетение нервных волокон, соединяющее правое и левое полушария для координации и обмена информацией между ними."
  },
  subcortical: {
    title: "Подкорковые структуры",
    desc: "Глубинные зоны мозга, участвующие в регуляции базовых рефлексов, эмоций и моторного контроля."
  },
  default: {
    title: "Анатомическая зона",
    desc: "Мелкая структура коры головного мозга, извилина или борозда, отвечающая за детализированное управление нейронными связями."
  }
};

function init() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f141d);

  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 2, 5);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.getElementById('canvas').appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.rotateSpeed = 0.7;
  controls.minDistance = 2;
  controls.maxDistance = 10;
  controls.zoomSpeed = 1;

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 10, 7);
  scene.add(directionalLight);

  createBrainModel();
  animate();
  window.addEventListener('resize', onWindowResize);
  window.addEventListener('click', onPointerDown);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function createBrainModel() {
  const loader = new GLTFLoader();

  loader.load('model/scene.gltf', function (gltf) {
    const loadedModel = gltf.scene;

    loadedModel.rotation.x = -Math.PI / 2;

    while (loadedModel.children.length > 0) {
      const child = loadedModel.children[0];
      if (child.isMesh) {
        if (child.material) {
          child.material.roughness = 0.2;
          child.material.metalness = 0.1;
        }
      }
      brainGroup.add(child);
    }

    const box = new THREE.Box3().setFromObject(brainGroup);
    const center = box.getCenter(new THREE.Vector3());
    brainGroup.children.forEach((child) => {
      child.position.sub(center);
    });

    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);

    const targetScale = 2.5 / maxDim;
    brainGroup.scale.set(targetScale, targetScale, targetScale);

    scene.add(brainGroup);

  }, undefined, function (error) {
    console.error('Ошибка загрузки модели мозга:', error);
  });
}

function getBrainInfo(meshName) {
  const nameLower = meshName.toLowerCase();

  if (nameLower.includes('frontal')) return brainData.frontal;
  if (nameLower.includes('parietal') || nameLower.includes('post_central') || nameLower.includes('precuneus')) return brainData.parietal;
  if (nameLower.includes('occipital') || nameLower.includes('cuneus') || nameLower.includes('lingual')) return brainData.occipital;
  if (nameLower.includes('temporal') || nameLower.includes('fusiform') || nameLower.includes('parahippocampal')) return brainData.temporal;
  if (nameLower.includes('cingulate')) return brainData.cingulate;
  if (nameLower.includes('callosum')) return brainData.corpus;
  if (nameLower.includes('subcortical')) return brainData.subcortical;

  return brainData.default;
}

function onPointerDown(event) {
  if (event.target.tagName !== 'CANVAS') return;

  const rect = renderer.domElement.getBoundingClientRect();

  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const intersects = raycaster.intersectObjects(brainGroup.children, true);

  if (intersects.length > 0) {
    const hitObject = intersects[0].object;

    if (selectedObject && selectedObject.material && selectedObject.material.emissive) {
      selectedObject.material.emissive.setHex(0x000000);
    }

    selectedObject = hitObject;
    if (selectedObject.material && selectedObject.material.emissive) {
      selectedObject.material.emissive.setHex(0x333333);
    }

    const info = getBrainInfo(hitObject.name);

    document.getElementById('title').innerText = info.title;
    document.getElementById('desc').innerText = info.desc;
    document.getElementById('info').classList.add('active');
  } else {
    if (selectedObject && selectedObject.material && selectedObject.material.emissive) {
      selectedObject.material.emissive.setHex(0x000000);
      selectedObject = null;
    }
    document.getElementById('info').classList.remove('active');
  }
}

init();