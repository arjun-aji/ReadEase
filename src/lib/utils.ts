import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function parseAsLocal(value: string | Date): string {
  if (value instanceof Date) {
    value = value.toISOString();
  }
  // Strip timezone info — treat stored time as-is
  return value.replace('T', ' ').replace('+00', '').replace('Z', '').substring(0, 19);
}

export function formatISTDateTime(value: string | Date) {
  const raw = parseAsLocal(value); // "2026-05-05 16:10:00"
  const [datePart, timePart] = raw.split(' ');
  const [year, month, day] = datePart.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${day} ${months[parseInt(month)-1]} ${year} ${timePart}`;
}

export function formatISTTime(value: string | Date) {
  const raw = parseAsLocal(value);
  return raw.split(' ')[1]; // "16:10:00"
}

export function formatISTHourMinute(value: string | Date) {
  const raw = parseAsLocal(value);
  return raw.split(' ')[1].substring(0, 5); // "16:10"
}

export function formatISTExport(value: string | Date) {
  return parseAsLocal(value); // "2026-05-05 16:10:00"
}