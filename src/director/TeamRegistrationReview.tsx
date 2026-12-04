import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock3,
  MapPin,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";

import {
  getTeamServiceErrorMessage,
  teamService,
  type TeamRegistration,
} from "../services/teamService";

export default function TeamRegistrationReview() {
  const [registrations, setRegistrations] = useState<TeamRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyTeamId, setBusyTeamId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      setRegistrations(await teamService.getPendingRegistrations());
    } catch (requestError) {
      console.error("Failed to load pending team registrations:", requestError);
      setError(
        getTeamServiceErrorMessage(
          requestError,
          "Unable to load pending registrations."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRegistrations();
  }, [loadRegistrations]);

  async function reviewRegistration(
    registration: TeamRegistration,
    decision: "approve" | "reject"
  ) {
    setBusyTeamId(registration._id);
    setError("");
    setSuccess("");

    try {
      if (decision === "approve") {
        await teamService.approveRegistration(registration._id);
        setSuccess(
          `${registration.name} was approved and its submitter was appointed team manager.`
        );
      } else {
        await teamService.rejectRegistration(
          registration._id,
          reasons[registration._id] ?? ""
        );
        setSuccess(`${registration.name} registration was rejected.`);
      }

      setReasons((current) => {
        const next = { ...current };
        delete next[registration._id];
        return next;
      });
      await loadRegistrations();
    } catch (requestError) {
      console.error(
        `Failed to ${decision} team registration:`,
        requestError
      );
      setError(
        getTeamServiceErrorMessage(
          requestError,
          `Unable to ${decision} this registration.`
        )
      );
    } finally {
      setBusyTeamId("");
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
            Director Portal
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Team Registration Review
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Verify the submitted team and manager details. Approval activates
            the submitting account as the team manager.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRegistrations()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          <ShieldCheck size={18} />
          {success}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
          Loading pending registrations...
        </div>
      ) : registrations.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
          <Check className="mx-auto text-green-600" size={30} />
          <h2 className="mt-3 font-semibold text-slate-900">
            No pending registrations
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            New team submissions will appear here for review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations.map((registration) => {
            const applicant =
              typeof registration.registeredBy === "string"
                ? null
                : registration.registeredBy;
            const isBusy = busyTeamId === registration._id;

            return (
              <article
                key={registration._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:justify-between">
                  <div className="flex min-w-0 gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-50 text-blue-600">
                      {registration.logo ? (
                        <img
                          src={registration.logo}
                          alt={`${registration.name} logo`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ShieldCheck size={25} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <h2 className="text-lg font-bold text-slate-900">
                        {registration.name}
                        {registration.nickname && (
                          <span className="ml-2 text-sm font-normal text-slate-500">
                            ({registration.nickname})
                          </span>
                        )}
                      </h2>
                      <p className="mt-1 flex items-center gap-1 text-sm text-slate-600">
                        <MapPin size={15} className="shrink-0" />
                        {[
                          registration.city,
                          registration.state,
                          registration.country,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      {(registration.lga ||
                        registration.community ||
                        registration.address) && (
                        <p className="mt-1 text-sm text-slate-500">
                          {[
                            registration.lga,
                            registration.community,
                            registration.address,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4 lg:min-w-64">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Proposed team manager
                    </p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {applicant?.name || "Submitting account"}
                    </p>
                    <p className="mt-1 break-all text-sm text-slate-600">
                      {applicant?.email ||
                        applicant?.phone ||
                        "Contact details unavailable"}
                    </p>
                    <p className="mt-2 flex items-center gap-1 text-xs text-amber-700">
                      <Clock3 size={13} />
                      Submitted{" "}
                      {registration.createdAt
                        ? new Date(registration.createdAt).toLocaleDateString()
                        : "date unavailable"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <label
                    htmlFor={`rejection-reason-${registration._id}`}
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Rejection note (optional)
                  </label>
                  <textarea
                    id={`rejection-reason-${registration._id}`}
                    maxLength={500}
                    rows={2}
                    value={reasons[registration._id] ?? ""}
                    onChange={(event) =>
                      setReasons((current) => ({
                        ...current,
                        [registration._id]: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    placeholder="Explain what needs to be corrected, if rejecting."
                  />

                  <div className="mt-3 flex flex-wrap justify-end gap-3">
                    <button
                      type="button"
                      disabled={Boolean(busyTeamId)}
                      onClick={() =>
                        void reviewRegistration(registration, "reject")
                      }
                      className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <X size={16} />
                      Reject registration
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyTeamId)}
                      onClick={() =>
                        void reviewRegistration(registration, "approve")
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                    >
                      <Check size={16} />
                      {isBusy ? "Processing..." : "Approve & appoint manager"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
