import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, MapPin, Trophy, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { tournamentApi } from "../api/tournaments";
import { getApiError } from "../api/client";
import type { Tournament } from "../types";

export default function PublicTournament() {
  const { id = "" } = useParams();
  const [t, setT] = useState<Tournament | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    tournamentApi
      .publicDetail(id)
      .then(setT)
      .catch((e) => setError(getApiError(e)));
  }, [id]);
  if (error)
    return (
      <div className="public-shell detail-shell">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} /> All tournaments
        </Link>
        <div className="alert error">{error}</div>
      </div>
    );
  if (!t)
    return (
      <div className="loading-panel detail-loading">Loading tournament…</div>
    );
  return (
    <div className="public-shell detail-shell">
      <header className="public-nav">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Trophy size={20} />
          </span>
          <span>touchline</span>
        </Link>
        <Link to="/" className="outline-btn">
          <ArrowLeft size={15} /> All tournaments
        </Link>
      </header>
      <div className="detail-hero">
        <div className="eyebrow">OFFICIAL TOURNAMENT</div>
        <h1>{t.name}</h1>
        <p>{t.description || "The road to glory starts here."}</p>
        <span className={`status-pill ${t.status || "draft"}`}>
          {(t.status || "upcoming").replaceAll("_", " ")}
        </span>
      </div>
      <div className="detail-facts">
        <div>
          <MapPin />
          <small>LOCATION</small>
          <b>{t.location || "To be announced"}</b>
        </div>
        <div>
          <CalendarDays />
          <small>START DATE</small>
          <b>
            {t.startDate
              ? new Date(t.startDate).toLocaleDateString()
              : "To be announced"}
          </b>
        </div>
        <div>
          <Users />
          <small>TEAM CAPACITY</small>
          <b>
            {t.teamCount ?? 0} / {t.maxTeams ?? "—"} teams
          </b>
        </div>
        <div>
          <Trophy />
          <small>WINNER PRIZE</small>
          <b>
            {t.winnerPrize
              ? `₦${t.winnerPrize.toLocaleString()}`
              : "To be announced"}
          </b>
        </div>
      </div>
      <div className="detail-bottom">
        <div>
          <h2>Ready to compete?</h2>
          <p>
            Contact the tournament organizer for registration details and team
            entry.
          </p>
        </div>
        <span className="registration-note">
          Registration fee{" "}
          <b>
            {t.registrationFee != null
              ? `₦${t.registrationFee.toLocaleString()}`
              : "Not specified"}
          </b>
        </span>
      </div>
    </div>
  );
}
