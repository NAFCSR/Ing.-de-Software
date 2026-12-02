'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { CARRERAS_DISPONIBLES } from '@/lib/constants/academico';
import {
  LogOut,
  FileText,
  X,
  Upload,
  CheckCircle2,
  Briefcase,
  Users,
  Clock,
} from 'lucide-react';

interface CompanyRecord {
  id: string;
  razon_social: string;
  rut_empresa: string;
  status: string;
}

interface CompanyInternship {
  id: string;
  titulo: string;
  area: string;
  modalidad: string;
  tipo_practica: string;
  descripcion: string;
  imagen_url: string | null;
  carreras_admitidas: string[] | null;
}

interface CompanyApplication {
  id: string;
  status: string;
  correo_director_carrera: string | null;
  certificado_alumno_regular_url: string | null;
  certificado_notas_url: string | null;
  carta_presentacion: string;
  profiles: {
    full_name: string;
    rut: string;
    email: string;
    career: string;
    university: string;
  } | null;
  internships: {
    titulo: string;
    tipo_practica: string;
  } | null;
}

export default function CompanyPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [company, setCompany] = useState<CompanyRecord | null>(null);
  const [internships, setInternships] = useState<CompanyInternship[]>([]);
  const [applications, setApplications] = useState<CompanyApplication[]>([]);
  const [selectedCarta, setSelectedCarta] = useState<CompanyApplication | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [newOffer, setNewOffer] = useState({
    titulo: '',
    area: 'Tecnología / Desarrollo',
    modalidad: 'Presencial',
    tipo_practica: 'I',
    descripcion: '',
    carreras_admitidas: [CARRERAS_DISPONIBLES[0]] as string[],
  });

  const fetchCompanySnapshot = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push('/');
      return null;
    }

    const { data: compData } = await supabase
      .from('companies')
      .select('*')
      .eq('user_id', user.id)
      .single();

    let offersData: CompanyInternship[] = [];
    let appsData: CompanyApplication[] = [];

    if (compData?.status === 'approved') {
      const { data: offers } = await supabase
        .from('internships')
        .select('*')
        .eq('company_id', compData.id)
        .order('created_at', { ascending: false });

      offersData = (offers as CompanyInternship[]) || [];

      if (offersData.length > 0) {
        const offerIds = offersData.map((o) => o.id);
        const { data: apps } = await supabase
          .from('applications')
          .select('*, profiles(full_name, rut, email, career, university), internships(titulo, tipo_practica)')
          .in('internship_id', offerIds)
          .order('created_at', { ascending: false });

        appsData = (apps as CompanyApplication[]) || [];
      }
    }

    return {
      compData: compData as CompanyRecord | null,
      offersData,
      appsData,
    };
  }, [router, supabase]);

  const reloadData = useCallback(async () => {
    const snapshot = await fetchCompanySnapshot();
    if (!snapshot) return;
    setCompany(snapshot.compData);
    setInternships(snapshot.offersData);
    setApplications(snapshot.appsData);
    setLoading(false);
  }, [fetchCompanySnapshot]);

  useEffect(() => {
    let active = true;
    fetchCompanySnapshot().then((snapshot) => {
      if (!active || !snapshot) return;
      setCompany(snapshot.compData);
      setInternships(snapshot.offersData);
      setApplications(snapshot.appsData);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchCompanySnapshot]);

  const toggleCarrera = (carrera: string) => {
    setNewOffer((prev) => {
      const exists = prev.carreras_admitidas.includes(carrera);
      return {
        ...prev,
        carreras_admitidas: exists
          ? prev.carreras_admitidas.filter((c) => c !== carrera)
          : [...prev.carreras_admitidas, carrera],
      };
    });
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || newOffer.carreras_admitidas.length === 0) return;

    setPublishing(true);
    let uploadedImageUrl: string | null = null;

    if (imageFile) {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${company.id}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from('practicas-imagenes')
        .upload(fileName, imageFile);

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage
          .from('practicas-imagenes')
          .getPublicUrl(fileName);
        uploadedImageUrl = publicUrlData.publicUrl;
      }
    }

    await supabase.from('internships').insert({
      company_id: company.id,
      ...newOffer,
      imagen_url: uploadedImageUrl,
    });

    setPublishing(false);
    setImageFile(null);
    setNewOffer({
      titulo: '',
      area: 'Tecnología / Desarrollo',
      modalidad: 'Presencial',
      tipo_practica: 'I',
      descripcion: '',
      carreras_admitidas: [CARRERAS_DISPONIBLES[0]],
    });
    reloadData();
  };

  const handleDecision = async (appId: string, status: 'accepted' | 'rejected') => {
    await supabase.from('applications').update({ status }).eq('id', appId);
    setSelectedCarta(null);
    reloadData();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f4cff] text-white flex items-center justify-center font-bold px-4 text-center">
        Cargando panel de empresa...
      </div>
    );
  }

  const pendingCount = applications.filter(
    (a) => a.status !== 'accepted' && a.status !== 'rejected'
  ).length;
  const acceptedCount = applications.filter((a) => a.status === 'accepted').length;

  const filteredApplications = applications.filter((app) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'accepted') return app.status === 'accepted';
    if (statusFilter === 'rejected') return app.status === 'rejected';
    return app.status !== 'accepted' && app.status !== 'rejected';
  });

  return (
    <main className="min-h-screen bg-[#0f4cff] text-white px-4 py-5 sm:p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* Cabecera */}
        <div className="bg-white/15 backdrop-blur-xl border border-white/25 p-5 sm:p-6 rounded-[24px] sm:rounded-[30px] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-black uppercase tracking-widest bg-[#ccff00] text-black px-3 py-0.5 rounded-full mb-1.5">
              Portal Empresa
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-white break-words">
              {company?.razon_social}
            </h1>
            <p className="text-xs sm:text-sm text-white/85 mt-0.5">
              RUT: {company?.rut_empresa} • Estado:{' '}
              <strong className="uppercase text-[#ccff00]">{company?.status}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full sm:w-auto bg-white text-black font-bold px-5 py-2.5 rounded-full text-xs sm:text-sm cursor-pointer hover:bg-[#ccff00] transition inline-flex items-center justify-center gap-2 shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>

        {company?.status !== 'approved' ? (
          <div className="bg-white text-black p-7 sm:p-10 rounded-[24px] sm:rounded-[30px] text-center max-w-xl mx-auto shadow-2xl">
            <h2 className="text-2xl font-black text-[#0f4cff] mb-2">Cuenta en Revisión</h2>
            <p className="text-sm sm:text-base text-gray-600">
              Tu empresa aún está pendiente de aprobación por la coordinación. Una vez aprobada, podrás publicar ofertas y recibir postulaciones.
            </p>
          </div>
        ) : (
          <>
            {/* KPIs rápidos */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4">
                <div className="flex items-center justify-between text-white/80 text-xs font-bold mb-1">
                  <span>Vacantes</span>
                  <Briefcase className="w-4 h-4 text-[#ccff00]" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-white">{internships.length}</p>
              </div>
              <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4">
                <div className="flex items-center justify-between text-white/80 text-xs font-bold mb-1">
                  <span>Postulantes</span>
                  <Users className="w-4 h-4 text-[#ccff00]" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-white">{applications.length}</p>
              </div>
              <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4">
                <div className="flex items-center justify-between text-white/80 text-xs font-bold mb-1">
                  <span>Por Revisar</span>
                  <Clock className="w-4 h-4 text-[#ccff00]" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-[#ccff00]">{pendingCount}</p>
              </div>
              <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4">
                <div className="flex items-center justify-between text-white/80 text-xs font-bold mb-1">
                  <span>Aceptados</span>
                  <CheckCircle2 className="w-4 h-4 text-[#ccff00]" />
                </div>
                <p className="text-2xl sm:text-3xl font-black text-white">{acceptedCount}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
              {/* Publicar Práctica */}
              <div className="bg-white text-black p-5 sm:p-6 md:p-8 rounded-[24px] sm:rounded-[30px] shadow-2xl">
                <h2 className="text-xl font-black text-[#0f4cff] mb-4">Publicar Nueva Práctica</h2>
                <form onSubmit={handleCreateOffer} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                      Título del Cargo *
                    </label>
                    <input
                      required
                      type="text"
                      value={newOffer.titulo}
                      onChange={(e) => setNewOffer({ ...newOffer, titulo: e.target.value })}
                      placeholder="Ej: Practicante Desarrollador Full-Stack"
                      className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                        Modalidad
                      </label>
                      <select
                        value={newOffer.modalidad}
                        onChange={(e) => setNewOffer({ ...newOffer, modalidad: e.target.value })}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm bg-white focus:outline-none focus:border-[#0f4cff]"
                      >
                        <option value="Presencial">Presencial</option>
                        <option value="Híbrida">Híbrida</option>
                        <option value="Remota">Remota</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                        Tipo Práctica
                      </label>
                      <select
                        value={newOffer.tipo_practica}
                        onChange={(e) =>
                          setNewOffer({ ...newOffer, tipo_practica: e.target.value })
                        }
                        className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm bg-white focus:outline-none focus:border-[#0f4cff]"
                      >
                        <option value="I">Práctica I</option>
                        <option value="II">Práctica II</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-bold uppercase mb-1 text-gray-700">
                      Imagen Referencial de la Práctica
                    </span>
                    <label className="flex items-center gap-2.5 w-full border border-dashed border-gray-300 hover:border-[#0f4cff] rounded-xl px-4 py-3 text-xs font-bold text-[#0f4cff] cursor-pointer bg-gray-50 transition">
                      {imageFile ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="text-emerald-700 truncate">{imageFile.name}</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 shrink-0" />
                          <span>Subir imagen opcional (PNG, JPG)</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase mb-1.5 text-gray-700">
                      Carreras Admitidas (Selecciona al menos 1) *
                    </label>
                    <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-xl p-2.5 space-y-1 bg-gray-50">
                      {CARRERAS_DISPONIBLES.map((carrera) => (
                        <label
                          key={carrera}
                          className="flex items-center gap-2.5 text-xs font-medium cursor-pointer py-1.5 px-2 rounded-lg hover:bg-white transition"
                        >
                          <input
                            type="checkbox"
                            checked={newOffer.carreras_admitidas.includes(carrera)}
                            onChange={() => toggleCarrera(carrera)}
                            className="accent-[#0f4cff] w-4 h-4 shrink-0"
                          />
                          <span>{carrera}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                      Descripción y Requisitos *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={newOffer.descripcion}
                      onChange={(e) => setNewOffer({ ...newOffer, descripcion: e.target.value })}
                      placeholder="Actividades a realizar, herramientas..."
                      className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff]"
                    />
                  </div>

                  <button
                    disabled={publishing}
                    type="submit"
                    className="w-full bg-[#0f4cff] text-white font-bold py-3.5 rounded-xl hover:bg-[#0b3bcc] transition cursor-pointer text-sm disabled:opacity-60"
                  >
                    {publishing ? 'Publicando vacante...' : 'Publicar Vacante'}
                  </button>
                </form>
              </div>

              {/* Mis Vacantes Publicadas */}
              <div className="bg-white/15 backdrop-blur-xl border border-white/25 p-5 sm:p-6 md:p-8 rounded-[24px] sm:rounded-[30px]">
                <h2 className="text-xl font-black text-[#ccff00] mb-4">
                  Mis Prácticas Publicadas ({internships.length})
                </h2>
                <div className="space-y-4">
                  {internships.length === 0 ? (
                    <p className="text-white/80 text-sm bg-white/10 rounded-2xl p-6 text-center">
                      Aún no has publicado vacantes.
                    </p>
                  ) : (
                    internships.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white/10 border border-white/20 p-4 rounded-2xl space-y-2"
                      >
                        {item.imagen_url && (
                          <img
                            src={item.imagen_url}
                            alt={item.titulo}
                            className="w-full h-32 object-cover rounded-xl mb-2"
                          />
                        )}
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="font-bold text-base">{item.titulo}</h3>
                          <span className="bg-[#ccff00] text-black text-xs font-black px-2.5 py-0.5 rounded-full shrink-0">
                            Práctica {item.tipo_practica}
                          </span>
                        </div>
                        <p className="text-xs text-white/75">{item.modalidad}</p>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {item.carreras_admitidas?.map((c) => (
                            <span
                              key={c}
                              className="bg-white/20 text-[10px] px-2 py-0.5 rounded-full"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Postulaciones Recibidas */}
            <div className="bg-white text-black p-5 sm:p-6 md:p-8 rounded-[24px] sm:rounded-[30px] shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <h2 className="text-xl font-black text-[#0f4cff]">
                  Estudiantes Postulantes ({filteredApplications.length})
                </h2>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {(
                    [
                      { key: 'all', label: 'Todos' },
                      { key: 'pending', label: 'Pendientes' },
                      { key: 'accepted', label: 'Aceptados' },
                      { key: 'rejected', label: 'Rechazados' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                        statusFilter === tab.key
                          ? 'bg-[#0f4cff] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredApplications.length === 0 ? (
                <p className="text-gray-500 text-sm py-8 text-center bg-gray-50 rounded-2xl">
                  {applications.length === 0
                    ? 'Ningún estudiante ha postulado todavía.'
                    : 'No hay postulantes en esta categoría.'}
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredApplications.map((app) => (
                    <div
                      key={app.id}
                      className="border border-gray-200 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold uppercase text-[#0f4cff] block">
                          Vacante: {app.internships?.titulo}
                        </span>
                        <h3 className="font-black text-lg text-gray-900">
                          {app.profiles?.full_name}
                        </h3>
                        <p className="text-xs text-gray-600 mt-0.5">
                          RUT: {app.profiles?.rut} • {app.profiles?.career} •{' '}
                          <strong>{app.profiles?.university}</strong>
                        </p>
                        <span
                          className={`inline-block mt-2 text-xs font-bold px-3 py-1 rounded-full ${
                            app.status === 'accepted'
                              ? 'bg-emerald-100 text-emerald-700'
                              : app.status === 'rejected'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          Estado:{' '}
                          {app.status === 'accepted'
                            ? 'Aceptado'
                            : app.status === 'rejected'
                            ? 'Rechazado'
                            : 'Pendiente de revisión'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedCarta(app)}
                        className="w-full md:w-auto bg-[#0f4cff] text-white font-bold px-4 py-3 rounded-xl text-sm hover:bg-[#0b3bcc] cursor-pointer shrink-0 transition"
                      >
                        Ver Documentos y Decidir
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Modal para leer la Carta de Presentación, Certificados PDF y Aceptar/Rechazar */}
        {selectedCarta && (
          <div
            onClick={() => setSelectedCarta(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white text-black rounded-[24px] sm:rounded-[30px] p-5 sm:p-8 max-w-xl w-full shadow-2xl relative max-h-[92dvh] overflow-y-auto animate-fadeIn"
            >
              <button
                type="button"
                onClick={() => setSelectedCarta(null)}
                aria-label="Cerrar"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-black flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="text-xl font-black text-[#0f4cff] mb-1 pr-10">
                Revisión de Postulante
              </h3>
              <p className="text-xs text-gray-600 mb-1">
                <strong>{selectedCarta.profiles?.full_name}</strong> (
                {selectedCarta.profiles?.university})
              </p>
              <p className="text-xs text-gray-600 mb-4 break-all">
                Correo Director de Carrera:{' '}
                <strong className="text-[#0f4cff]">
                  {selectedCarta.correo_director_carrera || 'No informado'}
                </strong>
              </p>

              {/* Enlaces directos a los 2 PDFs obligatorios */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {selectedCarta.certificado_alumno_regular_url ? (
                  <a
                    href={selectedCarta.certificado_alumno_regular_url}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-blue-50 border border-blue-200 text-[#0f4cff] font-bold text-xs px-4 py-3 rounded-xl text-center hover:bg-blue-100 transition inline-flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Cert. Alumno Regular (PDF)</span>
                  </a>
                ) : (
                  <span className="bg-gray-100 text-gray-400 text-xs px-4 py-3 rounded-xl text-center">
                    Sin Cert. Alumno Regular
                  </span>
                )}

                {selectedCarta.certificado_notas_url ? (
                  <a
                    href={selectedCarta.certificado_notas_url}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-blue-50 border border-blue-200 text-[#0f4cff] font-bold text-xs px-4 py-3 rounded-xl text-center hover:bg-blue-100 transition inline-flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Certificado de Notas (PDF)</span>
                  </a>
                ) : (
                  <span className="bg-gray-100 text-gray-400 text-xs px-4 py-3 rounded-xl text-center">
                    Sin Cert. de Notas
                  </span>
                )}
              </div>

              <div className="bg-gray-50 border border-gray-200 p-4 sm:p-5 rounded-2xl text-sm whitespace-pre-line leading-relaxed mb-6 break-words">
                {selectedCarta.carta_presentacion}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => handleDecision(selectedCarta.id, 'accepted')}
                  className="flex-1 bg-[#ccff00] hover:bg-[#b3e600] text-black font-black py-3.5 rounded-xl cursor-pointer border border-black/10 text-sm"
                >
                  ✓ Aceptar Estudiante
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(selectedCarta.id, 'rejected')}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 rounded-xl cursor-pointer text-sm"
                >
                  ✕ Rechazar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
