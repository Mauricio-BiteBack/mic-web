import { Fredoka, Nunito } from 'next/font/google';

// Fuentes de Arte Sazón TV: solo se usan en la página de postulación
// y en la franja del botón de la página del canal.

export const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-fredoka',
  display: 'swap',
});

export const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-nunito',
  display: 'swap',
});

export const artesazonFonts = `${fredoka.variable} ${nunito.variable}`;
