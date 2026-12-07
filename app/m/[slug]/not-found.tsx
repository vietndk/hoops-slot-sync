import Link from "next/link";

export default function MatchNotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-[#f6f4ef] px-5 text-[#1c1c1b]">
      <div className="w-full max-w-sm text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-[28px] bg-white text-4xl shadow-sm">🏀</span>
        <p className="mt-7 text-xs font-black uppercase tracking-[0.18em] text-[#ff5a1f]">404 · Lạc sân rồi</p>
        <h1 className="mt-3 text-3xl font-black tracking-[-0.05em]">Không tìm thấy kèo</h1>
        <p className="mt-3 text-sm leading-6 text-black/50">Mã kèo không tồn tại, link bị thiếu, hoặc kèo đã được gỡ.</p>
        <Link className="mt-7 inline-flex rounded-2xl bg-[#171716] px-5 py-3.5 text-sm font-black text-white" href="/">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}
