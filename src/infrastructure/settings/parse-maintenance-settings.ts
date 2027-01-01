import {
  DEFAULT_MAINTENANCE_MESSAGE,
  MAINTENANCE_MESSAGE_MAX_LENGTH,
} from "@/shared/constants/maintenance";

export interface MaintenanceSettings {
  enabled: boolean;
  message: string;
}

export function parseMaintenanceSettings(value: unknown): MaintenanceSettings {
  const record =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};

  const message =
    typeof record.message === "string" && record.message.trim()
      ? record.message.trim().slice(0, MAINTENANCE_MESSAGE_MAX_LENGTH)
      : DEFAULT_MAINTENANCE_MESSAGE;

  return {
    enabled: record.enabled === true,
    message,
  };
}

export function normalizeMaintenanceMessage(message: string | null | undefined): string {
  const trimmed = message?.trim() ?? "";
  if (!trimmed) {
    return DEFAULT_MAINTENANCE_MESSAGE;
  }
  return trimmed.slice(0, MAINTENANCE_MESSAGE_MAX_LENGTH);
}
