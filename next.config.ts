import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/servicios/fast',
        destination: '/noc-services-y-soporte',
        permanent: true,
      },
      {
        // QR del spot de TV de Arte Sazón. Temporal (307) a propósito:
        // así se puede cambiar el destino sin volver a editar el spot.
        source: '/qr/arte-sazon',
        destination: '/arteysazon/postula?utm_source=tv&utm_medium=qr&utm_campaign=convocatoria',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
