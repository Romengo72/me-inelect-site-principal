// src/components/genealogy/FamilyTree3D.tsx
// ⭐ v7 : fitDone retiré (TS6133) — fix build
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph3D from 'react-force-graph-3d';
import { AlertTriangle } from 'lucide-react';
import type { FamilyMember } from '../../types/genealogy';

interface Props {
  members: FamilyMember[];
  selectedId?: number;
  onSelect: (m: FamilyMember) => void;
  height?: number;
  recenterTrigger?: number;
}

interface GraphNode {
  id: number;
  name: string;
  gender: string;
  generation: number;
  val: number;
}

interface GraphLink {
  source: number;
  target: number;
  type: 'parent' | 'spouse';
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export default function FamilyTree3D({
  members,
  selectedId,
  onSelect,
  height = 640,
  recenterTrigger = 0,
}: Props) {
  const fgRef = useRef<any>(undefined);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(800);
  const [webglOk] = useState<boolean>(() => isWebGLAvailable());

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth || 800;
      console.log('[FamilyTree3D] container width:', w);
      setContainerWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const graphData = useMemo(() => {
    const nodes: GraphNode[] = members.map(m => ({
      id: m.id,
      name: `${m.first_name} ${m.last_name}`,
      gender: m.gender,
      generation: m.generation,
      val: selectedId === m.id ? 12 : 7,
    }));

    const links: GraphLink[] = [];
    members.forEach(m => {
      m.parent_ids.forEach(pid => {
        if (members.some(x => x.id === pid)) {
          links.push({ source: pid, target: m.id, type: 'parent' });
        }
      });
      m.spouse_ids.forEach(sid => {
        if (m.id < sid && members.some(x => x.id === sid)) {
          links.push({ source: m.id, target: sid, type: 'spouse' });
        }
      });
    });

    console.log('[FamilyTree3D] graphData:', {
      nodes: nodes.length,
      links: links.length,
      sample: nodes.slice(0, 3),
    });

    return { nodes, links };
  }, [members, selectedId]);

  const nodeColor = useCallback(
    (node: any) => {
      if (node.id === selectedId) return '#facc15';
      if (node.gender === 'M') return '#3b82f6';
      if (node.gender === 'F') return '#ec4899';
      return '#8b5cf6';
    },
    [selectedId],
  );

  const handleNodeClick = useCallback(
    (node: any) => {
      const member = members.find(m => m.id === node.id);
      if (!member) return;
      onSelect(member);

      if (fgRef.current && node) {
        const { x = 0, y = 0, z = 0 } = node;
        const distance = 120;
        const ratio = 1 + distance / Math.hypot(x, y, z || 1);
        fgRef.current.cameraPosition(
          { x: x * ratio, y: y * ratio, z: (z || 0) * ratio },
          { x, y, z },
          800,
        );
      }
    },
    [members, onSelect],
  );

  const doFit = useCallback(() => {
    if (!fgRef.current) {
      console.warn('[FamilyTree3D] doFit: no ref');
      return;
    }
    if (!graphData.nodes.length) {
      console.warn('[FamilyTree3D] doFit: no nodes');
      return;
    }
    try {
      fgRef.current.zoomToFit(600, 80);
      console.log('[FamilyTree3D] zoomToFit OK');
    } catch (e) {
      console.warn('[FamilyTree3D] zoomToFit failed', e);
    }
  }, [graphData.nodes.length]);

  const handleEngineStop = useCallback(() => {
    console.log('[FamilyTree3D] engine stopped');
    setTimeout(doFit, 100);
  }, [doFit]);

  useEffect(() => {
    if (!graphData.nodes.length) return;
    const t1 = setTimeout(doFit, 800);
    const t2 = setTimeout(doFit, 2500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [graphData, doFit]);

  useEffect(() => {
    if (recenterTrigger === 0) return;
    console.log('[FamilyTree3D] recenterTrigger changed:', recenterTrigger);
    setTimeout(doFit, 100);
  }, [recenterTrigger, doFit]);

  if (!webglOk) {
    return (
      <div
        className="rounded-2xl border border-orange-500/30 bg-orange-500/5 p-6"
        style={{ minHeight: height }}
      >
        <div className="flex items-center gap-2 text-orange-400 mb-4">
          <AlertTriangle size={20} />
          <h3 className="font-bold">WebGL indisponible</h3>
        </div>
        <p className="text-gray-300 text-sm mb-4">
          Votre navigateur ne supporte pas WebGL. Voici la liste de vos membres :
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {members.map(m => (
            <button
              key={m.id}
              onClick={() => onSelect(m)}
              className="text-left bg-white/5 hover:bg-white/10 rounded-lg p-3 transition"
            >
              <span className="text-white font-semibold">
                {m.first_name} {m.last_name}
              </span>
              {m.birth_date && (
                <span className="text-gray-400 text-xs ml-2">
                  ({new Date(m.birth_date).getFullYear()})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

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
      ref={containerRef}
      className="rounded-2xl overflow-hidden border border-white/10 bg-[#0a0e1a]"
      style={{ height }}
    >
      <ForceGraph3D
        ref={fgRef}
        graphData={graphData}
        width={containerWidth}
        height={height}
        backgroundColor="#0a0e1a"
        nodeColor={nodeColor as any}
        nodeVal="val"
        nodeLabel="name"
        nodeOpacity={1}
        nodeRelSize={6}
        linkColor={(link: any) =>
          link.type === 'spouse' ? '#ec4899' : '#3b82f6'
        }
        linkOpacity={0.7}
        linkWidth={1.2}
        linkDirectionalArrowLength={3.5}
        linkDirectionalArrowRelPos={1}
        linkDirectionalParticles={0}
        onNodeClick={handleNodeClick as any}
        onEngineStop={handleEngineStop}
        showNavInfo={false}
        enableNodeDrag={true}
        cooldownTicks={300}
        warmupTicks={60}
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.3}
      />
    </div>
  );
}