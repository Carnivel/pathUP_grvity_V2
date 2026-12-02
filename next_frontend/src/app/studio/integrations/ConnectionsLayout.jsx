import { useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, ChevronRight, Database, Layers, Mail, Search, Sparkles, Webhook } from "lucide-react";
import styles from "./integrations.module.css";

const SERVICES = [
  { id: "search", name: "College search", description: "Meilisearch", icon: Layers },
  { id: "cache", name: "Page cache", description: "Next.js revalidation", status: "Not measured", icon: Database },
  { id: "email", name: "Email delivery", description: "Editorial alerts", status: "Not measured", icon: Mail },
  { id: "webhooks", name: "Webhooks", description: "Publishing events", status: "Available", icon: Webhook },
  { id: "intelligence", name: "PathUp Intelligence", description: "Verified college data", status: "Planned", icon: Sparkles },
];

const DELIVERY = { id: "outbox", name: "Delivery activity", description: "Publishing outbox", icon: Activity };
const STATUS_TONES = { Connected: "connected", "Needs attention": "attention", Available: "available" };

export function SearchInspector({ check, loading, onTest, operationsOpen, setOperationsOpen }) {
  const passed = check?.passed;
  const checkTime = check?.time.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  return (
    <>
      <div className={styles.detailHeading}>
        <Layers size={34} aria-hidden="true" />
        <div><h2>College search</h2><p>Meilisearch</p></div>
        <button className={styles.primary} type="button" disabled={loading} onClick={onTest}>
          {loading ? "Testing…" : "Test connection"}
        </button>
      </div>
      {check && (
        <p className={styles.confirmation} data-passed={passed} role="status">
          {passed ? <CheckCircle2 size={19} aria-hidden="true" /> : <AlertTriangle size={19} aria-hidden="true" />}
          <span><strong>{passed ? "Test passed" : "Test failed"}</strong> · Last tested {checkTime}</span>
        </p>
      )}
      <section className={styles.section} aria-labelledby="connection-health">
        <h3 id="connection-health">Connection health</h3>
        <p className={styles.chartEmpty}>24-hour latency history · Not measured</p>
        <dl className={styles.metrics}>
          {["Latest latency", "Availability", "Failed checks"].map((label) => (
            <div key={label}><dt>{label}</dt><dd>Not measured</dd></div>
          ))}
        </dl>
        <p className={styles.lastError}>
          {check?.error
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
            ["Endpoint", "Managed by the server"],
            ["Index", "colleges"],
            ["API key", "Managed by the server"],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>
    </>
  );
}

export function ConnectionsLayout({ active, connected, loading, onSelect, children }) {
  const [query, setQuery] = useState("");
  const selected = SERVICES.find((service) => service.id === active) ?? DELIVERY;
  const ServiceIcon = selected.icon;
  const searchStatus = connected == null ? (loading ? "Checking…" : "Not measured") : connected ? "Connected" : "Needs attention";
  const filteredServices = SERVICES.map((service) => service.id === "search" ? { ...service, status: searchStatus } : service)
    .filter(({ name, status, description }) =>
      [name, status, description].join(" ").toLowerCase().includes(query.trim().toLowerCase())
    );

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={styles.utilityBar}>
          <span>Workspace <span aria-hidden="true">/</span> Settings</span>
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
