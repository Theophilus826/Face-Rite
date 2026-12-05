import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Building2,
  CalendarDays,
  ImagePlus,
  MapPin,
  Pencil,
  RefreshCw,
  Save,
  Shield,
  Trophy,
  X,
} from "lucide-react";

import { useTeam } from "./TeamContext";
import {
  teamService,
  type Team,
  type TeamRegistrationInput,
} from "../services/teamService";

type ProfileForm = Omit<TeamRegistrationInput, "logo"> & {
  logo: string;
};

const emptyForm: ProfileForm = {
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

const toForm = (team: Team): ProfileForm => ({
  name: team.name || "",
  nickname: team.nickname || "",
  logo: team.logo || "",
  country: team.country || "",
  state: team.state || "",
  city: team.city || "",
  lga: team.lga || "",
  community: team.community || "",
  address: team.address || "",
});

export default function TeamProfile() {
  const {
    selectedTeamId,
    selectedTeam,
    refreshTeams,
  } = useTeam();

  const [team, setTeam] = useState<Team | null>(selectedTeam);
  const [form, setForm] = useState<ProfileForm>(
    selectedTeam ? toForm(selectedTeam) : emptyForm
  );
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    if (!selectedTeamId) return;

    try {
      setLoading(true);
      setError("");
      const profile = await teamService.getTeamById(selectedTeamId);
      setTeam(profile);
      setForm(toForm(profile));
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load team profile."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedTeamId]);

  useEffect(() => {
    if (selectedTeam) {
      setTeam(selectedTeam);
      setForm(toForm(selectedTeam));
    }
  }, [selectedTeam]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const updateField = (
    field: keyof ProfileForm,
    value: string
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const cancelEdit = () => {
    if (team) setForm(toForm(team));
    setLogoFile(null);
    setLogoPreview("");
    setEditing(false);
    setError("");
  };

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(logoFile);
    setLogoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logoFile]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedTeamId) return;

    if (
      !form.name.trim() ||
      !form.country.trim() ||
      !form.state.trim() ||
      !form.city.trim()
    ) {
      setError("Name, country, state, and city are required.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const updated = await teamService.updateTeam(
        selectedTeamId,
        {
          name: form.name.trim(),
          nickname: form.nickname.trim(),
          logo: form.logo.trim(),
          country: form.country.trim(),
          state: form.state.trim(),
          city: form.city.trim(),
          lga: form.lga.trim(),
          community: form.community.trim(),
          address: form.address.trim(),
        },
        logoFile
      );

      setTeam(updated);
      setForm(toForm(updated));
      setLogoFile(null);
      setLogoPreview("");
      setEditing(false);
      setSuccess("Team profile updated successfully.");
      await refreshTeams();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update team profile."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!selectedTeamId) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Shield className="mx-auto text-slate-400" size={36} />
        <h2 className="mt-3 font-bold text-slate-800">Select a team</h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose a team before viewing its profile.
        </p>
      </div>
    );
  }

  const status = team?.approvalStatus || "pending";
  const statusStyles: Record<string, string> = {
    approved: "bg-emerald-100 text-emerald-700",
    pending: "bg-amber-100 text-amber-700",
    rejected: "bg-red-100 text-red-700",
    suspended: "bg-slate-200 text-slate-700",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            TEAM MANAGEMENT
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Team Profile
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and update your club information.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadProfile()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setError("");
                setSuccess("");
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Pencil size={17} />
              Edit Profile
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}
      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {loading && !team ? (
        <div className="flex min-h-72 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
          <RefreshCw className="mr-2 animate-spin text-blue-600" size={18} />
          Loading team profile...
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-5 border-b border-slate-100 p-6 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                {team?.logo ? (
                  <img
                    src={team.logo}
                    alt={team.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Shield size={42} className="text-slate-300" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl font-bold text-slate-900">
                    {team?.name || "Unnamed team"}
                  </h2>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      statusStyles[status] || statusStyles.pending
                    }`}
                  >
                    {status}
                  </span>
                </div>
                {team?.nickname && (
                  <p className="mt-1 text-sm font-semibold text-slate-500">
                    {team.nickname}
                  </p>
                )}
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                  <MapPin size={16} />
                  {[team?.city, team?.state, team?.country]
                    .filter(Boolean)
                    .join(", ") || "Location not set"}
                </p>
              </div>
            </div>

            <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
              <InfoCard
                icon={<Building2 size={19} />}
                label="Country"
                value={team?.country}
              />
              <InfoCard
                icon={<MapPin size={19} />}
                label="City"
                value={[team?.city, team?.lga]
                  .filter(Boolean)
                  .join(", ") || undefined}
              />
              <InfoCard
                icon={<Trophy size={19} />}
                label="Team ID"
                value={team?._id}
                mono
              />
              <InfoCard
                icon={<CalendarDays size={19} />}
                label="Registered"
                value={
                  team?.createdAt
                    ? new Date(team.createdAt).toLocaleDateString()
                    : undefined
                }
              />
            </div>

            {team?.address && (
              <div className="border-t border-slate-100 px-6 py-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Address
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  {team.address}
                </p>
              </div>
            )}
          </section>

          {editing && (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-200 bg-white"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                    Profile details
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">
                    Edit team information
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Close profile editor"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="grid gap-5 p-6 sm:grid-cols-2">
                <Field
                  label="Team name"
                  value={form.name}
                  onChange={(value) => updateField("name", value)}
                  required
                />
                <Field
                  label="Nickname"
                  value={form.nickname}
                  onChange={(value) => updateField("nickname", value)}
                />
                <label className="space-y-2 text-sm font-semibold text-slate-700">
                  Team logo
                  <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-3">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                      {logoPreview || team?.logo ? (
                        <img
                          src={logoPreview || team?.logo}
                          alt="Team logo preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImagePlus size={24} className="text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) =>
                          setLogoFile(event.target.files?.[0] || null)
                        }
                        className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                      />
                      {logoFile && (
                        <p className="mt-2 truncate text-xs text-slate-500">
                          {logoFile.name}
                        </p>
                      )}
                    </div>
                  </div>
                </label>
                <Field
                  label="Country"
                  value={form.country}
                  onChange={(value) => updateField("country", value)}
                  required
                />
                <Field
                  label="State"
                  value={form.state}
                  onChange={(value) => updateField("state", value)}
                  required
                />
                <Field
                  label="City"
                  value={form.city}
                  onChange={(value) => updateField("city", value)}
                  required
                />
                <Field
                  label="Local government area"
                  value={form.lga}
                  onChange={(value) => updateField("lga", value)}
                />
                <Field
                  label="Community"
                  value={form.community}
                  onChange={(value) => updateField("community", value)}
                />
                <label className="space-y-2 text-sm font-semibold text-slate-700 sm:col-span-2">
                  Team address
                  <textarea
                    rows={3}
                    value={form.address}
                    onChange={(event) =>
                      updateField("address", event.target.value)
                    }
                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={17} />
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="space-y-2 text-sm font-semibold text-slate-700">
      {label}
      {required && <span className="text-red-500"> *</span>}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </label>
  );
}

function InfoCard({
  icon,
  label,
  value,
  mono = false,
}: {
  icon: ReactNode;
  label: string;
  value?: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="mb-3 text-slate-400">{icon}</div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p
        className={`mt-1 truncate text-sm font-semibold text-slate-800 ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {value || "Not set"}
      </p>
    </div>
  );
}
