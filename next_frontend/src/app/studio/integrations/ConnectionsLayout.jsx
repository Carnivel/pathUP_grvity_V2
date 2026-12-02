import { useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, ChevronRight, Database, Layers, Mail, Search, Sparkles, Webhook } from "lucide-react";
import styles from "./integrations.module.css";

const SERVICES = [
  { id: "search", name: "College search", description: "Meilisearch", status: "Connected", icon: Layers },
  { id: "cache", name: "Page cache", description: "Next.js revalidation", status: "Connected", icon: Database },
  { id: "email", name: "Email delivery", description: "Editorial alerts", status: "Needs attention", icon: Mail },
  { id: "webhooks", name: "Webhooks", description: "Publishing events", status: "Available", icon: Webhook },
  { id: "intelligence", name: "PathUp Intelligence", description: "Verified college data", status: "Planned", icon: Sparkles },
];

const DELIVERY = { id: "outbox", name: "Delivery activity", description: "Publishing outbox", icon: Activity };
const STATUS_TONES = { Connected: "connected", "Needs attention": "attention", Available: "available" };
const DEMO_LATENCY = [82, 84, 80, 83, 79, 81, 80, 83, 82, 91, 94, 88, 83, 82, 83, 79, 81, 80, 83, 82, 84, 81, 82, 84];
const TIME_LABELS = ["10:42 AM", "2:42 PM", "6:42 PM", "10:42 PM", "2:42 AM", "6:42 AM", "10:42 AM"];

function LatencyChart() {
  const points = DEMO_LATENCY.map((ms, index) => `${(index * 600) / (DEMO_LATENCY.length - 1)},${120 - ms}`).join(" ");

  return (
    <figure className={styles.chart} role="img" aria-label="Example latency over 24 hours, ending at 84 milliseconds">
      <div className={styles.chartScale} aria-hidden="true">
        {[120, 100, 80, 60, 40].map((ms) => <span key={ms}>{ms} ms</span>)}
      </div>
      <svg viewBox="0 0 600 80" preserveAspectRatio="none" aria-hidden="true">
        {[0, 20, 40, 60, 80].map((y) => <line key={y} x1="0" x2="600" y1={y} y2={y} className={styles.gridline} />)}
        <polygon points={`0,80 ${points} 600,80`} className={styles.chartFill} />
        <polyline points={points} className={styles.chartLine} />
      </svg>
      <div className={styles.chartTimes} aria-hidden="true">
        {TIME_LABELS.map((time, index) => <span key={index}>{time}</span>)}
      </div>
    </figure>
  );
}

export function SearchInspector({ demo, check, loading, onTest, operationsOpen, setOperationsOpen }) {
  const passed = demo || check?.passed;
  const checkTime = demo ? "10:42 AM" : check?.time.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  return (
    <>
      <div className={styles.detailHeading}>
        <Layers size={34} aria-hidden="true" />
        <div><h2>College search</h2><p>Meilisearch</p></div>
        <button className={styles.primary} type="button" disabled={loading} onClick={onTest}>
          {loading ? "Testing…" : "Test connection"}
        </button>
      </div>
      {(demo || check) && (
        <p className={styles.confirmation} data-passed={passed} role="status">
          {passed ? <CheckCircle2 size={19} aria-hidden="true" /> : <AlertTriangle size={19} aria-hidden="true" />}
          <span><strong>{passed ? "Test passed" : "Test failed"}</strong> · Last tested {checkTime}</span>
        </p>
      )}
      <section className={styles.section} aria-labelledby="connection-health">
        <h3 id="connection-health">Connection health</h3>
        {demo ? <LatencyChart /> : <p className={styles.chartEmpty}>24-hour latency history · Not measured</p>}
        <dl className={styles.metrics}>
          {[
            ["Latest latency", demo ? "84 ms" : "Not measured"],
            ["Availability", demo ? "99.7%" : "Not measured"],
            ["Failed checks", demo ? "1" : "Not measured"],
          ].map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd data-unmeasured={!demo}>{value}</dd></div>
          ))}
        </dl>
        {demo && <p className={styles.caption}>Demo data · Last 24 hours · checked every 5 minutes</p>}
        <p className={styles.lastError}>
          {demo ? "Last error: timeout at 08:15 AM" : check?.error
            ? `Last error: ${check.error} at ${checkTime}` : "Last error · Not measured"}
        </p>
      </section>
      <section className={`${styles.section} ${styles.configSection}`} aria-labelledby="connection-config">
        <div className={styles.sectionHeading}>
          <h3 id="connection-config">Configuration</h3>
          <button type="button" className={styles.secondary} onClick={() => setOperationsOpen(!operationsOpen)}
            aria-expanded={operationsOpen} aria-controls="search-settings">
            Edit settings
          </button>
        </div>
        <dl className={styles.configuration}>
          {[
            ["Endpoint", demo ? "https://search.example.org" : "Managed by the server"],
            ["Index", "colleges"],
            ["API key", demo ? "••••••••••••••••" : "Managed by the server"],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>
    </>
  );
}

function serviceStatus(service, demo, connected) {
  if (demo || service.id === "webhooks" || service.id === "intelligence") return service.status;
  if (service.id !== "search" || connected == null) return "Not measured";
  return connected ? "Connected" : "Needs attention";
}

export function ConnectionsLayout({ active, demo, connected, loading, onToggleDemo, onSelect, children }) {
  const [query, setQuery] = useState("");
  const selected = SERVICES.find((service) => service.id === active) ?? DELIVERY;
  const ServiceIcon = selected.icon;
  const filteredServices = SERVICES.map((service) => ({ ...service, status: serviceStatus(service, demo, connected) }))
    .filter(({ name, status, description }) =>
      [name, status, description].join(" ").toLowerCase().includes(query.trim().toLowerCase())
    );

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={styles.utilityBar}>
          <span>Workspace <span aria-hidden="true">/</span> Settings</span>
          <div className={styles.demoControls}>
            <span>{demo ? "Demo workspace" : "Live workspace"}</span>
            <button type="button" onClick={onToggleDemo} disabled={loading}>
              {demo ? "View live data" : "View demo"}
            </button>
          </div>
        </div>
        <h1>Integrations</h1>
        <p>Manage connections and follow publishing activity.</p>
      </header>

      <div className={styles.workspace}>
        <section className={styles.directory} aria-labelledby="services-heading">
          <div className={styles.directoryHeading}>
            <h2 id="services-heading">Connections</h2>
            <label className={styles.search}>
              <Search size={16} aria-hidden="true" />
              <input type="search" aria-label="Search services" placeholder="Find a service" value={query}
                onChange={(event) => setQuery(event.target.value)} />
            </label>
          </div>
          <div className={styles.listHeading} aria-hidden="true"><span>Service</span><span>Status</span></div>
          <ul className={styles.list}>
            {filteredServices.map(({ id, name, description, status, icon: Icon }) => (
              <li key={id}>
                <button type="button" className={styles.service} aria-pressed={active === id}
                  aria-controls="integration-detail" onClick={() => onSelect(id)}>
                  <Icon size={21} className={styles.serviceIcon} aria-hidden="true" />
                  <span className={styles.serviceTitle}><strong>{name}</strong><small>{description}</small></span>
                  <span className={styles.status}><span data-tone={STATUS_TONES[status]} aria-hidden="true" />{status}</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {!filteredServices.length && (
            <p className={styles.noResults} role="status">
              No matching services. <button type="button" onClick={() => setQuery("")}>Clear search</button>
            </p>
          )}
          <button className={styles.delivery} type="button" aria-pressed={active === "outbox"}
            aria-controls="integration-detail" onClick={() => onSelect("outbox")}>
            <Activity size={16} aria-hidden="true" /> Delivery activity <ChevronRight size={14} aria-hidden="true" />
          </button>
        </section>

        <section id="integration-detail" className={styles.detail} aria-label={selected.name}>
          {active !== "search" && (
            <div className={styles.detailHeading}>
              <ServiceIcon size={30} aria-hidden="true" />
              <div><h2>{selected.name}</h2><p>{selected.description}</p></div>
            </div>
          )}
          {active === "email" && (
            <p className={styles.caption}>Email delivery settings and monitoring are managed outside Studio.</p>
          )}
          {active === "intelligence" && (
            <p className={styles.caption}>This connection is planned. Setup and health metrics are unavailable.</p>
          )}
          {children}
        </section>
      </div>
    </div>
  );
}
