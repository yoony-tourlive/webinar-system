import ProductForm from '@/components/admin/ProductForm';
import { supabase } from '@/lib/supabase';
import { notFound } from 'next/navigation';

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const { data: product, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !product) {
        notFound();
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">상품 수정</h2>
                <p className="text-gray-500 text-sm mt-1">상품의 상세 정보를 수정하고 업데이트합니다.</p>
            </div>
            <ProductForm id={id} initialData={product} />
        </div>
    );
}
