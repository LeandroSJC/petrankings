import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ShieldCheck,
  Search,
  Scale,
  Calculator,
  ArrowRight,
  Clock,
  Database,
  Award,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { getAllGuides, getFeaturedGuide } from '@/lib/content/guides';
import HomeGuidesSection from '@/components/HomeGuidesSection';
import FaqAccordion from '@/components/FaqAccordion';
import { SITE_URL } from '@/lib/utils';

export const metadata: Metadata = {
  title: {
    absolute: 'PetRankings — Observatório Independente de Nutrição Pet no Brasil',
  },
  description:
    'Estudos técnicos comparativos, duelos de marcas, análises bromatológicas em Matéria Seca (MS) e catálogo de fichas técnicas oficiais de alimentos para cães e gatos.',
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  openGraph: {
    url: `${SITE_URL}/`,
    title: 'PetRankings — Observatório Independente de Nutrição Pet no Brasil',
    description:
      'Compare a qualidade real da ração do seu pet com análises em Matéria Seca (MS) baseadas nos sites oficiais dos fabricantes e normas da ABINPET.',
  },
};

export const revalidate = 60;

export default async function HomePage() {
  // Estatísticas agregadas ao vivo do banco de dados oficial
  let totalProducts = 0;
  let naturalAntioxidantsCount = 0;
  let nonGmoCount = 0;
  let coadjuvantesCount = 0;

  try {
    const counts = await Promise.all([
      prisma.product.count({ where: { isPublished: true } }),
      prisma.product.count({ where: { isPublished: true, antioxidantType: 'NATURAL' } }),
      prisma.product.count({ where: { isPublished: true, containsGmo: false } }),
      prisma.product.count({ where: { isPublished: true, legalCategory: 'ALIMENTO_COADJUVANTE' } }),
    ]);
    totalProducts = counts[0];
    naturalAntioxidantsCount = counts[1];
    nonGmoCount = counts[2];
    coadjuvantesCount = counts[3];
  } catch (error) {
    console.error('Erro ao buscar contagens para a home:', error);
  }

  const allGuides = getAllGuides();
  const featuredGuide = getFeaturedGuide();

  // FAQ Institucional e Metodológica
  const faqs = [
    {
      q: 'Como funciona a Avaliação Nutricional do PetRankings?',
      a: 'É uma metodologia técnica e determinística que avalia as informações nutricionais declaradas nas fichas e páginas oficiais dos fabricantes sob 4 pilares: adequação nutricional e controle de cinzas em Matéria Seca (MS), balanço mineral Cálcio:Fósforo (Ca:P), nobreza dos primeiros ingredientes (com combate a fracionamento de grãos) e transparência em conservantes 100% naturais, ausência de transgênicos e aditivos funcionais.',
    },
    {
      q: 'Por que os cálculos são feitos na Matéria Seca (MS) e não na Matéria Natural (MN)?',
      a: 'A umidade dilui as porcentagens dos nutrientes informadas nas embalagens e nas páginas dos produtos. Ao converter os níveis de garantia para Matéria Seca (eliminando a água), é possível confrontar cientificamente os teores reais com as tabelas de exigências mínimas da 11ª Edição do Manual Pet Food Brasil (ABINPET).',
    },
    {
      q: 'Como são tratados os alimentos coadjuvantes (prescrição veterinária)?',
      a: 'Alimentos com indicação terapêutica (como dietas renais, urinárias, gastrointestinais e de obesidade) possuem formulações intencionalmente modificadas para fins clínicos e NUNCA competem com alimentos de manutenção sadia. Eles possuem catálogo isolado sem ranking comparativo.',
    },
    {
      q: 'O portal realiza testes em laboratório ou exige envio de embalagens físicas?',
      a: 'Não. O portal realiza estritamente o confronto técnico e documental das garantias e composições declaradas publicamente pelos próprios fabricantes nos sites oficiais de suas marcas. Cada produto catalogado possui registro de custódia documental com a URL da página oficial do fabricante e o comprovante da ficha técnica oficial arquivado, com pleno amparo nos Arts. 30 e 31 do Código de Defesa do Consumidor e parâmetros científicos da ABINPET/MAPA.',
    },
    {
      q: 'Como fabricantes podem retificar ou atualizar dados cadastrados?',
      a: 'Fabricantes possuem canal institucional prioritário (Right of Reply) com prazo de atendimento de até 5 dias úteis para comunicação de novos links de produtos, atualização de composições declaradas ou notificação de reformulação de fórmulas.',
    },
  ];

  // Schema.org estruturado para Home Page (WebSite + FAQPage)
  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'PetRankings',
        url: SITE_URL,
        description: 'Observatório Independente de Nutrição Pet no Brasil.',
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/catalogo?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <div style={{ backgroundColor: '#ffffff' }}>
      {/* 1. HERO EDITORIAL COM BUSCA DIRETA & ATALHOS ACIMA DA DOBRA */}
      <section className="home-hero">
        <div className="container">
          <div className="home-hero-inner">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 11px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--brand-forest-50)',
                border: '1px solid var(--brand-forest-200)',
                color: 'var(--brand-forest-700)',
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginBottom: '12px',
              }}
            >
              <ShieldCheck size={14} aria-hidden="true" color="var(--brand-forest-700)" />
              <span>Observatório Independente de Nutrição Pet</span>
            </div>

            <h1
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1.65rem, 3.4vw, 2.55rem)',
                fontWeight: 800,
                color: 'var(--brand-forest-900)',
                lineHeight: 1.16,
                letterSpacing: '-0.025em',
                marginBottom: '10px',
              }}
            >
              O que realmente está dentro do pacote de ração do seu pet?
            </h1>

            <p
              style={{
                fontSize: 'clamp(0.92rem, 1.5vw, 1.04rem)',
                color: 'var(--text-body)',
                lineHeight: 1.55,
                maxWidth: '680px',
                margin: '0 auto',
              }}
            >
              Análises de rótulos em Matéria Seca (MS), estudos comparativos e ferramentas técnicas baseadas nos sites oficiais dos fabricantes e no Manual ABINPET.
            </p>

            {/* Barra de Busca Direta Acima da Dobra */}
            <form action="/catalogo" method="get" role="search" className="home-hero-search-form">
              <Search size={18} color="var(--text-muted)" aria-hidden="true" style={{ flexShrink: 0 }} />
              <input
                type="search"
                name="busca"
                placeholder="Buscar ração ou marca..."
                aria-label="Pesquisar ração, marca ou ingrediente no catálogo"
                className="home-hero-search-input"
              />
              <button type="submit" className="home-hero-search-btn">
                <span>Consultar</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </form>

            {/* Atalhos Rápidos na Zona de Ação Imediata */}
            <div className="home-hero-quick-links">
              <Link href="/catalogo" className="home-hero-quick-pill">
                <Database size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                <span>Catálogo ({totalProducts})</span>
              </Link>
              <Link href="/comparar" className="home-hero-quick-pill">
                <Scale size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                <span>Comparar Rações</span>
              </Link>
              <Link href="/calculadora" className="home-hero-quick-pill">
                <Calculator size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                <span>Calculadora de Porção</span>
              </Link>
              <Link
                href="/guias/quantidade-de-racao-para-caes-calcular-dose-diaria-evitar-sobrepeso"
                className="home-hero-quick-pill"
              >
                <TrendingUp size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                <span>Guia de Quantidade Diária</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ESTUDO DE CAPA COMPACTO (HERO FEATURE STORY) */}
      <section
        id="destaque-da-semana"
        style={{ padding: '28px 0 20px 0', scrollMarginTop: 'calc(var(--header-height) + 12px)' }}
      >
        <div className="container">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Award size={16} color="var(--gold-700)" aria-hidden="true" />
              <h2
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  color: 'var(--brand-forest-900)',
                  margin: 0,
                }}
              >
                Destaque da semana
              </h2>
            </div>
            <a
              href="#estudos"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '0.84rem',
                fontWeight: 700,
                color: 'var(--brand-forest-700)',
                textDecoration: 'none',
                minHeight: '36px',
              }}
            >
              <span>Ver todos os estudos</span>
              <ChevronRight size={15} aria-hidden="true" />
            </a>
          </div>

          {featuredGuide && (
            <article className="home-featured-card featured-guide-card">
              <div className="home-featured-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featuredGuide.coverImageUrl}
                  alt={featuredGuide.title}
                  width={1200}
                  height={630}
                  fetchPriority="high"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: '12px',
                    left: '12px',
                    backgroundColor: 'rgba(13, 38, 29, 0.88)',
                    backdropFilter: 'blur(6px)',
                    color: '#ffffff',
                    padding: '3px 10px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.70rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                  }}
                >
                  {featuredGuide.cluster}
                </div>
              </div>

              <div className="home-featured-body">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.78rem',
                    color: 'var(--text-muted)',
                    marginBottom: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={13} aria-hidden="true" />
                    {featuredGuide.readingTimeMinutes} min
                  </span>
                  <span>•</span>
                  <span style={{ fontWeight: 600, color: 'var(--brand-forest-800)' }}>{featuredGuide.speciesTarget}</span>
                  <span>•</span>
                  <span>
                    {new Date(featuredGuide.publishedAt + 'T12:00:00Z').toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <h3
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: 'clamp(1.18rem, 2.2vw, 1.50rem)',
                    fontWeight: 800,
                    color: 'var(--brand-forest-900)',
                    lineHeight: 1.24,
                    marginBottom: '8px',
                  }}
                >
                  <Link href={`/guias/${featuredGuide.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {featuredGuide.title}
                  </Link>
                </h3>

                <p
                  style={{
                    fontSize: '0.90rem',
                    color: 'var(--text-body)',
                    lineHeight: 1.55,
                    marginBottom: '16px',
                  }}
                >
                  {featuredGuide.summary}
                </p>

                <div>
                  <Link
                    href={`/guias/${featuredGuide.slug}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: 'var(--brand-forest-700)',
                      color: '#ffffff',
                      padding: '11px 20px',
                      minHeight: '44px',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      textDecoration: 'none',
                      transition: 'var(--transition-fast)',
                    }}
                    className="guide-primary-btn"
                  >
                    <span>Ler estudo completo</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* 3. TRILHA DE ESTUDOS COM FILTROS DE ESPÉCIE & PAGINAÇÃO */}
      <HomeGuidesSection allGuides={allGuides} featuredSlug={featuredGuide?.slug} />

      {/* 4. OBSERVATÓRIO EM NÚMEROS (FAIXA EDITORIAL LIMPA — ANTI-SLOP) */}
      <section className="editorial-stats-band">
        <div className="container">
          <div style={{ maxWidth: '680px', marginBottom: '28px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                color: 'var(--brand-forest-300)',
                fontSize: '0.74rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '8px',
              }}
            >
              <TrendingUp size={15} aria-hidden="true" />
              <span>Retrato da Indústria</span>
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1.45rem, 3vw, 2.10rem)',
                fontWeight: 800,
                color: '#ffffff',
                marginBottom: '8px',
              }}
            >
              O mercado pet brasileiro em dados concretos
            </h2>
            <p style={{ fontSize: '0.94rem', color: 'rgba(248, 247, 243, 0.78)', lineHeight: 1.55, margin: 0 }}>
              Indicadores consolidados a partir das páginas oficiais dos fabricantes custodiadas no PetRankings e confrontadas com o Manual ABINPET e normas do MAPA.
            </p>
          </div>

          <div className="editorial-stats-grid">
            <div className="editorial-stat-cell">
              <span className="editorial-stat-number">{totalProducts}</span>
              <strong style={{ display: 'block', fontSize: '0.90rem', color: '#ffffff', marginBottom: '4px' }}>
                Alimentos avaliados
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'rgba(248, 247, 243, 0.70)', lineHeight: 1.45, display: 'block' }}>
                Fichas coletadas diretamente nos canais oficiais das marcas.
              </span>
            </div>

            <div className="editorial-stat-cell">
              <span className="editorial-stat-number">
                {totalProducts > 0 ? `${Math.round((naturalAntioxidantsCount / totalProducts) * 100)}%` : '0%'}
              </span>
              <strong style={{ display: 'block', fontSize: '0.90rem', color: '#ffffff', marginBottom: '4px' }}>
                Conservação natural
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'rgba(248, 247, 243, 0.70)', lineHeight: 1.45, display: 'block' }}>
                Fórmulas com tocoferóis e alecrim em vez de BHT/BHA.
              </span>
            </div>

            <div className="editorial-stat-cell">
              <span className="editorial-stat-number">
                {totalProducts > 0 ? `${Math.round((nonGmoCount / totalProducts) * 100)}%` : '0%'}
              </span>
              <strong style={{ display: 'block', fontSize: '0.90rem', color: '#ffffff', marginBottom: '4px' }}>
                Sem transgênicos
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'rgba(248, 247, 243, 0.70)', lineHeight: 1.45, display: 'block' }}>
                Livres de milho ou soja geneticamente modificados.
              </span>
            </div>

            <div className="editorial-stat-cell">
              <span className="editorial-stat-number">100%</span>
              <strong style={{ display: 'block', fontSize: '0.90rem', color: '#ffffff', marginBottom: '4px' }}>
                Base seca (MS)
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'rgba(248, 247, 243, 0.70)', lineHeight: 1.45, display: 'block' }}>
                Nutrientes recalculados sem a distorção da umidade.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BANNER / CHAMADA DE AÇÃO PARA O CATÁLOGO GERAL */}
      <section style={{ padding: '44px 0', backgroundColor: 'var(--bg-subtle)' }}>
        <div className="container">
          <div className="home-catalog-banner">
            <div style={{ maxWidth: '640px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  color: 'var(--brand-forest-700)',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  marginBottom: '8px',
                }}
              >
                <Database size={15} aria-hidden="true" />
                <span>Banco de Dados Completo</span>
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 'clamp(1.30rem, 2.4vw, 1.65rem)',
                  fontWeight: 800,
                  color: 'var(--brand-forest-900)',
                  lineHeight: 1.24,
                  marginBottom: '8px',
                }}
              >
                Consulte a ficha técnica completa das rações do mercado
              </h2>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-body)', lineHeight: 1.55, margin: 0 }}>
                Filtre por espécie, porte, fase de vida, proteína em Matéria Seca, conservantes naturais e compare até três marcas lado a lado.
              </p>
            </div>

            <div>
              <Link
                href="/catalogo"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: 'var(--brand-forest-700)',
                  color: '#ffffff',
                  padding: '13px 24px',
                  minHeight: '46px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
                className="guide-primary-btn"
              >
                <span>Explorar catálogo técnico</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. OS 4 PILARES DA METODOLOGIA (LISTA EDITORIAL NUMERADA — ANTI-SLOP) */}
      <section style={{ padding: '48px 0', borderTop: '1px solid var(--border-cream)', backgroundColor: '#ffffff' }}>
        <div className="container">
          <div style={{ maxWidth: '680px', marginBottom: '32px' }}>
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--brand-forest-700)',
                display: 'block',
                marginBottom: '8px',
              }}
            >
              Avaliação Baseada no Manual ABINPET
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1.40rem, 2.8vw, 1.90rem)',
                fontWeight: 800,
                color: 'var(--brand-forest-900)',
                marginBottom: '10px',
              }}
            >
              Os 4 pilares da avaliação nutricional PetRankings
            </h2>
            <p style={{ fontSize: '0.94rem', color: 'var(--text-body)', lineHeight: 1.55, margin: 0 }}>
              Nosso motor determinístico analisa cada produto sob quatro critérios objetivos, sem opiniões subjetivas ou influência comercial.
            </p>
          </div>

          <div className="editorial-pillars-grid">
            <div className="editorial-pillar-item">
              <span className="editorial-pillar-index">01 — NUTRIÇÃO REAL</span>
              <h3 style={{ fontSize: '1.10rem', fontWeight: 800, color: 'var(--brand-forest-900)', margin: '2px 0 4px 0' }}>
                Matéria Seca (MS)
              </h3>
              <p style={{ fontSize: '0.90rem', color: 'var(--text-body)', lineHeight: 1.55, margin: 0 }}>
                Neutralização da água para apurar teores reais de Proteína Bruta, Extrato Etéreo e controle de cinzas (Low Ash) segundo o Manual ABINPET.
              </p>
            </div>

            <div className="editorial-pillar-item">
              <span className="editorial-pillar-index">02 — EQUILÍBRIO MINERAL</span>
              <h3 style={{ fontSize: '1.10rem', fontWeight: 800, color: 'var(--brand-forest-900)', margin: '2px 0 4px 0' }}>
                Balanço Cálcio:Fósforo
              </h3>
              <p style={{ fontSize: '0.90rem', color: 'var(--text-body)', lineHeight: 1.55, margin: 0 }}>
                Verificação da proporção mineral (faixa ideal de 1,1:1 a 1,6:1 para adultos) para proteger a saúde óssea e o trato urinário sem sobrecarga renal.
              </p>
            </div>

            <div className="editorial-pillar-item">
              <span className="editorial-pillar-index">03 — COMPOSIÇÃO BÁSICA</span>
              <h3 style={{ fontSize: '1.10rem', fontWeight: 800, color: 'var(--brand-forest-900)', margin: '2px 0 4px 0' }}>
                Nobreza de Ingredientes
              </h3>
              <p style={{ fontSize: '0.90rem', color: 'var(--text-body)', lineHeight: 1.55, margin: 0 }}>
                Inspeção da ordem decrescente oficial (IN MAPA 22/2009), priorizando carnes nobres nos primeiros lugares com trava contra fracionamento de grãos.
              </p>
            </div>

            <div className="editorial-pillar-item">
              <span className="editorial-pillar-index">04 — TRANSPARÊNCIA</span>
              <h3 style={{ fontSize: '1.10rem', fontWeight: 800, color: 'var(--brand-forest-900)', margin: '2px 0 4px 0' }}>
                Conservantes e Aditivos
              </h3>
              <p style={{ fontSize: '0.90rem', color: 'var(--text-body)', lineHeight: 1.55, margin: 0 }}>
                Pontuação para antioxidantes 100% naturais (tocoferóis e alecrim sem BHA/BHT), fórmulas livres de transgênicos e garantia de Ômega-3 ou prebióticos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ INSTITUCIONAL */}
      <section className="deferred-section" style={{ padding: '48px 0', backgroundColor: 'var(--bg-subtle)' }}>
        <div className="container" style={{ maxWidth: '820px' }}>
          <div style={{ marginBottom: '28px' }}>
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--brand-forest-700)',
                display: 'block',
                marginBottom: '8px',
              }}
            >
              Dúvidas Técnicas & Metodologia
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1.35rem, 2.6vw, 1.80rem)',
                fontWeight: 800,
                color: 'var(--brand-forest-900)',
                marginBottom: '8px',
              }}
            >
              Perguntas frequentes sobre a avaliação técnica
            </h2>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', margin: 0 }}>
              Esclarecimentos sobre nossa metodologia documental, normas do MAPA e conformidade com o Código de Defesa do Consumidor.
            </p>
          </div>

          <FaqAccordion faqs={faqs} />
        </div>
      </section>
    </div>
  </>
);
}
