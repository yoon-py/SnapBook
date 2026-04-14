export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function averageIdeaDuration(durations: number[]) {
  if (durations.length === 0) {
    return 0;
  }

  return Math.round(
    durations.reduce((total, duration) => total + duration, 0) / durations.length
  );
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
