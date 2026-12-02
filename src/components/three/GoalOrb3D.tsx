import { useMemo } from "react";
import * as THREE from "three";
import { Habit } from "@/types/habit";
import { ThreeCanvas, ThreeSceneContext } from "@/components/three/ThreeCanvas";
import { Badge } from "@/components/ui/badge";

interface GoalOrb3DProps {
  habits: Habit[];
}

export function GoalOrb3D({ habits }: GoalOrb3DProps) {
  const counts = useMemo(() => {
    let thriving = 0;
    let adjusted = 0;
    let stable = 0;
    for (const h of habits) {
      if (h.currentGoal > h.baseGoal) thriving++;
      else if (h.currentGoal < h.baseGoal) adjusted++;
      else stable++;
    }
    return { thriving, adjusted, stable };
  }, [habits]);

  const coreColor = useMemo(() => {
    if (counts.thriving > counts.adjusted) return 0x10b981;
    if (counts.adjusted > counts.thriving) return 0xf59e0b;
    return 0x14b8a6;
  }, [counts]);

  const sceneKey = `${counts.thriving}-${counts.adjusted}-${counts.stable}`;

  const buildScene = ({ root }: ThreeSceneContext) => {
    // Central adaptive core icosahedron
    const coreGeo = new THREE.IcosahedronGeometry(0.68, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: coreColor,
      emissive: coreColor,
      emissiveIntensity: 0.35,
      flatShading: true,
      roughness: 0.25,
      metalness: 0.4,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    root.add(core);

    // Three gyroscopic rings representing Min Floor, Base Target, and Max Ceiling
    const ringConfigs = [
      { radius: 1.05, color: 0xef4444, tiltX: 0.6, tiltZ: 0.2 }, // Min
      { radius: 1.28, color: 0x3b82f6, tiltX: -0.5, tiltZ: 0.8 }, // Base
      { radius: 1.5, color: 0x10b981, tiltX: 0.9, tiltZ: -0.4 }, // Max
    ];

    const rings = ringConfigs.map((cfg) => {
      const geo = new THREE.TorusGeometry(cfg.radius, 0.032, 10, 48);
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.3,
        roughness: 0.3,
        metalness: 0.5,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
      root.add(mesh);
      return mesh;
    });

    return {
      onFrame: (elapsed) => {
        core.rotation.y = elapsed * 0.5;
        core.rotation.x = Math.sin(elapsed * 0.8) * 0.25;
        rings[0].rotation.y = elapsed * 0.9;
        rings[1].rotation.x = elapsed * 0.65;
        rings[2].rotation.z = -elapsed * 0.5;
      },
    };
  };

  return (
    <div className="rounded-xl border border-border bg-card/70 p-4 mb-6">
      <div className="grid gap-4 md:grid-cols-[1fr_240px] items-center">
        <div className="space-y-2">
          <h2 className="text-lg font-semibold">Adaptive Goal Balance</h2>
          <p className="text-sm text-muted-foreground">
            The 3D gyroscope visualizes your adaptive safety bounds—red (min floor), blue (base
            target), and emerald (max ceiling)—dynamically balancing around your live performance.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge variant="default">Thriving: {counts.thriving}</Badge>
            <Badge variant="secondary">Stable: {counts.stable}</Badge>
            <Badge variant="outline">Adjusted: {counts.adjusted}</Badge>
          </div>
        </div>
        <ThreeCanvas
          buildScene={buildScene}
          sceneKey={sceneKey}
          cameraPosition={[0, 0.4, 4.3]}
          ariaLabel="Interactive 3D adaptive goal balance gyroscope"
          className="h-44 w-full"
          fallbackTitle="3D Adaptive Goal Orb"
        />
      </div>
    </div>
  );
}
