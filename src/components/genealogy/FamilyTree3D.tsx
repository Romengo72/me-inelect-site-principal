// src/components/genealogy/FamilyTree3D.tsx
// ⭐ v14 : v13 + légende overlay (toggle-able)
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
// @ts-ignore
import * as THREE from 'three';
import ForceGraph3D from 'react-force-graph-3d';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';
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
  first_name: string;
  last_name: string;
  gender: string;
  generation: number;
  actualGeneration: number;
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

const V_SPACING = 450;
const H_SPACING_BASE = 620;
const H_SPACING_GROWTH = 180;
const CARD_W = 440;
const CARD_H = 220;

const GEN_PALETTE = [
  { color: '#fbbf24', label: 'G0 · racine' },
  { color: '#22d3ee', label: 'G1' },
  { color: '#e879f9', label: 'G2' },
  { color: '#34d399', label: 'G3' },
  { color: '#a78bfa', label: 'G4' },
  { color: '#f472b6', label: 'G5' },
  { color: '#60a5fa', label: 'G6+' },
];

function getGenerationColor(generation: number): string {
  return GEN_PALETTE[Math.min(generation, GEN_PALETTE.length - 1)].color;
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

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createMemberCard(
  node: GraphNode,
  isSelected: boolean,
  photoCache: Map<string, HTMLImageElement>,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const genColor = getGenerationColor(node.generation);
  const genderColor =
    node.gender === 'M' ? '#3b82f6' :
    node.gender === 'F' ? '#ec4899' : '#8b5cf6';

  function drawCard(img?: HTMLImageElement) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(10, 14, 26, 0.96)';
    roundedRect(ctx, 2, 2, canvas.width - 4, canvas.height - 4, 20);
    ctx.fill();

    ctx.strokeStyle = isSelected ? '#facc15' : genColor;
    ctx.lineWidth = isSelected ? 8 : 4;
    roundedRect(ctx, 2, 2, canvas.width - 4, canvas.height - 4, 20);
    ctx.stroke();

    const photoCX = 84, photoCY = 128, photoR = 62;
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(photoCX, photoCY, photoR, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      const imgAspect = img.width / img.height;
      let drawW = photoR * 2, drawH = photoR * 2;
      let drawX = photoCX - photoR, drawY = photoCY - photoR;
      if (imgAspect > 1) {
        drawW = photoR * 2 * imgAspect;
        drawX = photoCX - drawW / 2;
      } else {
        drawH = photoR * 2 / imgAspect;
        drawY = photoCY - drawH / 2;
      }
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();
    } else {
      ctx.fillStyle = genColor + '40';
      ctx.beginPath();
      ctx.arc(photoCX, photoCY, photoR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 56px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const initials = ((node.first_name?.[0] || '?') + (node.last_name?.[0] || '')).toUpperCase();
      ctx.fillText(initials, photoCX, photoCY);
    }

    ctx.strokeStyle = genderColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(photoCX, photoCY, photoR + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px Inter, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(node.first_name || '', 176, 42);
    ctx.fillText(node.last_name || '', 176, 88);

    if (node.birthYear !== null && node.birthYear !== undefined) {
      const lifespan = node.deathYear
        ? `${node.birthYear} – ${node.deathYear}`
        : `né(e) ${node.birthYear}`;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '24px Inter, Arial, sans-serif';
      ctx.fillText(lifespan, 176, 142);
    }

    ctx.fillStyle = genColor;
    ctx.font = 'bold 20px Inter, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    const badgeText =
      node.generation !== node.actualGeneration
        ? `G${node.generation} (alliance)`
        : `G${node.generation}`;
    ctx.fillText(badgeText, canvas.width - 16, canvas.height - 12);
  }

  drawCard();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  if (node.photo) {
    const cached = photoCache.get(node.photo);
    if (cached) {
      drawCard(cached);
      texture.needsUpdate = true;
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        photoCache.set(node.photo!, img);
        drawCard(img);
        texture.needsUpdate = true;
      };
      img.onerror = () => {
        console.warn('[FamilyTree3D] photo load failed:', node.photo);
      };
      img.src = node.photo;
    }
  }

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(CARD_W, CARD_H, 1);
  sprite.renderOrder = 999;
  return sprite;
}

// ⭐ LÉGENDE overlay (toggle-able)
function Legend({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="absolute top-4 right-4 z-20 bg-[#0a0e1a]/95 backdrop-blur-sm border border-cyan-500/40 rounded-xl shadow-2xl text-xs text-gray-200 max-w-[280px]"
      onClick={e => e.stopPropagation()}
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-cyan-500/30">
        <div className="flex items-center gap-2 font-bold text-cyan-300">
          <HelpCircle size={14} /> LÉGENDE
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition"
          title="Fermer"
        >
          <X size={14} />
        </button>
      </div>

      <div className="p-3 space-y-3">
        {/* GÉNÉRATIONS */}
        <div>
          <div className="text-[10px] font-bold uppercase text-gray-400 mb-1.5 tracking-wider">
            Générations (bordure carte)
          </div>
          <div className="space-y-1">
            {GEN_PALETTE.map((g, i) => (
              <div key={i} className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-sm border-2 flex-shrink-0"
                  style={{ borderColor: g.color, backgroundColor: g.color + '40' }}
                />
                <span>{g.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* GENRES */}
        <div>
          <div className="text-[10px] font-bold uppercase text-gray-400 mb-1.5 tracking-wider">
            Genres (anneau photo)
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full border-2 flex-shrink-0" style={{ borderColor: '#3b82f6' }} />
              <span>Homme</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full border-2 flex-shrink-0" style={{ borderColor: '#ec4899' }} />
              <span>Femme</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full border-2 flex-shrink-0" style={{ borderColor: '#8b5cf6' }} />
              <span>Autre</span>
            </div>
          </div>
        </div>

        {/* LIENS */}
        <div>
          <div className="text-[10px] font-bold uppercase text-gray-400 mb-1.5 tracking-wider">
            Liens
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-cyan-400 font-bold">──▶</span>
              <span>Parent → Enfant</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-pink-400 font-bold">◄─►</span>
              <span>Conjoint(e)s</span>
            </div>
          </div>
        </div>

        {/* CARTE */}
        <div>
          <div className="text-[10px] font-bold uppercase text-gray-400 mb-1.5 tracking-wider">
            Carte membre
          </div>
          <ul className="space-y-1 text-[11px] text-gray-300">
            <li>📷 Photo (ou initiales)</li>
            <li>👤 Prénom · Nom</li>
            <li>📅 Né(e) XXXX ou XXXX – YYYY</li>
            <li>
              <span className="text-amber-300 font-bold">Gx</span> : génération
            </li>
            <li>
              <span className="text-amber-300 font-bold">Gx (alliance)</span> : conjoint(e)
              sans filiation directe → aligné(e) sur la génération du conjoint
            </li>
          </ul>
        </div>

        {/* INTERACTION */}
        <div className="pt-2 border-t border-white/10 text-[10px] text-gray-500">
          🖱️ Glisser : tourner · Molette : zoom · Clic droit : déplacer ·
          Clic carte : détails
        </div>
      </div>
    </div>
  );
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
  const photoCache = useRef<Map<string, HTMLImageElement>>(new Map());
  const [containerWidth, setContainerWidth] = useState<number>(800);
  const [webglOk] = useState<boolean>(() => isWebGLAvailable());
  const [showLegend, setShowLegend] = useState<boolean>(true);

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
    const effectiveGen = new Map<number, number>();
    members.forEach(m => effectiveGen.set(m.id, m.generation ?? 0));

    let changed = true;
    let iterations = 0;
    const maxIter = members.length + 2;
    while (changed && iterations < maxIter) {
      changed = false;
      iterations++;
      members.forEach(m => {
        m.spouse_ids.forEach(sid => {
          if (!members.some(x => x.id === sid)) return;
          const myGen = effectiveGen.get(m.id) ?? 0;
          const spGen = effectiveGen.get(sid) ?? 0;
          const maxGen = Math.max(myGen, spGen);
          if (myGen < maxGen) { effectiveGen.set(m.id, maxGen); changed = true; }
          if (spGen < maxGen) { effectiveGen.set(sid, maxGen); changed = true; }
        });
      });
    }

    members.forEach(m => {
      const actual = m.generation ?? 0;
      const eff = effectiveGen.get(m.id) ?? 0;
      if (actual !== eff) {
        console.log(`[FamilyTree3D] ${m.first_name} ${m.last_name}: actual=G${actual} → effective=G${eff} (alliance)`);
      }
    });

    const nodes: GraphNode[] = members.map(m => ({
      id: m.id,
      name: `${m.first_name} ${m.last_name}`,
      first_name: m.first_name,
      last_name: m.last_name,
      gender: m.gender,
      generation: effectiveGen.get(m.id) ?? (m.generation ?? 0),
      actualGeneration: m.generation ?? 0,
      photo: m.photo,
      birthYear: m.birth_date ? new Date(m.birth_date).getFullYear() : null,
      deathYear: m.death_date ? new Date(m.death_date).getFullYear() : null,
      val: 8,
    }));

    const byGen: Record<number, FamilyMember[]> = {};
    members.forEach(m => {
      const g = effectiveGen.get(m.id) ?? (m.generation ?? 0);
      if (!byGen[g]) byGen[g] = [];
      byGen[g].push(m);
    });

    const groupKey = (m: FamilyMember) => {
      const allParentIds = [
        ...m.parent_ids,
        ...m.spouse_ids.flatMap(sid => {
          const sp = members.find(x => x.id === sid);
          return sp?.parent_ids ?? [];
        }),
      ];
      return allParentIds.length ? Math.min(...allParentIds) : 999999;
    };

    Object.keys(byGen).forEach((gKey: string) => {
      const list = byGen[parseInt(gKey, 10)];
      list.sort((a, b) => {
        const ka = groupKey(a);
        const kb = groupKey(b);
        if (ka !== kb) return ka - kb;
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
      return createMemberCard(node, node.id === selectedId, photoCache.current);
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
        fgRef.current.zoomToFit(600, 200);
        return;
      }

      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const paddedWidth = (maxX - minX) + CARD_W + 400;
      const paddedHeight = (maxY - minY) + CARD_H + 300;

      const fov = 45;
      const tanHalfFov = Math.tan((fov * Math.PI / 180) / 2);
      const aspect = width / height;

      const distH = paddedHeight / (2 * tanHalfFov);
      const distW = paddedWidth / (2 * tanHalfFov * aspect);
      const distance = Math.max(distH, distW, 600);

      fgRef.current.cameraPosition(
        { x: centerX, y: centerY + (maxY - minY) * 0.1, z: distance },
        { x: centerX, y: centerY, z: 0 },
        1200,
      );
      console.log(`[FamilyTree3D] camera dist=${distance.toFixed(0)}`);
    } catch (e) {
      console.warn('[FamilyTree3D] resetToPyramidView failed', e);
      try { fgRef.current.zoomToFit(600, 200); } catch {}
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
    setTimeout(resetToPyramidView, 100);
  }, [recenterTrigger, resetToPyramidView]);

  if (!webglOk) {
    return (
      <div className="rounded-2xl border border-orange-500/30 bg-orange-500/5 p-6" style={{ minHeight: height }}>
        <div className="flex items-center gap-2 text-orange-400 mb-4">
          <AlertTriangle size={20} />
          <h3 className="font-bold">WebGL indisponible</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {members.map(m => (
            <button key={m.id} onClick={() => onSelect(m)} className="text-left bg-white/5 hover:bg-white/10 rounded-lg p-3 transition">
              <span className="text-white font-semibold">{m.first_name} {m.last_name}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (graphData.nodes.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0a0e1a] flex items-center justify-center" style={{ height }}>
        <p className="text-gray-500">Aucun membre à afficher</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative rounded-2xl overflow-hidden border border-cyan-500/20 bg-gradient-to-b from-[#0a0e1a] via-[#0d1424] to-[#0a0e1a]"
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
            ? 'rgba(236, 72, 153, 0.9)'
            : 'rgba(34, 211, 238, 0.85)'
        }
        linkOpacity={0.9}
        linkWidth={2.2}
        linkDirectionalArrowLength={6}
        linkDirectionalArrowRelPos={1}
        linkDirectionalParticles={2}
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

      {/* ⭐ LÉGENDE overlay */}
      {showLegend && <Legend onClose={() => setShowLegend(false)} />}

      {/* Bouton "?" pour rouvrir la légende */}
      {!showLegend && (
        <button
          onClick={() => setShowLegend(true)}
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-cyan-500/20 hover:bg-cyan-500/40 border border-cyan-500/50 text-cyan-300 flex items-center justify-center transition shadow-lg"
          title="Afficher la légende"
        >
          <HelpCircle size={18} />
        </button>
      )}
    </div>
  );
}