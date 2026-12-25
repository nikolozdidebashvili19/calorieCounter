'use client';
import { ArrowUp, Eraser } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button, cx, EstimateTag, Load, NotOn, Notice, PageHeader } from '@/components/ui';
import { Plate } from '@/components/visuals';
import { send, useApi, useToday } from '@/lib/client';

const STARTERS = ['What did I eat today?', 'What can I cook from my fridge?', 'Suggest a good breakfast', 'How was my week?'];
// The conversation lives in this tab only; it is never stored on the server.
const KEY = 'chat'; const NONE = '[]';
const store = { get: () => sessionStorage.getItem(KEY) ?? NONE, set: (v) => { sessionStorage.setItem(KEY, JSON.stringify(v)); window.dispatchEvent(new Event('chat')); }, sub: (cb) => { window.addEventListener('chat', cb); return () => window.removeEventListener('chat', cb); } };

const Suggest = ({ list, ask }) => <div className="flex flex-wrap gap-2">{list.map((s) => <button key={s} type="button" onClick={() => ask(s)} className="min-h-10 rounded-full border border-edge bg-surface px-4 text-left text-sm font-semibold hover:bg-leaf-soft">{s}</button>)}</div>;

export default function Assistant() {
  const day = useToday();
  const messages = JSON.parse(useSyncExternalStore(store.sub, store.get, () => NONE));
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const end = useRef(null);
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ block: 'end' }); }, [messages.length, busy]);
  const ask = async (q) => {
    const t = q.trim(); if (!t || busy) return;
    const next = [...messages, { role: 'user', text: t }];
    store.set(next); setText(''); setError(null); setBusy(true);
    try { const r = await send('POST', '/api/ai/chat', { day, messages: next.slice(-12).map(({ role, text: x }) => ({ role, text: x })) }, { silent: true }); store.set([...next, { role: 'assistant', text: r.reply, estimate: r.containsEstimates, followUps: r.followUps }]); } catch (e) { setError(e.message); store.set(messages); setText(t); } finally { setBusy(false); }
  };
  const me = useApi('/api/me').data;
  if (!me) return <Load q={{}} />;
  if (!me.ai) return <div className="mx-auto max-w-2xl"><PageHeader title="Ask a question" back="/more" /><NotOn what="This">Here you’ll be able to ask things like “What can I cook tonight?”</NotOn></div>;
  const follow = !busy && messages.at(-1)?.followUps;
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-10rem)] max-w-2xl flex-col lg:min-h-[calc(100dvh-7rem)]">
      <PageHeader title="Ask a question" back="/more">{messages.length > 0 && <Button size="sm" variant="ghost" icon={Eraser} onClick={() => store.set([])}>Clear</Button>}</PageHeader>
      <div className="flex-1" role="log" aria-live="polite">
        {!messages.length && <div className="grid justify-items-center gap-5 py-6 text-center"><Plate names={['tomato', 'cucumber', 'feta', 'olives']} className="w-32" /><p className="max-w-[40ch] text-muted">Ask about your food, your week or what to cook. Tap one to start.</p><div className="[&>div]:justify-center"><Suggest list={STARTERS} ask={ask} /></div></div>}
        <div className="grid gap-3">{messages.map((m, i) => <div key={i} className={cx('max-w-[85%] whitespace-pre-wrap rounded-3xl px-4 py-3', m.role === 'user' ? 'justify-self-end rounded-br-lg bg-leaf text-white' : 'justify-self-start rounded-bl-lg bg-surface')}>{m.text}{m.estimate && <span className="mt-2 block"><EstimateTag>Includes estimates</EstimateTag></span>}</div>)}{busy && <p role="status" className="text-muted">Looking at your data…</p>}{follow?.length > 0 && <Suggest list={follow} ask={ask} />}</div>
        <div ref={end} className="h-4 scroll-mb-48" />
      </div>
      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] bg-canvas pb-3 pt-2 lg:bottom-0">
        {error && <Notice tone="error" className="mb-2">{error}</Notice>}
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); ask(text); }}><input aria-label="Your message" className="field min-h-12 rounded-full px-5" value={text} maxLength={1000} placeholder="Ask anything about your food" onChange={(e) => setText(e.target.value)} /><button type="submit" aria-label="Send" disabled={!text.trim() || busy || !day} className="grid size-12 shrink-0 place-items-center rounded-full bg-leaf text-white hover:bg-leaf-deep disabled:opacity-50"><ArrowUp size={22} aria-hidden /></button></form>
        <p className="mt-2 text-center text-xs text-muted">AI can be wrong. For health concerns, talk to a professional.</p>
      </div>
    </div>
  );
}
