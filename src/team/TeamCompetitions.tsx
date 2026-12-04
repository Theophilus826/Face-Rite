import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Coins,
  LoaderCircle,
  MapPin,
  RotateCcw,
  Trophy,
  Users,
} from "lucide-react";
import { useDispatch } from "react-redux";

import type { AppDispatch } from "../app/store";
import { fetchCoins } from "../features/coins/CoinSlice";
import {
  getTeamPlayers,
  type Player,
} from "../services/playerService";
import {
  tournamentTeamService,
  type ClubTournamentRegistration,
} from "../services/tournamentTeamService";
import {
  tournamentApi,
  type PublicTournament,
} from "../services/tournaments";
import { useTeam } from "./TeamContext";

function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "response" in error) {
    const response = (error as {
      response?: { data?: { message?: string } };
    }).response;

    if (response?.data?.message) {
      return response.data.message;
    }
  }

  return error instanceof Error
    ? error.message
    : "Unable to complete the request";
}

function formatNaira(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date?: string | null): string | null {
  if (!date) return null;

  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? null
    : parsed.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function getLocationLabel(
  location: PublicTournament["location"]
): string {
  if (!location) return "";

  return [
    location.venue,
    location.city,
    location.state,
    location.country,
    location.address,
  ]
    .filter((part, index, parts): part is string =>
      Boolean(part) && parts.indexOf(part) === index
    )
    .join(", ");
}

function isRegistrationOpen(tournament: PublicTournament): boolean {
  const now = Date.now();
  const opensAt = tournament.registrationOpens
    ? new Date(tournament.registrationOpens).getTime()
    : null;
  const closesAt = tournament.registrationCloses
    ? new Date(tournament.registrationCloses).getTime()
    : null;

  return (
    tournament.status === "registration_open" &&
    (opensAt === null || now >= opensAt) &&
    (closesAt === null || now <= closesAt)
  );
}

function canWithdraw(
  registration: ClubTournamentRegistration
): boolean {
  const tournament = registration.tournament;

  if (
    !tournament ||
    !["pending", "approved"].includes(registration.status) ||
    ["in_progress", "completed"].includes(tournament.status)
  ) {
    return false;
  }

  return (
    !tournament.startDate ||
    Date.now() < new Date(tournament.startDate).getTime()
  );
}

export default function TeamCompetitions() {
  const { selectedTeam, selectedTeamId, loadingTeams } = useTeam();
  const dispatch = useDispatch<AppDispatch>();
  const [tournaments, setTournaments] = useState<PublicTournament[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [registrations, setRegistrations] = useState<
    ClubTournamentRegistration[]
  >([]);
  const [coinBalance, setCoinBalance] = useState<number | null>(null);
  const [activeTournamentId, setActiveTournamentId] = useState("");
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [captainPhone, setCaptainPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const activePlayers = useMemo(
    () =>
      players.filter(
        (player) => player.registrationStatus === "active"
      ),
    [players]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [publicTournaments, balance] = await Promise.all([
        tournamentApi.public(),
        tournamentTeamService.getCoinBalance(),
      ]);
      setTournaments(publicTournaments);
      setCoinBalance(balance);

      if (selectedTeamId) {
        const [teamPlayers, teamRegistrations] = await Promise.all([
          getTeamPlayers(selectedTeamId, {
            status: "active",
            limit: 100,
          }),
          tournamentTeamService.getClubRegistrations(selectedTeamId),
        ]);
        setPlayers(teamPlayers.players || []);
        setRegistrations(teamRegistrations);
      } else {
        setPlayers([]);
        setRegistrations([]);
      }
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [selectedTeamId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeTournament = tournaments.find(
    (tournament) => tournament._id === activeTournamentId
  );
  const maxPlayers = activeTournament
    ? Math.min(7, activeTournament.maxPlayersPerTeam || 7)
    : 7;
  const requiredCoins = activeTournament
    ? activeTournament.registrationFee
    : 0;
  const alreadyRegistered = activeTournament
    ? registrations.some(
        (registration) =>
          registration.tournament?._id === activeTournament._id
      )
    : false;

  const togglePlayer = (playerId: string) => {
    setSelectedPlayerIds((selected) =>
      selected.includes(playerId)
        ? selected.filter((id) => id !== playerId)
        : selected.length < maxPlayers
          ? [...selected, playerId]
          : selected
    );
  };

  const handleRegister = async (event: FormEvent) => {
    event.preventDefault();

    if (!activeTournament || !selectedTeamId) {
      setError("Choose a tournament and team before registering");
      return;
    }

    if (!isRegistrationOpen(activeTournament)) {
      setError("Registration is not open for this tournament");
      return;
    }

    if (
      selectedPlayerIds.length < 5 ||
      selectedPlayerIds.length > maxPlayers
    ) {
      setError(`Select between 5 and ${maxPlayers} active players`);
      return;
    }

    if (!captainPhone.trim()) {
      setError("Enter a manager contact phone number");
      return;
    }

    if (coinBalance === null || coinBalance < requiredCoins) {
      setError("Your coin balance is too low for this registration");
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      const result = await tournamentTeamService.registerClubTeam(
        activeTournament._id,
        selectedTeamId,
        {
          playerIds: selectedPlayerIds,
          captainPhone: captainPhone.trim(),
        }
      );

      if (typeof result.coinBalance === "number") {
        setCoinBalance(result.coinBalance);
      }

      setSelectedPlayerIds([]);
      setActiveTournamentId("");
      setNotice(result.message || "Tournament registration submitted");
      void dispatch(fetchCoins());
      await loadData();
    } catch (registrationError) {
      setError(getErrorMessage(registrationError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (
    registration: ClubTournamentRegistration
  ) => {
    const tournament = registration.tournament;

    if (!tournament || !canWithdraw(registration)) {
      setError("This registration can no longer be withdrawn");
      return;
    }

    if (
      !window.confirm(
        "Withdraw this team before the tournament starts? The registration coins will be refunded to the original payer."
      )
    ) {
      return;
    }

    setWithdrawingId(registration._id);
    setError("");
    setNotice("");

    try {
      const result =
        await tournamentTeamService.withdrawClubRegistration(
          selectedTeamId,
          tournament._id
        );

      setNotice(
        result.coinsRefunded > 0
          ? `Registration withdrawn. ${result.coinsRefunded} coins refunded.`
          : result.message || "Registration withdrawn"
      );
      void dispatch(fetchCoins());
      await loadData();
    } catch (withdrawError) {
      setError(getErrorMessage(withdrawError));
    } finally {
      setWithdrawingId("");
    }
  };

  if (loadingTeams || loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-slate-600">
        <LoaderCircle className="mr-2 animate-spin" size={20} />
        Loading team competitions...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl bg-slate-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-blue-200">
            <Trophy size={20} />
            <span className="text-sm font-semibold">Team competitions</span>
          </div>
          <h1 className="text-2xl font-bold">Enter your team</h1>
          <p className="mt-1 text-sm text-slate-300">
            Register an active roster and pay the entry fee with the
            manager's coins (₦1 equals 1 coin).
          </p>
        </div>
        <div className="rounded-xl bg-white/10 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <Coins size={16} />
            Manager coin balance
          </div>
          <p className="mt-1 text-xl font-bold">
            {coinBalance === null
              ? "—"
              : `${coinBalance.toLocaleString()} coins`}
          </p>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 shrink-0" size={18} />
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
          {notice}
        </div>
      )}

      {!selectedTeam && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          Register or select an approved team before entering a
          competition.
        </div>
      )}

      {selectedTeam && (
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Registering as</p>
          <p className="font-semibold text-slate-900">
            {selectedTeam.name}
          </p>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Public tournaments
          </h2>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw size={15} />
            Refresh
          </button>
        </div>

        {tournaments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            No public tournaments are available right now.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {tournaments.map((tournament) => {
              const open = isRegistrationOpen(tournament);
              const isSelected =
                activeTournamentId === tournament._id;
              const hasEntry = registrations.some(
                (registration) =>
                  registration.tournament?._id === tournament._id
              );
              const prizeDetails = [
                { place: "Winner", amount: tournament.winnerPrize },
                { place: "Runner-up", amount: tournament.runnerUpPrize },
                { place: "Third place", amount: tournament.thirdPlacePrize },
              ].filter(
                (
                  prize
                ): prize is { place: string; amount: number } =>
                  typeof prize.amount === "number" && prize.amount > 0
              );

              return (
                <article
                  key={tournament._id}
                  className={`rounded-xl border bg-white p-5 ${
                    isSelected
                      ? "border-blue-500 ring-2 ring-blue-100"
                      : "border-slate-200"
                  }`}
                >
                  {(tournament.banner || tournament.logo) && (
                    <img
                      src={tournament.banner || tournament.logo}
                      alt={`${tournament.name} banner`}
                      className="mb-4 h-40 w-full rounded-lg object-cover"
                    />
                  )}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        {tournament.name}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {open ? "Registration open" : "Not accepting entries"}
                      </p>
                    </div>
                    <Trophy className="shrink-0 text-blue-600" size={20} />
                  </div>
                  {tournament.description && (
                    <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">
                      {tournament.description}
                    </p>
                  )}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <p className="flex items-start gap-2 text-sm text-slate-700">
                      <Coins className="mt-0.5 shrink-0" size={16} />
                      <span>
                        Entry fee: {formatNaira(tournament.registrationFee)} ·{" "}
                        {tournament.registrationFee.toLocaleString()} coins
                      </span>
                    </p>
                    <p className="flex items-start gap-2 text-sm text-slate-700">
                      <Users className="mt-0.5 shrink-0" size={16} />
                      <span>
                        Squad: 5–
                        {Math.min(7, tournament.maxPlayersPerTeam || 7)} players
                        {tournament.maxTeams
                          ? ` · ${tournament.maxTeams} teams max`
                          : ""}
                      </span>
                    </p>
                    {getLocationLabel(tournament.location) && (
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <MapPin className="mt-0.5 shrink-0" size={16} />
                        <span>{getLocationLabel(tournament.location)}</span>
                      </p>
                    )}
                    {(formatDate(tournament.startDate) ||
                      formatDate(tournament.endDate)) && (
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <CalendarDays className="mt-0.5 shrink-0" size={16} />
                        <span>
                          Tournament: {formatDate(tournament.startDate) || "TBA"}
                          {tournament.endDate
                            ? ` – ${formatDate(tournament.endDate) || "TBA"}`
                            : ""}
                        </span>
                      </p>
                    )}
                    {(formatDate(tournament.registrationOpens) ||
                      formatDate(tournament.registrationCloses)) && (
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <Clock3 className="mt-0.5 shrink-0" size={16} />
                        <span>
                          Registration:{" "}
                          {formatDate(tournament.registrationOpens) || "Open"}
                          {" – "}
                          {formatDate(tournament.registrationCloses) ||
                            "No closing date"}
                        </span>
                      </p>
                    )}
                    {tournament.matchDurationMinutes && (
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <Clock3 className="mt-0.5 shrink-0" size={16} />
                        <span>
                          {tournament.matchDurationMinutes} minutes per match
                        </span>
                      </p>
                    )}
                    {prizeDetails.length > 0 && (
                      <div className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2">
                        <Trophy className="mt-0.5 shrink-0" size={16} />
                        <span>
                          Prizes:{" "}
                          {prizeDetails
                            .map(({ place, amount }) =>
                              `${place} ${formatNaira(amount)}`
                            )
                            .join(" · ")}
                        </span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={
                      !selectedTeam ||
                      !open ||
                      hasEntry ||
                      tournament.registrationFee > (coinBalance || 0)
                    }
                    onClick={() => {
                      setError("");
                      setNotice("");
                      setActiveTournamentId(
                        isSelected ? "" : tournament._id
                      );
                    }}
                    className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {hasEntry
                      ? "Team already entered"
                      : tournament.registrationFee > (coinBalance || 0)
                        ? "Not enough coins"
                        : isSelected
                          ? "Close registration form"
                          : "Select tournament"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {activeTournament && selectedTeam && (
        <form
          onSubmit={handleRegister}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Register {selectedTeam.name}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {activeTournament.name} · Pay{" "}
              {requiredCoins.toLocaleString()} coins (
              {formatNaira(activeTournament.registrationFee)})
            </p>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Manager contact phone
            </span>
            <input
              type="tel"
              required
              value={captainPhone}
              onChange={(event) => setCaptainPhone(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="Enter a phone number organizers can reach"
            />
          </label>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-800">
              Select 5–{maxPlayers} active players (
              {selectedPlayerIds.length} selected)
            </legend>
            {activePlayers.length === 0 ? (
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                Add at least 5 active players to your team first.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {activePlayers.map((player) => (
                  <label
                    key={player._id}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPlayerIds.includes(player._id)}
                      onChange={() => togglePlayer(player._id)}
                      disabled={
                        !selectedPlayerIds.includes(player._id) &&
                        selectedPlayerIds.length >= maxPlayers
                      }
                      className="h-4 w-4 accent-blue-600"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">
                        {player.fullName}
                      </span>
                      <span className="text-xs text-slate-500">
                        {player.position}
                        {player.jerseyNumber
                          ? ` · #${player.jerseyNumber}`
                          : ""}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>

          <button
            type="submit"
            disabled={
              submitting ||
              alreadyRegistered ||
              selectedPlayerIds.length < 5 ||
              selectedPlayerIds.length > maxPlayers ||
              !captainPhone.trim() ||
              coinBalance === null ||
              coinBalance < requiredCoins
            }
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {submitting && (
              <LoaderCircle className="animate-spin" size={18} />
            )}
            Pay {requiredCoins.toLocaleString()} coins and register
          </button>
        </form>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          Team registration history
        </h2>
        {registrations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            This team has not entered a tournament yet.
          </div>
        ) : (
          registrations.map((registration) => (
            <article
              key={registration._id}
              className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <h3 className="font-semibold text-slate-900">
                  {registration.tournament?.name || "Tournament"}
                </h3>
                <p className="mt-1 text-sm capitalize text-slate-600">
                  {registration.status} · payment {registration.paymentStatus}
                </p>
                {registration.rejectionReason && (
                  <p className="mt-1 text-sm text-red-700">
                    Reason: {registration.rejectionReason}
                  </p>
                )}
              </div>
              {canWithdraw(registration) && registration.tournament && (
                <button
                  type="button"
                  onClick={() => handleWithdraw(registration)}
                  disabled={withdrawingId === registration._id}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  {withdrawingId === registration._id ? (
                    <LoaderCircle className="animate-spin" size={16} />
                  ) : (
                    <RotateCcw size={16} />
                  )}
                  Withdraw and refund
                </button>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
