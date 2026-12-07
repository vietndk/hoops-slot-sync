"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  generateMatchSlug,
  mapMatchPayload,
  validateMatchForm,
  type FormErrors,
  type PollFormValues,
  type RosterFormValues,
} from "../lib/matches";
import { createClient } from "../lib/supabase/client";
import { hasSupabaseEnvironment } from "../lib/supabase/env";
import type { MatchMode } from "../lib/supabase/database.types";

const inputClass = "mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3.5 text-[15px] font-semibold outline-none transition placeholder:font-normal placeholder:text-black/25 focus:border-[#ff5a1f]/60 focus:ring-4 focus:ring-[#ff5a1f]/10";
const labelClass = "block text-sm font-extrabold tracking-[-0.01em]";

const initialRoster: RosterFormValues = {
  feeText: "",
  hostPasscode: "",
  location: "",
  maxSlots: "24",
  mode: "roster",
  notes: "",
  startTime: "",
  title: "",
};

const initialPoll: PollFormValues = {
  hostPasscode: "",
  mode: "poll",
  options: ["Sân thôi", "Nghỉ ngơi"],
  question: "",
};

function FieldError({ children }: { children?: string }) {
  return children ? <p className="mt-1.5 text-xs font-semibold text-red-600">{children}</p> : null;
}

export function CreateMatchForm({ initialMode }: { initialMode: MatchMode }) {
  const router = useRouter();
  const [mode, setMode] = useState<MatchMode>(initialMode);
  const [roster, setRoster] = useState(initialRoster);
  const [poll, setPoll] = useState(initialPoll);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function changeMode(nextMode: MatchMode) {
    setMode(nextMode);
    setErrors({});
    setSubmitError("");
  }

  function updatePollOption(index: number, value: string) {
    setPoll((current) => ({
      ...current,
      options: current.options.map((option, optionIndex) => optionIndex === index ? value : option),
    }));
    setErrors((current) => ({ ...current, options: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = mode === "roster" ? roster : poll;
    const nextErrors = validateMatchForm(values);
    setErrors(nextErrors);
    setSubmitError("");
    if (Object.keys(nextErrors).length > 0) return;

    if (!hasSupabaseEnvironment()) {
      setSubmitError("Supabase chưa được cấu hình. Thêm URL và anon key để tạo kèo thật.");
      return;
    }

    setIsSubmitting(true);
    const supabase = createClient();

    try {
      let createdSlug = "";
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const slug = generateMatchSlug();
        const { error } = await supabase.rpc("create_match", mapMatchPayload(values, slug));
        if (!error) {
          createdSlug = slug;
          break;
        }
        if (error.code !== "23505") throw error;
      }

      if (!createdSlug) throw new Error("Không tạo được mã kèo duy nhất. Thử lại nhé.");

      const passcode = values.hostPasscode.trim();
      if (passcode) {
        localStorage.setItem(`hoopsslot:host:${createdSlug}`, JSON.stringify({
          passcode,
          token: crypto.randomUUID(),
        }));
      }

      router.push(`/m/${createdSlug}`);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Không thể tạo kèo lúc này. Thử lại nhé.");
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-[20px] bg-black/[.06] p-1.5" role="tablist" aria-label="Loại kèo">
        <button
          aria-selected={mode === "roster"}
          className={`rounded-2xl px-3 py-3 text-sm font-extrabold transition ${mode === "roster" ? "bg-[#171716] text-white shadow-md" : "text-black/45"}`}
          onClick={() => changeMode("roster")}
          role="tab"
          type="button"
        >
          # Chia slot
        </button>
        <button
          aria-selected={mode === "poll"}
          className={`rounded-2xl px-3 py-3 text-sm font-extrabold transition ${mode === "poll" ? "bg-[#171716] text-white shadow-md" : "text-black/45"}`}
          onClick={() => changeMode("poll")}
          role="tab"
          type="button"
        >
          ✦ Bình chọn
        </button>
      </div>

      {mode === "roster" ? (
        <div className="grid gap-5">
          <label className={labelClass}>
            Tên kèo <span className="text-[#ff5a1f]">*</span>
            <input className={inputClass} onChange={(event) => setRoster({ ...roster, title: event.target.value })} placeholder="Pickup 5v5 T7 19h-22h" value={roster.title} />
            <FieldError>{errors.title}</FieldError>
          </label>

          <label className={labelClass}>
            Ngày & giờ <span className="text-[#ff5a1f]">*</span>
            <input className={inputClass} onChange={(event) => setRoster({ ...roster, startTime: event.target.value })} type="datetime-local" value={roster.startTime} />
            <FieldError>{errors.startTime}</FieldError>
          </label>

          <label className={labelClass}>
            Sân / địa điểm <span className="text-[#ff5a1f]">*</span>
            <input className={inputClass} onChange={(event) => setRoster({ ...roster, location: event.target.value })} placeholder="Sân Hồ Kỳ Hoà" value={roster.location} />
            <FieldError>{errors.location}</FieldError>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className={labelClass}>
              Tối đa
              <div className="relative">
                <input className={`${inputClass} pr-14`} inputMode="numeric" min="1" onChange={(event) => setRoster({ ...roster, maxSlots: event.target.value })} type="number" value={roster.maxSlots} />
                <span className="pointer-events-none absolute right-4 top-1/2 mt-1 -translate-y-1/2 text-xs font-bold text-black/35">slot</span>
              </div>
              <FieldError>{errors.maxSlots}</FieldError>
            </label>
            <label className={labelClass}>
              Phí / người
              <input className={inputClass} onChange={(event) => setRoster({ ...roster, feeText: event.target.value })} placeholder="45k" value={roster.feeText} />
            </label>
          </div>

          <label className={labelClass}>
            Giải thưởng / ghi chú
            <textarea className={`${inputClass} min-h-24 resize-none`} onChange={(event) => setRoster({ ...roster, notes: event.target.value })} placeholder="Team win nhiều nhất +1 lốc revive" value={roster.notes} />
          </label>

          <label className={labelClass}>
            Mã chủ kèo <span className="font-normal text-black/35">(không bắt buộc)</span>
            <input autoComplete="new-password" className={inputClass} onChange={(event) => setRoster({ ...roster, hostPasscode: event.target.value })} placeholder="Dùng để quản lý kèo sau này" type="password" value={roster.hostPasscode} />
            <span className="mt-2 block text-xs font-normal leading-5 text-black/40">Mã chỉ được lưu trên thiết bị này, không gửi lên máy chủ.</span>
          </label>
        </div>
      ) : (
        <div className="grid gap-5">
          <label className={labelClass}>
            Câu hỏi bình chọn <span className="text-[#ff5a1f]">*</span>
            <input className={inputClass} onChange={(event) => setPoll({ ...poll, question: event.target.value })} placeholder="Tối CN 7h30-9h?" value={poll.question} />
            <FieldError>{errors.title}</FieldError>
          </label>

          <fieldset>
            <legend className={labelClass}>Lựa chọn <span className="text-[#ff5a1f]">*</span></legend>
            <div className="mt-2 grid gap-2.5">
              {poll.options.map((option, index) => (
                <div className="flex items-center gap-2" key={index}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#eee9ff] text-sm font-black text-[#6047b5]">{index + 1}</span>
                  <input className={`${inputClass} mt-0 min-w-0 flex-1`} onChange={(event) => updatePollOption(index, event.target.value)} value={option} />
                  <button
                    aria-label={`Xoá lựa chọn ${index + 1}`}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-black/10 bg-white text-black/35 disabled:opacity-30"
                    disabled={poll.options.length === 1}
                    onClick={() => setPoll({ ...poll, options: poll.options.filter((_, optionIndex) => optionIndex !== index) })}
                    type="button"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            {poll.options.length < 2 ? (
              <button className="mt-3 text-sm font-extrabold text-[#ff5a1f]" onClick={() => setPoll({ ...poll, options: [...poll.options, ""] })} type="button">
                + Thêm lựa chọn
              </button>
            ) : null}
            <FieldError>{errors.options}</FieldError>
            <p className="mt-2 text-xs leading-5 text-black/40">Phiên bản hiện tại hỗ trợ đúng 2 lựa chọn, khớp với cấu trúc bình chọn.</p>
          </fieldset>

          <label className={labelClass}>
            Mã chủ kèo <span className="font-normal text-black/35">(không bắt buộc)</span>
            <input autoComplete="new-password" className={inputClass} onChange={(event) => setPoll({ ...poll, hostPasscode: event.target.value })} placeholder="Dùng để quản lý bình chọn" type="password" value={poll.hostPasscode} />
            <span className="mt-2 block text-xs font-normal leading-5 text-black/40">Mã chỉ được lưu trên thiết bị này, không gửi lên máy chủ.</span>
          </label>
        </div>
      )}

      {submitError ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold leading-5 text-red-700" role="alert">
          {submitError}
        </div>
      ) : null}

      <button
        className="mt-7 flex w-full items-center justify-center gap-2 rounded-[20px] bg-[#ff5a1f] px-5 py-4 text-base font-black text-white shadow-[0_12px_28px_rgba(255,90,31,.28)] transition active:scale-[.98] disabled:cursor-wait disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Đang tạo kèo…" : mode === "roster" ? "Tạo kèo & lấy link →" : "Tạo bình chọn & lấy link →"}
      </button>
    </form>
  );
}
