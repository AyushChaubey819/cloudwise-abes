import { z } from "zod";

export const workloadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Scenario name is required")
    .max(100, "Scenario name must be 100 characters or fewer"),
  users: z.coerce
    .number()
    .int("Users must be a whole number")
    .min(1, "At least 1 user is required")
    .max(10_000_000, "Users must be under 10,000,000"),
  trafficCurve: z
    .array(
      z.coerce
        .number()
        .min(0, "Traffic req/s cannot be negative")
        .max(1_000_000, "Traffic req/s must be under 1,000,000")
    )
    .length(24, "Traffic curve must contain exactly 24 hourly values (00:00 to 23:00)"),
  storageGb: z.coerce
    .number()
    .min(0, "Storage GB cannot be negative")
    .max(1_000_000, "Storage GB must be under 1,000,000"),
  dataOutGb: z.coerce
    .number()
    .min(0, "Data-out GB cannot be negative")
    .max(1_000_000, "Data-out GB must be under 1,000,000"),
  osControlNeeded: z.boolean().default(false),
  dataOnCampus: z.boolean().default(false),
  vmSize: z.enum(["small", "medium", "large"]).optional(),
});

export type ValidatedWorkloadInput = z.infer<typeof workloadSchema>;
