import { Nunito } from 'next/font/google';
import './globals.css';

const nunito = Nunito({ subsets: ['latin', 'latin-ext'], variable: '--font-nunito' });
export const metadata = { title: { default: 'IMG-Calorie', template: '%s · IMG-Calorie' }, description: 'Photograph your food, plan your week and keep track of water and daily habits.' };
export const viewport = { themeColor: '#f8f6ee', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return <html lang="en" className={nunito.variable}><body>{children}</body></html>;
}
