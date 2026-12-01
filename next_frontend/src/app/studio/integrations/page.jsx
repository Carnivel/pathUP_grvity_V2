import PhaseGateNotice from "../components/PhaseGateNotice";

export default function StudioIntegrationsPhaseGate() {
  return (
    <PhaseGateNotice
      title="Integrations, Delivery Outbox & Monitoring"
      phaseLabel="Phase 5"
      description="DeliveryOutboxEvent retry queue, Meilisearch reindex triggers, optional GA4/Search Console adapters, and webhooks launch cleanly in Phase 5."
      readinessItems={[
        "Live MySQL, Redis, and Meilisearch service health telemetry already visible via /studio/dashboard.",
        "Fail-closed DB session fallback protects Studio logins during any Redis cache outage.",
      ]}
    />
  );
}
