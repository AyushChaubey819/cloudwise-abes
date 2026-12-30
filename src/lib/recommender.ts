import type {
  DeploymentModel,
  RecommendationResult,
  RecommendationRule,
  ServiceModel,
  WorkloadInput,
} from "./types";

/**
 * Transparent rule catalog used by BOTH the recommendation engine
 * and the "How we decide" documentation page.
 */
export const RECOMMENDATION_RULES: RecommendationRule[] = [
  // Service Model rules (evaluated in priority order)
  {
    id: "S1",
    category: "Service Model",
    priority: 1,
    condition: "OS-level control is required (custom kernel, drivers, or legacy binaries)",
    outcome: "IaaS",
    rationale:
      "Only IaaS gives full virtual machine access to the operating system, kernel parameters, and low-level networking.",
  },
  {
    id: "S2",
    category: "Service Model",
    priority: 2,
    condition:
      "No OS control needed, low traffic (peak ≤ 100 req/s), small team (≤ 150 users), and low variation (peak/avg ≤ 2.5×)",
    outcome: "SaaS",
    rationale:
      "For small, steady teams without custom runtime needs, a ready-to-use SaaS subscription minimizes ops overhead and monthly cost.",
  },
  {
    id: "S3",
    category: "Service Model",
    priority: 3,
    condition:
      "No OS control needed, and either peak > 100 req/s, users > 150, or spiky traffic (peak/avg > 2.5×)",
    outcome: "PaaS",
    rationale:
      "PaaS auto-scales web workloads one instance at a time without requiring you to patch or manage virtual machines.",
  },
  {
    id: "S4",
    category: "Service Model",
    priority: 4,
    condition: "Default fallback when OS control is not needed",
    outcome: "PaaS",
    rationale:
      "PaaS offers the best balance of developer velocity, measured pay-as-you-go pricing, and built-in elasticity.",
  },

  // Deployment Model rules (evaluated in priority order)
  {
    id: "D1",
    category: "Deployment Model",
    priority: 1,
    condition:
      "Data must stay on campus AND traffic is relatively steady (peak/avg ≤ 2.2×) OR OS-level control is required",
    outcome: "Private",
    rationale:
      "Strict data residency combined with steady demand or full OS control makes an on-campus private cloud the safest and most predictable fit.",
  },
  {
    id: "D2",
    category: "Deployment Model",
    priority: 2,
    condition: "Data must stay on campus AND traffic is spiky (peak/avg > 2.2×)",
    outcome: "Hybrid",
    rationale:
      "Sensitive data stays on campus (private) while bursty front-end traffic can elastically overflow to public cloud instances during peak hours.",
  },
  {
    id: "D3",
    category: "Deployment Model",
    priority: 3,
    condition:
      "Data does NOT need to stay on campus, and workload is for a shared academic/institutional use case (name mentions college, campus, erp, hostel, or library)",
    outcome: "Community",
    rationale:
      "Workloads shared by similar educational institutions with common compliance and security policies benefit from a community cloud.",
  },
  {
    id: "D4",
    category: "Deployment Model",
    priority: 4,
    condition: "Data does NOT need to stay on campus (default for general startup workloads)",
    outcome: "Public",
    rationale:
      "Public cloud delivers maximum elasticity, zero upfront hardware capex, and pure pay-as-you-go economics.",
  },
];

const COMMUNITY_KEYWORDS = ["college", "campus", "erp", "university", "hostel", "library", "abes"];

export function recommendArchitecture(workload: WorkloadInput): RecommendationResult {
  const peakRps = Math.max(...workload.trafficCurve, 0);
  const avgRps =
    workload.trafficCurve.reduce((sum, v) => sum + v, 0) /
    Math.max(workload.trafficCurve.length, 1);
  const burstRatio = avgRps > 0 ? peakRps / avgRps : 1;

  // --- Service Model ---
  let serviceModel: ServiceModel = "PaaS";
  let matchedServiceRuleId = "S4";
  let serviceReason = "";

  if (workload.osControlNeeded) {
    serviceModel = "IaaS";
    matchedServiceRuleId = "S1";
    serviceReason = `Because OS-level control is required, IaaS is recommended so you get full VM access (peak ${peakRps.toFixed(0)} req/s, ${workload.users} users).`;
  } else if (peakRps <= 100 && workload.users <= 150 && burstRatio <= 2.5) {
    serviceModel = "SaaS";
    matchedServiceRuleId = "S2";
    serviceReason = `No OS control is needed and demand is small and steady (${workload.users} users, peak ${peakRps.toFixed(0)} req/s, ${burstRatio.toFixed(2)}× burst ratio), so SaaS keeps operations minimal.`;
  } else if (peakRps > 100 || workload.users > 150 || burstRatio > 2.5) {
    serviceModel = "PaaS";
    matchedServiceRuleId = "S3";
    serviceReason = `No OS control is needed, and the workload is sizeable or bursty (${workload.users} users, peak ${peakRps.toFixed(0)} req/s, ${burstRatio.toFixed(2)}× burst ratio). PaaS scales elastically without managing servers.`;
  } else {
    serviceModel = "PaaS";
    matchedServiceRuleId = "S4";
    serviceReason =
      "No OS control is needed; PaaS provides managed scaling and pay-as-you-go billing.";
  }

  // --- Deployment Model ---
  let deploymentModel: DeploymentModel = "Public";
  let matchedDeploymentRuleId = "D4";
  let deploymentReason = "";

  const lowerName = workload.name.toLowerCase();
  const isCommunityLike = COMMUNITY_KEYWORDS.some((kw) => lowerName.includes(kw));

  if (workload.dataOnCampus && (burstRatio <= 2.2 || workload.osControlNeeded)) {
    deploymentModel = "Private";
    matchedDeploymentRuleId = "D1";
    deploymentReason = `Data must remain on campus and traffic is ${
      workload.osControlNeeded ? "OS-managed" : `steady (${burstRatio.toFixed(2)}× burst ratio)`
    }, making Private deployment the right fit for control and compliance.`;
  } else if (workload.dataOnCampus && burstRatio > 2.2) {
    deploymentModel = "Hybrid";
    matchedDeploymentRuleId = "D2";
    deploymentReason = `Data must remain on campus, yet traffic spikes sharply (${burstRatio.toFixed(2)}× peak-to-average ratio). Hybrid keeps sensitive data local while bursting compute to the public cloud.`;
  } else if (!workload.dataOnCampus && isCommunityLike) {
    deploymentModel = "Community";
    matchedDeploymentRuleId = "D3";
    deploymentReason = `This looks like a shared educational/campus workload ("${workload.name}") without strict on-campus residency, making Community cloud a strong fit for shared governance and cost.`;
  } else {
    deploymentModel = "Public";
    matchedDeploymentRuleId = "D4";
    deploymentReason =
      "Data does not need to stay on campus, so Public cloud offers zero upfront capex, instant elasticity, and pay-as-you-go pricing.";
  }

  return {
    serviceModel,
    deploymentModel,
    serviceReason,
    deploymentReason,
    matchedServiceRuleId,
    matchedDeploymentRuleId,
    summary: `${serviceModel} on ${deploymentModel} Cloud`,
  };
}
