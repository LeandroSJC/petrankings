/**
 * Configuração centralizada de afiliados e fallback de busca na Amazon.
 * Para ativar ou trocar a tag de Associados Amazon, defina AMAZON_AFFILIATE_TAG
 * no ambiente (.env / docker-compose) ou atualize o valor padrão abaixo.
 */
export const AMAZON_AFFILIATE_TAG = (
  process.env.AMAZON_AFFILIATE_TAG ||
  process.env.NEXT_PUBLIC_AMAZON_AFFILIATE_TAG ||
  'petrankings-20'
).trim();

export const AFFILIATE_DISCLOSURE_TEXT =
  'Como Associado da Amazon, o PetRankings ganha com compras qualificadas. Ao comprar por estes links, podemos receber uma comissão, sem custo extra para você. Isso não altera nossas notas.';

export const DEFAULT_AFFILIATE_STORE_SUGGESTIONS = [
  'Amazon',
  'Mercado Livre',
  'Shopee',
  'Petz',
  'Cobasi',
  'Petlove',
  'Magalu',
] as const;

/**
 * Monta URL de busca na Amazon Brasil a partir do nome comercial e marca,
 * evitando repetição desnecessária da marca quando já consta no nome comercial.
 */
export function buildAmazonSearchUrl(
  commercialName: string,
  brand?: string | null
): string {
  const cleanName = commercialName.trim();
  const cleanBrand = (brand || '').trim();

  const normalizedName = cleanName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const normalizedBrand = cleanBrand
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const query =
    cleanBrand && !normalizedName.includes(normalizedBrand)
      ? `${cleanName} ${cleanBrand}`
      : cleanName;

  const params = new URLSearchParams({ k: query });
  if (AMAZON_AFFILIATE_TAG) {
    params.set('tag', AMAZON_AFFILIATE_TAG);
  }

  return `https://www.amazon.com.br/s?${params.toString()}`;
}
