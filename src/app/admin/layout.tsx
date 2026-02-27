import React from 'react';
import Link from 'next/link';
import { Package, Ticket, LogOut, LayoutDashboard } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import { logout } from '@/app/auth/actions';

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    return (
        <div className="flex min-h-screen bg-gray-50 text-gray-900">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
                <div className="p-6 border-b border-gray-100">
                    <Link href="/admin" className="flex items-center gap-2">
                        <span className="text-2xl font-bold text-[#FF7000]">TourLive</span>
                        <span className="text-xs font-semibold bg-[#FF7000]/10 text-[#FF7000] px-2 py-0.5 rounded uppercase font-mono tracking-tighter">Admin</span>
                    </Link>
                </div>

                <nav className="flex-1 p-4 space-y-2 text-sm">
                    <Link
                        href="/admin"
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 text-gray-700 font-medium transition-colors"
                    >
                        <LayoutDashboard size={18} className="text-[#FF7000]" />
                        대시보드
                    </Link>
                    <Link
                        href="/admin/products"
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 text-gray-700 font-medium transition-colors"
                    >
                        <Package size={18} className="text-[#FF7000]" />
                        상품 관리
                    </Link>
                    <Link
                        href="/admin/coupons"
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 text-gray-700 font-medium transition-colors"
                    >
                        <Ticket size={18} className="text-[#FF7000]" />
                        쿠폰 관리
                    </Link>
                </nav>

                <div className="p-4 border-t border-gray-100">
                    <form action={logout}>
                        <button className="flex items-center gap-2 p-2 w-full rounded-lg hover:bg-red-50 text-red-600 text-sm font-medium transition-colors">
                            <LogOut size={14} />
                            로그아웃
                        </button>
                    </form>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto">
                <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 sticky top-0 z-10 font-sans tracking-tight">
                    <h1 className="text-lg font-bold text-gray-800">웨비나 이벤트 관리 시스템</h1>
                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900">관리자님</p>
                            <p className="text-xs text-gray-500 font-mono">{user?.email || 'tourlive@admin.com'}</p>
                        </div>
                        <div className="w-10 h-10 rounded-full bg-[#FF7000]/20 flex items-center justify-center text-[#FF7000] font-bold">
                            {user?.email?.[0].toUpperCase() || 'TL'}
                        </div>
                    </div>
                </header>

                <div className="p-8">
                    {children}
                </div>
            </main>
        </div>
    );
}
