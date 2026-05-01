'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Fingerprint, Loader2, ArrowRight } from 'lucide-react';

interface LoginViewProps {
  onLogin: () => void;
  onGuestMode: () => void;
}

export default function LoginView({ onLogin, onGuestMode }: LoginViewProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || (isSignUp && !name)) {
      setError('Please fill out all required secure fields.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const endpoint = isSignUp ? '/api/signup' : '/api/login';
      const payload = isSignUp ? { name, email, password } : { email, password };

      const response = await fetch(`http://127.0.0.1:5001${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "Authentication failed.");
      }

      // Store Real MongoDB User ID
      localStorage.setItem('neuromed_user_id', data.user_id);
      if (data.name) {
        localStorage.setItem('neuromed_user_name', data.name);
      }

      onLogin();

    } catch (err: any) {
      setError(err.message || "Failed to establish secure link to database.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020408] overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
    >
      {/* Background Cyberpunk Elements */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,245,255,0.08)_0%,rgba(2,4,8,1)_70%)]" />
      <div className="absolute top-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

      {/* Login Box */}
      <motion.div 
        className="w-full max-w-md p-8 glass-panel border border-cyan-500/30 rounded-2xl shadow-[0_0_50px_rgba(0,245,255,0.1)] relative z-10"
        initial={{ y: 50, scale: 0.9, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5, ease: "easeOut" }}
      >
        <div className="flex flex-col items-center justify-center mb-8">
          <div className="w-16 h-16 rounded-full bg-cyan-500/10 border border-cyan-500/50 flex items-center justify-center mb-4 shadow-[0_0_20px_rgba(0,245,255,0.3)]">
            <Shield className="w-8 h-8 text-cyan-500" />
          </div>
          <h1 className="font-display text-3xl font-bold text-white tracking-widest text-glow uppercase">NeuroMed</h1>
          <p className="text-cyan-500/60 font-mono text-xs mt-2 tracking-widest uppercase">
            {isSignUp ? 'Create Secured Account' : 'Restricted AI Terminal'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {isSignUp && (
            <div>
              <label className="block text-xs font-mono text-cyan-500/80 mb-1 tracking-widest">OPERATOR NAME</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-black/50 border border-cyan-500/30 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500 focus:shadow-[0_0_15px_rgba(0,245,255,0.3)] transition-all font-sans"
                placeholder="Dr. John Doe"
                disabled={isLoading}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-mono text-cyan-500/80 mb-1 tracking-widest">IDENTIFICATION (EMAIL)</label>
            <input 
              type="text" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black/50 border border-cyan-500/30 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500 focus:shadow-[0_0_15px_rgba(0,245,255,0.3)] transition-all font-sans"
              placeholder="operator@neuromed.ai"
              disabled={isLoading}
            />
          </div>
          
          <div>
            <label className="block text-xs font-mono text-cyan-500/80 mb-1 tracking-widest">ACCESS KEY (PASSWORD)</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black/50 border border-cyan-500/30 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500 focus:shadow-[0_0_15px_rgba(0,245,255,0.3)] transition-all font-sans"
              placeholder="••••••••"
              disabled={isLoading}
            />
          </div>

          {error && (
            <motion.p 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="text-red-400 text-xs font-mono text-center border border-red-500/30 bg-red-500/10 p-2 rounded"
            >
              {error}
            </motion.p>
          )}

          <button 
            type="submit"
            disabled={isLoading}
            className="w-full mt-4 py-3.5 bg-cyan-500/20 border border-cyan-500 hover:bg-cyan-500 hover:text-black text-cyan-500 font-display font-bold tracking-widest uppercase rounded-xl transition-all flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                AUTHENTICATING...
              </>
            ) : (
              <>
                <Fingerprint className="w-5 h-5" />
                {isSignUp ? 'INITIALIZE ACCOUNT' : 'ESTABLISH SECURE LINK'}
              </>
            )}
          </button>
        </form>

        <div className="mt-6 flex flex-col gap-4 text-center">
          <button 
            onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
            className="text-xs text-cyan-500/60 hover:text-cyan-400 font-mono tracking-widest uppercase transition-colors"
          >
            {isSignUp ? '[ Return to Login ]' : '[ Request New Clearance ]'}
          </button>
          
          <button 
            onClick={onGuestMode}
            className="text-xs text-gray-500 hover:text-gray-300 font-mono tracking-widest uppercase transition-colors flex items-center justify-center gap-1 mx-auto"
          >
            Continue as Guest <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="mt-8 text-center border-t border-cyan-500/10 pt-4">
          <p className="text-[10px] text-gray-500 font-mono tracking-widest">
            ENCRYPTED MONGODB CONNECTION <br /> ATLAS SECURE CLUSTER
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
