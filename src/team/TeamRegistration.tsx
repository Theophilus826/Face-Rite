import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  ImagePlus,
  MapPin,
  RefreshCw,
  Shield,
  Trophy,
} from "lucide-react";

import {
  getTeamServiceErrorMessage,
  teamService,
  type TeamRegistration as TeamRegistrationData,
  type TeamRegistrationInput,
} from "../services/teamService";
import { useTeam } from "./TeamContext";

type RegistrationForm = Required<TeamRegistrationInput>;

const initialForm: RegistrationForm = {
  name: "",
  nickname: "",
  logo: "",
  country: "",
  state: "",
  city: "",
  lga: "",
  community: "",
  address: "",
};

const inputClass =
  "w-full rounded-xl border border-white/60 bg-transparent px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/60 focus:border-white focus:ring-4 focus:ring-white/10";

export default function TeamRegistration() {
  const { teams, refreshTeams } = useTeam();
  const [form, setForm] = useState(initialForm);
  const [registrations, setRegistrations] = useState<
    TeamRegistrationData[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [listError, setListError] = useState("");
  const [success, setSuccess] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(logoFile);
    setLogoPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [logoFile]);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setListError("");

    try {
      setRegistrations(await teamService.getMyRegistrations());
    } catch (error) {
      console.error("Failed to load team registrations:", error);
      setListError(
        getTeamServiceErrorMessage(
          error,
          "Unable to load your registrations."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRegistrations();
  }, [loadRegistrations]);

  function updateField(
    field: keyof TeamRegistrationInput,
    value: string
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    setSuccess("");

    try {
      await teamService.registerTeam(form, logoFile);
      setForm(initialForm);
      setLogoFile(null);
      setSuccess(
        "Registration submitted. Your account will be appointed as team manager if a tournament director approves it."
      );
      await loadRegistrations();
      await refreshTeams();
    } catch (error) {
      console.error("Failed to submit team registration:", error);
      setSubmitError(
        getTeamServiceErrorMessage(
          error,
          "Unable to submit your team registration."
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function refreshStatus() {
    await refreshTeams();
    await loadRegistrations();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="relative overflow-hidden rounded-[28px] border border-[#d5dfd7]/70 bg-transparent px-5 py-7 sm:px-8 sm:py-9">
        <div className="absolute inset-y-0 right-0 hidden w-[42%] overflow-hidden lg:block">
          <div className="absolute inset-0" />
          <div className="absolute right-8 top-1/2 h-32 w-32 -translate-y-1/2 rounded-full border-[12px] border-[#c4d5c7]/70" />
          <div className="absolute -right-24 top-1/2 h-56 w-56 -translate-y-1/2 rounded-full border border-[#b7cbbd]/70" />
        </div>

        <div className="relative max-w-2xl">
          <div className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-[#1f7a4d]">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1f7a4d]">
              <Shield size={15} />
            </span>
            Team registration
          </div>
          <h1 className="text-3xl font-black uppercase leading-none tracking-tight text-white sm:text-5xl">
            Join the <span className="text-[#7de0a8]">match</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/85 sm:text-base">
            Submit your club details for director review. Once approved,
            your team enters the competition register.
          </p>
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
        <div className="flex gap-3 rounded-2xl border border-[#d6e4da]/70 bg-transparent p-4 text-sm text-[#355343]">
          <Shield className="mt-0.5 shrink-0 text-[#1f7a4d]" size={20} />
          <p>
            Your signed-in account is the proposed manager. A tournament
            director must approve the registration before team management access
            is granted.
          </p>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-[#d8e3da] bg-transparent px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#66766e] md:flex">
          <Trophy size={16} className="text-[#c69a2e]" />
          Season entry
        </div>
      </div>

      {success && (
        <div
          role="status"
          className="flex gap-3 rounded-2xl border border-[#bfe0c8]/70 bg-transparent p-4 text-sm font-medium text-[#257444]"
        >
          <CheckCircle2 className="shrink-0" size={19} />
          <span>{success}</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="shrink-0" size={19} />
          <span>{submitError}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-[24px] border border-[#dce5de]/70 bg-transparent p-5 sm:p-8"
      >
        <section>
          <div className="flex items-start gap-4 border-b border-[#edf1ed] pb-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#183128] text-white">
              <Shield size={21} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1f7a4d]">
                Squad details
              </p>
              <h2 className="mt-1 text-xl font-black uppercase text-white">
                Team information
              </h2>
              <p className="mt-1 text-sm text-white/70">
                Fields marked required are needed for director review.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 text-sm font-medium text-white sm:col-span-2">
              Team name <span className="text-red-600">*</span>
              <input
                required
                maxLength={100}
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                className={inputClass}
                autoComplete="organization"
              />
            </label>

            <label className="space-y-2 text-sm font-medium text-white">
              Nickname
              <input
                maxLength={100}
                value={form.nickname}
                onChange={(event) =>
                  updateField("nickname", event.target.value)
                }
                className={inputClass}
                placeholder="Optional"
              />
            </label>

            <div className="space-y-2 text-sm font-medium text-white">
              <span>Team logo</span>
              <label className="flex min-h-28 cursor-pointer items-center gap-4 rounded-xl border border-dashed border-[#b8cbbd] bg-transparent p-4 transition hover:border-[#1f7a4d]">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Selected team logo preview"
                    className="h-20 w-20 rounded-2xl border border-[#dce5de] bg-white object-cover"
                  />
                ) : (
                  <span className="flex h-20 w-20 items-center justify-center rounded-2xl border border-[#dce5de] bg-transparent text-[#1f7a4d]">
                    <ImagePlus size={28} />
                  </span>
                )}
                <span>
                  <span className="block font-bold text-white">
                    {logoFile ? logoFile.name : "Choose a logo"}
                  </span>
                  <span className="mt-1 block text-xs font-normal text-white/70">
                    PNG, JPG or WEBP, up to 10 MB
                  </span>
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    if (file && file.size > 10 * 1024 * 1024) {
                      setSubmitError("Team logo must be 10 MB or smaller.");
                      event.target.value = "";
                      setLogoFile(null);
                      return;
                    }
                    setSubmitError("");
                    setLogoFile(file);
                  }}
                />
              </label>
            </div>

            <label className="space-y-2 text-sm font-medium text-white">
              Country <span className="text-red-600">*</span>
              <input
                required
                value={form.country}
                onChange={(event) => updateField("country", event.target.value)}
                className={inputClass}
                autoComplete="country-name"
              />
            </label>

            <label className="space-y-2 text-sm font-medium text-white">
              State / region <span className="text-red-600">*</span>
              <input
                required
                value={form.state}
                onChange={(event) => updateField("state", event.target.value)}
                className={inputClass}
                autoComplete="address-level1"
              />
            </label>

            <label className="space-y-2 text-sm font-medium text-white">
              City <span className="text-red-600">*</span>
              <input
                required
                value={form.city}
                onChange={(event) => updateField("city", event.target.value)}
                className={inputClass}
                autoComplete="address-level2"
              />
            </label>

            <label className="space-y-2 text-sm font-medium text-white">
              Local government area
              <input
                value={form.lga}
                onChange={(event) => updateField("lga", event.target.value)}
                className={inputClass}
                placeholder="Optional"
              />
            </label>

            <label className="space-y-2 text-sm font-medium text-white sm:col-span-2">
              Community
              <input
                value={form.community}
                onChange={(event) =>
                  updateField("community", event.target.value)
                }
                className={inputClass}
                placeholder="Optional"
              />
            </label>

            <label className="space-y-2 text-sm font-medium text-white sm:col-span-2">
              Team address
              <textarea
                rows={3}
                value={form.address}
                onChange={(event) => updateField("address", event.target.value)}
                className={inputClass}
                placeholder="Optional"
              />
            </label>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-[#edf1ed] pt-5 sm:flex-row sm:justify-end">
          <Link
            to={teams.length > 0 ? "/team/dashboard" : "/home"}
            className="rounded-xl border border-[#dce5de] px-5 py-3 text-center text-sm font-bold text-[#52645a] transition hover:border-[#b8cbbd] hover:bg-[#f7faf7]"
          >
            {teams.length > 0 ? "Back to dashboard" : "Return home"}
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#1f7a4d] px-6 py-3 text-sm font-black uppercase tracking-wide text-white shadow-[0_8px_18px_rgba(31,122,77,0.2)] transition hover:bg-[#17633e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit for director approval"}
          </button>
        </div>
      </form>

      <section className="overflow-hidden rounded-[24px] border border-[#dce5de]/70 bg-transparent">
        <div className="p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1f7a4d]">
              Club status
            </p>
            <h2 className="mt-1 text-xl font-black uppercase text-white">
              Your registrations
            </h2>
            <p className="mt-1 text-sm text-white/70">
              Track the director's decision.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshStatus()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/50 px-3 py-2 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh status
          </button>
        </div>

        {listError && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {listError}
          </p>
        )}

        {loading ? (
          <p className="py-8 text-center text-sm text-white/70">
            Loading registrations...
          </p>
        ) : registrations.length === 0 ? (
          <p className="py-8 text-center text-sm text-white/70">
            You have no team registrations yet.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {registrations.map((registration) => (
              <div
                key={registration._id}
                className="flex flex-col gap-3 rounded-2xl border border-[#dce5de]/70 bg-transparent p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#9db5a5] bg-[#183128] text-xs font-black text-white">
                      {registration.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-black uppercase text-white">
                        {registration.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-sm text-white/70">
                        <MapPin size={13} />
                        {[registration.city, registration.state, registration.country]
                          .filter(Boolean)
                          .join(", ") || "Location pending"}
                      </p>
                    </div>
                  </div>
                  {registration.approvalStatus === "rejected" &&
                    registration.rejectionReason && (
                      <p className="mt-2 text-sm text-red-700">
                        Director note: {registration.rejectionReason}
                      </p>
                    )}
                </div>

                <RegistrationStatus status={registration.approvalStatus} />
              </div>
            ))}
          </div>
        )}
        </div>
      </section>
    </div>
  );
}

function RegistrationStatus({
  status,
}: {
  status: TeamRegistrationData["approvalStatus"];
}) {
  if (status === "approved") {
    return (
      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#dff1e5] px-3 py-1.5 text-xs font-black uppercase tracking-wide text-[#257444]">
        <CheckCircle2 size={15} />
        Approved — manager appointed
      </span>
    );
  }

  if (status === "rejected") {
    return (
      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-red-100 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-red-800">
        <AlertCircle size={15} />
        Rejected
      </span>
    );
  }

  if (status === "suspended") {
    return (
      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-slate-700">
        <AlertCircle size={15} />
        Suspended
      </span>
    );
  }

  return (
    <span className="inline-flex w-fit items-center gap-2 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-amber-800">
      <Clock3 size={15} />
      Awaiting director review
    </span>
  );
}
