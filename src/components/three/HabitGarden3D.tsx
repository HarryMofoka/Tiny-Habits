import { useMemo } from "react";
import * as THREE from "three";
import { Habit } from "@/types/habit";
import { isCompletedToday } from "@/utils/habitLogic";
import { ThreeCanvas, ThreeSceneContext } from "@/components/three/ThreeCanvas";
import { Badge } from "@/components/ui/badge";
import { Sparkles } from "lucide-react";

interface HabitGarden3DProps {
  habits: Habit[];
}

export function HabitGarden3D({ habits }: HabitGarden3DProps) {
  const completedTodayCount = useMemo(
    () => habits.filter((h) => isCompletedToday(h)).length,
    [habits]
  );

  const totalStreak = useMemo(
    () => habits.reduce((sum, h) => sum + h.currentStreak, 0),
    [habits]
  );

  const completionRatio = habits.length > 0 ? completedTodayCount / habits.length : 0;

  const growthStage = useMemo(() => {
    if (habits.length === 0) return { label: "Ready to Plant", level: 0 };
    if (totalStreak >= 15 || completionRatio === 1) return { label: "Thriving Grove", level: 3 };
    if (totalStreak >= 5 || completionRatio >= 0.5) return { label: "Flourishing", level: 2 };
    return { label: "Sprouting", level: 1 };
  }, [habits.length, totalStreak, completionRatio]);

  const habitColors = useMemo(
    () => habits.slice(0, 8).map((h) => h.color || "#14B8A6"),
    [habits]
  );

  const sceneKey = `${habits.length}-${completedTodayCount}-${growthStage.level}-${habitColors.join(",")}`;

  const buildScene = ({ root }: ThreeSceneContext) => {
    const islandGroup = new THREE.Group();
    root.add(islandGroup);

    // Floating faceted rock underside
    const rockGeo = new THREE.ConeGeometry(1.55, 1.05, 6);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      flatShading: true,
      roughness: 0.85,
      metalness: 0.1,
    });
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.rotation.x = Math.PI;
    rock.position.y = -0.68;
    islandGroup.add(rock);

    // Mossy hexagonal top terrace
    const turfGeo = new THREE.CylinderGeometry(1.58, 1.5, 0.28, 6);
    const turfMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      flatShading: true,
      roughness: 0.65,
    });
    const turf = new THREE.Mesh(turfGeo, turfMat);
    turf.position.y = -0.02;
    islandGroup.add(turf);

    // Central Habit Tree trunk (scales with growth level)
    const trunkHeight = 0.55 + growthStage.level * 0.24;
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.19, trunkHeight, 6);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      flatShading: true,
      roughness: 0.9,
    });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.1 + trunkHeight / 2;
    islandGroup.add(trunk);

    // Layered low-poly foliage crowns
    const crownTiers = Math.max(1, growthStage.level + 1);
    const foliagePalette = [0x059669, 0x10b981, 0x34d399, 0x2dd4bf];
    for (let i = 0; i < crownTiers; i++) {
      const radius = 0.72 - i * 0.13;
      const crownGeo = new THREE.IcosahedronGeometry(radius, 0);
      const crownMat = new THREE.MeshStandardMaterial({
        color: foliagePalette[i % foliagePalette.length],
        flatShading: true,
        roughness: 0.5,
      });
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.set(
        (i % 2 === 0 ? 1 : -1) * i * 0.08,
        0.2 + trunkHeight + i * 0.34,
        (i % 2 === 0 ? -1 : 1) * i * 0.06
      );
      islandGroup.add(crown);
    }

    // Glowing habit blossoms / orbs around the island colored by user's habits
    const orbMeshes: { mesh: THREE.Mesh; angle: number; radius: number; yBase: number }[] = [];
    const orbColors = habitColors.length > 0 ? habitColors : ["#14B8A6", "#38BDF8", "#A78BFA"];
    orbColors.forEach((hex, idx) => {
      const angle = (idx / orbColors.length) * Math.PI * 2;
      const radius = 1.12 + (idx % 2) * 0.22;
      const orbGeo = new THREE.OctahedronGeometry(0.12, 0);
      const orbMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        emissive: new THREE.Color(hex),
        emissiveIntensity: 0.45,
        flatShading: true,
        roughness: 0.25,
        metalness: 0.2,
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      const yBase = 0.55 + (idx % 3) * 0.3;
      orb.position.set(Math.cos(angle) * radius, yBase, Math.sin(angle) * radius);
      islandGroup.add(orb);
      orbMeshes.push({ mesh: orb, angle, radius, yBase });
    });

    // Orbiting completion progress halo ring
    const ringGeo = new THREE.TorusGeometry(1.82, 0.035, 10, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: completionRatio >= 1 ? 0xf59e0b : 0x14b8a6,
      emissive: completionRatio >= 1 ? 0xd97706 : 0x0d9488,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.4,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.25;
    ring.position.y = 0.25;
    root.add(ring);

    return {
      onFrame: (elapsed) => {
        islandGroup.position.y = Math.sin(elapsed * 1.4) * 0.08;
        ring.rotation.z = elapsed * 0.4;
        orbMeshes.forEach((o, i) => {
          const a = o.angle + elapsed * 0.6;
          o.mesh.position.x = Math.cos(a) * o.radius;
          o.mesh.position.z = Math.sin(a) * o.radius;
          o.mesh.position.y = o.yBase + Math.sin(elapsed * 2 + i) * 0.08;
          o.mesh.rotation.y = elapsed * 1.5;
        });
      },
    };
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-gradient-to-br from-primary/10 via-card to-emerald-500/10 p-4 sm:p-5 mb-6">
      <div className="grid gap-4 md:grid-cols-[1fr_280px] items-center">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="secondary" className="gap-1">
              <Sparkles className="h-3 w-3 text-primary" />
              3D Habit Terrarium
            </Badge>
            <Badge variant="outline">{growthStage.label}</Badge>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">
            {habits.length === 0
              ? "Plant your first tiny habit"
              : `${completedTodayCount} of ${habits.length} habits completed today`}
          </h2>
          <p className="text-sm text-muted-foreground max-w-lg">
            Your floating 3D island evolves as you build streaks and complete daily check-ins. Each
            orbiting crystal represents one of your active habits—drag the island to inspect it from
            any angle.
          </p>
        </div>

        <div className="relative">
          <ThreeCanvas
            buildScene={buildScene}
            sceneKey={sceneKey}
            cameraPosition={[0, 1.3, 4.4]}
            ariaLabel={`Interactive 3D habit terrarium at ${growthStage.label} stage`}
            className="h-48 sm:h-52 w-full"
            fallbackTitle="3D Habit Terrarium"
          />
          <span className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-muted-foreground/80">
            Drag to rotate
          </span>
        </div>
      </div>
    </div>
  );
}
