'use client';

import { useState, Suspense, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import Navbar, { ViewState } from '@/components/Navbar';
import HomeView from '@/components/views/HomeView';
import AnalysisView from '@/components/views/AnalysisView';
import PhoneCallView from '@/components/views/PhoneCallView';
import LoginView from '@/components/views/LoginView';

export type ChatMsg = {
  role: 'user' | 'ai';
  content: string;
};

export default function AppContent() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userName, setUserName] = useState<string>('');
  const [showLoginModal, setShowLoginModal] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<ViewState>('Home');
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    // Check local storage for persistent session
    if (typeof window !== 'undefined') {
      const authState = localStorage.getItem('neuromed_auth');
      if (authState === 'true') {
        setIsAuthenticated(true);
        setShowLoginModal(false);
        setUserName(localStorage.getItem('neuromed_user_name') || 'Operator');
      }
      
      const params = new URLSearchParams(window.location.search);
      const urlRole = params.get('role');
      if (urlRole) {
        setRole(urlRole);
        if (urlRole === 'doctor') {
          setActiveView('Phone Call');
        }
      }
    }
  }, []);
  
  // Global AI State
  const [reportText, setReportText] = useState("");
  const [reportPdf, setReportPdf] = useState<File | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAnalyzeSystem = async () => {
    if (!reportText.trim() && !reportPdf) {
      setError("Please paste a medical report or upload a PDF before analyzing.");
      return;
    }

    setIsAnalyzing(true);
    setChatHistory([]);
    setError("");

    try {
      const formData = new FormData();
      if (reportPdf) {
        formData.append("report_pdf", reportPdf);
      }
      if (reportText.trim()) {
        formData.append("report_text", reportText.trim());
      }

      const response = await fetch("http://127.0.0.1:5001/analyze", {
        method: "POST",
        body: formData
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "Failed to reach NeuroMed AI engine.");
      }

      setChatHistory([{ role: 'ai', content: data.analysis }]);
    } catch (err: any) {
      setError(err.message || "A network error occurred connecting to the diagnostic server.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isChatLoading) return;
    
    const userMessage = chatInput.trim();
    setChatInput("");
    setChatHistory(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsChatLoading(true);
    setError("");

    try {
      const mistralSummary = chatHistory.length > 0 ? chatHistory[0].content : "";
      
      const response = await fetch("http://127.0.0.1:5001/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: userMessage, 
          context_report: reportText,
          mistral_summary: mistralSummary
        })
      });
      const data = await response.json();
      
      if (!response.ok || data.error) throw new Error(data.error || "Follow-up failed.");
      
      setChatHistory(prev => [...prev, { role: 'ai', content: data.response }]);
    } catch (err: any) {
      setError(err.message || "Failed to send message.");
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleNewChat = async () => {
    // Only save to MongoDB if authenticated and there's actually a chat to save
    if (isAuthenticated && chatHistory.length > 0) {
      const userId = localStorage.getItem('neuromed_user_id');
      if (userId) {
        try {
          await fetch("http://127.0.0.1:5001/api/save_history", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              user_id: userId,
              report_text: reportText,
              chat_history: chatHistory
            })
          });
        } catch (e) {
          console.error("Failed to save history:", e);
        }
      }
    }

    // Clear everything for a fresh session
    setReportText("");
    setReportPdf(null);
    setChatHistory([]);
    setError("");
  };

  const handleLogin = () => {
    setIsAuthenticated(true);
    setShowLoginModal(false);
    setUserName(localStorage.getItem('neuromed_user_name') || 'Operator');
    localStorage.setItem('neuromed_auth', 'true');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setShowLoginModal(true);
    localStorage.removeItem('neuromed_auth');
    localStorage.removeItem('neuromed_user_name');
    localStorage.removeItem('neuromed_user_id');
    setActiveView('Home');
  };

  const handleGuestMode = () => {
    setShowLoginModal(false);
  };

  return (
    <div className="min-h-screen bg-[#050810] text-[#ededed] font-sans selection:bg-cyan-500/30 overflow-hidden">
      <Navbar activeView={activeView} setActiveView={setActiveView} isAuthenticated={isAuthenticated} userName={userName} onLogout={handleLogout} setShowLoginModal={setShowLoginModal} />

      <AnimatePresence mode="wait">
        {showLoginModal ? (
          <LoginView key="login" onLogin={handleLogin} onGuestMode={handleGuestMode} />
        ) : (
          <motion.div 
            key="app-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-full"
          >
            <AnimatePresence mode="wait">
              {activeView === 'Home' && <HomeView key="home" />}
        {activeView === 'Analysis' && (
          <AnalysisView 
            key="analysis"
            reportText={reportText}
            setReportText={setReportText}
            reportPdf={reportPdf}
            setReportPdf={setReportPdf}
            chatHistory={chatHistory}
            setChatHistory={setChatHistory}
            chatInput={chatInput}
            setChatInput={setChatInput}
            isAnalyzing={isAnalyzing}
            isChatLoading={isChatLoading}
            error={error}
            handleAnalyzeSystem={handleAnalyzeSystem}
            handleSendMessage={handleSendMessage}
            handleNewChat={handleNewChat}
            isAuthenticated={isAuthenticated}
            setShowLoginModal={setShowLoginModal}
          />
        )}
              {activeView === 'Phone Call' && (
                <PhoneCallView 
                  key="phonecall" 
                  chatHistory={chatHistory} 
                  role={role}
                  isAuthenticated={isAuthenticated}
                  setShowLoginModal={setShowLoginModal}
                />
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
