"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Send, ShieldCheck } from "lucide-react";
import {
  fetchAlumniSubmissions,
  fetchCommunityPosts,
  submitAlumniRecord,
  submitCommunityPost,
} from "@/lib/api";
import { countryFlagLabel, formatLocal } from "@/lib/format";
import type {
  AlumniSubmissionRecord,
  CommunityPostRecord,
  CountryRecord,
} from "@/lib/types";
import { EmptyState, ErrorBanner, LoadingPanel } from "./StateFeedback";

interface CommunityPanelProps {
  countries: CountryRecord[];
}

export function CommunityPanel({ countries }: CommunityPanelProps) {
  const [submissions, setSubmissions] = useState<AlumniSubmissionRecord[]>([]);
  const [posts, setPosts] = useState<CommunityPostRecord[]>([]);
  const [boardTab, setBoardTab] = useState<"alumni_qa" | "consultant_pitch">("alumni_qa");
  const [countryFilter, setCountryFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  const [subForm, setSubForm] = useState({
    country_code: "USA",
    university_name: "",
    course_name: "",
    graduation_year: 2025,
    actual_tuition_total_local: "",
    actual_monthly_living_local: "",
    starting_salary_annual_local: "",
    months_to_first_job: "",
    lender_used: "",
    notes: "",
  });

  const [qaOpen, setQaOpen] = useState(false);
  const [qaSubmitting, setQaSubmitting] = useState(false);
  const [qaSuccess, setQaSuccess] = useState<string | null>(null);
  const [qaForm, setQaForm] = useState({
    category: "alumni_qa" as "alumni_qa" | "consultant_pitch",
    country_code: "DEU",
    author_label: "Anonymous Graduate",
    title: "",
    body: "",
    has_commercial_disclosure: false,
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [subs, qa] = await Promise.all([
        fetchAlumniSubmissions(countryFilter || undefined),
        fetchCommunityPosts(),
      ]);
      setSubmissions(subs);
      setPosts(qa);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load community records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countryFilter]);

  const currencySymbol = (code: string) =>
    countries.find((c) => c.code === code)?.currency_symbol || "$";

  const handleSubmitAlumni = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitErr(null);
    setSubmitSuccess(null);
    try {
      await submitAlumniRecord({
        country_code: subForm.country_code,
        university_name: subForm.university_name,
        course_name: subForm.course_name,
        graduation_year: Number(subForm.graduation_year),
        actual_tuition_total_local: Number(subForm.actual_tuition_total_local),
        actual_monthly_living_local: Number(subForm.actual_monthly_living_local),
        starting_salary_annual_local: subForm.starting_salary_annual_local
          ? Number(subForm.starting_salary_annual_local)
          : null,
        months_to_first_job: subForm.months_to_first_job
          ? Number(subForm.months_to_first_job)
          : null,
        lender_used: subForm.lender_used || null,
        notes: subForm.notes || null,
      });
      setSubmitSuccess("Submitted anonymously with status 'Pending Verification'.");
      setSubForm({
        country_code: subForm.country_code,
        university_name: "",
        course_name: "",
        graduation_year: 2025,
        actual_tuition_total_local: "",
        actual_monthly_living_local: "",
        starting_salary_annual_local: "",
        months_to_first_job: "",
        lender_used: "",
        notes: "",
      });
      await loadData();
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : "Could not submit record.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitQa = async (e: React.FormEvent) => {
    e.preventDefault();
    setQaSubmitting(true);
    setQaSuccess(null);
    try {
      await submitCommunityPost(qaForm);
      setQaSuccess(
        qaForm.has_commercial_disclosure || qaForm.category === "consultant_pitch"
          ? "Post filed under the quarantined Consultant/Agent Pitches tab."
          : "Question posted to the non-commercial Alumni Q&A board."
      );
      setQaForm({
        category: "alumni_qa",
        country_code: "DEU",
        author_label: "Anonymous Graduate",
        title: "",
        body: "",
        has_commercial_disclosure: false,
      });
      await loadData();
    } finally {
      setQaSubmitting(false);
    }
  };

  const visiblePosts = posts.filter((p) => p.category === boardTab);

  return (
    <div className="tc-panel-enter space-y-6">
      <div className="ledger-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#231811]">
              Alumni Ledger &amp; <span className="brand-text">Q&amp;A Board</span>
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5E4B3B]">
              Anonymous student-reported tuition, living expenses, and starting salaries tagged by moderation status. Commercial pitches are quarantined away from peer threads.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="brand-btn rounded-full px-4 py-2 text-xs font-semibold"
          >
            {formOpen ? "Hide Form" : "Submit Anonymous Actuals"}
          </button>
        </div>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmitAlumni} className="ledger-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#231811]">Anonymous Alumni Submission</h2>
          {submitSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-[#1A4D38]/28 bg-[#E7F2EC] px-3 py-2 text-xs text-[#1A4D38]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{submitSuccess}</span>
            </div>
          )}
          {submitErr && (
            <div className="flex items-center gap-2 rounded-xl border border-[#993333]/30 bg-[#F8EAE8] px-3 py-2 text-xs text-[#7C2323]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{submitErr}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={subForm.country_code}
              onChange={(e) => setSubForm({ ...subForm, country_code: e.target.value })}
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] outline-none"
            >
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.currency_code})
                </option>
              ))}
            </select>
            <input
              required
              value={subForm.university_name}
              onChange={(e) => setSubForm({ ...subForm, university_name: e.target.value })}
              placeholder="University *"
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] outline-none"
            />
            <input
              required
              value={subForm.course_name}
              onChange={(e) => setSubForm({ ...subForm, course_name: e.target.value })}
              placeholder="Course *"
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] outline-none"
            />
            <input
              type="number"
              required
              min={2015}
              max={2030}
              value={subForm.graduation_year}
              onChange={(e) =>
                setSubForm({ ...subForm, graduation_year: Number(e.target.value) })
              }
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] tabular-nums outline-none"
            />
            <input
              type="number"
              required
              min={0}
              value={subForm.actual_tuition_total_local}
              onChange={(e) =>
                setSubForm({ ...subForm, actual_tuition_total_local: e.target.value })
              }
              placeholder={`Total Tuition (${currencySymbol(subForm.country_code)}) *`}
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] tabular-nums outline-none"
            />
            <input
              type="number"
              required
              min={0}
              value={subForm.actual_monthly_living_local}
              onChange={(e) =>
                setSubForm({ ...subForm, actual_monthly_living_local: e.target.value })
              }
              placeholder={`Monthly Living (${currencySymbol(subForm.country_code)}) *`}
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] tabular-nums outline-none"
            />
            <input
              type="number"
              min={0}
              value={subForm.starting_salary_annual_local}
              onChange={(e) =>
                setSubForm({ ...subForm, starting_salary_annual_local: e.target.value })
              }
              placeholder="Starting Salary/yr (opt.)"
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] tabular-nums outline-none"
            />
            <input
              type="number"
              min={0}
              max={36}
              value={subForm.months_to_first_job}
              onChange={(e) =>
                setSubForm({ ...subForm, months_to_first_job: e.target.value })
              }
              placeholder="Months to first job (opt.)"
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] tabular-nums outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={subForm.lender_used}
              onChange={(e) => setSubForm({ ...subForm, lender_used: e.target.value })}
              placeholder="Lender used (optional)"
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] outline-none"
            />
            <input
              value={subForm.notes}
              onChange={(e) => setSubForm({ ...subForm, notes: e.target.value })}
              placeholder="Honest notes (deposits, part-time offset...)"
              className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="brand-btn inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? "Submitting..." : "Submit Anonymously"}</span>
            </button>
          </div>
        </form>
      )}

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {loading && <LoadingPanel label="Loading alumni submissions & Q&A..." />}

      {!loading && !error && (
        <div className="ledger-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8C5E35]">
              Crowd-Submitted Actuals ({submissions.length})
            </h2>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded-full border border-[#705236]/22 bg-[#FFFCF5] px-3 py-1.5 text-xs text-[#231811] outline-none"
            >
              <option value="">All Countries</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {submissions.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No submissions for this country"
                description="Contribute anonymous tuition, living, and salary data to help future students."
              />
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#705236]/20 text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                    <th className="py-2 pr-3">Program</th>
                    <th className="py-2 px-2 text-right">Tuition</th>
                    <th className="py-2 px-2 text-right">Living/mo</th>
                    <th className="py-2 px-2 text-right">Start Salary</th>
                    <th className="py-2 px-2 text-right">Search</th>
                    <th className="py-2 pl-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => {
                    const sym = currencySymbol(s.country_code);
                    return (
                      <tr key={s.id} className="border-b border-[#705236]/10 align-top">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-[#231811]">
                            [{countryFlagLabel(s.country_code)}] {s.university_name}
                          </p>
                          <p className="text-[11px] text-[#5E4B3B]">
                            {s.course_name} · Class of {s.graduation_year}
                            {s.lender_used ? ` · ${s.lender_used}` : ""}
                          </p>
                          {s.notes && (
                            <p className="mt-1 max-w-md text-[11px] text-[#7D6B5A]">{s.notes}</p>
                          )}
                        </td>
                        <td className="py-3 px-2 text-right font-medium text-[#493829] tabular-nums">
                          {formatLocal(s.actual_tuition_total_local, sym)}
                        </td>
                        <td className="py-3 px-2 text-right text-[#5E4B3B] tabular-nums">
                          {formatLocal(s.actual_monthly_living_local, sym)}
                        </td>
                        <td className="py-3 px-2 text-right font-semibold text-[#231811] tabular-nums">
                          {s.starting_salary_annual_local
                            ? formatLocal(s.starting_salary_annual_local, sym)
                            : "—"}
                        </td>
                        <td className="py-3 px-2 text-right text-[#5E4B3B] tabular-nums">
                          {s.months_to_first_job !== null ? `${s.months_to_first_job} mo` : "—"}
                        </td>
                        <td className="py-3 pl-2 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                              s.moderation_status === "verified"
                                ? "border-[#1A4D38]/28 bg-[#E7F2EC] text-[#1A4D38]"
                                : "border-[#A67322]/32 bg-[#FBF1DE] text-[#7A4F12]"
                            }`}
                          >
                            {s.moderation_status === "verified" ? (
                              <ShieldCheck className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {s.verification_tag}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!loading && !error && (
        <div className="ledger-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full border border-[#705236]/18 bg-[#EFE7D8]/75 p-1">
              <button
                type="button"
                onClick={() => setBoardTab("alumni_qa")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium tc-transition ${
                  boardTab === "alumni_qa"
                    ? "bg-[#1E4D3B] text-[#FDF8EE]"
                    : "text-[#5E4B3B] hover:text-[#231811]"
                }`}
              >
                Alumni Q&amp;A (Non-Commercial)
              </button>
              <button
                type="button"
                onClick={() => setBoardTab("consultant_pitch")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium tc-transition ${
                  boardTab === "consultant_pitch"
                    ? "bg-[#8C5E35] text-[#FDF8EE]"
                    : "text-[#5E4B3B] hover:text-[#231811]"
                }`}
              >
                Quarantined Agent Pitches
              </button>
            </div>
            <button
              type="button"
              onClick={() => setQaOpen((v) => !v)}
              className="rounded-full border border-[#705236]/22 bg-[#FFFCF5] px-3.5 py-1.5 text-xs font-medium text-[#231811] hover:bg-[#EFE7D8]"
            >
              {qaOpen ? "Cancel" : "Post Question"}
            </button>
          </div>

          {qaOpen && (
            <form
              onSubmit={handleSubmitQa}
              className="mt-4 rounded-2xl border border-[#705236]/18 bg-[#F5EFE4]/70 p-4 space-y-3"
            >
              {qaSuccess && <p className="text-xs font-medium text-[#1A4D38]">{qaSuccess}</p>}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  value={qaForm.author_label}
                  onChange={(e) => setQaForm({ ...qaForm, author_label: e.target.value })}
                  placeholder="Alias"
                  className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-1.5 text-xs text-[#231811] outline-none"
                />
                <select
                  value={qaForm.country_code}
                  onChange={(e) => setQaForm({ ...qaForm, country_code: e.target.value })}
                  className="rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-1.5 text-xs text-[#231811] outline-none"
                >
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-xs text-[#493829]">
                  <input
                    type="checkbox"
                    checked={qaForm.has_commercial_disclosure}
                    onChange={(e) =>
                      setQaForm({
                        ...qaForm,
                        has_commercial_disclosure: e.target.checked,
                        category: e.target.checked ? "consultant_pitch" : "alumni_qa",
                      })
                    }
                  />
                  <span>Commercial / referral interest</span>
                </label>
              </div>
              <input
                required
                minLength={5}
                value={qaForm.title}
                onChange={(e) => setQaForm({ ...qaForm, title: e.target.value })}
                placeholder="Question title"
                className="w-full rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] outline-none"
              />
              <textarea
                required
                minLength={10}
                rows={3}
                value={qaForm.body}
                onChange={(e) => setQaForm({ ...qaForm, body: e.target.value })}
                placeholder="Share verifiable experience without affiliate links."
                className="w-full rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs text-[#231811] outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={qaSubmitting}
                  className="brand-btn rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                >
                  {qaSubmitting ? "Posting..." : "Publish Post"}
                </button>
              </div>
            </form>
          )}

          <div className="mt-4 space-y-3">
            {visiblePosts.length === 0 ? (
              <EmptyState
                title={boardTab === "alumni_qa" ? "No alumni posts yet" : "No quarantined pitches"}
                description="Commercial solicitations stay separated from Alumni Q&A."
              />
            ) : (
              visiblePosts.map((post) => (
                <article
                  key={post.id}
                  className={`rounded-2xl border p-4 ${
                    post.category === "consultant_pitch"
                      ? "border-[#A67322]/30 bg-[#FBF1DE]/65"
                      : "border-[#705236]/15 bg-[#FFFCF5]/85"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5E4B3B]">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#231811]">{post.author_label}</span>
                      {post.is_verified_alumni && (
                        <span className="rounded-full border border-[#1A4D38]/28 bg-[#E7F2EC] px-2 py-0.5 text-[10px] font-medium text-[#1A4D38]">
                          Verified Alumni
                        </span>
                      )}
                      {post.has_commercial_disclosure && (
                        <span className="rounded-full border border-[#A67322]/32 bg-white px-2 py-0.5 text-[10px] font-medium text-[#7A4F12]">
                          Commercial — Quarantined
                        </span>
                      )}
                    </div>
                    <span className="tabular-nums text-[#7D6B5A]">{post.last_updated}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-base font-semibold text-[#231811]">{post.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5E4B3B]">{post.body}</p>
                </article>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
