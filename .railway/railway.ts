import { defineRailway, github, postgres, project, service, volume } from "railway/iac";

export default defineRailway(() => {
  const Postgres = postgres("Postgres", { region: "europe-west4" });
  Postgres.deploy = { multiRegionConfig: { "europe-west4": { numReplicas: 1 } } };
  Postgres.networking = { privateNetworkEndpoint: "postgres" };
  const postgresVolume = volume("postgres-volume", { alerts: { usage: { "100": {}, "80": {}, "95": {} } }, allowOnlineResize: true, region: "europe-west4-drams3a", sizeMB: 5000 });
  const webVolume = volume("web-volume", { alerts: { usage: { "100": {}, "80": {}, "95": {} } }, allowOnlineResize: true, region: "europe-west4", sizeMB: 5000 });
  const web = service("web", {
    source: github("techvaults-jobs/honfaleke", { branch: "main", checkSuites: false }),
    // Release gate: schema valid, types, production build. A failure stops
    // the deploy and the running version stays live.
    build: { buildCommand: "npm run deploy:build", buildEnvironment: "V3", builder: "RAILPACK" },
    // Schema push refuses changes that would drop data; seed is idempotent.
    start: "npm run deploy:start",
    healthcheck: "/api/health",
    healthcheckTimeout: 300,
    replicas: { "europe-west4": 1 },
    volumeMounts: { "/data": webVolume },
  });

  return project("honfaleke", {
    variables: { managed: false },
    resources: [Postgres, web, postgresVolume, webVolume],
  });
});
