import Image from 'next/image';
import Link from 'next/link';

const SUPPORT_WHATSAPP = 'https://wa.me/51953730750';

const BASE_BUTTON =
  'inline-flex items-center gap-2 whitespace-nowrap rounded-full font-semibold text-white ring-1 ring-white/30 transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
const SUPPORT_BUTTON = `${BASE_BUTTON} bg-gradient-to-r from-[#d946ef] to-[#a21caf] shadow-[0_0_24px_rgba(217,70,239,0.55)]`;
const WHATSAPP_BUTTON = `${BASE_BUTTON} bg-[#25D366] shadow-[0_0_24px_rgba(37,211,102,0.45)]`;

function WhatsAppIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.43-9.43a9.4 9.4 0 0 1 9.42 9.44c0 5.2-4.23 9.43-9.43 9.43m8.02-17.46A11.3 11.3 0 0 0 12.05.72C5.8.72.7 5.8.7 12.06c0 2 .52 3.95 1.52 5.67L.6 23.6l6.02-1.58a11.3 11.3 0 0 0 5.42 1.38h.01c6.25 0 11.34-5.09 11.34-11.34 0-3.03-1.18-5.88-3.32-8.02" />
    </svg>
  );
}

function Buttons({ size }: { size: 'vw' | 'mobile' }) {
  const sizing = size === 'vw' ? 'px-[1.4vw] py-[0.6vw] text-[0.95vw]' : 'px-5 py-2.5 text-sm';
  const icon = size === 'vw' ? 'w-[1.1vw] h-[1.1vw]' : 'w-4 h-4';
  return (
    <>
      <Link href="/noc-services-y-soporte" className={`${SUPPORT_BUTTON} ${sizing}`}>
        Ir a Soporte Técnico
        <span aria-hidden="true">→</span>
      </Link>
      <a
        href={SUPPORT_WHATSAPP}
        target="_blank"
        rel="noopener noreferrer"
        className={`${WHATSAPP_BUTTON} ${sizing}`}
      >
        <WhatsAppIcon className={icon} />
        WhatsApp Soporte
      </a>
    </>
  );
}

export default function SupportBanner() {
  return (
    <section aria-label="Soporte técnico 24/7" className="bg-[#0a1133]">
      <div className="relative w-full aspect-[1902/582]">
        <Image
          src="/banner-soporte-tecnico-v2.webp"
          alt="Soporte técnico 24/7 de MIC"
          fill
          sizes="100vw"
          className="object-cover"
        />

        {/* Desktop/tablet: buttons overlaid under the "24/7" badge */}
        <div className="absolute hidden md:flex gap-[1vw] left-[70%] bottom-[3.5%] -translate-x-1/2">
          <Buttons size="vw" />
        </div>
      </div>

      {/* Mobile: the banner is too short to overlay, so the buttons sit below it */}
      <div className="flex flex-wrap justify-center gap-3 px-4 py-4 md:hidden">
        <Buttons size="mobile" />
      </div>
    </section>
  );
}
