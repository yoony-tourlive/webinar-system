import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-5xl font-extrabold text-[#FF7000] mb-4">TourLive</h1>
      <p className="text-xl text-gray-600 mb-8">웨비나 결제 및 자동 발송 시스템</p>

      <div className="flex gap-4">
        <Link
          href="/admin"
          className="bg-[#FF7000] hover:bg-[#E66500] text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-orange-200 transition-all"
        >
          관리자 페이지 바로가기
        </Link>
      </div>

      <p className="mt-12 text-sm text-gray-400">© 2026 TourLive All rights reserved.</p>
    </div>
  );
}
