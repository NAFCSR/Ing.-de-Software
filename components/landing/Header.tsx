'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Compass, Building2, ShieldCheck, LogIn, UserPlus } from 'lucide-react';
import StudentRegisterModal from './StudentRegisterModal';
import CompanyRegisterModal from './CompanyRegisterModal';
import LoginModal from './LoginModal';

interface HeaderProps {
  variant?: 'blue' | 'light';
}

export default function Header({ variant = 'blue' }: HeaderProps) {
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isCompanyOpen, setIsCompanyOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const isPracticasActive = pathname === '/practicas';
  const isLight = variant === 'light';

  const openModalFromMenu = (action: 'login' | 'register' | 'company') => {
    setIsMobileMenuOpen(false);
    if (action === 'login') setIsLoginOpen(true);
    if (action === 'register') setIsRegisterOpen(true);
    if (action === 'company') setIsCompanyOpen(true);
  };

  return (
    <>
      <header
        className={`relative z-40 w-full max-w-[1400px] mx-auto px-4 py-4 sm:px-6 sm:py-5 flex justify-between items-center gap-3 ${
          isLight ? 'text-gray-900' : 'text-white'
        }`}
      >
        {/* Switch dinámico PRACTI / FLOW */}
        <div
          className={`flex rounded-full overflow-hidden font-black text-xs sm:text-sm shadow-md shrink-0 ${
            isLight ? 'bg-white border border-gray-200' : 'bg-white'
          }`}
        >
          <Link
            href="/practicas"
            title="Ver todas las prácticas disponibles"
            className={`px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full transition-all ${
              isPracticasActive
                ? 'bg-[#ccff00] text-black relative z-10 border-2 border-white shadow-sm'
                : 'bg-white text-black hover:bg-gray-100'
            }`}
          >
            PRACTI
          </Link>
          <Link
            href="/"
            title="Volver al inicio"
            className={`px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full -ml-2.5 sm:-ml-3 transition-all ${
              !isPracticasActive
                ? 'bg-[#ccff00] text-black relative z-10 border-2 border-white shadow-sm'
                : 'bg-white text-black hover:bg-gray-100'
            }`}
          >
            FLOW
          </Link>
        </div>

        {/* Navegación Desktop */}
        <nav className="hidden lg:flex items-center gap-2.5">
          <Link
            href="/practicas"
            className={`px-5 py-2 rounded-full transition text-sm font-semibold ${
              isLight
                ? isPracticasActive
                  ? 'bg-[#0f4cff] text-white'
                  : 'border border-gray-300 text-gray-800 hover:bg-gray-100'
                : 'border border-white/30 hover:bg-white/10'
            }`}
          >
            Explorar Prácticas
          </Link>
          <button
            type="button"
            onClick={() => setIsCompanyOpen(true)}
            className={`px-5 py-2 rounded-full transition text-sm font-semibold cursor-pointer ${
              isLight
                ? 'border border-gray-300 text-gray-800 hover:bg-[#ccff00] hover:border-[#ccff00]'
                : 'border border-white/30 hover:bg-[#ccff00] hover:text-black hover:border-[#ccff00]'
            }`}
          >
            Soy Empresa
          </button>
          <Link
            href="/admin"
            className={`px-5 py-2 rounded-full transition text-sm font-medium ${
              isLight
                ? 'border border-gray-200 text-gray-600 hover:bg-gray-100'
                : 'border border-white/25 text-white/90 hover:bg-white/10'
            }`}
          >
            Panel Coordinación
          </Link>
        </nav>

        {/* Acciones Desktop */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsLoginOpen(true)}
            className={`px-5 py-2 rounded-full transition text-sm font-bold cursor-pointer ${
              isLight
                ? 'border border-gray-300 text-gray-900 hover:bg-gray-100'
                : 'bg-[#ccff00] text-black hover:bg-[#b8eb00] shadow-sm'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => setIsRegisterOpen(true)}
            className={`px-5 py-2 rounded-full transition text-sm font-semibold cursor-pointer ${
              isLight
                ? 'bg-[#0f4cff] text-white hover:bg-[#0b3bcc]'
                : 'border border-white bg-white/10 hover:bg-white hover:text-[#0f4cff]'
            }`}
          >
            Registro Estudiante
          </button>
        </div>

        {/* Acciones Móvil / Tablet */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsLoginOpen(true)}
            className={`px-3.5 py-2 rounded-full text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
              isLight
                ? 'bg-[#ccff00] text-black border border-lime-300'
                : 'bg-[#ccff00] text-black shadow-sm'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Ingresar</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={isMobileMenuOpen}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer ${
              isLight
                ? 'bg-gray-100 text-gray-900 border border-gray-200 hover:bg-gray-200'
                : 'bg-white/15 text-white border border-white/30 hover:bg-white/25'
            }`}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Menú desplegable móvil */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col">
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />
          <div className="relative z-10 mx-4 mt-4 bg-white text-gray-900 rounded-[28px] p-5 shadow-2xl border border-gray-200 animate-fadeIn">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <span className="font-black text-base tracking-tight text-[#0f4cff]">
                Menú PractiFlow
              </span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-3 space-y-2">
              <Link
                href="/practicas"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-3 w-full px-4 py-3 rounded-2xl text-sm font-bold transition ${
                  isPracticasActive
                    ? 'bg-[#0f4cff] text-white'
                    : 'bg-gray-50 text-gray-900 hover:bg-gray-100'
                }`}
              >
                <Compass className="w-4 h-4 shrink-0" />
                <span>Explorar Prácticas</span>
              </Link>

              <button
                type="button"
                onClick={() => openModalFromMenu('company')}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl text-sm font-bold bg-gray-50 text-gray-900 hover:bg-[#ccff00]/40 transition text-left cursor-pointer"
              >
                <Building2 className="w-4 h-4 shrink-0 text-[#0f4cff]" />
                <span>Soy Empresa (Registrar / Publicar)</span>
              </button>

              <Link
                href="/admin"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl text-sm font-bold bg-gray-50 text-gray-700 hover:bg-gray-100 transition"
              >
                <ShieldCheck className="w-4 h-4 shrink-0 text-gray-500" />
                <span>Panel Coordinación</span>
              </Link>
            </div>

            <div className="pt-3 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openModalFromMenu('login')}
                className="flex items-center justify-center gap-2 w-full bg-[#ccff00] hover:bg-[#b8eb00] text-black font-black py-3.5 px-4 rounded-2xl text-sm transition cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Iniciar Sesión</span>
              </button>
              <button
                type="button"
                onClick={() => openModalFromMenu('register')}
                className="flex items-center justify-center gap-2 w-full bg-[#0f4cff] hover:bg-[#0b3bcc] text-white font-bold py-3.5 px-4 rounded-2xl text-sm transition cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Registro Estudiante</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      <StudentRegisterModal isOpen={isRegisterOpen} onClose={() => setIsRegisterOpen(false)} />
      <CompanyRegisterModal isOpen={isCompanyOpen} onClose={() => setIsCompanyOpen(false)} />
    </>
  );
}
