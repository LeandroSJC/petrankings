'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Leaf,
  Stethoscope,
  Camera,
  FlaskConical,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShoppingCart,
  Scale,
  Dog,
  Cat,
} from 'lucide-react';
import TransgenicIcon from '@/components/TransgenicIcon';
import { getFaixaVisual, formatarTermo } from '@/lib/formatters';
import { normalizeIngredientsList } from '@/lib/utils';

export interface ProductCardProps {
  product: {
    id: string;
    slug: string;
    commercialName: string;
    brand: string;
    manufacturerLegalName?: string;
    legalCategory: string;
    species: string;
    lifeStage: string;
    breedSize: string;
    foodType: string;
    coadjuvanteCondition?: string | null;
    sourceUrl?: string;
    sourceArchiveUrl?: string | null;
    sourceDocumentUrl?: string | null;
    analyzedBatch?: string | null;
    labelCollectionDate?: string | Date;
    frontLabelImageUrl?: string | null;
    backLabelImageUrl?: string | null;

    moistureMaxPct: number;
    crudeProteinMinPct: number;
    etherExtractMinPct: number;
    crudeFiberMaxPct: number;
    mineralMatterMaxPct: number;
    calciumMinPct: number;
    calciumMaxPct?: number | null;
    phosphorusMinPct: number;
    sodiumMinPct?: number | null;
    omega3MinPct?: number | null;

    meatClaimType: string;
    containsGmo: boolean;
    gmoIngredients?: string | null;
    antioxidantType: string;
    topIngredients: string; // JSON string or text
    editorialOpinion?: string | null;

    scoreTotal: number | null;
    classificationTier: string;
    scoreBreakdown?: any;

    affiliateLinks?: Array<{
      store: string;
      productUrl: string;
      affiliateUrl?: string | null;
    }>;
  };
  rankPosition?: number;
  priority?: boolean;
  isCompareSelected?: boolean;
  compareDisabled?: boolean;
  onToggleCompare?: (item: { slug: string; commercialName: string; brand: string }) => void;
}

export default function ProductCard({
  product,
  priority = false,
  isCompareSelected = false,
  compareDisabled = false,
  onToggleCompare,
}: ProductCardProps) {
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

  const isCoadjuvante = product.legalCategory === 'ALIMENTO_COADJUVANTE';
  const isComplementar = product.legalCategory === 'ALIMENTO_COMPLEMENTAR';
  const tier = getFaixaVisual(product.classificationTier, isCoadjuvante, isComplementar);

  // Normalização para base seca
  const fatorMS = (100 - (product.moistureMaxPct || 10)) / 100;
  const divisor = fatorMS > 0 ? fatorMS : 1;
  const pbMS = (product.crudeProteinMinPct / divisor).toFixed(1);
  const eeMS = (product.etherExtractMinPct / divisor).toFixed(1);
  const relacaoCaP = (product.calciumMinPct / (product.phosphorusMinPct || 0.01)).toFixed(2);

  const isWet = product.foodType === 'UMIDO';
  const isSnack = /cookie|biscoito|snack|petisco|bites/i.test(product.commercialName) || /cookie|biscoito|snack|petisco|bites/i.test(product.slug);
  const hasAffiliates = product.affiliateLinks && product.affiliateLinks.length > 0;

  return (
    <article
      id={`produto-${product.slug}`}
      className="editorial-card"
    >
      <div className="editorial-card-main">
        {/* Coluna 1: Imagem com Badge Discreta de Formato */}
        <div className="editorial-card-thumb">
          <span
            className="editorial-card-format-tag"
            style={{
              backgroundColor: isWet ? '#e0f2fe' : isSnack ? 'var(--gold-50)' : 'rgba(255, 255, 255, 0.94)',
              color: isWet ? '#0369a1' : isSnack ? 'var(--gold-800)' : 'var(--brand-forest-900)',
              border: isWet ? '1px solid #bae6fd' : isSnack ? '1px solid var(--gold-200)' : '1px solid var(--border-cream)',
            }}
          >
            {isWet ? 'Úmida' : isSnack ? 'Petisco' : 'Seca'}
          </span>

          {product.frontLabelImageUrl ? (
            <Image
              src={product.frontLabelImageUrl}
              alt={`Embalagem de ${product.commercialName}`}
              fill
              priority={priority}
              sizes="(max-width: 900px) 84px, 132px"
              style={{ objectFit: 'contain', padding: '8px' }}
            />
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.70rem' }}>
              <Camera size={20} style={{ margin: '0 auto 4px', display: 'block' }} aria-hidden="true" />
              Ficha
            </div>
          )}
        </div>

        {/* Coluna 2 (Topo): Marca, Espécie e Nome Comercial */}
        <div className="editorial-card-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--brand-forest-700)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {product.brand}
            </span>
            <span style={{ color: 'var(--border-cream-dark)' }}>•</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {product.species === 'GATO' ? (
                <Cat size={13} aria-hidden="true" color="var(--brand-forest-600)" />
              ) : (
                <Dog size={13} aria-hidden="true" color="var(--brand-forest-600)" />
              )}
              <span>
                {formatarTermo(product.species)} • {formatarTermo(product.lifeStage)}
                {product.breedSize && product.breedSize !== 'TODOS' && ` • ${formatarTermo(product.breedSize)}`}
              </span>
            </span>
          </div>

          <h3 className="editorial-card-title">
            <Link href={`/produto/${product.slug}`}>
              {product.commercialName}
            </Link>
          </h3>
        </div>

        {/* Coluna 2 (Base / Largura Total no Mobile): Métricas Bromatológicas & Selos */}
        <div className="editorial-card-meta-full">
          {/* Mini-Grid de Métricas Bromatológicas Chave */}
          <div className="nutri-stat-grid">
            <div className="nutri-stat-item">
              <span className="nutri-stat-label">Proteína (MS)</span>
              <span className="nutri-stat-value">{pbMS}%</span>
            </div>
            <div className="nutri-stat-item">
              <span className="nutri-stat-label">Gordura (MS)</span>
              <span className="nutri-stat-value">{eeMS}%</span>
            </div>
            <div className="nutri-stat-item">
              <span className="nutri-stat-label">Balanço Ca:P</span>
              <span className="nutri-stat-value">{relacaoCaP}:1</span>
            </div>
          </div>

          {/* Linha Consolidada de Ingredientes & Selos */}
          <div className="editorial-card-ingredients">
            {parsedIngredients.length > 0 && (
              <span style={{ backgroundColor: 'var(--bg-muted)', padding: '3px 8px', borderRadius: '4px', fontSize: '0.76rem' }}>
                <strong style={{ color: 'var(--text-muted)' }}>1º Ingrediente:</strong> {parsedIngredients[0]}
              </span>
            )}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                color: product.antioxidantType === 'NATURAL' ? 'var(--brand-forest-700)' : 'var(--gold-800)',
                backgroundColor: product.antioxidantType === 'NATURAL' ? 'var(--brand-forest-50)' : 'var(--gold-50)',
                border: product.antioxidantType === 'NATURAL' ? '1px solid var(--brand-forest-200)' : '1px solid var(--gold-200)',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.74rem',
                fontWeight: 600,
              }}
            >
              {product.antioxidantType === 'NATURAL' ? (
                <>
                  <Leaf size={12} color="var(--brand-forest-600)" aria-hidden="true" />
                  <span>Conservação Natural</span>
                </>
              ) : (
                <>
                  <FlaskConical size={12} color="var(--gold-600)" aria-hidden="true" />
                  <span>Conservantes Sintéticos</span>
                </>
              )}
            </span>
            {product.containsGmo ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  color: 'var(--gold-800)',
                  backgroundColor: 'var(--gold-50)',
                  border: '1px solid var(--gold-200)',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                }}
              >
                <TransgenicIcon size={12} />
                <span>Transgênico</span>
              </span>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  color: 'var(--brand-forest-700)',
                  backgroundColor: 'var(--brand-forest-50)',
                  border: '1px solid var(--brand-forest-200)',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={12} color="var(--brand-forest-600)" aria-hidden="true" />
                <span>Zero Transgênicos</span>
              </span>
            )}
          </div>
        </div>

        {/* Coluna 3: Score e Ações Claras */}
        <div className="editorial-card-actions">
          {!isCoadjuvante && !isComplementar && product.scoreTotal !== null ? (
            <div
              className="editorial-card-score-box"
              style={{
                backgroundColor: tier.bgColor,
                borderColor: tier.borderColor,
                color: tier.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                padding: '10px 14px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '2px',
                }}
              >
                <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.55rem', fontWeight: 900, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                  {product.scoreTotal}
                </span>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.75 }}>
                  /100
                </span>
              </div>
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '0.62rem', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', opacity: 0.85, fontWeight: 700 }}>
                  Classificação
                </span>
                <span className="editorial-card-tier-label" style={{ fontSize: '0.82rem', fontWeight: 800 }}>
                  {tier.shortLabel}
                </span>
              </div>
            </div>
          ) : isComplementar ? (
            <div
              className="editorial-card-score-box"
              style={{
                backgroundColor: '#fdf4ff',
                borderColor: '#e879f9',
                color: '#701a75',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                padding: '10px 14px',
              }}
            >
              <Sparkles size={20} />
              <div>
                <span style={{ fontSize: '0.62rem', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', fontWeight: 700 }}>
                  Categoria
                </span>
                <span className="editorial-card-tier-label">Complementar</span>
              </div>
            </div>
          ) : (
            <div
              className="editorial-card-score-box"
              style={{
                backgroundColor: '#eef2ff',
                borderColor: '#c7d2fe',
                color: '#3730a3',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                padding: '10px 14px',
              }}
            >
              <Stethoscope size={20} />
              <div>
                <span style={{ fontSize: '0.62rem', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', fontWeight: 700 }}>
                  Finalidade
                </span>
                <span className="editorial-card-tier-label">Terapêutica</span>
              </div>
            </div>
          )}

          <div className="editorial-card-cta-stack">
            <Link
              href={`/produto/${product.slug}`}
              className="editorial-btn-primary"
            >
              <span>Ver Análise Completa</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>

            <div className="editorial-card-cta-secondary-row">
              {onToggleCompare ? (
                <button
                  type="button"
                  onClick={() =>
                    onToggleCompare({
                      slug: product.slug,
                      commercialName: product.commercialName,
                      brand: product.brand,
                    })
                  }
                  disabled={compareDisabled && !isCompareSelected}
                  aria-pressed={isCompareSelected}
                  className="editorial-btn-secondary"
                  style={{
                    backgroundColor: isCompareSelected ? 'var(--brand-forest-50)' : 'var(--bg-subtle)',
                    borderColor: isCompareSelected ? 'var(--brand-forest-600)' : 'var(--border-cream-dark)',
                    color: isCompareSelected ? 'var(--brand-forest-700)' : 'var(--brand-forest-900)',
                    fontWeight: isCompareSelected ? 700 : 600,
                    cursor: compareDisabled && !isCompareSelected ? 'not-allowed' : 'pointer',
                    opacity: compareDisabled && !isCompareSelected ? 0.5 : 1,
                  }}
                >
                  {isCompareSelected ? <CheckCircle2 size={14} color="var(--brand-forest-600)" aria-hidden="true" /> : <Scale size={14} aria-hidden="true" />}
                  <span>{isCompareSelected ? 'Na comparação' : 'Comparar'}</span>
                </button>
              ) : (
                <Link
                  href={`/comparar?p1=${product.slug}`}
                  className="editorial-btn-secondary"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-cream-dark)',
                    color: 'var(--brand-forest-900)',
                    fontWeight: 600,
                  }}
                >
                  <Scale size={14} aria-hidden="true" />
                  <span>Comparar</span>
                </Link>
              )}

              {hasAffiliates && (
                <Link
                  href={`/produto/${product.slug}#onde-comprar`}
                  className="editorial-btn-secondary"
                >
                  <ShoppingCart size={14} aria-hidden="true" />
                  <span>Onde Comprar</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
