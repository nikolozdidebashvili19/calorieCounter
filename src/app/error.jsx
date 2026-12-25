'use client';
export default function Error({ reset }) {
  return <main className="mx-auto grid min-h-dvh max-w-sm place-content-center gap-4 px-6 text-center"><h1 className="text-2xl font-black">This page couldn’t load</h1><p className="text-muted">Your data is safe. Try loading it again.</p><button onClick={reset} className="rounded-full bg-leaf px-5 py-3 font-semibold text-white">Try again</button></main>;
}
