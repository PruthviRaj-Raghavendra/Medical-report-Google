'use client';

import { motion } from 'framer-motion';
import { Video, Phone, Activity, FileText, PhoneOff, Copy, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { ChatMsg } from '@/app/page';
import { useEffect, useRef, useState } from 'react';
import { Shield } from 'lucide-react';

interface PhoneCallProps {
  chatHistory: ChatMsg[];
  role?: string | null;
  isAuthenticated?: boolean;
  setShowLoginModal?: (show: boolean) => void;
}

export default function PhoneCallView({ chatHistory, role, isAuthenticated = true, setShowLoginModal }: PhoneCallProps) {
  const isDoctor = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('role') === 'doctor';

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const [myPeerId, setMyPeerId] = useState<string>('');
  const [targetId, setTargetId] = useState<string>('');
  const [callStatus, setCallStatus] = useState<'standby' | 'calling' | 'connected'>('standby');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [camError, setCamError] = useState<string>('');
  
  const peerRef = useRef<any>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const currentCall = useRef<any>(null);

  const copyToClipboard = () => {
    if (!myPeerId) return;
    navigator.clipboard.writeText(myPeerId);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  useEffect(() => {
    if (peerRef.current) return;
    let isMounted = true;

    // 1. Initialize PeerJS IMMEDIATELY (Async Network Loop)
    import('peerjs').then(({ default: Peer }) => {
      if (!isMounted || peerRef.current) return;
      
      const iceConfig = {
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' }
          ]
        }
      };
      
      const peer = isDoctor ? new Peer('neuromed-doctor-demo', iceConfig) : new Peer(iceConfig);
      peerRef.current = peer;

      peer.on('open', (id) => {
        if (isMounted) setMyPeerId(id);
      });

      peer.on('error', (err) => {
        console.error("PeerJS Error:", err);
        if (!isMounted) return;
        setCallStatus('standby');
        if (err.type === 'peer-unavailable') {
          setCamError("Doctor Node Offline. The specialist is currently unavailable.");
        } else {
          setCamError(`Network Error: ${err.type}`);
        }
        
        // Auto-clear network errors after 4 seconds
        setTimeout(() => {
          if (isMounted) setCamError('');
        }, 4000);
      });

      // Bulletproof iOS-Safe Auto-Answer Logic
      peer.on('call', (call) => {
        if (!isMounted || !localStreamRef.current) return;
        
        call.answer(localStreamRef.current);
        currentCall.current = call;
        setCallStatus('connected');
        setCamError('');

        call.on('stream', (remoteStream: MediaStream) => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStream;
          }
        });

        call.on('close', endCall);
        call.on('error', endCall);
      });
    });

    // 2. Acquire Camera Independently (Async Hardware Loop)
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (!isMounted) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      })
      .catch((err) => {
        console.error("Camera access denied or unavailable", err);
        if (isMounted) setCamError("Microphone/Camera access denied. Please click 'Allow' in your URL bar to authenticate WebRTC.");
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCall = (overrideId?: string | React.MouseEvent) => {
    const idToCall = typeof overrideId === 'string' ? overrideId : targetId;
    if (!idToCall.trim() || !peerRef.current) return;
    if (!localStreamRef.current) {
      setCamError("Hardware Block: Please click 'Allow' on your browser Camera/Microphone permissions before calling!");
      return;
    }
    
    setCallStatus('calling');
    setTargetId(idToCall); // Sync UI input state
    const call = peerRef.current.call(idToCall, localStreamRef.current);
    currentCall.current = call;
    setCamError('');

    call.on('stream', (remoteStream: MediaStream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      setCallStatus('connected');
    });

    call.on('close', endCall);
    call.on('error', endCall);
  };

  const endCall = () => {
    if (currentCall.current) {
      currentCall.current.close();
    }
    setCallStatus('standby');
    setCamError('');
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  };

  // ==========================================
  // DOCTOR MOBILE INTERFACE (IPHONE VIEW)
  // ==========================================
  if (role === 'doctor') {
    return (
      <div className="fixed inset-0 bg-[#050810] z-50 flex flex-col items-center justify-center overflow-hidden">
        {/* Remote Patient Video (Main Stage) */}
        <video 
          ref={remoteVideoRef} 
          autoPlay 
          playsInline 
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
            callStatus === 'connected' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Local Doctor Video (PIP) */}
        <div className="absolute top-12 right-6 w-28 aspect-[3/4] bg-black/80 rounded-2xl overflow-hidden shadow-2xl border border-cyan-500/40 shadow-[0_0_20px_rgba(0,245,255,0.15)] z-10 transition-transform origin-top-right">
          <video 
            ref={localVideoRef} 
            autoPlay 
            playsInline 
            muted 
            className="w-full h-full object-cover scale-x-[-1]"
          />
        </div>

        {/* Dynamic Overlay & Controls */}
        <div className="absolute inset-0 flex flex-col justify-between p-8 z-20 pointer-events-none bg-gradient-to-b from-black/80 via-transparent to-black/90">
          
          <div className="flex flex-col gap-2 mt-4">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full shadow-[0_0_10px_currentColor] animate-pulse ${
                callStatus === 'connected' ? 'bg-emerald-500 text-emerald-500' : 'bg-pink-500 text-pink-500'
              }`} />
              <span className="font-display text-white text-sm tracking-widest text-glow drop-shadow-md">
                {callStatus === 'connected' ? 'ACTIVE CONNECTION' : 'DOCTOR NODE'}
              </span>
            </div>
            <div className="font-mono text-cyan-500/80 text-[10px] tracking-widest bg-black/50 w-fit px-2 py-1 rounded border border-cyan-500/20">
              ID: {myPeerId || 'GENERATING...'}
            </div>
          </div>

          <div className="pointer-events-auto flex justify-center mb-10 w-full">
            {callStatus === 'standby' && (
              <div className="bg-black/80 backdrop-blur-md px-6 py-4 rounded-full border border-cyan-500/50 text-cyan-400 font-mono text-xs tracking-widest flex items-center gap-3 shadow-[0_0_20px_rgba(0,245,255,0.1)]">
                <Loader2 className="w-4 h-4 animate-spin" /> AWAITING PATIENT CONNECTION...
              </div>
            )}

            {callStatus === 'connected' && (
              <button 
                onClick={endCall}
                className="bg-red-500 hover:bg-red-400 text-white px-10 py-5 w-full max-w-[300px] rounded-full font-display font-bold tracking-widest shadow-[0_0_30px_rgba(239,68,68,0.5)] active:scale-95 transition-all text-sm"
              >
                <PhoneOff className="w-5 h-5 inline mr-2" /> END CALL
              </button>
            )}
          </div>
        </div>

      </div>
    );
  }

  // ==========================================
  // PATIENT DESKTOP & MOBILE INTERFACE (MAC/IPHONE VIEW)
  // ==========================================
  return (
    <motion.main 
      className="relative w-full min-h-screen lg:h-screen bg-black pt-28 pb-8 px-4 lg:px-6 flex flex-col-reverse lg:flex-row gap-6 overflow-y-auto lg:overflow-hidden"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.6, ease: "easeInOut" }}
    >
      {/* Unauthenticated Guest Overlay */}
      {!isAuthenticated && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xl border border-cyan-500/20">
          <div className="flex flex-col items-center justify-center text-center p-8 max-w-md bg-black/40 rounded-3xl border border-cyan-500/30 shadow-[0_0_50px_rgba(0,245,255,0.1)]">
            <Shield className="w-16 h-16 text-cyan-500 mb-6 drop-shadow-[0_0_15px_rgba(0,245,255,0.5)]" />
            <h2 className="text-white font-display text-2xl tracking-widest uppercase text-glow mb-2">Restricted Area</h2>
            <p className="text-cyan-500/80 font-mono text-sm mb-8 leading-relaxed">
              Live telemedicine consultations require a secure, verified patient profile. Please authenticate to contact a specialist.
            </p>
            <button 
              onClick={() => setShowLoginModal?.(true)}
              className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-400 text-black font-display font-bold tracking-widest uppercase rounded-xl transition-all shadow-[0_0_20px_rgba(0,245,255,0.3)] hover:shadow-[0_0_30px_rgba(0,245,255,0.6)]"
            >
              LOGIN TO ACCESS
            </button>
          </div>
        </div>
      )}

      {/* Left Sidebar: Analysis Context (Full Width Mobile -> 25% Desktop) */}
      <div className={`w-full lg:w-1/4 h-[500px] lg:h-full shrink-0 glass-panel rounded-2xl flex flex-col overflow-hidden bg-[#0A0F1A] ${!isAuthenticated ? 'pointer-events-none opacity-50 blur-sm transition-all' : ''}`}>
        <div className="p-4 border-b border-cyan-500/20 bg-black/60 flex items-center justify-between sticky top-0 z-20 backdrop-blur-md">
          <div className="flex items-center gap-2 text-cyan-500 font-display text-xs tracking-widest">
            <FileText className="w-4 h-4" /> PATIENT AI FILE
          </div>
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        </div>
        <div className="p-4 overflow-y-auto flex flex-col gap-4 font-mono text-sm custom-scrollbar pb-12">
          
          {chatHistory.length === 0 ? (
            <div className="text-gray-500 text-center text-xs mt-10">
              No Patient AI context available.
            </div>
          ) : (
            chatHistory.map((msg, idx) => (
              <div key={idx} className={`p-4 rounded-xl text-sm shadow-md ${
                msg.role === 'user' 
                  ? 'bg-cyan-500/10 border border-cyan-500/20 text-cyan-100/90' 
                  : 'bg-cyan-950/40 border border-cyan-500/30 text-gray-200 shadow-[0_0_20px_rgba(0,245,255,0.05)]'
              }`}>
                {msg.role === 'ai' ? (
                  <div className="prose prose-invert prose-cyan max-w-none text-xs font-sans 
                                  prose-headings:font-display prose-headings:text-cyan-500 prose-headings:uppercase prose-headings:text-sm
                                  prose-strong:text-cyan-400 prose-li:marker:text-cyan-500
                                  [&>p]:leading-relaxed">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="font-sans leading-relaxed text-xs"><strong>Patient Q: </strong>{msg.content}</p>
                )}
              </div>
            ))
          )}
          
        </div>

        {/* Active Specialists (Desktop Telemedicine Patient Feed) */}
        {role !== 'doctor' && (
          <div className="border-t border-cyan-500/20 bg-black/60 shrink-0">
            <div className="p-4 border-b border-cyan-500/20 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-500 font-display text-xs tracking-widest uppercase">
                <Activity className="w-4 h-4" /> ACTIVE SPECIALISTS
              </div>
            </div>
            <div className="p-4 flex flex-col gap-5">
              {[
                { name: 'Dr. Sarah', dept: 'Cardiology', id: 'dr-sarah', shift: 'Night Shift: 12:00 AM - 7:00 AM' },
                { name: 'Dr. Marcus', dept: 'Neurology (iPhone)', id: 'neuromed-doctor-demo', shift: 'Day Shift: 7:00 AM - 10:00 PM' }
              ].map((doc) => (
                <div key={doc.id} className="group relative bg-cyan-950/30 border border-cyan-500/20 p-3 rounded-xl flex items-center justify-between shadow-md transition-colors hover:bg-cyan-900/40">
                  
                  {/* Translucent Hover Tooltip */}
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-50 bg-black/80 backdrop-blur-md text-cyan-100 text-[10px] md:text-xs font-mono tracking-widest px-4 py-2 rounded-lg border border-cyan-500/50 shadow-[0_0_20px_rgba(0,245,255,0.3)] whitespace-nowrap">
                    {doc.shift}
                  </div>

                  <div>
                    <div className="text-cyan-100 font-sans font-bold text-sm tracking-wide group-hover:text-cyan-400 transition-colors">{doc.name}</div>
                    <div className="text-cyan-500/60 font-mono text-[10px] uppercase tracking-widest">{doc.dept}</div>
                  </div>
                  <button 
                    onClick={() => handleCall(doc.id)}
                    disabled={callStatus !== 'standby' || !myPeerId}
                    className="bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-black px-4 py-2 border border-emerald-500/50 rounded-lg text-xs font-bold transition-all disabled:opacity-30 disabled:hover:bg-emerald-500/20 disabled:hover:text-emerald-400 font-mono tracking-wider shadow-[0_0_10px_rgba(16,185,129,0.1)] hover:shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                  >
                    CALL
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Area: Telemedicine Suite (Mobile Priority) */}
      <div className={`w-full lg:flex-1 h-[60vh] lg:h-full flex flex-col justify-center items-center relative shrink-0 ${!isAuthenticated ? 'pointer-events-none opacity-50 blur-sm transition-all' : ''}`}>
        <div className="w-full h-full glass-panel rounded-3xl overflow-hidden relative border border-cyan-500/30 shadow-[0_0_40px_rgba(0,245,255,0.05)] bg-[#050810]">
          
          {/* Remote Doctor Video */}
          <div className="absolute inset-0 bg-gradient-to-tr from-[#050810] to-cyan-950/40 flex items-center justify-center">
            <video 
              ref={remoteVideoRef} 
              autoPlay 
              playsInline 
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                callStatus === 'connected' ? 'opacity-100' : 'opacity-0'
              }`}
            />
            
            {callStatus !== 'connected' && (
              <div className="absolute flex flex-col items-center justify-center pointer-events-none p-4 text-center">
                {camError ? (
                  <>
                    <Activity className="w-16 h-16 text-red-500/30 mb-4 mx-auto" />
                    <div className="font-sans text-red-400 text-sm max-w-sm">
                      {camError}
                    </div>
                  </>
                ) : (
                  <>
                    <Video className="w-12 h-12 md:w-16 md:h-16 text-cyan-500/10 mb-6 mx-auto" />
                    <div className="font-display text-cyan-500/20 text-2xl md:text-3xl lg:text-4xl tracking-[0.2em] uppercase font-bold text-glow">
                      {callStatus === 'calling' ? 'CONNECTING...' : 'LIVE TELEMEDICINE'}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
          
          {/* Top Bar Header */}
          <div className="absolute top-0 w-full p-4 lg:p-6 flex flex-col md:flex-row justify-between items-start md:items-center bg-gradient-to-b from-black/90 to-transparent z-10 gap-2">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full shadow-[0_0_10px_currentColor] animate-pulse ${
                callStatus === 'connected' ? 'bg-emerald-500 text-emerald-500' : 'bg-pink-500 text-pink-500'
              }`} />
              <span className="font-display text-xs md:text-sm text-white tracking-widest text-glow">TELEMEDICINE NODE</span>
            </div>
            
            <div className="flex items-center gap-2 md:gap-4 flex-wrap">
              <div className="font-mono text-cyan-500/80 text-[10px] md:text-xs tracking-widest flex items-center gap-2">
                MY ID: <span 
                  onClick={copyToClipboard}
                  className="text-white bg-cyan-900/50 px-2 py-1 md:py-1.5 rounded cursor-pointer hover:bg-cyan-800 transition-colors select-all"
                >
                  {myPeerId || 'GENERATING...'}
                </span>
                <button 
                  onClick={copyToClipboard}
                  className="hover:text-cyan-300 transition-colors flex items-center w-16 md:w-20 justify-center h-full"
                  title="Copy ID"
                >
                  {isCopied ? <span className="text-emerald-400 font-bold text-[8px] md:text-[10px] animate-pulse">COPIED! ✅</span> : <Copy className="w-3 h-3 md:w-4 md:h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Controls Overlay */}
          <div className="absolute bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 glass-panel px-4 py-3 md:px-6 md:py-4 rounded-full flex items-center gap-2 md:gap-4 bg-black/60 shadow-[0_10px_30px_rgba(0,0,0,0.5)] z-20 w-[95%] md:w-auto overflow-hidden">
            {callStatus === 'standby' && (
              <div className="flex items-center gap-2 w-full">
                <input 
                  type="text" 
                  value={targetId}
                  onChange={e => setTargetId(e.target.value)}
                  placeholder="Doctor ID..."
                  className="bg-black/80 border border-cyan-500/30 px-3 md:px-5 py-2 md:py-2.5 rounded-full text-[10px] md:text-sm text-center flex-1 focus:outline-none focus:border-cyan-500 focus:border-glow transition-all placeholder:text-gray-600 font-mono text-cyan-100 placeholder:lowercase min-w-0"
                />
                <button 
                  onClick={handleCall}
                  className="bg-emerald-500 hover:bg-emerald-400 text-black px-4 md:px-8 py-2 md:py-2.5 rounded-full font-display font-bold text-[10px] md:text-sm tracking-widest md:tracking-wider flex items-center justify-center gap-1 md:gap-2 shadow-[0_0_15px_rgba(16,185,129,0.5)] transition-all disabled:opacity-50 disabled:hover:bg-emerald-500"
                  disabled={!targetId.trim() || !myPeerId}
                >
                  <Phone className="w-3 h-3 md:w-4 md:h-4 fill-current" /> CALL
                </button>
              </div>
            )}

            {callStatus === 'calling' && (
              <button onClick={endCall} className="bg-pink-500/20 hover:bg-pink-500/30 text-pink-400 px-8 py-2.5 rounded-full font-display font-bold text-xs md:text-sm tracking-wider flex items-center justify-center gap-2 border border-pink-500/30 shadow-[0_0_15px_rgba(255,0,255,0.2)] w-full transition-all active:scale-95">
                <Loader2 className="w-4 h-4 animate-spin" /> CANCEL CALL
              </button>
            )}

            {callStatus === 'connected' && (
              <button 
                onClick={endCall}
                className="bg-red-500 hover:bg-red-400 text-white px-8 py-2.5 rounded-full font-display font-bold text-xs md:text-sm tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(239,68,68,0.5)] transition-all w-full"
              >
                <PhoneOff className="w-4 h-4" /> END CALL
              </button>
            )}
          </div>

          {/* PIP Local Video (Responsive Scale) */}
          <div className="absolute bottom-24 md:bottom-8 right-2 md:right-8 w-24 h-32 md:w-60 md:h-40 lg:aspect-video glass-panel rounded-xl overflow-hidden border-2 border-[#00f5ff]/60 shadow-[0_0_20px_rgba(0,245,255,0.3)] flex items-center justify-center bg-black/90 z-10 transition-all origin-bottom-right">
            <video 
              ref={localVideoRef} 
              autoPlay 
              playsInline 
              muted 
              className="absolute inset-0 w-full h-full object-cover scale-x-[-1]" 
            />
            {(!localStreamRef.current) && <Video className="w-6 h-6 md:w-8 md:h-8 text-cyan-500/30 absolute" />}
            
            <div className="absolute bottom-1 md:bottom-2 left-1 md:left-3 font-mono text-[8px] md:text-[10px] text-cyan-100 font-bold tracking-widest bg-black/60 px-1.5 md:px-2 py-0.5 md:py-1 rounded backdrop-blur-sm">PATIENT</div>
          </div>

        </div>
      </div>
    </motion.main>
  );
}
