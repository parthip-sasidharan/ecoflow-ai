"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, X, Send, Bot, User, Loader2 } from "lucide-react";

type Message = {
  id: string;
  role: 'user' | 'ai';
  content: string;
};

export default function Chatbot() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [lang, setLang] = useState<'ml-IN' | 'en-US'>('ml-IN');
  const [messages, setMessages] = useState<Message[]>([
    { id: 'welcome-ml', role: 'ai', content: "ഹലോ! ഞാൻ ഇക്കോമിത്ര, നിങ്ങളുടെ എഐ മാലിന്യ സംസ്കരണ സഹായിയാണ്. ഇന്ന് ഞാൻ നിങ്ങളെ എങ്ങനെ സഹായിക്കണം?" }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Dynamic welcome message updates if conversation hasn't started yet
    if (messages.length === 1 && (messages[0].id === 'welcome' || messages[0].id === 'welcome-ml' || messages[0].id === 'welcome-en')) {
      if (lang === 'ml-IN') {
        setMessages([
          { id: 'welcome-ml', role: 'ai', content: "ഹലോ! ഞാൻ ഇക്കോമിത്ര, നിങ്ങളുടെ എഐ മാലിന്യ സംസ്കരണ സഹായിയാണ്. ഇന്ന് ഞാൻ നിങ്ങളെ എങ്ങനെ സഹായിക്കണം?" }
        ]);
      } else {
        setMessages([
          { id: 'welcome-en', role: 'ai', content: "Hello! I am EcoMitra, your AI waste management assistant. How can I help you today?" }
        ]);
      }
    }
  }, [lang]);

  useEffect(() => {
    const handleCloseChatbot = () => setIsOpen(false);
    window.addEventListener('close-chatbot', handleCloseChatbot);
    return () => window.removeEventListener('close-chatbot', handleCloseChatbot);
  }, []);

  const openChatbot = () => {
    setIsOpen(true);
    window.dispatchEvent(new Event('close-voice-assistant'));
  };

  if (pathname !== '/citizen') {
    return null;
  }

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { id: Date.now().toString(), role: 'user' as const, content: input.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const chatHistory = messages.map(m => ({ role: m.role, content: m.content })).concat({ role: 'user', content: userMessage.content });
      
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: chatHistory,
          language: lang
        })
      });

      const data = await response.json();
      
      if (data.reply) {
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'ai', content: data.reply }]);
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'ai', content: "Sorry, I am having trouble connecting right now." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={openChatbot}
        className={`fixed bottom-6 right-6 w-16 h-16 bg-emerald-600 rounded-full shadow-2xl flex items-center justify-center text-white hover:bg-emerald-700 transition-transform hover:scale-105 active:scale-95 z-40 ${isOpen ? 'hidden' : 'flex'}`}
      >
        <MessageSquare size={28} />
      </button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 right-6 w-96 h-[500px] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden z-50 border border-emerald-100"
          >
            {/* Header */}
            <div className="bg-emerald-600 text-white p-4 flex justify-between items-center shadow-md z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <Bot size={24} />
                </div>
                <div>
                  <h3 className="font-bold">EcoMitra AI</h3>
                  <p className="text-xs text-emerald-100">Citizen Assistant</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setLang(lang === 'ml-IN' ? 'en-US' : 'ml-IN')}
                  className="text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition-colors text-white border border-white/10"
                >
                  {lang === 'ml-IN' ? 'മലയാളം' : 'English'}
                </button>
                <button onClick={() => setIsOpen(false)} className="text-emerald-100 hover:text-white transition-colors">
                  <X size={24} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-grow p-4 overflow-y-auto bg-slate-50 flex flex-col gap-4">
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl ${msg.role === 'user' ? 'bg-emerald-600 text-white rounded-br-sm' : 'bg-white border border-slate-200 text-slate-700 shadow-sm rounded-bl-sm'}`}>
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 text-slate-700 p-3 rounded-2xl rounded-bl-sm shadow-sm flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                    <span className="text-xs text-slate-500">Typing...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Ask something..."
                className="flex-grow bg-slate-100 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <button 
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
                className="bg-emerald-600 text-white w-12 h-12 rounded-xl flex items-center justify-center hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                <Send size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
