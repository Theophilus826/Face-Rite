import { useEffect, useState } from "react";
import { CalendarDays, CircleDollarSign, Users } from "lucide-react";
import { resourceApi } from "../api/resources";
import { getApiError } from "../api/client";
export default function ResourcePage({
  kind,
}: {
  kind: "teams" | "matches" | "payments";
}) {
  const config = {
    teams: {
      title: "Teams",
      desc: "Review registrations and manage participating squads.",
      icon: Users,
      api: resourceApi.teams,
    },
    matches: {
      title: "Fixtures & results",
      desc: "Build the match schedule and keep scores up to date.",
      icon: CalendarDays,
      api: resourceApi.matches,
    },
    payments: {
      title: "Payments",
      desc: "Track entry fees and tournament transactions.",
      icon: CircleDollarSign,
      api: resourceApi.payments,
    },
  }[kind];
  const [message, setMessage] = useState("Loading records…");
  useEffect(() => {
    config
      .api()
      .then((r) =>
        setMessage(
          `Connected successfully. The API returned ${
            Array.isArray(r.data) ? r.data.length : "a response"
          } record set. Add the resource-specific route contract to render its fields.`,
        ),
      )
      .catch((e) => setMessage(getApiError(e)));
  }, [kind]);
  const Icon = config.icon;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow green-text">TOURNAMENT OPERATIONS</div>
          <h1>{config.title}</h1>
          <p>{config.desc}</p>
        </div>
      </div>
      <div className="resource-panel">
        <div className="resource-icon">
          <Icon size={26} />
        </div>
        <h3>{config.title} workspace</h3>
        <p>{message}</p>
        <small>Endpoint prefix: /api/tournament/{kind}</small>
        <div className="resource-hint">
          The router mount is connected. To complete CRUD screens, align the
          request paths and response fields in <code>src/api/endpoints.ts</code>{" "}
          with your resource router.
        </div>
      </div>
    </>
  );
}
