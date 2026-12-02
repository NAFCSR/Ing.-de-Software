'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { construirTextoCarta, descargarCartaPdf } from '@/lib/carta';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  FileText,
  Upload,
  CheckCircle2,
  Search,
  MapPin,
  LogOut,
  X,
  Download,
  Send,
} from 'lucide-react';

interface StudentProfile {
  id: string;
  full_name: string;
  rut: string;
  email: string;
  university: string;
  career: string;
}

interface StudentInternship {
  id: string;
  titulo: string;
  modalidad: string;
  tipo_practica: string;
  descripcion: string;
  imagen_url: string | null;
  carreras_admitidas: string[] | null;
  companies: {
    razon_social: string;
    rut_empresa: string;
    correo_contacto: string;
    status: string;
  } | null;
}

interface StudentApplication {
  id: string;
  internship_id: string;
  status: string;
  correo_director_carrera: string;
  certificado_alumno_regular_url: string | null;
  certificado_notas_url: string | null;
  created_at: string;
  internships: {
    titulo: string;
    modalidad: string;
    tipo_practica: string;
    companies: {
      razon_social: string;
      rut_empresa: string;
    } | null;
  } | null;
}

export default function StudentPanel() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [internships, setInternships] = useState<StudentInternship[]>([]);
  const [applications, setApplications] = useState<StudentApplication[]>([]);
  const [selectedOffer, setSelectedOffer] = useState<StudentInternship | null>(null);
  const [onlyMyCareer, setOnlyMyCareer] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'ok'; text: string } | null>(null);

  const [correoDirector, setCorreoDirector] = useState('');
  const [certAlumnoRegular, setCertAlumnoRegular] = useState<File | null>(null);
  const [certNotas, setCertNotas] = useState<File | null>(null);
  const [modalError, setModalError] = useState('');

  // PRAC-35: el límite de 3 cuenta solo las postulaciones activas
  // (las rechazadas o canceladas no ocupan cupo)
  const activeApplicationsCount = applications.filter(
    (application) => application.status !== 'rejected' && application.status !== 'cancelled'
  ).length;

  const fetchStudentSnapshot = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push('/');
      return null;
    }

    const [{ data: prof }, { data: offers }, { data: myApps }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase
        .from('internships')
        .select('*, companies!inner(razon_social, rut_empresa, correo_contacto, status)')
        .eq('companies.status', 'approved')
        .eq('activa', true)
        .order('created_at', { ascending: false }),
      supabase
        .from('applications')
        .select('*, internships(titulo, modalidad, tipo_practica, companies(razon_social, rut_empresa))')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    const resolvedProfile: StudentProfile = prof || {
      id: user.id,
      full_name: user.email?.split('@')[0] || 'Estudiante',
      rut: 'Sin RUT',
      email: user.email || '',
      university: 'Universidad no especificada',
      career: 'Ingeniería Civil en Computación / Informática',
    };

    return {
      resolvedProfile,
      offers: (offers as StudentInternship[]) || [],
      myApps: (myApps as StudentApplication[]) || [],
    };
  }, [router, supabase]);

  const reloadStudentData = useCallback(async () => {
    const snapshot = await fetchStudentSnapshot();
    if (!snapshot) return;
    setProfile(snapshot.resolvedProfile);
    setInternships(snapshot.offers);
    setApplications(snapshot.myApps);
  }, [fetchStudentSnapshot]);

  useEffect(() => {
    let active = true;
    fetchStudentSnapshot().then((snapshot) => {
      if (!active || !snapshot) return;
      setProfile(snapshot.resolvedProfile);
      setInternships(snapshot.offers);
      setApplications(snapshot.myApps);
    });
    return () => {
      active = false;
    };
  }, [fetchStudentSnapshot]);

  const openApplicationModal = (offer: StudentInternship) => {
    setSelectedOffer(offer);
    setCorreoDirector('');
    setCertAlumnoRegular(null);
    setCertNotas(null);
    setModalError('');
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<File | null>>
  ) => {
    setModalError('');
    const file = e.target.files?.[0] || null;
    if (!file) {
      setter(null);
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setModalError('Solo se permiten archivos en formato PDF (.pdf).');
      e.target.value = '';
      setter(null);
      return;
    }
    setter(file);
  };

  // PRAC-34: el texto de la carta se arma en lib/carta.ts
  const buildCartaText = (offer: StudentInternship) =>
    construirTextoCarta(profile, offer, correoDirector);

  const uploadPdfDocument = async (file: File, prefix: string): Promise<string> => {
    if (!profile) throw new Error('Perfil no cargado');
    const fileName = `${profile.id}/${prefix}-${Date.now()}.pdf`;
    const { error: uploadError } = await supabase.storage
      .from('documentos-estudiantes')
      .upload(fileName, file, { contentType: 'application/pdf' });

    if (uploadError) {
      throw new Error(`Error subiendo ${prefix}: ${uploadError.message}`);
    }

    const { data } = supabase.storage
      .from('documentos-estudiantes')
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  const handleApplyWithLetter = async () => {
    if (!profile || !selectedOffer) return;
    setModalError('');
    setFeedback(null);

    if (activeApplicationsCount >= 3) {
      setModalError('Ya alcanzaste el límite máximo de 3 postulaciones.');
      return;
    }

    if (!correoDirector.trim() || !/\S+@\S+\.\S+/.test(correoDirector.trim())) {
      setModalError('Debes ingresar un correo válido del Director de Carrera.');
      return;
    }

    if (!certAlumnoRegular || !certNotas) {
      setModalError('Debes adjuntar ambos documentos en formato PDF (Alumno Regular y Notas).');
      return;
    }

    const isCompatible =
      !selectedOffer.carreras_admitidas?.length ||
      selectedOffer.carreras_admitidas.includes(profile.career);

    if (!isCompatible) {
      setModalError('Tu carrera no está habilitada para esta práctica.');
      return;
    }

    setSubmitting(true);
    try {
      const [alumnoRegularUrl, notasUrl] = await Promise.all([
        uploadPdfDocument(certAlumnoRegular, 'alumno-regular'),
        uploadPdfDocument(certNotas, 'certificado-notas'),
      ]);

      const cartaTexto = buildCartaText(selectedOffer);

      const { error } = await supabase.from('applications').insert({
        student_id: profile.id,
        internship_id: selectedOffer.id,
        carta_presentacion: cartaTexto,
        correo_director_carrera: correoDirector.trim(),
        certificado_alumno_regular_url: alumnoRegularUrl,
        certificado_notas_url: notasUrl,
      });

      if (error) {
        throw new Error(error.message);
      }

      setFeedback({
        type: 'ok',
        text: '¡Postulación, Carta de Presentación y Certificados PDF enviados correctamente!',
      });
      setSelectedOffer(null);
      reloadStudentData();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Ocurrió un error al enviar la postulación.';
      setModalError(message);
    } finally {
      setSubmitting(false);
    }
  };

  // PRAC-34: la descarga del PDF se hace con la función de lib/carta.ts
  const handleDownloadPdf = async (offer: StudentInternship) => {
    setLoadingPdf(true);
    try {
      const nombreEmpresa = (offer.companies?.razon_social || 'Practica').replace(/\s+/g, '_');
      await descargarCartaPdf('carta-pdf-preview', `Carta_Presentacion_${nombreEmpresa}.pdf`);
    } catch (err) {
      console.error('Error generando PDF:', err);
      alert('No se pudo descargar el PDF. Intenta nuevamente.');
    } finally {
      setLoadingPdf(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  if (!profile) {
    return (
      <div className="min-h-screen bg-white text-[#0f4cff] flex items-center justify-center font-bold px-4 text-center">
        Cargando portal del estudiante...
      </div>
    );
  }

  const alreadyAppliedIds = applications.map((a) => a.internship_id);

  const visibleInternships = internships.filter((offer) => {
    const matchesCareer =
      !onlyMyCareer ||
      !offer.carreras_admitidas?.length ||
      offer.carreras_admitidas.includes(profile.career);
    if (!matchesCareer) return false;

    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return [
      offer.titulo,
      offer.descripcion,
      offer.modalidad,
      offer.companies?.razon_social || '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(query);
  });

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Barra superior blanca */}
      <header className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3.5 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex justify-between items-center gap-3">
          <div className="flex bg-gray-100 rounded-full overflow-hidden font-black text-xs sm:text-sm border border-gray-200 shrink-0">
            <Link
              href="/practicas"
              className="bg-white text-black px-3.5 sm:px-5 py-2 rounded-l-full hover:bg-gray-50"
            >
              PRACTI
            </Link>
            <Link
              href="/"
              className="bg-[#ccff00] text-black px-3.5 sm:px-5 py-2 rounded-full -ml-2.5 sm:-ml-3 relative z-10 border-2 border-white"
            >
              FLOW
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/practicas"
              className="hidden sm:inline-flex text-xs font-bold text-gray-700 hover:text-[#0f4cff] px-3.5 py-2 rounded-full border border-gray-200 hover:bg-gray-50 transition"
            >
              Catálogo Público
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="bg-gray-900 text-white font-bold px-4 sm:px-5 py-2 rounded-full text-xs hover:bg-[#0f4cff] transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-5 sm:p-6 md:p-10 space-y-6 sm:space-y-8">
        {/* 1. PERFIL DEL ESTUDIANTE */}
        <div className="bg-white border border-gray-200 p-5 sm:p-6 md:p-8 rounded-[24px] sm:rounded-[30px] shadow-sm flex flex-col md:flex-row items-center justify-between gap-5 sm:gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-5 w-full md:w-auto">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#0f4cff] text-white font-black text-2xl sm:text-3xl flex items-center justify-center shrink-0 ring-4 ring-[#ccff00]/60">
              {profile.full_name?.substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <span className="inline-block text-[11px] font-black uppercase text-[#0f4cff] bg-blue-50 px-3 py-1 rounded-full">
                {profile.university}
              </span>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900 mt-1.5 break-words">
                {profile.full_name}
              </h1>
              <p className="text-gray-600 font-semibold text-sm">{profile.career}</p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-x-3 gap-y-1 mt-1.5 text-xs text-gray-500">
                <span>RUT: {profile.rut}</span>
                <span className="hidden sm:inline">•</span>
                <span className="break-all">{profile.email}</span>
              </div>
            </div>
          </div>

          <div className="bg-[#ccff00] px-5 py-4 rounded-2xl text-center border border-lime-300 shrink-0 w-full md:w-56">
            <p className="text-[11px] text-gray-800 uppercase font-black tracking-wide">
              Postulaciones Activas
            </p>
            <p className="text-black font-black text-3xl leading-tight mt-0.5">
              {activeApplicationsCount} / 3
            </p>
            <div className="grid grid-cols-3 gap-1.5 mt-2.5">
              {[0, 1, 2].map((slot) => (
                <div
                  key={slot}
                  className={`h-1.5 rounded-full transition-colors ${
                    slot < activeApplicationsCount ? 'bg-black' : 'bg-black/15'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-2xl font-bold text-sm ${
              feedback.type === 'error'
                ? 'bg-red-50 border border-red-200 text-red-700'
                : 'bg-[#ccff00] text-black border border-lime-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* 2. MIS POSTULACIONES ENVIADAS */}
        <section className="bg-white border border-gray-200 rounded-[24px] sm:rounded-[30px] p-5 sm:p-6 md:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-5">
            <h2 className="text-lg sm:text-xl font-black text-gray-900">
              Mis Postulaciones (activas: {activeApplicationsCount}/3)
            </h2>
            <span className="text-xs font-semibold text-gray-500">
              Estado actualizado por cada empresa
            </span>
          </div>

          {applications.length === 0 ? (
            <p className="text-gray-500 text-sm py-8 px-4 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              Aún no has postulado a ninguna práctica. Selecciona una oferta compatible abajo para subir tus PDFs y postular.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="border border-gray-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between bg-gray-50/70"
                >
                  <div>
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <span className="text-xs font-black uppercase text-[#0f4cff] break-words">
                        {app.internships?.companies?.razon_social}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${
                          app.status === 'accepted'
                            ? 'bg-emerald-100 text-emerald-700'
                            : app.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {app.status === 'accepted'
                          ? '✓ Aceptada'
                          : app.status === 'rejected'
                          ? '✕ Rechazada'
                          : '⏳ Pendiente'}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-gray-900">
                      {app.internships?.titulo}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      {app.internships?.modalidad} • Práctica {app.internships?.tipo_practica}
                    </p>
                    <p className="text-[11px] text-gray-600 mt-2 break-all">
                      Director Carrera:{' '}
                      <span className="font-semibold">{app.correo_director_carrera}</span>
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-200 space-y-2">
                    <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                      {app.certificado_alumno_regular_url && (
                        <a
                          href={app.certificado_alumno_regular_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 bg-blue-50 text-[#0f4cff] px-2.5 py-1 rounded-lg hover:bg-blue-100 transition"
                        >
                          <FileText className="w-3 h-3" />
                          <span>Alumno Regular</span>
                        </a>
                      )}
                      {app.certificado_notas_url && (
                        <a
                          href={app.certificado_notas_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 bg-blue-50 text-[#0f4cff] px-2.5 py-1 rounded-lg hover:bg-blue-100 transition"
                        >
                          <FileText className="w-3 h-3" />
                          <span>Cert. Notas</span>
                        </a>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Enviada el {new Date(app.created_at).toLocaleDateString('es-CL')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. CATÁLOGO DE PRÁCTICAS COMPATIBLES */}
        <section className="bg-white border border-gray-200 rounded-[24px] sm:rounded-[30px] p-5 sm:p-6 md:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-gray-900">
                Prácticas Disponibles ({visibleInternships.length})
              </h2>
              <p className="text-xs text-gray-500">
                Solo puedes postular a vacantes que admitan tu carrera ({profile.career}).
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar cargo o empresa..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-3 py-2 text-base sm:text-xs focus:outline-none focus:bg-white focus:border-[#0f4cff]"
                />
              </div>

              <div className="flex bg-gray-100 p-1 rounded-xl text-xs font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => setOnlyMyCareer(true)}
                  className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-lg transition cursor-pointer ${
                    onlyMyCareer ? 'bg-[#0f4cff] text-white shadow-xs' : 'text-gray-600'
                  }`}
                >
                  Para mi carrera
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyMyCareer(false)}
                  className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-lg transition cursor-pointer ${
                    !onlyMyCareer ? 'bg-[#0f4cff] text-white shadow-xs' : 'text-gray-600'
                  }`}
                >
                  Ver todas
                </button>
              </div>
            </div>
          </div>

          {visibleInternships.length === 0 ? (
            <p className="text-gray-500 text-sm py-8 px-4 text-center bg-gray-50 rounded-2xl">
              No hay ofertas disponibles en esta vista por el momento.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {visibleInternships.map((offer) => {
                const isApplied = alreadyAppliedIds.includes(offer.id);
                const limitReached = activeApplicationsCount >= 3;
                const isCareerAllowed =
                  !offer.carreras_admitidas?.length ||
                  offer.carreras_admitidas.includes(profile.career);

                return (
                  <div
                    key={offer.id}
                    className="border border-gray-200 rounded-2xl overflow-hidden flex flex-col justify-between bg-white hover:shadow-md transition"
                  >
                    <div>
                      {offer.imagen_url ? (
                        <img
                          src={offer.imagen_url}
                          alt={offer.titulo}
                          className="w-full h-40 object-cover"
                        />
                      ) : (
                        <div className="w-full h-32 bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center text-[#0f4cff] font-black text-lg px-4 text-center">
                          {offer.companies?.razon_social}
                        </div>
                      )}

                      <div className="p-5">
                        <div className="flex justify-between items-center gap-2 mb-2">
                          <span className="text-xs font-black text-[#0f4cff] uppercase truncate">
                            {offer.companies?.razon_social}
                          </span>
                          <span className="bg-[#ccff00] text-black text-[11px] font-black px-2.5 py-0.5 rounded-full shrink-0">
                            Práctica {offer.tipo_practica}
                          </span>
                        </div>
                        <h3 className="text-base font-black text-gray-900">{offer.titulo}</h3>
                        <p className="inline-flex items-center gap-1 text-xs text-gray-500 mt-1">
                          <MapPin className="w-3 h-3 text-[#0f4cff]" />
                          <span>{offer.modalidad}</span>
                        </p>
                        <p className="text-sm text-gray-600 mt-2 line-clamp-3">
                          {offer.descripcion}
                        </p>

                        {offer.carreras_admitidas && offer.carreras_admitidas.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1">
                            {offer.carreras_admitidas.map((c) => (
                              <span
                                key={c}
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  c === profile.career
                                    ? 'bg-blue-100 text-[#0f4cff]'
                                    : 'bg-gray-100 text-gray-600'
                                }`}
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-5 pt-0">
                      <button
                        type="button"
                        disabled={isApplied || limitReached || !isCareerAllowed}
                        onClick={() => openApplicationModal(offer)}
                        className={`w-full font-bold py-3 rounded-xl text-sm transition ${
                          isApplied
                            ? 'bg-emerald-100 text-emerald-700 cursor-not-allowed'
                            : !isCareerAllowed
                            ? 'bg-red-50 text-red-500 border border-red-200 cursor-not-allowed'
                            : limitReached
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                            : 'bg-[#0f4cff] text-white hover:bg-[#0b3bcc] cursor-pointer'
                        }`}
                      >
                        {isApplied
                          ? '✓ Ya postulaste'
                          : !isCareerAllowed
                          ? 'Carrera no admitida'
                          : limitReached
                          ? 'Límite de 3 alcanzado'
                          : 'Adjuntar Documentos y Postular'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. MODAL DE DOCUMENTOS OBLIGATORIOS + CARTA DE PRESENTACIÓN */}
        {selectedOffer && (
          <div
            onClick={() => setSelectedOffer(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white text-gray-900 rounded-[24px] sm:rounded-[30px] p-4 sm:p-6 md:p-8 max-w-2xl w-full shadow-2xl relative max-h-[92dvh] overflow-y-auto animate-fadeIn"
            >
              <button
                type="button"
                onClick={() => setSelectedOffer(null)}
                aria-label="Cerrar"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-black flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="text-xl sm:text-2xl font-black text-[#0f4cff] mb-1 pr-10">
                Postulación y Documentación
              </h3>
              <p className="text-sm text-gray-600 mb-5">
                Completa los respaldos obligatorios para postular a{' '}
                <strong>{selectedOffer.companies?.razon_social}</strong>.
              </p>

              {/* Formulario de documentos PDF + Director de Carrera */}
              <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 sm:p-5 space-y-4 mb-5">
                <div>
                  <label className="block text-xs font-black uppercase text-gray-800 mb-1">
                    Correo del Director/a de Carrera *
                  </label>
                  <input
                    type="email"
                    required
                    value={correoDirector}
                    onChange={(e) => setCorreoDirector(e.target.value)}
                    placeholder="director.carrera@universidad.cl"
                    className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <label className="block bg-white border border-dashed border-blue-300 hover:border-[#0f4cff] rounded-xl p-3.5 cursor-pointer transition">
                    <span className="block text-xs font-black uppercase text-gray-800 mb-1.5">
                      1. Cert. Alumno Regular (PDF) *
                    </span>
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0f4cff]">
                      {certAlumnoRegular ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="text-emerald-700 truncate">
                            {certAlumnoRegular.name}
                          </span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 shrink-0" />
                          <span>Seleccionar archivo PDF</span>
                        </>
                      )}
                    </div>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={(e) => handleFileChange(e, setCertAlumnoRegular)}
                      className="sr-only"
                    />
                  </label>

                  <label className="block bg-white border border-dashed border-blue-300 hover:border-[#0f4cff] rounded-xl p-3.5 cursor-pointer transition">
                    <span className="block text-xs font-black uppercase text-gray-800 mb-1.5">
                      2. Certificado de Notas (PDF) *
                    </span>
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0f4cff]">
                      {certNotas ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="text-emerald-700 truncate">{certNotas.name}</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 shrink-0" />
                          <span>Seleccionar archivo PDF</span>
                        </>
                      )}
                    </div>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={(e) => handleFileChange(e, setCertNotas)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {/* Vista previa de Carta de Presentación con colores HEX puros (compatibilidad html2pdf) */}
              <div
                id="carta-pdf-preview"
                style={{
                  backgroundColor: '#ffffff',
                  color: '#111827',
                  border: '1px solid #d1d5db',
                  borderRadius: '16px',
                  padding: '20px',
                  fontFamily: 'Arial, sans-serif',
                  fontSize: '13px',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-line',
                  wordBreak: 'break-word',
                }}
                className="mb-5"
              >
                <div
                  style={{
                    borderBottom: '2px solid #0f4cff',
                    paddingBottom: '10px',
                    marginBottom: '14px',
                  }}
                >
                  <strong style={{ color: '#0f4cff', fontSize: '15px' }}>
                    {profile.university}
                  </strong>
                  <div style={{ fontSize: '11px', color: '#4b5563' }}>
                    Dirección de Prácticas Profesionales • Carta de Presentación
                  </div>
                </div>
                {buildCartaText(selectedOffer)}
              </div>

              {modalError && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-bold">
                  ⚠️ {modalError}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selectedOffer)}
                  disabled={loadingPdf}
                  className="bg-gray-900 text-white font-bold px-5 py-3.5 rounded-xl hover:bg-gray-800 transition cursor-pointer text-sm inline-flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>{loadingPdf ? 'Generando PDF...' : 'Descargar Carta PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleApplyWithLetter}
                  disabled={submitting || !certAlumnoRegular || !certNotas || !correoDirector.trim()}
                  className={`flex-1 font-black py-3.5 px-5 rounded-xl shadow-md transition text-sm inline-flex items-center justify-center gap-2 ${
                    submitting || !certAlumnoRegular || !certNotas || !correoDirector.trim()
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-[#ccff00] hover:bg-[#b3e600] text-black cursor-pointer border border-black/10'
                  }`}
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Subiendo PDFs y enviando...'
                      : 'Confirmar y Enviar Postulación'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
