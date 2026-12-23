import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Imagen para compartir en redes (1200 × 630): lomo saltado con el logo de Arte Sazón TV.

export const alt = 'Postula a Arte Sazón TV: convocatoria de chefs y creadores';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const dir = join(process.cwd(), 'public/images/arte-sazon');
  const [foto, logo] = await Promise.all([
    readFile(join(dir, 'lomo-saltado.jpg')),
    readFile(join(dir, 'logo-artesazon-tv.png')),
  ]);
  const fotoSrc = `data:image/jpeg;base64,${foto.toString('base64')}`;
  const logoSrc = `data:image/png;base64,${logo.toString('base64')}`;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#2B0E07' }}>
        <div
          style={{
            width: 520,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 56px',
            color: '#fff',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={logoSrc} width={300} height={218} />
          <div style={{ fontSize: 46, fontWeight: 700, lineHeight: 1.1, marginTop: 28 }}>
            ¡Tu cocina, en la TV de toda Latinoamérica!
          </div>
          <div style={{ fontSize: 26, marginTop: 18, color: '#FCC516', fontWeight: 700 }}>Postula gratis</div>
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            borderLeft: '12px solid #FCC516',
            boxShadow: '-12px 0 0 #D90A10',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={fotoSrc} width={668} height={630} style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
        </div>
      </div>
    ),
    size,
  );
}
