// src/components/genealogy/FamilyTree3D.tsx
import { useCallback, useEffect, useMemo, useRef } from 'react';
import ForceGraph3D from 'react-force-graph-3d';
import * as THREE from 'three';
import SpriteText from 'three-spritetext';
import type { FamilyMember } from '../../types/genealogy';

interface Props {
  members: FamilyMember[];
  selectedId?: number;
  onSelect: (m: FamilyMember) => void;
  height?: number;
}

interface GraphNode {
  id: number;
  name: string;
  gender: string;
  generation: number;
  photo?: string | null;
}

interface GraphLink {
  source: number;
  target: number;
  type: 'parent' | 'spouse';
}

export default function FamilyTree3D({
  members,
  selectedId,
  onSelect,
  height = 640,
}: Props) {
  const fgRef = useRef<any>(undefined);

  const graphData = useMemo(() => {
    const nodes: GraphNode[] = members.map(m => ({
      id: m.id,
      name: `${m.first_name} ${m.last_name}`,
      gender: m.gender,
      generation: m.generation,
      photo: m.photo,
    }));

    const links: GraphLink[] = [];
    members.forEach(m => {
      m.parent_ids.forEach(pid => {
        links.push({ source: pid, target: m.id, type: 'parent' });
      });
      m.spouse_ids.forEach(sid => {
        if (m.id < sid) {
          links.push({ source: m.id, target: sid, type: 'spouse' });
        }
      });
    });

    return { nodes, links };
  }, [members]);

  const nodeThreeObject = useCallback(
    (node: GraphNode) => {
      const group = new THREE.Group();
      const isSelected = selectedId === node.id;

      const color = isSelected
        ? '#facc15'
        : node.gender === 'M'
          ? '#3b82f6'
          : node.gender === 'F'
            ? '#ec4899'
            : '#8b5cf6';

      const radius = isSelected ? 7 : 5;
      // ⭐ MeshBasicMaterial (pas besoin de lumière)
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 16, 16),
        new THREE.MeshBasicMaterial({ color }),
      );
      group.add(sphere);

      if (isSelected) {
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(radius + 2, 16, 16),
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.25,
          }),
        );
        group.add(halo);
      }

      const label = new SpriteText(node.name);
      label.color = '#ffffff';
      label.textHeight = 3.5;
      (label as any).position.y = -10;
      group.add(label);

      return group;
    },
    [selectedId],
  );

  const handleNodeClick = useCallback(
    (node: GraphNode) => {
      const member = members.find(m => m.id === node.id);
      if (!member) return;
      onSelect(member);

      if (fgRef.current && node) {
        const { x = 0, y = 0, z = 0 } = node as any;
        const distance = 120;
        const ratio = 1 + distance / Math.hypot(x, y, z || 1);
        fgRef.current.cameraPosition(
          { x: x * ratio, y: y * ratio, z: (z || 0) * ratio },
          { x, y, z },
          1000,
        );
      }
    },
    [members, onSelect],
  );

  // ⭐ Auto-zoom quand la physique se stabilise
  const handleEngineStop = useCallback(() => {
    if (fgRef.current) {
      try {
        fgRef.current.zoomToFit(400, 50);
      } catch (e) {
        console.warn('[FamilyTree3D] zoomToFit failed', e);
      }
    }
  }, []);

  // ⭐ Fallback : zoom après 1 seconde
  useEffect(() => {
    const timer = setTimeout(() => {
      if (fgRef.current) {
        try {
          fgRef.current.zoomToFit(400, 50);
        } catch (e) {
          /* ignore */
        }
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [graphData]);

  return (
    <div
      className="rounded-2xl overflow-hidden border border-white/10 bg-[#0a0e1a]"
      style={{ height }}
    >
      <ForceGraph3D
        ref={fgRef}
        graphData={graphData}
        height={height}
        backgroundColor="#0a0e1a"
        dagMode="td"
        dagLevelDistance={80}
        nodeThreeObject={nodeThreeObject as any}
        nodeThreeObjectExtend={false}
        linkColor={(link: any) =>
          link.type === 'spouse' ? '#ec4899' : '#3b82f6'
        }
        linkOpacity={0.55}
        linkWidth={0.8}
        linkDirectionalArrowLength={4}
        linkDirectionalArrowRelPos={1}
        linkDirectionalParticles={0}
        onNodeClick={handleNodeClick as any}
        onEngineStop={handleEngineStop}
        showNavInfo={false}
        enableNodeDrag={false}
        cooldownTicks={120}
      />
    </div>
  );
}