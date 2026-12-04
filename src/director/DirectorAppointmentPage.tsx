import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { directorService } from "../services/directorService";

import type { TournamentStaff } from "../services/tournamentStaffService";

/* =====================================================
   HELPERS
===================================================== */

const getTournamentName = (appointment: TournamentStaff): string => {
  if (
    typeof appointment.tournament === "object" &&
    appointment.tournament !== null
  ) {
    return appointment.tournament.name || "Assigned Tournament";
  }

  return "Assigned Tournament";
};

const getStatusStyle = (status: string): string => {
  switch (status) {
    case "accepted":
      return "bg-green-500/10 text-green-400 border-green-500/20";

    case "declined":
      return "bg-red-500/10 text-red-400 border-red-500/20";

    default:
      return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
  }
};

/* =====================================================
   COMPONENT
===================================================== */

export default function DirectorAppointmentPage() {
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState<TournamentStaff[]>([]);

  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /* =====================================================
     LOAD DIRECTOR APPOINTMENTS
  ===================================================== */

  useEffect(() => {
    let mounted = true;

    const loadAppointments = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await directorService.getMyAppointments();
        const directorInvitations = response.filter(
          (appointment) =>
            appointment.role === "tournament_director" &&
            appointment.status === "pending"
        );

        if (mounted) {
          setAppointments(directorInvitations);
        }
      } catch (err) {
        console.error("Appointment loading failed:", err);

        if (mounted) {
          setError(
            "Unable to load your director appointments. Please try again.",
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadAppointments();

    return () => {
      mounted = false;
    };
  }, []);

  /* =====================================================
     ACCEPT OR DECLINE APPOINTMENT
  ===================================================== */

  const respond = async (
    appointment: TournamentStaff,
    decision: "accepted" | "declined",
  ) => {
    console.group("🏆 DIRECTOR APPOINTMENT RESPONSE");

    console.log("Appointment:", appointment);
    console.log("Appointment ID:", appointment._id);
    console.log("Decision:", decision);

    if (submittingId !== null) {
      console.warn("⚠️ Another submission is already in progress");
      console.groupEnd();
      return;
    }

    if (!appointment._id) {
      console.error("❌ Appointment ID is missing");

      setError("Appointment ID is missing.");
      console.groupEnd();
      return;
    }

    try {
      setSubmittingId(appointment._id);
      setError("");
      setSuccess("");

      console.log("📡 Sending appointment response to backend...");

      const response = await directorService.respondToAppointment(
        appointment._id,
        decision,
      );

      console.log("✅ Backend response received:", response);

      console.log("🔄 Updating appointment state...");

      setAppointments((previous) =>
        previous.map((item) =>
          item._id === appointment._id
            ? {
                ...item,
                status: decision,
                isActive: decision === "accepted",
              }
            : item,
        ),
      );

      if (decision === "accepted") {
        
        navigate("/director/dashboard", {
          replace: true,
        });


        return;
      }


      setSuccess(
        "You have successfully declined the Tournament Director appointment.",
      );
    } catch (err) {
      
      setError(
        err?.response?.data?.message ||
          "Your decision could not be submitted. Please try again.",
      );
    } finally {
      console.log("🏁 Appointment response process completed");

      setSubmittingId(null);

      console.groupEnd();
    }
  };

  /* =====================================================
     LOADING STATE
  ===================================================== */

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />

        <p className="mt-5 text-sm text-slate-400">
          Loading your appointment...
        </p>
      </div>
    );
  }

  /* =====================================================
     PAGE
  ===================================================== */

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-10">
      {/* HEADER */}

      <header className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        <div className="bg-gradient-to-r from-blue-950 to-slate-900 p-8">
          <p className="text-sm font-semibold tracking-widest text-blue-400">
            OFFICIAL APPOINTMENT
          </p>

          <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
            Tournament Director
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-slate-300">
            You have been selected to serve as a Tournament Director. Please
            carefully review the responsibilities, authority and expectations
            associated with this position before accepting or declining your
            appointment.
          </p>
        </div>
      </header>

      {/* ERROR */}

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
          {success}
        </div>
      )}

      {/* EMPTY STATE */}

      {appointments.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
          <div className="text-5xl">🏆</div>

          <h2 className="mt-5 text-xl font-bold text-white">
            No Director Appointment Found
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            You currently have no Tournament Director appointments. When an
            administrator appoints you, the invitation will appear here.
          </p>
        </div>
      ) : (
        /* APPOINTMENTS */

        appointments.map((appointment) => {
          const status = appointment.status;
          const isPending = status === "pending";

          return (
            <section
              key={appointment._id}
              className="space-y-7 rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8"
            >
              {/* TOURNAMENT INFORMATION */}

              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm text-slate-400">Assigned Tournament</p>

                  <h2 className="mt-2 text-2xl font-bold text-white">
                    {getTournamentName(appointment)}
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    Role: Tournament Director
                  </p>
                </div>

                <span
                  className={`inline-flex w-fit rounded-full border px-4 py-2 text-xs font-bold ${getStatusStyle(
                    status,
                  )}`}
                >
                  {status.toUpperCase()}
                </span>
              </div>

              <div className="border-t border-slate-800" />

              {/* 1. DEFINITION */}

              <div>
                <h3 className="text-lg font-bold text-white">
                  1. Definition of the Role
                </h3>

                <p className="mt-3 leading-8 text-slate-400">
                  The Tournament Director is the principal official responsible
                  for the overall planning, organization, administration,
                  coordination and supervision of an assigned tournament. The
                  Director ensures that the tournament operates effectively,
                  professionally, transparently and according to approved rules,
                  regulations and competition standards.
                </p>
              </div>

              {/* 2. RESPONSIBILITIES */}

              <div>
                <h3 className="text-lg font-bold text-white">
                  2. Main Responsibilities
                </h3>

                <div className="mt-5 space-y-5">
                  <div>
                    <h4 className="font-semibold text-blue-400">
                      A. Tournament Administration
                    </h4>

                    <p className="mt-2 leading-7 text-slate-400">
                      Plan, coordinate and supervise all tournament activities
                      from the preparation stage through completion.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-blue-400">
                      B. Team Registration and Management
                    </h4>

                    <p className="mt-2 leading-7 text-slate-400">
                      Oversee team registration, eligibility verification,
                      participation and communication with participating teams.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-blue-400">
                      C. Committee Supervision
                    </h4>

                    <p className="mt-2 leading-7 text-slate-400">
                      Coordinate and supervise appointed officials, including
                      the General Secretary, Finance Manager, Competition
                      Coordinator and other committee members.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-blue-400">
                      D. Fixtures and Scheduling
                    </h4>

                    <p className="mt-2 leading-7 text-slate-400">
                      Ensure fixtures, match dates, venues and competition
                      schedules are properly organized and communicated.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-blue-400">
                      E. Match Operations
                    </h4>

                    <p className="mt-2 leading-7 text-slate-400">
                      Supervise match-day operations and ensure that tournament
                      officials perform their assigned responsibilities.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-blue-400">
                      F. Discipline and Fair Play
                    </h4>

                    <p className="mt-2 leading-7 text-slate-400">
                      Ensure participants comply with tournament regulations and
                      that disciplinary matters are handled through the approved
                      procedures.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-blue-400">
                      G. Financial Accountability
                    </h4>

                    <p className="mt-2 leading-7 text-slate-400">
                      Monitor tournament expenditure and approved budgets in
                      collaboration with the Finance Manager, maintaining
                      transparency and proper accountability.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-blue-400">
                      H. Reporting and Evaluation
                    </h4>

                    <p className="mt-2 leading-7 text-slate-400">
                      Submit tournament progress reports, match information,
                      incident reports and final tournament reports to the
                      organizing authority.
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. AUTHORITY */}

              <div>
                <h3 className="text-lg font-bold text-white">
                  3. Authority and Accountability
                </h3>

                <ul className="mt-4 list-disc space-y-3 pl-6 leading-7 text-slate-400">
                  <li>
                    Coordinate the activities of the tournament committee.
                  </li>

                  <li>
                    Monitor the performance of assigned tournament officials.
                  </li>

                  <li>
                    Ensure compliance with approved tournament rules and
                    regulations.
                  </li>

                  <li>
                    Escalate serious disputes and decisions beyond delegated
                    authority.
                  </li>

                  <li>
                    Remain accountable to the organization or authority
                    responsible for the tournament.
                  </li>
                </ul>
              </div>

              {/* 4. ACCEPTANCE DECLARATION */}

              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-5">
                <h3 className="text-lg font-bold text-white">
                  4. Acceptance Declaration
                </h3>

                <p className="mt-3 leading-8 text-slate-300">
                  By accepting this appointment, I confirm that I have read and
                  understood the responsibilities, authority and expectations of
                  the Tournament Director position. I agree to perform my duties
                  professionally, fairly, transparently and in accordance with
                  the organization's policies and approved tournament
                  regulations.
                </p>
              </div>

              {/* 5. DECISION */}

              <div className="border-t border-slate-800 pt-6">
                {isPending ? (
                  <>
                    <h3 className="text-lg font-bold text-white">
                      5. Appointment Decision
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      Please confirm whether you accept or decline this official
                      appointment.
                    </p>

                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                      <button
                        type="button"
                        disabled={submittingId !== null}
                        onClick={() => respond(appointment, "accepted")}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-4 font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {submittingId === appointment._id
                          ? "Submitting..."
                          : "✓ Accept Appointment"}
                      </button>

                      <button
                        type="button"
                        disabled={submittingId !== null}
                        onClick={() => respond(appointment, "declined")}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/50 px-6 py-4 font-bold text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Decline Appointment
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl bg-slate-800/70 p-5">
                    <h3 className="font-bold text-white">
                      Appointment Decision Recorded
                    </h3>

                    <p className="mt-2 text-sm text-slate-400">
                      Your decision is:{" "}
                      <span className="font-bold uppercase text-white">
                        {status}
                      </span>
                    </p>

                    {status === "accepted" && (
                      <button
                        type="button"
                        onClick={() => navigate("/director")}
                        className="mt-5 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
                      >
                        Go to Director Dashboard →
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          );
        })
      )}

      {/* FOOTER */}

      <footer className="border-t border-slate-800 pt-5 text-center">
        <p className="text-xs text-slate-500">
          Tournament Management System · Official Director Appointment
        </p>
      </footer>
    </div>
  );
}
