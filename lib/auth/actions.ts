'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  MOCK_ADMIN_COOKIE,
  hasSupabaseConfig,
  mockAdminEmail,
  mockAdminPassword,
} from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { loginSchema } from './schema';
import {
  cookieSecure,
  encodeMockSession,
  sessionMaxAge,
} from './session';

export type LoginState = { error: string | null };

/**
 * Admin sign-in.
 *
 *  - Supabase configured → supabase.auth.signInWithPassword (session stored
 *    in httpOnly cookies by @supabase/ssr).
 *  - Mock mode → compares against MOCK_ADMIN_EMAIL / MOCK_ADMIN_PASSWORD
 *    and sets a demo cookie. Demo only: never the production mechanism.
 *
 * Zod validates the payload before anything touches the network.
 */
export async function loginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Formulaire invalide.' };
  }

  const email = parsed.data.email.trim();
  const password = parsed.data.password;

  if (hasSupabaseConfig) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { error: 'Service indisponible.' };

    const { error } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase(),
      password,
    });

    if (error) {
      // Generic message: never reveal whether the account exists.
      return { error: 'Email ou mot de passe incorrect.' };
    }

    redirect('/admin');
  }

  // ---- Mock mode ----
  const valid =
    email.toLowerCase() === mockAdminEmail.toLowerCase() &&
    password === mockAdminPassword;

  if (!valid) {
    return { error: 'Email ou mot de passe incorrect.' };
  }

  const cookieStore = await cookies();
  cookieStore.set(MOCK_ADMIN_COOKIE, encodeMockSession(email.toLowerCase()), {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure(),
    path: '/',
    maxAge: sessionMaxAge(),
  });

  redirect('/admin');
}

/** Signs out of Supabase Auth (or clears the mock cookie). */
export async function logoutAction(): Promise<void> {
  if (hasSupabaseConfig) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      // Clears the Supabase session cookies through our setAll hook.
      await supabase.auth.signOut();
    }
  } else {
    const cookieStore = await cookies();
    cookieStore.delete(MOCK_ADMIN_COOKIE);
  }
  redirect('/admin/login');
}
