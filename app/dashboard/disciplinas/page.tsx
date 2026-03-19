'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ChevronRight, Clock, FileText, MoreVertical, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { supabase } from '@/lib/supabase';

interface ClassData {
  id: string;
  name: string;
  day: string;
  time: string;
  room: string;
}

export default function DisciplinasPage() {
  const { user, loading: authLoading } = useAuth();
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClasses = async () => {
      if (user) {
        try {
          const { data, error } = await supabase
            .from('classes')
            .select('*')
            .eq('user_id', user.id);
            
          if (error) throw error;
          
          const uniqueClassesMap = new Map<string, ClassData>();
          
          if (data) {
            data.forEach((doc: any) => {
              const normalizedName = (doc.name || '').trim().toLowerCase();
              
              if (!uniqueClassesMap.has(normalizedName)) {
                uniqueClassesMap.set(normalizedName, { id: doc.id, ...doc } as ClassData);
              } else {
                const existing = uniqueClassesMap.get(normalizedName)!;
                if (!existing.day.includes(doc.day)) {
                  existing.day = `${existing.day}, ${doc.day}`;
                }
              }
            });
          }
          
          setClasses(Array.from(uniqueClassesMap.values()));
        } catch (error) {
          console.error("Error fetching classes:", error);
        } finally {
          setLoading(false);
        }
      } else if (!authLoading) {
        setLoading(false);
      }
    };
    fetchClasses();
  }, [user, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50/50">
        <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50">
      <div className="max-w-6xl mx-auto">
        <header className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Disciplinas</h1>
            <p className="text-gray-500 mt-2">Gerencie seus materiais, resumos e interaja com a IA de cada matéria.</p>
          </div>
          <button className="px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors shadow-sm">
            + Nova Disciplina
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {classes.length > 0 ? (
            classes.map((disc, idx) => {
              const color = ['bg-blue-500', 'bg-orange-500', 'bg-emerald-500', 'bg-purple-500'][idx % 4];
              return (
                <Link href={`/dashboard/disciplinas/${disc.id}`} key={disc.id} className="group block">
                  <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-md transition-all hover:border-purple-200 h-full flex flex-col">
                    <div className={`h-24 ${color} relative p-5 flex flex-col justify-between`}>
                      <div className="flex justify-between items-start">
                        <span className="bg-white/20 text-white text-xs font-bold px-2 py-1 rounded backdrop-blur-sm">
                          {disc.name.substring(0, 3).toUpperCase()}
                        </span>
                        <button className="text-white/80 hover:text-white transition-colors">
                          <MoreVertical className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="font-bold text-gray-900 text-lg leading-tight mb-4 group-hover:text-purple-700 transition-colors">
                        {disc.name}
                      </h3>
                      
                      <div className="mt-auto space-y-3">
                        <div className="flex items-center text-sm text-gray-600">
                          <Clock className="w-4 h-4 mr-2 text-gray-400" />
                          <span>{disc.day} • {disc.time}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <FileText className="w-4 h-4 mr-2 text-gray-400" />
                          <span>0 tarefas pendentes</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex items-center justify-between text-sm font-medium text-purple-600 group-hover:bg-purple-50 transition-colors">
                      Acessar Hub
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </Link>
              );
            })
          ) : (
            <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-gray-200">
              <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhuma disciplina encontrada</h3>
              <p className="text-gray-500 mb-6">Você ainda não adicionou nenhuma disciplina ao seu semestre.</p>
              <Link href="/dashboard" className="px-6 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors">
                Adicionar Grade
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
