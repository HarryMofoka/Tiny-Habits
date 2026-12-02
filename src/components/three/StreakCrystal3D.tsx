import { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas, ThreeSceneContext } from "@/components/three/ThreeCanvas";
import { Badge } from "@/components/ui/badge";

interface StreakCrystal3DProps {
  totalStreak: number;
}

export function StreakCrystal3D({ totalStreak }: StreakCrystal3DProps) {
  const tier = useMemo(() => {
    if (totalStreak > 20) {
      return { name: "Amethyst Master", color: 0xa855f7, emissive: 0x7e22ce, sparks: 12 };
    }
    if (totalStreak > 10) {
      return { name: "Amber Flame", color: 0xf59e0b, emissive: 0xb45309, sparks: 9 };
    }
    if (totalStreak > 5) {
      return { name: "Sapphire Momentum", color: 0x3b82f6, emissive: 0x1d4ed8, sparks: 7 };
    }
    return { name: "Emerald Seedling", color: 0x14b8a6, emissive: 0x0f766e, sparks: 5 };
  }, [totalStreak]);

  const sceneKey = `${tier.name}-${tier.sparks}`;

  const buildScene = ({ root }: ThreeSceneContext) => {
    // Stone hexagonal trophy pedestal
    const baseGeo = new THREE.CylinderGeometry(1.05, 1.25, 0.32, 6);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      flatShading: true,
      roughness: 0.7,
      metalness: 0.35,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.92;
    root.add(base);

    const trimGeo = new THREE.TorusGeometry(0.95, 0.04, 8, 6);
    const trimMat = new THREE.MeshStandardMaterial({
      color: tier.color,
      emissive: tier.emissive,
      emissiveIntensity: 0.6,
      metalness: 0.6,
      roughness: 0.2,
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = -0.74;
    root.add(trim);

    // Main floating faceted crystal
    const crystalGeo = new THREE.OctahedronGeometry(0.85, 0);
    crystalGeo.scale(0.8, 1.35, 0.8);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: tier.color,
      emissive: tier.emissive,
      emissiveIntensity: 0.45,
      flatShading: true,
      roughness: 0.15,
      metalness: 0.45,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.position.y = 0.25;
    root.add(crystal);

    // Orbiting milestone sparks
    const sparks: { mesh: THREE.Mesh; angle: number; speed: number; radius: number; y: number }[] =
      [];
    for (let i = 0; i < tier.sparks; i++) {
      const sparkGeo = new THREE.TetrahedronGeometry(0.08, 0);
      const sparkMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: tier.color,
        emissiveIntensity: 0.8,
        flatShading: true,
      });
      const spark = new THREE.Mesh(sparkGeo, sparkMat);
      const angle = (i / tier.sparks) * Math.PI * 2;
      const radius = 1.2 + (i % 3) * 0.18;
      const y = -0.2 + (i % 4) * 0.32;
      root.add(spark);
      sparks.push({ mesh: spark, angle, speed: 0.7 + (i % 3) * 0.25, radius, y });
    }

    return {
      onFrame: (elapsed) => {
        crystal.position.y = 0.25 + Math.sin(elapsed * 1.8) * 0.12;
        crystal.rotation.y = elapsed * 0.65;
        sparks.forEach((s, idx) => {
          const a = s.angle + elapsed * s.speed;
          s.mesh.position.set(
            Math.cos(a) * s.radius,
            s.y + Math.sin(elapsed * 2.5 + idx) * 0.1,
            Math.sin(a) * s.radius
          );
          s.mesh.rotation.x = elapsed * 2;
          s.mesh.rotation.y = elapsed * 1.5;
        });
      },
    };
  };

  return (
    <div className="flex flex-col items-center">
      <ThreeCanvas
        buildScene={buildScene}
        sceneKey={sceneKey}
        cameraPosition={[0, 0.7, 4.1]}
        ariaLabel={`3D ${tier.name} streak trophy for ${totalStreak} total streak days`}
        className="h-52 w-full max-w-xs"
        fallbackTitle={`${tier.name} Trophy`}
      />
      <Badge variant="secondary" className="mt-1">
        {tier.name} Tier • {totalStreak} Streak Day{totalStreak !== 1 ? "s" : ""}
      </Badge>
    </div>
  );
}
