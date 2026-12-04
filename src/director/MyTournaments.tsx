
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { isAxiosError } from "axios";

import { directorService } from "../services/directorService";

import type { ManagedTournament } from "../services/tournamentStaffService";

type TournamentView = {
  [key: string]: unknown;
};

type FilterStatus =
  | "all"
  | "active"
  | "upcoming"
  | "completed"
  | "other";

const readString = (
  tournament: TournamentView,
  keys: string[]
): string => {
  for (const key of keys) {
    const value = tournament[key];

    if (
      typeof value === "string" ||
      typeof value === "number"
    ) {
      return String(value);
    }
  }

  return "";
};

const readNumber = (
  tournament: TournamentView,
  keys: string[]
): number | null => {
  for (const key of keys) {
    const value = tournament[key];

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
};

const getTournamentId = (tournament: TournamentView) =>
  readString(tournament, ["_id", "id", "tournamentId"]);

const getTournamentName = (tournament: TournamentView) =>
  readString(tournament, [
    "name",
    "title",
    "tournamentName",
  ]) || "Untitled Tournament";

const getTournamentStatus = (tournament: TournamentView) =>
  readString(tournament, [
    "status",
    "tournamentStatus",
  ]).toLowerCase().replace(/[\s-]+/g, "_");

const classifyStatus = (
  status: string
): FilterStatus => {
  if (
    ["active", "ongoing", "in_progress", "started"].includes(
      status
    )
  ) {
    return "active";
  }

  if (
    ["upcoming", "scheduled", "pending"].includes(status)
  ) {
    return "upcoming";
  }

  if (
    ["completed", "finished", "closed"].includes(status)
  ) {
    return "completed";
  }

  return "other";
};

const getStatusStyle = (status: FilterStatus) => {
  switch (status) {
    case "active":
      return "border-green-500/20 bg-green-500/10 text-green-400";

    case "upcoming":
      return "border-yellow-500/20 bg-yellow-500/10 text-yellow-400";

    case "completed":
      return "border-blue-500/20 bg-blue-500/10 text-blue-400";

    default:
      return "border-slate-600 bg-slate-700/40 text-slate-300";
  }
};

const getStatusLabel = (status: string) => {
  const normalized = classifyStatus(status);

  if (normalized !== "other") {
    return normalized.charAt(0).toUpperCase() +
      normalized.slice(1);
  }

  return status
    ? status.replace(/_/g, " ")
    : "Unspecified";
};

const formatDate = (date: string) => {
  if (!date) return "Not specified";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Not specified";
  }

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatFee = (
  fee: number | null,
  currency: string
) => {
  if (fee === null) return "Not specified";

  return `${currency ? `${currency} ` : ""}${fee.toLocaleString()}`;
};

function TournamentCard({
  tournament,
  onPublish,
}: {
  tournament: ManagedTournament;
  onPublish: (tournamentId: string) => Promise<void>;
}) {
  const data = tournament as unknown as TournamentView;

  const id = getTournamentId(data);
  const name = getTournamentName(data);
  const rawStatus = getTournamentStatus(data);
  const status = classifyStatus(rawStatus);
  const isPublished = data.published === true;
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");

  const handlePublish = async () => {
    if (!id) return;

    setPublishing(true);
    setPublishError("");

    try {
      await onPublish(id);
    } catch (error) {
      console.error("Failed to publish tournament:", error);

      if (isAxiosError(error)) {
        const responseData = error.response?.data;
        if (
          responseData &&
          typeof responseData === "object" &&
          "message" in responseData &&
          typeof responseData.message === "string"
        ) {
          setPublishError(responseData.message);
        } else {
          setPublishError("Unable to publish this tournament. Please try again.");
        }
      } else {
        setPublishError("Unable to publish this tournament. Please try again.");
      }
    } finally {
      setPublishing(false);
    }
  };

  const description = readString(data, [
    "description",
    "details",
  ]);

  const startDate = readString(data, [
    "startDate",
    "start_date",
  ]);

  const endDate = readString(data, [
    "endDate",
    "end_date",
  ]);

  const location = readString(data, [
    "location",
    "venue",
  ]);

  const maxTeams = readNumber(data, [
    "maxTeams",
    "maximumTeams",
    "teamLimit",
  ]);

  const registrationFee = readNumber(data, [
    "registrationFee",
    "entryFee",
    "fee",
  ]);

  const currency = readString(data, [
    "currency",
    "currencyCode",
  ]);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 transition duration-300 hover:-translate-y-1 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-950/20">

      {/* Card header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-2xl">
            🏆
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-white">
              {name}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {id ? `ID: ${id}` : "Tournament ID unavailable"}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusStyle(status)}`}
        >
          {getStatusLabel(rawStatus)}
        </span>
      </div>

      {/* Description */}
      <div className="flex-1 space-y-5 p-5">
        <p className="min-h-10 text-sm leading-6 text-slate-400">
          {description || "No tournament description available."}
        </p>

        {/* Tournament information */}
        <div className="grid grid-cols-2 gap-4">

          <div>
            <p className="text-xs text-slate-500">
              Start Date
            </p>

            <p className="mt-1 text-sm font-medium text-slate-200">
              {formatDate(startDate)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              End Date
            </p>

            <p className="mt-1 text-sm font-medium text-slate-200">
              {formatDate(endDate)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Maximum Teams
            </p>

            <p className="mt-1 text-sm font-medium text-slate-200">
              {maxTeams !== null
                ? maxTeams.toLocaleString()
                : "Not specified"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Registration Fee
            </p>

            <p className="mt-1 text-sm font-medium text-slate-200">
              {formatFee(registrationFee, currency)}
            </p>
          </div>
        </div>

        {location && (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span>📍</span>
            <span className="truncate">{location}</span>
          </div>
        )}
      </div>

      {/* Card footer */}
      <div className="space-y-3 border-t border-slate-800 p-5">
        {publishError && (
          <p role="alert" className="text-sm text-red-400">
            {publishError}
          </p>
        )}
        {id &&
          (rawStatus === "draft" ||
            (rawStatus === "registration_open" && !isPublished)) && (
          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-wait disabled:opacity-60"
          >
            {publishing
              ? "Publishing..."
              : isPublished
                ? "Open team registration"
                : "Publish & open registration"}
          </button>
        )}
        {isPublished && rawStatus === "registration_open" && (
          <p className="text-center text-sm font-semibold text-emerald-400">
            Registration open to teams
          </p>
        )}
        {isPublished && rawStatus !== "registration_open" && (
          <p className="text-center text-sm font-semibold text-slate-400">
            Published; registration is not open
          </p>
        )}
        {id ? (
          <Link
            to={`/director/tournaments/${id}`}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Manage Tournament
            <span>→</span>
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="w-full cursor-not-allowed rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-500"
          >
            Tournament ID unavailable
          </button>
        )}
      </div>
    </article>
  );
}

export default function MyTournaments() {
  const [tournaments, setTournaments] = useState<
    ManagedTournament[]
  >([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  const [search, setSearch] = useState("");

  const [filter, setFilter] =
    useState<FilterStatus>("all");

  const handlePublish = async (tournamentId: string) => {
    const updatedTournament =
      await directorService.publishTournament(tournamentId);

    setTournaments((current) =>
      current.map((tournament) =>
        tournament._id === tournamentId
          ? { ...tournament, ...updatedTournament }
          : tournament
      )
    );
  };

  // Fetch assigned tournaments
  useEffect(() => {
    let mounted = true;

    const fetchTournaments = async () => {
      setLoading(true);
      setError("");

      try {
        const response =
          await directorService.getMyTournaments();

        if (mounted) {
          setTournaments(response);
        }
      } catch (err) {
        console.error(
          "Failed to fetch director tournaments:",
          err
        );

        if (mounted) {
          setError(
            "We couldn't load your tournaments. Please try again."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchTournaments();

    return () => {
      mounted = false;
    };
  }, [retry]);

  // Filter and search tournaments
  const filteredTournaments = useMemo(() => {
    return tournaments.filter((tournament) => {
      const data = tournament as unknown as TournamentView;

      const name = getTournamentName(data);
      const status = getTournamentStatus(data);
      const tournamentId = getTournamentId(data);
      const location = readString(data, [
        "location",
        "venue",
      ]);

      const matchesSearch = [
        name,
        tournamentId,
        location,
      ].some((value) =>
        value.toLowerCase().includes(search.toLowerCase())
      );

      const matchesFilter =
        filter === "all" ||
        classifyStatus(status) === filter;

      return matchesSearch && matchesFilter;
    });
  }, [tournaments, search, filter]);

  // Tournament statistics
  const statistics = useMemo(() => {
    const counts = {
      all: tournaments.length,
      active: 0,
      upcoming: 0,
      completed: 0,
      other: 0,
    };

    tournaments.forEach((tournament) => {
      const data = tournament as unknown as TournamentView;
      const status = getTournamentStatus(data);

      counts[classifyStatus(status)]++;
    });

    return counts;
  }, [tournaments]);

  return (
    <div className="space-y-8">

      {/* Page heading */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-400">
            Tournament Management
          </p>

          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            My Tournaments
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            View and manage tournaments assigned to you.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRetry((previous) => previous + 1)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-blue-400 disabled:opacity-50"
        >
          <span>↻</span>
          Refresh
        </button>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Total",
            value: statistics.all,
            color: "text-white",
          },
          {
            label: "Active",
            value: statistics.active,
            color: "text-green-400",
          },
          {
            label: "Upcoming",
            value: statistics.upcoming,
            color: "text-yellow-400",
          },
          {
            label: "Completed",
            value: statistics.completed,
            color: "text-blue-400",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
          >
            <p className="text-sm text-slate-400">
              {stat.label} Tournaments
            </p>

            <p className={`mt-3 text-3xl font-bold ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* Search and filters */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
              🔍
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by tournament name, ID or location..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                "all",
                "active",
                "upcoming",
                "completed",
                "other",
              ] as FilterStatus[]
            ).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-xl px-4 py-2.5 text-xs font-semibold capitalize transition ${
                  filter === item
                    ? "bg-blue-600 text-white"
                    : "border border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500 hover:text-white"
                }`}
              >
                {item === "all" ? "All" : item}
                {" "}
                <span className="opacity-75">
                  ({statistics[item]})
                </span>
              </button>
            ))}
          </div>

        </div>
      </section>

      {/* Tournament results */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">
              Tournament List
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              {filteredTournaments.length} tournament(s) found
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />

            <p className="mt-4 text-sm text-slate-400">
              Loading tournaments...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
            <p className="font-semibold text-red-400">
              Unable to load tournaments
            </p>

            <p className="mt-2 text-sm text-slate-400">
              {error}
            </p>

            <button
              type="button"
              onClick={() => setRetry((previous) => previous + 1)}
              className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        ) : filteredTournaments.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 px-5 py-16 text-center">
            <div className="text-5xl">🏆</div>

            <h3 className="mt-5 text-lg font-bold text-white">
              {tournaments.length === 0
                ? "No tournaments assigned"
                : "No matching tournaments"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              {tournaments.length === 0
                ? "Your assigned tournaments will appear here once an appointment is approved."
                : "Try changing your search term or selecting a different status filter."}
            </p>

            {(search || filter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="mt-5 text-sm font-semibold text-blue-400 hover:text-blue-300"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {filteredTournaments.map((tournament, index) => (
              <TournamentCard
                key={
                  getTournamentId(
                    tournament as unknown as TournamentView
                  ) || index
                }
                tournament={tournament}
                onPublish={handlePublish}
              />
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
