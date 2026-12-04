
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { directorService } from "../services/directorService";

type TournamentData = {
  [key: string]: unknown;
};

type PageStatus = "loading" | "success" | "error";

function getString(
  data: TournamentData,
  keys: string[]
): string {
  for (const key of keys) {
    const value = data[key];

    if (
      typeof value === "string" ||
      typeof value === "number"
    ) {
      return String(value);
    }
  }

  return "";
}

function getNumber(
  data: TournamentData,
  keys: string[]
): number | null {
  for (const key of keys) {
    const value = data[key];

    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (
      typeof value === "string" &&
      value.trim() !== "" &&
      Number.isFinite(Number(value))
    ) {
      return Number(value);
    }
  }

  return null;
}

function extractTournament(response: unknown): TournamentData | null {
  if (!response || typeof response !== "object") {
    return null;
  }

  const result = response as Record<string, unknown>;

  const outerData = result.data;

  if (outerData && typeof outerData === "object") {
    const data = outerData as Record<string, unknown>;

    if (
      data.tournament &&
      typeof data.tournament === "object"
    ) {
      return data.tournament as TournamentData;
    }

    if (
      data.data &&
      typeof data.data === "object"
    ) {
      return data.data as TournamentData;
    }

    return data as TournamentData;
  }

  if (
    result.tournament &&
    typeof result.tournament === "object"
  ) {
    return result.tournament as TournamentData;
  }

  return result as TournamentData;
}

function formatDate(value: string) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not specified";
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function normalizeStatus(status: string) {
  return status.toLowerCase().replace(/[\s-]+/g, "_");
}

function statusStyle(status: string) {
  switch (normalizeStatus(status)) {
    case "active":
    case "ongoing":
    case "in_progress":
    case "started":
      return "bg-green-500/10 text-green-400 border-green-500/20";

    case "completed":
    case "finished":
    case "closed":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";

    case "upcoming":
    case "scheduled":
    case "pending":
      return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";

    case "cancelled":
    case "canceled":
      return "bg-red-500/10 text-red-400 border-red-500/20";

    default:
      return "bg-slate-700 text-slate-300 border-slate-600";
  }
}

function InfoCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <span className="text-xl">{icon}</span>
      </div>

      <p className="mt-3 break-words text-lg font-bold text-white">
        {value}
      </p>
    </div>
  );
}

export default function TournamentOverview() {
  const { id } = useParams<{ id: string }>();

  const [tournament, setTournament] =
    useState<TournamentData | null>(null);

  const [pageStatus, setPageStatus] =
    useState<PageStatus>("loading");

  const [error, setError] = useState("");

  const [selectedStatus, setSelectedStatus] = useState("");

  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [statusMessage, setStatusMessage] = useState("");

  const fetchTournament = useCallback(async () => {
    if (!id) {
      setError("Tournament ID is missing.");
      setPageStatus("error");
      return;
    }

    setPageStatus("loading");
    setError("");

    try {
      const response =
        await directorService.getTournament(id);

      const result = extractTournament(response);

      if (!result) {
        throw new Error("Tournament information was not found.");
      }

      setTournament(result);

      setSelectedStatus(
        getString(result, ["status", "tournamentStatus"])
      );

      setPageStatus("success");
    } catch (err) {
      console.error(
        "Tournament overview loading failed:",
        err
      );

      setError(
        "Unable to load tournament information. Please try again."
      );

      setPageStatus("error");
    }
  }, [id]);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (!id) {
        setError("Tournament ID is missing.");
        setPageStatus("error");
        return;
      }

      setPageStatus("loading");
      setError("");

      try {
        const response =
          await directorService.getTournament(id);

        const result = extractTournament(response);

        if (!result) {
          throw new Error("Tournament information was not found.");
        }

        if (mounted) {
          setTournament(result);

          setSelectedStatus(
            getString(result, ["status", "tournamentStatus"])
          );

          setPageStatus("success");
        }
      } catch (err) {
        console.error(
          "Tournament overview loading failed:",
          err
        );

        if (mounted) {
          setError(
            "Unable to load tournament information. Please try again."
          );

          setPageStatus("error");
        }
      }
    };

    load();

    return () => {
      mounted = false;
    };
  }, [id]);

  const handleStatusUpdate = async () => {
    if (!id || !selectedStatus.trim()) return;

    setUpdatingStatus(true);
    setStatusMessage("");

    try {
      await directorService.updateTournamentStatus(
        id,
        selectedStatus
      );

      setStatusMessage("Tournament status updated successfully.");

      await fetchTournament();
    } catch (err) {
      console.error(
        "Tournament status update failed:",
        err
      );

      setStatusMessage(
        "Unable to update tournament status. Please try again."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (pageStatus === "loading") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />

        <p className="mt-4 text-sm text-slate-400">
          Loading tournament overview...
        </p>
      </div>
    );
  }

  if (pageStatus === "error") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
          <div className="text-4xl">⚠️</div>

          <h2 className="mt-4 text-xl font-bold text-white">
            Unable to load tournament
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            {error}
          </p>

          <button
            type="button"
            onClick={fetchTournament}
            className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Try Again
          </button>

          <Link
            to="/director/tournaments"
            className="mt-4 block text-sm text-blue-400 hover:text-blue-300"
          >
            ← Back to My Tournaments
          </Link>
        </div>
      </div>
    );
  }

  if (!tournament) return null;

  const name =
    getString(tournament, ["name", "title", "tournamentName"]) ||
    "Untitled Tournament";

  const description = getString(tournament, [
    "description",
    "details",
  ]);

  const startDate = getString(tournament, [
    "startDate",
    "start_date",
  ]);

  const endDate = getString(tournament, [
    "endDate",
    "end_date",
  ]);

  const venue = getString(tournament, [
    "venue",
    "location",
  ]);

  const sport = getString(tournament, [
    "sport",
    "sportType",
    "category",
  ]);

  const status = getString(tournament, [
    "status",
    "tournamentStatus",
  ]);

  const maxTeams = getNumber(tournament, [
    "maxTeams",
    "maximumTeams",
    "teamLimit",
  ]);

  const registrationFee = getNumber(tournament, [
    "registrationFee",
    "entryFee",
    "fee",
  ]);

  const currency = getString(tournament, [
    "currency",
    "currencyCode",
  ]);

  const feeLabel =
    registrationFee === null
      ? "Not specified"
      : `${currency ? `${currency} ` : ""}${registrationFee.toLocaleString()}`;

  const tournamentLinks = [
    {
      title: "Teams",
      description: "Manage registered teams",
      icon: "👥",
      path: "/director/teams",
    },
    {
      title: "Fixtures",
      description: "Create and manage fixtures",
      icon: "📅",
      path: "/director/fixtures",
    },
    {
      title: "Results",
      description: "Manage match results",
      icon: "📊",
      path: "/director/results",
    },
    {
      title: "Committee",
      description: "Manage tournament officials",
      icon: "🧑‍💼",
      path: "/director/committee",
    },
    {
      title: "Finance",
      description: "Manage tournament finances",
      icon: "💰",
      path: "/director/finance",
    },
    {
      title: "Reports",
      description: "View tournament reports",
      icon: "📈",
      path: "/director/reports",
    },
  ];

  return (
    <div className="space-y-8">

      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
        <Link
          to="/director"
          className="hover:text-blue-400"
        >
          Dashboard
        </Link>

        <span>/</span>

        <Link
          to="/director/tournaments"
          className="hover:text-blue-400"
        >
          My Tournaments
        </Link>

        <span>/</span>

        <span className="text-white">Overview</span>
      </div>

      {/* Tournament header */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-slate-900 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-600/20 text-4xl">
                🏆
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
                  Tournament Overview
                </p>

                <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                  {name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusStyle(status)}`}
                  >
                    {status || "Unspecified"}
                  </span>

                  {sport && (
                    <span className="text-sm text-slate-400">
                      {sport}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <Link
              to="/director/tournaments"
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
            >
              ← All Tournaments
            </Link>

          </div>
        </div>

        {/* Description */}
        <div className="border-t border-slate-800 p-6 sm:p-8">
          <h2 className="text-sm font-bold text-white">
            About This Tournament
          </h2>

          <p className="mt-3 text-sm leading-7 text-slate-400">
            {description || "No tournament description has been provided."}
          </p>
        </div>
      </section>

      {/* Tournament information */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-white">
            Tournament Information
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Key details and registration settings.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <InfoCard
            label="Start Date"
            value={formatDate(startDate)}
            icon="📅"
          />

          <InfoCard
            label="End Date"
            value={formatDate(endDate)}
            icon="🗓️"
          />

          <InfoCard
            label="Venue"
            value={venue || "Not specified"}
            icon="📍"
          />

          <InfoCard
            label="Sport"
            value={sport || "Not specified"}
            icon="⚽"
          />

          <InfoCard
            label="Maximum Teams"
            value={
              maxTeams !== null
                ? maxTeams.toLocaleString()
                : "Not specified"
            }
            icon="👥"
          />

          <InfoCard
            label="Registration Fee"
            value={feeLabel}
            icon="💰"
          />
        </div>
      </section>

      {/* Status management */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div>
          <h2 className="text-lg font-bold text-white">
            Tournament Status
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Update the current tournament status.
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <select
            value={selectedStatus}
            onChange={(event) => {
              setSelectedStatus(event.target.value);
              setStatusMessage("");
            }}
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="">Select tournament status</option>
            <option value="draft">Draft</option>
            <option value="registration_open">Open registration</option>
            <option value="registration_closed">Registration closed</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            type="button"
            onClick={handleStatusUpdate}
            disabled={
              updatingStatus ||
              !selectedStatus ||
              normalizeStatus(selectedStatus) ===
                normalizeStatus(status)
            }
            className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {updatingStatus
              ? "Updating..."
              : "Update Status"}
          </button>
        </div>

        {statusMessage && (
          <p className="mt-4 text-sm text-slate-300">
            {statusMessage}
          </p>
        )}
      </section>

      {/* Management shortcuts */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-white">
            Tournament Management
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Access the different areas of tournament administration.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tournamentLinks.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="group rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:border-blue-500/50 hover:bg-slate-800"
            >
              <div className="flex items-center justify-between">
                <span className="text-3xl">{item.icon}</span>

                <span className="text-slate-500 transition group-hover:translate-x-1 group-hover:text-blue-400">
                  →
                </span>
              </div>

              <h3 className="mt-5 font-bold text-white">
                {item.title}
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                {item.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

    </div>
  );
}
