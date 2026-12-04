import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  tournamentStaffService,
  type ManagedTournament,
} from "../services/tournamentStaffService";

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (error as {
      response?: { data?: { message?: string; error?: string } };
    }).response;

    if (response?.data?.message) return response.data.message;
    if (response?.data?.error) return response.data.error;
  }

  if (error instanceof Error && error.message) return error.message;
  return "Unable to load your managed tournaments. Please try again.";
}

export default function DirectorCommittee() {
  const [tournaments, setTournaments] = useState<ManagedTournament[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const loadTournaments = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const response = await tournamentStaffService.getManagedTournaments();
      setTournaments(response.data?.tournaments ?? []);
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTournaments();
  }, [loadTournaments]);

  const filteredTournaments = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return tournaments;
    return tournaments.filter((tournament) =>
      tournament.name.toLowerCase().includes(query)
    );
  }, [tournaments, search]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* BREADCRUMB */}
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <Link
            to="/director/tournaments"
            className="transition hover:text-emerald-700"
          >
            Tournaments
          </Link>
          <span>/</span>
          <span className="font-medium text-slate-700">Committee</span>
        </div>

        {/* HEADER */}
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            TOURNAMENT MANAGEMENT
          </div>

          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Tournament Committee
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Choose a tournament to appoint committee members, assign official
            roles and manage committee access.
          </p>
        </div>

        {/* SUMMARY AND SEARCH */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Tournaments you manage
              </p>
              <p className="mt-1 text-3xl font-black text-slate-900">
                {loading ? "—" : tournaments.length}
              </p>
            </div>

            <div className="w-full sm:max-w-sm">
              <label
                htmlFor="tournament-search"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500"
              >
                Find a tournament
              </label>
              <input
                id="tournament-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tournament name..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>
          </div>
        </section>

        {/* ERROR */}
        {pageError && (
          <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-700">{pageError}</p>
            <button
              type="button"
              onClick={() => void loadTournaments()}
              className="shrink-0 text-sm font-bold text-red-700 underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {/* TOURNAMENTS */}
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Select a tournament</h2>
              <p className="mt-1 text-sm text-slate-500">
                Open its committee workspace to manage appointments.
              </p>
            </div>
            {!loading && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                {filteredTournaments.length} shown
              </span>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="h-4 w-2/3 rounded bg-slate-200" />
                  <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
                  <div className="mt-8 h-10 rounded-xl bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredTournaments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-2xl">
                🏆
              </div>
              <h3 className="mt-4 font-bold text-slate-900">
                {tournaments.length === 0
                  ? "No managed tournaments found"
                  : "No matching tournaments"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                {tournaments.length === 0
                  ? "Tournaments assigned to you as a director will appear here."
                  : "Try another tournament name or clear your search."}
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-4 text-sm font-bold text-emerald-700 hover:text-emerald-800"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredTournaments.map((tournament) => (
                <article
                  key={tournament._id}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                      🏆
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-bold text-slate-900">
                        {tournament.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Tournament ID: {tournament._id}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-sm text-slate-500">
                      Manage committee appointments and official roles for this
                      tournament.
                    </p>
                    <Link
                      to={`/director/tournaments/${encodeURIComponent(tournament._id)}/committee`}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
                    >
                      Manage committee
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
