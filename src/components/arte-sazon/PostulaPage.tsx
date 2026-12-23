'use client';

import Image from 'next/image';
import PageShell from '@/components/PageShell';
import PostulaForm from './PostulaForm';
import { artesazonFonts } from '@/lib/arte-sazon/fonts';
import { ARTESAZON_WHATSAPP_URL } from '@/lib/arte-sazon/config';

// Página /arteysazon/postula (referencias 02 y 03).

const IMG = '/images/arte-sazon';

const CANAL = [
  { img: 'pollo-a-la-brasa.jpg', alt: 'Pollo a la brasa con papas', title: 'Cocina Artesanal', text: 'Recetas caseras, explicadas con calma.' },
  { img: 'aji-de-gallina.jpg', alt: 'Ají de gallina', title: 'Cocina Latina', text: 'Platos de toda la región.' },
  { img: 'anticuchos.jpg', alt: 'Anticuchos a la parrilla', title: 'Chef Farándula', text: 'Cocina con invitados, anécdotas y risas.' },
  { img: 'picarones.jpg', alt: 'Picarones con miel', title: 'Pastelería Creativa', text: 'Postres que da pena comerse.' },
];

const BENEFICIOS = [
  { title: 'Presencia en televisión', text: 'Tus recetas llegan a hogares que hoy no te ven en redes.' },
  { title: 'Más suscriptores', text: 'Un QR en pantalla lleva al televidente directo a tu canal.' },
  { title: 'Tu nombre en pantalla', text: 'Tu nombre y tu usuario aparecen en cada emisión.' },
  { title: 'Horario fijo', text: 'Una cita semanal que tu público recuerda.' },
  { title: 'Más difusión', text: 'Compartimos tu perfil en las redes de Arte Sazón TV y de MIC.' },
  { title: 'Auspicios compartidos', text: 'Buscamos marcas juntos y participas en los ingresos de tus programas.' },
];

const REQUISITOS = [
  { b: 'Videos de cocina propios.', t: ' Tú los grabaste o tienes permiso para usarlos.' },
  { b: 'Formato horizontal (16:9),', t: ' de preferencia en Full HD (1920 × 1080).' },
  { b: 'Imagen nítida y audio claro,', t: ' sin marcas de agua de otras plataformas.' },
  { b: 'Música con derechos', t: ' o libre de regalías.' },
  { b: 'Contenido para toda la familia,', t: ' en español.' },
];

const PASOS = [
  { title: 'Postulas', text: 'Llenas el formulario y subes tus videos.' },
  { title: 'Evaluamos', text: 'El equipo de MIC revisa tu propuesta.' },
  { title: 'Coordinamos', text: 'Si eres seleccionado, elegimos videos y horario.' },
  { title: 'Sales al aire', text: 'Con tu autorización firmada, entras a la programación.' },
];

const h = 'font-[family-name:var(--font-fredoka)] font-semibold leading-[1.12] text-balance';
const h2 = `${h} text-[clamp(29px,4vw,44px)]`;
const h3 = `${h} text-[21px]`;
const btn =
  'inline-flex items-center justify-center min-h-[52px] px-7 py-3 rounded-[14px] text-[17px] font-bold border-2 border-transparent transition-colors focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#183595]';
const wrap = 'max-w-[1140px] mx-auto px-6';
const section = 'py-[54px] md:py-[76px]';

export default function PostulaPage() {
  return (
    <PageShell hideWhatsApp>
      <div
        className={`${artesazonFonts} font-[family-name:var(--font-nunito)] text-[17px] leading-[1.6] text-[#2B0E07] bg-[#FEF3DF] overflow-x-hidden`}
      >
        {/* 1. Portada */}
        <section className="bg-[#2B0E07] text-white grid md:grid-cols-2 md:min-h-[600px]">
          <div className="relative min-h-[260px] md:min-h-0 md:order-2 border-b-[8px] md:border-b-0 md:border-l-[10px] border-[#FCC516] shadow-[0_8px_0_#D90A10] md:shadow-[-10px_0_0_#D90A10]">
            <Image
              src={`${IMG}/lomo-saltado.jpg`}
              alt="Lomo saltado con arroz"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-[40%_center]"
            />
          </div>
          <div className="self-center px-6 pt-10 pb-10 md:py-14 md:pr-12 md:pl-[max(24px,calc((100vw-1092px)/2))]">
            <Image
              src={`${IMG}/logo-artesazon-tv.png`}
              alt="Arte Sazón TV"
              width={200}
              height={145}
              priority
              className="w-[150px] md:w-[200px] h-auto mb-[26px]"
            />
            <h1 className={`${h} text-[clamp(36px,4.6vw,58px)] mb-[18px]`}>
              ¡Tu cocina, en la TV de toda Latinoamérica!
            </h1>
            <p className="text-[19px] max-w-[44ch] mb-7">
              Buscamos chefs, cocineros y creadores que quieran llevar sus recetas a la televisión. Postular no cuesta
              nada.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#postula" className={`${btn} bg-[#FCC516] text-[#2B0E07] w-full sm:w-auto hover:bg-[#ffd23d]`}>
                Postular ahora
              </a>
              <a href="#beneficios" className={`${btn} border-white text-white w-full sm:w-auto hover:bg-white/10`}>
                Ver beneficios
              </a>
            </div>
          </div>
        </section>

        {/* 2. El canal */}
        <section className={section}>
          <div className={wrap}>
            <div className="grid md:grid-cols-2 gap-4 md:gap-12 md:items-end mb-9">
              <h2 className={h2}>Arte Sazón TV: aquí la cocina latina se vive en grande</h2>
              <p>
                Es el canal de cocina que MIC lleva a la televisión de Latinoamérica: recetas tradicionales, platos
                saludables, postres y conversación, paso a paso y con buen humor.
              </p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-[18px]">
              {CANAL.map(c => (
                <figure key={c.title} className="bg-white rounded-[18px] overflow-hidden">
                  <div className="relative h-[120px] md:h-[190px]">
                    <Image
                      src={`${IMG}/${c.img}`}
                      alt={c.alt}
                      fill
                      sizes="(max-width: 1024px) 50vw, 270px"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="px-[14px] pt-3 pb-4 md:px-[18px] md:pt-4 md:pb-5 text-[16px] leading-[1.45]">
                    <h3 className={`${h3} text-[18px] md:text-[21px] text-[#D90A10] mb-1`}>{c.title}</h3>
                    {c.text}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Beneficios */}
        <section id="beneficios" className={`${section} bg-[#D90A10] text-white scroll-mt-[72px]`}>
          <div className={wrap}>
            <h2 className={h2}>Lo que ganas al salir en el canal</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-[18px] mt-[34px]">
              {BENEFICIOS.map((b, i) => {
                const last = i === BENEFICIOS.length - 1;
                return (
                  <div
                    key={b.title}
                    className={`rounded-[18px] p-6 text-[#2B0E07] ${last ? 'bg-[#FCC516]' : 'bg-white'}`}
                  >
                    <h3 className={`${h3} mb-1.5 ${last ? 'text-[#2B0E07]' : 'text-[#D90A10]'}`}>{b.title}</h3>
                    {b.text}
                  </div>
                );
              })}
            </div>
            <p className={`${h} text-[22px] mt-7`}>Sin pagar nada y sin exclusividad: sigues publicando donde siempre.</p>
          </div>
        </section>

        {/* 4. Qué contenido buscamos */}
        <section className={section}>
          <div className={`${wrap} grid md:grid-cols-[5fr_7fr] gap-7 md:gap-14 items-center`}>
            <div className="relative h-[300px] md:h-[460px] rounded-[22px] overflow-hidden">
              <Image
                src={`${IMG}/ceviche.jpg`}
                alt="Ceviche en plato de piedra"
                fill
                sizes="(max-width: 768px) 100vw, 450px"
                className="object-cover"
              />
            </div>
            <div>
              <h2 className={h2}>Qué contenido buscamos</h2>
              <ul className="mt-[22px]">
                {REQUISITOS.map(r => (
                  <li key={r.b} className="border-l-[5px] border-[#D90A10] py-0.5 pl-4 mb-4">
                    <b>{r.b}</b>
                    {r.t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 5. Cómo funciona */}
        <section className={`${section} bg-[#FCC516]`}>
          <div className={wrap}>
            <h2 className={h2}>Cómo funciona</h2>
            <ol className="grid md:grid-cols-2 lg:grid-cols-4 gap-[18px] mt-8">
              {PASOS.map((p, i) => (
                <li key={p.title} className="bg-[#FEF3DF] rounded-[18px] p-[22px] leading-[1.45]">
                  <span
                    aria-hidden="true"
                    className={`${h} grid place-items-center w-[42px] h-[42px] rounded-full bg-[#D90A10] text-white text-[20px] mb-3`}
                  >
                    {i + 1}
                  </span>
                  <h3 className={h3}>
                    <span className="sr-only">Paso {i + 1}: </span>
                    {p.title}
                  </h3>
                  {p.text}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. Postula aquí */}
        <section id="postula" className={`${section} relative bg-[#2B0E07] scroll-mt-[72px]`}>
          <Image
            src={`${IMG}/mesa-latina.jpg`}
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className={`${wrap} relative`}>
            <div className="bg-[#FEF3DF] rounded-[26px] max-w-[860px] mx-auto px-5 py-7 md:p-[46px] border-[5px] border-[#FCC516]">
              <h2 className={h2}>Postula aquí</h2>
              <p className="mt-2">
                Todos los campos son obligatorios. En redes sociales basta con una, y el enlace es opcional.
              </p>
              <PostulaForm />
            </div>
          </div>
        </section>

        {/* 7. Dudas */}
        <section className={`${section} bg-[#2B0E07] text-white text-center`}>
          <div className={wrap}>
            <h2 className={h2}>¿Tienes dudas antes de postular?</h2>
            <p className="mx-auto mt-3 mb-[26px] max-w-[52ch]">
              Escríbenos y te ayudamos. Para que evaluemos tu contenido, completa el formulario.
            </p>
            <a
              href={ARTESAZON_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`${btn} bg-[#FCC516] text-[#2B0E07] hover:bg-[#ffd23d]`}
            >
              Consultar por WhatsApp
            </a>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
