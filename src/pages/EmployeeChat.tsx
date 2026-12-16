// src/pages/EmployeeChat.tsx
import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { Send, Users, ArrowLeft, WifiOff, Wifi, Loader, LogOut, DoorOpen } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface MessageData {
  room: string;
  author: string;
  message: string;
  time: string;
}

// ⭐ En dev ET en prod, on pointe vers le serveur Render (toujours en ligne 24/7)
const SOCKET_URL = 'https://me-inelect-chat-service.onrender.com';

const ROOMS = [
  { id: 'general', label: '💬 Général', desc: 'Discussion générale entre employés' },
  { id: 'direction', label: '👔 Direction', desc: 'Canal réservé à la direction' },
  { id: 'russie', label: '🇷🇺 Succursale Russie', desc: 'Équipe de Moscou' },
  { id: 'shop', label: '🛒 Me_Shop Support', desc: 'Support boutique en ligne' },
  { id: 'legend', label: '⚽ Me2/3Legend Support', desc: 'Support paris sportifs' },
  { id: 'restaurant', label: '🍽️ Me_Restaurant', desc: 'Équipe restaurant' },
  { id: 'genealogie', label: '🧬 Généalogie', desc: 'Équipe généalogie' },
];

export default function EmployeeChat() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [room, setRoom] = useState<string | null>(null); // ⭐ null = pas encore choisi
  const [currentMessage, setCurrentMessage] = useState('');
  const [messageList, setMessageList] = useState<MessageData[]>([]);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  const username = user?.username || 'Anonyme';

  // ⭐ Connexion Socket dès l'arrivée sur la page (sans attendre le choix de salle)
  useEffect(() => {
    setConnecting(true);
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 3,
      reconnectionDelay: 2000,
      timeout: 10000,
    });

    newSocket.on('connect', () => {
      console.log('🟢 Connecté au serveur de chat');
      setConnected(true);
      setConnecting(false);
    });

    newSocket.on('disconnect', () => {
      console.log('🔴 Déconnecté');
      setConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.error('❌ Erreur:', err.message);
      setConnected(false);
      setConnecting(false);
    });

    newSocket.on('receive_message', (data: MessageData) => {
      setMessageList((list) => [...list, data]);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messageList]);

  // ⭐ Choix de la salle
  const joinRoom = (selectedRoom: string) => {
    setRoom(selectedRoom);
    setMessageList([]);
    if (socket && socket.connected) {
      socket.emit('join_room', { username, room: selectedRoom });
    }
  };

  // ⭐ Quitter la salle pour revenir au choix
  const leaveRoom = () => {
    if (socket && socket.connected && room) {
      socket.emit('leave_room', { room });
    }
    setRoom(null);
    setMessageList([]);
  };

  const sendMessage = () => {
    if (currentMessage.trim() === '') return;
    if (!socket || !socket.connected) {
      console.warn('⚠️ Socket non connecté — message non envoyé');
      return;
    }
    if (!room) return;

    const messageData: MessageData = {
      room,
      author: username,
      message: currentMessage,
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };

    socket.emit('send_message', messageData);
    setMessageList((list) => [...list, messageData]);
    setCurrentMessage('');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // ⭐ ÉCRAN 1 : Sélection de la salle (avant d'entrer dans le chat)
  if (!room) {
    return (
      <div className="min-h-screen bg-brand-dark pt-24 pb-8 px-4">
        <div className="max-w-4xl mx-auto">
          
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <Link to="/" className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-brand-yellow transition">
                <ArrowLeft size={18} />
              </Link>
              <h1 className="text-2xl font-bold text-white">Portail Employés</h1>
            </div>
            <button onClick={handleLogout}
              className="flex items-center gap-2 text-red-400 hover:text-red-300 bg-red-500/10 px-4 py-2 rounded-lg transition-colors">
              <LogOut size={18} /> Déconnexion
            </button>
          </div>

          {/* Bandeau de connexion */}
          {connecting && (
            <div className="bg-blue-500/20 border border-blue-500/30 rounded-xl px-6 py-3 mb-6 flex items-center gap-2 text-blue-300 text-sm">
              <Loader size={16} className="animate-spin" /> Connexion au serveur de chat...
            </div>
          )}
          {!connecting && !connected && (
            <div className="bg-red-500/20 border border-red-500/30 rounded-xl px-6 py-3 mb-6 flex items-center gap-2 text-red-300 text-sm">
              <WifiOff size={16} /> Serveur de chat hors ligne. Vérifiez votre connexion.
            </div>
          )}
          {connected && (
            <div className="bg-green-500/20 border border-green-500/30 rounded-xl px-6 py-3 mb-6 flex items-center gap-2 text-green-300 text-sm">
              <Wifi size={16} /> Connecté au serveur de chat
            </div>
          )}

          {/* Titre */}
          <div className="text-center mb-8">
            <p className="text-gray-400 mb-2">Bienvenue, <span className="text-brand-yellow font-semibold">{username}</span></p>
            <h2 className="text-3xl font-black text-white mb-2">Choisissez une salle</h2>
            <p className="text-gray-500 text-sm">Sélectionnez le canal sur lequel vous souhaitez discuter</p>
          </div>

          {/* Grille de salles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROOMS.map((r) => (
              <button
                key={r.id}
                onClick={() => joinRoom(r.id)}
                disabled={!connected}
                className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all text-left group disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1 group-hover:text-brand-yellow transition">
                      {r.label}
                    </h3>
                    <p className="text-gray-400 text-sm">{r.desc}</p>
                  </div>
                  <DoorOpen size={24} className="text-gray-500 group-hover:text-brand-yellow transition" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ⭐ ÉCRAN 2 : Chat dans une salle
  return (
    <div className="min-h-screen bg-brand-dark pt-24 pb-8 px-4 flex justify-center">
      <div className="glass-card w-full max-w-4xl rounded-2xl flex flex-col h-[75vh] overflow-hidden border border-white/10">
        
        {/* Bandeau d'état */}
        {connecting && (
          <div className="bg-blue-500/20 border-b border-blue-500/30 px-6 py-2 flex items-center gap-2 text-blue-300 text-sm">
            <Loader size={16} className="animate-spin" /> Connexion au serveur de chat...
          </div>
        )}
        {!connecting && !connected && (
          <div className="bg-red-500/20 border-b border-red-500/30 px-6 py-2 flex items-center gap-2 text-red-300 text-sm">
            <WifiOff size={16} /> Serveur de chat hors ligne — Les messages ne seront pas envoyés.
          </div>
        )}
        {connected && (
          <div className="bg-green-500/20 border-b border-green-500/30 px-6 py-1 flex items-center gap-2 text-green-300 text-xs">
            <Wifi size={14} /> Connecté au serveur de chat
          </div>
        )}

        {/* Header du chat */}
        <div className="bg-black/40 px-6 py-4 border-b border-white/10 flex justify-between items-center flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <button onClick={leaveRoom} title="Changer de salle"
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-brand-yellow transition">
              <ArrowLeft size={18} />
            </button>
            <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
            <h2 className="text-lg font-bold text-white">
              {ROOMS.find(r => r.id === room)?.label || room}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <Users size={16} /> {username}
            </div>
            {/* ⭐ Bouton de déconnexion */}
            <button onClick={handleLogout}
              title="Se déconnecter"
              className="flex items-center gap-2 text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 rounded-lg transition-colors text-sm">
              <LogOut size={16} /> Déconnexion
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messageList.length === 0 && (
            <div className="text-center text-gray-500 mt-10">
              Aucun message dans cette salle. Commencez la conversation !
            </div>
          )}
          {messageList.map((msg, i) => (
            <div key={i} className={`flex flex-col ${msg.author === username ? 'items-end' : 'items-start'}`}>
              <span className="text-xs text-gray-400 mb-1 ml-1">
                {msg.author === username ? 'Vous' : msg.author} • {msg.time}
              </span>
              <div className={`px-4 py-2 rounded-2xl max-w-[70%] ${
                msg.author === username ? 'bg-brand-red text-white rounded-tr-none' : 'bg-white/10 text-gray-100 rounded-tl-none'
              }`}>
                {msg.message}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Saisie */}
        <div className="p-4 bg-black/40 border-t border-white/10 flex gap-3">
          <input type="text" value={currentMessage} placeholder="Écrivez votre message..."
            onChange={(e) => setCurrentMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow" />
          <button onClick={sendMessage} disabled={!connected}
            className="bg-brand-yellow hover:bg-yellow-400 text-brand-dark px-6 rounded-xl font-bold transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}