'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Product } from '@/types/database';
import { ArrowLeft, Save, Plus, Trash2, Calendar, Ticket, Clock, Upload, Loader2, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';
import { format, differenceInDays } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';

interface Option {
    name: string;
    additional_price: number;
    is_required?: boolean;
}

interface ProductFormProps {
    id?: string;
    initialData?: Product;
}

export default function ProductForm({ id, initialData }: ProductFormProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);

    // Basic Info
    const [title, setTitle] = useState(initialData?.title || '');
    const [description, setDescription] = useState(initialData?.description || '');
    const [price, setPrice] = useState(initialData?.price || 0);
    const [imageUrl, setImageUrl] = useState(initialData?.image_url || '');
    const [active, setActive] = useState(initialData?.active ?? true);

    // DateTime fields (datetime-local expects YYYY-MM-DDTHH:mm format)
    const formatForInput = (dateStr: string | null | undefined) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return '';
        return format(d, "yyyy-MM-dd'T'HH:mm");
    };

    const [saleStartsAt, setSaleStartsAt] = useState(formatForInput(initialData?.sale_starts_at));
    const [saleEndsAt, setSaleEndsAt] = useState(formatForInput(initialData?.sale_ends_at));

    // Coupon Logic
    const [couponValidUntil, setCouponValidUntil] = useState('');
    const [couponValidDays, setCouponValidDays] = useState(initialData?.coupon_valid_days || 30);
    const [brevoTemplateId, setBrevoTemplateId] = useState<number | string>(initialData?.brevo_template_id || '');

    // Options Logic
    const [productOptions, setProductOptions] = useState<Option[]>(
        Array.isArray(initialData?.options)
            ? [...initialData.options].sort((a, b) => (b.is_required ? 1 : 0) - (a.is_required ? 1 : 0))
            : []
    );
    const [newOptionName, setNewOptionName] = useState('');
    const [newOptionPrice, setNewOptionPrice] = useState(0);
    const [newOptionIsRequired, setNewOptionIsRequired] = useState(false);

    useEffect(() => {
        if (initialData?.coupon_valid_days) {
            const date = new Date();
            date.setDate(date.getDate() + initialData.coupon_valid_days);
            setCouponValidUntil(format(date, "yyyy-MM-dd'T'HH:mm"));
        }
    }, [initialData]);

    const handleCouponDateChange = (dateStr: string) => {
        setCouponValidUntil(dateStr);
        if (dateStr) {
            const days = differenceInDays(new Date(dateStr), new Date());
            setCouponValidDays(days > 0 ? days : 0);
        }
    };

    const addOption = () => {
        if (newOptionName.trim()) {
            const updated = [...productOptions, {
                name: newOptionName.trim(),
                additional_price: newOptionPrice,
                is_required: newOptionIsRequired
            }].sort((a, b) => (b.is_required ? 1 : 0) - (a.is_required ? 1 : 0));

            setProductOptions(updated);
            setNewOptionName('');
            setNewOptionPrice(0);
            setNewOptionIsRequired(false);
        }
    };

    const removeOption = (index: number) => {
        setProductOptions(productOptions.filter((_, i) => i !== index));
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        try {
            setUploadingImage(true);
            if (!e.target.files || e.target.files.length === 0) {
                return;
            }

            const file = e.target.files[0];
            const fileExt = file.name.split('.').pop();
            const fileName = `${uuidv4()}.${fileExt}`;
            const filePath = `${fileName}`;

            // Upload the file to Supabase storage 'product-images' bucket
            const { error: uploadError } = await supabase.storage
                .from('product-images')
                .upload(filePath, file);

            if (uploadError) {
                throw uploadError;
            }

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('product-images')
                .getPublicUrl(filePath);

            setImageUrl(publicUrl);
        } catch (error: any) {
            console.error('Error uploading image:', error);
            alert('이미지 업로드에 실패했습니다: ' + error.message);
        } finally {
            setUploadingImage(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        const productData = {
            title,
            description,
            price,
            image_url: imageUrl,
            active,
            sale_starts_at: saleStartsAt ? new Date(saleStartsAt).toISOString() : null,
            sale_ends_at: saleEndsAt ? new Date(saleEndsAt).toISOString() : null,
            coupon_valid_days: couponValidDays,
            options: productOptions,
            brevo_template_id: brevoTemplateId ? Number(brevoTemplateId) : null,
        };

        let error;
        if (id) {
            const { error: updateError } = await supabase
                .from('products')
                .update(productData)
                .eq('id', id);
            error = updateError;
        } else {
            const { error: insertError } = await supabase
                .from('products')
                .insert([productData]);
            error = insertError;
        }

        if (error) {
            alert('상품 저장 중 오류가 발생했습니다: ' + error.message);
        } else {
            router.push('/admin/products');
            router.refresh();
        }
        setLoading(false);
    };

    return (
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-8 pb-20">
            <div className="flex items-center justify-between">
                <Link href="/admin/products" className="text-gray-500 hover:text-gray-900 flex items-center gap-2 text-sm font-medium">
                    <ArrowLeft size={16} />
                    목록으로 돌아가기
                </Link>
                <button
                    type="submit"
                    disabled={loading || uploadingImage}
                    className="bg-[#FF7000] hover:bg-[#E66500] text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                    <Save size={18} />
                    {(loading || uploadingImage) ? '처리 중...' : '상품 저장'}
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Basic Info */}
                <div className="md:col-span-2 space-y-6">
                    <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
                        <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">기본 정보</h3>

                        <div className="space-y-1">
                            <label className="text-sm font-semibold text-gray-700">상품명</label>
                            <input
                                type="text"
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="상품명을 입력하세요"
                                className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-semibold text-gray-700">상품 설명</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={4}
                                placeholder="상품에 대한 상세 설명을 입력하세요."
                                className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all resize-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1 col-span-2">
                                <label className="text-sm font-semibold text-gray-700">기본 가격 (원)</label>
                                <input
                                    type="number"
                                    required
                                    value={price}
                                    onChange={(e) => setPrice(Number(e.target.value))}
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                                />
                            </div>
                        </div>
                    </section>

                    <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
                        <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">옵션 및 가격 설정</h3>
                        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                            <div className="md:col-span-2">
                                <label className="text-xs font-bold text-gray-500 mb-1 block">옵션명</label>
                                <input
                                    type="text"
                                    value={newOptionName}
                                    onChange={(e) => setNewOptionName(e.target.value)}
                                    placeholder="옵션명 입력"
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addOption())}
                                />
                            </div>
                            <div className="md:col-span-1">
                                <label className="text-xs font-bold text-gray-500 mb-1 block">추가 금액</label>
                                <input
                                    type="number"
                                    value={newOptionPrice}
                                    onChange={(e) => setNewOptionPrice(Number(e.target.value))}
                                    placeholder="+0"
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all text-right"
                                />
                            </div>
                            <div className="md:col-span-2 flex flex-col justify-end">
                                <label className="flex items-center gap-2 h-[42px] cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={newOptionIsRequired}
                                        onChange={(e) => setNewOptionIsRequired(e.target.checked)}
                                        className="w-4 h-4 text-[#FF7000] border-gray-300 rounded focus:ring-[#FF7000]"
                                    />
                                    <span className="text-sm font-semibold text-gray-600 group-hover:text-[#FF7000] transition-colors">필수 선택 여부</span>
                                </label>
                            </div>
                            <div className="flex items-end">
                                <button
                                    type="button"
                                    onClick={addOption}
                                    className="w-full bg-gray-100 hover:bg-[#FF7000] hover:text-white text-gray-700 h-[42px] rounded-lg font-bold transition-all flex items-center justify-center gap-1"
                                >
                                    <Plus size={16} /> 추가
                                </button>
                            </div>
                        </div>

                        <div className="space-y-2 mt-4">
                            {productOptions.map((option, index) => (
                                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100 group">
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-2">
                                            {option.is_required && (
                                                <span className="text-[10px] font-bold bg-gray-900 text-white px-1.5 py-0.5 rounded uppercase">필수</span>
                                            )}
                                            <span className="font-bold text-gray-700">{option.name}</span>
                                        </div>
                                        <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">
                                            +{option.additional_price.toLocaleString()}원
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeOption(index)}
                                        className="text-gray-400 hover:text-red-500 p-1"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))}
                            {productOptions.length === 0 && (
                                <div className="text-center py-6 text-gray-400 text-sm">
                                    추가된 옵션이 없습니다. (기본 구성으로 판매)
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* Sidebar Settings */}
                <div className="space-y-6">
                    <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
                        <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">이미지 설정</h3>
                        <div className="aspect-[3/4] bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 flex flex-col items-center justify-center overflow-hidden relative group">
                            {imageUrl ? (
                                <>
                                    <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <button type="button" onClick={() => setImageUrl('')} className="bg-white text-red-600 p-2 rounded-full shadow-lg">
                                            <Trash2 size={20} />
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <div className="text-center p-4 w-full h-full flex items-center justify-center">
                                    {uploadingImage ? (
                                        <div className="flex flex-col items-center">
                                            <Loader2 size={32} className="text-[#FF7000] animate-spin mb-2" />
                                            <p className="text-sm font-medium text-gray-500">업로드 중...</p>
                                        </div>
                                    ) : (
                                        <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center hover:bg-gray-100 transition-colors rounded-lg group">
                                            <div className="w-12 h-12 bg-white shadow-sm border border-gray-100 rounded-full flex items-center justify-center text-[#FF7000] mb-3 group-hover:scale-110 transition-transform">
                                                <Upload size={20} />
                                            </div>
                                            <p className="text-sm font-bold text-gray-700">이미지 업로드</p>
                                            <p className="text-xs text-gray-400 mt-1">클릭하여 파일 선택</p>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={handleImageUpload}
                                                disabled={uploadingImage}
                                            />
                                        </label>
                                    )}
                                </div>
                            )}
                        </div>
                        {imageUrl && (
                            <div className="flex items-center gap-2 p-2 bg-green-50 text-green-700 text-xs rounded-lg border border-green-100 font-medium break-all">
                                <ImageIcon size={14} className="flex-shrink-0" />
                                이미지 등록 완료
                            </div>
                        )}
                    </section>

                    <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
                        <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">판매 기간 및 유효일</h3>

                        <div className="grid grid-cols-1 gap-4">
                            <div className="space-y-1">
                                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                    <Clock size={14} className="text-[#FF7000]" />
                                    판매 시작 일시
                                </label>
                                <input
                                    type="datetime-local"
                                    value={saleStartsAt}
                                    onChange={(e) => setSaleStartsAt(e.target.value)}
                                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                    <Clock size={14} className="text-[#FF7000]" />
                                    특가 종료 일시
                                </label>
                                <input
                                    type="datetime-local"
                                    value={saleEndsAt}
                                    onChange={(e) => setSaleEndsAt(e.target.value)}
                                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                                />
                            </div>
                        </div>

                        <div className="space-y-1 pt-2">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <Ticket size={14} className="text-[#FF7000]" />
                                쿠폰 유효 일시
                            </label>
                            <input
                                type="datetime-local"
                                value={couponValidUntil}
                                onChange={(e) => handleCouponDateChange(e.target.value)}
                                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                            />
                        </div>

                        <div className="space-y-1 pt-2">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <Plus size={14} className="text-[#FF7000]" />
                                Brevo 템플릿 ID (숫자)
                            </label>
                            <input
                                type="number"
                                value={brevoTemplateId}
                                onChange={(e) => setBrevoTemplateId(e.target.value)}
                                placeholder="예: 123"
                                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:border-[#FF7000] focus:ring-1 focus:ring-[#FF7000] outline-none transition-all"
                            />
                            <p className="text-[10px] text-gray-400">결제 완료 시 발송될 Brevo Transactional 템플릿 번호를 입력하세요.</p>
                        </div>
                    </section>
                </div>
            </div>
        </form>
    );
}
