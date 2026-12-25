import Link from 'next/link';
export default function NotFound() {
  return <main className="mx-auto grid min-h-dvh max-w-sm place-content-center gap-3 px-6 text-center"><h1 className="text-2xl font-black">This page doesn’t exist</h1><p className="text-muted">The link may be old or mistyped.</p><Link href="/home" className="font-semibold text-leaf underline">Go to Home</Link></main>;
}
