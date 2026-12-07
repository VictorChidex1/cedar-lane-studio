import { BookingError } from "./errors.js";

/** Shared input validation. Every failure is an invalid-argument BookingError. */

export function requireString(
  value: unknown,
  field: string,
  min: number,
  max: number,
): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length < min || text.length > max) {
    throw new BookingError(
      "invalid-argument",
      `${field} must be ${min}–${max} characters.`,
    );
  }
  return text;
}

export function requireOptionalString(
  value: unknown,
  field: string,
  max: number,
): string {
  if (value === undefined || value === null) return "";
  return requireString(value, field, 0, max);
}

export function requireNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new BookingError(
      "invalid-argument",
      `${field} must be between ${min} and ${max}.`,
    );
  }
  return number;
}

export function requireInteger(
  value: unknown,
  field: string,
  min: number,
  max: number,
  step?: number,
): number {
  const number = requireNumber(value, field, min, max);
  if (!Number.isInteger(number)) {
    throw new BookingError("invalid-argument", `${field} must be a whole number.`);
  }
  if (step !== undefined && number % step !== 0) {
    throw new BookingError("invalid-argument", `${field} must use ${step}-unit steps.`);
  }
  return number;
}

export function requireOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new BookingError("invalid-argument", `${field} is not a valid choice.`);
  }
  return value as T;
}

export function requireDateKey(value: unknown, field: string): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BookingError("invalid-argument", `${field} must use YYYY-MM-DD.`);
  }
  return value;
}

/** "HH:MM" → minutes past midnight, on a 15-minute boundary. */
export function requireClockTime(
  value: unknown,
  field: string,
  step = 15,
): number {
  if (typeof value !== "string" || !/^\d{2}:\d{2}$/.test(value)) {
    throw new BookingError("invalid-argument", `${field} must use HH:MM.`);
  }
  const [hour, minute] = value.split(":").map(Number);
  if (hour > 23 || minute > 59) {
    throw new BookingError("invalid-argument", `${field} is not a valid time.`);
  }
  const total = hour * 60 + minute;
  if (total % step !== 0) {
    throw new BookingError("invalid-argument", `${field} must use ${step}-minute steps.`);
  }
  return total;
}

/** 0–1440 minutes past midnight, on a 15-minute boundary. */
export function requireMinuteOfDay(
  value: unknown,
  field: string,
  step = 15,
  allowEndOfDay = false,
): number {
  const minute = requireNumber(value, field, 0, allowEndOfDay ? 1440 : 1439);
  if (!Number.isInteger(minute) || minute % step !== 0) {
    throw new BookingError("invalid-argument", `${field} must use ${step}-minute steps.`);
  }
  return minute;
}
