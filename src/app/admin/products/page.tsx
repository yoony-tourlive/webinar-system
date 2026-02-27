'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Product } from '@/types/database';
import Link from 'next/link';
import { Plus, Edit2, Trash2, ExternalLink } from 'lucide-react';

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchProducts();
    }, []);

    async function fetchProducts() {
        setLoading(true);
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching products:', error);
        } else {
            setProducts(data || []);
        }
        setLoading(false);
    }

    async function deleteProduct(id: string) {
        if (!confirm('정말로 이 상품을 삭제하시겠습니까? 관련 데이터가 모두 삭제됩니다.')) return;

        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id);

        if (error) {
            alert('상품 삭제 중 오류가 발생했습니다: ' + error.message);
        } else {
            setProducts(products.filter(p => p.id !== id));
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">상품 관리</h2>
                    <p className="text-gray-500 text-sm mt-1">등록된 상품을 관리하고 수정할 수 있습니다.</p>
                </div>
                <Link
                    href="/admin/products/new"
                    className="bg-[#FF7000] hover:bg-[#E66500] text-white px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1.5 transition-colors"
                >
                    <Plus size={16} />
                    새 상품 등록
                </Link>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold">
                            <th className="px-6 py-4">상품 정보</th>
                            <th className="px-6 py-4 text-center">가격</th>
                            <th className="px-6 py-4 text-center">상태</th>
                            <th className="px-6 py-4 text-center">특가 기간</th>
                            <th className="px-6 py-4 text-right">관리</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                                    데이터를 불러오는 중입니다...
                                </td>
                            </tr>
                        ) : products.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                                    등록된 상품이 없습니다.
                                </td>
                            </tr>
                        ) : (
                            products.map((product) => (
                                <tr key={product.id} className="hover:bg-gray-50/50 transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-4">
                                            {product.image_url ? (
                                                <img src={product.image_url} alt={product.title} className="w-12 h-16 object-cover rounded shadow-sm" />
                                            ) : (
                                                <div className="w-12 h-16 bg-gray-100 rounded flex items-center justify-center text-gray-300">
                                                    UI
                                                </div>
                                            )}
                                            <div>
                                                <div className="font-bold text-gray-900 flex items-center gap-2">
                                                    {product.title}
                                                    <a href={`/products/${product.id}`} target="_blank" rel="noreferrer" className="text-gray-300 hover:text-[#FF7000]">
                                                        <ExternalLink size={14} />
                                                    </a>
                                                </div>
                                                <div className="text-xs text-gray-500 mt-0.5 line-clamp-1 max-w-xs">{product.description}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center font-semibold text-gray-700">
                                        {product.price.toLocaleString()}원
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        {!product.active ? (
                                            <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-gray-100 text-gray-500">
                                                중지
                                            </span>
                                        ) : (
                                            (() => {
                                                const now = new Date();
                                                const start = product.sale_starts_at ? new Date(product.sale_starts_at) : null;
                                                const end = product.sale_ends_at ? new Date(product.sale_ends_at) : null;

                                                if (start && now < start) {
                                                    return (
                                                        <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-600">
                                                            판매 전
                                                        </span>
                                                    );
                                                }
                                                if (end && now > end) {
                                                    return (
                                                        <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-red-50 text-red-600">
                                                            판매 종료
                                                        </span>
                                                    );
                                                }
                                                return (
                                                    <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-green-50 text-green-700">
                                                        판매 중
                                                    </span>
                                                );
                                            })()
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-center text-[11px] text-gray-500 leading-relaxed font-medium">
                                        {product.sale_starts_at ? (
                                            <div className="flex flex-col items-center">
                                                <span>{new Date(product.sale_starts_at).toLocaleDateString()} {new Date(product.sale_starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                                                <span className="text-[10px] text-gray-300">~</span>
                                                <span>{product.sale_ends_at ? `${new Date(product.sale_ends_at).toLocaleDateString()} ${new Date(product.sale_ends_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}` : '무제한'}</span>
                                            </div>
                                        ) : (
                                            product.sale_ends_at ? new Date(product.sale_ends_at).toLocaleString() : '-'
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => {
                                                    const url = `${window.location.origin}/products/${product.id}`;
                                                    navigator.clipboard.writeText(url);
                                                    alert('공유 URL이 복사되었습니다!');
                                                }}
                                                className="p-2 text-gray-400 hover:text-[#FF7000] hover:bg-orange-50 rounded-lg transition-colors border border-transparent hover:border-orange-100 flex items-center gap-1 text-[10px] font-bold uppercase"
                                                title="공유 URL 복사"
                                            >
                                                <ExternalLink size={16} />
                                                URL
                                            </button>
                                            <Link
                                                href={`/admin/products/${product.id}`}
                                                className="p-2 text-gray-400 hover:text-[#FF7000] hover:bg-orange-50 rounded-lg transition-colors border border-transparent hover:border-orange-100"
                                            >
                                                <Edit2 size={18} />
                                            </Link>
                                            <button
                                                onClick={() => deleteProduct(product.id)}
                                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
