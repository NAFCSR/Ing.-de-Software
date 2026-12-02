'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { CARRERAS_DISPONIBLES } from '@/lib/constants/academico';

export default function CompanyPage() {
  const supabase = createClient();
  const router = useRouter();
  const [company, setCompany] = useState<any>(null);
  const [internships, setInternships] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [selectedCarta, setSelectedCarta] = useState<any>(null);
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

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/');
      return;
    }

    const { data: compData } = await supabase
      .from('companies')
      .select('*')
      .eq('user_id', user.id)
      .single();

    setCompany(compData);

    if (compData?.status === 'approved') {
      const { data: offers } = await supabase
        .from('internships')
        .select('*')
        .eq('company_id', compData.id)
        .order('created_at', { ascending: false });

      setInternships(offers || []);

      if (offers && offers.length > 0) {
        const offerIds = offers.map((o) => o.id);
        const { data: apps } = await supabase
          .from('applications')
          .select('*, profiles(full_name, rut, email, career, university), internships(titulo, tipo_practica)')
          .in('internship_id', offerIds)
          .order('created_at', { ascending: false });

        setApplications(apps || []);
      } else {
        setApplications([]);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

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
    loadData();
  };

  const handleDecision = async (appId: string, status: 'accepted' | 'rejected') => {
    await supabase.from('applications').update({ status }).eq('id', appId);
    setSelectedCarta(null);
    loadData();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f4cff] text-white flex items-center justify-center font-bold">
        Cargando panel de empresa...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#0f4cff] text-white p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="bg-white/15 backdrop-blur-xl border border-white/25 p-6 rounded-[30px] flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black text-[#ccff00]">{company?.razon_social}</h1>
            <p className="text-sm text-white/80">
              RUT: {company?.rut_empresa} • Estado: <strong className="uppercase">{company?.status}</strong>
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="bg-white text-black font-bold px-5 py-2.5 rounded-full text-sm cursor-pointer hover:bg-[#ccff00] transition"
          >
            Cerrar Sesión
          </button>
        </div>

        {company?.status !== 'approved' ? (
          <div className="bg-white text-black p-10 rounded-[30px] text-center max-w-xl mx-auto shadow-2xl">
            <h2 className="text-2xl font-black text-[#0f4cff] mb-2">Cuenta en Revisión</h2>
            <p className="text-gray-600">
              Tu empresa aún está pendiente de aprobación por la coordinación. Una vez aprobada, podrás publicar ofertas y recibir postulaciones.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Publicar Práctica */}
              <div className="bg-white text-black p-6 md:p-8 rounded-[30px] shadow-2xl">
                <h2 className="text-xl font-black text-[#0f4cff] mb-4">Publicar Nueva Práctica</h2>
                <form onSubmit={handleCreateOffer} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase mb-1">Título del Cargo *</label>
                    <input
                      required
                      type="text"
                      value={newOffer.titulo}
                      onChange={(e) => setNewOffer({ ...newOffer, titulo: e.target.value })}
                      placeholder="Ej: Practicante Desarrollador Full-Stack"
                      className="w-full border border-gray-300 rounded-xl px-4 py-2.5"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase mb-1">Modalidad</label>
                      <select
                        value={newOffer.modalidad}
                        onChange={(e) => setNewOffer({ ...newOffer, modalidad: e.target.value })}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2.5 bg-white"
                      >
                        <option value="Presencial">Presencial</option>
                        <option value="Híbrida">Híbrida</option>
                        <option value="Remota">Remota</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase mb-1">Tipo Práctica</label>
                      <select
                        value={newOffer.tipo_practica}
                        onChange={(e) => setNewOffer({ ...newOffer, tipo_practica: e.target.value })}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2.5 bg-white"
                      >
                        <option value="I">Práctica I</option>
                        <option value="II">Práctica II</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase mb-1">Imagen Referencial de la Práctica</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#0f4cff] file:text-white file:font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase mb-1.5">
                      Carreras Admitidas (Selecciona al menos 1) *
                    </label>
                    <div className="max-h-36 overflow-y-auto border border-gray-200 rounded-xl p-3 space-y-1.5 bg-gray-50">
                      {CARRERAS_DISPONIBLES.map((carrera) => (
                        <label key={carrera} className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newOffer.carreras_admitidas.includes(carrera)}
                            onChange={() => toggleCarrera(carrera)}
                            className="accent-[#0f4cff] w-4 h-4"
                          />
                          <span>{carrera}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase mb-1">Descripción y Requisitos *</label>
                    <textarea
                      required
                      rows={3}
                      value={newOffer.descripcion}
                      onChange={(e) => setNewOffer({ ...newOffer, descripcion: e.target.value })}
                      placeholder="Actividades a realizar, herramientas..."
                      className="w-full border border-gray-300 rounded-xl px-4 py-2.5"
                    />
                  </div>

                  <button
                    disabled={publishing}
                    type="submit"
                    className="w-full bg-[#0f4cff] text-white font-bold py-3.5 rounded-xl hover:bg-[#0b3bcc] transition cursor-pointer"
                  >
                    {publishing ? 'Publicando vacante...' : 'Publicar Vacante'}
                  </button>
                </form>
              </div>

              {/* Mis Vacantes Publicadas */}
              <div className="bg-white/15 backdrop-blur-xl border border-white/25 p-6 md:p-8 rounded-[30px]">
                <h2 className="text-xl font-black text-[#ccff00] mb-4">
                  Mis Prácticas Publicadas ({internships.length})
                </h2>
                <div className="space-y-4">
                  {internships.length === 0 ? (
                    <p className="text-white/70 text-sm">Aún no has publicado vacantes.</p>
                  ) : (
                    internships.map((item) => (
                      <div key={item.id} className="bg-white/10 border border-white/20 p-4 rounded-2xl space-y-2">
                        {item.imagen_url && (
                          <img src={item.imagen_url} alt={item.titulo} className="w-full h-32 object-cover rounded-xl mb-2" />
                        )}
                        <div className="flex justify-between items-start">
                          <h3 className="font-bold">{item.titulo}</h3>
                          <span className="bg-[#ccff00] text-black text-xs font-black px-2.5 py-0.5 rounded-full">
                            Práctica {item.tipo_practica}
                          </span>
                        </div>
                        <p className="text-xs text-white/70">{item.modalidad}</p>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {item.carreras_admitidas?.map((c: string) => (
                            <span key={c} className="bg-white/20 text-[10px] px-2 py-0.5 rounded-full">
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
            <div className="bg-white text-black p-6 md:p-8 rounded-[30px] shadow-2xl">
              <h2 className="text-xl font-black text-[#0f4cff] mb-4">
                Estudiantes Postulantes ({applications.length})
              </h2>
              {applications.length === 0 ? (
                <p className="text-gray-500 text-sm">Ningún estudiante ha postulado todavía.</p>
              ) : (
                <div className="space-y-4">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="border border-gray-200 rounded-2xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                    >
                      <div>
                        <span className="text-xs font-bold uppercase text-[#0f4cff]">
                          Vacante: {app.internships?.titulo}
                        </span>
                        <h3 className="font-black text-lg">{app.profiles?.full_name}</h3>
                        <p className="text-xs text-gray-600">
                          RUT: {app.profiles?.rut} • {app.profiles?.career} • <strong>{app.profiles?.university}</strong>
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
                        onClick={() => setSelectedCarta(app)}
                        className="bg-[#0f4cff] text-white font-bold px-4 py-2.5 rounded-xl text-sm hover:bg-[#0b3bcc] cursor-pointer"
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="bg-white text-black rounded-[30px] p-8 max-w-xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setSelectedCarta(null)}
                className="absolute top-5 right-5 text-gray-400 hover:text-black font-bold text-xl cursor-pointer"
              >
                ✕
              </button>
              <h3 className="text-xl font-black text-[#0f4cff] mb-1">Revisión de Postulante</h3>
              <p className="text-xs text-gray-600 mb-1">
                <strong>{selectedCarta.profiles?.full_name}</strong> ({selectedCarta.profiles?.university})
              </p>
              <p className="text-xs text-gray-600 mb-4">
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
                    className="bg-blue-50 border border-blue-200 text-[#0f4cff] font-bold text-xs px-4 py-3 rounded-xl text-center hover:bg-blue-100 transition"
                  >
                    📄 Ver Certificado Alumno Regular (PDF)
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
                    className="bg-blue-50 border border-blue-200 text-[#0f4cff] font-bold text-xs px-4 py-3 rounded-xl text-center hover:bg-blue-100 transition"
                  >
                    📄 Ver Certificado de Notas (PDF)
                  </a>
                ) : (
                  <span className="bg-gray-100 text-gray-400 text-xs px-4 py-3 rounded-xl text-center">
                    Sin Cert. de Notas
                  </span>
                )}
              </div>

              <div className="bg-gray-50 border border-gray-200 p-5 rounded-2xl text-sm whitespace-pre-line leading-relaxed mb-6">
                {selectedCarta.carta_presentacion}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleDecision(selectedCarta.id, 'accepted')}
                  className="flex-1 bg-[#ccff00] hover:bg-[#b3e600] text-black font-black py-3 rounded-xl cursor-pointer"
                >
                  ✓ Aceptar Estudiante
                </button>
                <button
                  onClick={() => handleDecision(selectedCarta.id, 'rejected')}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl cursor-pointer"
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