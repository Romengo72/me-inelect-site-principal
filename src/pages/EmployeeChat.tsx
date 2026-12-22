// src/pages/EmployeeChat.tsx
import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import {
  Send, Users, ArrowLeft, Wifi, Loader, LogOut,
  Paperclip, X, FileText, Image as ImageIcon, Video,
  Download, MessageSquare, User as UserIcon, Search, Phone,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import VideoCallModal from '../components/VideoCallModal';
import GroupCallModal from '../components/GroupCallModal';

interface Attachment {
  url: string;
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
}

interface MessageData {
  room?: string;
  from?: string;
  to?: string;
  author: string;
  message: string;
  time: string;
  attachment?: Attachment;
}

interface Employee {
  id: number;
  username: string;
  full_name: string;
  email: string;
  role: 'admin' | 'gestionnaire' | 'agent';
  position_name: string | null;
  position_service: string | null;
}

interface Room {
  id: string;
  label: string;
  desc: string;
}

const SOCKET_URL = import.meta.env.PROD
  ? 'https://me-inelect-chat-service.onrender.com'
  : 'http://localhost:4000';

type Mode = 'rooms' | 'chat' | 'dm-list' | 'dm-chat';

export default function EmployeeChat() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [mode, setMode] = useState<Mode>('rooms');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [room, setRoom] = useState<string | null>(null);
  const [dmTarget, setDmTarget] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentMessage, setCurrentMessage] = useState('');
  const [roomMessages, setRoomMessages] = useState<MessageData[]>([]);
  const [dmMessages, setDmMessages] = useState<Record<string, MessageData[]>>({});
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [unreadDMs, setUnreadDMs] = useState<Record<string, number>>({});
  const [callTarget, setCallTarget] = useState<string | null>(null);
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [groupCallRoom, setGroupCallRoom] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const username = user?.username || 'Anonyme';

  // ⭐ Charger les salles accessibles + employés pour DM
  useEffect(() => {
    apiClient.get('/api/comptes/my-rooms/')
      .then(res => setRooms(res.data.rooms || []))
      .catch(() => setRooms([{ id: 'general', label: '💬 Général', desc: 'Discussion générale' }]));

    apiClient.get('/api/comptes/employees-for-dm/')
      .then(res => setEmployees(res.data || []))
      .catch(() => setEmployees([]));
  }, []);

  // ⭐ Connexion Socket + enregistrement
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
      newSocket.emit('register_user', {
        username,
        role: user?.role || (user?.is_superuser ? 'admin' : user?.is_staff ? 'gestionnaire' : 'agent'),
        is_superuser: user?.is_superuser || false,
        is_staff: user?.is_staff || false,
      });
    });

    newSocket.on('disconnect', () => setConnected(false));
    newSocket.on('connect_error', (err) => {
      console.error('❌ Erreur:', err.message);
      setConnected(false);
      setConnecting(false);
    });

    newSocket.on('receive_room_message', (data: MessageData) => {
      setRoomMessages((list) => [...list, data]);
    });

    newSocket.on('receive_dm', (data: MessageData) => {
      const from = data.from || data.author;
      setDmMessages((prev) => ({
        ...prev,
        [from]: [...(prev[from] || []), data],
      }));
      setUnreadDMs((prev) => {
        if (dmTarget === from) return prev;
        return { ...prev, [from]: (prev[from] || 0) + 1 };
      });
    });

    newSocket.on('dm_sent', () => {
      // Confirmé par le serveur
    });

    newSocket.on('dm_error', (data: any) => {
      alert(data.error || "Erreur lors de l'envoi du DM");
    });

    newSocket.on('call:offer', (data: any) => {
      setIncomingCall({ from: data.from, offer: data.offer });
      setCallTarget(data.from);
    });

    newSocket.on('call:end', () => {
      setIncomingCall(null);
      setCallTarget(null);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [username, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages, dmMessages, dmTarget]);

  // ⭐ Rejoindre une salle et charger l'historique depuis le serveur Node
  const joinRoom = async (selectedRoom: string) => {
    setRoom(selectedRoom);
    setMode('chat');
    setRoomMessages([]);
    if (socket && socket.connected) {
      socket.emit('join_room', { username, room: selectedRoom });
    }
    // ⭐ FIX : fetch direct vers le serveur Node (pas Django)
    try {
      const res = await fetch(
        `${SOCKET_URL}/history/room/${selectedRoom}?username=${encodeURIComponent(username)}`
      );
      if (res.ok) {
        setRoomMessages(await res.json());
      }
    } catch (err) {
      console.warn('Historique non chargé:', err);
    }
  };

  const leaveRoom = () => {
    if (socket && socket.connected && room) {
      socket.emit('leave_room', { username, room });
    }
    setRoom(null);
    setRoomMessages([]);
    setMode('rooms');
  };

  // ⭐ Ouvrir un DM et charger l'historique depuis le serveur Node
  const openDM = async (targetUsername: string) => {
    setDmTarget(targetUsername);
    setMode('dm-chat');
    setUnreadDMs((prev) => ({ ...prev, [targetUsername]: 0 }));
    try {
      const res = await fetch(
        `${SOCKET_URL}/history/dm/${targetUsername}?username=${encodeURIComponent(username)}`
      );
      if (res.ok) {
        const data = await res.json();
        setDmMessages((prev) => ({ ...prev, [targetUsername]: data }));
      }
    } catch (err) {
      console.warn('Historique DM non chargé:', err);
    }
  };

  const closeDM = () => {
    setDmTarget(null);
    setMode('dm-list');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 100 * 1024 * 1024) {
      alert('Fichier trop volumineux (max 100 MB)');
      return;
    }
    setPendingFile(file);
    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };

  const removePendingFile = () => {
    setPendingFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadFile = async (): Promise<Attachment | null> => {
    if (!pendingFile) return null;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', pendingFile);
      const response = await fetch(`${SOCKET_URL}/upload`, { method: 'POST', body: formData });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Erreur upload');
      }
      return await response.json();
    } catch (err: any) {
      alert(err.message || "Erreur lors de l'upload");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const sendMessage = async () => {
    if ((currentMessage.trim() === '' && !pendingFile) || !socket || !socket.connected) return;

    let attachment: Attachment | undefined;
    if (pendingFile) {
      const uploaded = await uploadFile();
      if (!uploaded) return;
      attachment = uploaded;
    }

    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    if (mode === 'chat' && room) {
      const data: MessageData = { room, author: username, message: currentMessage, time, attachment };
      socket.emit('send_room_message', data);
      setRoomMessages((list) => [...list, data]);
    } else if (mode === 'dm-chat' && dmTarget) {
      const data: MessageData = {
        from: username, to: dmTarget, author: username, message: currentMessage, time, attachment,
      };
      socket.emit('send_dm', data);
      setDmMessages((prev) => ({
        ...prev,
        [dmTarget]: [...(prev[dmTarget] || []), data],
      }));
    }

    setCurrentMessage('');
    removePendingFile();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  const renderAttachment = (att: Attachment) => {
    const isImage = att.mimetype.startsWith('image/');
    const isVideo = att.mimetype.startsWith('video/');
    if (isImage) {
      return (
        <div className="mt-2">
          <a href={att.url} target="_blank" rel="noopener noreferrer">
            <img src={att.url} alt={att.originalName} className="max-w-xs max-h-64 rounded-lg border border-white/20" />
          </a>
          <div className="flex items-center gap-2 mt-1 text-xs opacity-70">
            <ImageIcon size={12} /> {att.originalName} ({formatFileSize(att.size)})
          </div>
        </div>
      );
    }
    if (isVideo) {
      return (
        <div className="mt-2">
          <video src={att.url} controls className="max-w-xs max-h-64 rounded-lg border border-white/20" />
          <div className="flex items-center gap-2 mt-1 text-xs opacity-70">
            <Video size={12} /> {att.originalName} ({formatFileSize(att.size)})
          </div>
        </div>
      );
    }
    return (
      <a href={att.url} target="_blank" rel="noopener noreferrer"
         className="flex items-center gap-2 mt-2 p-2 rounded-lg bg-black/30 hover:bg-black/50 transition">
        <FileText size={20} />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold truncate">{att.originalName}</div>
          <div className="text-xs opacity-70">{formatFileSize(att.size)}</div>
        </div>
        <Download size={16} />
      </a>
    );
  };

  const renderMessage = (msg: MessageData, isOwn: boolean, key: number) => (
    <div key={key} className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
      <span className="text-xs text-gray-400 mb-1 ml-1">
        {isOwn ? 'Vous' : msg.author} • {msg.time}
      </span>
      <div className={`px-4 py-2 rounded-2xl max-w-[70%] ${
        isOwn ? 'bg-brand-red text-white rounded-tr-none' : 'bg-white/10 text-gray-100 rounded-tl-none'
      }`}>
        {msg.message && <p>{msg.message}</p>}
        {msg.attachment && renderAttachment(msg.attachment)}
      </div>
    </div>
  );

  const Header = () => (
    <div className="flex justify-between items-center mb-6">
      <div className="flex items-center gap-3">
        <Link to="/" className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-brand-yellow transition">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="text-2xl font-bold text-white">Portail Employés</h1>
      </div>
      <button onClick={handleLogout}
        className="flex items-center gap-2 text-red-400 hover:text-red-300 bg-red-500/10 px-4 py-2 rounded-lg">
        <LogOut size={18} /> Déconnexion
      </button>
    </div>
  );

  // ⭐ Composant Input réutilisable (déclaré AVANT les early returns)
  function MessageInput() {
    return (
      <>
        {pendingFile && (
          <div className="px-4 py-2 bg-black/40 border-t border-white/10">
            <div className="bg-white/5 rounded-lg p-3 flex items-center gap-3">
              {previewUrl && pendingFile.type.startsWith('image/') && (
                <img src={previewUrl} alt="preview" className="w-16 h-16 rounded object-cover" />
              )}
              {previewUrl && pendingFile.type.startsWith('video/') && (
                <video src={previewUrl} className="w-16 h-16 rounded object-cover" />
              )}
              {!previewUrl && <FileText size={32} className="text-brand-yellow" />}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white truncate">{pendingFile.name}</div>
                <div className="text-xs text-gray-400">{formatFileSize(pendingFile.size)}</div>
              </div>
              <button onClick={removePendingFile} className="text-red-400 p-1">
                <X size={18} />
              </button>
            </div>
          </div>
        )}

        <div className="p-4 bg-black/40 border-t border-white/10 flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={!connected || uploading}
            className="bg-white/10 hover:bg-white/20 text-white p-3 rounded-xl transition disabled:opacity-50"
          >
            <Paperclip size={20} />
          </button>
          <input
            type="text"
            value={currentMessage}
            placeholder="Écrivez votre message..."
            onChange={(e) => setCurrentMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
          />
          <button
            onClick={sendMessage}
            disabled={!connected || uploading || (!currentMessage.trim() && !pendingFile)}
            className="bg-brand-yellow hover:bg-yellow-400 text-brand-dark px-6 rounded-xl font-bold transition-all flex items-center justify-center disabled:opacity-50"
          >
            {uploading ? <Loader size={20} className="animate-spin" /> : <Send size={20} />}
          </button>
        </div>
      </>
    );
  }

  // ⭐ Si appel vidéo 1-1 actif → afficher la modale (EN PREMIER)
  if (callTarget) {
    return (
      <VideoCallModal
        socket={socket}
        targetUsername={callTarget}
        myUsername={username}
        incomingOffer={incomingCall?.offer}
        onClose={() => {
          setCallTarget(null);
          setIncomingCall(null);
        }}
      />
    );
  }

  // ⭐ Appel de groupe actif
  if (groupCallRoom) {
    return (
      <GroupCallModal
        socket={socket}
        room={groupCallRoom}
        myUsername={username}
        onClose={() => setGroupCallRoom(null)}
      />
    );
  }

  // ⭐ ÉCRAN 1 : Choix du type
  if (mode === 'rooms') {
    return (
      <div className="min-h-screen bg-brand-dark pt-24 pb-8 px-4">
        <div className="max-w-4xl mx-auto">
          <Header />

          {connecting && (
            <div className="bg-blue-500/20 border border-blue-500/30 rounded-xl px-6 py-3 mb-6 flex items-center gap-2 text-blue-300 text-sm">
              <Loader size={16} className="animate-spin" /> Connexion...
            </div>
          )}
          {connected && (
            <div className="bg-green-500/20 border border-green-500/30 rounded-xl px-6 py-3 mb-6 flex items-center gap-2 text-green-300 text-sm">
              <Wifi size={16} /> Connecté au serveur de chat
            </div>
          )}

          <div className="text-center mb-8">
            <p className="text-gray-400 mb-2">Bienvenue, <span className="text-brand-yellow font-semibold">{username}</span></p>
            <h2 className="text-3xl font-black text-white mb-2">Que voulez-vous faire ?</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            <button onClick={() => setMode('dm-list')}
              className="glass-card p-8 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all text-left group">
              <div className="p-4 rounded-xl bg-purple-500/20 text-purple-400 inline-block mb-4 group-hover:scale-110 transition">
                <MessageSquare size={36} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">💬 Messages privés</h3>
              <p className="text-gray-400 text-sm">Conversation directe avec un employé</p>
            </button>

            <div className="glass-card p-8 rounded-2xl border border-white/10">
              <div className="p-4 rounded-xl bg-blue-500/20 text-blue-400 inline-block mb-4">
                <Users size={36} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">📢 Salles accessibles</h3>
              <p className="text-gray-400 text-sm mb-4">Canaux selon votre poste</p>
              {rooms.length === 0 ? (
                <p className="text-xs text-gray-500">Aucune salle disponible</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {rooms.map((r) => (
                    <button key={r.id} onClick={() => joinRoom(r.id)} disabled={!connected}
                      className="text-left px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition text-xs text-white disabled:opacity-50">
                      {r.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ⭐ ÉCRAN 2 : Liste des employés pour DM
  if (mode === 'dm-list') {
    const filtered = employees.filter(e =>
      e.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.position_name || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div className="min-h-screen bg-brand-dark pt-24 pb-8 px-4">
        <div className="max-w-4xl mx-auto">
          <Header />

          <div className="flex items-center gap-3 mb-6">
            <button onClick={() => setMode('rooms')} className="p-2 rounded-lg bg-white/5 hover:bg-white/10">
              <ArrowLeft size={18} className="text-white" />
            </button>
            <h2 className="text-2xl font-bold text-white">Messages privés</h2>
          </div>

          <div className="relative mb-6">
            <Search size={18} className="absolute left-3 top-3 text-gray-500" />
            <input
              type="text"
              placeholder="Rechercher un employé (nom, poste...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="text-center text-gray-500 py-12">Aucun employé trouvé</div>
          ) : (
            <div className="space-y-2">
              {filtered.map((emp) => {
                const unread = unreadDMs[emp.username] || 0;
                return (
                  <button key={emp.id} onClick={() => openDM(emp.username)}
                    className="w-full glass-card p-4 rounded-xl border border-white/10 hover:border-brand-yellow transition-all flex items-center gap-4 text-left">
                    <div className="w-12 h-12 rounded-full bg-brand-red/20 flex items-center justify-center flex-shrink-0">
                      <UserIcon className="text-brand-red" size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white">{emp.full_name}</span>
                        <span className="text-xs text-gray-500">@{emp.username}</span>
                        {emp.role === 'admin' && <span className="text-xs bg-brand-red px-2 py-0.5 rounded-full">👑 Admin</span>}
                        {emp.role === 'gestionnaire' && <span className="text-xs bg-blue-600 px-2 py-0.5 rounded-full">💼 Gestionnaire</span>}
                      </div>
                      {emp.position_name && (
                        <div className="text-xs text-brand-yellow mt-1">
                          {emp.position_name} {emp.position_service && `— ${emp.position_service}`}
                        </div>
                      )}
                    </div>
                    {unread > 0 && (
                      <span className="bg-brand-red text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ⭐ ÉCRAN 3 : Chat dans une salle (avec header corrigé)
  if (mode === 'chat' && room) {
    const roomInfo = rooms.find(r => r.id === room);
    return (
      <div className="min-h-screen bg-brand-dark pt-24 pb-8 px-4 flex justify-center">
        <div className="glass-card w-full max-w-4xl rounded-2xl flex flex-col h-[75vh] overflow-hidden border border-white/10">
          {/* ⭐ En-tête de salle corrigé : bouton quitter + nom de salle + appel groupe */}
          <div className="bg-blue-500/10 px-6 py-4 border-b border-white/10 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button onClick={leaveRoom} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition" title="Quitter la salle">
                <ArrowLeft size={18} className="text-gray-400" />
              </button>
              <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
              <h2 className="text-lg font-bold text-white">
                {roomInfo?.label || `#${room}`}
              </h2>
            </div>
            <button
              onClick={() => setGroupCallRoom(room)}
              title="Lancer/Rejoindre un appel de groupe"
              className="p-2 rounded-lg bg-purple-600/30 text-purple-300 hover:bg-purple-600/50 transition"
            >
              <Phone size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {roomMessages.length === 0 && (
              <div className="text-center text-gray-500 mt-10">Aucun message. Commencez la conversation !</div>
            )}
            {roomMessages.map((msg, i) => renderMessage(msg, msg.author === username, i))}
            <div ref={bottomRef} />
          </div>

          <MessageInput />
        </div>
      </div>
    );
  }

  // ⭐ ÉCRAN 4 : Chat DM
  if (mode === 'dm-chat' && dmTarget) {
    const messages = dmMessages[dmTarget] || [];
    return (
      <div className="min-h-screen bg-brand-dark pt-24 pb-8 px-4 flex justify-center">
        <div className="glass-card w-full max-w-4xl rounded-2xl flex flex-col h-[75vh] overflow-hidden border border-white/10">
          <div className="bg-purple-500/10 px-6 py-4 border-b border-white/10 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button onClick={closeDM} className="p-2 rounded-lg bg-white/5 hover:bg-white/10">
                <ArrowLeft size={18} className="text-gray-400" />
              </button>
              <div className={`w-3 h-3 rounded-full ${connected ? 'bg-purple-500 animate-pulse' : 'bg-red-500'}`}></div>
              <h2 className="text-lg font-bold text-white">💬 DM avec {dmTarget}</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-purple-300">🔒 Privé</span>
              <button onClick={() => setCallTarget(dmTarget)} title="Appel vidéo"
                className="p-2 rounded-lg bg-green-600/20 text-green-400 hover:bg-green-600/30 transition">
                <Phone size={18} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-gray-500 mt-10">
                Aucun message. Commencez la conversation privée avec {dmTarget}.
              </div>
            )}
            {messages.map((msg, i) => renderMessage(msg, msg.author === username, i))}
            <div ref={bottomRef} />
          </div>

          <MessageInput />
        </div>
      </div>
    );
  }

  return null;
}