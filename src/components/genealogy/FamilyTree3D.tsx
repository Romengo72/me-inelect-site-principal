// src/components/genealogy/FamilyTree3D.tsx
// ⭐ v9 : pyramide (géniteurs haut, progéniture bas) + vue caméra par défaut normale
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
// @ts-ignore
import * as THREE from 'three';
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
  photo?: string | null;
  birthYear?: number | null;
  deathYear?: number | null;
  val: number;
  fx?: number;
  fy?: number;
  fz?: number;
}

interface GraphLink {
  source: number;
  target: number;
  type: 'parent' | 'spouse';
}

// ─── Constantes de layout pyramide ─────────────────────────
const V_SPACING = 200;              // écart vertical entre générations
const H_SPACING_BASE = 200;         // écart horizontal de base
const H_SPACING_GROWTH = 100;       // écart additionnel par génération (pyramide)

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

function createLabelSprite(text: string, heightWorldUnits: number = 5): any {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontSize = 48;
  const lineHeight = fontSize * 1.2;
  const padding = 16;

  ctx.font = `bold ${fontSize}px Arial, sans-serif`;
  const lines = text.split('\n');
  const maxWidth = Math.max(...lines.map(l => ctx.measureText(l).width));

  canvas.width = Math.ceil(maxWidth + padding * 2);
  canvas.height = Math.ceil(lines.length * lineHeight + padding * 2);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${fontSize}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillText(line, canvas.width / 2, padding + lineHeight * i + lineHeight / 2);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({ map: texture });
  const sprite = new THREE.Sprite(material);
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(heightWorldUnits * aspect, heightWorldUnits, 1);
  return sprite;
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
  const hasFitRef = useRef(false);
  const textureCache = useRef<Map<string, any>>(new Map());
  const [containerWidth, setContainerWidth] = useState<number>(800);
  const [webglOk] = useState<boolean>(() => isWebGLAvailable());

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth || 800);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ─── Graph data avec positions fixes (PYRAMIDE) ─────────────
  const graphData = useMemo(() => {
    const nodes: GraphNode[] = members.map(m => ({
      id: m.id,
      name: `${m.first_name} ${m.last_name}`,
      gender: m.gender,
      generation: m.generation ?? 0,
      photo: m.photo,
      birthYear: m.birth_date ? new Date(m.birth_date).getFullYear() : null,
      deathYear: m.death_date ? new Date(m.death_date).getFullYear() : null,
      val: 8,
    }));

    // Grouper par génération
    const byGen: Record<number, FamilyMember[]> = {};
    members.forEach(m => {
      const g = m.generation ?? 0;
      if (!byGen[g]) byGen[g] = [];
      byGen[g].push(m);
    });

    // Trier chaque génération : par parent_id (fratrie groupée) puis par id
    Object.keys(byGen).forEach((gKey: string) => {
      const list = byGen[parseInt(gKey, 10)];
      list.sort((a, b) => {
        const pa = a.parent_ids.length ? Math.min(...a.parent_ids) : 999999;
        const pb = b.parent_ids.length ? Math.min(...b.parent_ids) : 999999;
        if (pa !== pb) return pa - pb;
        return a.id - b.id;
      });
    });

    // Positionner : Y = -gen * V_SPACING (géniteurs en haut)
    //              X = spread pyramidal (croît avec la génération)
    Object.keys(byGen).forEach((gKey: string) => {
      const gen = parseInt(gKey, 10);
      const list = byGen[gen];
      const spacingThisGen = H_SPACING_BASE + gen * H_SPACING_GROWTH;
      const totalWidth = (list.length - 1) * spacingThisGen;

      list.forEach((m, i) => {
        const node = nodes.find(n => n.id === m.id);
        if (!node) return;
        node.fx = list.length === 1 ? 0 : i * spacingThisGen - totalWidth / 2;
        node.fy = -gen * V_SPACING;   // ⭐ géniteurs (gen 0) en HAUT
        node.fz = 0;
      });
    });

    // Liens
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

    console.log(`[FamilyTree3D] nodes=${nodes.length} links=${links.length} gens=[${Object.keys(byGen).sort().join(',')}]`);
    return { nodes, links };
  }, [members]);

  useEffect(() => {
    hasFitRef.current = false;
  }, [graphData]);

  // ─── Rendu des nœuds (photo + label permanent) ──────────────
  const nodeThreeObject = useCallback(
    (node: GraphNode) => {
      const group = new THREE.Group();
      const isSelected = node.id === selectedId;
      const color = isSelected
        ? '#facc15'
        : node.gender === 'M'
        ? '#3b82f6'
        : node.gender === 'F'
        ? '#ec4899'
        : '#8b5cf6';
      const radius = isSelected ? 10 : 8;

      const material = new THREE.MeshBasicMaterial({
        color: node.photo ? '#ffffff' : color,
      });
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 16, 16),
        material,
      );
      group.add(sphere);

      if (node.photo) {
        const cached = textureCache.current.get(node.photo);
        if (cached) {
          material.map = cached;
          material.needsUpdate = true;
        } else {
          const loader = new THREE.TextureLoader();
          loader.crossOrigin = 'anonymous';
          loader.load(
            node.photo,
            (texture: any) => {
              textureCache.current.set(node.photo!, texture);
              material.map = texture;
              material.needsUpdate = true;
            },
            undefined,
            () => {
              material.color.set(color);
              material.needsUpdate = true;
              console.warn('[FamilyTree3D] photo load failed:', node.name);
            },
          );
        }
      }

      if (isSelected) {
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(radius + 2.5, 16, 16),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25 }),
        );
        group.add(halo);
      }

      const lifespan =
        node.birthYear !== null && node.birthYear !== undefined
          ? node.deathYear
            ? `${node.birthYear}–${node.deathYear}`
            : `${node.birthYear}`
          : '';
      const labelText = lifespan ? `${node.name}\n${lifespan}` : node.name;
      const label = createLabelSprite(labelText, 5);
      if (label) {
        label.position.y = -radius - 7;
        group.add(label);
      }

      return group;
    },
    [selectedId],
  );

  const handleNodeClick = useCallback(
    (node: any) => {
      const member = members.find(m => m.id === node.id);
      if (member) onSelect(member);
    },
    [members, onSelect],
  );

  // ─── Vue caméra par défaut (frontale, face à la pyramide) ───
  const resetToPyramidView = useCallback(() => {
    if (!fgRef.current || !graphData.nodes.length) return;
    const width = containerRef.current?.clientWidth || containerWidth;
    if (width <= 0) return;

    try {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      graphData.nodes.forEach((n: any) => {
        if (typeof n.fx === 'number' && n.fx < minX) minX = n.fx;
        if (typeof n.fx === 'number' && n.fx > maxX) maxX = n.fx;
        if (typeof n.fy === 'number' && n.fy < minY) minY = n.fy;
        if (typeof n.fy === 'number' && n.fy > maxY) maxY = n.fy;
      });
      if (!isFinite(minX) || !isFinite(minY)) {
        fgRef.current.zoomToFit(600, 100);
        return;
      }

      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const pyramidWidth = maxX - minX;
      const pyramidHeight = maxY - minY;

      const paddedWidth = pyramidWidth + 400;
      const paddedHeight = pyramidHeight + 400;

      const fov = 45;
      const tanHalfFov = Math.tan((fov * Math.PI / 180) / 2);
      const aspect = width / height;
      const distH = paddedHeight / (2 * tanHalfFov);
      const distW = paddedWidth / (2 * tanHalfFov * aspect);
      const distance = Math.max(distH, distW, 400);

      // ⭐ Vue frontale : caméra sur +Z, léger décalage Y pour effet 3D
      fgRef.current.cameraPosition(
        { x: centerX, y: centerY + pyramidHeight * 0.15, z: distance },
        { x: centerX, y: centerY, z: 0 },
        1200,
      );
      console.log(`[FamilyTree3D] pyramid view set (dist=${distance.toFixed(0)})`);
    } catch (e) {
      console.warn('[FamilyTree3D] resetToPyramidView failed', e);
      try { fgRef.current.zoomToFit(600, 100); } catch {}
    }
  }, [graphData, containerWidth, height]);

  // Auto-placement initial (engine stop)
  const handleEngineStop = useCallback(() => {
    if (hasFitRef.current) return;
    hasFitRef.current = true;
    setTimeout(resetToPyramidView, 150);
  }, [resetToPyramidView]);

  // Fallback si onEngineStop ne fire pas
  useEffect(() => {
    if (!graphData.nodes.length) return;
    const t = setTimeout(resetToPyramidView, 1200);
    return () => clearTimeout(t);
  }, [graphData, resetToPyramidView]);

  // Recentrer manuel → retour à la vue pyramide
  useEffect(() => {
    if (recenterTrigger === 0) return;
    console.log('[FamilyTree3D] recenterTrigger:', recenterTrigger);
    setTimeout(resetToPyramidView, 100);
  }, [recenterTrigger, resetToPyramidView]);

  // ─── Fallbacks ──────────────────────────────────────────────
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
        <p className="text-gray-300 text-sm mb-4">Liste de vos membres :</p>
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
        graphData={graphData as any}
        width={containerWidth}
        height={height}
        backgroundColor="#0a0e1a"
        nodeThreeObject={nodeThreeObject as any}
        nodeThreeObjectExtend={false}
        linkColor={(link: any) =>
          link.type === 'spouse' ? '#ec4899' : '#3b82f6'
        }
        linkOpacity={0.6}
        linkWidth={1.2}
        linkDirectionalArrowLength={3.5}
        linkDirectionalArrowRelPos={1}
        linkDirectionalParticles={0}
        onNodeClick={handleNodeClick as any}
        onEngineStop={handleEngineStop}
        showNavInfo={false}
        enableNodeDrag={false}
        cooldownTicks={200}
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.3}
      />
    </div>
  );
}