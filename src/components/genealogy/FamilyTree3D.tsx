// src/components/genealogy/FamilyTree3D.tsx
// ⭐ v5 : layout force-directed 3D (sans dagMode) — nœuds toujours visibles
import { useCallback, useEffect, useMemo, useRef } from 'react';
import ForceGraph3D from 'react-force-graph-3d';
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
  val: number;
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
      val: selectedId === m.id ? 12 : 7,
    }));

    const links: GraphLink[] = [];
    members.forEach(m => {
      // Liens parent → enfant
      m.parent_ids.forEach(pid => {
        links.push({ source: pid, target: m.id, type: 'parent' });
      });
      // Liens conjoint (dédupliqués : uniquement si id < sid)
      m.spouse_ids.forEach(sid => {
        if (m.id < sid) {
          links.push({ source: m.id, target: sid, type: 'spouse' });
        }
      });
    });

    console.log('[FamilyTree3D] graphData:', {
      nodes: nodes.length,
      links: links.length,
      nodesList: nodes,
    });

    return { nodes, links };
  }, [members, selectedId]);

  // Couleur par genre (rendu par défaut de ForceGraph3D)
  const nodeColor = useCallback(
    (node: GraphNode) => {
      if (node.id === selectedId) return '#facc15';
      if (node.gender === 'M') return '#3b82f6';
      if (node.gender === 'F') return '#ec4899';
      return '#8b5cf6';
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

  // Auto-zoom quand la physique se stabilise
  const handleEngineStop = useCallback(() => {
    if (fgRef.current) {
      try {
        fgRef.current.zoomToFit(600, 80);
        console.log('[FamilyTree3D] zoomToFit done');
      } catch (e) {
        console.warn('[FamilyTree3D] zoomToFit failed', e);
      }
    }
  }, []);

  // Fallback : zoom après 1.5s (au cas où onEngineStop ne fire pas)
  useEffect(() => {
    if (!graphData.nodes.length) return;
    const timer = setTimeout(() => {
      if (fgRef.current) {
        try {
          fgRef.current.zoomToFit(600, 80);
          console.log('[FamilyTree3D] fallback zoomToFit done');
        } catch (e) {
          console.warn('[FamilyTree3D] fallback zoomToFit failed', e);
        }
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [graphData]);

  if (graphData.nodes.length === 0) {
    return (
      <div
        className="rounded-2xl border border-white/10 bg-[#0a0e1a] flex items-center justify-center"
        style={{ height }}
      >
        <p className="text-gray-500">Aucun membre à afficher</p>
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl overflow-hidden border border-white/10 bg-[#0a0e1a]"
      style={{ height }}
    >
      <ForceGraph3D
        ref={fgRef}
        graphData={graphData}
        height={height}
        width={undefined}
        backgroundColor="#0a0e1a"
        // ⭐ Pas de dagMode → layout force-directed 3D
        nodeColor={nodeColor as any}
        nodeVal="val"
        nodeLabel="name"
        nodeOpacity={1}
        nodeRelSize={6}
        linkColor={(link: any) =>
          link.type === 'spouse' ? '#ec4899' : '#3b82f6'
        }
        linkOpacity={0.6}
        linkWidth={1}
        linkDirectionalArrowLength={3.5}
        linkDirectionalArrowRelPos={1}
        linkDirectionalParticles={0}
        onNodeClick={handleNodeClick as any}
        onEngineStop={handleEngineStop}
        showNavInfo={false}
        enableNodeDrag={true}
        cooldownTicks={300}
        warmupTicks={40}
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.3}
      />
    </div>
  );
}