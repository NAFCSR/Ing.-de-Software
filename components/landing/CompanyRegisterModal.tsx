'use client';

import React, { useState } from 'react';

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
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.rutEmpresa || !formData.razonSocial || !formData.email || formData.password.length < 6) {
      setError('Completa los campos obligatorios (contraseña mín. 6 caracteres).');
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

      const result = await res.json();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white text-black rounded-[30px] p-8 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-5 right-5 text-gray-400 hover:text-black font-bold text-xl cursor-pointer">✕</button>

        <h2 className="text-2xl font-black mb-1 text-[#0f4cff]">Registro de Empresa</h2>
        <p className="text-sm text-gray-600 mb-5">Envía los datos de tu organización. Coordinación validará tu cuenta para publicar prácticas.</p>

        {success ? (
          <div className="bg-[#ccff00] text-black p-6 rounded-2xl text-center font-bold">
            ¡Solicitud enviada! Tu empresa quedó en estado PENDIENTE de aprobación.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase mb-1">RUT Empresa *</label>
                <input type="text" name="rutEmpresa" value={formData.rutEmpresa} onChange={handleChange} placeholder="76.123.456-K" className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#0f4cff]" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">Teléfono</label>
                <input type="text" name="telefono" value={formData.telefono} onChange={handleChange} placeholder="+56 9 1234 5678" className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#0f4cff]" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Razón Social *</label>
              <input type="text" name="razonSocial" value={formData.razonSocial} onChange={handleChange} placeholder="Tech Maule SpA" className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#0f4cff]" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Nombre Encargado / Supervisor</label>
              <input type="text" name="nombreContacto" value={formData.nombreContacto} onChange={handleChange} placeholder="Carolina Rojas" className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#0f4cff]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase mb-1">Correo Corporativo *</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="contacto@empresa.cl" className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#0f4cff]" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">Contraseña Acceso *</label>
                <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Mín. 6 caracteres" className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#0f4cff]" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Rubro y Descripción Breve</label>
              <textarea name="descripcion" rows={2} value={formData.descripcion} onChange={handleChange} placeholder="Desarrollo de software y consultoría TI..." className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#0f4cff]" />
            </div>
            {error && <p className="text-red-500 text-xs font-semibold">{error}</p>}
            <button disabled={loading} type="submit" className="w-full bg-[#0f4cff] text-white font-bold py-3.5 rounded-xl hover:bg-[#0b3bcc] transition shadow-lg mt-2 cursor-pointer">
              {loading ? 'Enviando solicitud...' : 'Solicitar Aprobación'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}