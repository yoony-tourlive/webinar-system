import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({
        request,
    });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value));
                    supabaseResponse = NextResponse.next({
                        request,
                    });
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    );
                },
            },
        }
    );

    const {
        data: { user },
    } = await supabase.auth.getUser();

    const isLoginPage = request.nextUrl.pathname.startsWith("/login");
    const isSignupPage = request.nextUrl.pathname.startsWith("/signup");
    const isAuthPage = request.nextUrl.pathname.startsWith("/auth");
    const isAdminPage = request.nextUrl.pathname.startsWith("/admin");

    if (user && isAdminPage) {
        // Check if user is in admin whitelist
        // We use a query that doesn't fail hard if the table is missing or user not found
        const { data: admin, error: adminError } = await supabase
            .from('admin_users')
            .select('email')
            .eq('email', user.email)
            .maybeSingle();

        if (adminError || !admin) {
            // User is logged in but not an authorized admin
            console.log('Unauthorized admin access attempt:', user.email, adminError?.message);

            const url = request.nextUrl.clone();
            url.pathname = "/login";

            if (adminError) {
                url.searchParams.set("error", "데이터베이스 설정이 완료되지 않았거나 오류가 발생했습니다. (admin_users 테이블 확인 필요)");
            } else {
                url.searchParams.set("error", `관리자 권한이 없습니다. (${user.email})`);
            }

            // DO NOT automatically signOut() here as per user request. 
            // Just redirect away from the admin area.
            return NextResponse.redirect(url);
        }
    }

    if (
        !user &&
        !isLoginPage &&
        !isSignupPage &&
        !isAuthPage &&
        isAdminPage
    ) {
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        return NextResponse.redirect(url);
    }

    return supabaseResponse;
}
