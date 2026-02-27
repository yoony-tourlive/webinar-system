import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { sendCouponEmail } from '@/lib/brevo';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { imp_uid, merchant_uid, buyer_email, buyer_name, amount, product_id, option_names } = body;

        console.log('Payment confirmation started:', { imp_uid, merchant_uid });

        const supabase = await createClient();

        // 1. Call Atomic Transaction RPC
        const { error: rpcError } = await supabase.rpc('confirm_payment', {
            p_imp_uid: imp_uid,
            p_merchant_uid: merchant_uid,
            p_buyer_email: buyer_email,
            p_amount: amount,
            p_product_id: product_id,
            p_option_names: option_names
        });

        if (rpcError) {
            console.error('RPC Error:', rpcError);
            // Check for custom exception message
            const isOutOfStock = rpcError.message.includes('COUPON_OUT_OF_STOCK');
            return NextResponse.json(
                {
                    success: false,
                    message: rpcError.message,
                    code: isOutOfStock ? 'COUPON_OUT_OF_STOCK' : 'UNKNOWN'
                },
                { status: 500 }
            );
        }

        // 2. Fetch Product Info & Assigned Coupons to send email
        const { data: product } = await supabase
            .from('products')
            .select('title, brevo_template_id')
            .eq('id', product_id)
            .single();

        // Fetch ALL coupons assigned to this transaction (linked by order_uid)
        const { data: coupons } = await supabase
            .from('coupons')
            .select('code, expired_at, option_name')
            .eq('order_uid', imp_uid)
            .eq('is_used', true);

        if (product && coupons && coupons.length > 0) {
            // Aggregate coupon codes into a formatted list
            const couponCodesList = coupons.map(c =>
                c.option_name ? `[${c.option_name}] ${c.code}` : `[기본 상품] ${c.code}`
            ).join('\n');

            const firstCoupon = coupons[0];
            const expiredAtFormatted = firstCoupon.expired_at
                ? new Date(firstCoupon.expired_at).toISOString().split('T')[0]
                : '무제한';

            // Non-blocking email send
            sendCouponEmail({
                email: buyer_email,
                name: buyer_name || '구매자',
                productName: product.title,
                couponCode: couponCodesList, // Pass the aggregated list
                expiredAt: expiredAtFormatted,
                templateId: product.brevo_template_id
            }).catch(err => console.error('Email sending failed in background:', err));
        }

        return NextResponse.json({
            success: true,
            message: 'Payment and coupon allocation completed successfully. Email sent in background.',
            data: { imp_uid, merchant_uid }
        });
    } catch (error: any) {
        console.error('Payment confirmation error:', error);
        return NextResponse.json(
            { success: false, message: error.message },
            { status: 500 }
        );
    }
}
