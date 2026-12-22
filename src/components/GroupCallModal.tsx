// src/components/GroupCallModal.tsx
import { useEffect, useRef, useState } from 'react';
import { PhoneOff, Mic, MicOff, Video as VideoIcon, VideoOff, Users } from 'lucide-react';

interface Props {
  socket: any;
  room: string;
  myUsername: string;
  onClose: () => void;
}

interface Peer {
  pc: RTCPeerConnection;
  stream: MediaStream | null;
}

export default function GroupCallModal({ socket, room, myUsername, onClose }: Props) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const peersRef = useRef<Map<string, Peer>>(new Map());
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [participants, setParticipants] = useState<string[]>([]);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [status, setStatus] = useState('Connexion à l\'appel de groupe...');

  const createPeer = async (remoteUsername: string, isInitiator: boolean) => {
    // Ne pas créer si déjà existant
    if (peersRef.current.has(remoteUsername)) return;

    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('group_call:ice', {
          to: remoteUsername,
          from: myUsername,
          candidate: event.candidate,
          room,
        });
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams[0];
      setRemoteStreams((prev) => ({ ...prev, [remoteUsername]: stream }));
    };

    // Ajouter les tracks locaux
    if (localStream) {
      localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    }

    peersRef.current.set(remoteUsername, { pc, stream: null });

    if (isInitiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('group_call:offer', {
        to: remoteUsername,
        from: myUsername,
        offer,
        room,
      });
    }
  };

  const removePeer = (remoteUsername: string) => {
    const peer = peersRef.current.get(remoteUsername);
    if (peer) {
      peer.pc.close();
      peersRef.current.delete(remoteUsername);
    }
    setRemoteStreams((prev) => {
      const copy = { ...prev };
      delete copy[remoteUsername];
      return copy;
    });
    setParticipants((prev) => prev.filter(p => p !== remoteUsername));
  };

  const endCall = () => {
    socket.emit('group_call:leave', { room, username: myUsername });
    peersRef.current.forEach(({ pc }) => pc.close());
    peersRef.current.clear();
    if (localStream) {
      localStream.getTracks().forEach(t => t.stop());
    }
    onClose();
  };

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(t => (t.enabled = muted));
      setMuted(!muted);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(t => (t.enabled = videoOff));
      setVideoOff(!videoOff);
    }
  };

  useEffect(() => {
    let mounted = true;

    // 1. Obtenir le flux local
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (!mounted) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        setLocalStream(stream);
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        setStatus('Connecté à l\'appel de groupe');

        // Rejoindre l'appel
        socket.emit('group_call:join', { room, username: myUsername });
      })
      .catch(() => {
        alert('Impossible d\'accéder à la caméra/micro');
        onClose();
      });

    // 2. Recevoir la liste des participants existants → créer les peers (en tant qu'initiateur)
    socket.on('group_call:participants', async (data: any) => {
      if (data.room !== room) return;
      const existing: string[] = data.participants || [];
      setParticipants(existing);
      for (const p of existing) {
        await createPeer(p, true); // On initie la connexion
      }
    });

    // 3. Nouveau participant rejoint → créer peer (récepteur, attend son offer)
    socket.on('group_call:participant_joined', (data: any) => {
      if (data.room !== room) return;
      setParticipants((prev) => [...prev, data.username]);
    });

    // 4. Recevoir une offer → créer peer et répondre
    socket.on('group_call:offer', async (data: any) => {
      if (data.room !== room) return;
      const remoteUsername = data.from;
      await createPeer(remoteUsername, false);
      const peer = peersRef.current.get(remoteUsername);
      if (peer) {
        await peer.pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await peer.pc.createAnswer();
        await peer.pc.setLocalDescription(answer);
        socket.emit('group_call:answer', {
          to: remoteUsername,
          from: myUsername,
          answer,
          room,
        });
      }
    });

    // 5. Recevoir une answer
    socket.on('group_call:answer', async (data: any) => {
      if (data.room !== room) return;
      const peer = peersRef.current.get(data.from);
      if (peer) {
        await peer.pc.setRemoteDescription(new RTCSessionDescription(data.answer));
      }
    });

    // 6. Recevoir un ICE candidate
    socket.on('group_call:ice', async (data: any) => {
      if (data.room !== room) return;
      const peer = peersRef.current.get(data.from);
      if (peer && data.candidate) {
        try {
          await peer.pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (e) { /* ignore */ }
      }
    });

    // 7. Participant a quitté
    socket.on('group_call:participant_left', (data: any) => {
      if (data.room !== room) return;
      removePeer(data.username);
    });

    return () => {
      mounted = false;
      socket.off('group_call:participants');
      socket.off('group_call:participant_joined');
      socket.off('group_call:offer');
      socket.off('group_call:answer');
      socket.off('group_call:ice');
      socket.off('group_call:participant_left');
    };
  }, []);

  const totalVideos = 1 + participants.length;
  const gridCols = totalVideos <= 2 ? 'grid-cols-2' : totalVideos <= 4 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <div className="fixed inset-0 bg-black/95 z-[60] flex flex-col">
      <div className="bg-purple-900/50 px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3 text-white">
          <Users size={20} />
          <span className="font-bold">Appel de groupe — {room}</span>
          <span className="text-xs opacity-70">({totalVideos} participant{totalVideos > 1 ? 's' : ''})</span>
        </div>
        <div className="text-white text-sm">{status}</div>
      </div>

      <div className={`flex-1 p-4 grid ${gridCols} gap-4 overflow-y-auto`}>
        {/* Ma vidéo */}
        <div className="relative bg-black rounded-xl overflow-hidden border-2 border-purple-500">
          <video ref={localVideoRef} autoPlay muted className="w-full h-full object-cover" />
          <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
            Vous ({myUsername}) {muted && '🔇'} {videoOff && '📷✕'}
          </div>
        </div>

        {/* Vidéos des autres */}
        {participants.map((p) => {
          const stream = remoteStreams[p];
          return (
            <div key={p} className="relative bg-black rounded-xl overflow-hidden">
              {stream ? (
                <video
                  autoPlay
                  ref={(el) => { if (el) el.srcObject = stream; }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <Users size={48} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">{p}</p>
                    <p className="text-xs opacity-50">Connexion en cours...</p>
                  </div>
                </div>
              )}
              <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                {p}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-black/80 p-6 flex justify-center gap-4">
        <button onClick={toggleMute}
          className={`p-4 rounded-full ${muted ? 'bg-red-600' : 'bg-white/10'} text-white`}>
          {muted ? <MicOff size={22} /> : <Mic size={22} />}
        </button>
        <button onClick={toggleVideo}
          className={`p-4 rounded-full ${videoOff ? 'bg-red-600' : 'bg-white/10'} text-white`}>
          {videoOff ? <VideoOff size={22} /> : <VideoIcon size={22} />}
        </button>
        <button onClick={endCall}
          className="bg-red-600 hover:bg-red-700 text-white px-8 py-4 rounded-full font-bold flex items-center gap-2">
          <PhoneOff size={22} /> Quitter
        </button>
      </div>
    </div>
  );
}