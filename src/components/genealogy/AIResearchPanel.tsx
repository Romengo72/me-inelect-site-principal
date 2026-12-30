// src/components/genealogy/AIResearchPanel.tsx
// ⭐ v3 : aucune URL externe cassée (familysearch.org/developers → 404)
import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Loader, AlertCircle, CheckCircle,
  Database, Globe, Users, MapPin, Calendar, Info, ExternalLink,
} from 'lucide-react';
import { genealogyApi } from '../../api/genealogy';
import type { AIResearchJob, AIDiscovery, AISourcesResponse } from '../../types/genealogy';

interface Props {
  familyId: number;
  memberCount: number;
  onRefresh?: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  familysearch: 'FamilySearch',
  wikitree: 'WikiTree',
};

const SOURCE_COLORS: Record<string, string> = {
  familysearch: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  wikitree: 'bg-green-500/20 text-green-300 border-green-500/40',
};

function getConfidenceStyle(confidence: number) {
  if (confidence >= 85) return { color: 'text-green-400', bg: 'bg-green-500/20', label: 'Fiable' };
  if (confidence >= 70) return { color: 'text-yellow-400', bg: 'bg-yellow-500/20', label: 'Probable' };
  if (confidence >= 50) return { color: 'text-orange-400', bg: 'bg-orange-500/20', label: 'Possible' };
  return { color: 'text-gray-400', bg: 'bg-gray-500/20', label: 'Faible' };
}

export default function AIResearchPanel({ familyId, memberCount, onRefresh }: Props) {
  const [sources, setSources] = useState<AISourcesResponse | null>(null);
  const [job, setJob] = useState<AIResearchJob | null>(null);
  const [discoveries, setDiscoveries] = useState<AIDiscovery[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);

  const loadSources = useCallback(() => {
    genealogyApi.aiSourcesStatus()
      .then(res => setSources(res as AISourcesResponse))
      .catch(() => {});
  }, []);

  useEffect(() => { loadSources(); }, [loadSources]);

  const pollJob = useCallback(async (jobId: number) => {
    try {
      const status = await genealogyApi.getAIJobStatus(familyId, jobId) as AIResearchJob;
      setJob(status);
      if (status.status === 'completed' || status.status === 'failed') {
        setPolling(false);
        const discRes = await genealogyApi.listAIDiscoveries(familyId, jobId) as { discoveries: AIDiscovery[] };
        setDiscoveries(discRes.discoveries || []);
        if (onRefresh) onRefresh();
      }
    } catch {
      setPolling(false);
    }
  }, [familyId, onRefresh]);

  useEffect(() => {
    if (!polling || !job?.id) return;
    const interval = setInterval(() => pollJob(job.id), 1500);
    return () => clearInterval(interval);
  }, [polling, job?.id, pollJob]);

  const handleStart = async () => {
    setError(null);
    setDiscoveries([]);
    setJob(null);
    setLoading(true);
    try {
      const result = await genealogyApi.startAIResearch(familyId) as AIResearchJob;
      setJob(result);
      if (result.status === 'completed' || result.status === 'failed') {
        const discRes = await genealogyApi.listAIDiscoveries(familyId, result.id) as { discoveries: AIDiscovery[] };
        setDiscoveries(discRes.discoveries || []);
        if (onRefresh) onRefresh();
      } else {
        setPolling(true);
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erreur lors du lancement.');
    } finally {
      setLoading(false);
    }
  };

  const anyConfigured = sources && (sources.familysearch.configured || sources.wikitree.configured);
  const isRunning = job?.status === 'running' || job?.status === 'pending';
  const isCompleted = job?.status === 'completed';

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl border border-white/10 p-6">
        <div className="flex items-start gap-3 mb-4">
          <Sparkles className="text-brand-yellow flex-shrink-0 mt-1" size={24} />
          <div>
            <h2 className="text-white font-bold text-xl mb-1">Recherche IA d'origines</h2>
            <p className="text-gray-400 text-sm">
              Notre IA interroge les bases généalogiques publiques mondiales à partir
              des informations de votre QCM. Elle complète automatiquement votre arbre
              avec les découvertes fiables et vous présente un rapport de découverte.
            </p>
          </div>
        </div>

        {sources && (
          <div className="grid md:grid-cols-2 gap-3 mb-4">
            {(['familysearch', 'wikitree'] as const).map(key => {
              const s = sources[key];
              return (
                <div key={key}
                  className={`rounded-lg p-3 border ${s.configured ? 'bg-green-500/10 border-green-500/30' : 'bg-gray-500/10 border-gray-500/30'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Globe size={14} className={s.configured ? 'text-green-400' : 'text-gray-500'} />
                      <span className="text-white font-semibold text-sm">{s.name}</span>
                    </div>
                    {s.configured ? (
                      <span className="text-xs text-green-400 font-bold">✓ Prêt</span>
                    ) : (
                      <span className="text-xs text-gray-500">Non configuré</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400">{s.description}</p>
                </div>
              );
            })}
          </div>
        )}

        {memberCount === 0 && (
          <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3 mb-4 text-sm text-orange-300 flex items-center gap-2">
            <AlertCircle size={16} />
            Ajoutez au moins un membre (via QCM ou manuellement) avant de lancer la recherche.
          </div>
        )}

        {!anyConfigured && sources && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4 text-sm text-red-300 flex items-start gap-2">
            <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1">Aucune source externe configurée</p>
              <p className="text-xs mb-1">
                L'administrateur doit contacter le support ME INELECT pour activer
                les sources de recherche externes (FamilySearch, WikiTree).
              </p>
              <p className="text-xs">
                Variables d'environnement attendues sur le serveur :{' '}
                <code className="bg-black/40 px-1 rounded">FAMILYSEARCH_CLIENT_ID</code> et{' '}
                <code className="bg-black/40 px-1 rounded">FAMILYSEARCH_CLIENT_SECRET</code>.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-lg mb-4 flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <button
          onClick={handleStart}
          disabled={loading || isRunning || memberCount === 0 || !anyConfigured}
          className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-3 rounded-xl font-bold transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading || isRunning ? (
            <><Loader size={18} className="animate-spin" /> Recherche en cours…</>
          ) : (
            <><Sparkles size={18} /> Lancer la recherche IA</>
          )}
        </button>
      </div>

      <AnimatePresence>
        {job && isRunning && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="glass-card rounded-2xl border border-brand-yellow/40 p-6"
          >
            <div className="flex items-center gap-3 mb-3">
              <Loader className="animate-spin text-brand-yellow" size={20} />
              <div className="flex-1">
                <p className="text-white font-semibold">Recherche en cours…</p>
                <p className="text-xs text-gray-400">{job.current_step}</p>
              </div>
              <span className="text-brand-yellow font-bold">{job.progress}%</span>
            </div>
            <div className="w-full bg-black/50 rounded-full h-2 overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-brand-yellow to-cyan-400"
                initial={{ width: 0 }}
                animate={{ width: `${job.progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {job && isCompleted && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-2xl border border-green-500/30 p-6"
          >
            <div className="flex items-start gap-3 mb-4">
              <CheckCircle className="text-green-400 flex-shrink-0 mt-1" size={24} />
              <div>
                <h3 className="text-white font-bold text-lg">Rapport de découverte</h3>
                <p className="text-gray-400 text-sm">{job.current_step}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-black/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-black text-cyan-400">{job.discoveries_count}</p>
                <p className="text-xs text-gray-400">Découvertes</p>
              </div>
              <div className="bg-black/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-black text-green-400">{job.auto_added_count}</p>
                <p className="text-xs text-gray-400">Ajoutées à l'arbre</p>
              </div>
              <div className="bg-black/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-black text-brand-yellow">{job.sources_queried.length}</p>
                <p className="text-xs text-gray-400">Sources</p>
              </div>
            </div>

            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 mb-4 text-sm text-blue-300 flex items-start gap-2">
              <Info size={16} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-1">Information de découverte</p>
                <p className="text-xs">
                  Les découvertes fiables (≥ 85 %) sont déjà <strong>ajoutées automatiquement</strong> à votre arbre.
                  Les autres sont présentées ci-dessous comme informations à explorer — vous n'avez rien à valider.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {discoveries.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-white font-bold text-lg flex items-center gap-2">
            <Database size={18} className="text-brand-yellow" />
            Découvertes ({discoveries.length})
          </h3>
          {discoveries.map(d => {
            const conf = getConfidenceStyle(d.confidence);
            return (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-xl p-4 border ${
                  d.added_to_tree
                    ? 'bg-green-500/10 border-green-500/30'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h4 className="text-white font-bold">
                        {d.first_name} {d.last_name}
                      </h4>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${conf.bg} ${conf.color}`}>
                        {d.confidence}% · {conf.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${SOURCE_COLORS[d.source] || 'bg-gray-500/20 text-gray-300 border-gray-500/30'}`}>
                        {SOURCE_LABELS[d.source] || d.source}
                      </span>
                      {d.added_to_tree && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-green-500/30 text-green-300">
                          ✓ Dans l'arbre
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
                      {d.birth_date && (
                        <span className="flex items-center gap-1">
                          <Calendar size={11} /> {new Date(d.birth_date).getFullYear()}
                        </span>
                      )}
                      {d.birth_place && (
                        <span className="flex items-center gap-1">
                          <MapPin size={11} /> {d.birth_place}
                        </span>
                      )}
                      {d.related_to_member && (
                        <span className="flex items-center gap-1">
                          <Users size={11} /> Lié à <strong>{d.related_to_member.name}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {d.source_url && d.source_url.startsWith('https://www.familysearch.org/') && (
                    <a
                      href={d.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 text-xs flex items-center gap-1 whitespace-nowrap"
                    >
                      Voir source <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {job && isCompleted && discoveries.length === 0 && (
        <div className="glass-card rounded-2xl border border-white/10 p-12 text-center">
          <Database className="mx-auto text-gray-500 mb-4" size={48} />
          <h3 className="text-xl font-bold text-white mb-2">Aucune découverte</h3>
          <p className="text-gray-400 text-sm">
            L'IA n'a trouvé aucune correspondance fiable dans les sources publiques.
            Essayez de compléter davantage votre QCM (lieux, dates précises) puis relancez.
          </p>
        </div>
      )}
    </div>
  );
}