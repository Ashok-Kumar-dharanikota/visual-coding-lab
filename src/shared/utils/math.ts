export const clamp = (value: number, limit: number) =>
  Math.max(-limit, Math.min(limit, value));
export const rad = (degrees: number) => (degrees * Math.PI) / 180;
export const round = Math.round;
