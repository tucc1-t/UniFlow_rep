'use client';

import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, UploadCloud, MessageSquare, FileText, CheckSquare, Sparkles, Send, File, Download, Clock, AlertCircle, Calendar as CalendarIcon, Plus, Trash2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { GoogleGenAI } from '@google/genai';
import ReactMarkdown from 'react-markdown';

interface Exam {
  id: string;
  classId: string;
  title: string;
  date: string;
}

interface Task {
  id: string;
  classId: string;
  title: string;
  deadline: string;
  completed: boolean;
}

export default function DisciplinaHubPage() {
  const params = useParams();
  const classId = params?.id as string;
  const { user } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'chat' | 'materiais' | 'tarefas' | 'provas'>('chat');
  const [message, setMessage] = useState('');
  const [disciplina, setDisciplina] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Exams state
  const [exams, setExams] = useState<Exam[]>([]);
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamDate, setNewExamDate] = useState('');
  const [isAddingExam, setIsAddingExam] = useState(false);

  // Tasks state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDeadline, setNewTaskDeadline] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Materials state
  const [materials, setMaterials] = useState<{name: string, size: string, type: string}[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Chat state
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when chat updates
  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isChatLoading, activeTab]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;
    
    // Add user message
    setChatHistory(prev => [...prev, { role: 'user', text }]);
    setMessage('');
    setIsChatLoading(true);

    try {
      if (!chatRef.current) {
        const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
        chatRef.current = ai.chats.create({
          model: 'gemini-3.1-pro-preview',
          config: {
            systemInstruction: `Você é um tutor de IA especializado na disciplina ${disciplina?.name}. Ajude o aluno a entender conceitos, resolver dúvidas e gerar quizzes. Seja claro, didático e encorajador.`,
          }
        });
      }

      const response = await chatRef.current.sendMessage({ message: text });
      setChatHistory(prev => [...prev, { role: 'model', text: response.text }]);
    } catch (error) {
      console.error("Error sending message:", error);
      setChatHistory(prev => [...prev, { role: 'model', text: 'Desculpe, ocorreu um erro ao processar sua mensagem. Tente novamente.' }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const newMaterials = Array.from(files).map(file => ({
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
      type: file.type.includes('pdf') ? 'PDF' : file.type.includes('image') ? 'Imagem' : 'Documento'
    }));
    
    setMaterials([...materials, ...newMaterials]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  useEffect(() => {
    const fetchClass = async () => {
      if (!user || !classId) return;
      try {
        const { data, error } = await supabase
          .from('classes')
          .select('*')
          .eq('id', classId)
          .single();
          
        if (data) {
          setDisciplina({
            ...data,
            color: 'bg-blue-500' // Default color or generate based on ID
          });
        }
      } catch (error) {
        console.error("Error fetching class:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchClass();
  }, [user, classId]);

  // Load exams and tasks from localStorage
  useEffect(() => {
    if (!classId) return;
    const storedExams = localStorage.getItem('uniflow_exams');
    if (storedExams) {
      const allExams: Exam[] = JSON.parse(storedExams);
      setExams(allExams.filter(e => e.classId === classId));
    }

    const storedTasks = localStorage.getItem('uniflow_tasks');
    if (storedTasks) {
      const allTasks: Task[] = JSON.parse(storedTasks);
      setTasks(allTasks.filter(t => t.classId === classId));
    }
  }, [classId]);

  const handleAddExam = () => {
    if (!newExamTitle || !newExamDate) return;
    
    const newExam: Exam = {
      id: Math.random().toString(36).substring(2, 9),
      classId,
      title: newExamTitle,
      date: newExamDate
    };
    
    const updatedExams = [...exams, newExam];
    setExams(updatedExams);
    
    // Save to localStorage
    const storedExams = localStorage.getItem('uniflow_exams');
    const allExams: Exam[] = storedExams ? JSON.parse(storedExams) : [];
    localStorage.setItem('uniflow_exams', JSON.stringify([...allExams, newExam]));
    
    setNewExamTitle('');
    setNewExamDate('');
    setIsAddingExam(false);
  };

  const handleDeleteExam = (examId: string) => {
    const updatedExams = exams.filter(e => e.id !== examId);
    setExams(updatedExams);
    
    const storedExams = localStorage.getItem('uniflow_exams');
    if (storedExams) {
      const allExams: Exam[] = JSON.parse(storedExams);
      localStorage.setItem('uniflow_exams', JSON.stringify(allExams.filter(e => e.id !== examId)));
    }
  };

  const handleAddTask = () => {
    if (!newTaskTitle || !newTaskDeadline) return;
    
    const newTask: Task = {
      id: Math.random().toString(36).substring(2, 9),
      classId,
      title: newTaskTitle,
      deadline: newTaskDeadline,
      completed: false
    };
    
    const updatedTasks = [...tasks, newTask];
    setTasks(updatedTasks);
    
    const storedTasks = localStorage.getItem('uniflow_tasks');
    const allTasks: Task[] = storedTasks ? JSON.parse(storedTasks) : [];
    localStorage.setItem('uniflow_tasks', JSON.stringify([...allTasks, newTask]));
    
    setNewTaskTitle('');
    setNewTaskDeadline('');
    setIsAddingTask(false);
  };

  const handleToggleTask = (taskId: string) => {
    const updatedTasks = tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t);
    setTasks(updatedTasks);

    const storedTasks = localStorage.getItem('uniflow_tasks');
    if (storedTasks) {
      let allTasks: Task[] = JSON.parse(storedTasks);
      allTasks = allTasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t);
      localStorage.setItem('uniflow_tasks', JSON.stringify(allTasks));
    }
  };

  const handleDeleteTask = (taskId: string) => {
    const updatedTasks = tasks.filter(t => t.id !== taskId);
    setTasks(updatedTasks);
    
    const storedTasks = localStorage.getItem('uniflow_tasks');
    if (storedTasks) {
      const allTasks: Task[] = JSON.parse(storedTasks);
      localStorage.setItem('uniflow_tasks', JSON.stringify(allTasks.filter(t => t.id !== taskId)));
    }
  };

  if (loading) {
    return <div className="flex-1 flex items-center justify-center bg-gray-50/50"><div className="animate-spin w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full"></div></div>;
  }

  if (!disciplina) {
    return <div className="p-8 text-center">Disciplina não encontrada.</div>;
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/disciplinas" className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${disciplina.color}`}></span>
              <h1 className="text-xl font-bold text-gray-900">{disciplina.name}</h1>
            </div>
            <p className="text-sm text-gray-500 ml-5">{disciplina.code} • Hub de Estudos</p>
          </div>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button 
            onClick={() => setActiveTab('chat')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${activeTab === 'chat' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
          >
            <Sparkles className="w-4 h-4" /> IA Tutor
          </button>
          <button 
            onClick={() => setActiveTab('materiais')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${activeTab === 'materiais' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
          >
            <FileText className="w-4 h-4" /> Materiais
          </button>
          <button 
            onClick={() => setActiveTab('tarefas')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${activeTab === 'tarefas' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
          >
            <CheckSquare className="w-4 h-4" /> Tarefas
          </button>
          <button 
            onClick={() => setActiveTab('provas')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${activeTab === 'provas' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
          >
            <AlertCircle className="w-4 h-4" /> Provas
          </button>
        </div>
      </header>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden relative bg-gray-50/50">
        
        {/* TAB: CHAT IA (NotebookLM style) */}
        {activeTab === 'chat' && (
          <div className="h-full flex flex-col max-w-4xl mx-auto">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div className="bg-white border border-gray-200 p-4 rounded-2xl rounded-tl-none shadow-sm max-w-[80%]">
                  <p className="text-gray-800">Olá! Eu sou seu tutor de IA para <strong>{disciplina.name}</strong>.</p>
                  <p className="text-gray-800 mt-2">Como posso te ajudar hoje? Posso resumir um conceito, resolver uma dúvida ou gerar um quiz para você treinar.</p>
                  
                  {chatHistory.length === 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button 
                        onClick={() => handleSendMessage("Me explique um conceito importante desta disciplina")}
                        className="text-xs bg-purple-50 text-purple-700 border border-purple-100 px-3 py-1.5 rounded-full hover:bg-purple-100 transition-colors"
                      >
                        Me explique um conceito importante
                      </button>
                      <button 
                        onClick={() => handleSendMessage("Gere 5 questões para eu treinar")}
                        className="text-xs bg-purple-50 text-purple-700 border border-purple-100 px-3 py-1.5 rounded-full hover:bg-purple-100 transition-colors"
                      >
                        Gerar 5 questões para treinar
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {chatHistory.map((msg, idx) => (
                <div key={idx} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  {msg.role === 'model' ? (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                      <span className="text-purple-700 font-bold text-xs">
                        {user?.user_metadata?.full_name?.charAt(0) || user?.user_metadata?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                      </span>
                    </div>
                  )}
                  <div className={`p-4 rounded-2xl shadow-sm max-w-[80%] ${msg.role === 'user' ? 'bg-purple-600 text-white rounded-tr-none' : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'}`}>
                    {msg.role === 'model' ? (
                      <div className="markdown-body prose prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-gray-100 prose-pre:text-gray-800">
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    )}
                  </div>
                </div>
              ))}

              {isChatLoading && (
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <div className="bg-white border border-gray-200 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                    <Loader2 className="w-4 h-4 text-purple-500 animate-spin" />
                    <span className="text-sm text-gray-500">A IA está pensando...</span>
                  </div>
                </div>
              )}
              
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input */}
            <div className="p-4 bg-white border-t border-gray-200">
              <div className="relative flex items-center">
                <button className="absolute left-3 text-gray-400 hover:text-purple-600 transition-colors">
                  <FileText className="w-5 h-5" />
                </button>
                <input 
                  type="text" 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSendMessage(message);
                    }
                  }}
                  placeholder="Faça uma pergunta sobre os materiais da disciplina..."
                  className="w-full pl-11 pr-12 py-3.5 bg-gray-100 border-transparent focus:bg-white focus:border-purple-300 focus:ring-2 focus:ring-purple-200 rounded-xl transition-all outline-none"
                  disabled={isChatLoading}
                />
                <button 
                  onClick={() => handleSendMessage(message)}
                  disabled={!message.trim() || isChatLoading}
                  className="absolute right-3 bg-purple-600 text-white p-1.5 rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <p className="text-center text-xs text-gray-400 mt-2">A IA pode cometer erros. Verifique as informações importantes.</p>
            </div>
          </div>
        )}

        {/* TAB: MATERIAIS */}
        {activeTab === 'materiais' && (
          <div className="p-8 max-w-5xl mx-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Materiais da Disciplina</h2>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
                multiple 
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-purple-50 text-purple-700 rounded-lg font-medium hover:bg-purple-100 transition-colors flex items-center gap-2"
              >
                <UploadCloud className="w-4 h-4" /> Enviar Arquivo
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {materials.length === 0 ? (
                <div className="col-span-full flex flex-col items-center justify-center p-12 bg-white border border-dashed border-gray-300 rounded-xl text-gray-500">
                  <FileText className="w-12 h-12 text-gray-300 mb-4" />
                  <p className="font-medium text-gray-900">Nenhum material enviado</p>
                  <p className="text-sm mt-1">Clique em &quot;Enviar Arquivo&quot; para adicionar materiais da disciplina.</p>
                </div>
              ) : (
                materials.map((material, idx) => (
                  <div key={idx} className="bg-white p-4 rounded-xl border border-gray-200 hover:border-purple-300 transition-colors group flex flex-col">
                    <div className="flex items-start justify-between mb-3">
                      <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                        <File className="w-6 h-6" />
                      </div>
                      <button className="text-gray-400 hover:text-purple-600 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="font-medium text-gray-900 line-clamp-2 mb-1">{material.name}</h3>
                    <div className="mt-auto flex items-center justify-between text-xs text-gray-500">
                      <span>{material.type}</span>
                      <span>{material.size}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB: TAREFAS */}
        {activeTab === 'tarefas' && (
          <div className="p-8 max-w-3xl mx-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Tarefas e Entregas</h2>
              {!isAddingTask && (
                <button 
                  onClick={() => setIsAddingTask(true)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center gap-2 text-sm shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Nova Tarefa
                </button>
              )}
            </div>
            
            {isAddingTask && (
              <div className="bg-purple-50 p-5 rounded-xl border border-purple-100 mb-6 animate-in fade-in slide-in-from-top-2">
                <h3 className="font-medium text-purple-900 mb-4">Adicionar Nova Tarefa</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-purple-900/70 mb-1">Título da Tarefa</label>
                    <input 
                      type="text" 
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="Ex: Lista 01, Trabalho Final..."
                      className="w-full px-3 py-2 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-purple-900/70 mb-1">Prazo (Data)</label>
                    <input 
                      type="date" 
                      value={newTaskDeadline}
                      onChange={(e) => setNewTaskDeadline(e.target.value)}
                      className="w-full px-3 py-2 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button 
                    onClick={() => setIsAddingTask(false)}
                    className="px-4 py-2 text-purple-700 hover:bg-purple-100 rounded-lg font-medium transition-colors text-sm"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={handleAddTask}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors text-sm"
                  >
                    Salvar Tarefa
                  </button>
                </div>
              </div>
            )}

            {tasks.length === 0 && !isAddingTask ? (
              <div className="flex flex-col items-center justify-center p-12 bg-white border border-dashed border-gray-300 rounded-xl text-gray-500">
                <CheckSquare className="w-12 h-12 text-gray-300 mb-4" />
                <p className="font-medium text-gray-900">Nenhuma tarefa pendente</p>
                <p className="text-sm mt-1">Adicione tarefas para se manter organizado.</p>
                <button 
                  onClick={() => setIsAddingTask(true)}
                  className="mt-6 px-4 py-2 bg-purple-50 text-purple-700 rounded-lg font-medium hover:bg-purple-100 transition-colors flex items-center gap-2 text-sm"
                >
                  <Plus className="w-4 h-4" /> Adicionar nova tarefa
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map(task => (
                  <div key={task.id} className={`flex items-start justify-between p-4 bg-white border border-gray-200 rounded-xl transition-colors ${task.completed ? 'opacity-60' : 'hover:border-purple-300'}`}>
                    <label className="flex items-start gap-3 cursor-pointer flex-1">
                      <input 
                        type="checkbox" 
                        checked={task.completed}
                        onChange={() => handleToggleTask(task.id)}
                        className="mt-1 w-5 h-5 rounded border-gray-300 text-purple-600 focus:ring-purple-500" 
                      />
                      <div>
                        <p className={`font-medium text-gray-900 ${task.completed ? 'line-through' : ''}`}>{task.title}</p>
                        <p className={`text-sm mt-1 flex items-center gap-1 ${task.completed ? 'text-gray-500' : 'text-red-500'}`}>
                          <Clock className="w-3 h-3" /> {task.completed ? 'Concluído' : `Prazo: ${new Date(task.deadline + 'T12:00:00').toLocaleDateString('pt-BR')}`}
                        </p>
                      </div>
                    </label>
                    <button 
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: PROVAS */}
        {activeTab === 'provas' && (
          <div className="p-8 max-w-3xl mx-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Provas e Avaliações</h2>
              {!isAddingExam && (
                <button 
                  onClick={() => setIsAddingExam(true)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center gap-2 text-sm shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Nova Prova
                </button>
              )}
            </div>
            
            {isAddingExam && (
              <div className="bg-purple-50 p-5 rounded-xl border border-purple-100 mb-6 animate-in fade-in slide-in-from-top-2">
                <h3 className="font-medium text-purple-900 mb-4">Adicionar Nova Prova</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-purple-900/70 mb-1">Nome da Avaliação</label>
                    <input 
                      type="text" 
                      value={newExamTitle}
                      onChange={(e) => setNewExamTitle(e.target.value)}
                      placeholder="Ex: P1, Prova Intermediária..."
                      className="w-full px-3 py-2 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-purple-900/70 mb-1">Data da Prova</label>
                    <input 
                      type="date" 
                      value={newExamDate}
                      onChange={(e) => setNewExamDate(e.target.value)}
                      className="w-full px-3 py-2 border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button 
                    onClick={() => setIsAddingExam(false)}
                    className="px-4 py-2 text-purple-700 font-medium hover:bg-purple-100 rounded-lg transition-colors text-sm"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={handleAddExam}
                    disabled={!newExamTitle || !newExamDate}
                    className="px-4 py-2 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors text-sm disabled:opacity-50"
                  >
                    Salvar Prova
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {exams.length > 0 ? (
                exams.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map(exam => {
                  const examDate = new Date(exam.date + 'T12:00:00'); // Fix timezone offset issues
                  const isPast = examDate < new Date(new Date().setHours(0,0,0,0));
                  
                  return (
                    <div key={exam.id} className={`flex items-center justify-between p-4 bg-white border ${isPast ? 'border-gray-200 opacity-60' : 'border-red-200'} rounded-xl hover:shadow-sm transition-all`}>
                      <div className="flex items-start gap-4">
                        <div className={`p-3 rounded-lg ${isPast ? 'bg-gray-100 text-gray-500' : 'bg-red-50 text-red-500'}`}>
                          <AlertCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <p className={`font-bold ${isPast ? 'text-gray-700 line-through' : 'text-gray-900'}`}>{exam.title}</p>
                          <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                            <CalendarIcon className="w-3 h-3" /> 
                            {examDate.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteExam(exam.id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Excluir prova"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 bg-white rounded-xl border border-gray-200 border-dashed">
                  <AlertCircle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">Nenhuma prova cadastrada</p>
                  <p className="text-sm text-gray-400 mt-1">Adicione suas provas para receber alertas no calendário.</p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
