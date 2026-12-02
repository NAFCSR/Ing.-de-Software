'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, ArrowUpRight, FileCheck2, ShieldCheck } from 'lucide-react';
import CompanyRegisterModal from './CompanyRegisterModal';
import StudentRegisterModal from './StudentRegisterModal';

export default function StepsSection() {
  const [isCompanyOpen, setIsCompanyOpen] = useState(false);
  const [isStudentOpen, setIsStudentOpen] = useState(false);

  return (
    <>
      <section className="bg-[#f3f4f6] border border-white/80 rounded-t-[32px] sm:rounded-t-[48px] md:rounded-t-[60px] w-full max-w-[1300px] mx-auto px-4 sm:px-6 md:px-10 py-10 sm:py-14 md:py-16 relative z-20 shadow-2xl -mt-6 sm:-mt-10 text-gray-900">
        {/* Encabezado compacto del flujo */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7 sm:mb-10 px-1">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-widest uppercase text-[#0f4cff]">
              <span className="w-2 h-2 rounded-full bg-[#0f4cff]" />
              Flujo en 3 pasos
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 mt-1">
              Todo lo que necesitas para iniciar tu práctica
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 font-medium max-w-sm">
            Pensado para estudiantes, empresas colaboradoras y coordinación académica.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7 relative items-stretch">
          {/* Paso 1: Empresas */}
          <div className="group bg-[#e5e7eb]/90 hover:bg-white rounded-[28px] sm:rounded-[38px] p-6 sm:p-8 flex flex-col items-center text-center border border-gray-300/70 shadow-[inset_0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-xl md:hover:-translate-y-1.5 transition-all duration-300">
            <span className="text-[11px] font-black tracking-widest uppercase text-[#0f4cff] bg-blue-100/80 px-3.5 py-1 rounded-full mb-4 sm:mb-5">
              Paso 01 • Empresas
            </span>
            <h3 className="font-black text-2xl sm:text-[26px] mb-2 leading-tight tracking-tight text-gray-900">
              MÁS DE
              <br />
              100 EMPRESAS
            </h3>
            <p className="text-sm text-gray-600 font-medium mb-7 sm:mb-9 max-w-[240px]">
              Postula directo y recibe respuesta en seguida sobre tu carta
            </p>

            <button
              type="button"
              onClick={() => setIsCompanyOpen(true)}
              className="bg-[#0f4cff] hover:bg-[#0b3bcc] rounded-full p-2 pr-2.5 flex items-center gap-3 text-white w-full max-w-[290px] shadow-lg mt-auto transition-transform group-hover:scale-[1.02] cursor-pointer"
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 flex items-center justify-center shrink-0 border border-white/25">
                <Building2 className="w-5 h-5 text-[#ccff00]" />
              </div>
              <div className="text-left flex-1 leading-tight">
                <p className="text-xs font-extrabold">Registra tu</p>
                <p className="text-xs font-extrabold">empresa</p>
              </div>
              <div className="bg-[#ccff00] text-black text-xs font-black px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full shadow-sm">
                +100
              </div>
            </button>
          </div>

          {/* Paso 2: Áreas y Carreras */}
          <div className="group bg-[#e5e7eb]/90 hover:bg-white rounded-[28px] sm:rounded-[38px] p-6 sm:p-8 flex flex-col items-center text-center border border-gray-300/70 shadow-[inset_0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-xl md:hover:-translate-y-1.5 transition-all duration-300">
            <span className="text-[11px] font-black tracking-widest uppercase text-[#0f4cff] bg-blue-100/80 px-3.5 py-1 rounded-full mb-4 sm:mb-5">
              Paso 02 • Carreras
            </span>
            <h3 className="font-black text-2xl sm:text-[26px] mb-2 leading-tight tracking-tight text-gray-900">
              ESCOGE
              <br />
              TU ÁREA
            </h3>
            <p className="text-sm text-gray-600 font-medium mb-7 sm:mb-9 max-w-[240px]">
              Filtra vacantes compatibles con tu universidad y carrera
            </p>

            <Link
              href="/practicas"
              className="bg-[#0f4cff] hover:bg-[#0b3bcc] rounded-full py-3.5 sm:py-4 px-7 flex items-center justify-center gap-3 text-white w-full max-w-[260px] relative shadow-lg mt-auto mb-2 transition-transform group-hover:scale-[1.02]"
            >
              <span className="font-black text-lg sm:text-xl tracking-tight">+200 Áreas</span>
              <span className="absolute -bottom-2.5 right-5 bg-[#ccff00] group-hover:rotate-12 transition-transform text-black p-2 sm:p-2.5 rounded-full shadow-md border-2 border-white">
                <ArrowUpRight className="w-4 h-4 stroke-[3]" />
              </span>
            </Link>
          </div>

          {/* Paso 3: Postulación Express */}
          <div className="group bg-[#e5e7eb]/90 hover:bg-white rounded-[28px] sm:rounded-[38px] p-6 sm:p-8 flex flex-col items-center text-center border border-gray-300/70 shadow-[inset_0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-xl md:hover:-translate-y-1.5 transition-all duration-300">
            <span className="text-[11px] font-black tracking-widest uppercase text-[#0f4cff] bg-blue-100/80 px-3.5 py-1 rounded-full mb-4 sm:mb-5">
              Paso 03 • Postulación
            </span>
            <h3 className="font-black text-2xl sm:text-[26px] mb-2 leading-tight tracking-tight text-gray-900">
              CARTA OFICIAL
              <br />
              EN 1 CLIC
            </h3>
            <p className="text-sm text-gray-600 font-medium mb-7 sm:mb-9 max-w-[250px]">
              Genera tu carta de presentación y postula hasta en 3 prácticas
            </p>

            <button
              type="button"
              onClick={() => setIsStudentOpen(true)}
              className="bg-[#ccff00] hover:bg-[#b3e600] rounded-[24px] px-6 py-3.5 sm:py-4 text-black text-center w-full max-w-[270px] shadow-lg relative mt-auto mb-2 transition-transform group-hover:scale-[1.02] cursor-pointer border border-black/10"
            >
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-black/80 mb-0.5">
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Estudiantes Inscritos</span>
              </div>
              <p className="text-[28px] sm:text-[32px] font-black tracking-tight leading-none">188.342</p>
              {/* Punta del globo de diálogo */}
              <div className="absolute -bottom-2 left-[22%] w-4 h-4 bg-[#ccff00] rotate-45 rounded-xs border-r border-b border-black/10" />
            </button>
          </div>
        </div>

        {/* Barra inferior informativa y accesos rápidos */}
        <div className="mt-10 sm:mt-12 pt-6 border-t border-gray-300/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500 font-semibold">
          <div className="flex items-center gap-2 text-gray-700">
            <ShieldCheck className="w-4 h-4 text-[#0f4cff] shrink-0" />
            <span>Respaldo oficial con cobertura Seguro Escolar Ley N° 16.744</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/practicas" className="hover:text-[#0f4cff] transition">
              Catálogo Oficial
            </Link>
            <button
              type="button"
              onClick={() => setIsCompanyOpen(true)}
              className="hover:text-[#0f4cff] transition cursor-pointer"
            >
              Empresas
            </button>
            <Link href="/admin" className="hover:text-[#0f4cff] transition">
              Coordinación
            </Link>
          </div>
        </div>
      </section>

      <CompanyRegisterModal isOpen={isCompanyOpen} onClose={() => setIsCompanyOpen(false)} />
      <StudentRegisterModal isOpen={isStudentOpen} onClose={() => setIsStudentOpen(false)} />
    </>
  );
}
