'use client';

import clsx from 'clsx';
import { motion } from 'framer-motion';
import { LogOut } from 'lucide-react';

export type ViewState = 'Analysis' | 'Home' | 'Phone Call';

interface NavbarProps {
  activeView: ViewState;
  setActiveView: (view: ViewState) => void;
  isAuthenticated: boolean;
  userName?: string;
  onLogout: () => void;
  setShowLoginModal: (show: boolean) => void;
}

export default function Navbar({ activeView, setActiveView, isAuthenticated, userName, onLogout, setShowLoginModal }: NavbarProps) {
  const navItems: ViewState[] = ['Analysis', 'Home', 'Phone Call'];

  return (
    <nav className="fixed top-0 left-0 w-full z-50 glass-panel border-b-0 border-x-0 !border-t-0 px-8 py-5 flex justify-center items-center text-sm tracking-widest font-display">
      
      {/* Absolute center layout with comfortable gap */}
      <div className="flex gap-12 items-center">
        {navItems.map((item) => (
          <button
            key={item}
            onClick={() => setActiveView(item)}
            className={clsx(
              "transition-all duration-300 font-bold uppercase relative",
              activeView === item ? "text-cyan-500 text-glow" : "text-gray-400 hover:text-gray-200"
            )}
          >
            {item}
            {activeView === item && (
              <motion.div 
                layoutId="nav-indicator" 
                className="absolute -bottom-2 left-0 w-full h-[2px] bg-cyan-500 shadow-[0_0_10px_#00f5ff]" 
              />
            )}
          </button>
        ))}
      </div>

      {/* Auth Status & Logout Button */}
      {isAuthenticated ? (
        <div className="absolute right-8 hidden md:flex items-center gap-4">
          <div className="text-cyan-400 font-mono text-xs uppercase tracking-widest bg-cyan-950/30 border border-cyan-500/30 px-3 py-1.5 rounded-md">
            Welcome, {userName || 'Operator'}
          </div>
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 text-red-500/70 hover:text-red-400 font-mono text-xs uppercase tracking-widest transition-colors hover:bg-red-500/10 px-3 py-2 rounded-md border border-transparent hover:border-red-500/30"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden lg:inline">Disconnect</span>
          </button>
        </div>
      ) : (
        <button 
          onClick={() => setShowLoginModal(true)}
          className="absolute right-8 flex items-center gap-2 text-cyan-500 font-mono text-xs uppercase tracking-widest border border-cyan-500 px-4 py-1.5 rounded-md hover:bg-cyan-500 hover:text-black transition-all shadow-[0_0_10px_rgba(0,245,255,0.2)]"
        >
          LOGIN
        </button>
      )}

    </nav>
  );
}
