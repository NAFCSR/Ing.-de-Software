import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { role, email, password, profileData, companyData } = body;

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // 1. Crear usuario confirmado inmediatamente (sin disparar correos SMTP)
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.createUser({
      email: email.trim(),
      password,
      email_confirm: true,
    });

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: userError?.message || 'Error al crear usuario' },
        { status: 400 }
      );
    }

    // 2. Insertar perfil
    const { error: profileError } = await supabaseAdmin.from('profiles').insert({
      id: userData.user.id,
      role,
      email: email.trim(),
      ...profileData,
    });

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 400 });
    }

    // 3. Si es empresa, insertar en tabla companies
    if (role === 'company' && companyData) {
      const { error: companyError } = await supabaseAdmin.from('companies').insert({
        user_id: userData.user.id,
        correo_contacto: email.trim(),
        status: 'pending',
        ...companyData,
      });

      if (companyError) {
        return NextResponse.json({ error: companyError.message }, { status: 400 });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error interno' }, { status: 500 });
  }
}