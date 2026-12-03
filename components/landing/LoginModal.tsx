'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatearRut } from '@/lib/validators/rut';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const supabase = createClient();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      setError('Ingresa tu correo o RUT y contraseña.');
      return;
    }

    setLoading(true);
    setError('');

    let emailToUse = identifier.trim();

    if (!emailToUse.includes('@')) {
      const { data: profileByRut } = await supabase
        .from('profiles')
        .select('email')
        .eq('rut', formatearRut(emailToUse))
        .single();

      if (!profileByRut?.email) {
        setError('No se encontró una cuenta asociada a ese RUT.');
        setLoading(false);
        return;
      }
      emailToUse = profileByRut.email;
    }

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
    });

    if (authError || !data.user) {
      setError('Credenciales incorrectas o usuario no encontrado.');
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    setLoading(false);
    if (profile?.role === 'company') {
      router.push('/empresa');
    } else if (profile?.role === 'admin') {
      router.push('/admin');
    } else {
      router.push('/estudiante');
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white text-black rounded-[24px] sm:rounded-[30px] p-5 sm:p-8 w-full max-w-md shadow-2xl relative max-h-[92dvh] overflow-y-auto animate-fadeIn"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-black flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <span className="inline-block text-[10px] font-black uppercase tracking-widest bg-blue-50 text-[#0f4cff] px-3 py-1 rounded-full mb-2">
          Acceso PractiFlow
        </span>
        <h2 className="text-2xl font-black mb-1 text-[#0f4cff]">Iniciar Sesión</h2>
        <p className="text-sm text-gray-600 mb-5">
          Accede como Estudiante, Empresa o Coordinación.
        </p>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
              Correo o RUT
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="correo@ucm.cl o 21.123.456-7"
              autoComplete="username"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
              Contraseña
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full border border-gray-300 rounded-xl px-4 py-3 pr-11 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="bg-red-50 border border-red-200 text-red-600 px-3.5 py-2.5 rounded-xl text-xs font-semibold">
              {error}
            </p>
          )}

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-[#ccff00] text-black font-black py-3.5 rounded-xl hover:bg-[#b3e600] transition shadow-lg border border-black/10 mt-2 cursor-pointer text-sm disabled:opacity-60"
          >
            {loading ? 'Ingresando...' : 'Ingresar al Portal'}
          </button>
        </form>
      </div>
    </div>
  );
}
