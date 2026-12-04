import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Search,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { tournamentApi } from "../api/tournaments";
import { getApiError } from "../api/client";
import TournamentCard from "../components/TournamentCard";
import type { Tournament } from "../types";

export default function PublicHome() {
  const [items, setItems] = useState<Tournament[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    tournamentApi
      .publicList({ page: 1, limit: 9 })
      .then(setItems)
      .catch((e) => setError(getApiError(e)))
      .finally(() => setLoading(false));
  }, []);
  return (
    <div className="public-shell">
      <header className="public-nav">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Trophy size={20} />
          </span>
          <span>
            touchline<small>THE HOME OF YOUR CUP</small>
          </span>
        </Link>
        <nav>
          <a href="#tournaments">Discover cups</a>
          <a href="#about">Why Touchline</a>
        </nav>
        <Link to="/admin" className="outline-btn">
          Organizer portal <ArrowRight size={15} />
        </Link>
      </header>
      <section className="hero">
        <div className="hero-pattern" />
        <div className="hero-copy">
          <span className="hero-kicker">
            <span className="live-dot" /> THE NEXT CHAPTER STARTS HERE
          </span>
          <h1>
            Every great story
            <br />
            starts with <em>a kick.</em>
          </h1>
          <p>
            Discover local football tournaments, bring your team together and
            compete for something bigger.
          </p>
          <div className="hero-actions">
            <a href="#tournaments" className="primary-btn">
              Explore tournaments <ArrowRight size={17} />
            </a>
            <a href="#about" className="hero-secondary">
              Discover Touchline
            </a>
          </div>
          <div className="hero-proof">
            <span>
              <Users size={15} /> For every team
            </span>
            <span>
              <ShieldCheck size={15} /> Organized competition
            </span>
            <span>
              <Trophy size={15} /> Real glory
            </span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-ball">⚽</div>
          <div className="hero-stamp">
            <Trophy size={23} />
            <b>
              YOUR CUP.
              <br />
              YOUR MOMENT.
            </b>
            <small>PLAY WITH PURPOSE</small>
          </div>
        </div>
      </section>
      <section className="public-stats">
        <div>
          <b>01</b>
          <span>Find your competition</span>
        </div>
        <div>
          <b>02</b>
          <span>Register your team</span>
        </div>
        <div>
          <b>03</b>
          <span>Play for the trophy</span>
        </div>
      </section>
      <section className="public-section" id="tournaments">
        <div className="section-heading">
          <div>
            <div className="eyebrow green-text">THE COMPETITION BOARD</div>
            <h2>Find your next cup.</h2>
            <p>Real competitions. Real teams. Your shot at glory.</p>
          </div>
          <div className="search-box public-search">
            <Search size={17} />
            <span>Explore what's playing</span>
          </div>
        </div>
        {error && (
          <div className="alert error">
            Unable to load public tournaments: {getApiError(error)}
          </div>
        )}
        {loading ? (
          <div className="loading-panel">Finding competitions…</div>
        ) : items.length ? (
          <div className="tournament-grid">
            {items.map((t) => (
              <TournamentCard key={t._id} tournament={t} />
            ))}
          </div>
        ) : !error ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Trophy />
            </div>
            <h3>The pitch is waiting</h3>
            <p>No public tournaments are listed right now. Check back soon.</p>
          </div>
        ) : null}
      </section>
      <section className="about-strip" id="about">
        <div>
          <div className="eyebrow">BUILT FOR THE BEAUTIFUL GAME</div>
          <h2>
            Less admin.
            <br />
            <em>More football.</em>
          </h2>
        </div>
        <p>
          Touchline brings tournament organizers and ambitious teams together —
          from the first registration to the final whistle.
        </p>
      </section>
      <footer className="public-footer">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Trophy size={18} />
          </span>
          <span>touchline</span>
        </Link>
        <span>Made for the love of the game.</span>
        <Link to="/admin">Organizer access ↗</Link>
      </footer>
    </div>
  );
}
