'use client';

import { useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Terminal, Activity, Loader2, AlertCircle, Send, FileText, Upload, X, History, RefreshCw, LogIn, Shield } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { ChatMsg } from '@/app/page';

interface AnalysisProps {
  reportText: string;
  setReportText: (text: string) => void;
  reportPdf: File | null;
  setReportPdf: (file: File | null) => void;
  chatHistory: ChatMsg[];
  setChatHistory: (history: ChatMsg[]) => void;
  chatInput: string;
  setChatInput: (text: string) => void;
  isAnalyzing: boolean;
  isChatLoading: boolean;
  error: string;
  handleAnalyzeSystem: () => void;
  handleSendMessage: () => void;
  handleNewChat: () => void;
  isAuthenticated?: boolean;
  setShowLoginModal?: (show: boolean) => void;
}

export default function AnalysisView({
  reportText, setReportText, reportPdf, setReportPdf, chatHistory, setChatHistory, chatInput, setChatInput,
  isAnalyzing, isChatLoading, error, handleAnalyzeSystem, handleSendMessage, handleNewChat, isAuthenticated, setShowLoginModal
}: AnalysisProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [historyRecords, setHistoryRecords] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isChatLoading]);

  useEffect(() => {
    if (showHistory && isAuthenticated) {
      const fetchHistory = async () => {
        setIsLoadingHistory(true);
        try {
          const userId = localStorage.getItem('neuromed_user_id');
          if (!userId) return;
          const res = await fetch(`http://127.0.0.1:5001/api/get_history/${userId}`);
          const data = await res.json();
          if (data.success) {
            setHistoryRecords(data.history);
          }
        } catch (e) {
          console.error("Failed to load history", e);
        } finally {
          setIsLoadingHistory(false);
        }
      };
      fetchHistory();
    }
  }, [showHistory, isAuthenticated]);

  const loadPastSession = (session: any) => {
    setReportText(session.report_text);
    setChatHistory(session.chat_history);
    setShowHistory(false);
  };

  const handleLoadDemo = () => {
    setReportText("HEMOGLOBIN: 10.5 g/dL (Low)\nGLUCOSE: 156 mg/dL (High)\nWBC: 12,500 /μL (High)\nPatient reports fatigue and excessive thirst.");
  };

  return (
    <motion.main
      className="relative w-full min-h-screen bg-[#050810] pt-32 pb-12 px-8 flex items-center justify-center"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,245,255,0.05)_0%,rgba(5,8,16,1)_70%)] pointer-events-none" />

      {/* Main Dashboard Container */}
      <div className="w-full max-w-6xl h-[70vh] glass-panel rounded-2xl overflow-hidden flex flex-col md:flex-row shadow-[0_0_50px_rgba(0,245,255,0.1)] relative z-10">

        {/* Left Column: Input Terminal */}
        <div className="flex-1 p-8 border-b md:border-b-0 md:border-r border-cyan-500/20 flex flex-col h-full bg-black/20">
          <div className="flex items-center gap-2 mb-6 text-cyan-500 font-display text-sm tracking-widest flex-shrink-0">
            <Terminal className="w-5 h-5" /> INPUT TERMINAL
          </div>
          <div className="flex-1 flex flex-col relative">
            <textarea
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              className="flex-1 w-full bg-black/40 border border-cyan-500/30 rounded-xl p-6 text-gray-300 focus:outline-none focus:border-cyan-500/80 focus:border-glow transition-all resize-none shadow-inner text-sm font-mono"
              placeholder="Paste medical report text here, or upload a PDF document..."
              disabled={isAnalyzing || !!reportPdf}
            />

            {/* PDF Upload Overlay */}
            {reportPdf && (
              <div className="absolute inset-0 bg-black/80 backdrop-blur-sm rounded-xl border border-cyan-500/50 flex flex-col items-center justify-center p-6 text-center">
                <FileText className="w-16 h-16 text-cyan-500 mb-4 drop-shadow-[0_0_15px_rgba(0,245,255,0.5)]" />
                <h3 className="text-cyan-100 font-display text-xl mb-2">{reportPdf.name}</h3>
                <p className="text-cyan-500/60 font-mono text-xs mb-6">{(reportPdf.size / 1024 / 1024).toFixed(2)} MB • PDF DOCUMENT</p>
                <button
                  onClick={() => setReportPdf(null)}
                  className="flex items-center gap-2 bg-red-500/10 text-red-400 border border-red-500/30 px-4 py-2 rounded-lg hover:bg-red-500/20 hover:border-red-500 transition-all font-mono text-xs"
                >
                  <X className="w-4 h-4" /> REMOVE FILE
                </button>
              </div>
            )}

            <div className="flex justify-between items-center mt-3">
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setReportPdf(e.target.files[0]);
                    setReportText(""); // Clear text if PDF is uploaded
                  }
                }}
                accept="application/pdf"
                className="hidden"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 text-xs text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 px-3 py-1.5 rounded border border-cyan-500/30 transition-colors uppercase tracking-widest"
                  disabled={isAnalyzing}
                >
                  <Upload className="w-3.5 h-3.5" /> UPLOAD PDF
                </button>
                <button
                  onClick={handleLoadDemo}
                  className="flex items-center gap-2 text-xs text-purple-400 hover:text-purple-300 bg-purple-500/10 px-3 py-1.5 rounded border border-purple-500/30 transition-colors uppercase tracking-widest"
                  disabled={isAnalyzing || !!reportPdf}
                >
                  <FileText className="w-3.5 h-3.5" /> LOAD SAMPLE
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleNewChat}
                  className="text-xs text-blue-400/80 hover:text-blue-300 uppercase tracking-widest transition-colors flex items-center gap-1.5 border border-blue-500/30 px-3 py-1.5 rounded-md hover:bg-blue-500/10"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> NEW CHAT
                </button>
                <button
                  onClick={() => setShowHistory(true)}
                  className="text-xs text-emerald-500/80 hover:text-emerald-400 uppercase tracking-widest transition-colors flex items-center gap-1.5 border border-emerald-500/30 px-3 py-1.5 rounded-md hover:bg-emerald-500/10"
                >
                  <History className="w-3.5 h-3.5" /> HISTORY
                </button>
              </div>
            </div>
          </div>
          <button
            onClick={handleAnalyzeSystem}
            disabled={isAnalyzing}
            className={`w-full mt-6 py-4 rounded-xl font-display font-bold tracking-wider flex-shrink-0 transition-all ${isAnalyzing
              ? "bg-cyan-500/20 border border-cyan-500/50 text-cyan-500 animate-pulse cursor-not-allowed"
              : "bg-cyan-500/10 border border-cyan-500 text-cyan-500 hover:bg-cyan-500 hover:text-black hover:border-glow"
              }`}
          >
            {isAnalyzing ? "ANALYZING BIOMARKERS..." : "ANALYZE SYSTEM"}
          </button>
        </div>

        {/* Right Column: AI Output */}
        <div className="flex-1 p-8 bg-cyan-950/20 flex flex-col h-full relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 blur-[100px] pointer-events-none rounded-full" />

          <div className="flex items-center gap-2 mb-6 text-pink-500 font-display text-sm tracking-widest flex-shrink-0">
            <Activity className="w-5 h-5" /> DR. NEUROMED AI
          </div>

          <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-2 custom-scrollbar relative z-10 pb-4">

            {!isAnalyzing && !error && chatHistory.length === 0 && (
              <div className="bg-cyan-900/20 border border-cyan-500/20 p-4 rounded-xl text-sm text-cyan-100/80 shadow-md">
                <span className="text-cyan-500 font-mono text-xs block mb-2 border-b border-cyan-500/20 pb-2">SYSTEM_READY &nbsp; // &nbsp; V_1.0.4</span>
                Awaiting medical report data for biomarker extraction...
              </div>
            )}

            {isAnalyzing && (
              <div className="flex flex-col items-center justify-center h-full gap-4 opacity-80">
                <Loader2 className="w-12 h-12 text-cyan-500 animate-spin drop-shadow-[0_0_15px_rgba(0,245,255,1)]" />
                <p className="text-cyan-500 font-mono text-sm uppercase tracking-widest text-glow animate-pulse">
                  Processing via Mistral 7B...
                </p>
              </div>
            )}

            {error && (
              <div className="bg-red-950/40 border border-red-500/50 p-4 rounded-xl text-sm text-red-200 shadow-md flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="text-red-400 font-mono text-xs block mb-1">FATAL_EXCEPTION</span>
                  {error}
                </div>
              </div>
            )}

            {chatHistory.length > 0 && chatHistory.map((msg, idx) => (
              <div key={idx} className={`max-w-[85%] p-5 rounded-2xl text-sm shadow-md ${msg.role === 'user'
                ? 'self-end bg-cyan-500/10 border border-cyan-500/20 text-cyan-100/90 rounded-br-none'
                : 'self-start bg-cyan-950/40 border border-cyan-500/20 text-gray-200 rounded-bl-none shadow-[0_0_30px_rgba(0,245,255,0.05)]'
                }`}>
                {msg.role === 'ai' ? (
                  <div className="prose prose-invert prose-cyan max-w-none text-sm font-sans 
                                  prose-headings:font-display prose-headings:text-cyan-500 prose-headings:uppercase prose-headings:tracking-widest
                                  prose-strong:text-cyan-400 prose-li:marker:text-cyan-500
                                  [&>p]:leading-relaxed">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="font-sans leading-relaxed">{msg.content}</p>
                )}
              </div>
            ))}

            {isChatLoading && (
              <div className="self-start bg-cyan-950/40 border border-cyan-500/20 p-4 rounded-2xl rounded-bl-none shadow-md flex items-center gap-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Pinned to Bottom */}
          {chatHistory.length > 0 && (
            <div className="mt-4 flex gap-3 relative z-10 pt-2 border-t border-cyan-500/10">
              <input
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 bg-black/50 border border-cyan-500/30 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500/80 transition-all font-sans placeholder-gray-600"
                placeholder="Ask Dr. NeuroMed a follow-up question..."
                disabled={isChatLoading || isAnalyzing}
              />
              <button
                onClick={handleSendMessage}
                disabled={isChatLoading || isAnalyzing || !chatInput.trim()}
                className="bg-cyan-500/10 border border-cyan-500 text-cyan-500 hover:bg-cyan-500 hover:text-black p-3 rounded-xl transition-all disabled:opacity-30 disabled:hover:bg-cyan-500/10 disabled:hover:text-cyan-500 flex items-center justify-center min-w-[50px] shadow-[0_0_15px_rgba(0,245,255,0.1)] hover:shadow-[0_0_20px_rgba(0,245,255,0.4)]"
              >
                {isChatLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* History Sidebar Overlay */}
      {showHistory && (
        <div className="absolute inset-0 bg-black/80 z-50 flex justify-end backdrop-blur-sm">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="w-full md:w-[400px] h-full glass-panel border-l border-emerald-500/30 bg-[#0A0F1A] shadow-[-20px_0_50px_rgba(0,0,0,0.5)] flex flex-col"
          >
            <div className="p-6 border-b border-emerald-500/20 flex justify-between items-center bg-black/40">
              <div className="flex items-center gap-3 text-emerald-400 font-display tracking-widest">
                <History className="w-5 h-5" />
                SECURE ARCHIVE
              </div>
              <button onClick={() => setShowHistory(false)} className="text-gray-500 hover:text-red-400 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto custom-scrollbar">
              {!isAuthenticated ? (
                <div className="text-center mt-20 flex flex-col items-center">
                  <Shield className="w-12 h-12 text-red-500/30 mb-4" />
                  <p className="text-red-400 font-display text-sm tracking-widest uppercase mb-2">Authentication Required</p>
                  <p className="text-gray-500 font-sans text-xs mb-6">You must be logged in to access and store patient history securely on the MongoDB server.</p>
                  <button
                    onClick={() => { setShowHistory(false); setShowLoginModal?.(true); }}
                    className="flex items-center gap-2 bg-cyan-500/20 text-cyan-400 border border-cyan-500 px-6 py-2 rounded-full font-mono text-xs uppercase tracking-widest hover:bg-cyan-500 hover:text-black transition-all"
                  >
                    <LogIn className="w-4 h-4" /> Login
                  </button>
                </div>
              ) : isLoadingHistory ? (
                <div className="flex justify-center mt-20">
                  <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
                </div>
              ) : historyRecords.length === 0 ? (
                <div className="text-center mt-20">
                  <Activity className="w-12 h-12 text-emerald-500/20 mx-auto mb-4 animate-pulse" />
                  <p className="text-emerald-500/60 font-mono text-xs uppercase tracking-widest">No Previous Records</p>
                  <p className="text-gray-500 font-sans text-sm mt-2">MongoDB database query returned 0 results.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {historyRecords.map((session, idx) => (
                    <div
                      key={session._id}
                      onClick={() => loadPastSession(session)}
                      className="bg-black/40 border border-emerald-500/20 rounded-xl p-4 cursor-pointer hover:border-emerald-500/50 hover:bg-emerald-950/20 transition-all group"
                    >
                      <div className="text-emerald-400 font-mono text-[10px] tracking-widest uppercase mb-2">
                        {new Date(session.timestamp).toLocaleString()}
                      </div>
                      <div className="text-gray-300 font-sans text-sm line-clamp-2 group-hover:text-emerald-100 transition-colors">
                        {session.chat_history[0]?.content || 'Empty Session'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </motion.main>
  );
}
