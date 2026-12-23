// src/components/GroupCallModal.tsx
import { useEffect, useRef, useState, useCallback } from 'react';
import type { Socket } from 'socket.io-client';
import { PhoneOff, Mic, MicOff, Video, VideoOff, Loader, Users } from 'lucide-react';

interface Props {
  socket: Socket | null;
  room: string;
  myUsername: string;
  onClose: () => void;
}

interface PeerState {
  username: string;
  pc: RTCPeerConnection;
  stream: MediaStream | null;
  connected: boolean;
}

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export default function GroupCallModal({ socket, room, myUsername, onClose }: Props) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [peers, setPeers] = useState<Record<string, { stream: MediaStream; connected: boolean }>>({});
  const [callState, setCallState] = useState<'connecting' | 'active' | 'error'>('connecting');
  const [error, setError] = useState('');
  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, PeerState>>(new Map());

  const createPeer = useCallback((remoteUsername: string, initiator: boolean) => {
    if (peersRef.current.has(remoteUsername)) return peersRef.current.get(remoteUsername)!;
    if (!localStreamRef.current || !socket) return null;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const peer: PeerState = { username: remoteUsername, pc, stream: null, connected: false };
    peersRef.current.set(remoteUsername, peer);

    localStreamRef.current.getTracks().forEach((track) => {
      pc.addTrack(track, localStreamRef.current!);
    });

    pc.ontrack = (event) => {
      const [remote] = event.streams;
      if (remote) {
        peer.stream = remote;
        setPeers((prev) => ({
          ...prev,
          [remoteUsername]: { stream: remote, connected: true },
        }));
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('group_call:ice', {
          to: remoteUsername,
          from: myUsername,
          candidate: event.candidate,
          room,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        peer.connected = true;
        setPeers((prev) => {
          const existing = prev[remoteUsername];
          return existing ? { ...prev, [remoteUsername]: { ...existing, connected: true } } : prev;
        });
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        pc.close();
        peersRef.current.delete(remoteUsername);
        setPeers((prev) => {
          const copy = { ...prev };
          delete copy[remoteUsername];
          return copy;
        });
      }
    };

    if (initiator) {
      pc.createOffer().then((offer) => {
        pc.setLocalDescription(offer);
        socket.emit('group_call:offer', {
          to: remoteUsername,
          from: myUsername,
          offer,
          room,
        });
      }).catch((e) => console.warn('createOffer error', e));
    }

    return peer;
  }, [socket, myUsername, room]);

  useEffect(() => {
    let cancelled = false;

    const cleanup = () => {
      peersRef.current.forEach((peer) => {
        try { peer.pc.close(); } catch {}
      });
      peersRef.current.clear();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (socket) {
        socket.emit('group_call:leave', { room, username: myUsername });
        socket.off('group_call:participants');
        socket.off('group_call:participant_joined');
        socket.off('group_call:participant_left');
        socket.off('group_call:offer');
        socket.off('group_call:answer');
        socket.off('group_call:ice');
      }
    };

    const start = async () => {
      try {
        if (!socket) {
          setError('Socket non connecté');
          setCallState('error');
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { width: { ideal: 640 }, height: { ideal: 480 } },
        });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }

        localStreamRef.current = stream;
        setLocalStream(stream);
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        // Rejoindre l'appel de groupe
        socket.emit('group_call:join', { room, username: myUsername });

        // ⭐ Recevoir la liste des participants existants → créer une offer vers chacun
        socket.on('group_call:participants', (data: any) => {
          if (data.room !== room) return;
          const existing: string[] = data.participants || [];
          existing.forEach((p) => {
            if (p !== myUsername) createPeer(p, true);
          });
          setCallState('active');
        });

        // ⭐ Un nouveau participant arrive → il va nous envoyer une offer
        socket.on('group_call:participant_joined', (data: any) => {
          if (data.room !== room) return;
          // Ne rien faire : on attend son offer
        });

        // ⭐ Un participant part
        socket.on('group_call:participant_left', (data: any) => {
          if (data.room !== room) return;
          const peer = peersRef.current.get(data.username);
          if (peer) {
            try { peer.pc.close(); } catch {}
            peersRef.current.delete(data.username);
          }
          setPeers((prev) => {
            const copy = { ...prev };
            delete copy[data.username];
            return copy;
          });
        });

        // ⭐ Réception d'une offer → créer la peer + envoyer answer
        socket.on('group_call:offer', async (data: any) => {
          if (data.room !== room || data.to !== myUsername) return;
          const peer = createPeer(data.from, false);
          if (!peer) return;
          try {
            await peer.pc.setRemoteDescription(new RTCSessionDescription(data.offer));
            const answer = await peer.pc.createAnswer();
            await peer.pc.setLocalDescription(answer);
            socket.emit('group_call:answer', {
              to: data.from,
              from: myUsername,
              answer,
              room,
            });
          } catch (e) {
            console.warn('handle offer error', e);
          }
        });

        // ⭐ Réception d'une answer
        socket.on('group_call:answer', async (data: any) => {
          if (data.room !== room || data.to !== myUsername) return;
          const peer = peersRef.current.get(data.from);
          if (!peer) return;
          try {
            await peer.pc.setRemoteDescription(new RTCSessionDescription(data.answer));
          } catch (e) {
            console.warn('setRemoteDescription answer error', e);
          }
        });

        // ⭐ ICE
        socket.on('group_call:ice', async (data: any) => {
          if (data.room !== room || data.to !== myUsername) return;
          const peer = peersRef.current.get(data.from);
          if (!peer || !data.candidate) return;
          try {
            await peer.pc.addIceCandidate(new RTCIceCandidate(data.candidate));
          } catch (e) {
            console.warn('addIceCandidate error', e);
          }
        });

        setCallState('active');
      } catch (e: any) {
        console.error('Erreur group call:', e);
        setError(e.message || 'Impossible de démarrer l\'appel de groupe');
        setCallState('error');
      }
    };

    start();

    return () => {
      cancelled = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleAudio = () => {
    if (!localStream) return;
    localStream.getAudioTracks().forEach((t) => (t.enabled = !audioOn));
    setAudioOn(!audioOn);
  };

  const toggleVideo = () => {
    if (!localStream) return;
    localStream.getVideoTracks().forEach((t) => (t.enabled = !videoOn));
    setVideoOn(!videoOn);
  };

  const hangUp = () => {
    if (socket) socket.emit('group_call:leave', { room, username: myUsername });
    peersRef.current.forEach((peer) => { try { peer.pc.close(); } catch {} });
    peersRef.current.clear();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    onClose();
  };

  const peerList = Object.entries(peers);

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col">
      {/* Header */}
      <div className="bg-black/60 p-4 flex justify-between items-center text-white">
        <div className="flex items-center gap-3">
          <Users size={20} />
          <span className="font-bold">Appel de groupe — {room}</span>
          <span className="text-xs bg-white/10 px-2 py-1 rounded-full">
            {peerList.length + 1} participant{peerList.length > 0 ? 's' : ''}
          </span>
        </div>
        <div className="text-xs text-gray-400">
          Vous : {myUsername}
        </div>
      </div>

      {/* Grille de participants */}
      <div className="flex-1 overflow-y-auto p-4">
        {callState === 'connecting' ? (
          <div className="h-full flex items-center justify-center text-center text-gray-400">
            <div>
              <Loader size={48} className="animate-spin mx-auto mb-4 text-brand-yellow" />
              <p>Connexion à l'appel de groupe...</p>
            </div>
          </div>
        ) : callState === 'error' ? (
          <div className="h-full flex items-center justify-center text-center">
            <div>
              <PhoneOff size={48} className="mx-auto mb-4 text-red-400" />
              <p className="text-red-400">{error}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 auto-rows-fr">
            {/* Tuile locale */}
            <div className="bg-black rounded-xl overflow-hidden border-2 border-brand-yellow relative">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-2 left-2 bg-black/70 px-2 py-1 rounded text-white text-xs font-bold">
                Vous ({myUsername})
              </div>
            </div>

            {/* Tuiles distantes */}
            {peerList.map(([username, { stream }]) => (
              <RemoteTile key={username} username={username} stream={stream} />
            ))}
          </div>
        )}
      </div>

      {/* Contrôles */}
      <div className="bg-black/80 p-6 flex justify-center gap-4">
        <button
          onClick={toggleAudio}
          className={`p-4 rounded-full ${
            audioOn ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-red-500 text-white'
          }`}
        >
          {audioOn ? <Mic size={24} /> : <MicOff size={24} />}
        </button>
        <button
          onClick={toggleVideo}
          className={`p-4 rounded-full ${
            videoOn ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-red-500 text-white'
          }`}
        >
          {videoOn ? <Video size={24} /> : <VideoOff size={24} />}
        </button>
        <button
          onClick={hangUp}
          className="p-4 rounded-full bg-red-600 hover:bg-red-700 text-white"
        >
          <PhoneOff size={24} />
        </button>
      </div>
    </div>
  );
}

// Tuile vidéo distante
function RemoteTile({ username, stream }: { username: string; stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.srcObject = stream;
    ref.current.muted = false;
    ref.current.volume = 1.0;
    ref.current.play().catch((err) => {
      if (err.name === 'NotAllowedError') setBlocked(true);
    });
  }, [stream]);

  return (
    <div className="bg-black rounded-xl overflow-hidden border border-white/20 relative">
      <video ref={ref} autoPlay playsInline className="w-full h-full object-cover" />
      <div className="absolute bottom-2 left-2 bg-black/70 px-2 py-1 rounded text-white text-xs font-bold">
        {username}
      </div>
      {blocked && (
        <button
          onClick={() => { ref.current?.play(); setBlocked(false); }}
          className="absolute inset-0 bg-black/70 flex items-center justify-center text-brand-yellow font-bold text-sm"
        >
          🔊 Cliquer pour activer le son
        </button>
      )}
    </div>
  );
}