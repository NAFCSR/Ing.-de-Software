'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatearRut } from '@/lib/validators/rut';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  Clock,
  Search,
  XCircle,
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeOff,
  LogOut,
  Lock,
} from 'lucide-react';

interface AdminCompany {
  id: string;
  razon_social: string;
  rut_empresa: string;
  correo_contacto: string;
  telefono: string | null;
  descripcion: string | null;
  status: 'pending' | 'approved' | 'rejected' | string;
}

interface AdminSessionState {
  status: 'loading' | 'unauthenticated' | 'forbidden' | 'authorized';
  email?: string;
  fullName?: string;
}

export default function AdminPage() {
  const supabase = useMemo(() => createClient(), []);

  const [session, setSession] = useState<AdminSessionState>({ status: 'loading' });
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadCompanies = useCallback(async () => {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .order('created_at', { ascending: false });

    return {
      data: (data as AdminCompany[]) || [],
      errorMsg: error ? error.message : '',
    };
  }, [supabase]);

  const checkAdminSessionAndLoad = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        sessionState: { status: 'unauthenticated' } as AdminSessionState,
        companies: [] as AdminCompany[],
        errorMsg: '',
      };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name, email')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return {
        sessionState: {
          status: 'forbidden',
          email: profile?.email || user.email || '',
          fullName: profile?.full_name || '',
        } as AdminSessionState,
        companies: [] as AdminCompany[],
        errorMsg: '',
      };
    }

    const companiesResult = await loadCompanies();
    return {
      sessionState: {
        status: 'authorized',
        email: profile?.email || user.email || '',
        fullName: profile?.full_name || 'Coordinación',
      } as AdminSessionState,
      companies: companiesResult.data,
      errorMsg: companiesResult.errorMsg,
    };
  }, [loadCompanies, supabase]);

  useEffect(() => {
    let active = true;
    checkAdminSessionAndLoad().then((result) => {
      if (!active) return;
      setSession(result.sessionState);
      setCompanies(result.companies);
      setErrorMsg(result.errorMsg);
    });
    return () => {
      active = false;
    };
  }, [checkAdminSessionAndLoad]);

  const reloadCompanies = useCallback(async () => {
    setLoadingCompanies(true);
    const result = await loadCompanies();
    setCompanies(result.data);
    setErrorMsg(result.errorMsg);
    setLoadingCompanies(false);
  }, [loadCompanies]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setLoginError('Ingresa tu correo o RUT de coordinación y contraseña.');
      return;
    }

    setLoggingIn(true);
    setLoginError('');

    let emailToUse = identifier.trim();
    if (!emailToUse.includes('@')) {
      const { data: profileByRut } = await supabase
        .from('profiles')
        .select('email')
        .eq('rut', formatearRut(emailToUse))
        .single();

      if (!profileByRut?.email) {
        setLoginError('No se encontró una cuenta asociada a ese RUT.');
        setLoggingIn(false);
        return;
      }
      emailToUse = profileByRut.email;
    }

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
    });

    if (authError || !data.user) {
      setLoginError('Credenciales incorrectas o usuario no encontrado.');
      setLoggingIn(false);
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name, email')
      .eq('id', data.user.id)
      .single();

    if (profile?.role !== 'admin') {
      await supabase.auth.signOut();
      setLoginError('Tu cuenta no tiene permisos de Coordinación (rol admin).');
      setLoggingIn(false);
      return;
    }

    const companiesResult = await loadCompanies();
    setCompanies(companiesResult.data);
    setErrorMsg(companiesResult.errorMsg);
    setSession({
      status: 'authorized',
      email: profile?.email || data.user.email || '',
      fullName: profile?.full_name || 'Coordinación',
    });
    setPassword('');
    setLoggingIn(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setCompanies([]);
    setErrorMsg('');
    setSession({ status: 'unauthenticated' });
  };

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('companies').update({ status }).eq('id', id);
    if (error) {
      alert('Error al actualizar estado: ' + error.message);
      return;
    }
    reloadCompanies();
  };

  if (session.status === 'loading') {
    return (
      <div className="min-h-screen bg-[#0f4cff] text-white flex items-center justify-center font-bold px-4 text-center">
        Verificando acceso de coordinación...
      </div>
    );
  }

  if (session.status === 'unauthenticated' || session.status === 'forbidden') {
    return (
      <main className="min-h-screen bg-[#0f4cff] text-white px-4 py-8 sm:p-6 flex flex-col items-center justify-center">
        <div className="w-full max-w-md space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-white/90 hover:text-[#ccff00] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Inicio</span>
          </Link>

          <div className="bg-white text-gray-900 rounded-[26px] sm:rounded-[32px] p-6 sm:p-8 shadow-2xl border border-white/80 animate-fadeIn">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-[#0f4cff] text-[#ccff00] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="inline-block text-[10px] font-black uppercase tracking-widest bg-[#ccff00] text-black px-2.5 py-0.5 rounded-full">
                  Acceso Restringido
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 leading-tight mt-0.5">
                  Login Coordinación
                </h1>
              </div>
            </div>

            {session.status === 'forbidden' ? (
              <div className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
                  <p className="font-black mb-1">Sesión sin permisos de administrador</p>
                  <p className="text-xs text-amber-800 break-all">
                    Iniciaste sesión como <strong>{session.email}</strong>, pero esta cuenta no tiene rol de coordinación.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full bg-[#0f4cff] hover:bg-[#0b3bcc] text-white font-bold py-3.5 rounded-xl transition cursor-pointer text-sm flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar sesión e ingresar como Admin</span>
                </button>
              </div>
            ) : (
              <>
                <p className="text-sm text-gray-600 mb-5">
                  Ingresa con tu cuenta autorizada para aprobar o rechazar empresas en el portal.
                </p>

                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                      Correo o RUT Admin
                    </label>
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="admin@universidad.cl"
                      autoComplete="username"
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase mb-1 text-gray-700">
                      Contraseña
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="current-password"
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 pr-11 text-base sm:text-sm focus:outline-none focus:border-[#0f4cff] focus:ring-2 focus:ring-[#0f4cff]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <p className="bg-red-50 border border-red-200 text-red-600 px-3.5 py-2.5 rounded-xl text-xs font-semibold">
                      {loginError}
                    </p>
                  )}

                  <button
                    disabled={loggingIn}
                    type="submit"
                    className="w-full bg-[#ccff00] hover:bg-[#b3e600] text-black font-black py-3.5 rounded-xl transition shadow-lg border border-black/10 cursor-pointer text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Lock className="w-4 h-4" />
                    <span>{loggingIn ? 'Verificando...' : 'Ingresar a Coordinación'}</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </main>
    );
  }

  const pendingCount = companies.filter(
    (c) => c.status !== 'approved' && c.status !== 'rejected'
  ).length;
  const approvedCount = companies.filter((c) => c.status === 'approved').length;
  const rejectedCount = companies.filter((c) => c.status === 'rejected').length;

  const filteredCompanies = companies.filter((comp) => {
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'approved' && comp.status === 'approved') ||
      (statusFilter === 'rejected' && comp.status === 'rejected') ||
      (statusFilter === 'pending' && comp.status !== 'approved' && comp.status !== 'rejected');

    if (!matchesStatus) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [comp.razon_social, comp.rut_empresa, comp.correo_contacto]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <main className="min-h-screen bg-[#0f4cff] text-white px-4 py-5 sm:p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Cabecera */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/15 backdrop-blur-xl border border-white/25 p-5 sm:p-6 rounded-[24px] sm:rounded-[30px]">
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-black uppercase tracking-widest bg-[#ccff00] text-black px-3 py-0.5 rounded-full mb-1.5">
              Coordinación Académica
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              Panel de Coordinación
            </h1>
            <p className="text-xs sm:text-sm text-white/80 break-all">
              Sesión activa: {session.fullName} ({session.email})
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto shrink-0">
            <Link
              href="/"
              className="w-full sm:w-auto bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold px-4 py-2.5 rounded-full text-xs sm:text-sm transition inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Inicio</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full sm:w-auto bg-white text-black font-bold px-4 py-2.5 rounded-full text-xs sm:text-sm hover:bg-[#ccff00] transition inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-white/80 mb-1">
              <span>Total</span>
              <Building2 className="w-4 h-4 text-[#ccff00]" />
            </div>
            <p className="text-2xl sm:text-3xl font-black">{companies.length}</p>
          </div>
          <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-white/80 mb-1">
              <span>Pendientes</span>
              <Clock className="w-4 h-4 text-[#ccff00]" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-[#ccff00]">{pendingCount}</p>
          </div>
          <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-white/80 mb-1">
              <span>Aprobadas</span>
              <CheckCircle2 className="w-4 h-4 text-[#ccff00]" />
            </div>
            <p className="text-2xl sm:text-3xl font-black">{approvedCount}</p>
          </div>
          <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-white/80 mb-1">
              <span>Rechazadas</span>
              <XCircle className="w-4 h-4 text-[#ccff00]" />
            </div>
            <p className="text-2xl sm:text-3xl font-black">{rejectedCount}</p>
          </div>
        </div>

        {/* Lista de Empresas */}
        <div className="bg-white text-black rounded-[24px] sm:rounded-[30px] p-5 sm:p-6 md:p-8 shadow-2xl space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-black text-[#0f4cff]">
              Solicitudes de Empresas ({filteredCompanies.length})
            </h2>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar empresa o RUT..."
                  className="w-full sm:w-56 bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-3 py-2 text-base sm:text-xs focus:outline-none focus:bg-white focus:border-[#0f4cff]"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {(
                  [
                    { key: 'all', label: 'Todas' },
                    { key: 'pending', label: 'Pendientes' },
                    { key: 'approved', label: 'Aprobadas' },
                    { key: 'rejected', label: 'Rechazadas' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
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
          </div>

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm font-semibold">
              Error Supabase: {errorMsg}
            </div>
          )}

          {loadingCompanies ? (
            <p className="text-gray-500 py-8 text-center font-semibold">Cargando empresas...</p>
          ) : filteredCompanies.length === 0 ? (
            <p className="text-gray-500 py-8 text-center bg-gray-50 rounded-2xl text-sm">
              {companies.length === 0
                ? 'No hay empresas registradas aún.'
                : 'No hay empresas que coincidan con el filtro.'}
            </p>
          ) : (
            <div className="space-y-4">
              {filteredCompanies.map((comp) => (
                <div
                  key={comp.id}
                  className="border border-gray-200 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <h3 className="font-black text-base sm:text-lg text-gray-900 break-words">
                        {comp.razon_social}
                      </h3>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full shrink-0 ${
                          comp.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : comp.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {comp.status === 'approved'
                          ? 'Aprobada'
                          : comp.status === 'rejected'
                          ? 'Rechazada'
                          : 'Pendiente'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 break-all">
                      RUT: {comp.rut_empresa} • Contacto: {comp.correo_contacto}{' '}
                      {comp.telefono && `• Tel: ${comp.telefono}`}
                    </p>
                    {comp.descripcion && (
                      <p className="text-sm text-gray-700 mt-2 leading-relaxed">
                        {comp.descripcion}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2 w-full md:w-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => updateStatus(comp.id, 'approved')}
                      className="flex-1 md:flex-initial bg-[#ccff00] hover:bg-[#b3e600] text-black font-bold px-4 py-2.5 rounded-xl text-sm cursor-pointer border border-black/10 transition"
                    >
                      Aprobar
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(comp.id, 'rejected')}
                      className="flex-1 md:flex-initial bg-red-100 hover:bg-red-200 text-red-700 font-bold px-4 py-2.5 rounded-xl text-sm cursor-pointer transition"
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
