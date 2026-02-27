export async function sendCouponEmail({
    email,
    name,
    productName,
    couponCode,
    expiredAt,
    templateId
}: {
    email: string;
    name: string;
    productName: string;
    couponCode: string;
    expiredAt: string;
    templateId?: number | null;
}) {
    const apiKey = process.env.BREVO_API_KEY;
    const adminEmail = process.env.ADMIN_EMAIL || 'yoony@tourlive.co.kr';

    if (!apiKey) {
        console.error('BREVO_API_KEY is missing');
        return { success: false, error: 'API Key missing' };
    }

    const url = 'https://api.brevo.com/v3/smtp/email';
    let body: any = {};

    if (templateId) {
        // Send to buyer using template
        body = {
            templateId: Number(templateId),
            to: [{ email, name }],
            params: {
                BUYER_NAME: name,
                PRODUCT_NAME: productName,
                COUPON_CODE: couponCode,
                EXPIRED_AT: expiredAt
            }
        };
    } else {
        // Fallback: Notify admin, do not send to buyer
        body = {
            subject: '[알림] 쿠폰 발송 실패 - 템플릿 미설정',
            sender: { email: 'noreply@tourlive.co.kr', name: 'TourLive Webinar' },
            to: [{ email: adminEmail, name: 'Webinar Admin' }],
            htmlContent: `
                <h2>쿠폰 발송 실패 알림</h2>
                <p>상품 <strong>${productName}</strong>에 Brevo 템플릿 ID가 설정되어 있지 않아 구매자에게 메일을 발송하지 못했습니다.</p>
                <hr />
                <ul>
                    <li><strong>구매자 이름:</strong> ${name}</li>
                    <li><strong>구매자 이메일:</strong> ${email}</li>
                    <li><strong>발급된 쿠폰 목록:</strong><br />${couponCode.replace(/\n/g, '<br />')}</li>
                    <li><strong>만료일:</strong> ${expiredAt}</li>
                </ul>
                <p>관리자 페이지에서 템플릿 ID를 설정한 후 수동으로 안내해 주세요.</p>
            `
        };
    }

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'api-key': apiKey,
                'content-type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        const result = await response.json();

        if (response.ok) {
            console.log('Brevo Email sent successfully:', result.messageId);
            return { success: true, messageId: result.messageId };
        } else {
            console.error('Brevo API Error:', result);
            return { success: false, error: result.message };
        }
    } catch (error: any) {
        console.error('Brevo Network Error:', error);
        return { success: false, error: error.message };
    }
}
