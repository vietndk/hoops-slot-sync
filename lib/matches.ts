import type { Database, MatchMode } from "./supabase/database.types";

export type RosterFormValues = {
  feeText: string;
  hostPasscode: string;
  location: string;
  maxSlots: string;
  mode: "roster";
  notes: string;
  startTime: string;
  title: string;
};

export type PollFormValues = {
  hostPasscode: string;
  mode: "poll";
  options: string[];
  question: string;
};

export type MatchFormValues = RosterFormValues | PollFormValues;
export type MatchPayload = Database["public"]["Functions"]["create_match"]["Args"];
export type FormErrors = Partial<Record<"title" | "startTime" | "location" | "maxSlots" | "options", string>>;

const SLUG_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

export function generateMatchSlug(
  now = Date.now(),
  randomBytes: Uint8Array = crypto.getRandomValues(new Uint8Array(10)),
): string {
  const randomPart = Array.from(randomBytes, (byte) => SLUG_ALPHABET[byte % SLUG_ALPHABET.length]).join("");
  return `m-${now.toString(36)}-${randomPart}`;
}

export function normalizeMatchSlug(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  try {
    const url = new URL(trimmed.includes("://") ? trimmed : `https://hoopsslot.local/${trimmed}`);
    const matchPath = url.pathname.match(/\/m\/([^/]+)/);
    return decodeURIComponent(matchPath?.[1] ?? url.pathname.replace(/^\/+|\/+$/g, ""));
  } catch {
    return trimmed.replace(/^\/+|\/+$/g, "").replace(/^m\//, "");
  }
}

export function validateMatchForm(values: MatchFormValues): FormErrors {
  const errors: FormErrors = {};

  if (values.mode === "roster") {
    if (!values.title.trim()) errors.title = "Nhập tên kèo để mọi người dễ nhận ra.";
    if (!values.startTime || Number.isNaN(new Date(values.startTime).getTime())) {
      errors.startTime = "Chọn ngày và giờ bắt đầu.";
    }
    if (!values.location.trim()) errors.location = "Nhập tên sân hoặc địa điểm.";

    const maxSlots = Number(values.maxSlots);
    if (!Number.isInteger(maxSlots) || maxSlots < 1) {
      errors.maxSlots = "Số slot phải là số nguyên lớn hơn 0.";
    }
  } else {
    if (!values.question.trim()) errors.title = "Nhập câu hỏi bình chọn.";
    const options = values.options.map((option) => option.trim());
    if (options.length !== 2 || options.some((option) => !option)) {
      errors.options = "Cần đúng 2 lựa chọn có nội dung.";
    } else if (options[0].toLocaleLowerCase("vi") === options[1].toLocaleLowerCase("vi")) {
      errors.options = "Hai lựa chọn phải khác nhau.";
    }
  }

  return errors;
}

export function mapMatchPayload(values: MatchFormValues, slug: string): MatchPayload {
  const errors = validateMatchForm(values);
  if (Object.keys(errors).length > 0) throw new Error("Match form is invalid");

  if (values.mode === "roster") {
    return {
      p_fee_text: values.feeText.trim() || null,
      p_location: values.location.trim(),
      p_max_slots: Number(values.maxSlots),
      p_mode: "roster",
      p_notes: values.notes.trim() || null,
      p_poll_option_one: null,
      p_poll_option_two: null,
      p_slug: slug,
      p_start_time: new Date(values.startTime).toISOString(),
      p_title: values.title.trim(),
    };
  }

  return {
    p_fee_text: null,
    p_location: null,
    p_max_slots: null,
    p_mode: "poll",
    p_notes: null,
    p_poll_option_one: values.options[0].trim(),
    p_poll_option_two: values.options[1].trim(),
    p_slug: slug,
    p_start_time: null,
    p_title: values.question.trim(),
  };
}

export function modeLabel(mode: MatchMode): string {
  return mode === "roster" ? "Kèo chia slot" : "Bình chọn nhanh";
}
