'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Search, MapPin, Briefcase, Sparkles, X, ArrowRight } from 'lucide-react';
import Header from '@/components/landing/Header';
import LoginModal from '@/components/landing/LoginModal';
import StudentRegisterModal from '@/components/landing/StudentRegisterModal';

interface PublicInternship {
  id: string;
  titulo: string;
  modalidad: string;
  tipo_practica: string;
  descripcion: string;
  imagen_url: string | null;
  carreras_admitidas: string[] | null;
  companies: {
    razon_social: string;
    status: string;
  } | null;
}

export default function PublicInternshipsPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [internships, setInternships] = useState<PublicInternship[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalidadFilter, setModalidadFilter] = useState<string>('Todas');
  const [tipoFilter, setTipoFilter] = useState<string>('Todos');
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchOffers = async () => {
      const { data } = await supabase
        .from('internships')
        .select('*, companies!inner(razon_social, status)')
        .eq('companies.status', 'approved')
        .eq('activa', true)
        .order('created_at', { ascending: false });

      if (active) {
        setInternships((data as PublicInternship[]) || []);
        setLoading(false);
      }
    };
    fetchOffers();
    return () => {
      active = false;
    };
  }, [supabase]);

  const handleSelectOffer = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      router.push('/estudiante');
    } else {
      setAuthPromptOpen(true);
    }
  };

  const filteredInternships = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return internships.filter((offer) => {
      const matchesModalidad =
        modalidadFilter === 'Todas' || offer.modalidad === modalidadFilter;
      const matchesTipo =
        tipoFilter === 'Todos' || offer.tipo_practica === tipoFilter;
      if (!matchesModalidad || !matchesTipo) return false;
      if (!query) return true;

      const haystack = [
        offer.titulo,
        offer.descripcion,
        offer.companies?.razon_social || '',
        ...(offer.carreras_admitidas || []),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [internships, searchQuery, modalidadFilter, tipoFilter]);

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <Header variant="light" />
      </div>

      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
        {/* Encabezado y barra de búsqueda/filtros */}
        <div className="bg-white border border-gray-200 rounded-[24px] sm:rounded-[32px] p-5 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 bg-[#ccff00] text-black text-[11px] font-black px-3.5 py-1 rounded-full uppercase border border-lime-300">
                <Sparkles className="w-3.5 h-3.5" />
                Catálogo Oficial
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black mt-3 tracking-tight text-gray-900">
                Prácticas Disponibles
              </h1>
              <p className="text-gray-600 mt-1.5 text-sm sm:text-base max-w-2xl">
                Explora vacantes activas de empresas validadas. Selecciona una oferta para postular con tu carta oficial.
              </p>
            </div>

            {!loading && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 text-left sm:text-right shrink-0 self-start sm:self-center">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#0f4cff]">
                  Vacantes Activas
                </p>
                <p className="text-2xl font-black text-gray-900 leading-tight">
                  {filteredInternships.length}
                </p>
              </div>
            )}
          </div>

          {/* Buscador y chips móviles */}
          <div className="space-y-3 pt-1">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por cargo, empresa o carrera..."
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 pr-4 py-3 text-base sm:text-sm focus:outline-none focus:bg-white focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15 transition"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Modalidad chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {['Todas', 'Presencial', 'Híbrida', 'Remota'].map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => setModalidadFilter(mod)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                      modalidadFilter === mod
                        ? 'bg-[#0f4cff] text-white shadow-sm'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {mod}
                  </button>
                ))}
              </div>

              {/* Tipo práctica chips */}
              <div className="flex items-center gap-1.5">
                {['Todos', 'I', 'II'].map((tipo) => (
                  <button
                    key={tipo}
                    type="button"
                    onClick={() => setTipoFilter(tipo)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                      tipoFilter === tipo
                        ? 'bg-[#ccff00] text-black border border-black/15 shadow-sm'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {tipo === 'Todos' ? 'Práctica I y II' : `Práctica ${tipo}`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Grilla de resultados */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="bg-white border border-gray-200 rounded-[26px] h-80 animate-pulse p-5 flex flex-col justify-between"
              >
                <div className="h-32 bg-gray-100 rounded-2xl" />
                <div className="space-y-2.5">
                  <div className="h-4 bg-gray-100 rounded-full w-1/2" />
                  <div className="h-5 bg-gray-100 rounded-full w-4/5" />
                  <div className="h-3 bg-gray-100 rounded-full w-full" />
                </div>
                <div className="h-11 bg-gray-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredInternships.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-[28px] p-8 sm:p-12 text-center shadow-sm">
            <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="font-black text-lg text-gray-900">
              {internships.length === 0
                ? 'Aún no hay prácticas publicadas.'
                : 'No encontramos prácticas con esos filtros.'}
            </p>
            <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
              {internships.length === 0
                ? 'Vuelve pronto o registra una empresa para publicar vacantes.'
                : 'Prueba limpiando la búsqueda o cambiando la modalidad seleccionada.'}
            </p>
            {internships.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setModalidadFilter('Todas');
                  setTipoFilter('Todos');
                }}
                className="mt-4 bg-[#0f4cff] text-white font-bold text-xs px-5 py-2.5 rounded-full hover:bg-[#0b3bcc] transition cursor-pointer"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredInternships.map((offer) => {
              const carreras = offer.carreras_admitidas || [];
              const extraCarreras = carreras.length > 3 ? carreras.length - 3 : 0;

              return (
                <article
                  key={offer.id}
                  onClick={handleSelectOffer}
                  className="bg-white border border-gray-200 text-gray-900 rounded-[26px] sm:rounded-[30px] overflow-hidden shadow-sm hover:shadow-xl flex flex-col justify-between cursor-pointer md:hover:-translate-y-1 transition-all"
                >
                  <div>
                    {offer.imagen_url ? (
                      <img
                        src={offer.imagen_url}
                        alt={offer.titulo}
                        className="w-full h-40 sm:h-44 object-cover"
                      />
                    ) : (
                      <div className="w-full h-32 sm:h-36 bg-gradient-to-br from-[#0f4cff] to-blue-700 flex items-center justify-center text-[#ccff00] font-black text-lg sm:text-xl px-5 text-center">
                        {offer.companies?.razon_social}
                      </div>
                    )}

                    <div className="p-5 sm:p-6">
                      <div className="flex justify-between items-center gap-2 mb-2">
                        <span className="text-xs font-black text-[#0f4cff] uppercase truncate">
                          {offer.companies?.razon_social}
                        </span>
                        <span className="bg-[#ccff00] text-black text-[11px] font-black px-2.5 py-0.5 rounded-full shrink-0 border border-black/10">
                          Práctica {offer.tipo_practica}
                        </span>
                      </div>

                      <h2 className="text-lg font-black leading-snug text-gray-900">
                        {offer.titulo}
                      </h2>

                      <div className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 mt-1.5 bg-gray-100 px-2.5 py-0.5 rounded-full">
                        <MapPin className="w-3 h-3 text-[#0f4cff]" />
                        <span>{offer.modalidad}</span>
                      </div>

                      <p className="text-sm text-gray-600 mt-3 line-clamp-3 leading-relaxed">
                        {offer.descripcion}
                      </p>

                      {carreras.length > 0 && (
                        <div className="mt-4">
                          <p className="text-[10px] font-bold uppercase text-gray-400 mb-1.5">
                            Carreras admitidas:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {carreras.slice(0, 3).map((c) => (
                              <span
                                key={c}
                                className="bg-gray-100 text-gray-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                              >
                                {c}
                              </span>
                            ))}
                            {extraCarreras > 0 && (
                              <span className="bg-blue-50 text-[#0f4cff] text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                                +{extraCarreras} más
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 pb-5 sm:pb-6">
                    <button
                      type="button"
                      className="w-full bg-[#0f4cff] text-white font-bold py-3 rounded-xl hover:bg-[#0b3bcc] transition text-sm cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Postular a esta Práctica</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal que pide Registro o Inicio de Sesión */}
      {authPromptOpen && (
        <div
          onClick={() => setAuthPromptOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-gray-900 rounded-[24px] sm:rounded-[30px] p-6 sm:p-8 max-w-md w-full shadow-2xl relative text-center max-h-[92dvh] overflow-y-auto animate-fadeIn"
          >
            <button
              type="button"
              onClick={() => setAuthPromptOpen(false)}
              aria-label="Cerrar"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-black flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-2xl font-black text-[#0f4cff] mb-2">
              ¡Inicia sesión para postular!
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              Para enviar tu Carta de Presentación a esta práctica necesitas ingresar con tu cuenta de estudiante o crear una nueva.
            </p>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setAuthPromptOpen(false);
                  setIsLoginOpen(true);
                }}
                className="w-full bg-[#ccff00] hover:bg-[#b3e600] text-black font-black py-3.5 rounded-xl transition cursor-pointer border border-black/10"
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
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
