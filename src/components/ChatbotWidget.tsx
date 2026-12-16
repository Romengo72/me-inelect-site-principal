// src/components/ChatbotWidget.tsx
import { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Message {
  id: number;
  text: string;
  sender: 'bot' | 'user';
}

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, text: "Bonjour ! Je suis l'assistant virtuel de ME INELECT. Comment puis-je vous aider aujourd'hui ? (Cours de langues, Voyage, Boutique, Généalogie...)", sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!input.trim()) return;

    // 1. Ajouter le message de l'utilisateur
    const userMsg: Message = { id: Date.now(), text: input, sender: 'user' };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // 2. Simuler la réponse du Bot (Remplacé par l'IA plus tard)
    setTimeout(() => {
      let botResponse = "Je n'ai pas bien compris. Pouvez-vous reformuler ?";
      const lowerInput = input.toLowerCase();

      if (lowerInput.includes('langue') || lowerInput.includes('cours') || lowerInput.includes('russe')) {
        botResponse = "Nos cours de langues (Français, Anglais, Russe) coûtent 50 000 FCFA pour 2 mois. Vous pouvez vous inscrire directement via notre formulaire de contact !";
      } else if (lowerInput.includes('prix') || lowerInput.includes('combien')) {
        botResponse = "Les tarifs varient selon nos pôles d'activités. Pour un devis précis (Voyage, Import/Export), contactez-nous au +237 658 138 176.";
      } else if (lowerInput.includes('généalogie') || lowerInput.includes('origine')) {
        botResponse = "Notre service exclusif de Généalogie vous permet de retrouver vos origines pour 100 FCFA seulement. Rendez-vous dans l'espace dédié sur le site !";
      } else if (lowerInput.includes('bonjour') || lowerInput.includes('salut')) {
        botResponse = "Bonjour ! Ravi de vous voir sur ME INELECT. Que puis-je faire pour vous ?";
      } else if (lowerInput.includes('russe') || lowerInput.includes('russie')) {
        botResponse = "Nous avons une succursale à Moscou ! Nous vous accompagnons pour vos visas, études et traductions. Contactez notre bureau au +7 996 447 09 14.";
      }

      const botMsg: Message = { id: Date.now() + 1, text: botResponse, sender: 'bot' };
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 1500); // Délai de 1.5s pour faire "réel"
  };

  return (
    <>
      {/* Bouton flottant */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 z-50 p-4 rounded-full bg-brand-red text-white shadow-glow-red hover:scale-110 transition-transform ${isOpen ? 'hidden' : 'flex'}`}
      >
        <MessageSquare size={28} />
      </button>

      {/* Fenêtre de Chat */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-50 w-80 sm:w-96 glass-card rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-white/20"
            style={{ height: '500px' }}
          >
            {/* Header du Bot */}
            <div className="bg-brand-red p-4 flex justify-between items-center text-white">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <Bot size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Assistant ME INELECT</h3>
                  <span className="text-xs text-red-200 flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span> En ligne
                  </span>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-1 rounded-md transition">
                <X size={20} />
              </button>
            </div>

            {/* Zone des messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-brand-dark/50">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.sender === 'user' ? 'bg-brand-yellow text-brand-dark rounded-br-none' : 'bg-white/10 text-white rounded-bl-none'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white/10 text-white p-3 rounded-2xl rounded-bl-none flex gap-1 items-center">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Zone de saisie */}
            <div className="p-3 bg-black/40 border-t border-white/10 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Écrivez ici..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-yellow"
              />
              <button
                onClick={handleSend}
                className="bg-brand-yellow hover:bg-yellow-400 text-brand-dark p-2 rounded-xl transition"
              >
                <Send size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}