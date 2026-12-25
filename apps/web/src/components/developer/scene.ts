// A hard drive, drawn once and then only when it moves, so it costs nothing while it stands still.
import gsap from 'gsap';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

type Paint = (c: CanvasRenderingContext2D, width: number, height: number) => void;

/** A picture drawn in code, for print and engraving. */
function picture(width: number, height: number, paint: Paint, color = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

/** A flat sheet with round corners, for a label or a printed face. */
function sheet(width: number, height: number, radius: number, material: THREE.Material): THREE.Mesh {
  const [x, y, r] = [width / 2, height / 2, radius];
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const geometry = new THREE.ShapeGeometry(shape, 12);
  const at = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / width + 0.5, at.getY(i) / height + 0.5);
  return new THREE.Mesh(geometry, material);
}

/** Fine lines in one direction, as on brushed metal. */
const brushed = (along: 'x' | 'y') =>
  picture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#808080';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const light = Math.random() > 0.5 ? 255 : 0;
      c.fillStyle = `rgba(${light},${light},${light},${Math.random() * 0.07})`;
      const [length, place, start] = [200 + Math.random() * 800, Math.random() * w, Math.random() * w - 300];
      if (along === 'x') c.fillRect(start, place, length, 1);
      else c.fillRect(place, start, 1, length);
    }
  }, false);

const REST = { x: -0.3, y: 0.45, z: 0.1 };
const LIGHT = { lamp: 0.65, room: 0.42 };
/** The part that has to fit in the picture. Without one, all of it. */
const SPAN: { x: number; y: number } | null = null;

/** A 3.5 inch hard drive. The label carries the name where the maker's name would be. */
function build(): THREE.Group {
  const [width, height, depth] = [2.4, 3.46, 0.5];
  const drive = new THREE.Group();
  const cast = new THREE.MeshStandardMaterial({ color: '#7f868c', metalness: 0.9, roughness: 0.5 });
  const cover = new THREE.MeshStandardMaterial({ color: '#c3c8cc', metalness: 1, roughness: 0.34, roughnessMap: brushed('y') });
  const dark = new THREE.MeshStandardMaterial({ color: '#23282d', metalness: 0.9, roughness: 0.4 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 5, 0.05), cast);
  body.position.z = -depth / 2;
  drive.add(body);

  // The pressed steel lid, with the round rise above the platters
  const outline = sheet(width - 0.14, height - 0.14, 0.16, cover);
  const shape = (outline.geometry as THREE.ShapeGeometry).parameters.shapes as THREE.Shape;
  outline.geometry.dispose();
  drive.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 4, curveSegments: 16 }), cover));
  const rise = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.09, 0.035, 128), cover);
  rise.rotation.x = Math.PI / 2;
  rise.position.set(0, 0.5, 0.06);
  drive.add(rise);

  for (const [x, y] of [[-1.02, 1.55], [1.02, 1.55], [-1.02, -0.1], [1.02, -0.1], [-1.02, -1.55], [1.02, -1.55]]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 40), dark);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(x, y, 0.055);
    drive.add(screw);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.032, 6), new THREE.MeshStandardMaterial({ color: '#07090b', roughness: 0.8 }));
    socket.rotation.x = Math.PI / 2;
    socket.position.set(x, y, 0.0555);
    drive.add(socket);
  }

  const print = picture(1536, 2048, (c, w, h) => {
    c.fillStyle = '#eef0f1';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#123f36';
    c.fillRect(0, 0, w, 330);
    c.fillStyle = '#ffffff';
    c.font = '700 150px Geist, "Segoe UI", sans-serif';
    c.fillText('Trafiora', 100, 215);
    c.fillStyle = '#101417';
    c.font = '700 142px Geist, "Segoe UI", sans-serif';
    c.fillText('Pranay Kumar', 100, 560);
    c.fillText('Vonamala', 100, 715);
    const rows = [['Role', 'Developer'], ['Study', 'VIT Vellore'], ['Field', 'AI and security'], ['Work', 'Infosys Springboard'], ['Based in', 'Hyderabad']];
    rows.forEach(([name, value], i) => {
      const y = 980 + i * 215;
      c.fillStyle = '#b4babe';
      c.fillRect(100, y - 130, w - 200, 4);
      c.fillStyle = '#4b545b';
      c.font = '500 76px Geist, "Segoe UI", sans-serif';
      c.fillText(name, 100, y);
      c.fillStyle = '#101417';
      c.font = '600 88px Geist, "Segoe UI", sans-serif';
      c.fillText(value, 480, y);
    });
  });
  const label = sheet(1.74, 2.32, 0.05, new THREE.MeshPhysicalMaterial({ map: print, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }));
  label.position.set(0, 0.22, 0.082);
  drive.add(label);
  // Below the platters the label lies on a spacer, so that it stays flat
  const under = new THREE.Mesh(new RoundedBoxGeometry(1.74, 2.32, 0.034, 3, 0.012), cover);
  under.position.set(0, 0.22, 0.062);
  drive.add(under);

  const sockets = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.12, 0.2, 3, 0.02), dark);
  sockets.position.set(-0.2, -height / 2 - 0.01, -0.32);
  drive.add(sockets);
  return drive;
}

/** Follows the scroll of the page and turns the object towards the pointer. Returns the way to stop. */
export function startScene(page: HTMLElement, canvas: HTMLCanvasElement, hdr: string): () => void {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stops: (() => void)[] = [];

  if (!still) {
    // The page scrolls in the window or in a pane around it, depending on the screen
    let pane = page.parentElement;
    while (pane && !(/auto|scroll/.test(getComputedStyle(pane).overflowY) && pane.scrollHeight > pane.clientHeight + 1)) pane = pane.parentElement;
    const lenis = new Lenis({ autoRaf: false, lerp: 0.11, ...(pane && pane !== document.body && pane !== document.documentElement ? { wrapper: pane, content: page } : {}) });
    const step = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add(step);
    stops.push(() => { gsap.ticker.remove(step); lenis.destroy(); });
  }

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return () => stops.forEach((stop) => stop()); // the page says everything in words too
  }
  renderer.setPixelRatio(2); // the lettering has to be sharp on every screen
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const lamp = new THREE.DirectionalLight('#ffffff', LIGHT.lamp);
  lamp.position.set(-3, 5, 6);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 4;
  lamp.shadow.bias = -0.0005;
  scene.add(lamp);

  let gone = false;
  let shown = true;
  let changed = false;
  const change = () => { changed = true; };
  const draw = () => {
    if (!changed || !shown || !scene.environment) return;
    changed = false;
    renderer.render(scene, camera);
  };
  gsap.ticker.add(draw);

  const turn = new THREE.Group();
  const lean = new THREE.Group();
  turn.add(lean);
  scene.add(turn);
  const size = { width: 1, height: 1 };

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement!;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.z = Math.max(size.height / half, size.width / half / camera.aspect) * 0.58 + 0.6;
    camera.updateProjectionMatrix();
    change();
  };
  const resize = new ResizeObserver(fit);
  resize.observe(canvas.parentElement!);
  const watch = new IntersectionObserver(([entry]) => { shown = entry.isIntersecting; });
  watch.observe(canvas);

  const motion = gsap.context(() => {});
  const environment = new HDRLoader().loadAsync(hdr);
  Promise.all([environment, document.fonts.ready]).then(([light]) => {
    if (gone) { light.dispose(); return; }
    light.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = light;
    scene.environmentIntensity = LIGHT.room;
    const object = build();
    object.traverse((part) => { if (part instanceof THREE.Mesh) { part.castShadow = true; part.receiveShadow = true; } });
    lean.add(object);
    const box = SPAN ?? new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
    size.width = box.x;
    size.height = box.y;
    turn.rotation.set(REST.x, REST.y, REST.z);
    fit();
    canvas.classList.add('is-ready');
    if (still) return;
    motion.add(() => {
      gsap.from(turn.rotation, { y: REST.y - 1.5, x: REST.x + 0.25, duration: 1.8, ease: 'power3.out', onUpdate: change });
    });
  }).catch((error) => console.warn('The 3D view is not available', error));

  const toX = gsap.quickTo(lean.rotation, 'x', { duration: 0.7, ease: 'power3.out', onUpdate: change });
  const toY = gsap.quickTo(lean.rotation, 'y', { duration: 0.7, ease: 'power3.out', onUpdate: change });
  const point = (event: PointerEvent) => {
    if (still || event.pointerType !== 'mouse') return;
    toY((event.clientX / window.innerWidth - 0.5) * 0.5);
    toX((event.clientY / window.innerHeight - 0.5) * 0.3);
  };
  window.addEventListener('pointermove', point, { passive: true });

  stops.push(() => {
    gone = true;
    window.removeEventListener('pointermove', point);
    gsap.ticker.remove(draw);
    gsap.killTweensOf(lean.rotation);
    motion.revert();
    resize.disconnect();
    watch.disconnect();
    scene.environment?.dispose();
    scene.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      part.geometry.dispose();
      for (const material of [part.material].flat() as THREE.MeshStandardMaterial[]) {
        for (const map of [material.map, material.roughnessMap, material.metalnessMap, material.bumpMap]) map?.dispose();
        material.dispose();
      }
    });
    renderer.dispose();
  });
  return () => stops.forEach((stop) => stop());
}
