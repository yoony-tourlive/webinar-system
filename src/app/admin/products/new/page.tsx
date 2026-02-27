import ProductForm from '@/components/admin/ProductForm';

export default function NewProductPage() {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">새 상품 등록</h2>
                <p className="text-gray-500 text-sm mt-1">상품의 정보를 입력하세요.</p>
            </div>
            <ProductForm />
        </div>
    );
}
