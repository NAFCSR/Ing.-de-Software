'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FileCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import LoginModal from './LoginModal';

export default function HeroSection() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  return (
    <>
      <section className="relative flex flex-col items-center justify-center min-h-[72vh] lg:min-h-[82vh] text-center overflow-hidden px-4 pt-6 pb-16 sm:pt-10 sm:pb-24">
        {/* Objetos decorativos flotantes en tablet/desktop */}
        <div className="hidden md:flex items-center gap-2.5 bg-white text-gray-900 px-4 py-2.5 rounded-2xl border-2 border-black shadow-[4px_4px_0_rgba(0,0,0,0.85)] absolute left-[4%] lg:left-[8%] top-[18%] z-10 animate-float-left pointer-events-none select-none">
          <div className="w-8 h-8 rounded-xl bg-[#ccff00] flex items-center justify-center border border-black/20">
            <FileCheck2 className="w-4 h-4 text-black" />
          </div>
          <div className="text-left leading-tight">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#0f4cff]">
              Carta Oficial PDF
            </p>
            <p className="text-xs font-extrabold text-gray-900">Seguro Ley 16.744 ✓</p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 bg-[#111827] text-white px-4 py-2.5 rounded-2xl border-2 border-[#ccff00] shadow-[4px_4px_0_rgba(204,255,0,0.9)] absolute right-[4%] lg:right-[9%] top-[14%] z-10 animate-float-right pointer-events-none select-none">
          <div className="w-8 h-8 rounded-xl bg-[#0f4cff] flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-[#ccff00]" />
          </div>
          <div className="text-left leading-tight">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#ccff00]">
              Empresas Validadas
            </p>
            <p className="text-xs font-bold text-white">Hasta 3 cupos activos</p>
          </div>
        </div>

        {/* Badge superior */}
        <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md border border-white/30 text-white px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-bold tracking-wide mb-5 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-[#ccff00] animate-pulse" />
          <span>Plataforma de Prácticas Profesionales</span>
          <Sparkles className="w-3.5 h-3.5 text-[#ccff00] hidden sm:inline" />
        </div>

        {/* Tipografía principal fluida para móvil y desktop */}
        <div className="relative z-10 select-none flex flex-col items-center max-w-[1280px] w-full">
          <h1 className="text-[clamp(2.55rem,11.2vw,9.25rem)] font-black leading-[0.88] text-[#ccff00] tracking-tighter drop-shadow-[4px_4px_0_rgba(0,0,0,0.5)] md:drop-shadow-[6px_6px_0_rgba(0,0,0,0.5)]">
            #PRACTIFLOW
          </h1>
          <h2 className="text-[clamp(2.4rem,10.5vw,10.5rem)] font-black leading-[0.9] text-white tracking-tighter drop-shadow-[4px_4px_0_rgba(0,0,0,0.18)] md:drop-shadow-[8px_8px_0_rgba(0,0,0,0.18)] mt-1">
            PRÁCTICAS
          </h2>
          <h2 className="text-[clamp(2.1rem,9.2vw,10.25rem)] font-black leading-[0.9] text-white tracking-tighter drop-shadow-[4px_4px_0_rgba(0,0,0,0.18)] md:drop-shadow-[8px_8px_0_rgba(0,0,0,0.18)]">
            PROFESIONALES
          </h2>
        </div>

        <p className="relative z-10 mt-5 sm:mt-6 max-w-xl text-sm sm:text-base text-blue-50/95 font-medium leading-relaxed px-2">
          Explora vacantes compatibles con tu carrera, adjunta tus certificados y genera tu carta oficial en un solo lugar.
        </p>

        {/* CTAs principales accesibles en celular y escritorio */}
        <div className="relative z-10 mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full max-w-md sm:max-w-none px-2">
          <button
            type="button"
            onClick={() => setIsLoginOpen(true)}
            className="bg-[#ccff00] hover:bg-[#b8eb00] active:translate-y-0.5 text-black font-black px-7 py-3.5 rounded-full text-sm sm:text-base border-2 border-black shadow-[4px_4px_0_rgba(0,0,0,0.9)] transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Ingresar al Portal</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>

          <Link
            href="/practicas"
            className="bg-white/15 hover:bg-white/25 backdrop-blur-md text-white font-bold px-7 py-3.5 rounded-full text-sm sm:text-base border border-white/40 transition flex items-center justify-center gap-2"
          >
            <span>Explorar Vacantes</span>
          </Link>
        </div>

        {/* Sello circular giratorio que abre el Login (desktop) */}
        <button
          type="button"
          onClick={() => setIsLoginOpen(true)}
          aria-label="Ingresar al portal de estudiantes"
          className="absolute right-[8%] xl:right-[11%] bottom-[8%] z-20 hidden lg:flex items-center justify-center cursor-pointer"
        >
          <div className="relative w-34 h-34 bg-[#ccff00] rounded-full flex items-center justify-center shadow-xl border-2 border-black transition-transform duration-300 hover:scale-110">
            <div className="absolute w-full h-full animate-spin-slow flex items-center justify-center">
              <svg className="absolute w-full h-full p-2" viewBox="0 0 100 100">
                <path
                  id="textPath"
                  fill="transparent"
                  d="M 15, 50 a 35,35 0 1,1 70,0 a 35,35 0 1,1 -70,0"
                />
                <text className="text-[10px] font-bold tracking-[3px] fill-black uppercase">
                  <textPath href="#textPath" startOffset="0%">
                    • INGRESO • Estudiantes
                  </textPath>
                </text>
              </svg>
            </div>
            <div className="w-10 h-10 bg-black text-[#ccff00] rounded-full flex items-center justify-center z-10">
              <svg
                className="w-5 h-5 transform -rotate-45"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
              >
                <path d="M7 17l9.2-9.2M17 17V7H7" />
              </svg>
            </div>
          </div>
        </button>
      </section>

      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
    </>
  );
}
