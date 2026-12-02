import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  root: THREE.Group;
}

export interface ThreeSceneCleanup {
  onFrame?: (elapsedSeconds: number, deltaSeconds: number) => void;
  dispose?: () => void;
}

interface ThreeCanvasProps {
  /** Setup callback that populates `ctx.root` and returns an optional frame loop + disposer */
  buildScene: (ctx: ThreeSceneContext) => ThreeSceneCleanup | void;
  /** Dependency key to rebuild the 3D scene when habit metrics change */
  sceneKey: string;
  /** Camera position [x, y, z] */
  cameraPosition?: [number, number, number];
  /** Accessible label for the 3D canvas */
  ariaLabel: string;
  /** Optional height class */
  className?: string;
  /** Fallback text when WebGL is unavailable */
  fallbackTitle?: string;
}

export function ThreeCanvas({
  buildScene,
  sceneKey,
  cameraPosition = [0, 1.4, 4.6],
  ariaLabel,
  className = "h-56 w-full",
  fallbackTitle = "3D preview unavailable in this browser",
}: ThreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    setWebglUnavailable(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 224;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / Math.max(height, 1), 0.1, 100);
    camera.position.set(cameraPosition[0], cameraPosition[1], cameraPosition[2]);
    camera.lookAt(0, 0.2, 0);

    // Three-point studio lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.75);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x818cf8, 0.55, 16);
    fillLight.position.set(0, -2, 3);
    scene.add(fillLight);

    const root = new THREE.Group();
    scene.add(root);

    const hooks = buildScene({ scene, camera, renderer, root }) || {};

    // Interactive pointer drag-to-orbit rotation with smooth inertia
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotY = 0;
    let targetRotX = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.01;
      targetRotX = Math.max(-0.45, Math.min(0.45, targetRotX + dy * 0.008));
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // Responsive resize observer
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry) return;
            const w = Math.max(1, Math.floor(entry.contentRect.width));
            const h = Math.max(1, Math.floor(entry.contentRect.height));
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
          })
        : null;
    resizeObserver?.observe(container);

    const clock = new THREE.Clock();
    let animId = 0;

    const animate = () => {
      animId = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!isDragging) {
        targetRotY += delta * 0.35;
      }
      root.rotation.y += (targetRotY - root.rotation.y) * 0.12;
      root.rotation.x += (targetRotX - root.rotation.x) * 0.12;

      hooks.onFrame?.(elapsed, delta);
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(animId);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      hooks.dispose?.();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey]);

  if (webglUnavailable) {
    return (
      <div
        className={`${className} flex items-center justify-center rounded-lg bg-muted/40 text-xs text-muted-foreground`}
        role="img"
        aria-label={ariaLabel}
      >
        {fallbackTitle}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`${className} cursor-grab active:cursor-grabbing select-none touch-none`}
      role="img"
      aria-label={ariaLabel}
    />
  );
}
