import React from 'react';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  ExternalLink,
  Leaf,
  PawPrint,
  FileText,
  Stethoscope,
  Globe,
  Store,
  FlaskConical,
  Sparkles,
  ChevronRight,
  Scale,
  Info,
  BookOpen,
  Clock,
  ArrowRight,
  ArrowLeftRight,
  ScanBarcode,
  Droplets,
  Bone,
  Flame,
  Beef,
  Droplet,
  Wheat,
  Layers,
  Shield,
} from 'lucide-react';
import TransgenicIcon from '@/components/TransgenicIcon';
import BackButton from '@/components/BackButton';
import prisma from '@/lib/prisma';
import { calcularNutrientesMS, calcularEnergiaMetabolizavel, getAbinpetStandard, calcularScoreAnaliseRotulo } from '@/lib/audit-engine';
import { ExtratoPilarItem } from '@/lib/audit-engine/types';
import { getFaixaVisual, formatarTermo } from '@/lib/formatters';
import { normalizeIngredientsList, SITE_URL } from '@/lib/utils';
import { findProductRedirect } from '@/lib/redirects';
import { getGuidesForProduct } from '@/lib/content/guides';
import { buildAmazonSearchUrl, AFFILIATE_DISCLOSURE_TEXT } from '@/lib/affiliates';

function getSafeUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

interface StatusBadgeInfo {
  status: 'ADEQUADO' | 'LIMITROFE' | 'ALERTA' | 'NAO_DECLARADO';
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

function getStatusBadge(
  status: 'ADEQUADO' | 'LIMITROFE' | 'ALERTA' | 'NAO_DECLARADO',
  label: string
): StatusBadgeInfo {
  if (status === 'NAO_DECLARADO') {
    return {
      status,
      label,
      color: '#64748b',
      bgColor: '#f8fafc',
      borderColor: '#cbd5e1',
    };
  }
  if (status === 'ADEQUADO') {
    return {
      status,
      label,
      color: '#065f46',
      bgColor: '#ecfdf5',
      borderColor: '#a7f3d0',
    };
  }
  if (status === 'LIMITROFE') {
    return {
      status,
      label,
      color: '#92400e',
      bgColor: '#fffbeb',
      borderColor: '#fde68a',
    };
  }
  return {
    status,
    label,
    color: '#991b1b',
    bgColor: '#fef2f2',
    borderColor: '#fecaca',
  };
}

function NutrientStatusChip({ badge }: { badge: StatusBadgeInfo }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '2px 7px',
        borderRadius: '4px',
        fontSize: '0.68rem',
        fontWeight: 700,
        color: badge.color,
        backgroundColor: badge.bgColor,
        border: `1px solid ${badge.borderColor}`,
        marginLeft: '6px',
        verticalAlign: 'middle',
        letterSpacing: '0.2px',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: '5px',
          height: '5px',
          borderRadius: '50%',
          backgroundColor: badge.color,
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
      {badge.label}
    </span>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    select: {
      commercialName: true,
      brand: true,
      editorialOpinion: true,
      frontLabelImageUrl: true,
      legalCategory: true,
      scoreTotal: true,
      moistureMaxPct: true,
      crudeProteinMinPct: true,
      antioxidantType: true,
    },
  });

  if (!product) {
    const redirectSlug = await findProductRedirect(slug);
    if (redirectSlug) {
      permanentRedirect(`/produto/${redirectSlug}`);
    }
    return { title: 'Produto Não Encontrado' };
  }

  const canonicalUrl = `${SITE_URL}/produto/${slug}`;
  const isCoadjuvante = product.legalCategory === 'ALIMENTO_COADJUVANTE';
  const isComplementarMeta = product.legalCategory === 'ALIMENTO_COMPLEMENTAR';
  const semNiveisMeta = isComplementarMeta && product.crudeProteinMinPct <= 0;
  const hasScore = !isCoadjuvante && !isComplementarMeta && typeof product.scoreTotal === 'number';
  const proteinMS =
    product.moistureMaxPct === 0
      ? product.crudeProteinMinPct
      : Number(
          ((product.crudeProteinMinPct / Math.max(1, 100 - product.moistureMaxPct)) * 100).toFixed(1)
        );
  const proteinLabel = proteinMS.toFixed(1).replace('.', ',');
  const antioxidantLabel =
    product.antioxidantType === 'NATURAL'
      ? 'antioxidantes naturais'
      : product.antioxidantType === 'MISTO'
        ? 'antioxidantes mistos'
        : 'antioxidantes sintéticos';

  const title = hasScore
    ? `${product.commercialName} é boa? Nota ${product.scoreTotal}/100 e análise em Matéria Seca`
    : semNiveisMeta
      ? `${product.commercialName}: ficha técnica, composição e análise de rótulo`
      : `${product.commercialName}: ficha técnica e análise nutricional em Matéria Seca`;

  const description = hasScore
    ? `Nota ${product.scoreTotal}/100 para ${product.commercialName}: ${proteinLabel}% de proteína em Matéria Seca (MS), ${antioxidantLabel} e análise completa dos ingredientes oficiais.`
    : product.editorialOpinion ||
      (semNiveisMeta
        ? `Ficha técnica de ${product.commercialName}: composição oficial declarada, enquadramento regulatório MAPA e análise de rótulo.`
        : `Ficha técnica de ${product.commercialName} (${isCoadjuvante ? 'alimento coadjuvante' : 'alimento complementar'}): ${proteinLabel}% de proteína em Matéria Seca (MS), ${antioxidantLabel} e composição oficial completa.`);

  const ogImages = product.frontLabelImageUrl
    ? [
        {
          url: product.frontLabelImageUrl.startsWith('http')
            ? product.frontLabelImageUrl
            : `${SITE_URL}${product.frontLabelImageUrl.startsWith('/') ? '' : '/'}${product.frontLabelImageUrl}`,
          alt: product.commercialName,
        },
      ]
    : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      url: canonicalUrl,
      type: 'website',
      title: `${title} | PetRankings`,
      description,
      images: ogImages,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      affiliateLinks: true,
    },
  });

  if (!product || !product.isPublished) {
    const redirectSlug = await findProductRedirect(slug);
    if (redirectSlug) {
      permanentRedirect(`/produto/${redirectSlug}`);
    }
    notFound();
  }

  const isCoadjuvante = product.legalCategory === 'ALIMENTO_COADJUVANTE';
  const isComplementar = product.legalCategory === 'ALIMENTO_COMPLEMENTAR';
  const semNiveisGarantia =
    isComplementar &&
    product.crudeProteinMinPct <= 0 &&
    product.etherExtractMinPct <= 0;

  // Conversão para Matéria Seca
  const isNativamenteMS = product.moistureMaxPct === 0 && !semNiveisGarantia;
  const ms = calcularNutrientesMS({
    umidadeMaxPct: product.moistureMaxPct,
    proteinaBrutaMinPct: product.crudeProteinMinPct,
    extratoEtereoMinPct: product.etherExtractMinPct,
    materiaFibrosaMaxPct: product.crudeFiberMaxPct,
    materiaMineralMaxPct: product.mineralMatterMaxPct,
    calcioMinPct: product.calciumMinPct,
    calcioMaxPct: product.calciumMaxPct,
    fosforoMinPct: product.phosphorusMinPct,
    sodioMinPct: product.sodiumMinPct,
    omega3MinPct: product.omega3MinPct,
  });

  const relacaoCaP = Number(
    (product.calciumMinPct / (product.phosphorusMinPct || 0.01)).toFixed(2)
  );

  // Parse dos ingredientes
  let parsedIngredients: string[] = [];
  try {
    parsedIngredients = Array.isArray(product.topIngredients)
      ? product.topIngredients
      : JSON.parse(product.topIngredients);
  } catch {
    parsedIngredients = product.topIngredients
      ? product.topIngredients.split(',').map((s) => s.trim())
      : [];
  }
  parsedIngredients = normalizeIngredientsList(parsedIngredients);

  // Parse do extrato da análise de rótulo
  let extratoItens: ExtratoPilarItem[] = [];
  if (product.scoreBreakdown) {
    if (Array.isArray(product.scoreBreakdown)) {
      extratoItens = product.scoreBreakdown as any;
    } else if (Array.isArray((product.scoreBreakdown as any).extratoPontos)) {
      extratoItens = (product.scoreBreakdown as any).extratoPontos;
    }
  }

  const isMastigavel =
    isComplementar &&
    /mastig|osso|vergalho|es[oô]fago|tend[aã]o|pele\s+de|orelha|traqueia|casco|bochecha|f[eê]mur|col[aá]geno|chews|palito|couro/i.test(
      `${product.commercialName} ${parsedIngredients.join(' ')}`
    );
  const isSnack = /cookie|biscuit|biscoito|snack|petisco|bites|chews|mastig/i.test(product.commercialName) || /cookie|biscuit|biscoito|snack|petisco|bites|chews|mastig/i.test(product.slug);
  const isWet = product.foodType === 'UMIDO';

  const initialTier = getFaixaVisual(product.classificationTier, isCoadjuvante, isComplementar);
  const displayScore = product.scoreTotal;
  const displayTier = initialTier;
  const isFilhote = product.lifeStage === 'CRESCIMENTO_INICIAL' || product.lifeStage === 'CRESCIMENTO_FINAL' || product.lifeStage === 'FILHOTE';

  const isLight = /light|baixas?\s+calorias|controle\s+de\s+peso|reduced\s+calorie|weight\s+care|peso\s+perfeito/i.test(
    product.commercialName + ' ' + product.slug
  );

  // Fallback de segurança: se o produto não possuir extrato cadastrado no banco, calcula em tempo de execução
  if (!isCoadjuvante && !isComplementar && product.scoreTotal !== null && (!extratoItens || extratoItens.length === 0)) {
    try {
      const freshAudit = calcularScoreAnaliseRotulo(
        product.species as any,
        (isFilhote ? 'CRESCIMENTO_INICIAL' : product.lifeStage) as any,
        {
          umidadeMaxPct: product.moistureMaxPct,
          proteinaBrutaMinPct: product.crudeProteinMinPct,
          extratoEtereoMinPct: product.etherExtractMinPct,
          materiaFibrosaMaxPct: product.crudeFiberMaxPct,
          materiaMineralMaxPct: product.mineralMatterMaxPct,
          calcioMinPct: product.calciumMinPct,
          calcioMaxPct: product.calciumMaxPct,
          fosforoMinPct: product.phosphorusMinPct,
          sodioMinPct: product.sodiumMinPct,
          omega3MinPct: product.omega3MinPct,
        },
        {
          topIngredientes: parsedIngredients,
          antioxidanteTipo: product.antioxidantType as any,
          omega3OuPrebioticosGarantidos: isWet
            ? !!(product.omega3MinPct && product.omega3MinPct >= 0.015)
            : !!(product.omega3MinPct && product.omega3MinPct >= 0.2),
          claimCarneTipo: (product.meatClaimType as any) || 'COM_CARNE',
          isLightOuControlePeso: isLight,
          nomeComercial: product.commercialName,
          containsGmo: product.containsGmo,
        },
        product.foodType as any
      );
      if (freshAudit && freshAudit.extratoPontos) {
        extratoItens = freshAudit.extratoPontos;
      }
    } catch {}
  }

  const abinpetPadrao = getAbinpetStandard(
    product.species as any,
    isFilhote ? 'CRESCIMENTO_INICIAL' : 'ADULTO',
    product.foodType as any,
    isLight
  );

  // Estimativa de Energia Metabolizável (NRC/ABINPET - Seção 3.2 do DRS 8.0)
  const em = calcularEnergiaMetabolizavel(
    product.species as any,
    product.moistureMaxPct,
    product.crudeProteinMinPct,
    product.etherExtractMinPct,
    product.crudeFiberMaxPct,
    product.mineralMatterMaxPct
  );

  const fibraMS = Number((product.crudeFiberMaxPct / ms.fatorMS).toFixed(2));
  const mineralMS = Number((product.mineralMatterMaxPct / ms.fatorMS).toFixed(2));

  // Cálculos semafóricos de conformidade bromatológica (ABINPET 11ª Edição / FEDIAF / NRC)
  const badgeUmidade: StatusBadgeInfo = isNativamenteMS
    ? getStatusBadge('ADEQUADO', 'Base Seca')
    : product.foodType === 'UMIDO'
    ? product.moistureMaxPct <= 88.0
      ? getStatusBadge('ADEQUADO', 'Padrão Úmido')
      : getStatusBadge('LIMITROFE', 'Alta Diluição')
    : product.moistureMaxPct <= 10.5
    ? getStatusBadge('ADEQUADO', 'Adequada')
    : product.moistureMaxPct <= 12.0
    ? getStatusBadge('LIMITROFE', 'Limítrofe')
    : getStatusBadge('ALERTA', 'Acima do Padrão');

  const pbMin = abinpetPadrao.proteinaBrutaMinMS;
  const pbMargem = abinpetPadrao.proteinaBrutaMargemSegurancaMS;
  const badgeProteina: StatusBadgeInfo =
    ms.proteinaBrutaPct < pbMin
      ? getStatusBadge('ALERTA', 'Abaixo do Piso')
      : ms.proteinaBrutaPct < pbMargem
      ? getStatusBadge('LIMITROFE', 'Próximo ao Piso')
      : getStatusBadge('ADEQUADO', 'Adequada');

  const eeMin = abinpetPadrao.extratoEtereoMinMS;
  const eeMargem = abinpetPadrao.extratoEtereoMargemSegurancaMS;
  const badgeGordura: StatusBadgeInfo =
    ms.extratoEtereoPct < eeMin
      ? getStatusBadge('ALERTA', 'Abaixo do Piso')
      : ms.extratoEtereoPct < eeMargem
      ? getStatusBadge('LIMITROFE', 'Próximo ao Piso')
      : getStatusBadge('ADEQUADO', 'Adequada');

  const badgeFibra: StatusBadgeInfo = isLight
    ? fibraMS <= 8.5
      ? getStatusBadge('ADEQUADO', 'Fibras p/ Saciedade')
      : getStatusBadge('LIMITROFE', 'Fibras Elevadas')
    : fibraMS <= 4.5
    ? getStatusBadge('ADEQUADO', 'Digestibilidade Ótima')
    : fibraMS <= 6.5
    ? getStatusBadge('LIMITROFE', 'Moderada')
    : getStatusBadge('ALERTA', 'Fibras Elevadas');

  const badgeMineral: StatusBadgeInfo =
    product.mineralMatterMaxPct <= 0
      ? getStatusBadge('NAO_DECLARADO', 'Não Declarado')
      : mineralMS <= abinpetPadrao.materiaMineralNobreLowAshMS
      ? getStatusBadge('ADEQUADO', 'Low Ash')
      : mineralMS <= abinpetPadrao.materiaMineralTetoSeguroMS
      ? getStatusBadge('LIMITROFE', 'Moderado')
      : getStatusBadge('ALERTA', 'Cinzas Elevadas');

  const caMinMS = ms.calcioMinPct;
  const caMaxMS = ms.calcioMaxPct || caMinMS;
  const caPiso = abinpetPadrao.calcioMinMS;
  const caTeto = abinpetPadrao.calcioMaxSeguroMS;
  const badgeCalcio: StatusBadgeInfo =
    caMinMS < caPiso
      ? getStatusBadge('ALERTA', 'Abaixo do Piso')
      : caMaxMS > caTeto
      ? getStatusBadge('ALERTA', 'Acima do Teto')
      : caMinMS <= caPiso * 1.15 || caMaxMS >= caTeto * 0.9
      ? getStatusBadge('LIMITROFE', 'Faixa Limítrofe')
      : getStatusBadge('ADEQUADO', 'Faixa Segura');

  const pMinMS = ms.fosforoMinPct;
  const pPiso = abinpetPadrao.fosforoMinMS;
  const pTeto = abinpetPadrao.fosforoMaxSeguroMS;
  const badgeFosforo: StatusBadgeInfo =
    pMinMS < pPiso
      ? getStatusBadge('ALERTA', 'Abaixo do Piso')
      : pMinMS > pTeto
      ? getStatusBadge('ALERTA', 'Acima do Teto')
      : pMinMS <= pPiso * 1.15 || pMinMS >= pTeto * 0.9
      ? getStatusBadge('LIMITROFE', 'Próximo ao Limite')
      : getStatusBadge('ADEQUADO', 'Piso Seguro');

  const capIdealMin = abinpetPadrao.relacaoCaPIdealMin;
  const capIdealMax = abinpetPadrao.relacaoCaPIdealMax;
  const capTolMin = abinpetPadrao.relacaoCaPToleranciaMin;
  const capTolMax = abinpetPadrao.relacaoCaPToleranciaMax;
  const badgeCaP: StatusBadgeInfo =
    relacaoCaP < capTolMin || relacaoCaP > capTolMax
      ? getStatusBadge('ALERTA', 'Desbalanceado')
      : relacaoCaP >= capIdealMin && relacaoCaP <= capIdealMax
      ? getStatusBadge('ADEQUADO', 'Proporção Ideal')
      : getStatusBadge('LIMITROFE', 'Aceitável');

  // Schema.org JSON-LD estruturado e em conformidade estrita com o Google Search Console
  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Início',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Catálogo Geral',
        item: `${SITE_URL}/catalogo`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.commercialName,
        item: `${SITE_URL}/produto/${product.slug}`,
      },
    ],
  };

  const productOrPageSchema =
    displayScore !== null
      ? {
          '@type': 'Product',
          '@id': `${SITE_URL}/produto/${product.slug}#product`,
          name: product.commercialName,
          brand: { '@type': 'Brand', name: product.brand },
          image: product.frontLabelImageUrl || undefined,
          description:
            product.editorialOpinion ||
            `Avaliação nutricional e conformidade documental de ${product.commercialName} segundo o Manual ABINPET 11ª Edição.`,
          review: {
            '@type': 'Review',
            reviewRating: {
              '@type': 'Rating',
              ratingValue: (displayScore / 20).toFixed(1),
              bestRating: '5',
              worstRating: '1',
            },
            author: {
              '@type': 'Organization',
              name: 'Equipe de Curadoria Técnica',
              url: SITE_URL,
            },
            publisher: {
              '@type': 'Organization',
              name: 'PetRankings',
              url: SITE_URL,
            },
            reviewBody:
              product.editorialOpinion ||
              `Dossiê técnico com cálculo de Matéria Seca (MS), equilíbrio Cálcio:Fósforo e análise de ingredientes de ${product.commercialName}.`,
          },
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: (displayScore / 20).toFixed(1),
            bestRating: '5',
            worstRating: '1',
            ratingCount: 1,
          },
        }
      : {
          '@type': 'ItemPage',
          '@id': `${SITE_URL}/produto/${product.slug}#webpage`,
          name: `Avaliação Técnica: ${product.commercialName}`,
          description:
            product.editorialOpinion ||
            `Ficha técnica oficial e custódia documental de alimento coadjuvante ${product.commercialName}.`,
          mainEntity: {
            '@type': 'Thing',
            name: product.commercialName,
            description: product.editorialOpinion || undefined,
            image: product.frontLabelImageUrl || undefined,
          },
        };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [breadcrumbSchema, productOrPageSchema],
  };

  const productGuides = getGuidesForProduct(product.slug, product.species, 2);
  const validAffiliateLinks = (product.affiliateLinks || [])
    .map((link) => ({
      ...link,
      safeTargetUrl: getSafeUrl(link.affiliateUrl || link.productUrl),
    }))
    .filter((link): link is typeof link & { safeTargetUrl: string } => Boolean(link.safeTargetUrl));
  const hasManualAmazonLink = validAffiliateLinks.some(
    (link) =>
      link.store.toLowerCase().includes('amazon') ||
      link.safeTargetUrl.toLowerCase().includes('amazon.')
  );
  const showAmazonFallback = !hasManualAmazonLink;
  const amazonFallbackUrl = buildAmazonSearchUrl(product.commercialName, product.brand);
  const studiesSectionNumber = 6;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div style={{ backgroundColor: 'var(--bg-subtle)', minHeight: '100vh', paddingBottom: '60px' }}>
        {/* Barra Superior de Breadcrumbs */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderBottom: '1px solid var(--border-cream)',
            padding: '10px 0',
          }}
        >
          <div className="container">
            <nav aria-label="Navegação estrutural" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
              <Link href="/" style={{ color: 'var(--text-body)', textDecoration: 'none' }}>
                Início
              </Link>
              <ChevronRight size={13} color="var(--text-subtle)" aria-hidden="true" />
              <Link href="/catalogo" style={{ color: 'var(--text-body)', textDecoration: 'none' }}>
                Catálogo Geral
              </Link>
              <ChevronRight size={13} color="var(--text-subtle)" aria-hidden="true" />
              <span style={{ color: 'var(--brand-forest-700)', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '420px' }}>
                {product.commercialName}
              </span>
            </nav>
          </div>
        </div>

        <div className="container" style={{ paddingTop: '18px' }}>
          {/* Breadcrumb / Botão de retorno */}
          <div style={{ marginBottom: '12px' }}>
            <BackButton label="Voltar ao Catálogo Geral" />
          </div>

          {/* CABEÇALHO DA AVALIAÇÃO TÉCNICA */}
          <div className="dossier-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '18px',
              }}
            >
              <div style={{ display: 'flex', gap: '16px', flex: 1, minWidth: 'min(100%, 260px)', flexWrap: 'wrap' }}>
                {product.frontLabelImageUrl && (
                  <div
                    style={{
                      position: 'relative',
                      width: '125px',
                      height: '160px',
                      flexShrink: 0,
                      backgroundColor: 'var(--bg-cream-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-cream)',
                      overflow: 'hidden',
                    }}
                  >
                    <Image
                      src={product.frontLabelImageUrl}
                      alt={`Packshot oficial de ${product.commercialName}`}
                      fill
                      sizes="125px"
                      priority
                      style={{ objectFit: 'contain', padding: '6px' }}
                    />
                  </div>
                )}
                <div style={{ flex: 1, minWidth: '240px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    <span className={displayTier.badgeClass}>
                      {isComplementar ? <Sparkles size={13} /> : isCoadjuvante ? <Stethoscope size={13} /> : <ShieldCheck size={13} />}
                      {displayTier.label}
                    </span>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        backgroundColor: 'var(--bg-cream-subtle)',
                        color: 'var(--text-muted)',
                        padding: '3px 8px',
                        borderRadius: 'var(--radius-xs)',
                        border: '1px solid var(--border-cream-light)',
                      }}
                    >
                      Espécie: {formatarTermo(product.species)} • Fase: {formatarTermo(product.lifeStage)}{product.breedSize && ` • ${formatarTermo(product.breedSize)}`} • Formato: {isSnack ? 'Biscoito / Snack' : formatarTermo(product.foodType)}
                    </span>
                  </div>

                  <h1
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: 'clamp(1.25rem, 1.8vw, 1.55rem)',
                      fontWeight: 800,
                      color: 'var(--brand-forest-900)',
                      lineHeight: 1.25,
                      letterSpacing: '-0.3px',
                      marginBottom: '8px',
                    }}
                  >
                    {product.commercialName}
                  </h1>

                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.45, marginBottom: '12px' }}>
                    <span>Marca:</span> <strong style={{ color: 'var(--text-main)' }}>{product.brand}</strong>{product.manufacturerLegalName ? ` • ${product.manufacturerLegalName}` : ''}
                  </div>

                  {product.editorialOpinion && (
                    <p
                      style={{
                        fontSize: '0.84rem',
                        color: 'var(--text-body)',
                        fontStyle: 'italic',
                        lineHeight: 1.55,
                        textAlign: 'left',
                        borderLeft: '3px solid var(--gold-500)',
                        backgroundColor: 'var(--bg-cream-subtle)',
                        padding: '8px 12px',
                        borderRadius: '0 var(--radius-xs) var(--radius-xs) 0',
                        marginBottom: '12px',
                      }}
                    >
                      "{product.editorialOpinion}"
                    </p>
                  )}

                  <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <Link
                      href={`/comparar?p1=${product.slug}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        minHeight: '40px',
                        borderRadius: 'var(--radius-full)',
                        backgroundColor: '#ffffff',
                        border: '1px solid var(--border-cream-dark)',
                        color: 'var(--brand-forest-900)',
                        fontSize: '0.80rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                        boxShadow: 'var(--shadow-xs)',
                      }}
                    >
                      <Scale size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                      <span>{isSnack || isComplementar ? 'Comparar com Outro Alimento' : 'Comparar com Outra Ração'}</span>
                    </Link>

                    {product.affiliateLinks && product.affiliateLinks.length > 0 && (
                      <a
                        href="#onde-comprar"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 14px',
                          minHeight: '40px',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: 'var(--brand-forest-50)',
                          border: '1px solid var(--brand-forest-200)',
                          color: 'var(--brand-forest-800)',
                          fontSize: '0.80rem',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        <Store size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                        <span>Disponível em {product.affiliateLinks.length} {product.affiliateLinks.length === 1 ? 'loja' : 'lojas'} • Ver Ofertas</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Score Grande Analisado / Status */}
              {!isCoadjuvante && !isComplementar && displayScore !== null ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px 22px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: displayTier.bgColor,
                    border: `2px solid ${displayTier.borderColor}`,
                    textAlign: 'center',
                    minWidth: '150px',
                  }}
                >
                  <span style={{ fontSize: '0.70rem', fontWeight: 800, textTransform: 'uppercase', color: displayTier.color, letterSpacing: '0.5px' }}>
                    Índice de Conformidade
                  </span>
                  <span style={{ fontFamily: 'var(--font-heading)', fontSize: '2.4rem', fontWeight: 900, color: displayTier.color, lineHeight: 1, margin: '2px 0', fontVariantNumeric: 'tabular-nums' }}>
                    {displayScore}
                  </span>
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: displayTier.color }}>
                    de 100 pontos
                  </span>
                </div>
              ) : isComplementar ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px 20px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: '#fdf4ff',
                    border: '1.5px solid #f5d0fe',
                    textAlign: 'center',
                    minWidth: '150px',
                  }}
                >
                  <Sparkles size={24} color="#a21caf" style={{ marginBottom: '4px' }} />
                  <span style={{ fontSize: '0.80rem', fontWeight: 800, color: '#701a75' }}>
                    Alimento Complementar
                  </span>
                  <span style={{ fontSize: '0.72rem', color: '#86198f', marginTop: '2px' }}>
                    Uso Combinado (MAPA)
                  </span>
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px 20px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: '#eef2ff',
                    border: '1.5px solid #818cf8',
                    textAlign: 'center',
                    minWidth: '150px',
                  }}
                >
                  <Stethoscope size={24} color="#4338ca" style={{ marginBottom: '4px' }} />
                  <span style={{ fontSize: '0.80rem', fontWeight: 800, color: '#3730a3' }}>
                    Finalidade Clínica
                  </span>
                  <span style={{ fontSize: '0.72rem', color: '#4f46e5', marginTop: '2px' }}>
                    {product.coadjuvanteCondition}
                  </span>
                </div>
              )}
            </div>

            {/* BOTÃO VISÍVEL NOVO LOTE / RETIFICAÇÃO */}
            <div
              style={{
                marginTop: '18px',
                paddingTop: '14px',
                borderTop: '1px solid var(--border-cream-light)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ fontSize: '0.80rem', color: 'var(--text-muted)' }}>
                Fonte Documental: <strong>Website Oficial da Marca</strong>
              </div>

              <Link
                href={`/fabricante?produto=${product.slug}`}
                rel="nofollow"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--gold-50)',
                  border: '1.5px solid var(--gold-500)',
                  color: 'var(--gold-800)',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                <Building2 size={14} />
                <span>Fabricante: Solicite Atualização de Dados Oficiais</span>
              </Link>
            </div>
          </div>

          {/* GRID DE DUAS COLUNAS: CUSTÓDIA DOCUMENTAL E EXTRATO DA ANÁLISE */}
          <div className="dossier-two-col">
            {/* PAINEL DE CUSTÓDIA DIGITAL E EVIDÊNCIA DO FABRICANTE */}
            <section className="custodia-panel">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ScanBarcode size={20} color="var(--brand-forest-700)" />
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 800, color: 'var(--brand-forest-900)' }}>
                  1. Custódia documental e evidência oficial
                </h2>
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Especificações extraídas do website oficial do fabricante, com amparo probatório nos Arts. 30 e 31 do CDC.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.82rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Fonte Oficial:</span>
                  {getSafeUrl(product.sourceUrl) ? (
                    <a
                      href={getSafeUrl(product.sourceUrl)!}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      style={{ color: 'var(--brand-forest-700)', fontWeight: 700, textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <span>Website da Marca</span>
                      <ExternalLink size={12} />
                    </a>
                  ) : (
                    <strong style={{ color: 'var(--text-main)' }}>Website do Fabricante</strong>
                  )}
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Data da Coleta:</span>
                  <strong style={{ color: 'var(--text-main)' }}>
                    {new Date(product.labelCollectionDate).toLocaleDateString('pt-BR')}
                  </strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Marca:</span>
                  <strong style={{ color: 'var(--text-main)' }}>{product.brand}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block' }}>Curadoria Responsável:</span>
                  <strong style={{ color: 'var(--text-main)' }}>{product.curatorResponsible || 'Curadoria Oficial'}</strong>
                </div>
              </div>
            </section>

            {/* EXTRATO DA ANÁLISE DE RÓTULO DOS 4 PILARES */}
            <section
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-cream)',
                padding: '24px',
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <PawPrint size={20} color="var(--brand-forest-700)" fill="currentColor" strokeWidth={1.5} />
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 800, color: 'var(--brand-forest-900)' }}>
                  2. Extrato da avaliação nutricional (0 a 100)
                </h2>
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
                Demonstrativo pilar a pilar da pontuação obtida segundo o algoritmo determinístico.
              </p>

              {extratoItens.length > 0 && !isComplementar && !isCoadjuvante ? (
                <div>
                  {extratoItens.map((item, idx) => (
                    <div key={idx} className="extrato-item">
                      <div className="extrato-item-header">
                        <span>Pilar: {item.pilar}</span>
                        <span className="extrato-item-points">
                          {item.pontos_obtidos} / {item.pontos_max} pts
                        </span>
                      </div>
                      <p className="extrato-item-just">{item.justificativa}</p>
                    </div>
                  ))}
                </div>
              ) : isComplementar ? (
                <div style={{ fontSize: '0.85rem', color: '#701a75', backgroundColor: '#fdf4ff', padding: '18px', borderRadius: 'var(--radius-sm)', borderLeft: '4px solid #c026d3', lineHeight: 1.6 }}>
                  <strong style={{ display: 'block', fontSize: '0.92rem', marginBottom: '6px' }}>
                    {isSnack
                      ? 'Alimento Específico / Complementar (Cookie / Petisco):'
                      : isWet
                      ? 'Alimento Úmido Complementar (Sachê / Topper de Hidratação):'
                      : 'Alimento Específico / Complementar:'}
                  </strong>
                  {isSnack ? (
                    <>
                      Este produto é classificado pelo MAPA (IN nº 30/2009 e Decreto nº 12.031/2024) como <em>alimento específico / complementar para agrado, recompensa e treino</em>. Formulado sem premix vitamínico-mineral completo de uso exclusivo, deve ser oferecido de forma moderada associado à ração diária completa e balanceada. Em consonância com as normas zootécnicas oficiais, <strong>não possui pontuação comparativa de ração completa diária</strong>.
                    </>
                  ) : isWet ? (
                    <>
                      Este produto é classificado pelo MAPA (IN nº 30/2009 e Decreto nº 12.031/2024) como <em>alimento complementar para hidratação e enriquecimento sensorial</em>, formulado sem suplementação mineral completa para uso exclusivo. Deve ser oferecido em combinação com o alimento diário balanceado do pet. Em consonância com a regulação zootécnica oficial, <strong>não possui nota comparativa de ração completa diária</strong>.
                    </>
                  ) : (
                    <>
                      Este produto é classificado pelo MAPA (IN nº 30/2009 e Decreto nº 12.031/2024) como <em>alimento complementar</em>, formulado sem suplementação vitamínico-mineral completa de uso exclusivo, devendo ser oferecido associado a um alimento completo e balanceado. Em consonância com a regulação zootécnica oficial, <strong>não possui nota comparativa de ração completa diária</strong>.
                    </>
                  )}
                </div>
              ) : (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '20px 0' }}>
                  Alimento coadjuvante sem pontuação comparativa de ranking.
                </div>
              )}
            </section>
          </div>

          {/* TABELA BROMATOLÓGICA: MATÉRIA NATURAL (MN) vs MATÉRIA SECA (MS) */}
          <section className="dossier-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <FlaskConical size={20} color="var(--brand-forest-700)" />
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: 'var(--brand-forest-900)' }}>
                3. Níveis de garantia: Matéria Natural (MN) vs. Matéria Seca (MS)
              </h2>
            </div>
            {semNiveisGarantia ? (
              <div
                style={{
                  padding: '18px 20px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--brand-forest-50)',
                  border: '1px solid var(--border-cream)',
                  fontSize: '0.88rem',
                  lineHeight: 1.65,
                  color: 'var(--brand-forest-900)',
                }}
              >
                {isMastigavel ? (
                  <>
                    <strong>Produto Mastigável — Dispensa Legal de Níveis de Garantia (IN MAPA nº 30/2009 e Portaria SDA/MAPA nº 871/2023):</strong>
                    <span style={{ display: 'block', marginTop: '6px', color: 'var(--text-body)' }}>
                      Conforme a Instrução Normativa MAPA nº 30/2009, produtos mastigáveis de origem animal destinam-se exclusivamente à diversão, ao enriquecimento ambiental e ao agrado, possuindo valor nutricional desprezível — razão pela qual a legislação brasileira dispensa a tabela de níveis de garantia na rotulagem. O controle sanitário e a rastreabilidade de subprodutos animais seguem a Portaria SDA/MAPA nº 871/2023. Este produto não substitui o alimento completo e deve ser oferecido sempre sob supervisão.
                    </span>
                  </>
                ) : (
                  <>
                    <strong>Alimento Específico / Complementar — Níveis de Garantia Não Publicados na Página Oficial:</strong>
                    <span style={{ display: 'block', marginTop: '6px', color: 'var(--text-body)' }}>
                      A página oficial deste alimento específico/complementar não divulga a tabela numérica de níveis de garantia. Em respeito ao princípio de fidelidade documental do PetRankings, nenhum valor nutricional é estimado ou preenchido artificialmente. Consulte o verso da embalagem física e ofereça sempre com moderação, sem substituir a alimentação completa diária.
                    </span>
                  </>
                )}
              </div>
            ) : (
              <>
            {isNativamenteMS ? (
              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--brand-forest-50)',
                  border: '1px solid var(--border-cream)',
                  marginBottom: '20px',
                  fontSize: '0.84rem',
                  lineHeight: 1.6,
                  color: 'var(--brand-forest-900)',
                }}
              >
                <strong>Garantia Oficial Declarada Nativamente em Matéria Seca (MS):</strong>
                <span style={{ display: 'block', marginTop: '4px', color: 'var(--text-muted)' }}>
                  Este fabricante divulga seus níveis de garantia oficialmente em Matéria Seca (MS) em sua documentação pública técnica, sem declarar o teor de umidade da Matéria Natural (MN). Em conformidade com o princípio de fidelidade estrita à rotulagem oficial e para preservar a exatidão bromatológica sem estimativas artificiais, os valores são apresentados em Matéria Seca para confronto direto com os limites oficiais da 11ª Edição do Manual ABINPET e FEDIAF.
                </span>
              </div>
            ) : (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                {product.foodType === 'UMIDO'
                  ? `A conversão para Matéria Seca desconsidera a elevada umidade do produto (${product.moistureMaxPct.toFixed(1)}%). Para alimentos úmidos, a conformidade de minerais e segurança de cálcio é aferida consoante as diretrizes internacionais da FEDIAF/NRC e o Manual ABINPET 11ª Edição.`
                  : `A conversão para Matéria Seca desconsidera a umidade do produto (${product.moistureMaxPct.toFixed(1)}%), permitindo comparar a densidade real dos nutrientes contra os limites oficiais da 11ª Edição do Manual ABINPET.`}
              </p>
            )}

            <div className="table-responsive-wrapper" style={{ marginTop: 0, marginBottom: 0 }}>
              <div className="table-scroll-hint-badge" aria-hidden="true">
                <ArrowLeftRight size={12} />
                <span>Deslize para ver Matéria Seca (MS) e referência ABINPET</span>
              </div>
              <div className="table-nutri-wrapper">
                <table className="table-nutri">
                <thead>
                  <tr>
                    <th>Nutriente / Parâmetro</th>
                    <th>{isNativamenteMS ? 'Garantia Declarada (Matéria Natural)' : 'Garantia Declarada (Matéria Natural)'}</th>
                    <th>{isNativamenteMS ? 'Garantia Oficial em Matéria Seca (MS)' : 'Calculado em Matéria Seca (MS)'}</th>
                    <th>Parâmetro de Referência {product.foodType === 'UMIDO' ? 'ABINPET / FEDIAF' : 'ABINPET 11ª Ed.'}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Droplets size={14} color="#0284c7" aria-hidden="true" />
                        <strong>Umidade (Máx.)</strong>
                      </span>
                    </td>
                    <td>
                      {isNativamenteMS ? (
                        'Não declarada na página oficial'
                      ) : (
                        <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                          <span>{product.moistureMaxPct.toFixed(1)}%</span>
                          <NutrientStatusChip badge={badgeUmidade} />
                        </div>
                      )}
                    </td>
                    <td>{isNativamenteMS ? 'Base Seca (100% MS)' : '0.0% (Base Seca)'}</td>
                    <td>{product.foodType === 'UMIDO' ? 'Padrão sachê/lata úmido: 80-88%' : 'Padrão industrial: até 10-12%'}</td>
                  </tr>
                  <tr>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Beef size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                        <strong>Proteína Bruta (Mín.)</strong>
                      </span>
                    </td>
                    <td>{isNativamenteMS ? '— (Declarado em MS)' : `${product.crudeProteinMinPct.toFixed(1)}%`}</td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                        <strong style={{ color: badgeProteina.color }}>{ms.proteinaBrutaPct.toFixed(2)}%</strong>
                        <NutrientStatusChip badge={badgeProteina} />
                      </div>
                    </td>
                    <td>Piso ABINPET: {abinpetPadrao.proteinaBrutaMinMS.toFixed(1)}% MS ({isFilhote ? 'Crescimento / Filhotes' : 'Manutenção'})</td>
                  </tr>
                  <tr>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Droplet size={14} color="#d97706" aria-hidden="true" />
                        <strong>Extrato Etéreo / Gordura (Mín.)</strong>
                      </span>
                    </td>
                    <td>{isNativamenteMS ? '— (Declarado em MS)' : `${product.etherExtractMinPct.toFixed(1)}%`}</td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                        <strong style={{ color: badgeGordura.color }}>{ms.extratoEtereoPct.toFixed(2)}%</strong>
                        <NutrientStatusChip badge={badgeGordura} />
                      </div>
                    </td>
                    <td>Piso ABINPET: {abinpetPadrao.extratoEtereoMinMS.toFixed(1)}% MS</td>
                  </tr>
                  <tr>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Wheat size={14} color="#b45309" aria-hidden="true" />
                        <strong>Matéria Fibrosa (Máx.)</strong>
                      </span>
                    </td>
                    <td>{isNativamenteMS ? '— (Declarado em MS)' : `${product.crudeFiberMaxPct.toFixed(1)}%`}</td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                        <strong style={{ color: badgeFibra.color }}>{fibraMS.toFixed(2)}%</strong>
                        <NutrientStatusChip badge={badgeFibra} />
                      </div>
                    </td>
                    <td>Controle de digestibilidade (Recomendado: até 4.5% MS)</td>
                  </tr>
                  <tr>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Layers size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                        <strong>Matéria Mineral (Máx.)</strong>
                      </span>
                    </td>
                    <td>
                      {product.mineralMatterMaxPct <= 0
                        ? 'Não informado pelo fabricante'
                        : isNativamenteMS
                        ? '— (Declarado em MS)'
                        : `${product.mineralMatterMaxPct.toFixed(1)}%`}
                    </td>
                    <td>
                      {product.mineralMatterMaxPct <= 0 ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                          <NutrientStatusChip badge={badgeMineral} />
                        </div>
                      ) : (
                        <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                          <strong style={{ color: badgeMineral.color }}>{mineralMS.toFixed(2)}%</strong>
                          <NutrientStatusChip badge={badgeMineral} />
                        </div>
                      )}
                    </td>
                    <td>
                      {product.foodType === 'UMIDO'
                        ? `Low Ash úmido: até ${abinpetPadrao.materiaMineralNobreLowAshMS.toFixed(1)}% MS (Teto seguro: ${abinpetPadrao.materiaMineralTetoSeguroMS.toFixed(1)}% MS)`
                        : `Máximo recomendado: até ${abinpetPadrao.materiaMineralNobreLowAshMS.toFixed(1)}% MS (Low Ash)`}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Bone size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                        <strong>Cálcio (Mín. / Máx.)</strong>
                      </span>
                    </td>
                    <td>
                      {product.calciumMinPct <= 0 ? (
                        'Não informado pelo fabricante'
                      ) : isNativamenteMS ? (
                        '— (Declarado em MS)'
                      ) : (
                        <>
                          {product.calciumMinPct.toFixed(2)}%
                          {product.calciumMaxPct ? ` a ${product.calciumMaxPct.toFixed(2)}%` : ''}
                        </>
                      )}
                    </td>
                    <td>
                      {product.calciumMinPct <= 0 ? (
                        <span style={{ color: 'var(--text-subtle)' }}>—</span>
                      ) : (
                        <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                          <strong style={{ color: badgeCalcio.color }}>
                            {ms.calcioMinPct.toFixed(2)}%
                            {ms.calcioMaxPct ? ` a ${ms.calcioMaxPct.toFixed(2)}%` : ''}
                          </strong>
                          <NutrientStatusChip badge={badgeCalcio} />
                        </div>
                      )}
                    </td>
                    <td>
                      {product.foodType === 'UMIDO'
                        ? `Faixa segura: ${abinpetPadrao.calcioMinMS.toFixed(2)}% a ${abinpetPadrao.calcioMaxSeguroMS.toFixed(2)}% MS (Diretriz FEDIAF / NRC)`
                        : `Faixa segura: ${abinpetPadrao.calcioMinMS.toFixed(2)}% a ${abinpetPadrao.calcioMaxSeguroMS.toFixed(2)}% MS`}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Shield size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                        <strong>Fósforo (Mín.)</strong>
                      </span>
                    </td>
                    <td>
                      {product.phosphorusMinPct <= 0
                        ? 'Não informado pelo fabricante'
                        : isNativamenteMS
                        ? '— (Declarado em MS)'
                        : `${product.phosphorusMinPct.toFixed(2)}%`}
                    </td>
                    <td>
                      {product.phosphorusMinPct <= 0 ? (
                        <span style={{ color: 'var(--text-subtle)' }}>—</span>
                      ) : (
                        <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                          <strong style={{ color: badgeFosforo.color }}>{ms.fosforoMinPct.toFixed(2)}%</strong>
                          <NutrientStatusChip badge={badgeFosforo} />
                        </div>
                      )}
                    </td>
                    <td>Piso seguro: {abinpetPadrao.fosforoMinMS.toFixed(2)}% MS</td>
                  </tr>
                  <tr style={{ backgroundColor: 'var(--bg-cream-main)' }}>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Scale size={14} color="var(--brand-forest-700)" aria-hidden="true" />
                        <strong>Relação Cálcio : Fósforo (Ca:P)</strong>
                      </span>
                    </td>
                    <td colSpan={2}>
                      {product.calciumMinPct <= 0 || product.phosphorusMinPct <= 0 ? (
                        <span style={{ color: 'var(--text-subtle)' }}>Não aplicável (Cálcio/Fósforo não informados)</span>
                      ) : (
                        <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                          <strong style={{ fontSize: '0.98rem', color: badgeCaP.color }}>
                            {relacaoCaP}:1
                          </strong>
                          <NutrientStatusChip badge={badgeCaP} />
                        </div>
                      )}
                    </td>
                    <td>Faixa Ideal: {abinpetPadrao.relacaoCaPIdealMin.toFixed(1)}:1 até {abinpetPadrao.relacaoCaPIdealMax.toFixed(1)}:1 ({isFilhote ? 'Filhotes' : 'Adultos'})</td>
                  </tr>
                  {!isNativamenteMS && (
                    <tr style={{ backgroundColor: 'var(--brand-forest-50)' }}>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <Flame size={14} color="var(--gold-600)" aria-hidden="true" />
                          <strong>Energia Metabolizável Estimada (EM)</strong>
                        </span>
                      </td>
                      <td colSpan={2}>
                        <strong style={{ fontSize: '0.98rem', color: 'var(--brand-forest-900)' }}>
                          {em.emKcalKg.toLocaleString('pt-BR')} kcal/kg
                        </strong>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: '8px' }}>
                          (ENN: {em.ennPct}% • CDE: {em.cdePct}%)
                        </span>
                      </td>
                      <td>Equação Preditiva NRC / Manual ABINPET</td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            </div>

            {/* GUIA SEMAFÓRICO DE CONFORMIDADE BROMATOLÓGICA */}
            <div
              style={{
                marginTop: '16px',
                padding: '14px 18px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-cream-main)',
                border: '1px solid var(--border-cream-light)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.80rem', fontWeight: 800, color: 'var(--brand-forest-900)' }}>
                <Info size={15} color="var(--brand-forest-700)" />
                <span>Guia Semafórico de Conformidade Bromatológica (Manual Pet Food Brasil — ABINPET 11ª Edição):</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#059669', flexShrink: 0 }} />
                  <strong style={{ color: '#065f46' }}>Adequado:</strong> Atendimento pleno aos pisos com folga zootécnica ou dentro da faixa ideal.
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#d97706', flexShrink: 0 }} />
                  <strong style={{ color: '#92400e' }}>Limítrofe:</strong> Próximo ao piso mínimo regulatório ou tangenciando o teto aceitável de minerais/fibras.
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#dc2626', flexShrink: 0 }} />
                  <strong style={{ color: '#991b1b' }}>Alerta:</strong> Abaixo do piso obrigatório ou acima do teto de segurança toxicológico.
                </span>
              </div>
            </div>
              </>
            )}
          </section>

          {/* INGREDIENTES DECLARADOS E ADITIVOS */}
          <section className="dossier-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <FlaskConical size={20} color="var(--brand-forest-700)" />
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: 'var(--brand-forest-900)', margin: 0 }}>
                4. Composição básica e ingredientes declarados
              </h2>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-xs)',
                  backgroundColor: product.antioxidantType === 'NATURAL' ? '#ecfdf5' : '#fffbeb',
                  color: product.antioxidantType === 'NATURAL' ? '#065f46' : '#92400e',
                  border: product.antioxidantType === 'NATURAL' ? '1px solid #a7f3d0' : '1px solid #fde68a',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                }}
              >
                {product.antioxidantType === 'NATURAL' ? (
                  <>
                    <Leaf size={14} color="#059669" />
                    <span>Conservantes 100% Naturais (Tocoferóis e Alecrim)</span>
                  </>
                ) : (
                  <>
                    <FlaskConical size={14} color="#d97706" />
                    <span>Conservantes Sintéticos (BHA/BHT)</span>
                  </>
                )}
              </span>

              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-xs)',
                  backgroundColor: product.containsGmo ? '#fef3c7' : '#f0fdf4',
                  color: product.containsGmo ? '#92400e' : '#166534',
                  border: product.containsGmo ? '1px solid #fde68a' : '1px solid #bbf7d0',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                }}
              >
                {product.containsGmo ? (
                  <>
                    <TransgenicIcon size={14} />
                    <span>Contém Transgênicos {product.gmoIngredients ? `(${product.gmoIngredients})` : ''}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={14} color="#16a34a" />
                    <span>Livre de Transgênicos</span>
                  </>
                )}
              </span>

              {product.omega3MinPct && product.omega3MinPct > 0 && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: '#eff6ff',
                    color: '#1d4ed8',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                  }}
                >
                  Ômega-3 Declarado: {product.omega3MinPct.toFixed(2)}%
                </span>
              )}
            </div>

            <div className="dossier-ingredients-box">
              <strong style={{ color: 'var(--brand-forest-900)', display: 'block', marginBottom: '8px' }}>
                Composição Básica Declarada pelo Fabricante (Ordem Decrescente de Inclusão — IN MAPA nº 22/2009):
              </strong>
              {parsedIngredients.join(', ')}.
            </div>
          </section>

          {/* ONDE ENCONTRAR / AFILIADOS (SE DISPONÍVEL) */}
          <section
            id="onde-comprar"
            className="dossier-card"
            style={{ scrollMarginTop: 'calc(var(--header-height) + 16px)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Store size={20} color="var(--brand-forest-700)" />
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 800, color: 'var(--brand-forest-900)', margin: 0 }}>
                5. Onde encontrar este produto
              </h2>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              {validAffiliateLinks.length > 0
                ? 'Consulte disponibilidade e ofertas nos grandes varejistas e lojas parceiras:'
                : 'Pesquise disponibilidade e ofertas atualizadas deste produto na Amazon Brasil:'}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              {validAffiliateLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.safeTargetUrl}
                  target="_blank"
                  rel="sponsored nofollow noopener noreferrer"
                  data-umami-event="clique-afiliado"
                  data-umami-event-loja={link.store}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--brand-forest-900)',
                    color: '#ffffff',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  <span>Ver na {link.store}</span>
                  <ExternalLink size={14} />
                </a>
              ))}
              {showAmazonFallback && (
                <a
                  href={amazonFallbackUrl}
                  target="_blank"
                  rel="sponsored nofollow noopener noreferrer"
                  data-umami-event="clique-afiliado"
                  data-umami-event-loja="amazon-auto"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor:
                      validAffiliateLinks.length > 0 ? '#ffffff' : 'var(--brand-forest-900)',
                    color:
                      validAffiliateLinks.length > 0 ? 'var(--brand-forest-900)' : '#ffffff',
                    border:
                      validAffiliateLinks.length > 0
                        ? '1px solid var(--brand-forest-700)'
                        : 'none',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  <span>Buscar na Amazon</span>
                  <ExternalLink size={14} />
                </a>
              )}
            </div>

            <p style={{ fontSize: '0.76rem', color: 'var(--text-subtle)', marginTop: '14px', marginBottom: 0, lineHeight: 1.45 }}>
              {AFFILIATE_DISCLOSURE_TEXT}
            </p>
          </section>

          {/* ESTUDOS E CONFRONTOS TÉCNICOS RELACIONADOS */}
          {productGuides.allGuides.length > 0 && (
            <section
              id="estudos-relacionados"
              className="dossier-card"
              style={{ scrollMarginTop: 'calc(var(--header-height) + 16px)', marginBottom: 0 }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  marginBottom: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BookOpen size={20} color="var(--brand-forest-700)" />
                  <h2
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '1.15rem',
                      fontWeight: 800,
                      color: 'var(--brand-forest-900)',
                      margin: 0,
                    }}
                  >
                    {studiesSectionNumber}. {productGuides.hasDirect ? 'Estudos e confrontos técnicos com este produto' : `Estudos bromatológicos recomendados para ${product.species === 'GATO' ? 'gatos' : 'cães'}`}
                  </h2>
                </div>
                <Link
                  href="/guias"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: 'var(--brand-forest-700)',
                    textDecoration: 'none',
                  }}
                >
                  <span>Ver todos os estudos</span>
                  <ChevronRight size={14} />
                </Link>
              </div>

              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                {productGuides.hasDirect
                  ? 'Este produto foi analisado em confrontos comparativos independentes e estudos de rotulagem do Observatório PetRankings:'
                  : `Confira os estudos bromatológicos e análises de rotulagem mais recentes para ${product.species === 'GATO' ? 'gatos' : 'cães'} com base nas normas da ABINPET e MAPA:`}
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                  gap: '16px',
                }}
              >
                {productGuides.allGuides.map((guide) => {
                  const isDirectStudy = productGuides.directGuides.some((dg) => dg.slug === guide.slug);
                  return (
                    <Link
                      key={guide.slug}
                      href={`/guias/${guide.slug}`}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        textDecoration: 'none',
                        backgroundColor: 'var(--bg-cream-main)',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-cream-light)',
                        overflow: 'hidden',
                        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                      }}
                    >
                      <div style={{ position: 'relative', width: '100%', height: '145px', backgroundColor: '#e2e8f0' }}>
                        <Image
                          src={guide.coverImageUrl}
                          alt={guide.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 400px"
                          style={{ objectFit: 'cover' }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            top: '10px',
                            left: '10px',
                            display: 'flex',
                            gap: '6px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: '4px',
                              backgroundColor: 'rgba(255, 255, 255, 0.95)',
                              backdropFilter: 'blur(4px)',
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              color: 'var(--brand-forest-900)',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.03em',
                            }}
                          >
                            {guide.cluster}
                          </span>
                          {isDirectStudy && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                padding: '3px 8px',
                                borderRadius: '4px',
                                backgroundColor: '#15803d',
                                color: '#ffffff',
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                              }}
                            >
                              <CheckCircle2 size={11} color="#ffffff" />
                              <span>Produto Analisado</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                        <h3
                          style={{
                            fontFamily: 'var(--font-heading)',
                            fontSize: '0.94rem',
                            fontWeight: 800,
                            color: 'var(--brand-forest-900)',
                            lineHeight: 1.35,
                            margin: '0 0 8px 0',
                          }}
                        >
                          {guide.title}
                        </h3>

                        <p
                          style={{
                            fontSize: '0.80rem',
                            color: 'var(--text-body)',
                            lineHeight: 1.5,
                            margin: '0 0 14px 0',
                            flexGrow: 1,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {guide.summary}
                        </p>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingTop: '10px',
                            borderTop: '1px solid var(--border-cream-light)',
                            fontSize: '0.75rem',
                            color: 'var(--text-muted)',
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={12} />
                            <span>{guide.readingTimeMinutes} min de leitura</span>
                          </span>

                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontWeight: 700,
                              color: 'var(--brand-forest-700)',
                            }}
                          >
                            <span>Ler estudo</span>
                            <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
