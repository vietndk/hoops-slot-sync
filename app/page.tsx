import Link from "next/link";
import { JumpToMatch } from "../components/jump-to-match";

function ArrowIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="relative min-h-svh overflow-hidden bg-[#f6f4ef] text-[#1c1c1b]">
      <div className="pointer-events-none absolute -right-28 -top-24 h-72 w-72 rounded-full bg-[#ff6b35]/15 blur-2xl" />
      <div className="mx-auto flex min-h-svh w-full max-w-[430px] flex-col px-5 pb-8 pt-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#ff5a1f] text-xl shadow-[0_6px_16px_rgba(255,90,31,.25)]">🏀</span>
            <span className="text-lg font-black tracking-[-0.04em]">HoopsSlot</span>
          </div>
          <span className="rounded-full border border-black/10 bg-white/70 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-black/45">
            Không cần tài khoản
          </span>
        </header>

        <section className="pb-8 pt-14">
          <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-[#ff5a1f]">Lên kèo trong 30 giây</p>
          <h1 className="max-w-sm text-[43px] font-black leading-[0.96] tracking-[-0.055em]">
            Chốt đội hình.<br />Khỏi trôi tin nhắn.
          </h1>
          <p className="mt-5 max-w-sm text-[15px] leading-6 text-black/55">
            Tạo link, quăng vào Messenger hoặc Zalo. Anh em tự giữ slot, bạn chỉ việc ra sân.
          </p>
        </section>

        <section className="grid gap-3" aria-label="Tạo kèo mới">
          <Link
            className="group flex min-h-28 items-center gap-4 rounded-[26px] bg-[#171716] p-5 text-white shadow-[0_14px_35px_rgba(0,0,0,.16)] transition active:scale-[.98]"
            href="/create?mode=roster"
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#ff5a1f] text-2xl">#</span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-extrabold tracking-tight">Tạo kèo chia slot</span>
              <span className="mt-1 block text-sm text-white/55">Danh sách, số slot & waitlist</span>
            </span>
            <span className="text-white/55 transition group-hover:translate-x-1 group-hover:text-white"><ArrowIcon /></span>
          </Link>

          <Link
            className="group flex min-h-24 items-center gap-4 rounded-[26px] border border-black/8 bg-white p-5 shadow-[0_9px_28px_rgba(32,25,20,.07)] transition active:scale-[.98]"
            href="/create?mode=poll"
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#eee9ff] text-2xl">✦</span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-extrabold tracking-tight">Tạo bình chọn nhanh</span>
              <span className="mt-1 block text-sm text-black/45">Hai lựa chọn, chốt trong một chạm</span>
            </span>
            <span className="text-black/35 transition group-hover:translate-x-1 group-hover:text-black"><ArrowIcon /></span>
          </Link>
        </section>

        <div className="mt-auto pt-9">
          <JumpToMatch />
          <p className="mt-7 text-center text-xs text-black/35">Gọn nhẹ cho những kèo bóng rổ tự phát.</p>
        </div>
      </div>
    </main>
  );
}
