'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { formatearRut, validarRut } from '@/lib/validators/rut';

interface PracticeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PracticeFormModal({ isOpen, onClose }: PracticeFormModalProps) {
  const [formData, setFormData] = useState({
    rutEmpresa: '',
    razonSocial: '',
    correoSupervisor: '',
    tipoPractica: 'I',
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [successMessage, setSuccessMessage] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const valorActualizado = name === 'rutEmpresa' ? formatearRut(value) : value;
    setFormData({ ...formData, [name]: valorActualizado });
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    if (!formData.rutEmpresa.trim()) {
      newErrors.rutEmpresa = 'El RUT de la empresa es obligatorio.';
    } else if (!validarRut(formData.rutEmpresa)) {
      newErrors.rutEmpresa = 'Formato de RUT inválido.';
    }

    if (!formData.razonSocial.trim()) {
      newErrors.razonSocial = 'La Razón Social es obligatoria.';
    }

    if (!formData.correoSupervisor.trim()) {
      newErrors.correoSupervisor = 'El correo del supervisor es obligatorio.';
    } else if (!/\S+@\S+\.\S+/.test(formData.correoSupervisor)) {
      newErrors.correoSupervisor = 'El correo electrónico no es válido.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSuccessMessage(true);
    setTimeout(() => {
      setSuccessMessage(false);
      onClose();
    }, 2500);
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

        <h2 className="text-2xl font-black mb-1 text-[#0f4cff]">Solicitud de Práctica</h2>
        <p className="text-sm text-gray-600 mb-6">
          Ingresa los datos para iniciar tu carta de presentación.
        </p>

        {successMessage ? (
          <div className="bg-[#ccff00] text-black p-6 rounded-2xl text-center font-bold">
            ¡Formulario válido! Payload despachado correctamente con éxito.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                RUT de Empresa
              </label>
              <input
                type="text"
                name="rutEmpresa"
                placeholder="Ej: 76.123.456-K"
                value={formData.rutEmpresa}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff]"
              />
              {errors.rutEmpresa && (
                <p className="text-red-500 text-xs mt-1 font-semibold">{errors.rutEmpresa}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                Razón Social
              </label>
              <input
                type="text"
                name="razonSocial"
                placeholder="Ej: Innovación SpA"
                value={formData.razonSocial}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff]"
              />
              {errors.razonSocial && (
                <p className="text-red-500 text-xs mt-1 font-semibold">{errors.razonSocial}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                Correo del Supervisor
              </label>
              <input
                type="email"
                name="correoSupervisor"
                placeholder="supervisor@empresa.cl"
                value={formData.correoSupervisor}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff]"
              />
              {errors.correoSupervisor && (
                <p className="text-red-500 text-xs mt-1 font-semibold">{errors.correoSupervisor}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                Tipo de Práctica
              </label>
              <select
                name="tipoPractica"
                value={formData.tipoPractica}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] bg-white"
              >
                <option value="I">Práctica I</option>
                <option value="II">Práctica II</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-[#0f4cff] text-white font-bold py-3.5 rounded-xl hover:bg-[#0b3bcc] transition shadow-lg mt-2 cursor-pointer text-sm"
            >
              Enviar Solicitud
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
