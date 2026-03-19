'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { User, Lock, Mail, Sparkles, ArrowRight } from 'lucide-react';
import Image from 'next/image';

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            username: name.toLowerCase().replace(/\s/g, ''),
          },
        },
      });

      if (error) {
        setError(error.message || 'Erro ao criar conta. Tente novamente.');
      } else {
        setSuccessMsg('Conta criada com sucesso! Verifique seu email se necessário, ou faça login.');
        setIsSignUp(false); // Switch back to login
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError('Credenciais inválidas. Tente novamente.');
      } else {
        router.push('/dashboard');
      }
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0B0415] flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans selection:bg-purple-500/30 selection:text-purple-200">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center items-center mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="relative w-40 h-40 flex items-center justify-center">
            <div className="absolute inset-0 bg-purple-600/20 blur-3xl rounded-full"></div>
            <Image 
              src="/logo.png" 
              alt="UniFlow Logo" 
              fill
              className="object-contain drop-shadow-2xl z-10"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.parentElement?.querySelector('.fallback-logo');
                if (fallback) fallback.classList.remove('hidden');
              }}
            />
            <div className="fallback-logo hidden relative w-32 h-32 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-3xl flex items-center justify-center shadow-xl shadow-purple-200/50 rotate-3">
              <Sparkles className="w-16 h-16 text-white" />
            </div>
          </div>
        </div>
        <h2 className="mt-2 text-center text-2xl font-bold leading-9 tracking-tight text-white animate-in fade-in slide-in-from-bottom-5 duration-700 delay-100">
          {isSignUp ? 'Crie sua conta' : 'Acesse sua conta'}
        </h2>
        <p className="mt-2 text-center text-sm text-purple-200/60 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150">
          {isSignUp ? 'Junte-se a nós e organize sua vida acadêmica.' : 'Bem-vindo de volta! Sinta a fluidez nos seus estudos.'}
        </p>
      </div>

      <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-[440px] animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
        <div className="bg-[#130624] px-6 py-10 shadow-2xl shadow-purple-900/20 sm:rounded-3xl sm:px-12 border border-white/5">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm text-center flex items-center justify-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
              {error}
            </div>
          )}
          
          {successMsg && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl text-sm text-center flex items-center justify-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              {successMsg}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-5">
            {isSignUp && (
              <div>
                <label className="block text-sm font-medium leading-6 text-purple-100 mb-1.5">Nome completo</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-purple-300/50" />
                  </div>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="block w-full pl-11 pr-4 py-3 border border-white/10 rounded-xl text-white placeholder-purple-200/30 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all bg-white/5 focus:bg-white/10"
                    placeholder="Seu nome"
                    required={isSignUp}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium leading-6 text-purple-100 mb-1.5">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-purple-300/50" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 border border-white/10 rounded-xl text-white placeholder-purple-200/30 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all bg-white/5 focus:bg-white/10"
                  placeholder="voce@exemplo.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium leading-6 text-purple-100 mb-1.5">Senha</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-purple-300/50" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 border border-white/10 rounded-xl text-white placeholder-purple-200/30 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all bg-white/5 focus:bg-white/10"
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
            </div>

            {!isSignUp && (
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    className="h-4 w-4 rounded border-white/20 bg-white/5 text-purple-500 focus:ring-purple-500 focus:ring-offset-[#130624]"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-sm text-purple-200/70 cursor-pointer">
                    Lembrar de mim
                  </label>
                </div>

                <div className="text-sm leading-6">
                  <a href="#" className="font-semibold text-purple-400 hover:text-purple-300 transition-colors">
                    Esqueceu a senha?
                  </a>
                </div>
              </div>
            )}

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="group w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-600 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    {isSignUp ? 'Criar Conta' : 'Entrar na plataforma'}
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-sm font-medium leading-6">
                <span className="bg-[#130624] px-6 text-purple-200/50">
                  {isSignUp ? 'Já tem uma conta?' : 'Novo por aqui?'}
                </span>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError(null);
                  setSuccessMsg(null);
                }}
                className="w-full flex justify-center py-3 px-4 border border-white/10 rounded-xl shadow-sm text-sm font-medium text-purple-100 bg-white/5 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#130624] focus:ring-purple-500 transition-all"
              >
                {isSignUp ? 'Fazer login' : 'Criar uma conta gratuita'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
