import { login } from "@/app/auth/actions";
import Link from "next/link";

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string; message?: string }>;
}) {
    const { error, message } = await searchParams;

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                <h2 className="text-3xl font-extrabold text-[#FF7000]">TourLive</h2>
                <h2 className="mt-2 text-center text-xl font-semibold text-gray-900">
                    웨비나 관리 시스템 로그인
                </h2>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-2xl sm:px-10 border border-gray-100">
                    <form className="space-y-6" action={login}>
                        <div>
                            <label
                                htmlFor="email"
                                className="block text-sm font-bold text-gray-700"
                            >
                                이메일 주소
                            </label>
                            <div className="mt-1">
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[#FF7000] focus:border-[#FF7000] sm:text-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="password"
                                className="block text-sm font-bold text-gray-700"
                            >
                                비밀번호
                            </label>
                            <div className="mt-1">
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[#FF7000] focus:border-[#FF7000] sm:text-sm"
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="text-red-600 text-sm font-semibold text-center">
                                {error}
                            </div>
                        )}

                        {message && (
                            <div className="text-green-600 text-sm font-semibold text-center">
                                {message}
                            </div>
                        )}

                        <div>
                            <button
                                type="submit"
                                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-[#FF7000] hover:bg-[#E66500] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#FF7000] transition-colors"
                            >
                                로그인
                            </button>
                        </div>
                    </form>

                    <div className="mt-6 text-center">
                        <Link href="/signup" className="text-sm font-medium text-[#FF7000] hover:text-[#E66500]">
                            관리자 계정이 없으신가요? 가입하기
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
