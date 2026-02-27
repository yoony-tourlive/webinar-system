'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Package, Ticket, ShoppingCart, TrendingUp } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
    const [stats, setStats] = useState({
        products: 0,
        coupons: 0,
        orders: 0,
        revenue: 0
    });

    useEffect(() => {
        async function fetchStats() {
            const [products, coupons, orders] = await Promise.all([
                supabase.from('products').select('*', { count: 'exact', head: true }),
                supabase.from('coupons').select('*', { count: 'exact', head: true }),
                supabase.from('orders').select('*', { count: 'exact', head: true })
            ]);

            const { data: revenueData } = await supabase.from('orders').select('amount').eq('status', 'paid');
            const totalRevenue = revenueData?.reduce((acc, curr) => acc + curr.amount, 0) || 0;

            setStats({
                products: products.count || 0,
                coupons: coupons.count || 0,
                orders: orders.count || 0,
                revenue: totalRevenue
            });
        }
        fetchStats();
    }, []);

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">대시보드</h2>
                <p className="text-gray-500 text-sm mt-1">시스템의 전체 현황을 한눈에 확인하세요.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard
                    title="등록된 상품"
                    value={stats.products.toString()}
                    icon={<Package className="text-[#FF7000]" />}
                    href="/admin/products"
                />
                <StatCard
                    title="누적 주문"
                    value={stats.orders.toString()}
                    icon={<ShoppingCart className="text-[#FF7000]" />}
                />
                <StatCard
                    title="총 매출"
                    value={`${stats.revenue.toLocaleString()}원`}
                    icon={<TrendingUp className="text-[#FF7000]" />}
                />
            </div>

            <div className="grid grid-cols-1 gap-8">
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">빠른 기능</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <Link href="/admin/products/new" className="p-4 bg-[#FF7000]/5 border border-[#FF7000]/10 rounded-xl hover:bg-[#FF7000]/10 transition-colors">
                            <Package size={20} className="text-[#FF7000] mb-2" />
                            <div className="font-bold text-gray-900 text-sm">새 상품 등록</div>
                            <div className="text-xs text-gray-500 mt-1">상품 정보를 입력하고 판매를 시작합니다.</div>
                        </Link>
                        <Link href="/admin/coupons" className="p-4 bg-orange-50/50 border border-orange-100 rounded-xl hover:bg-orange-100/50 transition-colors">
                            <Ticket size={20} className="text-[#FF7000] mb-2" />
                            <div className="font-bold text-gray-900 text-sm">쿠폰 목록 조회</div>
                            <div className="text-xs text-gray-500 mt-1">발급된 모든 쿠폰을 확인합니다.</div>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StatCard({ title, value, icon, href }: { title: string, value: string, icon: React.ReactNode, href?: string }) {
    const content = (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 bg-[#FF7000]/10 rounded-xl flex items-center justify-center">
                    {icon}
                </div>
            </div>
            <div>
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">{title}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            </div>
        </div>
    );

    if (href) return <Link href={href}>{content}</Link>;
    return content;
}
