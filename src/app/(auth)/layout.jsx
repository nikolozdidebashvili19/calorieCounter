import { Plate } from '@/components/visuals';
export default function AuthLayout({ children }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl items-center gap-10 px-5 py-10 lg:grid-cols-2 lg:gap-20">
      <div className="mx-auto w-full max-w-sm lg:order-2">{children}</div>
      <div className="hidden lg:block">
        <Plate names={['salmon', 'spinach', 'rice', 'tomato', 'lemon', 'blueberries']} className="w-72" />
        <p className="mt-8 max-w-[18ch] text-4xl font-bold leading-tight tracking-tight">Snap your meal. See what’s in it.</p>
        <p className="mt-3 max-w-[42ch] text-muted">Log food from a photo, cook with what’s in your fridge and keep an eye on water and habits.</p>
      </div>
    </main>
  );
}
