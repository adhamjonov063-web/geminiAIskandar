/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Image as ImageIcon, 
  Video, 
  FileText, 
  Download, 
  Trash2, 
  Plus,
  Bot,
  User,
  Loader2,
  Paperclip,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { cn } from './lib/utils';
import { Message, generateAIResponse } from './services/aiService';

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [attachments, setAttachments] = useState<{ name: string, data: string, mimeType: string }[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const data = ev.target?.result as string;
        setAttachments(prev => [...prev, { name: file.name, data, mimeType: file.type }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() && attachments.length === 0) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      type: 'text',
      timestamp: Date.now(),
      attachments: attachments.map(a => a.name)
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    const currentAttachments = [...attachments];
    
    setInput('');
    setAttachments([]);
    setIsLoading(true);

    try {
      const result = await generateAIResponse(
        currentInput, 
        messages.slice(-5), 
        currentAttachments.map(a => ({ data: a.data, mimeType: a.mimeType }))
      );

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: result.text,
        type: 'text',
        timestamp: Date.now(),
        imageUrl: result.imageUrl
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error(error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: "Kechirasiz, xatolik yuz berdi. Iltimos qaytadan urinib ko'ring.",
        type: 'text',
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const exportChat = () => {
    const content = messages.map(m => `[${m.role.toUpperCase()}] (${new Date(m.timestamp).toLocaleString()}): ${m.content}`).join('\n\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-export-${Date.now()}.txt`;
    a.click();
  };

  const clearChat = () => {
    if (confirm("Haqiqatan ham barcha xabarlarni o'chirib tashlamoqchimisiz?")) {
      setMessages([]);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#050505] text-gray-100 font-sans">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-[#0a0a0a]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20">
            <Bot className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Gemini Ultra AI</h1>
            <p className="text-xs text-gray-400">O'zbek tilidagi universal yordamchi</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={exportChat}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-gray-400 hover:text-white"
            title="Eksport qilish"
          >
            <Download size={20} />
          </button>
          <button 
            onClick={clearChat}
            className="p-2 hover:bg-red-900/20 rounded-lg transition-colors text-gray-400 hover:text-red-400"
            title="Tozalash"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-8 space-y-8 scroll-smooth"
      >
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-6 max-w-2xl mx-auto opacity-0 animate-in fade-in duration-1000 fill-mode-forwards">
             <div className="grid grid-cols-2 gap-4 w-full">
                {[
                  { icon: ImageIcon, text: "Rasm yaratish", color: "text-blue-400" },
                  { icon: Video, text: "Video tahlili", color: "text-purple-400" },
                  { icon: FileText, text: "Matnlar yozish", color: "text-green-400" },
                  { icon: Plus, text: "Fayl yuklash", color: "text-orange-400" },
                ].map((item, i) => (
                  <div key={i} className="p-6 bg-gray-900/50 border border-gray-800 rounded-2xl hover:border-gray-700 transition-all cursor-default group">
                    <item.icon className={cn("mb-3", item.color)} size={28} />
                    <h3 className="font-medium text-gray-200">{item.text}</h3>
                  </div>
                ))}
             </div>
             <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-100 to-gray-400 py-2">
               Xush kelibsiz! Qanday yordam bera olaman?
             </h2>
          </div>
        )}

        <AnimatePresence>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex gap-4 max-w-4xl mx-auto",
                message.role === 'user' ? "flex-row-reverse" : "flex-row"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-1",
                message.role === 'user' ? "bg-blue-600" : "bg-gray-800 border border-gray-700"
              )}>
                {message.role === 'user' ? <User size={18} /> : <Bot size={18} />}
              </div>
              <div className={cn(
                "flex flex-col space-y-2 max-w-[85%]",
                message.role === 'user' ? "items-end" : "items-start"
              )}>
                <div className={cn(
                  "px-4 py-3 rounded-2xl text-[15px] leading-relaxed shadow-sm",
                  message.role === 'user' 
                    ? "bg-blue-600 text-white rounded-tr-none" 
                    : "bg-gray-900 border border-gray-800 text-gray-200 rounded-tl-none"
                )}>
                  <div className="prose prose-invert max-w-none">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                  {message.imageUrl && (
                    <div className="mt-3 space-y-2">
                      <div className="rounded-xl overflow-hidden border border-gray-800">
                        <img 
                          src={message.imageUrl} 
                          alt="AI Generated" 
                          className="w-full h-auto object-contain bg-black"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <button 
                        onClick={() => {
                          const a = document.createElement('a');
                          a.href = message.imageUrl!;
                          a.download = `ai-image-${Date.now()}.png`;
                          a.click();
                        }}
                        className="flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                      >
                        <Download size={14} />
                        Rasmni yuklab olish
                      </button>
                    </div>
                  )}
                  {message.content.includes("[Video Generation Started]") && (
                    <div className="mt-3 p-4 bg-gray-800/50 border border-dashed border-gray-700 rounded-xl flex flex-col items-center gap-3 text-center">
                      <Video size={32} className="text-purple-500 animate-pulse" />
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Video tayyorlanmoqda...</p>
                        <p className="text-[10px] text-gray-400">Bu jarayon 2-3 daqiqa vaqt olishi mumkin.</p>
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-gray-500 uppercase tracking-widest px-1">
                  {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {isLoading && (
          <div className="flex gap-4 max-w-4xl mx-auto">
            <div className="w-8 h-8 rounded-lg bg-gray-800 border border-gray-700 flex items-center justify-center animate-pulse">
              <Bot size={18} className="text-gray-400" />
            </div>
            <div className="bg-gray-900 border border-gray-800 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-2">
              <Loader2 className="animate-spin text-blue-500" size={18} />
              <span className="text-sm text-gray-400">O'ylamoqdaman...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <footer className="p-4 md:p-6 bg-[#0a0a0a] border-t border-gray-800">
        <div className="max-w-4xl mx-auto">
          {/* Attachments Preview */}
          <AnimatePresence>
            {attachments.length > 0 && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="flex flex-wrap gap-2 mb-4"
              >
                {attachments.map((file, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-gray-800 border border-gray-700 px-3 py-1.5 rounded-full text-xs text-gray-300">
                    {file.mimeType.startsWith('image/') ? <ImageIcon size={14} /> : <Paperclip size={14} />}
                    <span className="max-w-[120px] truncate">{file.name}</span>
                    <button onClick={() => removeAttachment(idx)} className="hover:text-red-400">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <form 
            onSubmit={handleSendMessage}
            className="relative flex items-end gap-2 bg-gray-900 border border-gray-800 rounded-2xl p-2 focus-within:border-gray-700 transition-all shadow-2xl"
          >
            <input 
              type="file" 
              multiple
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
            />
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-3 text-gray-400 hover:text-blue-400 hover:bg-gray-800 rounded-xl transition-all"
            >
              <Paperclip size={22} />
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Savol bering yoki rasm yarating..."
              className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 px-2 text-[15px] max-h-40 min-h-[46px] outline-none"
              rows={1}
            />
            <button 
              type="submit"
              disabled={isLoading || (!input.trim() && attachments.length === 0)}
              className={cn(
                "p-3 rounded-xl transition-all",
                isLoading || (!input.trim() && attachments.length === 0)
                  ? "bg-gray-800 text-gray-600 scale-95"
                  : "bg-blue-600 text-white hover:bg-blue-500 scale-100 shadow-lg shadow-blue-900/40"
              )}
            >
              <Send size={22} />
            </button>
          </form>
          <p className="text-center text-[10px] text-gray-600 mt-3 uppercase tracking-widest">
            Gemini Flash 3.0 orqali ishlaydi
          </p>
        </div>
      </footer>
    </div>
  );
}
