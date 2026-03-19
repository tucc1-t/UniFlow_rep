'use client';

import { useState, useEffect } from 'react';
import { CheckSquare, Clock, BookOpen, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import Link from 'next/link';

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

export default function TarefasPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [classes, setClasses] = useState<Record<string, ClassData>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        // Fetch classes to get their names and colors
        const { data: classesData, error } = await supabase
          .from('classes')
          .select('*')
          .eq('user_id', user.id);
          
        if (classesData) {
          const classMap: Record<string, ClassData> = {};
          classesData.forEach((c: any, index: number) => {
            const colors = ['bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-orange-500', 'bg-green-500'];
            classMap[c.id] = {
              id: c.id,
              name: c.name,
              color: colors[index % colors.length]
            };
          });
          setClasses(classMap);
        }
      } catch (error) {
        console.error("Error fetching classes:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [user]);

  useEffect(() => {
    const storedTasks = localStorage.getItem('uniflow_tasks');
    if (storedTasks) {
      const allTasks: Task[] = JSON.parse(storedTasks);
      // Sort tasks by deadline
      allTasks.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
      setTasks(allTasks);
    }
  }, []);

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
    return <div className="p-8 flex justify-center"><div className="animate-spin w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full"></div></div>;
  }

  const pendingTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <CheckSquare className="w-8 h-8 text-purple-600" />
            Minhas Tarefas
          </h1>
          <p className="text-gray-500 mt-2 text-lg">Organize suas entregas e trabalhos de todas as disciplinas.</p>
        </header>

        {tasks.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-dashed border-gray-300 text-center">
            <CheckSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-medium text-gray-900 mb-2">Nenhuma tarefa encontrada</h2>
            <p className="text-gray-500 mb-6">Você ainda não adicionou nenhuma tarefa. Vá até uma disciplina para adicionar.</p>
            <Link href="/dashboard/disciplinas" className="px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors inline-block">
              Ir para Disciplinas
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Pendentes */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                Pendentes ({pendingTasks.length})
              </h2>
              
              {pendingTasks.length === 0 ? (
                <p className="text-gray-500 italic bg-white p-4 rounded-xl border border-gray-100">Tudo em dia! Nenhuma tarefa pendente.</p>
              ) : (
                <div className="grid gap-3">
                  {pendingTasks.map(task => {
                    const classInfo = classes[task.classId];
                    return (
                      <div key={task.id} className="flex items-start justify-between p-5 bg-white border border-gray-200 rounded-xl hover:border-purple-300 transition-colors shadow-sm">
                        <label className="flex items-start gap-4 cursor-pointer flex-1">
                          <input 
                            type="checkbox" 
                            checked={task.completed}
                            onChange={() => handleToggleTask(task.id)}
                            className="mt-1 w-5 h-5 rounded border-gray-300 text-purple-600 focus:ring-purple-500" 
                          />
                          <div>
                            <p className="font-medium text-gray-900 text-lg">{task.title}</p>
                            <div className="flex flex-wrap items-center gap-3 mt-2">
                              {classInfo && (
                                <span className="flex items-center gap-1.5 text-xs font-medium px-2 py-1 bg-gray-100 rounded-md text-gray-700">
                                  <span className={`w-2 h-2 rounded-full ${classInfo.color}`}></span>
                                  {classInfo.name}
                                </span>
                              )}
                              <span className="text-sm flex items-center gap-1 text-red-500 font-medium">
                                <Clock className="w-3.5 h-3.5" /> 
                                Prazo: {new Date(task.deadline + 'T12:00:00').toLocaleDateString('pt-BR')}
                              </span>
                            </div>
                          </div>
                        </label>
                        <button 
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-4"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Concluídas */}
            {completedTasks.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  Concluídas ({completedTasks.length})
                </h2>
                <div className="grid gap-3 opacity-70">
                  {completedTasks.map(task => {
                    const classInfo = classes[task.classId];
                    return (
                      <div key={task.id} className="flex items-start justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl transition-colors">
                        <label className="flex items-start gap-4 cursor-pointer flex-1">
                          <input 
                            type="checkbox" 
                            checked={task.completed}
                            onChange={() => handleToggleTask(task.id)}
                            className="mt-1 w-5 h-5 rounded border-gray-300 text-purple-600 focus:ring-purple-500" 
                          />
                          <div>
                            <p className="font-medium text-gray-500 line-through">{task.title}</p>
                            <div className="flex flex-wrap items-center gap-3 mt-1">
                              {classInfo && (
                                <span className="text-xs text-gray-500">
                                  {classInfo.name}
                                </span>
                              )}
                            </div>
                          </div>
                        </label>
                        <button 
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-4"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
