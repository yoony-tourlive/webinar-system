export interface Product {
    id: string;
    title: string;
    description: string;
    price: number;
    image_url: string;
    options: { name: string; additional_price: number; is_required?: boolean }[];
    active: boolean;
    sale_starts_at: string | null;
    sale_ends_at: string | null;
    coupon_valid_days: number;
    brevo_template_id: number | null;
    created_at: string;
}
;

export type Coupon = {
    id: string;
    code: string;
    product_id: string;
    is_used: boolean;
    user_email: string | null;
    option_name: string | null;
    order_uid: string | null;
    expired_at: string | null;
    created_at: string;
};

export type Order = {
    id: string;
    imp_uid: string;
    buyer_email: string;
    amount: number;
    status: string;
    product_id: string | null;
    selected_options: string[] | null;
    created_at: string;
};
