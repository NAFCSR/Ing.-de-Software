'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { formatearRut, validarRut } from '@/lib/validators/rut';

interface CompanyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CompanyRegisterModal({ isOpen, onClose }: CompanyModalProps) {
  const [formData, setFormData] = useState({
    rutEmpresa: '',
    razonSocial: '',
    nombreContacto: '',
    email: '',
    password: '',
    telefono: '',
    descripcion: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const valorActualizado =
      e.target.name === 'rutEmpresa' ? formatearRut(e.target.value) : e.target.value;
    setFormData({ ...formData, [e.target.name]: valorActualizado });
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.rutEmpresa || !formData.razonSocial || !formData.email || formData.password.length < 6) {
      setError('Completa los campos obligatorios (contraseña mín. 6 caracteres).');
      return;
    }
    if (!validarRut(formData.rutEmpresa)) {
      setError('El RUT de la empresa no es válido.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'company',
          email: formData.email,
          password: formData.password,
          profileData: {
            full_name: formData.nombreContacto || formData.razonSocial,
            rut: formData.rutEmpresa,
          },
          companyData: {
            rut_empresa: formData.rutEmpresa,
            razon_social: formData.razonSocial,
            telefono: formData.telefono,
            descripcion: formData.descripcion,
          },
        }),
      });

      const textoRespuesta = await res.text();
      console.log('Respuesta de /api/register:', res.status, textoRespuesta);
      let result;
      try {
        result = JSON.parse(textoRespuesta);
      } catch {
        setLoading(false);
        setError('El servidor respondió algo inesperado (código ' + res.status + ').');
        return;
      }
      setLoading(false);

      if (!res.ok) {
        setError(result.error || 'Error al registrar empresa.');
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 2200);
    } catch {
      setLoading(false);
      setError('Error de conexión con el servidor.');
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white text-black rounded-[24px] sm:rounded-[30px] p-5 sm:p-8 w-full max-w-lg shadow-2xl relative max-h-[92dvh] overflow-y-auto animate-fadeIn"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-black flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <span className="inline-block text-[10px] font-black uppercase tracking-widest bg-lime-100 text-gray-900 px-3 py-1 rounded-full mb-2">
          Empresas Colaboradoras
        </span>
        <h2 className="text-2xl font-black mb-1 text-[#0f4cff]">Registro de Empresa</h2>
        <p className="text-sm text-gray-600 mb-5">
          Envía los datos de tu organización. Coordinación validará tu cuenta para publicar prácticas.
        </p>

        {success ? (
          <div className="bg-[#ccff00] text-black p-6 rounded-2xl text-center font-bold">
            ¡Solicitud enviada! Tu empresa quedó en estado PENDIENTE de aprobación.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                  RUT Empresa *
                </label>
                <input
                  type="text"
                  name="rutEmpresa"
                  value={formData.rutEmpresa}
                  onChange={handleChange}
                  placeholder="76.123.456-K"
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                  Teléfono
                </label>
                <input
                  type="text"
                  name="telefono"
                  value={formData.telefono}
                  onChange={handleChange}
                  placeholder="+56 9 1234 5678"
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                Razón Social *
              </label>
              <input
                type="text"
                name="razonSocial"
                value={formData.razonSocial}
                onChange={handleChange}
                placeholder="Tech Maule SpA"
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                Nombre Encargado / Supervisor
              </label>
              <input
                type="text"
                name="nombreContacto"
                value={formData.nombreContacto}
                onChange={handleChange}
                placeholder="Carolina Rojas"
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                  Correo Corporativo *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="contacto@empresa.cl"
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                  Contraseña Acceso *
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Mín. 6 caracteres"
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                Rubro y Descripción Breve
              </label>
              <textarea
                name="descripcion"
                rows={2}
                value={formData.descripcion}
                onChange={handleChange}
                placeholder="Desarrollo de software y consultoría TI..."
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
              />
            </div>
            {error && (
              <p className="bg-red-50 border border-red-200 text-red-600 px-3.5 py-2.5 rounded-xl text-xs font-semibold">
                {error}
              </p>
            )}
            <button
              disabled={loading}
              type="submit"
              className="w-full bg-[#0f4cff] text-white font-bold py-3.5 rounded-xl hover:bg-[#0b3bcc] transition shadow-lg mt-2 cursor-pointer text-sm disabled:opacity-60"
            >
              {loading ? 'Enviando solicitud...' : 'Solicitar Aprobación'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
