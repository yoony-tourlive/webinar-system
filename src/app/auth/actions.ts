'use server';

import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

export async function login(formData: FormData) {
    const supabase = await createClient();

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    console.log('Logging in user:', email);

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) {
        console.error('Login error:', error.message);
        redirect("/login?error=" + encodeURIComponent(error.message));
    }

    console.log('Login successful');
    redirect("/admin");
}

export async function signup(formData: FormData) {
    const supabase = await createClient();

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    console.log('Signing up user:', email);

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/auth/callback`,
        },
    });

    if (error) {
        console.error('Signup error:', error.message);
        redirect("/signup?error=" + encodeURIComponent(error.message));
    }

    console.log('Signup successful, user:', data.user?.id);

    // If Supabase is configured to require email confirmation, session will be null
    if (data.user && !data.session) {
        console.log('Signup successful but email confirmation required');
        redirect("/login?message=" + encodeURIComponent("이메일로 발송된 인증 링크를 확인해 주세요."));
    }

    console.log('Signup successful and redirecting to login');
    redirect("/login?message=" + encodeURIComponent("회원가입이 완료되었습니다. 로그인해 주세요."));
}

export async function logout() {
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login");
}
