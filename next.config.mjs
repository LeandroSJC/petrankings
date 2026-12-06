/** @type {import('next').NextConfig} */
const isProduction = process.env.NODE_ENV === 'production';

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://analytics.petrankings.com.br https://pagead2.googlesyndication.com https://www.googletagmanager.com https://*.adtrafficquality.google https://partner.googleadservices.com https://adservice.google.com https://tpc.googlesyndication.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' blob: data: https://lh3.googleusercontent.com https://images.unsplash.com https://*.unsplash.com https://*.premierpet.com.br https://*.royalcanin.com https://*.royalcanin.com.br https://*.hills.com.br https://*.hills.com https://res.cloudinary.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net",
  "font-src 'self' data: https://fonts.gstatic.com",
  "frame-src 'self' https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://www.google.com",
  "connect-src 'self' https://analytics.petrankings.com.br https://pagead2.googlesyndication.com https://*.adtrafficquality.google https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://stats.g.doubleclick.net",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Em desenvolvimento, upgrade-insecure-requests força HTTPS ao acessar via IP da rede local (celular), quebrando CSS/JS/imagens
  ...(isProduction ? ['upgrade-insecure-requests'] : []),
];

const securityHeaders = [
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on',
  },
  ...(isProduction
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]
    : []),
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin-allow-popups',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
  {
    key: 'Content-Security-Policy',
    value: cspDirectives.join('; '),
  },
  {
    key: 'Link',
    value: '</llms.txt>; rel="describedby"',
  },
];

const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false, // Remove o cabeçalho X-Powered-By para evitar fingerprinting de versão
  // Permite acesso via rede local (ex.: celular no mesmo Wi-Fi) em desenvolvimento sem bloqueio de assets/HMR
  allowedDevOrigins: ['192.168.0.*'],
  // Otimiza concorrência de compilação durante o build
  experimental: {
    cpus: 1,
  },
  // Impede que pastas de documentos e staging sejam empacotadas no bundle de produção
  outputFileTracingExcludes: {
    '*': [
      './public/uploads/**/*',
      './biblioteca_regulatoria/**/*',
      './produtos_cadastro/**/*',
    ],
  },
  images: {
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.premierpet.com.br',
      },
      {
        protocol: 'https',
        hostname: '*.royalcanin.com',
      },
      {
        protocol: 'https',
        hostname: '*.royalcanin.com.br',
      },
      {
        protocol: 'https',
        hostname: '*.hills.com.br',
      },
      {
        protocol: 'https',
        hostname: '*.hills.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
  async headers() {
    return [
      {
        // Impede terminantemente a indexação de arquivos HTML brutos de custódia pelo Google e outros buscadores
        source: '/uploads/:path*.html',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
      {
        // Aplica cabeçalhos de segurança a todas as rotas do site
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
