'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Header from '@/components/landing/Header';
import LoginModal from '@/components/landing/LoginModal';
import StudentRegisterModal from '@/components/landing/StudentRegisterModal';

export default function PublicInternshipsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [internships, setInternships] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);

  useEffect(() => {
    const fetchOffers = async () => {
      const { data } = await supabase
        .from('internships')
        .select('*, companies!inner(razon_social, status)')
        .eq('companies.status', 'approved')
        .eq('activa', true)
        .order('created_at', { ascending: false });

      setInternships(data || []);
      setLoading(false);
    };
    fetchOffers();
  }, []);

  const handleSelectOffer = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      router.push('/estudiante');
    } else {
      setAuthPromptOpen(true);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      <div className="bg-white border-b border-gray-200">
        <Header variant="light" />
      </div>

      <div className="max-w-6xl mx-auto w-full px-6 py-10 space-y-8">
        <div>
          <span className="bg-[#ccff00] text-black text-xs font-black px-4 py-1.5 rounded-full uppercase border border-lime-300">
            Catálogo Oficial
          </span>
          <h1 className="text-4xl md:text-5xl font-black mt-3 tracking-tight text-gray-900">
            Prácticas Profesionales Disponibles
          </h1>
          <p className="text-gray-600 mt-2 text-sm md:text-base">
            Explora las vacantes activas de empresas validadas. Selecciona una para postular con tu cuenta.
          </p>
        </div>

        {loading ? (
          <p className="text-center py-20 font-bold text-gray-500">Cargando prácticas disponibles...</p>
        ) : internships.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-[30px] p-10 text-center shadow-sm">
            <p className="font-bold text-lg text-gray-900">Aún no hay prácticas publicadas.</p>
            <p className="text-sm text-gray-500 mt-1">Vuelve pronto o registra una empresa para publicar vacantes.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {internships.map((offer) => (
              <div
                key={offer.id}
                onClick={handleSelectOffer}
                className="bg-white border border-gray-200 text-gray-900 rounded-[30px] overflow-hidden shadow-sm hover:shadow-xl flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-all"
              >
                <div>
                  {offer.imagen_url ? (
                    <img
                      src={offer.imagen_url}
                      alt={offer.titulo}
                      className="w-full h-44 object-cover"
                    />
                  ) : (
                    <div className="w-full h-36 bg-gradient-to-r from-[#0f4cff] to-blue-700 flex items-center justify-center text-[#ccff00] font-black text-xl px-4 text-center">
                      {offer.companies?.razon_social}
                    </div>
                  )}

                  <div className="p-6">
                    <div className="flex justify-between items-center gap-2 mb-2">
                      <span className="text-xs font-black text-[#0f4cff] uppercase truncate">
                        {offer.companies?.razon_social}
                      </span>
                      <span className="bg-[#ccff00] text-black text-[11px] font-black px-2.5 py-0.5 rounded-full shrink-0">
                        Práctica {offer.tipo_practica}
                      </span>
                    </div>

                    <h2 className="text-lg font-black leading-snug text-gray-900">{offer.titulo}</h2>
                    <p className="text-xs text-gray-500 mt-1">{offer.modalidad}</p>
                    <p className="text-sm text-gray-600 mt-3 line-clamp-3">{offer.descripcion}</p>

                    {offer.carreras_admitidas?.length > 0 && (
                      <div className="mt-4">
                        <p className="text-[10px] font-bold uppercase text-gray-400 mb-1">Carreras admitidas:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {offer.carreras_admitidas.map((c: string) => (
                            <span key={c} className="bg-gray-100 text-gray-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <button className="w-full bg-[#0f4cff] text-white font-bold py-3 rounded-xl hover:bg-[#0b3bcc] transition text-sm cursor-pointer">
                    Postular a esta Práctica →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal que pide Registro o Inicio de Sesión */}
      {authPromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white text-gray-900 rounded-[30px] p-8 max-w-md w-full shadow-2xl relative text-center">
            <button onClick={() => setAuthPromptOpen(false)} className="absolute top-5 right-5 text-gray-400 hover:text-black font-bold text-xl cursor-pointer">✕</button>
            <h3 className="text-2xl font-black text-[#0f4cff] mb-2">¡Inicia sesión para postular!</h3>
            <p className="text-sm text-gray-600 mb-6">
              Para enviar tu Carta de Presentación a esta práctica necesitas ingresar con tu cuenta de estudiante o crear una nueva.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => {
                  setAuthPromptOpen(false);
                  setIsLoginOpen(true);
                }}
                className="w-full bg-[#ccff00] hover:bg-[#b3e600] text-black font-black py-3.5 rounded-xl transition cursor-pointer"
              >
                Iniciar Sesión
              </button>
              <button
                onClick={() => {
                  setAuthPromptOpen(false);
                  setIsRegisterOpen(true);
                }}
                className="w-full bg-[#0f4cff] hover:bg-[#0b3bcc] text-white font-bold py-3.5 rounded-xl transition cursor-pointer"
              >
                Crear Cuenta de Estudiante
              </button>
            </div>
          </div>
        </div>
      )}

      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      <StudentRegisterModal isOpen={isRegisterOpen} onClose={() => setIsRegisterOpen(false)} />
    </main>
  );
}