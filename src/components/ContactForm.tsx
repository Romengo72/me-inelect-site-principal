// src/components/ContactForm.tsx
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, User, FileText, Send, Phone, CheckCircle, MessageSquare } from 'lucide-react';
import { apiClient } from '../api/client';

export default function ContactForm() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await apiClient.post('/api/comptes/contact/', form);
      setSent(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
      setTimeout(() => setSent(false), 6000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erreur lors de l\'envoi.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="contact-form" className="py-20 px-4 bg-black/30">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 text-brand-yellow mb-4">
            <MessageSquare size={24} />
            <span className="text-sm font-bold uppercase tracking-wider">Contact</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
            Écrivez-nous
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Une question, un projet, une demande de devis ? Nous vous répondons sous 24h ouvrées.
          </p>
        </div>

        {sent && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-green-500/20 border border-green-500/30 rounded-2xl p-6 mb-6 text-center"
          >
            <CheckCircle className="text-green-400 mx-auto mb-2" size={32} />
            <p className="text-white font-semibold">Message envoyé !</p>
            <p className="text-gray-300 text-sm mt-1">
              Nous vous répondrons dès que possible à l'adresse indiquée.
            </p>
          </motion.div>
        )}

        {error && (
          <div className="bg-red-500/20 border border-red-500/30 rounded-2xl p-4 mb-6 text-center text-red-300 text-sm">
            {error}
          </div>
        )}

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          onSubmit={handleSubmit}
          className="glass-card rounded-2xl p-8 border border-white/10 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">
                Nom complet <span className="text-brand-red">*</span>
              </label>
              <div className="relative">
                <User size={18} className="absolute left-3 top-3.5 text-gray-500" />
                <input
                  type="text" required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">
                Email <span className="text-brand-red">*</span>
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-3.5 text-gray-500" />
                <input
                  type="email" required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">Téléphone</label>
              <div className="relative">
                <Phone size={18} className="absolute left-3 top-3.5 text-gray-500" />
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+237 ..."
                  className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">
                Sujet <span className="text-brand-red">*</span>
              </label>
              <div className="relative">
                <FileText size={18} className="absolute left-3 top-3.5 text-gray-500" />
                <input
                  type="text" required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Ex: Demande d'information"
                  className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">
              Message <span className="text-brand-red">*</span>
            </label>
            <textarea
              required rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Décrivez votre demande..."
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow resize-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              {form.message.length}/2000 caractères
            </p>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {sending ? (
              <>Envoi en cours...</>
            ) : (
              <><Send size={18} /> Envoyer le message</>
            )}
          </button>
        </motion.form>

        <p className="text-center text-gray-500 text-xs mt-4">
          Vos données sont traitées de manière confidentielle.
        </p>
      </div>
    </section>
  );
}