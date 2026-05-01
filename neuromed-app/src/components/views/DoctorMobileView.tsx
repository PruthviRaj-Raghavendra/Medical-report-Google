'use client';

import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Loader2, Video } from 'lucide-react';

export default function DoctorMobileView() {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<any>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const currentCall = useRef<any>(null);

  const [callStatus, setCallStatus] = useState<'standby' | 'connected'>('standby');
  const [camError, setCamError] = useState('');
  const [incomingCall, setIncomingCall] = useState<any>(null);

  useEffect(() => {
    if (peerRef.current) return;
    let isMounted = true;

    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (!isMounted) return;
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        import('peerjs').then(({ default: Peer }) => {
          if (!isMounted || peerRef.current) return;
          const peer = new Peer('neuromed-doctor-demo');
          peerRef.current = peer;

          // iOS SafeArea: Wait for explicit user answer
          peer.on('call', (call) => {
            setIncomingCall(call);
          });
        });
      })
      .catch((err) => {
        console.error("Camera error:", err);
        if (isMounted) setCamError('Camera Permissions Denied.');
      });

    return () => {
      isMounted = false;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (peerRef.current) {
        peerRef.current.destroy();
      }
    };
  }, []);

  const acceptCall = () => {
    if (!incomingCall || !localStreamRef.current) return;
    incomingCall.answer(localStreamRef.current);
    currentCall.current = incomingCall;
    setCallStatus('connected');
    setIncomingCall(null);
    
    incomingCall.on('stream', (remoteStream: MediaStream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
    });

    incomingCall.on('close', endCall);
    incomingCall.on('error', endCall);
  };

  const endCall = () => {
    if (currentCall.current) {
      currentCall.current.close();
    }
    setCallStatus('standby');
    setIncomingCall(null);
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  };

  return (
    <div className="fixed inset-0 bg-[#050810] z-[9999] flex flex-col items-center justify-center overflow-hidden font-sans">
      
      {/* Remote Video (Patient) */}
      <video 
        ref={remoteVideoRef} 
        autoPlay 
        playsInline 
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
          callStatus === 'connected' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Local Video (Doctor PiP) */}
      <div className="absolute top-12 right-6 w-28 aspect-[3/4] bg-black/80 rounded-2xl overflow-hidden border border-cyan-500/40 shadow-[0_0_20px_rgba(0,245,255,0.15)] z-10 transition-transform origin-top-right">
        <video 
          ref={localVideoRef} 
          autoPlay 
          playsInline 
          muted 
          className="w-full h-full object-cover scale-x-[-1]"
        />
        {camError && (
          <div className="absolute inset-0 flex items-center justify-center text-red-500 text-[10px] text-center p-2 bg-black/80 font-mono tracking-widest leading-loose">
            {camError}
          </div>
        )}
      </div>

      {/* Telemetry Overlays */}
      <div className="absolute inset-0 flex flex-col justify-between p-8 z-20 pointer-events-none bg-gradient-to-b from-black/80 via-transparent to-black/90">
        
        <div className="flex flex-col gap-2 mt-4">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full shadow-[0_0_10px_currentColor] animate-pulse ${
              callStatus === 'connected' ? 'bg-emerald-500 text-emerald-500' : 'bg-pink-500 text-pink-500'
            }`} />
            <span className="font-display text-white text-sm tracking-widest text-glow drop-shadow-md">
              {callStatus === 'connected' ? 'SECURE CONNECTION' : 'DOCTOR NODE'}
            </span>
          </div>
          <div className="font-mono text-cyan-500/80 text-[10px] tracking-widest bg-black/50 w-fit px-2 py-1 rounded border border-cyan-500/20">
            ID: neuromed-doctor-demo
          </div>
        </div>

        {/* Interaction Elements */}
        <div className="pointer-events-auto flex justify-center mb-10 w-full">
          {callStatus === 'standby' && !incomingCall && (
            <div className="bg-black/80 backdrop-blur-md px-6 py-4 rounded-full border border-cyan-500/50 text-cyan-400 font-mono text-xs tracking-widest flex items-center gap-3 shadow-[0_0_20px_rgba(0,245,255,0.1)]">
              <Loader2 className="w-4 h-4 animate-spin" /> AWAITING PATIENT...
            </div>
          )}
          
          {incomingCall && callStatus === 'standby' && (
            <button 
              onClick={acceptCall}
              className="bg-emerald-500 hover:bg-emerald-400 text-black px-10 py-5 w-full max-w-[300px] rounded-full font-display font-bold tracking-widest shadow-[0_0_40px_rgba(16,185,129,0.5)] animate-bounce active:scale-95 transition-transform text-sm flex items-center justify-center gap-2"
            >
              <Phone className="w-5 h-5 fill-current" /> ACCEPT CALL
            </button>
          )}

          {callStatus === 'connected' && (
            <button 
              onClick={endCall}
              className="bg-red-500 hover:bg-red-400 text-white px-10 py-5 w-full max-w-[300px] rounded-full font-display font-bold tracking-widest shadow-[0_0_30px_rgba(239,68,68,0.5)] active:scale-95 transition-all text-sm flex items-center justify-center gap-2"
            >
              <PhoneOff className="w-5 h-5" /> END CALL
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
