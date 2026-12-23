import type { Metadata } from 'next';
import PostulaPage from '@/components/arte-sazon/PostulaPage';

const TITLE = 'Postula a Arte Sazón TV | Convocatoria de chefs y creadores';
const DESCRIPTION =
  '¿Eres chef o creador de cocina? Postula gratis y lleva tus recetas a la televisión de Latinoamérica con Arte Sazón TV.';
const PAGE_URL = 'https://www.mic.pe/arteysazon/postula';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.mic.pe'),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: 'MIC',
    locale: 'es_PE',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

export default function Page() {
  return <PostulaPage />;
}
