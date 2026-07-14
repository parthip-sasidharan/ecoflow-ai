"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, X, Volume2, Bot, Loader2 } from "lucide-react";

export default function VoiceAssistant() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [transcript, setTranscript] = useState("");
  const [responseMsg, setResponseMsg] = useState("");
  
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  
  const [lang, setLang] = useState<'ml-IN' | 'en-US'>('ml-IN');

  useEffect(() => {
    // Re-initialize Web Speech API when language changes
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = lang; 
        
        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        
        recognition.onresult = (event: any) => {
          let finalTranscript = "";
          let interimTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }
          if (finalTranscript) {
            setTranscript(finalTranscript);
            handleSendVoice(finalTranscript);
          } else {
            setTranscript(interimTranscript);
          }
        };
        
        recognition.onerror = (e: any) => {
          console.error("Speech recognition error:", e.error);
          setIsListening(false);
          if (e.error === 'not-allowed') {
            setResponseMsg("Microphone permission denied. Please allow microphone access in your browser settings.");
          } else if (e.error === 'no-speech') {
            setResponseMsg("I couldn't hear anything. Please try again.");
          } else if (e.error === 'network') {
            setResponseMsg("Network error. Speech recognition requires an internet connection.");
          } else {
            setResponseMsg(`Microphone error: ${e.error}`);
          }
        };
        
        recognitionRef.current = recognition;
      }
      
      synthRef.current = window.speechSynthesis;
    }
  }, [lang]); // Re-run when lang changes

  // Return null if not on citizen page
  if (pathname !== '/citizen') {
    return null;
  }

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      if (synthRef.current?.speaking) {
        synthRef.current.cancel(); // Stop speaking if trying to talk
        setIsSpeaking(false);
      }
      setTranscript("");
      setResponseMsg("");
      recognitionRef.current?.start();
    }
  };

  const handleSendVoice = async (text: string) => {
    if (!text.trim()) return;
    setIsProcessing(true);
    
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: text }] })
      });

      const data = await response.json();
      if (data.reply) {
        setResponseMsg(data.reply);
        speakResponse(data.reply);
      }
    } catch (error) {
      console.error(error);
      setResponseMsg("Sorry, I could not process your request.");
    } finally {
      setIsProcessing(false);
    }
  };

  const speakResponse = (text: string) => {
    if (!synthRef.current) return;
    
    // Clean up citations for TTS (e.g., remove "(Source 1)")
    const cleanText = text.replace(/\(Source \d+\)/gi, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Attempt to select a voice based on current language
    const voices = synthRef.current.getVoices();
    if (lang === 'ml-IN') {
      const mlVoice = voices.find(v => v.lang.includes('ml'));
      if (mlVoice) utterance.voice = mlVoice;
    } else {
      const enVoice = voices.find(v => v.lang.includes('en'));
      if (enVoice) utterance.voice = enVoice;
    }
    
    utterance.rate = 0.9; // Slightly slower for clarity
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    synthRef.current.speak(utterance);
  };

  const closeAssistant = () => {
    if (recognitionRef.current) recognitionRef.current.stop();
    if (synthRef.current) synthRef.current.cancel();
    setIsOpen(false);
    setIsListening(false);
    setIsSpeaking(false);
  };

  return (
    <>
      {/* Floating Microphone Button (Placed above Chatbot button) */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-[112px] right-6 w-16 h-16 bg-blue-600 rounded-full shadow-2xl flex items-center justify-center text-white hover:bg-blue-700 transition-transform hover:scale-105 active:scale-95 z-40 ${isOpen ? 'hidden' : 'flex'}`}
        title="Voice Assistant"
      >
        <Mic size={28} />
      </button>

      {/* Glassmorphism Voice Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 right-6 w-96 h-[500px] bg-slate-900/90 backdrop-blur-xl rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden z-50 border border-slate-700/50 text-white"
          >
            {/* Header */}
            <div className="flex justify-between items-center p-6 pb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center text-blue-400">
                  <Bot size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-lg">EcoFlow Voice</h3>
                  <p className="text-xs text-blue-300">Live AI Assistant</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setLang(lang === 'ml-IN' ? 'en-US' : 'ml-IN')}
                  className="text-xs font-bold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-full transition-colors text-blue-300"
                >
                  {lang === 'ml-IN' ? 'മലയാളം' : 'English'}
                </button>
                <button onClick={closeAssistant} className="text-slate-400 hover:text-white transition-colors bg-slate-800 p-2 rounded-full">
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Conversation Area */}
            <div className="flex-grow p-6 flex flex-col justify-center items-center relative">
              {/* Animated Hologram / Waveform Indicator */}
              <div className="relative w-32 h-32 mb-8 flex items-center justify-center">
                {isListening && (
                  <>
                    <motion.div
                      animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0, 0.3] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 bg-blue-500 rounded-full"
                    />
                    <motion.div
                      animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.2, 0.5] }}
                      transition={{ duration: 1, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                      className="absolute inset-2 bg-indigo-500 rounded-full"
                    />
                  </>
                )}
                {isSpeaking && (
                  <motion.div
                    animate={{ scale: [1, 1.1, 1], borderRadius: ["50%", "40%", "50%"] }}
                    transition={{ duration: 0.5, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute inset-4 bg-emerald-500/30 blur-md"
                  />
                )}
                <div className={`w-20 h-20 rounded-full flex items-center justify-center z-10 shadow-inner transition-colors duration-500 ${isListening ? 'bg-blue-600' : isSpeaking ? 'bg-emerald-500' : 'bg-slate-800'}`}>
                  {isProcessing ? (
                    <Loader2 className="w-8 h-8 animate-spin text-white" />
                  ) : isSpeaking ? (
                    <Volume2 className="w-8 h-8 text-white" />
                  ) : isListening ? (
                    <Mic className="w-8 h-8 text-white animate-pulse" />
                  ) : (
                    <MicOff className="w-8 h-8 text-slate-400" />
                  )}
                </div>
              </div>

              {/* Transcription & Response */}
              <div className="w-full text-center space-y-4">
                <AnimatePresence mode="wait">
                  {transcript && !responseMsg && (
                    <motion.p
                      key="transcript"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="text-lg font-medium text-blue-200"
                    >
                      "{transcript}"
                    </motion.p>
                  )}
                  {responseMsg && (
                    <motion.p
                      key="response"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-base text-slate-200 leading-relaxed max-h-40 overflow-y-auto"
                    >
                      {responseMsg}
                    </motion.p>
                  )}
                  {!transcript && !responseMsg && !isListening && !isProcessing && (
                    <motion.p
                      key="idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-sm text-slate-400"
                    >
                      Tap the microphone to speak
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Controls */}
            <div className="p-6 pt-0 flex justify-center">
              <button
                onClick={toggleListen}
                disabled={isProcessing}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                  isListening 
                    ? 'bg-rose-500 hover:bg-rose-600 shadow-[0_0_20px_rgba(244,63,94,0.5)]' 
                    : isProcessing
                    ? 'bg-slate-700 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.4)]'
                }`}
              >
                {isListening ? <MicOff size={24} className="text-white" /> : <Mic size={24} className="text-white" />}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
