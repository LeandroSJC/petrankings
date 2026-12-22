import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { DEFAULT_AFFILIATE_STORE_SUGGESTIONS } from '@/lib/affiliates';

export async function GET() {
  try {
    // Busca nomes únicos de lojas e varejistas já cadastrados no banco
    const existing = await prisma.affiliateLink.findMany({
      select: { store: true },
      distinct: ['store'],
    });

    const dedupMap = new Map<string, string>();
    for (const defaultStore of DEFAULT_AFFILIATE_STORE_SUGGESTIONS) {
      dedupMap.set(defaultStore.toLowerCase(), defaultStore);
    }
    for (const item of existing) {
      const clean = item.store?.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!dedupMap.has(key)) {
        dedupMap.set(key, clean);
      }
    }

    const stores = Array.from(dedupMap.values()).sort((a, b) =>
      a.localeCompare(b, 'pt-BR')
    );

    return NextResponse.json({ stores });
  } catch (error) {
    console.error('Erro ao buscar sugestões de lojas cadastradas:', error);
    return NextResponse.json({ stores: [...DEFAULT_AFFILIATE_STORE_SUGGESTIONS] });
  }
}
