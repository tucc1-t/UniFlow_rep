'use client';

import { useState, useRef, useEffect } from 'react';
import { UploadCloud, FileText, Calendar as CalendarIcon, CheckCircle2, Loader2, ArrowRight, Clock, MapPin, BookOpen, LogIn, AlertCircle, CheckSquare } from 'lucide-react';
import { GoogleGenAI, Type } from '@google/genai';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/components/AuthProvider';
import { supabase } from '@/lib/supabase';
import { differenceInDays, parseISO, startOfDay } from 'date-fns';

type Step = 'upload' | 'analyzing' | 'review' | 'success';

interface ExtractedClass {
  id: string;
  name: string;
  day: string;
  time: string;
  room: string;
}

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

interface ClassData {
  id: string;
  name: string;
  color: string;
}

export default function DashboardPage() {
  const { user, loading: authLoading, signInWithGoogle } = useAuth();
  const [step, setStep] = useState<Step>('upload');
  const [endDate, setEndDate] = useState('');
  const [extractedClasses, setExtractedClasses] = useState<ExtractedClass[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dashboard Data
  const [classesMap, setClassesMap] = useState<Record<string, ClassData>>({});
  const [upcomingExams, setUpcomingExams] = useState<(Exam & { daysLeft: number })[]>([]);
  const [pendingTasks, setPendingTasks] = useState<Task[]>([]);

  useEffect(() => {
    const checkExistingClasses = async () => {
      if (user) {
        try {
          const { data, error } = await supabase
            .from('classes')
            .select('*')
            .eq('user_id', user.id);
            
          if (data && data.length > 0) {
            const classMap: Record<string, ClassData> = {};
            const colors = ['bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-orange-500', 'bg-green-500'];
            data.forEach((c: any, index: number) => {
              classMap[c.id] = {
                id: c.id,
                name: c.name,
                color: colors[index % colors.length]
              };
            });
            setClassesMap(classMap);
            setStep('success');
            loadDashboardData();
          }
        } catch (error) {
          console.error("Error fetching classes:", error);
        }
      }
    };
    checkExistingClasses();
  }, [user]);

  const loadDashboardData = () => {
    const today = startOfDay(new Date());
    
    // Load Exams
    const storedExams = localStorage.getItem('uniflow_exams');
    if (storedExams) {
      const allExams: Exam[] = JSON.parse(storedExams);
      const upcoming = allExams.map(exam => {
        const examDate = startOfDay(parseISO(exam.date));
        const daysLeft = differenceInDays(examDate, today);
        return { ...exam, daysLeft };
      }).filter(exam => exam.daysLeft >= 0 && exam.daysLeft <= 7)
        .sort((a, b) => a.daysLeft - b.daysLeft);
      
      setUpcomingExams(upcoming);
    }

    // Load Tasks
    const storedTasks = localStorage.getItem('uniflow_tasks');
    if (storedTasks) {
      const allTasks: Task[] = JSON.parse(storedTasks);
      const pending = allTasks.filter(t => !t.completed)
        .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
        .slice(0, 5); // Show top 5
      setPendingTasks(pending);
    }
  };

  const handleFileUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleEditChange = (id: string, field: keyof ExtractedClass, value: string) => {
    setExtractedClasses(prev => prev.map(cls => 
      cls.id === id ? { ...cls, [field]: value } : cls
    ));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setStep('analyzing');

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        
        const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
        
        const response = await ai.models.generateContent({
          model: 'gemini-3.1-pro-preview',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: file.type,
                  data: base64Data
                }
              },
              {
                text: `Você é um assistente especializado em extrair dados de grades horárias universitárias.
Analise a imagem com extrema atenção aos cruzamentos de linhas e colunas (dias da semana e horários).
Extraia todas as disciplinas e retorne um array JSON.
Regras:
1. 'name': Nome completo da disciplina.
2. 'day': Dia da semana exato (ex: 'Segunda-feira', 'Terça e Quinta'). Se a mesma matéria ocorre em vários dias no mesmo horário, pode agrupar ou listar separadamente.
3. 'time': Horário de início e término (ex: '08:00 - 10:00'). Preste muita atenção na coluna ou linha de horários.
4. 'room': Sala ou local (se houver, senão deixe em branco).
Seja preciso com os horários, muitas vezes eles estão na primeira coluna ou cabeçalho.`
              }
            ]
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: 'Um ID único aleatório para a aula' },
                  name: { type: Type.STRING, description: 'Nome da disciplina' },
                  day: { type: Type.STRING, description: 'Dias da semana (ex: Segunda e Quarta)' },
                  time: { type: Type.STRING, description: 'Horário da aula (ex: 08:00 - 10:00)' },
                  room: { type: Type.STRING, description: 'Sala ou laboratório' }
                },
                required: ['id', 'name', 'day', 'time', 'room']
              }
            }
          }
        });

        if (response.text) {
          const parsedClasses = JSON.parse(response.text);
          setExtractedClasses(parsedClasses);
        }
        setStep('review');
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error analyzing image:", error);
      alert("Erro ao analisar a imagem. Tente novamente.");
      setStep('upload');
    }
  };

  const handleConfirm = async () => {
    if (!user) return;
    
    if (extractedClasses.length === 0) {
      alert("Nenhuma disciplina extraída para salvar.");
      return;
    }

    setIsSaving(true);
    try {
      const classesToInsert = extractedClasses.map(cls => ({
        user_id: user.id,
        name: cls.name,
        day: cls.day,
        time: cls.time,
        room: cls.room || '',
        end_date: endDate ? endDate : null
      }));
      
      const { data, error } = await supabase.from('classes').insert(classesToInsert).select();
      
      if (error) {
        console.error("Supabase insert error details:", error);
        throw new Error(error.message || JSON.stringify(error));
      }
      
      // Load classes map for dashboard
      const classMap: Record<string, ClassData> = {};
      const colors = ['bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-orange-500', 'bg-green-500'];
      data.forEach((c: any, index: number) => {
        classMap[c.id] = {
          id: c.id,
          name: c.name,
          color: colors[index % colors.length]
        };
      });
      setClassesMap(classMap);
      loadDashboardData();
      
      setStep('success');
    } catch (error: any) {
      console.error("Error saving classes:", error);
      alert(`Erro ao salvar as disciplinas: ${error.message || 'Verifique se a tabela "classes" foi criada no Supabase.'}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0B0415] gap-4">
        <div className="relative w-16 h-16 flex items-center justify-center">
          <Image 
            src="/logo.png" 
            alt="UniFlow Logo" 
            fill
            className="object-contain animate-pulse z-10 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              const fallback = e.currentTarget.parentElement?.querySelector('.fallback-loading-logo');
              if (fallback) fallback.classList.remove('hidden');
            }}
          />
          <div className="fallback-loading-logo hidden relative w-full h-full bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-2xl flex items-center justify-center animate-pulse border border-white/10">
            <span className="text-purple-400 text-xs font-bold">UF</span>
          </div>
        </div>
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0B0415] p-8">
        <div className="bg-[#130624] p-10 rounded-2xl shadow-xl border border-white/5 text-center max-w-md w-full">
          <div className="w-24 h-24 bg-purple-500/10 rounded-full flex items-center justify-center mx-auto mb-6 relative border border-white/5">
            <Image 
              src="/logo.png" 
              alt="UniFlow Logo" 
              fill
              className="object-contain z-10 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.parentElement?.querySelector('.fallback-welcome-logo');
                if (fallback) fallback.classList.remove('hidden');
              }}
            />
            <div className="fallback-welcome-logo hidden relative w-16 h-16 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-2xl flex items-center justify-center border border-white/10">
              <span className="text-purple-400 text-xs font-bold">UF</span>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">Bem-vindo ao UniFlow</h1>
          <p className="text-purple-200/60 mb-8">Faça login para organizar seu semestre e salvar sua grade horária na nuvem.</p>
          <button 
            onClick={signInWithGoogle}
            className="w-full py-3 px-4 bg-purple-600 text-white rounded-xl font-medium hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(147,51,234,0.3)]"
          >
            <LogIn className="w-5 h-5" />
            Entrar com Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-[#0B0415]">
      <div className="max-w-4xl mx-auto">
        
        <header className="mb-6 md:mb-10 flex items-center gap-3 md:gap-4">
          <div className="relative w-12 h-12 md:w-16 md:h-16 flex items-center justify-center shrink-0">
            <Image 
              src="/logo.png" 
              alt="UniFlow Logo" 
              fill
              className="object-contain z-10 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.parentElement?.querySelector('.fallback-header-logo');
                if (fallback) fallback.classList.remove('hidden');
              }}
            />
            <div className="fallback-header-logo hidden relative w-full h-full bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-2xl flex items-center justify-center shadow-md border border-white/10">
              <span className="text-purple-400 text-xs md:text-sm font-bold">UF</span>
            </div>
          </div>
          <div>
            <h1 className="text-xl md:text-3xl font-bold text-white">Bem-vindo ao UniFlow 👋</h1>
            <p className="text-purple-200/60 mt-1 md:mt-2 text-sm md:text-lg">Vamos organizar seu semestre acadêmico em segundos.</p>
          </div>
        </header>

        <div className="bg-[#130624] rounded-2xl shadow-xl border border-white/5 overflow-hidden">
          
          <div className="p-4 md:p-8">
            {/* STEP 1: UPLOAD */}
            {step === 'upload' && (
              <div className="text-center py-10">
                <div className="w-20 h-20 bg-purple-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/5">
                  <CalendarIcon className="w-10 h-10 text-purple-400" />
                </div>
                <h2 className="text-2xl font-semibold text-white mb-3">Envie sua grade horária</h2>
                <p className="text-purple-200/60 mb-8 max-w-md mx-auto">
                  Nossa IA vai ler a imagem, extrair as disciplinas, horários e criar seu calendário automaticamente até o fim do semestre.
                </p>

                <div 
                  onClick={handleFileUploadClick}
                  className="border-2 border-dashed border-purple-500/30 rounded-xl p-12 hover:bg-purple-500/10 transition-colors cursor-pointer group bg-black/20"
                >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/*,application/pdf" 
                    className="hidden" 
                  />
                  <UploadCloud className="w-12 h-12 text-purple-400/50 mx-auto mb-4 group-hover:text-purple-400 transition-colors" />
                  <p className="text-purple-200 font-medium">Clique para fazer upload ou arraste a imagem</p>
                  <p className="text-purple-200/40 text-sm mt-2">Suporta PNG, JPG ou PDF</p>
                </div>
              </div>
            )}

            {/* STEP 2: ANALYZING */}
            {step === 'analyzing' && (
              <div className="text-center py-20">
                <Loader2 className="w-16 h-16 text-purple-500 animate-spin mx-auto mb-6" />
                <h2 className="text-2xl font-semibold text-white mb-2">Analisando sua grade...</h2>
                <p className="text-purple-200/60">A IA está extraindo disciplinas, dias, horários e salas.</p>
              </div>
            )}

            {/* STEP 3: REVIEW */}
            {step === 'review' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-semibold text-white">Revise suas disciplinas</h2>
                  <button className="text-sm text-purple-400 font-medium hover:underline">Adicionar manualmente</button>
                </div>

                <div className="space-y-4 mb-8">
                  {extractedClasses.map((cls) => (
                    <div key={cls.id} className="p-5 border border-white/5 rounded-xl bg-black/20 hover:border-purple-500/30 transition-colors">
                      {editingId === cls.id ? (
                        <div className="space-y-3">
                          <input 
                            type="text" 
                            value={cls.name} 
                            onChange={(e) => handleEditChange(cls.id, 'name', e.target.value)}
                            className="w-full px-3 py-2 border border-white/10 rounded-md font-semibold text-white bg-[#130624] focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none placeholder-purple-200/30"
                            placeholder="Nome da matéria"
                          />
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <input 
                              type="text" 
                              value={cls.day} 
                              onChange={(e) => handleEditChange(cls.id, 'day', e.target.value)}
                              className="w-full px-3 py-2 border border-white/10 rounded-md text-sm bg-[#130624] text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none placeholder-purple-200/30"
                              placeholder="Dia (ex: Segunda)"
                            />
                            <input 
                              type="text" 
                              value={cls.time} 
                              onChange={(e) => handleEditChange(cls.id, 'time', e.target.value)}
                              className="w-full px-3 py-2 border border-white/10 rounded-md text-sm bg-[#130624] text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none placeholder-purple-200/30"
                              placeholder="Horário (ex: 08:00 - 10:00)"
                            />
                            <input 
                              type="text" 
                              value={cls.room} 
                              onChange={(e) => handleEditChange(cls.id, 'room', e.target.value)}
                              className="w-full px-3 py-2 border border-white/10 rounded-md text-sm bg-[#130624] text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none placeholder-purple-200/30"
                              placeholder="Sala"
                            />
                          </div>
                          <div className="flex justify-end">
                            <button 
                              onClick={() => setEditingId(null)}
                              className="px-4 py-2 bg-purple-600 text-white rounded-md text-sm font-medium hover:bg-purple-700 transition-colors shadow-[0_0_10px_rgba(147,51,234,0.3)]"
                            >
                              Salvar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-white text-lg flex items-center gap-2">
                              <BookOpen className="w-5 h-5 text-purple-400" />
                              {cls.name}
                            </h3>
                            <div className="mt-3 flex flex-wrap gap-4 text-sm text-purple-200/60">
                              <span className="flex items-center gap-1.5 bg-[#130624] px-3 py-1 rounded-md border border-white/5">
                                <CalendarIcon className="w-4 h-4" /> {cls.day}
                              </span>
                              <span className="flex items-center gap-1.5 bg-[#130624] px-3 py-1 rounded-md border border-white/5">
                                <Clock className="w-4 h-4" /> {cls.time}
                              </span>
                              <span className="flex items-center gap-1.5 bg-[#130624] px-3 py-1 rounded-md border border-white/5">
                                <MapPin className="w-4 h-4" /> {cls.room}
                              </span>
                            </div>
                          </div>
                          <button 
                            onClick={() => setEditingId(cls.id)}
                            className="text-purple-200/40 hover:text-purple-400 font-medium text-sm transition-colors"
                          >
                            Editar
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="bg-purple-500/10 rounded-xl p-6 border border-purple-500/20 mb-8">
                  <h3 className="font-medium text-purple-300 mb-2">Até quando vai o semestre?</h3>
                  <p className="text-purple-200/60 text-sm mb-4">Precisamos dessa data para gerar as aulas recorrentes no seu calendário.</p>
                  <input 
                    type="date" 
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full md:w-auto px-4 py-2.5 rounded-lg border border-white/10 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-[#130624] text-white color-scheme-dark"
                  />
                </div>

                <div className="flex justify-end gap-4">
                  <button 
                    onClick={() => {
                      setStep('upload');
                      setExtractedClasses([]);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="px-6 py-3 rounded-full font-medium text-purple-200/60 hover:bg-white/5 transition-colors"
                  >
                    Tentar outra imagem
                  </button>
                  <button 
                    onClick={handleConfirm}
                    disabled={isSaving}
                    className="px-8 py-3 bg-purple-600 text-white rounded-full font-medium hover:bg-purple-700 transition-colors flex items-center gap-2 shadow-[0_0_15px_rgba(147,51,234,0.3)] disabled:opacity-70"
                  >
                    {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
                    {isSaving ? 'Salvando...' : 'Confirmar e Gerar Semestre'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: SUCCESS / DASHBOARD */}
            {step === 'success' && (
              <div className="animate-in fade-in duration-500">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Provas Próximas */}
                  <div className="bg-[#130624] p-6 rounded-2xl border border-white/5 shadow-xl">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-red-400" />
                      Provas Próximas (7 dias)
                    </h3>
                    
                    {upcomingExams.length === 0 ? (
                      <p className="text-purple-200/60 text-sm italic">Nenhuma prova nos próximos 7 dias. Aproveite!</p>
                    ) : (
                      <div className="space-y-3">
                        {upcomingExams.map(exam => {
                          const classInfo = classesMap[exam.classId];
                          let alertText = '';
                          if (exam.daysLeft === 0) alertText = 'Prova HOJE!';
                          else if (exam.daysLeft === 1) alertText = 'Prova amanhã!';
                          else alertText = `Prova daqui a ${exam.daysLeft} dias`;

                          return (
                            <div key={exam.id} className="flex items-center justify-between p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                              <div>
                                <p className="font-medium text-red-300">{exam.title}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  {classInfo && (
                                    <span className="text-xs font-medium px-2 py-0.5 bg-black/40 rounded-md text-purple-200 flex items-center gap-1 border border-white/5">
                                      <span className={`w-1.5 h-1.5 rounded-full ${classInfo.color}`}></span>
                                      {classInfo.name}
                                    </span>
                                  )}
                                  <span className="text-xs text-red-400 font-medium">{alertText}</span>
                                </div>
                              </div>
                              <div className="text-right">
                                <span className="text-sm font-bold text-red-400">
                                  {new Date(exam.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Tarefas Pendentes */}
                  <div className="bg-[#130624] p-6 rounded-2xl border border-white/5 shadow-xl">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <CheckSquare className="w-5 h-5 text-purple-400" />
                        Tarefas Pendentes
                      </h3>
                      <Link href="/dashboard/tarefas" className="text-sm text-purple-400 hover:underline font-medium">
                        Ver todas
                      </Link>
                    </div>
                    
                    {pendingTasks.length === 0 ? (
                      <p className="text-purple-200/60 text-sm italic">Tudo em dia! Nenhuma tarefa pendente.</p>
                    ) : (
                      <div className="space-y-3">
                        {pendingTasks.map(task => {
                          const classInfo = classesMap[task.classId];
                          return (
                            <div key={task.id} className="p-3 bg-black/20 border border-white/5 rounded-xl">
                              <p className="font-medium text-white">{task.title}</p>
                              <div className="flex items-center gap-2 mt-1">
                                {classInfo && (
                                  <span className="text-xs font-medium px-2 py-0.5 bg-[#130624] rounded-md text-purple-200/80 border border-white/5 flex items-center gap-1">
                                    <span className={`w-1.5 h-1.5 rounded-full ${classInfo.color}`}></span>
                                    {classInfo.name}
                                  </span>
                                )}
                                <span className="text-xs text-purple-200/40 flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {new Date(task.deadline + 'T12:00:00').toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
