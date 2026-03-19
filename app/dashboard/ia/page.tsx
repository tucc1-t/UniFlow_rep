'use client';

import { useState } from 'react';
import { Bot, Send, Loader2 } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

export default function IAPage() {
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAsk = async () => {
    if (!prompt.trim()) return;
    
    setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      const res = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: prompt,
      });
      
      setResponse(res.text || 'Não consegui gerar uma resposta.');
    } catch (error) {
      console.error("Error asking AI:", error);
      setResponse('Ocorreu um erro ao consultar a IA. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50">
      <div className="max-w-4xl mx-auto">
        <header className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Bot className="w-8 h-8 text-purple-600" />
            IA Assistente
          </h1>
          <p className="text-gray-500 mt-2 text-lg">Tire dúvidas sobre suas matérias, peça resumos ou dicas de estudo.</p>
        </header>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px] flex flex-col">
          <div className="flex-1 p-6 overflow-y-auto">
            {response ? (
              <div className="prose prose-purple max-w-none">
                <div className="bg-purple-50 p-6 rounded-xl border border-purple-100 text-gray-800 whitespace-pre-wrap">
                  {response}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <Bot className="w-16 h-16 mb-4 opacity-20" />
                <p>Como posso ajudar nos seus estudos hoje?</p>
              </div>
            )}
          </div>
          
          <div className="p-4 border-t border-gray-100 bg-gray-50">
            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ex: Me explique o que é uma integral definida de forma simples..."
                className="w-full pl-4 pr-14 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none resize-none bg-white"
                rows={3}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAsk();
                  }
                }}
              />
              <button
                onClick={handleAsk}
                disabled={loading || !prompt.trim()}
                className="absolute right-3 bottom-3 p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
