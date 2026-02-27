'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { notFound } from 'next/navigation';
import { Check, Calendar, Loader2 } from 'lucide-react';
import { Product } from '@/types/database';
import { use } from 'react';

declare global {
    interface Window {
        IMP: any;
    }
}

export default function ProductLandingPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedOptions, setSelectedOptions] = useState<Set<number>>(new Set());
    const [currentTime, setCurrentTime] = useState(new Date());
    const [buyerEmail, setBuyerEmail] = useState('');
    const [buyerName, setBuyerName] = useState('');
    const [isPaying, setIsPaying] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        async function fetchProduct() {
            setLoading(true);
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('id', id)
                .single();

            if (error || !data) {
                console.error('Error fetching product:', error);
            } else {
                const p = data as Product;
                setProduct(p);

                // Pre-select required options
                if (p.options && p.options.length > 0) {
                    const required = new Set<number>();
                    p.options.forEach((opt, idx) => {
                        if (opt.is_required) required.add(idx);
                    });
                    setSelectedOptions(required);
                }
            }
            setLoading(false);
        }
        fetchProduct();
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-[#FF7000] animate-spin" />
            </div>
        );
    }

    if (!product) {
        notFound();
    }

    const { title, description, price, image_url, options, active, sale_starts_at, sale_ends_at } = product;

    const toggleOption = (index: number) => {
        if (options && options[index] && options[index].is_required) return;

        const newSelected = new Set(selectedOptions);
        if (newSelected.has(index)) {
            newSelected.delete(index);
        } else {
            newSelected.add(index);
        }
        setSelectedOptions(newSelected);
    };

    const optionsTotal = Array.from(selectedOptions).reduce((acc, idx) => {
        return acc + (options[idx]?.additional_price || 0);
    }, 0);

    const finalPrice = price + optionsTotal;

    const handlePurchase = () => {
        if (!buyerEmail || !buyerEmail.includes('@')) {
            alert('올바른 이메일 주소를 입력해주세요.');
            return;
        }

        const { IMP } = window;
        if (!IMP) {
            alert('결제 모듈을 불러오지 못했습니다. 페이지를 새로고침 해주세요.');
            return;
        }

        const storeId = process.env.NEXT_PUBLIC_PORTONE_STORE_ID || 'imp32161205';
        IMP.init(storeId);

        setIsPaying(true);

        const selectedOptionNames = Array.from(selectedOptions)
            .map(idx => options[idx]?.name)
            .join(', ');

        const productName = selectedOptionNames ? `${title} (${selectedOptionNames})` : title;

        const isMockMode = process.env.NEXT_PUBLIC_MOCK_PAYMENT === 'true';

        if (isMockMode) {
            // Mock payment flow for testing
            console.log('Testing in Mock Mode - Bypassing Portone SDK');
            setTimeout(async () => {
                try {
                    const response = await fetch('/api/payment/confirm', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            imp_uid: `MOCK-IMP-${new Date().getTime()}`,
                            merchant_uid: `MOCK-ORD-${new Date().getTime()}-${id.slice(0, 8)}`,
                            buyer_email: buyerEmail,
                            buyer_name: buyerName,
                            amount: finalPrice,
                            product_id: id,
                            option_names: Array.from(selectedOptions).map(idx => options[idx]?.name)
                        }),
                    });

                    if (response.ok) {
                        alert('[테스트 모드] 가상 결제가 완료되었습니다! 쿠폰 발급 절차가 진행됩니다.');
                    } else {
                        alert('[테스트 모드] 결제 확인 API 호출 중 오류가 발생했습니다.');
                    }
                } catch (err) {
                    console.error('Mock Payment confirm fetch error:', err);
                    alert('[테스트 모드] 네트워크 오류가 발생했습니다.');
                } finally {
                    setIsPaying(false);
                }
            }, 1500);
            return;
        }

        IMP.request_pay({
            pg: process.env.NEXT_PUBLIC_PORTONE_PG || 'payple',
            pay_method: 'card',
            merchant_uid: `ORD-${new Date().getTime()}-${id.slice(0, 8)}`,
            name: productName,
            amount: finalPrice,
            buyer_email: buyerEmail,
        }, async (rsp: any) => {
            if (rsp.success) {
                // Payment success logic
                try {
                    const response = await fetch('/api/payment/confirm', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            imp_uid: rsp.imp_uid,
                            merchant_uid: rsp.merchant_uid,
                            buyer_email: buyerEmail,
                            buyer_name: buyerName,
                            amount: finalPrice,
                            product_id: id,
                            option_names: Array.from(selectedOptions).map(idx => options[idx]?.name)
                        }),
                    });

                    if (response.ok) {
                        alert('결제가 완료되었습니다! 쿠폰 발급 절차가 진행됩니다.');
                    } else {
                        const errorData = await response.json();
                        if (errorData.code === 'COUPON_OUT_OF_STOCK') {
                            alert('죄송합니다. 상품 쿠폰 재고가 부족하여 자동 환불 절차가 진행됩니다.');
                        } else {
                            alert('결제 확인 중 오류가 발생했습니다. 고객센터로 문의해주세요.');
                        }
                    }
                } catch (err) {
                    console.error('Payment confirm fetch error:', err);
                    alert('네트워크 오류가 발생했습니다.');
                }
            } else {
                alert(`결제에 실패했습니다: ${rsp.error_msg}`);
            }
            setIsPaying(false);
        });
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans mb-12">
            {/* Simple Top Nav */}
            <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="text-2xl font-extrabold text-[#FF7000] tracking-tight">TourLive</div>
                </div>
            </header>

            <main className="flex-grow max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                {!active && (
                    <div className="bg-red-50 text-red-700 p-4 rounded-xl mb-8 font-bold text-center border border-red-100">
                        현재 이 상품은 판매가 중지되었습니다.
                    </div>
                )}

                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row">
                    {/* Left: Image */}
                    <div className="md:w-1/2 bg-gray-100 flex items-center justify-center p-8 relative">
                        {image_url ? (
                            <img src={image_url} alt={title} className="w-full h-auto max-h-[600px] object-contain drop-shadow-lg rounded-xl" />
                        ) : (
                            <div className="text-gray-400 font-medium">이미지 준비 중</div>
                        )}

                        {(() => {
                            const isSaleActive = active &&
                                (!sale_starts_at || currentTime >= new Date(sale_starts_at)) &&
                                (!sale_ends_at || currentTime <= new Date(sale_ends_at));

                            const start = sale_starts_at ? new Date(sale_starts_at) : null;
                            const end = sale_ends_at ? new Date(sale_ends_at) : null;

                            let message = "특가 판매 중";
                            let iconColor = "text-[#FF7000]";
                            let badgeBg = "bg-black/70";

                            if (!active) return null;

                            if (start && currentTime < start) {
                                const diff = start.getTime() - currentTime.getTime();
                                const hours = Math.floor(diff / (1000 * 60 * 60));
                                const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                                message = `판매 시작까지 ${hours > 0 ? `${hours}시간 ` : ''}${mins}분 남음`;
                                iconColor = "text-blue-400";
                            } else if (end && currentTime <= end) {
                                const diff = end.getTime() - currentTime.getTime();
                                const hours = Math.floor(diff / (1000 * 60 * 60));
                                const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                                if (hours < 24) {
                                    message = `판매 종료까지 ${hours > 0 ? `${hours}시간 ` : ''}${mins}분 남음`;
                                } else {
                                    message = "특가 판매 중";
                                }
                            } else if (end && currentTime > end) {
                                return null;
                            }

                            return (
                                <div className={`absolute top-4 left-4 ${badgeBg} backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg`}>
                                    <Calendar size={14} className={iconColor} />
                                    {message}
                                </div>
                            );
                        })()}
                    </div>

                    {/* Right: Details & Purchase */}
                    <div className="md:w-1/2 p-8 md:p-12 flex flex-col">
                        <h1 className="text-3xl font-extrabold text-gray-900 leading-tight mb-4">{title}</h1>

                        <div className="text-gray-600 space-y-4 mb-8 flex-grow">
                            {description.split('\n').map((line, i) => (
                                <p key={i} className="leading-relaxed">{line}</p>
                            ))}
                        </div>

                        {options && options.length > 0 && (
                            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 mb-8">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide">선택 옵션</h3>
                                    {selectedOptions.size > 0 && (
                                        <span className="text-xs font-bold text-[#FF7000] bg-orange-100 px-2 py-0.5 rounded-full">
                                            {selectedOptions.size}개 선택됨
                                        </span>
                                    )}
                                </div>

                                <div className="space-y-3">
                                    {[...options].sort((a, b) => (b.is_required ? 1 : 0) - (a.is_required ? 1 : 0)).map((opt, i) => {
                                        const actualIndex = options.indexOf(opt);
                                        const isSelected = selectedOptions.has(actualIndex);
                                        return (
                                            <button
                                                key={i}
                                                onClick={() => toggleOption(actualIndex)}
                                                className={`w-full flex items-center justify-between p-3 border rounded-xl cursor-pointer transition-all ${isSelected
                                                    ? 'bg-orange-50/50 border-[#FF7000] ring-1 ring-[#FF7000]'
                                                    : 'bg-white border-gray-200 hover:border-orange-300'
                                                    }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${isSelected ? 'bg-[#FF7000] border-[#FF7000]' : 'border-gray-300'
                                                        }`}>
                                                        <Check size={12} className={`transition-colors ${isSelected ? 'text-white' : 'text-transparent'}`} />
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {opt.is_required && (
                                                            <span className="text-[10px] font-bold bg-gray-900 text-white px-1.5 py-0.5 rounded uppercase">필수</span>
                                                        )}
                                                        <span className={`font-semibold ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
                                                            {opt.name}
                                                        </span>
                                                    </div>
                                                </div>
                                                <span className={`text-sm font-bold ${isSelected ? 'text-[#FF7000]' : 'text-gray-500'}`}>
                                                    +{opt.additional_price.toLocaleString()}원
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="border-t border-gray-100 pt-6 mt-auto">
                            <div className="flex items-end justify-between mb-6">
                                <div className="flex flex-col">
                                    <span className="text-gray-500 font-medium text-sm">최종 결제 금액</span>
                                    {selectedOptions.size > 0 && (
                                        <span className="text-[#FF7000] text-xs font-bold mt-1">
                                            기본 {price.toLocaleString()}원 + 옵션 {optionsTotal.toLocaleString()}원
                                        </span>
                                    )}
                                </div>
                                <span className="text-4xl font-extrabold text-gray-900 tracking-tight">
                                    {finalPrice.toLocaleString()}<span className="text-xl font-bold ml-1">원</span>
                                </span>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">구매자 이름</label>
                                    <input
                                        type="text"
                                        placeholder="이름을 입력하세요"
                                        value={buyerName}
                                        onChange={(e) => setBuyerName(e.target.value)}
                                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all placeholder:text-gray-300 font-medium"
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">이메일 주소 (쿠폰 발송용)</label>
                                    <input
                                        type="email"
                                        placeholder="example@email.com"
                                        value={buyerEmail}
                                        onChange={(e) => setBuyerEmail(e.target.value)}
                                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all placeholder:text-gray-300 font-medium"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                onClick={handlePurchase}
                                disabled={Boolean((() => {
                                    return !active || (sale_ends_at && currentTime > new Date(sale_ends_at)) || (sale_starts_at && currentTime < new Date(sale_starts_at)) || isPaying || !buyerEmail || !buyerName;
                                })())}
                                className="w-full bg-[#FF7000] hover:bg-[#E66500] disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-lg font-bold py-4 px-8 rounded-2xl shadow-lg shadow-[#FF7000]/20 hover:shadow-xl hover:shadow-[#FF7000]/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
                            >
                                {(() => {
                                    if (isPaying) return '결제 진행 중...';
                                    if (!active) return '현재 이 상품은 판매가 중지되었습니다';
                                    if (sale_ends_at && currentTime > new Date(sale_ends_at)) return '판매가 종료되었습니다';
                                    if (sale_starts_at && currentTime < new Date(sale_starts_at)) {
                                        const diff = new Date(sale_starts_at).getTime() - currentTime.getTime();
                                        const hours = Math.floor(diff / (1000 * 60 * 60));
                                        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                                        return `판매 시작까지 ${hours > 0 ? `${hours}시간 ` : ''}${mins}분 남음`;
                                    }
                                    return '결제하고 쿠폰 발급받기';
                                })()}
                            </button>
                        </div>
                        <p className="text-center text-xs text-gray-400 mt-4">
                            결제 후 24시간 이내에 입력하신 이메일로 쿠폰 코드가 자동 발송됩니다.
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}
