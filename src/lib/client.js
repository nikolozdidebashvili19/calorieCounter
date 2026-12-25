'use client';
import { useSyncExternalStore } from 'react';
import useSWR, { mutate } from 'swr';
import { toDay } from './dates';

async function request(path, init) {
  let res;
  try { res = await fetch(path, init); } catch { throw new Error('You seem to be offline. Check your connection and try again.'); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) window.location.assign('/login');
  if (!res.ok) throw Object.assign(new Error(data.error ?? (res.status === 413 ? 'That photo is too large.' : 'Something went wrong. Please try again.')), { code: data.code, status: res.status });
  return data;
}
export const useApi = (path) => useSWR(path, request, { keepPreviousData: true, shouldRetryOnError: false });
export const refresh = () => mutate((k) => typeof k === 'string' && k.startsWith('/api/'));
/** Writes, then refreshes every visible number. */
export async function send(method, path, data, { silent } = {}) {
  const form = data instanceof FormData;
  const out = await request(path, { method, ...(data && { body: form ? data : JSON.stringify(data), headers: form ? {} : { 'Content-Type': 'application/json' } }) });
  if (!silent) await refresh();
  return out;
}

const watch = (cb) => { const t = setInterval(cb, 30_000); document.addEventListener('visibilitychange', cb); return () => { clearInterval(t); document.removeEventListener('visibilitychange', cb); }; };
/** The local calendar day; null while rendering on the server, whose clock may be in another time zone. */
export const useToday = () => useSyncExternalStore(watch, () => toDay(), () => null);

/** Shrinks a photo and re-encodes it, which also strips location metadata. */
export async function preparePhoto(file, max = 1280) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('This photo format isn’t supported. Use a JPEG, PNG or WebP.'); });
  const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
}
export const photoForm = (blob, extra = {}) => { const f = new FormData(); f.set('image', blob, 'photo.jpg'); for (const [k, v] of Object.entries(extra)) f.set(k, v); return f; };

export const mealNow = (h = new Date().getHours()) => (h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h >= 18 && h < 22 ? 'dinner' : 'snack');
