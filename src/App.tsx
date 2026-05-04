/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Image as ImageIcon, 
  ArrowLeft, 
  Copy, 
  Check, 
  X
} from 'lucide-react';
import { analyzeImage } from './services/geminiService';

// --- Types ---
type Screen = 'splash' | 'home' | 'preview' | 'analyzing' | 'result';

interface PromptHistory {
  id: string;
  image: string;
  prompt: string;
  timestamp: number;
}

// --- Custom Hand-Drawn Icons (SVG) ---
const LogoIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M17 2l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7 12h10" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="14" cy="18" r="1" fill="currentColor" />
    <path d="M2 10C4 8 4 4 10 2" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
  </svg>
);

const QuillIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <motion.path 
      d="M80 20C60 20 40 40 30 60C25 70 22 80 20 90L30 85C40 82 50 78 60 70C80 50 85 30 80 20Z" 
      stroke="#2E7D32" 
      strokeWidth="2" 
      strokeLinecap="round"
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
    />
    <path d="M30 60L40 70" stroke="#2E7D32" strokeWidth="1.5" />
    <path d="M40 50L50 60" stroke="#2E7D32" strokeWidth="1.5" />
  </svg>
);

const LeafDecoration = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M50 80C50 80 20 60 20 30C20 15 35 15 50 30C65 15 80 15 80 30C80 60 50 80 50 80Z" fill="currentColor" opacity="0.1" />
  </svg>
);

// --- Components ---

const Toast = ({ message, onComplete }: { message: string, onComplete: () => void }) => (
  <motion.div
    initial={{ y: 50, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    exit={{ y: 20, opacity: 0, scale: 0.95 }}
    onAnimationComplete={() => setTimeout(onComplete, 2000)}
    className="fixed bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-almost-black text-white px-6 py-3 rounded-full shadow-lg z-50"
  >
    <div className="text-secondary-green">
      <Check size={18} />
    </div>
    <span className="font-sans text-sm font-medium">{message}</span>
  </motion.div>
);

// --- Root App ---

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState<string>('');
  const [history, setHistory] = useState<PromptHistory[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load history
  useEffect(() => {
    const saved = localStorage.getItem('getprompt_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  const saveToHistory = (item: PromptHistory) => {
    const newHistory = [item, ...history].slice(0, 20);
    setHistory(newHistory);
    localStorage.setItem('getprompt_history', JSON.stringify(newHistory));
  };

  // Splash timeout
  useEffect(() => {
    if (screen === 'splash') {
      const timer = setTimeout(() => setScreen('home'), 2000);
      return () => clearTimeout(timer);
    }
  }, [screen]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      setSelectedImage(ev.target?.result as string);
      setScreen('preview');
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!selectedImage) return;
    setScreen('analyzing');
    
    try {
      // Small simulated delay for organic feel as requested
      await new Promise(r => setTimeout(r, 1500));
      const prompt = await analyzeImage(selectedImage, 'image/jpeg');
      setCurrentPrompt(prompt);
      
      const newEntry: PromptHistory = {
        id: Math.random().toString(36).substr(2, 9),
        image: selectedImage,
        prompt,
        timestamp: Date.now()
      };
      saveToHistory(newEntry);
      
      setScreen('result');
    } catch (error) {
      console.error(error);
      setScreen('home');
      setToast("Analysis failed. Try again.");
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(currentPrompt);
    setToast("Prompt copied!");
  };

  // --- Render Screens ---

  const renderSplash = () => (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 flex flex-col items-center justify-center bg-white z-[120]"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="w-32 h-32 md:w-48 md:h-48 irregular-card overflow-hidden border-4 border-primary-green/10 shadow-lg"
      >
        <img 
          src="https://cdn.phototourl.com/free/2026-05-04-f0409bfe-242f-4429-9d92-7d9dcd2ae35d.jpg" 
          alt="GetPrompt Logo" 
          className="w-full h-full object-cover"
        />
      </motion.div>
      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-6 font-heading italic text-primary-green text-lg md:text-2xl"
      >
        handcrafted for detail
      </motion.p>
    </motion.div>
  );

  const renderHome = () => (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col px-6 md:px-12 pt-12 md:pt-20 pb-24 bg-white"
    >
      <header className="flex justify-between items-end mb-12 md:mb-16">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 md:w-16 md:h-16 irregular-thumb overflow-hidden border-2 border-primary-green/20 shadow-sm flex-shrink-0">
            <img 
              src="https://cdn.phototourl.com/free/2026-05-04-f0409bfe-242f-4429-9d92-7d9dcd2ae35d.jpg" 
              alt="Logo" 
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h1 className="font-heading text-4xl md:text-6xl leading-none text-primary-green font-semibold tracking-tight italic">GetPrompt</h1>
            <p className="text-xs md:text-sm text-almost-black/50 uppercase tracking-widest mt-3 font-medium">Every detail, captured.</p>
          </div>
        </div>
        <div className="hidden md:block font-heading italic text-primary-green opacity-60 text-lg pb-2">
          handcrafted for detail
        </div>
      </header>

      <main className="flex flex-col gap-12 md:gap-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-start">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <motion.div
              whileTap={{ scale: 0.98 }}
              onClick={() => fileInputRef.current?.click()}
              className="w-full aspect-[4/3] bg-subtle-gray dashed-border flex flex-col items-center justify-center cursor-pointer relative overflow-hidden transform -rotate-[0.5deg]"
            >
              <div className="w-20 h-20 mb-6 opacity-40 text-primary-green">
                <ImageIcon size={80} strokeWidth={1} />
              </div>
              <span className="font-sans font-medium text-primary-green text-xl md:text-2xl">Tap to choose an image</span>
              <p className="text-sm text-gray-400 mt-2">JPG, PNG or HEIC up to 10MB</p>
            </motion.div>

            <div className="flex">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 bg-primary-green text-white py-5 rounded-xl font-semibold btn-spring shadow-lg flex items-center justify-center gap-3"
              >
                <ImageIcon size={24} />
                Open Gallery
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 h-full flex flex-col">
            {history.length > 0 ? (
              <section className="h-full">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-6 px-2">Recent Discoveries</h3>
                <div className="grid grid-cols-2 xs:grid-cols-3 lg:grid-cols-2 gap-6 overflow-y-auto max-h-[500px] pr-2 hide-scrollbar">
                  {history.map((item) => (
                    <motion.div
                      key={item.id}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setSelectedImage(item.image);
                        setCurrentPrompt(item.prompt);
                        setScreen('result');
                      }}
                      className="flex flex-col gap-2 cursor-pointer group"
                    >
                      <div className="aspect-square bg-gray-200 irregular-thumb overflow-hidden border-4 border-white shadow-sm transition-shadow group-hover:shadow-md">
                        <img src={item.image} alt="Thumbnail" className="w-full h-full object-cover" />
                      </div>
                      <p className="text-[10px] font-mono text-almost-black/60 truncate px-1">
                        {item.prompt}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </section>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-subtle-gray/30 rounded-[32px] border border-dashed border-gray-200">
                <div className="text-gray-300 mb-4 italic font-heading">Empty canvas...</div>
                <p className="text-sm text-gray-400">Your prompt history will appear here once you start exploring.</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileSelect} 
        accept="image/*" 
        className="hidden" 
      />
    </motion.div>
  );

  const renderPreview = () => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed inset-0 bg-almost-black/95 backdrop-blur-sm z-[115] flex flex-col items-center justify-center p-4 md:p-8"
    >
      <div className="relative w-full max-w-4xl flex flex-col md:flex-row gap-8 items-center bg-white rounded-[32px] overflow-hidden shadow-2xl p-8 md:p-12">
        <button 
          onClick={() => setScreen('home')}
          className="absolute top-6 right-6 w-12 h-12 bg-subtle-gray rounded-full flex items-center justify-center text-almost-black/40 hover:text-almost-black hover:bg-gray-200 transition-all z-10"
        >
          <X size={24} />
        </button>

        <div className="flex-1 w-full flex items-center justify-center">
          <img 
            src={selectedImage!} 
            alt="Preview" 
            className="max-w-full max-h-[50vh] md:max-h-[60vh] rounded-2xl border-8 border-white shadow-xl object-contain" 
          />
        </div>

        <div className="w-full md:w-80 flex flex-col gap-6">
          <div className="text-center md:text-left">
            <h3 className="font-heading text-3xl text-primary-green mb-3">Analyze this?</h3>
            <p className="text-almost-black/60">We'll scan for every subtle detail, texture, and mood.</p>
          </div>
          
          <div className="flex flex-col gap-4">
            <button 
              onClick={handleAnalyze}
              className="w-full py-5 bg-primary-green text-white rounded-2xl font-bold text-xl shadow-lg btn-spring"
            >
              Extract Prompt
            </button>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-4 text-almost-black/50 font-medium btn-spring hover:text-primary-green"
            >
              Retake Photo
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );

  const renderAnalyzing = () => (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-white z-[120] flex flex-col items-center justify-center p-8 md:p-20"
    >
      <div className="absolute inset-0 opacity-5 blur-md pointer-events-none">
        <img src={selectedImage!} alt="Background" className="w-full h-full object-cover" />
      </div>

      <div className="relative z-10 flex flex-col items-center max-w-sm w-full">
        <QuillIcon className="w-40 h-40 md:w-56 md:h-56 mb-8" />
        <h2 className="font-heading text-3xl md:text-4xl text-primary-green italic text-center">Sniffing the pixels...</h2>
        <p className="font-sans text-almost-black/60 mt-4 text-lg">Extracting every detail</p>
        
        <div className="w-full h-1.5 px-1 bg-subtle-gray rounded-full mt-16 overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: "100%" }}
            transition={{ duration: 3, ease: "easeInOut" }}
            className="h-full watercolor-texture rounded-full"
          />
        </div>
      </div>
    </motion.div>
  );

  const renderResult = () => (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="min-h-screen bg-white fixed inset-0 z-40 overflow-y-auto"
    >
      <div className="max-w-4xl mx-auto px-6 pt-12 md:pt-20 pb-24 h-full flex flex-col">
        <header className="flex items-center justify-between mb-12">
          <button 
            onClick={() => setScreen('home')}
            className="w-12 h-12 border-2 border-secondary-green rounded-xl flex items-center justify-center text-primary-green btn-spring shadow-sm"
          >
            <ArrowLeft size={22} />
          </button>
          
          <div className="w-16 h-16 md:w-24 md:h-24 irregular-thumb flex-shrink-0 overflow-hidden border-4 border-white shadow-lg">
            <img src={selectedImage!} alt="Thumbnail" className="w-full h-full object-cover" />
          </div>
        </header>

        <main className="relative flex flex-col gap-8 md:gap-12 max-w-2xl mx-auto w-full">
          <div className="bg-white irregular-card shadow-xl p-8 md:p-12 border border-subtle-gray min-h-[300px] flex flex-col relative overflow-hidden">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-accent-green rounded-full flex items-center justify-center shadow-inner">
                <Check className="text-white" size={24} />
              </div>
              <h2 className="font-heading text-2xl md:text-3xl font-medium">Extracted Prompt</h2>
            </div>
            
            <div className="font-mono text-sm md:text-base leading-relaxed text-gray-700 bg-[#F9FBF9] p-6 md:p-8 rounded-2xl flex-grow relative overflow-hidden border border-green-50/50">
              {currentPrompt}
              <div className="absolute bottom-4 right-4 opacity-5 pointer-events-none">
                <LogoIcon className="w-24 h-24" />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6 items-center">
            <button 
              onClick={copyToClipboard}
              className="w-full max-w-sm py-5 bg-primary-green text-white rounded-2xl font-bold text-lg btn-spring shadow-lg shadow-primary-green/20 flex items-center justify-center gap-3"
            >
              <Copy size={24} />
              Copy Prompt
            </button>
            
            <button 
              onClick={() => {
                setSelectedImage(null);
                setScreen('home');
              }}
              className="py-3 text-primary-green/60 text-sm font-medium btn-spring hover:text-primary-green"
            >
              Analyze another image
            </button>
          </div>
        </main>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-white relative overflow-x-hidden selection:bg-accent-green/30">
      <div className="fixed inset-x-0 top-0 h-2 md:h-4 bg-primary-green z-[110]" />
      
      <div className="max-w-6xl mx-auto min-h-screen flex flex-col">
        <AnimatePresence mode="wait">
          {screen === 'splash' && renderSplash()}
          {screen === 'home' && renderHome()}
          {screen === 'preview' && renderPreview()}
          {screen === 'analyzing' && renderAnalyzing()}
          {screen === 'result' && renderResult()}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {toast && (
          <Toast 
            message={toast} 
            onComplete={() => setToast(null)} 
          />
        )}
      </AnimatePresence>
      
      {/* Decorative dot background pattern */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-[-1]" 
        style={{ backgroundImage: 'radial-gradient(#2E7D32 0.5px, transparent 0.5px)', backgroundSize: '24px 24px' }}>
      </div>
    </div>
  );
}
