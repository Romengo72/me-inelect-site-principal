// src/components/VideoCallModal.tsx
import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff } from 'lucide-react';

interface Props {
  socket: any;
  targetUsername: string;
  myUsername: string;
  incomingOffer?: RTCSessionDescriptionInit | null;
  onClose: () => void;
}

export default function VideoCallModal({ socket, targetUsername, myUsername, incomingOffer, onClose }: Props) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const [callActive, setCallActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [status, setStatus] = useState(incomingOffer ? 'Appel entrant...' : 'Appel en cours...');

  const createPeer = async () => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    pc.ontrack = (event) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('call:ice-candidate', {
          to: targetUsername,
          from: myUsername,
          candidate: event.candidate,
        });
      }
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
      setCallActive(true);
    } catch (err) {
      alert('Impossible d\'accéder à la caméra/micro');
      onClose();
    }

    pcRef.current = pc;
    return pc;
  };

  // Initiateur de l'appel
  const startCall = async () => {
    const pc = await createPeer();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit('call:offer', { to: targetUsername, from: myUsername, offer });
  };

  // Récepteur de l'appel
  const acceptCall = async () => {
    if (!incomingOffer) return;
    const pc = await createPeer();
    await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit('call:answer', { to: targetUsername, from: myUsername, answer });
    setStatus('Appel actif');
  };

  useEffect(() => {
    if (incomingOffer) {
      setStatus('Appel entrant — cliquez pour accepter');
    } else {
      startCall();
    }

    socket.on('call:answer', async (data: any) => {
      if (pcRef.current && data.answer) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
        setStatus('Appel actif');
      }
    });

    socket.on('call:ice-candidate', async (data: any) => {
      if (pcRef.current && data.candidate) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (e) { /* ignore */ }
      }
    });

    socket.on('call:end', () => {
      endCall();
    });

    return () => {
      socket.off('call:answer');
      socket.off('call:ice-candidate');
      socket.off('call:end');
    };
  }, []);

  const endCall = () => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    socket.emit('call:end', { to: targetUsername, from: myUsername });
    onClose();
  };

  const toggleMute = () => {
    if (localVideoRef.current?.srcObject) {
      const stream = localVideoRef.current.srcObject as MediaStream;
      stream.getAudioTracks().forEach(t => (t.enabled = muted));
      setMuted(!muted);
    }
  };

  const toggleVideo = () => {
    if (localVideoRef.current?.srcObject) {
      const stream = localVideoRef.current.srcObject as MediaStream;
      stream.getVideoTracks().forEach(t => (t.enabled = videoOff));
      setVideoOff(!videoOff);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-[60] flex flex-col items-center justify-center p-4">
      <div className="text-white text-lg mb-4">{status}</div>
      <div className="relative w-full max-w-4xl aspect-video bg-black rounded-2xl overflow-hidden">
        <video ref={remoteVideoRef} autoPlay className="w-full h-full object-cover" />
        <video ref={localVideoRef} autoPlay muted className="absolute bottom-4 right-4 w-40 h-40 object-cover rounded-lg border-2 border-white/30" />
      </div>
      <div className="flex gap-4 mt-6">
        {incomingOffer && !callActive && (
          <button onClick={acceptCall} className="bg-green-600 text-white px-6 py-3 rounded-full font-bold flex items-center gap-2">
            <Phone size={20} /> Accepter
          </button>
        )}
        <button onClick={toggleMute} className="bg-white/10 text-white p-3 rounded-full">
          {muted ? <MicOff size={20} /> : <Mic size={20} />}
        </button>
        <button onClick={toggleVideo} className="bg-white/10 text-white p-3 rounded-full">
          {videoOff ? <VideoOff size={20} /> : <Video size={20} />}
        </button>
        <button onClick={endCall} className="bg-red-600 text-white px-6 py-3 rounded-full font-bold flex items-center gap-2">
          <PhoneOff size={20} /> Raccrocher
        </button>
      </div>
    </div>
  );
}