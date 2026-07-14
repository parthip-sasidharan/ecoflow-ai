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
  const [lang, setLang] = useState<'ml-IN' | 'en-US'>('ml-IN');

  const synthRef = useRef<SpeechSynthesis | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  // Listen to close event from Chatbot
  useEffect(() => {
    const handleCloseVoice = () => {
      closeAssistant();
    };
    window.addEventListener('close-voice-assistant', handleCloseVoice);
    return () => window.removeEventListener('close-voice-assistant', handleCloseVoice);
  }, []);

  const startRecording = async () => {
    if (synthRef.current?.speaking) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
    
    setTranscript("");
    setResponseMsg("");
    setIsProcessing(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      } catch (e) {
        recorder = new MediaRecorder(stream);
      }

      const chunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        await handleSendAudio(audioBlob);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsListening(true);
    } catch (err: any) {
      console.error("Microphone access error:", err);
      setResponseMsg("Microphone permission denied or not accessible. Please check your browser settings.");
      setIsListening(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsListening(false);
    }
  };

  const toggleListen = () => {
    if (isListening) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleSendAudio = async (audioBlob: Blob) => {
    setIsProcessing(true);
    setTranscript("Transcribing audio...");

    try {
      // 1. Transcribe audio using backend API (which calls Groq Whisper)
      const formData = new FormData();
      formData.append('file', audioBlob, 'recording.webm');
      formData.append('language', lang);

      const transcribeResponse = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData
      });

      const transcribeData = await transcribeResponse.json();
      if (transcribeData.error) {
        throw new Error(transcribeData.error);
      }

      const text = transcribeData.text;
      if (!text || !text.trim()) {
        setTranscript("");
        setResponseMsg("I couldn't hear anything. Please try speaking again.");
        setIsProcessing(false);
        return;
      }

      setTranscript(`"${text}"`);

      // 2. Fetch Chat RAG response
      const chatResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: [{ role: 'user', content: text }],
          language: lang
        })
      });

      const chatData = await chatResponse.json();
      if (chatData.reply) {
        setResponseMsg(chatData.reply);
        speakResponse(chatData.reply);
      } else {
        setResponseMsg("Sorry, I could not process your request.");
      }
    } catch (error) {
      console.error(error);
      setResponseMsg("Sorry, I encountered an error processing your voice command.");
    } finally {
      setIsProcessing(false);
    }
  };

  const speakResponse = (text: string) => {
    if (!synthRef.current) return;
    
    // Clean up citations for TTS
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
    
    utterance.rate = 0.9;
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    synthRef.current.speak(utterance);
  };

  const openAssistant = () => {
    setIsOpen(true);
    // Auto-close chatbot
    window.dispatchEvent(new Event('close-chatbot'));
  };

  const closeAssistant = () => {
    stopRecording();
    if (synthRef.current) synthRef.current.cancel();
    setIsOpen(false);
    setIsListening(false);
    setIsSpeaking(false);
  };

  if (pathname !== '/citizen') {
    return null;
  }

  return (
    <>
      {/* Floating Microphone Button (Placed above Chatbot button) */}
      <button
        onClick={openAssistant}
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
                  className="text-xs font-bold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-full transition-colors text-blue-300 border border-slate-700/50"
                >
                  {lang === 'ml-IN' ? 'മലയാളം' : 'English'}
                </button>
                <button onClick={closeAssistant} className="text-slate-400 hover:text-white transition-colors bg-slate-800 p-2 rounded-full border border-slate-700/50">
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
                  {transcript && (
                    <motion.p
                      key="transcript"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="text-lg font-medium text-blue-200"
                    >
                      {transcript}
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
