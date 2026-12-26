// src/components/VideoCallModal.tsx
import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { PhoneOff, Mic, MicOff, Video, VideoOff, Loader, Volume2, User, Phone } from 'lucide-react';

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

type CallState = 'incoming' | 'connecting' | 'ringing' | 'active' | 'ended' | 'error';

// ⭐ Sonnerie Web Audio (pas de dépendance externe)
function startRingtone(frequency = 880, intervalMs = 1200) {
  try {
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = frequency;
    osc.type = 'sine';
    gain.gain.value = 0;

    const beep = () => {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.05);
      gain.gain.linearRampToValueAtTime(0, now + 0.35);
    };

    osc.start();
    beep();
    const interval = window.setInterval(beep, intervalMs);

    return () => {
      clearInterval(interval);
      try { osc.stop(); } catch {}
      try { ctx.close(); } catch {}
    };
  } catch (e) {
    console.warn('Ringtone failed:', e);
    return () => {};
  }
}

export default function VideoCallModal({
  socket, targetUsername, myUsername, incomingOffer, onClose,
}: Props) {
  const isCaller = !incomingOffer;
  const [accepted, setAccepted] = useState(isCaller);
  const [callState, setCallState] = useState<CallState>(isCaller ? 'connecting' : 'incoming');
  const [error, setError] = useState('');
  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // ⭐ Sonnerie selon l'état (entrant = aigu rapide, sortant = grave lent)
  useEffect(() => {
    if (callState === 'incoming') return startRingtone(880, 1000);
    if (callState === 'ringing') return startRingtone(440, 2000);
  }, [callState]);

  // ⭐ WebRTC : ne démarre qu'après acceptation (ou immédiatement pour caller)
  useEffect(() => {
    if (!accepted) return;
    let cancelled = false;

    const cleanup = () => {
      if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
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
        if (!socket) { setError('Socket non connecté'); setCallState('error'); return; }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }

        localStreamRef.current = stream;
        setLocalStream(stream);

        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        pcRef.current = pc;
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.ontrack = (event) => {
          const [remote] = event.streams;
          if (remote) setRemoteStream(remote);
        };

        pc.onicecandidate = (event) => {
          if (event.candidate && socket) {
            socket.emit('call:ice-candidate', {
              to: targetUsername, candidate: event.candidate, from: myUsername,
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

        if (isCaller) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('call:offer', { to: targetUsername, offer, from: myUsername, room: 'dm' });
          setCallState('ringing');
        } else {
          if (!incomingOffer) { setError('Offer manquante'); setCallState('error'); return; }
          await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call:answer', { to: targetUsername, answer, from: myUsername });
          setCallState('active');
        }

        socket.on('call:answer', async (data: any) => {
          if (data.from !== targetUsername) return;
          if (pc.signalingState !== 'have-local-offer') return;
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
            setCallState('active');
          } catch (e) { console.error('setRemoteDescription error', e); }
        });

        socket.on('call:ice-candidate', async (data: any) => {
          if (data.from !== targetUsername) return;
          try {
            if (data.candidate) await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
          } catch (e) { console.warn('ICE error', e); }
        });

        socket.on('call:end', (data: any) => {
          if (data.from !== targetUsername) return;
          cleanup();
          setCallState('ended');
          setTimeout(onClose, 500);
        });
      } catch (e: any) {
        console.error('Erreur appel:', e);
        if (socket) socket.emit('call:end', { to: targetUsername, from: myUsername });
        setError(e.message || "Impossible de démarrer l'appel");
        setCallState('error');
      }
    };

    start();
    return () => { cancelled = true; cleanup(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accepted]);

  useEffect(() => {
    if (localVideoRef.current && localStream) localVideoRef.current.srcObject = localStream;
  }, [localStream]);

  useEffect(() => {
    if (!remoteVideoRef.current || !remoteStream) return;
    remoteVideoRef.current.srcObject = remoteStream;
    remoteVideoRef.current.muted = false;
    remoteVideoRef.current.volume = 1.0;
    remoteVideoRef.current.play().then(() => setAudioBlocked(false)).catch((err) => {
      if (err.name === 'NotAllowedError') setAudioBlocked(true);
    });
  }, [remoteStream]);

  const unmuteRemote = () => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = false;
      remoteVideoRef.current.volume = 1.0;
      remoteVideoRef.current.play().then(() => setAudioBlocked(false)).catch(() => {});
    }
  };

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
    if (localStreamRef.current) localStreamRef.current.getTracks().forEach((t) => t.stop());
    onClose();
  };

  // ⭐ Accepter un appel entrant
  const acceptCall = () => {
    setAccepted(true);
    setCallState('connecting');
  };

  // ⭐ Refuser un appel entrant (ne crée pas de WebRTC)
  const rejectCall = () => {
    if (socket) socket.emit('call:end', { to: targetUsername, from: myUsername });
    onClose();
  };

  // ⭐ UI : appel entrant (avant acceptation)
  if (callState === 'incoming') {
    return (
      <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center px-4">
        <div className="text-center">
          <div className="relative mx-auto mb-8 w-32 h-32">
            <div className="absolute inset-0 rounded-full bg-brand-red/30 animate-ping" />
            <div className="relative w-32 h-32 rounded-full bg-brand-red/20 flex items-center justify-center animate-pulse">
              <User size={64} className="text-brand-red" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">{targetUsername}</h2>
          <p className="text-gray-400 mb-16 text-lg">Appel vidéo entrant...</p>
          <div className="flex gap-8 justify-center">
            <button onClick={rejectCall}
              className="w-20 h-20 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center text-white transition shadow-lg">
              <PhoneOff size={32} />
            </button>
            <button onClick={acceptCall}
              className="w-20 h-20 rounded-full bg-green-600 hover:bg-green-700 flex items-center justify-center text-white transition shadow-lg animate-bounce">
              <Phone size={32} />
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-8">Refuser &nbsp;·&nbsp; Accepter</p>
        </div>
      </div>
    );
  }

  // UI standard
  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col">
      <div className="flex-1 relative flex items-center justify-center">
        {remoteStream ? (
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-contain" />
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

        {audioBlocked && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10">
            <button onClick={unmuteRemote}
              className="bg-brand-yellow text-brand-dark px-6 py-3 rounded-full font-bold flex items-center gap-2 shadow-2xl animate-pulse">
              <Volume2 size={20} /> Cliquez pour activer le son
            </button>
          </div>
        )}

        <div className="absolute top-4 right-4 w-40 h-32 bg-black rounded-lg overflow-hidden border border-white/20">
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        </div>

        <div className="absolute top-4 left-4 bg-black/60 px-4 py-2 rounded-lg text-white">
          <div className="font-bold">{targetUsername}</div>
          <div className="text-xs text-gray-300">
            {callState === 'active' ? '🔴 En appel' :
             callState === 'ringing' ? 'Sonnerie...' :
             callState === 'connecting' ? 'Connexion...' : 'Terminé'}
          </div>
        </div>
      </div>

      <div className="bg-black/80 p-6 flex justify-center gap-4">
        <button onClick={toggleAudio}
          className={`p-4 rounded-full ${audioOn ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-red-500 text-white'}`}>
          {audioOn ? <Mic size={24} /> : <MicOff size={24} />}
        </button>
        <button onClick={toggleVideo}
          className={`p-4 rounded-full ${videoOn ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-red-500 text-white'}`}>
          {videoOn ? <Video size={24} /> : <VideoOff size={24} />}
        </button>
        <button onClick={hangUp}
          className="p-4 rounded-full bg-red-600 hover:bg-red-700 text-white">
          <PhoneOff size={24} />
        </button>
      </div>
    </div>
  );
}