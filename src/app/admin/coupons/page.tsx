'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Ticket, Plus, Search, Trash2, Loader2, ExternalLink } from 'lucide-react';
import Link from 'next/link';

interface CouponWithProduct {
    id: string;
    code: string;
    product_id: string;
    is_used: boolean;
    option_name: string | null;
    expired_at: string | null;
    created_at: string;
    products: {
        title: string;
    } | null;
}

export default function CouponsListPage() {
    const [coupons, setCoupons] = useState<CouponWithProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchCoupons();
    }, []);

    async function fetchCoupons() {
        setLoading(true);
        const { data, error } = await supabase
            .from('coupons')
            .select(`
                *,
                products ( title )
            `)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching coupons:', error);
        } else {
            setCoupons((data as any[]) || []);
        }
        setLoading(false);
    }

    async function deleteCoupon(id: string) {
        if (!confirm('정말로 이 쿠폰을 삭제하시겠습니까?')) return;

        const { error } = await supabase
            .from('coupons')
            .delete()
            .eq('id', id);

        if (error) {
            alert('쿠폰 삭제 중 오류가 발생했습니다: ' + error.message);
        } else {
            setCoupons(coupons.filter(c => c.id !== id));
        }
    }

    const filteredCoupons = coupons.filter(coupon => {
        const productTitle = coupon.products?.title?.toLowerCase() || '';
        const couponCode = coupon.code.toLowerCase();
        const search = searchTerm.toLowerCase();
        return productTitle.includes(search) || couponCode.includes(search);
    });

    return (
        <div className="space-y-6 pb-20">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">쿠폰 관리</h2>
                    <p className="text-gray-500 text-sm mt-1">시스템에 등록된 모든 쿠폰을 조회하고 검색합니다.</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input
                            type="text"
                            placeholder="쿠폰 코드 또는 상품명 검색"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 pr-4 py-1.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#FF7000] focus:border-[#FF7000] w-64 transition-all"
                        />
                    </div>
                    <Link
                        href="/admin/coupons/new"
                        className="bg-[#FF7000] hover:bg-[#E66500] text-white px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                        <Plus size={16} />
                        일괄 등록
                    </Link>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 text-[11px] uppercase tracking-wider font-bold">
                                <th className="px-6 py-4 text-center w-16">No</th>
                                <th className="px-6 py-4">쿠폰 정보</th>
                                <th className="px-6 py-4">관련 상품</th>
                                <th className="px-6 py-4 text-center">상태</th>
                                <th className="px-6 py-4 text-center">유효기간</th>
                                <th className="px-6 py-4 text-right">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                                        <div className="flex flex-col items-center justify-center">
                                            <Loader2 size={24} className="text-[#FF7000] animate-spin mb-2" />
                                            데이터를 불러오는 중입니다...
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredCoupons.length > 0 ? (
                                filteredCoupons.map((coupon, idx) => (
                                    <tr key={coupon.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-6 py-4 text-center text-xs text-gray-400 font-mono">
                                            {idx + 1}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="inline-flex items-center gap-2 bg-gray-50 px-2.5 py-1 rounded-md border border-gray-100 font-mono text-xs font-bold text-gray-700">
                                                <Ticket size={12} className="text-[#FF7000]" />
                                                {coupon.code}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="text-sm font-medium text-gray-900 line-clamp-1 max-w-[240px]">
                                                    {coupon.products?.title || <span className="text-gray-400">알 수 없음</span>}
                                                </span>
                                                {coupon.option_name && (
                                                    <span className="text-[10px] text-[#FF7000] font-bold mt-0.5">
                                                        [{coupon.option_name}]
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${coupon.is_used ? 'bg-gray-100 text-gray-400' : 'bg-green-50 text-green-600'}`}>
                                                {coupon.is_used ? '사용됨' : '미사용'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center text-[11px] text-gray-500">
                                            {coupon.expired_at ? new Date(coupon.expired_at).toLocaleDateString() : '무제한'}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => deleteCoupon(coupon.id)}
                                                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all opacity-0 group-hover:opacity-100"
                                                title="쿠폰 삭제"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                                        <div className="flex flex-col items-center justify-center">
                                            <Ticket size={32} className="text-gray-200 mb-2" />
                                            {searchTerm ? '검색 결과가 없습니다.' : '등록된 쿠폰이 없습니다.'}
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
