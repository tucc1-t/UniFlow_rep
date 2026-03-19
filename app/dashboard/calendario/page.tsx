'use client';

import { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { supabase } from '@/lib/supabase';
import { startOfWeek, endOfWeek, eachDayOfInterval, format, isSameDay, addWeeks, subWeeks, getDay, startOfDay, parseISO, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ClassData {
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

export default function CalendarioPage() {
  const { user, loading: authLoading } = useAuth();
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    const fetchClasses = async () => {
      if (user) {
        try {
          const { data, error } = await supabase
            .from('classes')
            .select('*')
            .eq('user_id', user.id);
            
          if (error) throw error;
          
          if (data) {
            setClasses(data as ClassData[]);
          }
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

  useEffect(() => {
    const storedExams = localStorage.getItem('uniflow_exams');
    if (storedExams) {
      setExams(JSON.parse(storedExams));
    }
  }, []);

  // Map days to numbers for easy filtering
  const dayMap: Record<string, number> = {
    'domingo': 0, 'segunda': 1, 'terça': 2, 'quarta': 3, 'quinta': 4, 'sexta': 5, 'sábado': 6,
    'segunda-feira': 1, 'terça-feira': 2, 'quarta-feira': 3, 'quinta-feira': 4, 'sexta-feira': 5,
    'seg': 1, 'ter': 2, 'qua': 3, 'qui': 4, 'sex': 5, 'sab': 6, 'sáb': 6, 'dom': 0
  };

  const currentDayOfWeek = getDay(new Date()); // 0-6
  
  // Helper function to check if a class falls on a specific day of the week (0-6)
  const classIsOnDay = (cls: ClassData, dayIndex: number) => {
    if (!cls.day) return false;
    
    const normalizedDayString = cls.day.toLowerCase();
    
    // Split by common separators (e, ,, ou, -)
    const classDays = normalizedDayString.split(/ e |,| ou |-/).map(d => d.trim());
    
    // Check if any of the extracted day parts match the target day index
    return classDays.some(d => {
      // Direct match in map
      if (dayMap[d] === dayIndex) return true;
      
      // Partial match (e.g., "segunda" inside "segunda e quarta")
      for (const [key, value] of Object.entries(dayMap)) {
        if (value === dayIndex && d.includes(key)) return true;
      }
      return false;
    });
  };

  // Filter classes for today
  const todaysClasses = classes
    .filter(cls => classIsOnDay(cls, currentDayOfWeek))
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((cls, idx) => ({
      ...cls,
      color: ['bg-orange-500', 'bg-blue-500', 'bg-green-500', 'bg-purple-500'][idx % 4]
    }));

  // Filter upcoming exams (next 7 days)
  const today = startOfDay(new Date());
  const upcomingExams = exams.map(exam => {
    const examDate = startOfDay(parseISO(exam.date));
    const daysLeft = differenceInDays(examDate, today);
    return { ...exam, daysLeft };
  }).filter(exam => exam.daysLeft >= 0 && exam.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  // Time Grid Logic
  const hours = Array.from({ length: 16 }, (_, i) => i + 7); // 07:00 to 22:00

  const parseTime = (timeStr: string) => {
    const match = timeStr.match(/(\d{1,2}):(\d{2})/);
    if (match) {
      return { hour: parseInt(match[1]), minute: parseInt(match[2]) };
    }
    return { hour: 8, minute: 0 };
  };

  const parseEndTime = (timeStr: string, startHour: number, startMinute: number) => {
    const matches = [...timeStr.matchAll(/(\d{1,2}):(\d{2})/g)];
    if (matches.length > 1) {
      return { hour: parseInt(matches[1][1]), minute: parseInt(matches[1][2]) };
    }
    return { hour: startHour + 2, minute: startMinute };
  };

  const calculateTop = (timeStr: string) => {
    const { hour, minute } = parseTime(timeStr);
    const offsetHours = hour - 7;
    const offsetMinutes = minute / 60;
    return `calc(${(offsetHours + offsetMinutes)} * 6rem)`; // 6rem = h-24 = 96px
  };

  const calculateHeight = (timeStr: string) => {
    const start = parseTime(timeStr);
    const end = parseEndTime(timeStr, start.hour, start.minute);
    const durationHours = (end.hour + end.minute / 60) - (start.hour + start.minute / 60);
    const safeDuration = Math.max(0.5, durationHours);
    return `calc(${safeDuration} * 6rem - 4px)`; // -4px for padding
  };

  const daysOfWeek = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  // Calendar Grid Logic
  const startDate = startOfWeek(currentDate);
  const endDate = endOfWeek(currentDate);
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const nextWeek = () => setCurrentDate(addWeeks(currentDate, 1));
  const prevWeek = () => setCurrentDate(subWeeks(currentDate, 1));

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
            <h1 className="text-3xl font-bold text-gray-900">Calendário</h1>
            <p className="text-gray-500 mt-2">Sua programação acadêmica gerada pela IA.</p>
          </div>
          <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-lg border border-gray-200 shadow-sm">
            <button onClick={prevWeek} className="p-1 hover:bg-gray-100 rounded transition-colors"><ChevronLeft className="w-5 h-5 text-gray-600" /></button>
            <span className="font-medium text-gray-900 capitalize">
              {format(startDate, 'dd MMM', { locale: ptBR })} - {format(endDate, 'dd MMM yyyy', { locale: ptBR })}
            </span>
            <button onClick={nextWeek} className="p-1 hover:bg-gray-100 rounded transition-colors"><ChevronRight className="w-5 h-5 text-gray-600" /></button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Calendar View */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
            <div className="flex border-b border-gray-200 bg-gray-50">
              <div className="w-16 flex-shrink-0"></div> {/* Empty corner */}
              <div className="flex-1 grid grid-cols-7">
                {calendarDays.map((day, i) => {
                  const dayExams = exams.filter(e => e.date === format(day, 'yyyy-MM-dd'));
                  return (
                    <div key={day.toString()} className={`py-3 text-center text-sm font-medium border-l border-gray-100 ${isSameDay(day, new Date()) ? 'text-purple-600 bg-purple-50/30' : 'text-gray-500'}`}>
                      <div className="uppercase text-xs">{format(day, 'EEE', { locale: ptBR })}</div>
                      <div className={`text-2xl mt-1 ${isSameDay(day, new Date()) ? 'font-bold' : ''}`}>{format(day, 'd')}</div>
                      
                      {/* Exams for this day */}
                      {dayExams.length > 0 && (
                        <div className="mt-2 flex flex-col gap-1 px-1">
                          {dayExams.map(exam => {
                            const relatedClass = classes.find(c => c.id === exam.classId);
                            return (
                              <div key={exam.id} className="bg-red-100 text-red-700 text-[10px] rounded px-1.5 py-1 truncate border border-red-200 flex items-center justify-center gap-1 shadow-sm" title={`${exam.title} - ${relatedClass?.name || ''}`}>
                                <AlertCircle className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate font-bold">{exam.title}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto max-h-[700px]">
              <div className="flex relative min-h-[960px]"> {/* 16 hours * 96px */}
                {/* Time Axis */}
                <div className="w-16 flex-shrink-0 border-r border-gray-100 bg-white">
                  {hours.map(hour => (
                    <div key={hour} className="h-24 border-b border-gray-100 text-xs text-gray-400 text-right pr-2 py-2">
                      {hour.toString().padStart(2, '0')}:00
                    </div>
                  ))}
                </div>
                
                {/* Days Grid */}
                <div className="flex-1 grid grid-cols-7 divide-x divide-gray-100 relative bg-white">
                  {/* Horizontal grid lines */}
                  <div className="absolute inset-0 pointer-events-none flex flex-col">
                    {hours.map(hour => (
                      <div key={hour} className="h-24 border-b border-gray-50 w-full"></div>
                    ))}
                  </div>

                  {calendarDays.map((day, i) => {
                    const isToday = isSameDay(day, new Date());
                    const dayOfWeek = getDay(day);
                    
                    const dayClasses = classes
                      .filter(cls => classIsOnDay(cls, dayOfWeek))
                      .sort((a, b) => a.time.localeCompare(b.time));
                    
                    return (
                      <div key={day.toString()} className={`relative ${isToday ? 'bg-purple-50/10' : ''}`}>
                        {dayClasses.map((cls, idx) => {
                          const color = ['bg-orange-500', 'bg-blue-500', 'bg-green-500', 'bg-purple-500'][idx % 4];
                          return (
                            <div 
                              key={cls.id} 
                              className={`absolute left-1 right-1 p-2 rounded-lg text-white shadow-sm overflow-hidden ${color} hover:z-10 hover:shadow-md transition-all`}
                              style={{ 
                                top: calculateTop(cls.time), 
                                height: calculateHeight(cls.time),
                                zIndex: 5
                              }}
                            >
                              <div className="font-semibold text-xs leading-tight mb-1 truncate">{cls.name}</div>
                              <div className="text-[10px] flex items-center gap-1 opacity-90 truncate">
                                <Clock className="w-3 h-3 flex-shrink-0" />
                                {cls.time}
                              </div>
                              {cls.room && (
                                <div className="text-[10px] flex items-center gap-1 opacity-90 mt-0.5 truncate">
                                  <MapPin className="w-3 h-3 flex-shrink-0" />
                                  {cls.room}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Today's Schedule Sidebar */}
          <div className="space-y-6">
            {upcomingExams.length > 0 && (
              <div className="bg-red-50 rounded-2xl border border-red-200 shadow-sm p-6 animate-in fade-in slide-in-from-bottom-4">
                <h2 className="text-lg font-bold text-red-700 mb-4 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  Provas Próximas
                </h2>
                <div className="space-y-3">
                  {upcomingExams.map(exam => {
                    const relatedClass = classes.find(c => c.id === exam.classId);
                    let alertText = '';
                    if (exam.daysLeft === 0) alertText = 'Prova HOJE!';
                    else if (exam.daysLeft === 1) alertText = 'Prova amanhã!';
                    else alertText = `Prova daqui a ${exam.daysLeft} dias`;

                    return (
                      <div key={exam.id} className="bg-white p-3 rounded-xl border border-red-100 shadow-sm">
                        <div className="flex justify-between items-start">
                          <div className="font-bold text-red-700">{exam.title}</div>
                          <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-md">{alertText}</span>
                        </div>
                        {relatedClass && (
                          <div className="text-sm text-gray-600 mt-1">{relatedClass.name}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-purple-600" />
                Aulas de Hoje
              </h2>
              
              <div className="space-y-4">
              {todaysClasses.length > 0 ? (
                todaysClasses.map((cls) => (
                  <div key={cls.id} className="relative pl-4 border-l-2 border-gray-100">
                    <div className={`absolute -left-[5px] top-1.5 w-2 h-2 rounded-full ${cls.color}`}></div>
                    <h3 className="font-semibold text-gray-900">{cls.name}</h3>
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center text-sm text-gray-600">
                        <Clock className="w-4 h-4 mr-2 text-gray-400" />
                        {cls.time}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                        {cls.room || 'Sem sala definida'}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-sm">Nenhuma aula programada para hoje.</p>
              )}
              </div>
            </div>


          </div>
        </div>
      </div>
    </div>
  );
}
