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

  // Anonymous submission form state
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

  // Q&A form state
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
      setSubmitSuccess(
        "Submitted anonymously with status 'Pending Verification'. Moderators review receipts/offer letters before upgrading to 'Verified'."
      );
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
      {/* Header Banner */}
      <div className="ledger-surface rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-serif text-2xl font-medium text-slate-900">
              Alumni Cost Ledger &amp; Separated Q&amp;A Board
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Anonymous student-reported tuition, living expenses, and starting salaries tagged by moderation status. Commercial pitches and consultant solicitations are strictly quarantined away from peer Q&amp;A.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFormOpen((v) => !v)}
              className="rounded border border-[#1B4332] bg-[#1B4332] px-3.5 py-2 text-xs font-medium text-white tc-transition hover:bg-[#153527]"
            >
              {formOpen ? "Hide Submission Form" : "Submit Anonymous Actuals"}
            </button>
          </div>
        </div>
      </div>

      {/* Anonymous Alumni Cost Submission Form */}
      {formOpen && (
        <form onSubmit={handleSubmitAlumni} className="ledger-card rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Anonymous Alumni Cost &amp; Salary Submission
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              No name or email required. New entries are saved as <span className="font-medium text-slate-700">Pending Verification</span> until reviewed.
            </p>
          </div>

          {submitSuccess && (
            <div className="flex items-center gap-2 rounded border border-[#1E6B52]/25 bg-[#ECF5F1] px-3 py-2 text-xs text-[#1E6B52]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{submitSuccess}</span>
            </div>
          )}
          {submitErr && (
            <div className="flex items-center gap-2 rounded border border-[#8F2D2D]/25 bg-[#F9EFEF] px-3 py-2 text-xs text-[#8F2D2D]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{submitErr}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Country
              </label>
              <select
                value={subForm.country_code}
                onChange={(e) => setSubForm({ ...subForm, country_code: e.target.value })}
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1B4332]"
              >
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.currency_code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                University *
              </label>
              <input
                required
                value={subForm.university_name}
                onChange={(e) => setSubForm({ ...subForm, university_name: e.target.value })}
                placeholder="e.g., TU Munich"
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Course *
              </label>
              <input
                required
                value={subForm.course_name}
                onChange={(e) => setSubForm({ ...subForm, course_name: e.target.value })}
                placeholder="e.g., M.Sc. Informatics"
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Graduation Year *
              </label>
              <input
                type="number"
                required
                min={2015}
                max={2030}
                value={subForm.graduation_year}
                onChange={(e) =>
                  setSubForm({ ...subForm, graduation_year: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none focus:border-[#1B4332]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Actual Total Tuition ({currencySymbol(subForm.country_code)}) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={subForm.actual_tuition_total_local}
                onChange={(e) =>
                  setSubForm({ ...subForm, actual_tuition_total_local: e.target.value })
                }
                placeholder="e.g., 24000"
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Actual Monthly Living ({currencySymbol(subForm.country_code)}) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={subForm.actual_monthly_living_local}
                onChange={(e) =>
                  setSubForm({ ...subForm, actual_monthly_living_local: e.target.value })
                }
                placeholder="e.g., 1350"
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Starting Gross Salary / yr ({currencySymbol(subForm.country_code)})
              </label>
              <input
                type="number"
                min={0}
                value={subForm.starting_salary_annual_local}
                onChange={(e) =>
                  setSubForm({ ...subForm, starting_salary_annual_local: e.target.value })
                }
                placeholder="Optional"
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Months to First Job
              </label>
              <input
                type="number"
                min={0}
                max={36}
                value={subForm.months_to_first_job}
                onChange={(e) =>
                  setSubForm({ ...subForm, months_to_first_job: e.target.value })
                }
                placeholder="Optional"
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none focus:border-[#1B4332]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Lender Used (Optional)
              </label>
              <input
                value={subForm.lender_used}
                onChange={(e) => setSubForm({ ...subForm, lender_used: e.target.value })}
                placeholder="e.g., SBI Global Ed-Vantage"
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Honest Notes (Hidden Costs / Tips)
              </label>
              <input
                value={subForm.notes}
                onChange={(e) => setSubForm({ ...subForm, notes: e.target.value })}
                placeholder="Deposits, broker fees, part-time offset..."
                className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1B4332]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded bg-[#1B4332] px-4 py-2 text-xs font-medium text-white tc-transition hover:bg-[#153527] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? "Submitting..." : "Submit Anonymously"}</span>
            </button>
          </div>
        </form>
      )}

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {loading && <LoadingPanel label="Loading alumni submissions & Q&A..." />}

      {/* Submissions Table */}
      {!loading && !error && (
        <div className="ledger-card rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Crowd-Submitted Actual Costs &amp; Outcomes ({submissions.length})
            </h2>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded border border-slate-900/15 bg-white px-2.5 py-1 text-xs outline-none focus:border-[#1B4332]"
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
                title="No submissions for this filter"
                description="Be the first graduate to contribute anonymous tuition, living, and salary data."
              />
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-900/10 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2 pr-3">Program</th>
                    <th className="py-2 px-2 text-right">Tuition Paid</th>
                    <th className="py-2 px-2 text-right">Living / mo</th>
                    <th className="py-2 px-2 text-right">Start Salary</th>
                    <th className="py-2 px-2 text-right">Job Search</th>
                    <th className="py-2 pl-2">Verification</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => {
                    const sym = currencySymbol(s.country_code);
                    return (
                      <tr key={s.id} className="border-b border-slate-900/5 align-top">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">
                            [{countryFlagLabel(s.country_code)}] {s.university_name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {s.course_name} · Class of {s.graduation_year}
                            {s.lender_used ? ` · ${s.lender_used}` : ""}
                          </p>
                          {s.notes && (
                            <p className="mt-1 max-w-md text-[11px] leading-relaxed text-slate-600">
                              {s.notes}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-2 text-right font-medium text-slate-800 tabular-nums whitespace-nowrap">
                          {formatLocal(s.actual_tuition_total_local, sym)}
                        </td>
                        <td className="py-3 px-2 text-right text-slate-700 tabular-nums whitespace-nowrap">
                          {formatLocal(s.actual_monthly_living_local, sym)}
                        </td>
                        <td className="py-3 px-2 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                          {s.starting_salary_annual_local
                            ? formatLocal(s.starting_salary_annual_local, sym)
                            : "—"}
                        </td>
                        <td className="py-3 px-2 text-right text-slate-600 tabular-nums whitespace-nowrap">
                          {s.months_to_first_job !== null ? `${s.months_to_first_job} mo` : "—"}
                        </td>
                        <td className="py-3 pl-2 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium ${
                              s.moderation_status === "verified"
                                ? "border-[#1E6B52]/20 bg-[#ECF5F1] text-[#1E6B52]"
                                : "border-[#8C6112]/25 bg-[#FAF5E8] text-[#8C6112]"
                            }`}
                          >
                            {s.moderation_status === "verified" ? (
                              <ShieldCheck className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {s.verification_tag}
                          </span>
                          <p className="mt-0.5 text-[10px] text-slate-400 tabular-nums">
                            {s.last_updated}
                          </p>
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

      {/* Separated Alumni Q&A Board vs Consultant/Agent Pitches */}
      {!loading && !error && (
        <div className="ledger-card rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-md border border-slate-900/10 bg-[#F6F7F5] p-0.5">
              <button
                type="button"
                onClick={() => setBoardTab("alumni_qa")}
                className={`rounded px-3 py-1.5 text-xs font-medium tc-transition ${
                  boardTab === "alumni_qa"
                    ? "bg-[#1B4332] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Alumni Q&amp;A (Non-Commercial)
              </button>
              <button
                type="button"
                onClick={() => setBoardTab("consultant_pitch")}
                className={`rounded px-3 py-1.5 text-xs font-medium tc-transition ${
                  boardTab === "consultant_pitch"
                    ? "bg-[#8C6112] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Quarantined Agent / Consultant Pitches
              </button>
            </div>

            <button
              type="button"
              onClick={() => setQaOpen((v) => !v)}
              className="rounded border border-slate-900/15 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-[#F6F7F5]"
            >
              {qaOpen ? "Cancel" : "Post Question / Note"}
            </button>
          </div>

          {qaOpen && (
            <form
              onSubmit={handleSubmitQa}
              className="mt-4 rounded-md border border-slate-900/10 bg-[#F6F7F5] p-4 space-y-3"
            >
              {qaSuccess && (
                <p className="text-xs font-medium text-[#1E6B52]">{qaSuccess}</p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  value={qaForm.author_label}
                  onChange={(e) => setQaForm({ ...qaForm, author_label: e.target.value })}
                  placeholder="Display alias"
                  className="rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none"
                />
                <select
                  value={qaForm.country_code}
                  onChange={(e) => setQaForm({ ...qaForm, country_code: e.target.value })}
                  className="rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none"
                >
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-xs text-slate-700">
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
                  <span>Contains commercial/referral interest</span>
                </label>
              </div>
              <input
                required
                minLength={5}
                value={qaForm.title}
                onChange={(e) => setQaForm({ ...qaForm, title: e.target.value })}
                placeholder="Question or topic title"
                className="w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none"
              />
              <textarea
                required
                minLength={10}
                rows={3}
                value={qaForm.body}
                onChange={(e) => setQaForm({ ...qaForm, body: e.target.value })}
                placeholder="Share verifiable experience without affiliate links or sales pitches."
                className="w-full rounded border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={qaSubmitting}
                  className="rounded bg-[#1B4332] px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-60"
                >
                  {qaSubmitting ? "Posting..." : "Publish Post"}
                </button>
              </div>
            </form>
          )}

          <div className="mt-4 space-y-3">
            {visiblePosts.length === 0 ? (
              <EmptyState
                title={
                  boardTab === "alumni_qa"
                    ? "No alumni posts yet"
                    : "No quarantined consultant pitches"
                }
                description="Commercial solicitations are automatically kept out of the Alumni Q&A stream."
              />
            ) : (
              visiblePosts.map((post) => (
                <article
                  key={post.id}
                  className={`rounded-md border p-4 ${
                    post.category === "consultant_pitch"
                      ? "border-[#8C6112]/25 bg-[#FAF5E8]/55"
                      : "border-slate-900/10 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-800">{post.author_label}</span>
                      {post.is_verified_alumni && (
                        <span className="rounded border border-[#1E6B52]/20 bg-[#ECF5F1] px-1.5 py-0.5 text-[10px] font-medium text-[#1E6B52]">
                          Verified Alumni
                        </span>
                      )}
                      {post.has_commercial_disclosure && (
                        <span className="rounded border border-[#8C6112]/30 bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#8C6112]">
                          Commercial Disclosure — Quarantined
                        </span>
                      )}
                    </div>
                    <span className="tabular-nums">{post.last_updated}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">{post.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{post.body}</p>
                </article>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
