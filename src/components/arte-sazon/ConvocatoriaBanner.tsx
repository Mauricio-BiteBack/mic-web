import Image from 'next/image';
import Link from 'next/link';
import type { Channel } from '@/data/channels';
import { artesazonFonts } from '@/lib/arte-sazon/fonts';

// Franja "Envío de contenido" de la página del canal (referencia 01).
// Solo aparece en los canales que tienen el campo `convocatoria` en sus datos.

export default function ConvocatoriaBanner({ data }: { data: NonNullable<Channel['convocatoria']> }) {
  return (
    <div
      className={`${artesazonFonts} font-[family-name:var(--font-nunito)] bg-[#2B0E07] text-white rounded-[16px] overflow-hidden flex flex-col sm:flex-row sm:items-stretch`}
    >
      <div className="relative h-[140px] sm:h-auto sm:w-[140px] flex-shrink-0 border-b-[5px] sm:border-b-0 sm:border-r-[5px] border-[#FCC516]">
        <Image src={data.imagen} alt={data.imagenAlt} fill sizes="(max-width: 640px) 100vw, 140px" className="object-cover" />
      </div>
      <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-4 p-5">
        <div className="flex-1 min-w-0">
          <p className="font-[family-name:var(--font-fredoka)] font-semibold text-[20px] leading-tight">{data.titulo}</p>
          <p className="text-[15px] font-bold mt-1 text-white/90">{data.texto}</p>
        </div>
        <Link
          href={data.href}
          className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-[12px] bg-[#FCC516] text-[#2B0E07] text-[15px] font-bold w-full sm:w-auto flex-shrink-0 hover:bg-[#ffd23d] transition-colors focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {data.boton}
        </Link>
      </div>
    </div>
  );
}
