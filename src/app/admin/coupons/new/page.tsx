'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Product } from '@/types/database';
import { ArrowLeft, Send, Ticket, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function BulkCouponPage() {
    const router = useRouter();
    const [products, setProducts] = useState<Product[]>([]);
    const [selectedProductId, setSelectedProductId] = useState('');
    const [selectedOptionName, setSelectedOptionName] = useState('');
    const [couponCodes, setCouponCodes] = useState('');
    const [expiredAt, setExpiredAt] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

    useEffect(() => {
        async function fetchProducts() {
            const { data } = await supabase.from('products').select('*').eq('active', true);
            setProducts(data || []);
            if (data && data.length > 0) setSelectedProductId(data[0].id);
        }
        fetchProducts();
    }, []);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedProductId || !couponCodes.trim()) return;

        setLoading(true);
        setStatus(null);

        const codes = couponCodes
            .split('\n')
            .map(code => code.trim())
            .filter(code => code !== '');

        if (codes.length === 0) {
            setStatus({ type: 'error', message: '입력된 쿠폰 코드가 없습니다.' });
            setLoading(false);
            return;
        }

        // Insert coupons in bulk
        const couponsToInsert = codes.map(code => ({
            code,
            product_id: selectedProductId,
            option_name: selectedOptionName || null,
            is_used: false,
            expired_at: expiredAt || null
        }));

        const { error } = await supabase.from('coupons').insert(couponsToInsert);

        if (error) {
            if (error.code === '23505') {
                setStatus({ type: 'error', message: '중복된 쿠폰 코드가 포함되어 있습니다. 코드를 확인해 주세요.' });
            } else {
                setStatus({ type: 'error', message: '저장 중 오류가 발생했습니다: ' + error.message });
            }
        } else {
            setStatus({ type: 'success', message: `${codes.length}개의 쿠폰이 성공적으로 등록되었습니다.` });
            setCouponCodes('');
        }
        setLoading(false);
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <div className="flex items-center justify-between">
                <Link href="/admin" className="text-gray-500 hover:text-gray-900 flex items-center gap-2 text-sm font-medium">
                    <ArrowLeft size={16} />
                    대시보드로 돌아가기
                </Link>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm space-y-6">
                <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
                    <div className="w-10 h-10 bg-[#FF7000]/10 rounded-full flex items-center justify-center text-[#FF7000]">
                        <Ticket size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">쿠폰 대량 등록</h2>
                        <p className="text-sm text-gray-500">여러 개의 쿠폰 코드를 한 번에 등록합니다.</p>
                    </div>
                </div>

                <form onSubmit={handleUpload} className="space-y-6">
                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700">연결할 상품 선택</label>
                        <select
                            value={selectedProductId}
                            onChange={(e) => setSelectedProductId(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                            required
                        >
                            {products.map(product => (
                                <option key={product.id} value={product.id}>{product.title}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700">옵션 선택 (기본 상품인 경우 공란)</label>
                        <select
                            value={selectedOptionName}
                            onChange={(e) => setSelectedOptionName(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                        >
                            <option value="">기본 상품 (옵션 없음)</option>
                            {products.find(p => p.id === selectedProductId)?.options?.map((opt, i) => (
                                <option key={i} value={opt.name}>{opt.name}</option>
                            ))}
                        </select>
                        <p className="text-xs text-gray-400">특정 옵션 구매 시 발급될 쿠폰이라면 옵션을 선택하세요.</p>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700">쿠폰 유효기간 설정</label>
                        <input
                            type="datetime-local"
                            value={expiredAt}
                            onChange={(e) => setExpiredAt(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                            required
                        />
                        <p className="text-xs text-gray-400">등록되는 모든 쿠폰의 만료일이 결정됩니다.</p>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700">쿠폰 코드 입력</label>
                        <textarea
                            value={couponCodes}
                            onChange={(e) => setCouponCodes(e.target.value)}
                            rows={12}
                            placeholder="쿠폰 코드를 줄바꿈(엔터)으로 구분하여 입력하세요.&#10;예:&#10;WEBINAR-2026-X1&#10;WEBINAR-2026-X2"
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all font-mono text-sm leading-relaxed"
                            required
                        />
                        <p className="text-xs text-gray-400">하나의 쿠폰 코드는 한 줄씩 입력해 주세요.</p>
                    </div>

                    {status && (
                        <div className={`p-4 rounded-xl flex items-start gap-3 ${status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                            {status.type === 'error' && <AlertCircle size={20} className="shrink-0" />}
                            <span className="text-sm font-medium">{status.message}</span>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading || !selectedProductId || !couponCodes.trim()}
                        className="w-full bg-[#FF7000] hover:bg-[#E66500] text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-200 disabled:opacity-50 disabled:shadow-none"
                    >
                        {loading ? '등록 중...' : (
                            <>
                                <Send size={18} />
                                쿠폰 일괄 등록하기
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
