// src/components/VideoCallModal.tsx
import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { PhoneOff, Mic, MicOff, Video, VideoOff, Loader } from 'lucide-react';

interface Props {
  socket: Socket | null;
  targetUsername: string;
  myUsername: string;
  incomingOffer?: RTCSessionDescriptionInit | null;
  onClose: () => void;
}

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export default function VideoCallModal({
  socket, targetUsername, myUsername, incomingOffer, onClose,
}: Props) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [callState, setCallState] = useState<'connecting' | 'ringing' | 'active' | 'ended' | 'error'>('connecting');
  const [error, setError] = useState('');
  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const isCaller = !incomingOffer;

  useEffect(() => {
    let cancelled = false;

    const cleanup = () => {
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (socket) {
        socket.off('call:answer');
        socket.off('call:ice-candidate');
        socket.off('call:end');
      }
    };

    const start = async () => {
      try {
        if (!socket) {
          setError('Socket non connecté');
          setCallState('error');
          return;
        }

        // 1. Récupérer les médias locaux
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }

        localStreamRef.current = stream;
        setLocalStream(stream);
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        // 2. Créer la RTCPeerConnection
        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        pcRef.current = pc;

        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.ontrack = (event) => {
          const [remote] = event.streams;
          if (remote) {
            setRemoteStream(remote);
            if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remote;
          }
        };

        pc.onicecandidate = (event) => {
          if (event.candidate && socket) {
            socket.emit('call:ice-candidate', {
              to: targetUsername,
              candidate: event.candidate,
              from: myUsername,
            });
          }
        };

        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'connected') setCallState('active');
          else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
            setCallState('error');
            setError('Connexion perdue');
          }
        };

        // 3. Signalisation
        if (isCaller) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('call:offer', {
            to: targetUsername,
            offer,
            from: myUsername,
            room: 'dm',
          });
          setCallState('ringing');
        } else {
          if (!incomingOffer) {
            setError('Offer manquante');
            setCallState('error');
            return;
          }
          await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call:answer', {
            to: targetUsername,
            answer,
            from: myUsername,
          });
          setCallState('active');
        }

        // 4. Listeners
        socket.on('call:answer', async (data: any) => {
          if (data.from !== targetUsername) return;
          if (pc.signalingState !== 'have-local-offer') return;
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
            setCallState('active');
          } catch (e) {
            console.error('setRemoteDescription error', e);
          }
        });

        socket.on('call:ice-candidate', async (data: any) => {
          if (data.from !== targetUsername) return;
          try {
            if (data.candidate) {
              await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
            }
          } catch (e) {
            console.warn('ICE candidate error', e);
          }
        });

        socket.on('call:end', (data: any) => {
          if (data.from !== targetUsername) return;
          cleanup();
          setCallState('ended');
          setTimeout(onClose, 500);
        });
      } catch (e: any) {
        console.error('Erreur appel:', e);
        setError(e.message || 'Impossible de démarrer l\'appel');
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
    if (socket) socket.emit('call:end', { to: targetUsername, from: myUsername });
    if (pcRef.current) pcRef.current.close();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col">
      {/* Vidéo distante (grande) */}
      <div className="flex-1 relative flex items-center justify-center">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="text-center text-gray-400">
            {callState === 'ringing' && (
              <>
                <Loader size={48} className="animate-spin mx-auto mb-4 text-brand-yellow" />
                <p className="text-xl">Appel en cours vers {targetUsername}...</p>
              </>
            )}
            {callState === 'connecting' && (
              <>
                <Loader size={48} className="animate-spin mx-auto mb-4 text-brand-yellow" />
                <p className="text-xl">Connexion...</p>
              </>
            )}
            {callState === 'error' && (
              <>
                <PhoneOff size={48} className="mx-auto mb-4 text-red-400" />
                <p className="text-xl text-red-400">{error || 'Erreur'}</p>
              </>
            )}
            {callState === 'ended' && <p className="text-xl">Appel terminé</p>}
          </div>
        )}

        {/* Vidéo locale (petite, coin) */}
        <div className="absolute top-4 right-4 w-40 h-32 bg-black rounded-lg overflow-hidden border border-white/20">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        </div>

        {/* Nom du contact */}
        <div className="absolute top-4 left-4 bg-black/60 px-4 py-2 rounded-lg text-white">
          <div className="font-bold">{targetUsername}</div>
          <div className="text-xs text-gray-300">
            {callState === 'active' ? '🔴 En appel' :
             callState === 'ringing' ? 'Sonnerie...' :
             callState === 'connecting' ? 'Connexion...' : 'Terminé'}
          </div>
        </div>
      </div>

      {/* Contrôles */}
      <div className="bg-black/80 p-6 flex justify-center gap-4">
        <button
          onClick={toggleAudio}
          className={`p-4 rounded-full ${
            audioOn ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-red-500 text-white'
          }`}
          title={audioOn ? 'Couper le micro' : 'Activer le micro'}
        >
          {audioOn ? <Mic size={24} /> : <MicOff size={24} />}
        </button>

        <button
          onClick={toggleVideo}
          className={`p-4 rounded-full ${
            videoOn ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-red-500 text-white'
          }`}
          title={videoOn ? 'Couper la caméra' : 'Activer la caméra'}
        >
          {videoOn ? <Video size={24} /> : <VideoOff size={24} />}
        </button>

        <button
          onClick={hangUp}
          className="p-4 rounded-full bg-red-600 hover:bg-red-700 text-white"
          title="Raccrocher"
        >
          <PhoneOff size={24} />
        </button>
      </div>
    </div>
  );
}