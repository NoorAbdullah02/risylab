import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, LineBasicMaterial,
  LineSegments, PerspectiveCamera, Points, PointsMaterial, Scene, Vector3, WebGLRenderer, WireframeGeometry,
} from 'three';

export function mountGlobe(node: HTMLElement): () => void {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  node.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 50);
  camera.position.z = 7;
  const globe = new Group();
  scene.add(globe);

  const glow = (color: number, opacity: number) => ({ color, opacity, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const shell = new IcosahedronGeometry(2, 2);
  globe.add(new LineSegments(new WireframeGeometry(shell), new LineBasicMaterial(glow(0xe2bd74, 0.22))));
  globe.add(new Points(shell, new PointsMaterial({ ...glow(0xf6e3b4, 0.9), size: 0.055 })));
  globe.add(new LineSegments(new WireframeGeometry(new IcosahedronGeometry(1.15, 0)), new LineBasicMaterial(glow(0x8fb4ff, 0.35))));

  // Two tilted orbits, each carrying a bright "electron".
  const orbits = [[2.55, 1.1, 0.4], [2.9, -0.55, -0.9]].map(([radius, tiltX, tiltZ], index) => {
    const ring = new Group();
    const points = Array.from({ length: 129 }, (_, i) => new Vector3(Math.cos((i / 128) * Math.PI * 2) * radius, 0, Math.sin((i / 128) * Math.PI * 2) * radius));
    const segments = points.slice(1).flatMap((point, i) => [points[i], point]);
    ring.add(new LineSegments(new BufferGeometry().setFromPoints(segments), new LineBasicMaterial(glow(0xc9973f, 0.3))));
    const dot = new BufferGeometry();
    dot.setAttribute('position', new Float32BufferAttribute([radius, 0, 0], 3));
    const electron = new Points(dot, new PointsMaterial({ ...glow(index ? 0x8fb4ff : 0xf6e3b4, 1), size: 0.17 }));
    ring.add(electron);
    ring.rotation.set(tiltX, 0, tiltZ);
    scene.add(ring);
    return { electron, speed: index ? -0.00045 : 0.0007 };
  });

  const pointer = { x: 0, y: 0 };
  const onMove = (event: PointerEvent) => {
    pointer.x = event.clientX / window.innerWidth - 0.5;
    pointer.y = event.clientY / window.innerHeight - 0.5;
  };
  const resize = () => {
    const { width, height } = node.getBoundingClientRect();
    renderer.setSize(width, height);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  };
  resize();

  let frame = 0;
  let visible = true;
  const draw = (time: number) => {
    globe.rotation.y = time * 0.00012 + pointer.x * 0.9;
    globe.rotation.x += (pointer.y * 0.6 - globe.rotation.x) * 0.05;
    for (const orbit of orbits) orbit.electron.rotation.y = time * orbit.speed;
    renderer.render(scene, camera);
    frame = visible ? requestAnimationFrame(draw) : 0;
  };
  frame = requestAnimationFrame(draw);

  // Stop drawing once the hero is scrolled away.
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !frame) frame = requestAnimationFrame(draw);
  });
  watcher.observe(node);
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onMove, { passive: true });

  return () => {
    cancelAnimationFrame(frame);
    watcher.disconnect();
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onMove);
    scene.traverse((object) => {
      const item = object as LineSegments;
      item.geometry?.dispose();
      (item.material as LineBasicMaterial | undefined)?.dispose();
    });
    renderer.dispose();
    renderer.domElement.remove();
  };
}
