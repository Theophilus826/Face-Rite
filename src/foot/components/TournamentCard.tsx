import { Link } from "react-router-dom";
import { MapPin, CalendarDays, Users, ArrowUpRight } from "lucide-react";

export default function TournamentCard({
  tournament: t,
}: {
  tournament: Tournament;
}) {
  const status = (t.status || "draft").replaceAll("_", " ");
  return (
    <article className="tournament-card">
      <div className="tournament-art">
        <div className="art-glow" />
        <div className="cup-watermark">✦</div>
        <div className="art-content">
          <span className="eyebrow">TOUCHLINE PRESENTS</span>
          <h3>{t.name}</h3>
          <span className="art-season">
            {t.startDate ? new Date(t.startDate).getFullYear() : "UPCOMING"}{" "}
            SEASON
          </span>
        </div>
        <span className={`status-pill ${t.status || "draft"}`}>{status}</span>
      </div>
      <div className="tournament-meta">
        <span>
          <MapPin size={14} />
          {t.location || "Venue to be announced"}
        </span>
        <span>
          <CalendarDays size={14} />
          {t.startDate
            ? new Date(t.startDate).toLocaleDateString()
            : "Date TBA"}
        </span>
      </div>
      <div className="tournament-bottom">
        <span>
          <Users size={15} />
          {t.teamCount ?? 0} teams
        </span>
        <Link to={`/tournaments/${t._id}`} className="text-link">
          View tournament <ArrowUpRight size={15} />
        </Link>
      </div>
    </article>
  );
}
