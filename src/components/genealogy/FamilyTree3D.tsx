// src/components/genealogy/FamilyTree3D.tsx
// ⭐ v11 : sizeAttenuation:false → labels taille écran constante (60px, toujours lisibles)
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

const V_SPACING = 240;
const H_SPACING_BASE = 220;
const H_SPACING_GROWTH = 120;

function getGenerationColor(generation: number): string {
  const palette = [
    '#fbbf24',
    '#22d3ee',
    '#e879f9',
    '#34d399',
    '#a78bfa',
    '#f472b6',
    '#60a5fa',
  ];
  return palette[Math.min(generation, palette.length - 1)];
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

// ⭐ Label en taille ÉCRAN CONSTANTE via sizeAttenuation:false
// screenFraction = 0.09 → 9% de la hauteur d'écran (~60px sur 680px)
function createLabelSprite(text: string, screenFraction: number = 0.09): any {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontSize = 64;
  const lineHeight = fontSize * 1.15;
  const padding = 22;

  ctx.font = `bold ${fontSize}px Inter, Arial, sans-serif`;
  const lines = text.split('\n');
  const maxWidth = Math.max(...lines.map(l => ctx.measureText(l).width));

  canvas.width = Math.ceil(maxWidth + padding * 2);
  canvas.height = Math.ceil(lines.length * lineHeight + padding * 2);

  // Fond opaque sombre
  ctx.fillStyle = 'rgba(10, 14, 26, 0.95)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Bordure cyan néon
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.9)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

  // Texte blanc
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${fontSize}px Inter, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillText(line, canvas.width / 2, padding + lineHeight * i + lineHeight / 2);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  // ⭐ LA clé : sizeAttenuation:false → taille écran constante
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,      // toujours au-dessus des sphères
    depthWrite: false,
    sizeAttenuation: false,
  });

  const sprite = new THREE.Sprite(material);
  const aspect = canvas.width / canvas.height;
  // Avec sizeAttenuation:false, scale = fraction de la hauteur viewport
  sprite.scale.set(screenFraction * aspect, screenFraction, 1);
  sprite.renderOrder = 999;  // rendu en dernier (au-dessus)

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

    const byGen: Record<number, FamilyMember[]> = {};
    members.forEach(m => {
      const g = m.generation ?? 0;
      if (!byGen[g]) byGen[g] = [];
      byGen[g].push(m);
    });

    Object.keys(byGen).forEach((gKey: string) => {
      const list = byGen[parseInt(gKey, 10)];
      list.sort((a, b) => {
        const pa = a.parent_ids.length ? Math.min(...a.parent_ids) : 999999;
        const pb = b.parent_ids.length ? Math.min(...b.parent_ids) : 999999;
        if (pa !== pb) return pa - pb;
        return a.id - b.id;
      });
    });

    Object.keys(byGen).forEach((gKey: string) => {
      const gen = parseInt(gKey, 10);
      const list = byGen[gen];
      const spacingThisGen = H_SPACING_BASE + gen * H_SPACING_GROWTH;
      const totalWidth = (list.length - 1) * spacingThisGen;

      list.forEach((m, i) => {
        const node = nodes.find(n => n.id === m.id);
        if (!node) return;
        node.fx = list.length === 1 ? 0 : i * spacingThisGen - totalWidth / 2;
        node.fy = -gen * V_SPACING;
        node.fz = 0;
      });
    });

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

    console.log(`[FamilyTree3D] nodes=${nodes.length} links=${links.length}`);
    return { nodes, links };
  }, [members]);

  useEffect(() => {
    hasFitRef.current = false;
  }, [graphData]);

  const nodeThreeObject = useCallback(
    (node: GraphNode) => {
      const group = new THREE.Group();
      const isSelected = node.id === selectedId;
      const genColor = getGenerationColor(node.generation);
      const genderColor =
        node.gender === 'M' ? '#3b82f6' :
        node.gender === 'F' ? '#ec4899' : '#8b5cf6';

      const radius = isSelected ? 11 : 8;

      // Sphère
      const material = new THREE.MeshBasicMaterial({
        color: node.photo ? '#ffffff' : genColor,
      });
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 24, 24),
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
              material.color.set(genColor);
              material.needsUpdate = true;
            },
          );
        }
      }

      // Halo néon
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(radius + 2.5, 20, 20),
        new THREE.MeshBasicMaterial({
          color: isSelected ? '#facc15' : genColor,
          transparent: true,
          opacity: isSelected ? 0.35 : 0.18,
        }),
      );
      group.add(halo);

      // Anneau genre
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius + 0.6, radius + 1.6, 24),
        new THREE.MeshBasicMaterial({
          color: genderColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      group.add(ring);

      // ⭐ Label — taille écran constante
      const lifespan =
        node.birthYear !== null && node.birthYear !== undefined
          ? node.deathYear
            ? `${node.birthYear}–${node.deathYear}`
            : `${node.birthYear}`
          : '';
      const labelText = lifespan ? `${node.name}\n${lifespan}` : node.name;
      const label = createLabelSprite(labelText, 0.09);
      if (label) {
        // Position en unités monde — 40 unités sous la sphère
        // (à distance caméra ~800, ça = ~40px sur écran)
        label.position.y = -(radius + 40);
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

  const resetToPyramidView = useCallback(() => {
    if (!fgRef.current || !graphData.nodes.length) return;
    const width = containerRef.current?.clientWidth || containerWidth;
    if (width <= 0) return;

    try {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      graphData.nodes.forEach((n: any) => {
        if (typeof n.fx === 'number') {
          if (n.fx < minX) minX = n.fx;
          if (n.fx > maxX) maxX = n.fx;
        }
        if (typeof n.fy === 'number') {
          if (n.fy < minY) minY = n.fy;
          if (n.fy > maxY) maxY = n.fy;
        }
      });
      if (!isFinite(minX) || !isFinite(minY)) {
        fgRef.current.zoomToFit(600, 150);
        return;
      }

      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const pyramidWidth = Math.max(maxX - minX, 200);
      const pyramidHeight = Math.max(maxY - minY, 200);

      const paddedWidth = pyramidWidth * 1.6 + 300;
      const paddedHeight = pyramidHeight * 1.5 + 300;

      const fov = 45;
      const tanHalfFov = Math.tan((fov * Math.PI / 180) / 2);
      const aspect = width / height;

      const distH = paddedHeight / (2 * tanHalfFov);
      const distW = paddedWidth / (2 * tanHalfFov * aspect);
      const distance = Math.max(distH, distW, 500);

      fgRef.current.cameraPosition(
        { x: centerX, y: centerY + pyramidHeight * 0.1, z: distance },
        { x: centerX, y: centerY, z: 0 },
        1200,
      );
      console.log(`[FamilyTree3D] camera dist=${distance.toFixed(0)}`);
    } catch (e) {
      console.warn('[FamilyTree3D] resetToPyramidView failed', e);
      try { fgRef.current.zoomToFit(600, 150); } catch {}
    }
  }, [graphData, containerWidth, height]);

  const handleEngineStop = useCallback(() => {
    if (hasFitRef.current) return;
    hasFitRef.current = true;
    setTimeout(resetToPyramidView, 200);
  }, [resetToPyramidView]);

  useEffect(() => {
    if (!graphData.nodes.length) return;
    const t = setTimeout(resetToPyramidView, 1400);
    return () => clearTimeout(t);
  }, [graphData, resetToPyramidView]);

  useEffect(() => {
    if (recenterTrigger === 0) return;
    console.log('[FamilyTree3D] recenterTrigger:', recenterTrigger);
    setTimeout(resetToPyramidView, 100);
  }, [recenterTrigger, resetToPyramidView]);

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
      className="rounded-2xl overflow-hidden border border-cyan-500/20 bg-gradient-to-b from-[#0a0e1a] via-[#0d1424] to-[#0a0e1a]"
      style={{ height }}
    >
      <ForceGraph3D
        ref={fgRef}
        graphData={graphData as any}
        width={containerWidth}
        height={height}
        backgroundColor="rgba(0,0,0,0)"
        nodeThreeObject={nodeThreeObject as any}
        nodeThreeObjectExtend={false}
        linkColor={(link: any) =>
          link.type === 'spouse'
            ? 'rgba(236, 72, 153, 0.85)'
            : 'rgba(34, 211, 238, 0.75)'
        }
        linkOpacity={0.9}
        linkWidth={1.8}
        linkDirectionalArrowLength={5}
        linkDirectionalArrowRelPos={1}
        linkDirectionalParticles={3}
        linkDirectionalParticleWidth={3}
        linkDirectionalParticleSpeed={0.008}
        linkDirectionalParticleColor={(link: any) =>
          link.type === 'spouse' ? '#f472b6' : '#22d3ee'
        }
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