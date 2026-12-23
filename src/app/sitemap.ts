import type { MetadataRoute } from 'next';
import { CHANNELS } from '@/data/channels';

const BASE = 'https://www.mic.pe';

const PAGES: { path: string; priority: number; changeFrequency: 'weekly' | 'monthly' | 'yearly' }[] = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/catalogo', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/arteysazon/postula', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/servicios/canales-ip', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/servicios/lineales', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/servicios/mic-carrier', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/noc-services-y-soporte', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/consultoria-iptv-ott', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/nosotros', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contacto', priority: 0.6, changeFrequency: 'yearly' },
  { path: '/programacion/chiki-toonz', priority: 0.5, changeFrequency: 'weekly' },
  { path: '/libro-de-reclamaciones', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/privacidad', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/terminos', priority: 0.3, changeFrequency: 'yearly' },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES.map(p => ({ url: `${BASE}${p.path}`, changeFrequency: p.changeFrequency, priority: p.priority })),
    ...CHANNELS.map(c => ({
      url: `${BASE}/catalogo/${c.id}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
}
