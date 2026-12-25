'use client';
import { Camera, ImageUp, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { photoForm, preparePhoto, send } from '@/lib/client';
import { Button, Card, Notice } from './ui';

/** Take or choose a photo, send it for analysis and hand back the result. Nothing is saved here. */
export function PhotoStep({ endpoint, onResult, hint, art, working, note, manual }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const blob = useRef(null);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const analyse = async () => {
    setBusy(true); setError(null);
    try { onResult(await send('POST', endpoint, photoForm(blob.current, note ? { note: text } : {}), { silent: true }), blob.current); } catch (e) { setError(e); setBusy(false); }
  };
  const choose = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setError(null);
    try { blob.current = await preparePhoto(file); setPreview(URL.createObjectURL(blob.current)); } catch (x) { setError(x); return; }
    if (!note) analyse();
  };
  const input = (props) => <input type="file" accept="image/*" className="sr-only" onChange={choose} disabled={busy} {...props} />;
  const pill = 'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 font-extrabold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-leaf';
  return (
    <Card className="grid gap-5">
      <div className="relative grid min-h-64 place-items-center overflow-hidden rounded-2xl bg-sunk">
        {preview ? <img src={preview} alt="Your photo" className="max-h-[60dvh] w-full object-contain" /> : <div className="p-6 text-center">{art}<p className="mx-auto mt-4 max-w-[36ch] text-muted">{hint}</p></div>}
        {busy && <div role="status" className="absolute inset-x-0 bottom-0 bg-ink/85 px-4 py-3 text-center font-semibold text-white">{working}</div>}
      </div>
      {error && <Notice tone={error.code === 'ai_unconfigured' ? 'warn' : 'error'}><p>{error.message}</p></Notice>}
      {preview && !busy && note && <div><label htmlFor="photo-note" className="mb-1 block text-sm font-semibold">Anything we can’t see? (optional)</label><input id="photo-note" className="field" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} placeholder="For example: cooked in butter, half portion" /></div>}
      {preview && !busy ? (
        <div className="flex flex-wrap gap-3"><Button className="min-h-12 flex-1" icon={error ? RotateCcw : undefined} onClick={analyse}>{error ? 'Try again' : 'Use this photo'}</Button><label className={`${pill} border border-edge bg-surface hover:bg-sunk`}>{input({})}Choose another</label></div>
      ) : !busy && (
        <div className="grid grid-cols-2 gap-3"><label className={`${pill} bg-leaf text-white hover:bg-leaf-deep`}>{input({ capture: 'environment' })}<Camera size={20} aria-hidden />Take photo</label><label className={`${pill} bg-leaf-soft text-leaf-deep hover:bg-[#d3e5cf]`}>{input({})}<ImageUp size={20} aria-hidden />Upload</label></div>
      )}
      {error && manual}
    </Card>
  );
}
