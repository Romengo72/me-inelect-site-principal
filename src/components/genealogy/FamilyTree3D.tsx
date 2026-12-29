// src/components/genealogy/FamilyTree3D.tsx
// ⭐ v10 : caméra optimisée + labels lisibles + schéma futuriste néon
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

// ─── Layout pyramide ────────────────────────────────────────
const V_SPACING = 240;              // écart vertical entre générations
const H_SPACING_BASE = 220;         // écart horizontal minimum
const H_SPACING_GROWTH = 120;       // croissance par génération

// ─── Palette futuriste (par génération) ─────────────────────
function getGenerationColor(generation: number): string {
  const palette = [
    '#fbbf24',   // gen 0 : or (racine)
    '#22d3ee',   // gen 1 : cyan
    '#e879f9',   // gen 2 : magenta
    '#34d399',   // gen 3 : vert néon
    '#a78bfa',   // gen 4 : violet
    '#f472b6',   // gen 5 : rose
    '#60a5fa',   // gen 6+ : bleu ciel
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

// ⭐ Sprite texte grande taille + bordure lumineuse
function createLabelSprite(text: string, heightWorldUnits: number = 11): any {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontSize = 56;
  const lineHeight = fontSize * 1.15;
  const padding = 24;

  ctx.font = `bold ${fontSize}px Inter, Arial, sans-serif`;
  const lines = text.split('\n');
  const maxWidth = Math.max(...lines.map(l => ctx.measureText(l).width));

  canvas.width = Math.ceil(maxWidth + padding * 2);
  canvas.height = Math.ceil(lines.length * lineHeight + padding * 2);

  // Fond sombre avec bordure lumineuse cyan
  ctx.fillStyle = 'rgba(10, 14, 26, 0.9)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(34, 211, 238, 0.6)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

  // Texte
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

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false, // ⭐ toujours au-dessus des sphères
  });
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

  // ─── Rendu des nœuds (futuriste néon + photo + label) ──────
  const nodeThreeObject = useCallback(
    (node: GraphNode) => {
      const group = new THREE.Group();
      const isSelected = node.id === selectedId;
      const genColor = getGenerationColor(node.generation);
      const genderColor =
        node.gender === 'M' ? '#3b82f6' :
        node.gender === 'F' ? '#ec4899' : '#8b5cf6';

      const radius = isSelected ? 12 : 9;

      // ─── Sphère centrale (photo ou couleur) ───────────────
      const material = new THREE.MeshBasicMaterial({
        color: node.photo ? '#ffffff' : genColor,
      });
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 32, 32),
        material,
      );
      group.add(sphere);

      // Photo (si uploadée)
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

      // ─── Halo lumineux (effet néon) ────────────────────────
      const haloSize = isSelected ? radius + 4 : radius + 2.5;
      const haloColor = isSelected ? '#facc15' : genColor;
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(haloSize, 24, 24),
        new THREE.MeshBasicMaterial({
          color: haloColor,
          transparent: true,
          opacity: isSelected ? 0.35 : 0.18,
        }),
      );
      group.add(halo);

      // Halo externe pour sélection (pulsation visuelle)
      if (isSelected) {
        const pulseHalo = new THREE.Mesh(
          new THREE.SphereGeometry(radius + 7, 24, 24),
          new THREE.MeshBasicMaterial({
            color: '#facc15',
            transparent: true,
            opacity: 0.15,
          }),
        );
        group.add(pulseHalo);
      }

      // ─── Ring (anneau fin coloré) ──────────────────────────
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius + 0.5, radius + 1.5, 32),
        new THREE.MeshBasicMaterial({
          color: genderColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.8,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      group.add(ring);

      // ─── Label (nom + années) ──────────────────────────────
      const lifespan =
        node.birthYear !== null && node.birthYear !== undefined
          ? node.deathYear
            ? `${node.birthYear}–${node.deathYear}`
            : `${node.birthYear}`
          : '';
      const labelText = lifespan ? `${node.name}\n${lifespan}` : node.name;
      const label = createLabelSprite(labelText, 11);
      if (label) {
        label.position.y = -radius - 14;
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

  // ─── Vue caméra optimisée (marges + FOV adaptatif) ─────────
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

      // ⭐ Marges généreuses : +60% en width, +50% en height (pour labels)
      const paddedWidth = pyramidWidth * 1.3 + 300;
      const paddedHeight = pyramidHeight * 1.5 + 300;

      const fov = 45;
      const tanHalfFov = Math.tan((fov * Math.PI / 180) / 2);
      const aspect = width / height;

      // Distance nécessaire pour que la pyramide + labels tiennent
      const distH = paddedHeight / (2 * tanHalfFov);
      const distW = paddedWidth / (2 * tanHalfFov * aspect);
      const distance = Math.max(distH, distW, 500);

      // ⭐ Translation douce, vue frontale avec léger plongeon
      fgRef.current.cameraPosition(
        { x: centerX, y: centerY + pyramidHeight * 0.1, z: distance },
        { x: centerX, y: centerY, z: 0 },
        1200,
      );
      console.log(`[FamilyTree3D] camera set (dist=${distance.toFixed(0)}, w=${paddedWidth.toFixed(0)}, h=${paddedHeight.toFixed(0)})`);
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

  // ─── Fallbacks ─────────────────────────────────────────────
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
            ? 'rgba(236, 72, 153, 0.8)'   // rose néon conjoints
            : 'rgba(34, 211, 238, 0.7)'   // cyan néon parents
        }
        linkOpacity={0.85}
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