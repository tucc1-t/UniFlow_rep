'use client';

import { Calendar, BookOpen, LayoutDashboard, Settings, Bot, LogOut, CheckSquare, Menu, X } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { useState } from 'react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === '/dashboard' && pathname !== '/dashboard') return false;
    return pathname?.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-[#0B0415] flex font-sans">
      {/* Sidebar (Desktop) */}
      <aside className="w-64 bg-[#130624] border-r border-white/5 hidden md:flex flex-col shrink-0">
        <div className="p-6 flex items-center gap-3">
          <div className="relative w-10 h-10 flex items-center justify-center">
            <Image 
              src="/logo.png" 
              alt="UniFlow Logo" 
              fill
              className="object-contain z-10"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.parentElement?.querySelector('.fallback-logo-sidebar');
                if (fallback) fallback.classList.remove('hidden');
              }}
            />
            <div className="fallback-logo-sidebar hidden relative w-full h-full bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
              <span className="text-white text-[10px] font-bold">UF</span>
            </div>
          </div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-purple-400 bg-clip-text text-transparent">
            UniFlow
          </h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 mt-4">
          <Link href="/dashboard" className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${isActive('/dashboard') && pathname === '/dashboard' ? 'bg-purple-500/20 text-purple-300' : 'text-purple-200/60 hover:bg-white/5 hover:text-white'}`}>
            <LayoutDashboard className="w-5 h-5" />
            <span>Início</span>
          </Link>
          <Link href="/dashboard/calendario" className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${isActive('/dashboard/calendario') ? 'bg-purple-500/20 text-purple-300' : 'text-purple-200/60 hover:bg-white/5 hover:text-white'}`}>
            <Calendar className="w-5 h-5" />
            <span>Calendário</span>
          </Link>
          <Link href="/dashboard/disciplinas" className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${isActive('/dashboard/disciplinas') ? 'bg-purple-500/20 text-purple-300' : 'text-purple-200/60 hover:bg-white/5 hover:text-white'}`}>
            <BookOpen className="w-5 h-5" />
            <span>Disciplinas</span>
          </Link>
          <Link href="/dashboard/tarefas" className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${isActive('/dashboard/tarefas') ? 'bg-purple-500/20 text-purple-300' : 'text-purple-200/60 hover:bg-white/5 hover:text-white'}`}>
            <CheckSquare className="w-5 h-5" />
            <span>Tarefas</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-white/5 space-y-2">
          {user && (
            <div className="px-3 py-2 mb-2 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-300 font-bold">
                {user.user_metadata?.full_name?.charAt(0) || user.user_metadata?.name?.charAt(0) || user.email?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.user_metadata?.full_name || user.user_metadata?.name || 'Usuário'}</p>
                <p className="text-xs text-purple-200/50 truncate">{user.email}</p>
              </div>
            </div>
          )}
          <Link href="/dashboard/configuracoes" className="flex items-center space-x-3 px-3 py-2.5 text-purple-200/60 hover:bg-white/5 hover:text-white rounded-lg font-medium transition-colors">
            <Settings className="w-5 h-5" />
            <span>Configurações</span>
          </Link>
          {user && (
            <button 
              onClick={signOut}
              className="w-full flex items-center space-x-3 px-3 py-2.5 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-lg font-medium transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Sair</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden relative">
        
        {/* Mobile Header */}
        <header className="md:hidden bg-[#130624] border-b border-white/5 h-16 flex items-center justify-between px-4 shrink-0 z-40">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-purple-200/80 hover:text-white transition-colors"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <div className="relative w-8 h-8 flex items-center justify-center">
              <Image 
                src="/logo.png" 
                alt="UniFlow Logo" 
                fill
                className="object-contain z-10"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget.parentElement?.querySelector('.fallback-logo-mobile');
                  if (fallback) fallback.classList.remove('hidden');
                }}
              />
              <div className="fallback-logo-mobile hidden relative w-full h-full bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
                <span className="text-white text-[8px] font-bold">UF</span>
              </div>
            </div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-purple-600 to-purple-400 bg-clip-text text-transparent">
              UniFlow
            </h1>
          </div>
          {user && (
            <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-300 font-bold text-sm">
              {user.user_metadata?.full_name?.charAt(0) || user.user_metadata?.name?.charAt(0) || user.email?.charAt(0) || 'U'}
            </div>
          )}
        </header>

        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-16 left-0 right-0 bottom-0 bg-[#0B0415]/95 backdrop-blur-sm z-50 flex flex-col">
            <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
              <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-medium transition-colors ${isActive('/dashboard') && pathname === '/dashboard' ? 'bg-purple-500/20 text-purple-300' : 'text-purple-200/60 hover:bg-white/5 hover:text-white'}`}>
                <LayoutDashboard className="w-5 h-5" />
                <span>Início</span>
              </Link>
              <Link href="/dashboard/calendario" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-medium transition-colors ${isActive('/dashboard/calendario') ? 'bg-purple-500/20 text-purple-300' : 'text-purple-200/60 hover:bg-white/5 hover:text-white'}`}>
                <Calendar className="w-5 h-5" />
                <span>Calendário</span>
              </Link>
              <Link href="/dashboard/disciplinas" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-medium transition-colors ${isActive('/dashboard/disciplinas') ? 'bg-purple-500/20 text-purple-300' : 'text-purple-200/60 hover:bg-white/5 hover:text-white'}`}>
                <BookOpen className="w-5 h-5" />
                <span>Disciplinas</span>
              </Link>
              <Link href="/dashboard/tarefas" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-medium transition-colors ${isActive('/dashboard/tarefas') ? 'bg-purple-500/20 text-purple-300' : 'text-purple-200/60 hover:bg-white/5 hover:text-white'}`}>
                <CheckSquare className="w-5 h-5" />
                <span>Tarefas</span>
              </Link>
              
              <div className="pt-6 mt-6 border-t border-white/5 space-y-2">
                <Link href="/dashboard/configuracoes" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center space-x-3 px-4 py-3 text-purple-200/60 hover:bg-white/5 hover:text-white rounded-xl font-medium transition-colors">
                  <Settings className="w-5 h-5" />
                  <span>Configurações</span>
                </Link>
                {user && (
                  <button 
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      signOut();
                    }}
                    className="w-full flex items-center space-x-3 px-4 py-3 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-xl font-medium transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Sair</span>
                  </button>
                )}
              </div>
            </nav>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
