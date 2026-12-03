import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { formatearRut, validarRut } from '@/lib/validators/rut';

export async function POST(request: Request) {
  try {
    const cuerpoDeLaPeticion = await request.json();
    const { role, email, password, profileData, companyData } = cuerpoDeLaPeticion;

    // Solo se puede crear estudiante o empresa; el admin se crea a mano en Supabase
    if (role !== 'student' && role !== 'company') {
      return NextResponse.json({ error: 'Rol no permitido' }, { status: 400 });
    }

    if (!email || !password || !profileData) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 });
    }

    if (!validarRut(profileData.rut)) {
      return NextResponse.json({ error: 'RUT inválido' }, { status: 400 });
    }
    if (role === 'company' && !validarRut(companyData?.rut_empresa)) {
      return NextResponse.json({ error: 'RUT de empresa inválido' }, { status: 400 });
    }

    // Se guarda siempre con el mismo formato
    profileData.rut = formatearRut(profileData.rut);
    if (companyData) {
      companyData.rut_empresa = formatearRut(companyData.rut_empresa);
    }

    const clienteAdministrador = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // 1. Crear usuario confirmado inmediatamente (sin disparar correos SMTP)
    const { data: datosDelUsuario, error: errorAlCrearUsuario } =
      await clienteAdministrador.auth.admin.createUser({
        email: email.trim(),
        password,
        email_confirm: true,
      });

    if (errorAlCrearUsuario || !datosDelUsuario.user) {
      return NextResponse.json(
        { error: errorAlCrearUsuario?.message || 'Error al crear usuario' },
        { status: 400 }
      );
    }

    // 2. Insertar perfil
    const { error: errorAlCrearPerfil } = await clienteAdministrador.from('profiles').insert({
      id: datosDelUsuario.user.id,
      role,
      email: email.trim(),
      ...profileData,
    });

    if (errorAlCrearPerfil) {
      // Si el perfil falla se borra el usuario para no dejarlo a medias
      await clienteAdministrador.auth.admin.deleteUser(datosDelUsuario.user.id);
      return NextResponse.json({ error: errorAlCrearPerfil.message }, { status: 400 });
    }

    // 3. Si es empresa, insertar en tabla companies
    if (role === 'company' && companyData) {
      const { error: errorAlCrearEmpresa } = await clienteAdministrador.from('companies').insert({
        user_id: datosDelUsuario.user.id,
        correo_contacto: email.trim(),
        status: 'pending',
        ...companyData,
      });

      if (errorAlCrearEmpresa) {
        return NextResponse.json({ error: errorAlCrearEmpresa.message }, { status: 400 });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}