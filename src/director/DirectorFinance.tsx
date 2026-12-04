import { useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import {
  ArrowDownToLine,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { useParams } from "react-router-dom";

import { directorService } from "../services/directorService";
import {
  directorFinanceService,
  type FinanceSummary,
  type PaymentStatus,
  type TournamentFinanceResponse,
  type TournamentPayment,
} from "../services/directorFinanceService";
import type { ManagedTournament } from "../services/tournamentStaffService";

const EMPTY_SUMMARY: FinanceSummary = {
  totalPayments: 0,
  pendingPayments: 0,
  verifiedPayments: 0,
  rejectedPayments: 0,
  refundedPayments: 0,
  collectedAmount: 0,
  pendingAmount: 0,
};

const PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "verified",
  "rejected",
  "refunded",
];

const formatCurrency = (amount: number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const displayParty = (party: TournamentPayment["team"]) => {
  if (typeof party === "string") return party;
  return party?.name || "Not available";
};

const getErrorMessage = (error: unknown) => {
  if (isAxiosError(error)) {
    const data = error.response?.data;
    if (
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      return data.message;
    }
  }

  return error instanceof Error
    ? error.message
    : "Unable to load finance data. Please try again.";
};

const statusClass: Record<PaymentStatus, string> = {
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  verified: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  rejected: "border-red-500/30 bg-red-500/10 text-red-300",
  refunded: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

function FinanceStat({
  label,
  value,
  supporting,
  icon: Icon,
  tint,
}: {
  label: string;
  value: string;
  supporting: string;
  icon: typeof Wallet;
  tint: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-3 text-2xl font-bold text-white">{value}</p>
          <p className="mt-2 text-xs text-slate-500">{supporting}</p>
        </div>
        <span className={`rounded-xl p-3 ${tint}`}>
          <Icon size={20} />
        </span>
      </div>
    </article>
  );
}

export default function DirectorFinance() {
  const { id: routeTournamentId } = useParams<{ id: string }>();
  const [tournaments, setTournaments] = useState<ManagedTournament[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [summaries, setSummaries] = useState<
    Record<string, FinanceSummary | null>
  >({});
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [tournamentLoading, setTournamentLoading] = useState(true);
  const [tournamentError, setTournamentError] = useState("");
  const [summaryErrorCount, setSummaryErrorCount] = useState(0);

  const [finance, setFinance] = useState<TournamentFinanceResponse | null>(null);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    const loadTournaments = async () => {
      setTournamentLoading(true);
      setSummaryLoading(true);
      setTournamentError("");
      setSummaryErrorCount(0);
      setSummaries({});

      try {
        const managedTournaments = await directorService.getMyTournaments();
        if (!active) return;

        setTournaments(managedTournaments);
        const routeTournament = managedTournaments.find(
          (tournament) => tournament._id === routeTournamentId,
        );

        if (routeTournamentId && !routeTournament) {
          setSelectedTournamentId("");
          setTournamentError(
            "You do not have access to this tournament's finance records.",
          );
        } else {
          setTournamentError("");
          setSelectedTournamentId((current) =>
            routeTournament?._id ||
            managedTournaments.find((item) => item._id === current)?._id ||
            managedTournaments[0]?._id ||
            "",
          );
        }

        const results = await Promise.all(
          managedTournaments.map(async (tournament) => {
            try {
              const response =
                await directorFinanceService.getTournamentPayments(
                  tournament._id,
                  { page: 1, limit: 1 },
                );
              return [tournament._id, response.summary] as const;
            } catch (error) {
              console.error(
                `Failed to load finance summary for ${tournament.name}:`,
                error,
              );
              return [tournament._id, null] as const;
            }
          }),
        );

        if (active) {
          setSummaries(Object.fromEntries(results));
          setSummaryErrorCount(
            results.filter(([, summary]) => summary === null).length,
          );
        }
      } catch (error) {
        console.error("Failed to load director finance:", error);
        if (active) {
          setTournamentError(getErrorMessage(error));
          setTournaments([]);
          setSelectedTournamentId("");
        }
      } finally {
        if (active) {
          setTournamentLoading(false);
          setSummaryLoading(false);
        }
      }
    };

    loadTournaments();
    return () => {
      active = false;
    };
  }, [retry, routeTournamentId]);

  useEffect(() => {
    if (!selectedTournamentId) {
      setFinance(null);
      setPaymentsLoading(false);
      setPaymentError("");
      return;
    }

    let active = true;

    const loadPayments = async () => {
      setPaymentsLoading(true);
      setPaymentError("");

      try {
        const response = await directorFinanceService.getTournamentPayments(
          selectedTournamentId,
          {
            page,
            limit: 25,
            ...(statusFilter === "all" ? {} : { status: statusFilter }),
          },
        );
        if (active) setFinance(response);
      } catch (error) {
        console.error("Failed to load tournament payments:", error);
        if (active) {
          setFinance(null);
          setPaymentError(getErrorMessage(error));
        }
      } finally {
        if (active) setPaymentsLoading(false);
      }
    };

    loadPayments();
    return () => {
      active = false;
    };
  }, [selectedTournamentId, page, statusFilter, retry]);

  const overallSummary = useMemo(
    () =>
      Object.values(summaries).reduce<FinanceSummary>(
        (total, summary) => {
          if (!summary) return total;

          return {
            totalPayments: total.totalPayments + summary.totalPayments,
            pendingPayments: total.pendingPayments + summary.pendingPayments,
            verifiedPayments: total.verifiedPayments + summary.verifiedPayments,
            rejectedPayments: total.rejectedPayments + summary.rejectedPayments,
            refundedPayments: total.refundedPayments + summary.refundedPayments,
            collectedAmount: total.collectedAmount + summary.collectedAmount,
            pendingAmount: total.pendingAmount + summary.pendingAmount,
          };
        },
        { ...EMPTY_SUMMARY },
      ),
    [summaries],
  );

  const selectedTournament = tournaments.find(
    (tournament) => tournament._id === selectedTournamentId,
  );
  const payments = finance?.payments ?? [];
  const totalPages = Math.max(1, finance?.pagination.pages ?? 1);
  const isLoading = tournamentLoading || paymentsLoading;

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-400">
            Tournament Management
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">Finance</h1>
          <p className="mt-2 text-sm text-slate-400">
            Track registration income and payment activity across your tournaments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRetry((current) => current + 1)}
          disabled={isLoading || summaryLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-emerald-500 hover:text-white disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={isLoading || summaryLoading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </header>

      {tournamentError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
        >
          {tournamentError}
        </div>
      )}
      {summaryErrorCount > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200"
        >
          Finance totals could not be loaded for {summaryErrorCount} tournament(s).
        </div>
      )}

      {tournamentLoading ? (
        <div className="flex min-h-56 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-sm text-slate-400">
          <RefreshCw className="mr-2 animate-spin" size={18} />
          Loading finance overview...
        </div>
      ) : tournaments.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
          <Wallet className="mx-auto text-slate-500" size={34} />
          <h2 className="mt-3 font-semibold text-white">No tournaments assigned</h2>
          <p className="mt-1 text-sm text-slate-400">
            Payment records will appear here when you manage a tournament.
          </p>
        </div>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FinanceStat
              label="Collected"
              value={formatCurrency(overallSummary.collectedAmount)}
              supporting="Verified payments across all tournaments"
              icon={CircleDollarSign}
              tint="bg-emerald-500/10 text-emerald-300"
            />
            <FinanceStat
              label="Awaiting verification"
              value={formatCurrency(overallSummary.pendingAmount)}
              supporting={`${overallSummary.pendingPayments} pending payment(s)`}
              icon={Clock3}
              tint="bg-amber-500/10 text-amber-300"
            />
            <FinanceStat
              label="Verified payments"
              value={overallSummary.verifiedPayments.toLocaleString()}
              supporting="Registration payments confirmed"
              icon={ArrowDownToLine}
              tint="bg-blue-500/10 text-blue-300"
            />
            <FinanceStat
              label="Total transactions"
              value={overallSummary.totalPayments.toLocaleString()}
              supporting={`${overallSummary.rejectedPayments} rejected · ${overallSummary.refundedPayments} refunded`}
              icon={Wallet}
              tint="bg-violet-500/10 text-violet-300"
            />
          </section>

          <section className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
            <aside className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <h2 className="font-bold text-white">Tournament breakdown</h2>
              <div className="mt-4 space-y-3">
                {tournaments.map((tournament) => {
                  const summary = summaries[tournament._id];
                  const selected = selectedTournamentId === tournament._id;

                  return (
                    <button
                      type="button"
                      key={tournament._id}
                      onClick={() => {
                        setSelectedTournamentId(tournament._id);
                        setPage(1);
                      }}
                      className={`w-full rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-emerald-500/50 bg-emerald-500/10"
                          : "border-slate-800 bg-slate-950 hover:border-slate-600"
                      }`}
                    >
                      <span className="block truncate text-sm font-semibold text-white">
                        {tournament.name}
                      </span>
                      {summary ? (
                        <span className="mt-2 flex justify-between gap-2 text-xs text-slate-400">
                          <span>{formatCurrency(summary.collectedAmount)} collected</span>
                          <span>{summary.pendingPayments} pending</span>
                        </span>
                      ) : (
                        <span className="mt-2 block text-xs text-slate-500">
                          {summaryLoading ? "Loading totals..." : "Totals unavailable"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </aside>

            <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-800 p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-bold text-white">Payment transactions</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    {selectedTournament?.name ?? "Select a tournament"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedTournamentId}
                    onChange={(event) => {
                      setSelectedTournamentId(event.target.value);
                      setPage(1);
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                    aria-label="Select tournament"
                  >
                    {tournaments.map((tournament) => (
                      <option key={tournament._id} value={tournament._id}>
                        {tournament.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value as PaymentStatus | "all");
                      setPage(1);
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm capitalize text-white outline-none focus:border-emerald-500"
                    aria-label="Filter payment status"
                  >
                    <option value="all">All statuses</option>
                    {PAYMENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {paymentError && (
                <p
                  role="alert"
                  className="m-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
                >
                  {paymentError}
                </p>
              )}

              {paymentsLoading ? (
                <div className="flex min-h-64 items-center justify-center text-sm text-slate-400">
                  <RefreshCw className="mr-2 animate-spin" size={18} />
                  Loading transactions...
                </div>
              ) : payments.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
                  <Wallet className="text-slate-600" size={30} />
                  <p className="mt-3 font-semibold text-white">No payments found</p>
                  <p className="mt-1 text-sm text-slate-400">
                    Transactions will appear here after teams submit registration payments.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-slate-950/70 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Team / reference</th>
                        <th className="px-5 py-3">Payment method</th>
                        <th className="px-5 py-3">Submitted</th>
                        <th className="px-5 py-3">Amount</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3">Proof</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {payments.map((payment) => (
                        <tr key={payment._id} className="text-slate-300">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-white">
                              {displayParty(payment.team)}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {payment.transactionReference || "No reference"}
                            </p>
                          </td>
                          <td className="px-5 py-4 capitalize">
                            {payment.paymentMethod.replace(/_/g, " ")}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            {formatDate(payment.createdAt)}
                          </td>
                          <td className="px-5 py-4 font-semibold text-white whitespace-nowrap">
                            {formatCurrency(payment.amount, payment.currency || "NGN")}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${statusClass[payment.status]}`}
                            >
                              {payment.status}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            {payment.proofOfPayment ? (
                              <a
                                href={payment.proofOfPayment}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-300 hover:text-emerald-200"
                              >
                                View
                              </a>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-800 px-5 py-4">
                <p className="text-xs text-slate-500">
                  {finance?.pagination.total ?? 0} transaction(s)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={page <= 1 || paymentsLoading}
                    className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:border-slate-500 disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <span className="text-xs text-slate-400">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                    disabled={page >= totalPages || paymentsLoading}
                    className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:border-slate-500 disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </section>
          </section>
        </>
      )}
    </div>
  );
}
