import { round1 } from './nutrition';
const imperial = (u) => u === 'imperial';
export const nf = (n, d = 0) => Number(n ?? 0).toLocaleString('en', { maximumFractionDigits: d });

export const waterUnit = (u) => (imperial(u) ? 'fl oz' : 'ml');
export const fromMl = (ml, u) => (imperial(u) ? round1(ml / 29.5735) : Math.round(ml));
export const toMl = (v, u) => Math.round(imperial(u) ? v * 29.5735 : v);
export const fmtWater = (ml, u) => `${nf(fromMl(ml, u), 1)} ${waterUnit(u)}`;

export const weightUnit = (u) => (imperial(u) ? 'lb' : 'kg');
export const fromKg = (kg, u) => round1(imperial(u) ? kg * 2.20462 : kg);
export const toKg = (v, u) => Math.round((imperial(u) ? v / 2.20462 : v) * 1000) / 1000;

export const distanceUnit = (u) => (imperial(u) ? 'mi' : 'km');
export const fromKm = (km, u) => round1(imperial(u) ? km / 1.60934 : km);
export const toKm = (v, u) => Math.round((imperial(u) ? v * 1.60934 : v) * 1000) / 1000;
