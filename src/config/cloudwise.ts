/**
 * CloudWise — Single Source of Truth for System Parameters & ABES Cloud Rate Card
 * Fundamental Cloud Computing (25VA302) · Problem 2
 *
 * Change values here to update calculations across the UI, API, and simulator.
 */

export const SYSTEM_PARAMETERS = {
  /** Target CPU/capacity utilisation per instance (70%) */
  targetUtilisation: 0.7,
  /** Minimum running instances at every hour */
  minInstances: 1,
  /** Hours before a newly launched instance begins serving traffic */
  scaleUpDelayHours: 1,
  /** Standard billing month duration */
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 720,
} as const;

export type IaaSVmSize = "small" | "medium" | "large";

export interface VmTierConfig {
  id: IaaSVmSize;
  label: string;
  specs: string;
  hourlyRateInr: number;
  capacityRps: number;
}

export const ABES_CLOUD_RATE_CARD = {
  providerName: "ABES Cloud (Fictional)",
  currencySymbol: "₹",
  currencyCode: "INR",
  iaasVms: {
    small: {
      id: "small",
      label: "IaaS VM Small",
      specs: "2 vCPU, 4 GB RAM",
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium",
      label: "IaaS VM Medium",
      specs: "4 vCPU, 8 GB RAM",
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    large: {
      id: "large",
      label: "IaaS VM Large",
      specs: "8 vCPU, 16 GB RAM",
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  } as Record<IaaSVmSize, VmTierConfig>,
  reservedIaas: {
    label: "Reserved IaaS",
    discountFraction: 0.4, // 40% off on-demand
    billedHoursPerMonth: 720, // charged for all 720 hours
  },
  paas: {
    label: "PaaS App Instance",
    hourlyRateInr: 6,
    capacityRps: 150,
  },
  saas: {
    label: "SaaS Subscription",
    pricePerUserPerMonthInr: 150,
    capacityRps: Number.POSITIVE_INFINITY,
  },
  onPremise: {
    label: "On-Premise Server (= VM Large)",
    capexPerServerInr: 240000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeepPerServerInr: 3000,
    capacityRps: 400,
  },
  storage: {
    pricePerGbMonthInr: 2,
  },
  dataTransferOut: {
    pricePerGbInr: 5,
  },
} as const;

export interface WorkloadTemplate {
  id: string;
  name: string;
  description: string;
  users: number;
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  trafficCurve: number[]; // 24 values (00:00 to 23:00) in req/s
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    description: "Sharp morning & midday campus peaks for attendance, exams & fees.",
    users: 800,
    storageGb: 250,
    dataOutGb: 180,
    osControlNeeded: false,
    dataOnCampus: true,
    trafficCurve: [
      10, 8, 6, 5, 6, 12, 35, 90, 260, 420, 480, 390,
      210, 320, 410, 360, 240, 140, 95, 70, 50, 30, 20, 14,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    description: "Strong lunch & dinner spikes with quiet late-night hours.",
    users: 2500,
    storageGb: 400,
    dataOutGb: 650,
    osControlNeeded: false,
    dataOnCampus: false,
    trafficCurve: [
      45, 25, 15, 10, 12, 20, 45, 90, 130, 160, 280, 520,
      640, 430, 210, 180, 260, 410, 680, 760, 590, 340, 160, 80,
    ],
  },
  {
    id: "ecommerce-sale",
    name: "E-Commerce Flash Sale",
    description: "Massive afternoon & evening bursts requiring rapid elasticity.",
    users: 5000,
    storageGb: 800,
    dataOutGb: 1200,
    osControlNeeded: true,
    dataOnCampus: false,
    trafficCurve: [
      80, 55, 40, 35, 45, 75, 120, 210, 340, 480, 560, 620,
      780, 640, 590, 710, 860, 980, 1120, 1040, 820, 510, 280, 140,
    ],
  },
  {
    id: "edtech-live",
    name: "EdTech Live Class",
    description: "Consistent daytime sessions and evening revision classes.",
    users: 1200,
    storageGb: 600,
    dataOutGb: 900,
    osControlNeeded: false,
    dataOnCampus: false,
    trafficCurve: [
      12, 8, 6, 6, 8, 15, 40, 110, 240, 310, 300, 260,
      190, 220, 280, 300, 380, 460, 510, 440, 290, 150, 65, 25,
    ],
  },
  {
    id: "internal-tool",
    name: "Steady Internal Tool",
    description: "Low, predictable office-hour traffic ideal for small teams.",
    users: 60,
    storageGb: 80,
    dataOutGb: 40,
    osControlNeeded: false,
    dataOnCampus: false,
    trafficCurve: [
      5, 5, 5, 5, 5, 8, 15, 35, 65, 85, 90, 88,
      70, 82, 92, 86, 72, 45, 22, 12, 8, 6, 5, 5,
    ],
  },
];

export const DEFAULT_WORKLOAD: WorkloadTemplate = WORKLOAD_TEMPLATES[0];
