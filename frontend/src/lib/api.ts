import type {
  AlumniSubmissionRecord,
  AnalyzeResponse,
  CatalogResponse,
  CommunityPostRecord,
  CustomProgramInput,
  FxScenario,
  LenderType,
  VedChatResponse,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL !== undefined
    ? process.env.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, "")
    : "http://127.0.0.1:8000";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) {
        message = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
      }
    } catch {
      // Keep default status message
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export function fetchCatalog(): Promise<CatalogResponse> {
  return requestJson<CatalogResponse>("/api/catalog");
}

export function runAnalysis(params: {
  program_id?: string | null;
  custom_program?: CustomProgramInput | null;
  origin_code?: string;
  stay_mode?: "dorm" | "shared" | "studio" | "homestay";
  scholarship_offset_local?: number;
  loan_amount_inr: number;
  tenure_years: number;
  lender_type_filter?: LenderType | null;
  selected_lender_id?: string | null;
  fx_scenario: FxScenario;
  emergency_reserve_inr: number;
  monthly_living_override_local?: number | null;
}): Promise<AnalyzeResponse> {
  return requestJson<AnalyzeResponse>("/api/analyze", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export function fetchAlumniSubmissions(
  countryCode?: string
): Promise<AlumniSubmissionRecord[]> {
  const qs = countryCode ? `?country_code=${encodeURIComponent(countryCode)}` : "";
  return requestJson<AlumniSubmissionRecord[]>(`/api/alumni/submissions${qs}`);
}

export function submitAlumniRecord(payload: {
  country_code: string;
  university_name: string;
  course_name: string;
  graduation_year: number;
  actual_tuition_total_local: number;
  actual_monthly_living_local: number;
  starting_salary_annual_local?: number | null;
  months_to_first_job?: number | null;
  lender_used?: string | null;
  notes?: string | null;
}): Promise<AlumniSubmissionRecord> {
  return requestJson<AlumniSubmissionRecord>("/api/alumni/submissions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchCommunityPosts(
  category?: "alumni_qa" | "consultant_pitch"
): Promise<CommunityPostRecord[]> {
  const qs = category ? `?category=${encodeURIComponent(category)}` : "";
  return requestJson<CommunityPostRecord[]>(`/api/alumni/qa${qs}`);
}

export function submitCommunityPost(payload: {
  category: "alumni_qa" | "consultant_pitch";
  country_code?: string | null;
  author_label: string;
  title: string;
  body: string;
  has_commercial_disclosure: boolean;
}): Promise<CommunityPostRecord> {
  return requestJson<CommunityPostRecord>("/api/alumni/qa", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function sendVedMessage(payload: {
  message: string;
  language: "auto" | "en" | "hi" | "pa";
  active_program_id?: string | null;
  loan_amount_inr?: number;
  tenure_years?: number;
  fx_scenario: FxScenario;
}): Promise<VedChatResponse> {
  return requestJson<VedChatResponse>("/api/ved/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
