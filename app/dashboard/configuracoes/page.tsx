'use client';

import { useState } from 'react';
import { Settings, User, Bell, Shield, LogOut } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

export default function ConfiguracoesPage() {
  const { user, signOut } = useAuth();
  const [notifications, setNotifications] = useState(true);

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50">
      <div className="max-w-4xl mx-auto">
        <header className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Settings className="w-8 h-8 text-purple-600" />
            Configurações
          </h1>
          <p className="text-gray-500 mt-2 text-lg">Gerencie sua conta e preferências do sistema.</p>
        </header>

        <div className="space-y-6">
          {/* Perfil */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center gap-3">
              <User className="w-5 h-5 text-gray-400" />
              <h2 className="text-lg font-semibold text-gray-900">Perfil</h2>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-bold text-2xl">
                  {user?.user_metadata?.full_name?.charAt(0) || user?.user_metadata?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Nome</p>
                  <p className="font-medium text-gray-900 mb-3">{user?.user_metadata?.full_name || user?.user_metadata?.name || 'Usuário'}</p>
                  <p className="text-sm text-gray-500 mb-1">E-mail</p>
                  <p className="font-medium text-gray-900">{user?.email}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Preferências */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center gap-3">
              <Bell className="w-5 h-5 text-gray-400" />
              <h2 className="text-lg font-semibold text-gray-900">Notificações</h2>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Lembretes de aula</p>
                  <p className="text-sm text-gray-500">Receba alertas antes das suas aulas começarem.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer" 
                    checked={notifications}
                    onChange={() => setNotifications(!notifications)}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>
            </div>
          </section>

          {/* Segurança */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center gap-3">
              <Shield className="w-5 h-5 text-gray-400" />
              <h2 className="text-lg font-semibold text-gray-900">Segurança</h2>
            </div>
            <div className="p-6">
              <button 
                onClick={signOut}
                className="flex items-center gap-2 text-red-600 font-medium hover:text-red-700 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                Sair da conta
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
