import * as cheerio from 'cheerio';
import { stripWeightFromTitle, normalizeIngredient, stripFootnotesFromIngredient } from '@/lib/utils';
import alisulBestImages from '@/lib/content/alisul-best-images.json';

export interface ProductHtmlMetadata {
  commercialName: string;
  slug: string;
  brand: string;
  manufacturerLegalName: string;
  species: 'GATO' | 'CAO' | 'CAO_E_GATO';
  lifeStage: 'ADULTO' | 'CRESCIMENTO_INICIAL' | 'CRESCIMENTO_FINAL' | 'SENIOR';
  foodType: 'SECO' | 'UMIDO';
  breedSize: 'TODOS' | 'MINI_PEQUENO' | 'MEDIO_GRANDE';
  legalCategory: 'ALIMENTO_COMPLETO' | 'ALIMENTO_COADJUVANTE' | 'ALIMENTO_COMPLEMENTAR';
  coadjuvanteCondition: string | null;
  sourceUrl: string;
  imageUrl: string | null;

  // Garantias
  umidadeMaxPct: number;
  proteinaBrutaMinPct: number;
  extratoEtereoMinPct: number;
  materiaMineralMaxPct: number;
  materiaFibrosaMaxPct: number;
  calcioMinPct: number;
  calcioMaxPct: number | null;
  fosforoMinPct: number;
  sodioMinPct: number | null;
  omega3MinPct: number | null;
  energiaMetabolizavelKcalKg: number | null;

  // Ingredientes
  topIngredientsList: string[];
  containsGmo: boolean;
  gmoIngredients: string | null;
  antioxidantType: 'NATURAL' | 'SINTETICO' | 'MISTO';
}

/**
 * Fallback oficial e curado para produtos cujos fabricantes omitiram a composição no HTML
 */
const CURATED_INGREDIENTS_FALLBACKS: Record<string, string> = {
  'prescription-diet-ad-urgent-care-canned':
    'Água, miúdos de aves, fígado suíno, carne mecanicamente separada de frango, farinha de milho, farinha de torresmo, óleo de peixe refinado, carbonato de cálcio, hidrolisado de fígado de frango, tripolifosfato de sódio, cloreto de potássio, fosfato bicálcio, goma guar, vitaminas (vitaminas B12, ácido ascórbico polifosfato (fonte de vitamina C), vitamina D3, vitamina E, ácido fólico (B9), biotina (B7), cloreto de colina, mononitrato de tiamina (B1), niacina (B3), pantotenato de cálcio (B5), cloridrato de piridoxina (B6), riboflavina (B2)), betacaroteno, minerais (sulfato ferroso, óxido de zinco, sulfato de cobre, sulfato de manganês, iodato de cálcio), citrato de potássio, gema de ovo, taurina, DL-Metionina, cisteína, glicina, ácido cítrico, óxido de magnésio, dextrose.',
  'science-diet-adult-perfect-digestion-salmon-oats-rice-dry':
    'Salmão, Arroz Integral, Farelo Proteico de Milho - 60*, Grão de Aveia, Proteínas de Batata, Grão de Milho*, Gordura de Frango, Farinha de Carne e Ossos de Aves, Ovo Em Pó, Hidrolisado de Miúdos de Aves, Casca de Nozes, Ácido Lático, Cloreto de Potássio, Sulfato de Cálcio, Grão de Linhaça, Polpa Desidratada de Beterraba, Polpa Cítrica, L-Lisina, Óleo de Soja Refinado**, Cloreto de Sódio, Cloreto de Colina, Extrato de Arando, Abóbora, Taurina, Vitaminas (Acetato de DL-Alfa-Tocoferol (E), Ácido Ascórbico Polifosfato (C), Niacina (B3), Mononitrato de Tiamina (B1), Retinol (A), D-Pantotenato de Cálcio (B5), Riboflavina (B2), Biotina (B7), Cianocobalamina (B12), Cloridrato de Piridoxina (B6), Ácido Fólico (B9), Colecalciferol (D3)), Carbonato de Cálcio, DL-Metionina, Minerais (Sulfato Ferroso, Óxido de Zinco, Sulfato de Cobre, Óxido de Manganês, Iodato de Cálcio, Selenito de Sódio), Concentrado de Tocoferóis, Extrato de Chá Verde, Extrato de Alecrim, Extrato de Menta, Hortelã (Mentha spp.), Betacaroteno.',
  'science-diet-adult-sensitive-stomach-skin-small-bites-dry':
    'Carne Mecanicamente Separada de Frango, Farinha de Carnes e Osso de Aves, Ervilha in Natura Moída, Farinha de Cevada, Arroz Integral, Quirera de Arroz, Grão de Sorgo, Ovo Em Pó, Gordura de Frango, Óleo de Soja Refinado**, Polpa Desidratada de Beterraba, Hidrolisado de Miúdos de Aves, Ácido Lático, Grão de Linhaça, Hidrolisado de Fígado de Suínos, Cloreto de Potássio, Cloreto de Sódio, Vitaminas (Acetato de DL-Alfa-Tocoferol (E), Ácido Ascórbico Polifosfato (C), Niacina (B3), Mononitrato de Tiamina (B1), Retinol (A), D-Pantotenato de Cálcio (B5), Riboflavina (B2), Biotina (B7), Cianocobalamina (B12), Cloridrato de Piridoxina (B6), Ácido Fólico (B9), Colecalciferol (D3)), Cloreto de Colina, Taurina, Concentrado de Tocoferóis, Minerais (Sulfato Ferroso, Óxido de Zinco, Sulfato de Cobre, Óxido de Manganês, Iodato de Cálcio, Selenito de Sódio), Extrato de Chá Verde, Extrato de Alecrim, Extrato de Menta, Hortelã (Mentha spp.), Betacaroteno.',
  'science-diet-adult-perfect-digestion-chicken-rice-oats-dry':
    'Carne Mecanicamente Separada de Frango, Farinha de Cevada, Arroz Integral, Quirera de Arroz, Grão de Aveia, Grão de Milho*, Farelo Proteico de Milho - 60*, Farinha de Carne e Ossos de Aves, Gordura de Frango, Hidrolisado de Miúdos de Aves, Hidrolisado de Fígado de Suínos, Casca de Nozes, Óleo de Soja Refinado**, Ácido Lático, Cloreto de Potássio, Grão de Linhaça, Polpa Desidratada de Beterraba, Polpa Cítrica, Cloreto de Sódio, Cloreto de Colina, Carbonato de Cálcio, Fosfato Bicálcico, Óleo (Refinado, Branqueado e Desodorizado) de Peixes, Extrato de Arando, Abóbora, Vitaminas (Acetato de DL-Alfa-Tocoferol (E), Ácido Ascórbico Polifosfato (C), Niacina (B3), Mononitrato de Tiamina (B1), Retinol (A), D-Pantotenato de Cálcio (B5), Riboflavina (B2), Biotina (B7), Cianocobalamina (B12), Cloridrato de Piridoxina (B6), Ácido Fólico (B9), Colecalciferol (D3)), Minerais (Sulfato Ferroso, Óxido de Zinco, Sulfato de Cobre, Óxido de Manganês, Iodato de Cálcio, Selenito de Sódio), Taurina, Concentrado de Tocoferóis, Extrato de Chá Verde, Extrato de Alecrim, Extrato de Menta, Hortelã (Mentha spp.), Betacaroteno.',
  'science-diet-adult-sensitive-stomach-skin-small-mini-chicken-dry':
    'Carne Mecanicamente Separada de Frango, Quirera de Arroz, Farinha de Carne e Ossos de Aves, Ervilha in Natura Moída, Farinha de Cevada, Grão de Sorgo, Ovo Em Pó, Gordura de Frango, Óleo de Soja Refinado*, Arroz Integral, Polpa Desidratada de Beterraba, Hidrolisado de Miúdos de Aves, Ácido Lático, Hidrolisado de Fígado de Suínos, Cloreto de Potássio, Grão de Linhaça, Vitaminas (Acetato de DL-Alfa-Tocoferol (E), Ácido Ascórbico Polifosfato (C), Niacina (B3), Mononitrato de Tiamina (B1), Retinol (A), D-Pantotenato de Cálcio (B5), Riboflavina (B2), Biotina (B7), Cianocobalamina (B12), Cloridrato de Piridoxina (B6), Ácido Fólico (B9), Colecalciferol (D3)), Cloreto de Sódio, Cloreto de Colina, Taurina, Minerais (Sulfato Ferroso, Óxido de Zinco, Sulfato de Cobre, Óxido de Manganês, Iodato de Cálcio, Selenito de Sódio), Concentrado de Tocoferóis, Extrato de Chá Verde, Extrato de Alecrim, Extrato de Menta, Hortelã (Mentha spp.), Betacaroteno.',
  'science-diet-science-plan-adult-7-senior-vitality-chicken-rice-dry':
    'Carne Mecanicamente Separada de Frango, Quirera de Arroz, Ervilha in Natura Moída, Farinha de Cevada, Grão de Aveia, Grão de Milho*, Ovo Em Pó, Gordura de Frango, Hidrolisado de Miúdos de Aves, Farelo Proteico de Milho - 60*, Óleo de Soja Refinado**, Grão de Linhaça, Hidrolisado de Fígado de Suínos, Ácido Lático, L-Lisina, Cloreto de Potássio, Carbonato de Cálcio, Fosfato Bicálcico, Cenoura, Massa de Tomate Desidratada, Polpa Cítrica, Espinafre Desidratado, Óleo (Refinado, Branqueado e Desodorizado) de Peixes, Cloreto de Sódio, Ácido Alfa-Lipóico (ALA), Vitaminas (Acetato de DL-Alfa-Tocoferol (E), Ácido Ascórbico Polifosfato (C), Niacina (B3), Mononitrato de Tiamina (B1), Retinol (A), D-Pantotenato de Cálcio (B5), Riboflavina (B2), Biotina (B7), Cianocobalamina (B12), Cloridrato de Piridoxina (B6), Ácido Fólico (B9), Colecalciferol (D3)), Cloreto de Colina, Taurina, Minerais (Sulfato Ferroso, Óxido de Zinco, Sulfato de Cobre, Óxido de Manganês, Iodato de Cálcio, Selenito de Sódio), Extrato de Chá Verde, Extrato de Alecrim, Extrato de Menta, Hortelã (Mentha spp.), L-Triptofano, Concentrado de Tocoferóis, L-Carnitina, Betacaroteno.',
  // Rações Reis (Baw Waw Natural Pro) - Composições oficiais extraídas fielmente das imagens de rotulagem (COMPOSICAO-*.jpg)
  'alimento-natural-caes-carne':
    'Farinha de Vísceras de Aves, Farinha de Carne e Ossos, Milho integral Moído*, Quirera de Arroz, Farelo de Glúten de Milho-60*, Levedura de Cerveja, Polpa de Beterraba, Semente de Linhaça, Óleo de Frango, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Hidrolisado de Frango, Mannan-oligossacarídeos, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Vitamina C, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante, Sorbato de Potássio e Zeolita.',
  'COMPOSICAO-Carne':
    'Farinha de Vísceras de Aves, Farinha de Carne e Ossos, Milho integral Moído*, Quirera de Arroz, Farelo de Glúten de Milho-60*, Levedura de Cerveja, Polpa de Beterraba, Semente de Linhaça, Óleo de Frango, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Hidrolisado de Frango, Mannan-oligossacarídeos, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Vitamina C, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante, Sorbato de Potássio e Zeolita.',
  'COMPOSICAO-Frango01':
    'Farinha de Vísceras de Aves, Farinha de Carne e Ossos, Milho integral Moído*, Quirera de Arroz, Farelo de Glúten de Milho-60*, Levedura de Cerveja, Polpa de Beterraba, Semente de Linhaça, Óleo de Frango, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Hidrolisado de Frango, Mannan-oligossacarídeos, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Vitamina C, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante, Sorbato de Potássio e Zeolita.',
  'COMPOSICAO-Frango-RPM':
    'Farinha de vísceras de aves, Farinha de carne e ossos, Milho integral moído*, Quirera de arroz, Farelo de glúten de milho-60*, Levedura de Cerveja, Polpa de Beterraba, Semente de Linhaça, Óleo de Frango, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Hidrolisado de Frango, Mannan-oligossacarídeos, Ácido Fólico, Biotina, Cloreto de colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Vitamina C, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante (BHT/BHA), Sorbato de Potássio, Zeolita.',
  'COMPOSICAO-Frango_FILHOTES':
    'Farinha de carne e ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de arroz, Farelo de glúten de milho-60*, Levedura de Cerveja, Polpa de Beterraba, Semente de Linhaça, Farinha de Algas, Óleo de Frango, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Hidrolisado de Frango, Mannan-oligossacarídeos, Ácido fólico, Biotina, Cloreto de colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Vitamina C, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante, Sorbato de Potássio, Zeolita.',
  'COMPOSICAO-RPM-carne':
    'Farinha de carne e ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de arroz, Farelo de glúten de milho-60*, Levedura de Cerveja, Polpa de Beterraba, Semente de linhaça, Óleo de frango, Óleo de peixe, Cloreto de sódio (Sal comum), Cloreto de Potássio, Hidrolisado de frango, Mannan-oligossacarídeos, Ácido fólico, Biotina, Cloreto de colina, Niacina, Pantotenato de cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Vitamina C, Iodato de cálcio, Selenito de sódio, Sulfato de cobre, Sulfato de ferro, Sulfato de manganês, Sulfato de zinco, Extrato de yucca, Antioxidante, Sorbato de potássio, Zeolita.',
  'COMPOSICAO-filhotes-carne':
    'Farinha de carne e ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de arroz, Farelo de glúten de milho-60*, Levedura de Cerveja, Polpa de Beterraba, Semente de linhaça, Farinha de algas, Óleo de frango, Óleo de peixe, Cloreto de sódio (Sal comum), Cloreto de Potássio, Hidrolisado de frango, Mannan-oligossacarídeos, Ácido fólico, Biotina, Cloreto de colina, Niacina, Pantotenato de cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Vitamina C, Iodato de cálcio, Selenito de sódio, Sulfato de cobre, Sulfato de ferro, Sulfato de manganês, Sulfato de zinco, Extrato de yucca, Antioxidante, Sorbato de potássio, Zeolita.',
  'COMPOSICAO-gato-carne':
    'Farinha de Carne e Ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de arroz, Farelo de glúten de milho 60*, Levedura seca de Cervejaria, Semente de Linhaça, Psyllium, Fibra de Ervilha, Óleo de Frango, Óleo Vegetal, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Fosfato Bicálcico, Hidrolisado de Fígado, Mannan-oligossacarídeos, Taurina, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante, Sorbato de Potássio, Zeolita.',
  'COMPOSICAO-salmao':
    'Farinha de vísceras de aves, Farinha de Peixe, Farinha de Carne e Ossos, Milho integral moído*, Quirera de Arroz, Farelo de glúten de Milho 60*, Levedura seca de Cervejaria, Semente de Linhaça, Psyllium, Fibra de Ervilha, Óleo de Frango, Óleo Vegetal, Óleo de Peixe (salmão), Cloreto de Sódio (Sal comum), Cloreto de Potássio, Fosfato Bicálcico, Hidrolisado de Fígado, Mannan-oligossacarídeos, Taurina, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante (BHT/BHA), Sorbato de Potássio, Zeolita.',
  'COMPOSICAO-castrados':
    'Farinha de Carne e Ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de arroz, Farelo de glúten de milho 60*, Fibra de Ervilha, Psyllium, Semente de Linhaça, Levedura seca de Cervejaria, Polpa de Beterraba, Hidrolisado de Fígado, Óleo de Peixe, Óleo de Frango, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina C, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Metionina, Lisina, Taurina, L-carnitina, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Transquelato de Zinco, Manann-oligossacarídeos, Probióticos (Bacillus subtilis), Extrato de Yucca, Antioxidante, Sorbato de Potássio, Zeolita.',
  'COMPOSICAO-gatos-filhotes':
    'Farinha de Carne e Ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de Arroz, Farelo de glúten de milho-60*, Levedura seca de Cervejaria, Polpa de Beterraba, Semente de Linhaça, Farinha de Algas, Óleo de Frango, Óleo Vegetal, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Fosfato Bicálcico, Hidrolisado de Fígado, Mannan-oligossacarídeos, Taurina, Ácido fólico, Biotina, Cloreto de colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Iodato de cálcio, Selenito de sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante, Sorbato de Potássio, Zeolita.',
  'alimento-completo-5/13560':
    'Farinha de Carne e Ossos de Bovinos, Farinha de Vísceras de Aves, Farelo de Soja, Quirera de Arroz, Milho Moído*, Grão de Sorgo, Grão de Linhaça, Farelo de Trigo, Levedura de Cervejaria Inativada Desidratada, Gordura de Frango, Palatabilizante (Hidrolisado de Fígado de Aves e Suínos), Cloreto de Sódio, Cloreto de Potássio, Fosfato Bicálcico, Prebióticos (MOS e β-Glucanas), Vitamina: A, D, E, K3, B1, B2, B6, B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Minerais: Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Ácido Propiônico, Antioxidante (BHA), Zeolita.',
  'senior-medio-e-grande':
    'Farinha de Carne e Ossos de Bovinos, Farinha de Vísceras de Aves, Farelo de Soja, Quirera de Arroz, Milho Moído*, Grão de Sorgo, Grão de Linhaça, Farelo de Trigo, Levedura de Cervejaria Inativada Desidratada, Gordura de Frango, Palatabilizante (Hidrolisado de Fígado de Aves e Suínos), Cloreto de Sódio, Cloreto de Potássio, Fosfato Bicálcico, Prebióticos (MOS e β-Glucanas), Vitamina: A, D, E, K3, B1, B2, B6, B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Minerais: Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Ácido Propiônico, Antioxidante (BHA), Zeolita.',

  // Rações Reis — Linhas Baw Waw Tradicional, Beauty Pet e Speto
  'alimento-completo-6/13565':
    'Farinha de Carne e Ossos de Bovinos, Farinha de Vísceras de Aves, Farelo de Soja, Quirera de Arroz, Milho Moído*, Grão de Sorgo, Grão de Linhaça, Farelo de Trigo, Levedura de Cervejaria Inativada Desidratada, Gordura de Frango, Palatabilizante (Hidrolisado de Fígado de Aves e Suínos), Cloreto de Sódio, Cloreto de Potássio, Fosfato Bicálcico, Prebióticos (MOS e β-Glucanas), Vitamina: A, D, E, K3, B1, B2, B6, B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Minerais: Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Ácido Propiônico, Antioxidante (BHA), Zeolita.',
  'alimento-completo-16/7774':
    'Milho Integral Moído*, Farelo de Trigo, Farelo de Soja*, Farinha de Carne e Ossos de Bovinos, Óleo de Frango, Hidrolisado de Vísceras de Frango, Cloreto de Sódio (Sal Comum), Extrato de Yucca, Vitamina A, Vitamina D3, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Antioxidante (BHT/BHA), Antifúngico.',
  'alimento-completo-17/7777':
    'Milho Integral Moído*, Farelo de Trigo, Farelo de Soja*, Farinha de Carne e Ossos de Bovinos, Óleo de Frango, Hidrolisado de Vísceras de Frango, Cloreto de Sódio (Sal Comum), Espinafre Desidratado, Cenoura Desidratada, Extrato de Yucca, Vitamina A, Vitamina D3, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Antioxidante (BHT/BHA), Antifúngico.',
  'alimento-completo-18/7780':
    'Milho Integral Moído*, Farelo de Trigo, Farelo de Soja*, Farinha de Carne e Ossos de Bovinos, Gordura de Frango, Hidrolisado de Fígado de Aves, Cloreto de Sódio (Sal Comum), Extrato de Yucca, Vitamina A, Vitamina D3, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Minerais: Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Antioxidante (BHT/BHA), Antifúngico.',
  'alimento-carne/7730':
    'Farinha de Carne e Ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de arroz, Farelo de glúten de milho 60*, Levedura seca de Cervejaria, Semente de Linhaça, Psyllium, Fibra de Ervilha, Óleo de Frango, Óleo Vegetal, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Fosfato Bicálcico, Hidrolisado de Fígado, Mannan-oligossacarídeos, Taurina, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante, Sorbato de Potássio, Zeolita.',
  'alimento-castrados-2/7739':
    'Farinha de Carne e Ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de arroz, Farelo de glúten de milho 60*, Fibra de Ervilha, Psyllium, Semente de Linhaça, Levedura seca de Cervejaria, Polpa de Beterraba, Hidrolisado de Fígado, Óleo de Peixe, Óleo de Frango, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina C, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Metionina, Lisina, Taurina, L-carnitina, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Transquelato de Zinco, Manann-oligossacarídeos, Probióticos (Bacillus subtilis), Extrato de Yucca, Antioxidante, Sorbato de Potássio, Zeolita.',
  'alimento-mix/7745':
    'Farinha de Carne e Ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de arroz, Farelo de glúten de milho 60*, Levedura seca de Cervejaria, Semente de Linhaça, Psyllium, Fibra de Ervilha, Óleo de Frango, Óleo Vegetal, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Fosfato Bicálcico, Hidrolisado de Fígado, Mannan-oligossacarídeos, Taurina, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Corante Caramelo Natural, Antioxidante, Sorbato de Potássio, Zeolita.',
  'alimento-peixe/7752':
    'Farinha de vísceras de aves, Farinha de Peixe, Farinha de Carne e Ossos, Milho integral moído*, Quirera de Arroz, Farelo de glúten de Milho 60*, Levedura seca de Cervejaria, Semente de Linhaça, Psyllium, Fibra de Ervilha, Óleo de Frango, Óleo Vegetal, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Fosfato Bicálcico, Hidrolisado de Fígado, Mannan-oligossacarídeos, Taurina, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante (BHT/BHA), Sorbato de Potássio, Zeolita.',
  'alimento-fihotes/7755':
    'Farinha de Carne e Ossos, Farinha de vísceras de aves, Milho integral moído*, Quirera de Arroz, Farelo de glúten de milho-60*, Levedura seca de Cervejaria, Polpa de Beterraba, Semente de Linhaça, Farinha de Algas, Óleo de Frango, Óleo Vegetal, Óleo de Peixe, Cloreto de Sódio (Sal comum), Cloreto de Potássio, Fosfato Bicálcico, Hidrolisado de Fígado, Mannan-oligossacarídeos, Taurina, Ácido fólico, Biotina, Cloreto de colina, Niacina, Pantotenato de Cálcio, Vitamina A, Vitamina D, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Iodato de cálcio, Selenito de sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante, Sorbato de Potássio, Zeolita.',
  'gato-alimento-completo-carne-beautypet/8500':
    'Farinha de vísceras de aves, Farinha de carne e ossos bovinos, Milho integral moído*, Farelo de glúten de milho 60*, Farelo de trigo, Farelo de soja*, Óleo de frango, Semente de linhaça, Cloreto de sódio (sal comum), Taurina, Vitamina A, Vitamina D3, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante (BHT/BHA), Antifúngico.',
  'gato-alimento-completo-mix-beautypet/8504':
    'Farinha de vísceras de aves, Farinha de carne e ossos bovinos, Milho integral moído*, Farelo de glúten de milho 60*, Farelo de trigo, Farelo de soja*, Óleo de frango, Semente de linhaça, Cloreto de sódio (sal comum), Taurina, Vitamina A, Vitamina D3, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Corante Caramelo Natural, Antioxidante (BHT/BHA), Antifúngico.',
  'alimento-completo-3/8510':
    'Farinha de peixe, Farinha de vísceras de aves, Farinha de carne e ossos bovinos, Milho integral moído*, Farelo de glúten de milho 60*, Farelo de trigo, Farelo de soja*, Óleo de frango, Semente de linhaça, Cloreto de sódio (sal comum), Taurina, Vitamina A, Vitamina D3, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante (BHT/BHA), Antifúngico.',
  'alimento-completo-7/13872':
    'Farinha de vísceras de aves, Farinha de carne e ossos bovinos, Milho integral moído*, Farelo de glúten de milho 60*, Farelo de trigo, Farelo de soja*, Óleo de frango, Semente de linhaça, Fibras especiais, L-Carnitina, Cloreto de sódio (sal comum), Taurina, Vitamina A, Vitamina D3, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante (BHT/BHA), Antifúngico.',
  'alimento-completo-8/13878':
    'Farinha de carne e ossos bovinos, Farinha de vísceras de aves, Milho integral moído*, Farelo de glúten de milho 60*, Quirera de arroz, Farelo de soja*, Óleo de frango, Semente de linhaça, Cloreto de sódio (sal comum), Taurina, Vitamina A, Vitamina D3, Vitamina E, Vitamina K3, Vitamina B1, Vitamina B2, Vitamina B6, Vitamina B12, Ácido Fólico, Biotina, Cloreto de Colina, Niacina, Pantotenato de Cálcio, Iodato de Cálcio, Selenito de Sódio, Sulfato de Cobre, Sulfato de Ferro, Sulfato de Manganês, Sulfato de Zinco, Extrato de Yucca, Antioxidante (BHT/BHA), Antifúngico.',

  // Rações Reis — Alimentos Úmidos (Patês Enlatados 280g)
  'pate-enlatado-sabor-carne-e-leite':
    'Carne Bovina, Carne de Frango, Fígado de Frango, Proteína Texturizada de Soja, Fécula de Mandioca, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',
  '4493':
    'Carne Bovina, Carne de Frango, Fígado de Frango, Proteína Texturizada de Soja, Fécula de Mandioca, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',
  'pate-enlatado/13894':
    'Carne Bovina, Carne de Frango, Fígado de Frango, Proteína Texturizada de Soja, Fécula de Mandioca, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',
  '13894':
    'Carne Bovina, Carne de Frango, Fígado de Frango, Proteína Texturizada de Soja, Fécula de Mandioca, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',
  'pate-enlatado-2/13898':
    'Carne de Frango, Carne Bovina, Fígado de Frango, Proteína Texturizada de Soja, Fécula de Mandioca, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',
  '13898':
    'Carne de Frango, Carne Bovina, Fígado de Frango, Proteína Texturizada de Soja, Fécula de Mandioca, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',
  'pate-enlatado-3/13903':
    'Carne Bovina, Carne de Frango, Fígado de Frango, Taurina, Proteína Texturizada de Soja, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',
  '13903':
    'Carne Bovina, Carne de Frango, Fígado de Frango, Taurina, Proteína Texturizada de Soja, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',
  'rascunho-automatico/13907':
    'Carne Bovina, Carne de Peixe, Fígado de Frango, Farinha de Peixe, Taurina, Proteína Texturizada de Soja, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',
  '13907':
    'Carne Bovina, Carne de Peixe, Fígado de Frango, Farinha de Peixe, Taurina, Proteína Texturizada de Soja, Cloreto de Sódio (Sal Comum), Premix Vitamínico Mineral, Água.',

  // Royal Canin — Fórmulas oficiais de rotulagem nacional brasileira
  'giant-adult':
    'Farinha de vísceras de aves, milho moído*, quirera de arroz, farinha de trigo, gordura de frango, gordura suína, farinha de torresmo, farelo de glúten de milho*, fibra de soja*, polpa desidratada de beterraba, óleo branqueado e desodorizado de peixes, óleo de soja refinado*, levedura de cervejaria inativada desidratada, casca de psyllium (0,5%), cloreto de sódio (sal comum), cloreto de potássio, carbonato de cálcio, tripolifosfato de sódio, fruto-oligossacarídeos, mannan-oligossacarídeos, extrato de marigold (Tagetes erecta), sulfato de condroitina, hidrocloreto de glicosamina, zeolita, hidrolisado de fígado de aves, antioxidante BHA, premix vitamínico mineral.',
  'maxi-adult-5':
    'Quirera de arroz, proteína de aves desidratada (farinha de vísceras de aves), trigo, milho moído*, gordura de frango, farinha de trigo, farelo de glúten de milho*, farinha de torresmo, hidrolisado de fígados de aves e suínos, polpa desidratada de beterraba, óleo branqueado e desodorizado de peixes, óleo de soja refinado*, levedura de cervejaria inativada desidratada, casca de psyllium, fruto-oligossacarídeos, óleo de borragem, extrato de marigold, sulfato de condroitina, hidrocloreto de glicosamina, zeolita, antioxidante BHA, premix vitamínico mineral.',
  'maxi-ageing-8':
    'Milho moído*, quirera de arroz, proteína de aves desidratada (farinha de vísceras de aves), gordura de frango, trigo, farinha de trigo, farelo de glúten de milho*, farinha de torresmo, hidrolisado de fígados de aves e suínos, polpa desidratada de beterraba, óleo branqueado e desodorizado de peixes, óleo de soja refinado*, polpa de tomate desidratada (fonte de licopeno), casca de psyllium, fruto-oligossacarídeos, mannan-oligossacarídeos, óleo de borragem, extrato de marigold, extrato de chá verde, sulfato de condroitina, hidrocloreto de glicosamina, zeolita, antioxidante BHA, premix vitamínico mineral.',
  'maxi-joint-care':
    'Milho moído*, proteína de aves desidratada (farinha de vísceras de aves), trigo, gordura de frango, farinha de trigo, farelo de glúten de milho*, hidrolisado de fígados de aves e suínos, polpa desidratada de beterraba, óleo branqueado e desodorizado de peixes, colágeno hidrolisado (0,45%), levedura de cervejaria inativada desidratada, óleo de soja refinado*, extrato de marigold, zeolita, antioxidante BHA, premix vitamínico mineral.',

  // Dodi Dog — Fórmula de rotulagem oficial brasileira (Fortbrain / Answer Alimentos)
  'produtos/61':
    'Milho moído*, farelo de trigo, farelo de soja*, farinha de carne e ossos de bovino, gordura de frango, hidrolisado de fígado de frango, cloreto de sódio (sal comum), extrato de yucca (mín. 0,025%), parede celular de levedura (fonte de MOS), premix vitamínico mineral, antioxidantes (BHT/BHA).',

  // Rações Reis — Petiscos, Snacks, Bifinhos, Biscoitos e Mastigáveis
  // Grupo A: Dental Care
  '13782':
    'Amido de milho, farinha de trigo, farinha de arroz, farinha de vísceras de aves, levedura de cervejaria inativada desidratada, óleo de aves, carne de aves, cloreto de sódio (sal comum), propilenoglicol, carboximetilcelulose sódica, hexametafosfato de sódio, aroma de menta, vitaminas (A, B1, B2, B6, B9, B12, D3, E, biotina, niacina, pantotenato de cálcio, cloreto de colina), minerais (iodato de cálcio, selenito de sódio, sulfato ferroso, sulfato de cobre, óxido de zinco, óxido de manganês), antioxidante natural (extrato de alecrim e tocoferóis), sorbato de potássio.',
  '13788':
    'Amido de milho, farinha de trigo, farinha de arroz, farinha de vísceras de aves, levedura de cervejaria inativada desidratada, óleo de aves, carne de aves, cloreto de sódio (sal comum), propilenoglicol, carboximetilcelulose sódica, hexametafosfato de sódio, aroma de menta, vitaminas (A, B1, B2, B6, B9, B12, D3, E, biotina, niacina, pantotenato de cálcio, cloreto de colina), minerais (iodato de cálcio, selenito de sódio, sulfato ferroso, sulfato de cobre, óxido de zinco, óxido de manganês), antioxidante natural (extrato de alecrim e tocoferóis), sorbato de potássio.',
  '13795':
    'Amido de milho, farinha de trigo, farinha de arroz, farinha de vísceras de aves, levedura de cervejaria inativada desidratada, óleo de aves, carne de aves, cloreto de sódio (sal comum), propilenoglicol, carboximetilcelulose sódica, hexametafosfato de sódio, aroma de menta, vitaminas (A, B1, B2, B6, B9, B12, D3, E, biotina, niacina, pantotenato de cálcio, cloreto de colina), minerais (iodato de cálcio, selenito de sódio, sulfato ferroso, sulfato de cobre, óxido de zinco, óxido de manganês), antioxidante natural (extrato de alecrim e tocoferóis), sorbato de potássio.',

  // Grupo B: Snacks Funcionais e Naturais
  '13803':
    'Amido de mandioca, farinha de trigo, propilenoglicol, farinha de arroz, água, farinha de vísceras de aves, levedura de cerveja inativada desidratada, carne de aves, óleo de vísceras de aves, carboximetilcelulose sódica, cloreto de sódio, hidrolisado de fígado de aves, sulfato de condroitina, sulfato de glicosamina, colágeno hidrolisado, vitaminas (A, B1, B2, B6, B9, B12, D3, E, biotina, niacina, pantotenato de cálcio, cloreto de colina), minerais (iodato de cálcio, selenito de sódio, sulfato ferroso, sulfato de cobre, óxido de zinco, óxido de manganês), antioxidante natural (extrato de alecrim e tocoferóis), sorbato de potássio.',
  '13808':
    'Farinha de trigo, amido de mandioca, farinha de arroz, propilenoglicol, água, levedura de cerveja inativada desidratada, carboximetilcelulose sódica, cloreto de sódio, farinha de salmão, beterraba, óleo de canola refinado, grão de linhaça, vitaminas (A, B1, B2, B6, B9, B12, D3, E, biotina, niacina, pantotenato de cálcio, cloreto de colina), minerais, corante caramelo, antioxidantes (BHA e BHT), sorbato de potássio.',
  '13812':
    'Amido de mandioca, farinha de trigo, propilenoglicol, farinha de arroz, água, farinha de vísceras de aves, levedura de cerveja inativada desidratada, carne de aves, óleo de vísceras de aves, carboximetilcelulose sódica, cloreto de sódio, hidrolisado de fígado de aves, farelo de maracujá, extrato de valeriana, L-triptofano, vitaminas, minerais, antioxidantes (BHA e BHT), corante caramelo, sorbato de potássio.',
  '13816':
    'Amido de mandioca, farinha de trigo, propilenoglicol, farinha de arroz, farinha de vísceras de aves, levedura de cervejaria inativada desidratada, carne de aves, óleo de aves, cloreto de sódio, carboximetilcelulose sódica, corante caramelo IV, sacarose, hidrolisado de fígado de aves, maçã, banana, abóbora, vitaminas (A, B1, B2, B6, B9, B12, D3, E, biotina, niacina, pantotenato de cálcio, cloreto de colina), minerais (iodato de cálcio, selenito de sódio, sulfato ferroso, sulfato de cobre, óxido de zinco, óxido de manganês), antioxidante natural (extrato de alecrim e tocoferóis), sorbato de potássio.',
  '13821':
    'Amido de mandioca, farinha de trigo, propilenoglicol, farinha de arroz, farinha de vísceras de aves, levedura de cervejaria inativada desidratada, carne de aves, óleo de aves, cloreto de sódio, carboximetilcelulose sódica, corante caramelo IV, sacarose, hidrolisado de fígado de aves, maracujá, camomila, vitaminas (A, B1, B2, B6, B9, B12, D3, E, biotina, niacina, pantotenato de cálcio, cloreto de colina), minerais (iodato de cálcio, selenito de sódio, sulfato ferroso, sulfato de cobre, óxido de zinco, óxido de manganês), antioxidante natural (extrato de alecrim e tocoferóis), sorbato de potássio.',
  '13824':
    'Amido de mandioca, farinha de trigo, propilenoglicol, farinha de arroz, farinha de vísceras de aves, levedura de cervejaria inativada desidratada, carne de aves, óleo de aves, cloreto de sódio, carboximetilcelulose sódica, corante caramelo IV, sacarose, hidrolisado de fígado de aves, maçã, banana, abóbora, vitaminas (A, B1, B2, B6, B9, B12, D3, E, biotina, niacina, pantotenato de cálcio, cloreto de colina), minerais (iodato de cálcio, selenito de sódio, sulfato ferroso, sulfato de cobre, óxido de zinco, óxido de manganês), antioxidante natural (extrato de alecrim e tocoferóis), sorbato de potássio.',

  // Grupo C: Osso Recheado
  '13828':
    'Amido de mandioca, farinha de trigo, água, farinha de arroz, farinha de vísceras de aves, levedura de cervejaria inativada desidratada, óleo de aves, cloreto de sódio (sal comum), propilenoglicol, carboximetilcelulose sódica, hidrolisado de fígado de aves, aroma artificial de carne, aroma artificial de bacon, hexametafosfato de sódio, vitaminas (A, B1, B2, B6, B9, B12, D3, E, biotina, niacina, pantotenato de cálcio, cloreto de colina), minerais (iodato de cálcio, selenito de sódio, sulfato ferroso, sulfato de cobre, óxido de zinco, óxido de manganês), antioxidantes (BHA, BHT e ácido cítrico), corante caramelo IV, sorbato de potássio.',

  // Grupo D: Biscoitos Natural Pro
  '13834':
    'Farinha de trigo, arroz quebrado, fibra de trigo, grão de linhaça, farinha de vísceras de aves, gordura de frango, frutas vermelhas desidratadas (morango, amora e framboesa), hidrolisado de fígado suíno, sacarose, parede celular de levedura (MOS), hexametafosfato de sódio, extrato de Yucca schidigera, antioxidante natural (tocoferol e essência de alecrim), propionato de cálcio, cloreto de sódio (sal comum), bicarbonato de sódio.',
  '13838':
    'Farinha de trigo, arroz quebrado, fibra de trigo, grão de linhaça, farinha de vísceras de aves, gordura de frango, frutas vermelhas desidratadas (morango, amora e framboesa), hidrolisado de fígado suíno, sacarose, parede celular de levedura (MOS), hexametafosfato de sódio, extrato de Yucca schidigera, antioxidante natural (tocoferol e essência de alecrim), propionato de cálcio, cloreto de sódio (sal comum), bicarbonato de sódio.',
  '13843':
    'Farinha de trigo, arroz quebrado, fibra de trigo, grão de aveia, banana desidratada, farinha de vísceras de aves, gordura de frango, hidrolisado de fígado de suíno, sacarose, parede celular de levedura (MOS), hexametafosfato de sódio, extrato de Yucca schidigera, antioxidante natural (tocoferol e essência de alecrim), propionato de cálcio, cloreto de sódio (sal comum), bicarbonato de sódio.',

  // Grupo E: Bifinhos Tradicionais
  '13694':
    'Carne industrial bovina, miúdos bovinos, carne mecanicamente separada de aves, miúdos suínos, proteína texturizada de soja, glicerina branca bidestilada USP, cloreto de sódio (sal comum), goma xantana, propilenoglicol, ácido sórbico, tripolifosfato de sódio, aroma de fumaça, farinha de arroz, pó húngaro, antioxidantes (BHT/BHA).',
  '13704':
    'Carne industrial bovina, miúdos bovinos, carne mecanicamente separada de aves, miúdos suínos, proteína texturizada de soja, glicerina branca bidestilada USP, cloreto de sódio (sal comum), goma xantana, propilenoglicol, ácido sórbico, tripolifosfato de sódio, aroma de fumaça, farinha de arroz, pó húngaro, antioxidantes (BHT/BHA).',
  '13709':
    'Carne bovina fresca, pulmão bovino, baço bovino, carne mecanicamente separada de aves, proteína texturizada de soja, farinha de carne e ossos, quirela de arroz, cenoura desidratada, alho em pó, gordura bovina, glicerina líquida, propilenoglicol, aroma de churrasco, cloreto de sódio (sal comum), goma xantana, tripolifosfato de sódio, hemoglobina, antioxidantes (BHA/BHT), corante vermelho.',
  '13713':
    'Carne bovina fresca, pulmão bovino, baço bovino, carne mecanicamente separada de aves, proteína texturizada de soja, farinha de carne e ossos, quirela de arroz, cenoura desidratada, alho em pó, gordura bovina, glicerina líquida, propilenoglicol, aroma de churrasco, cloreto de sódio (sal comum), goma xantana, tripolifosfato de sódio, hemoglobina, antioxidantes (BHA/BHT), corante vermelho.',
  '13717':
    'Carne bovina industrial, carne mecanicamente separada de frango, miúdos bovinos, miúdos de frango, proteína texturizada de soja, farinha de arroz, propilenoglicol USP, glicerina branca bidestilada, goma xantana, hidrolisado de fígado de frango, pó húngaro IV, ácido sórbico, cloreto de sódio (sal comum), tripolifosfato de sódio, antioxidantes (BHT/BHA), corantes artificiais amarelo tartrazina e amarelo crepúsculo.',
  '13722':
    'Carne bovina industrial, carne mecanicamente separada de frango, miúdos bovinos, miúdos de frango, proteína texturizada de soja, farinha de arroz, propilenoglicol USP, glicerina branca bidestilada, goma xantana, hidrolisado de fígado de frango, pó húngaro IV, ácido sórbico, cloreto de sódio (sal comum), tripolifosfato de sódio, antioxidantes (BHT/BHA), corantes artificiais amarelo tartrazina e amarelo crepúsculo.',
  '13726':
    'Carne mecanicamente separada de aves, miúdos bovinos, proteína texturizada de soja, amido de milho, glicerina bidestilada, aroma de picanha, aroma de fumaça, cloreto de sódio (sal comum), ácido sórbico, nitrito de sódio, tripolifosfato de sódio, eritorbato de sódio, maltodextrina, glutamato monossódico, corante vermelho 40, corante caramelo.',
  '13730':
    'Carne mecanicamente separada de aves, miúdos bovinos, proteína texturizada de soja, amido de milho, glicerina bidestilada, aroma de picanha, aroma de fumaça, cloreto de sódio (sal comum), ácido sórbico, nitrito de sódio, tripolifosfato de sódio, eritorbato de sódio, maltodextrina, glutamato monossódico, corante vermelho 40, corante caramelo.',
  '13735':
    'Carne industrial bovina, miúdos bovinos, carne mecanicamente separada de aves, miúdos suínos, proteína texturizada de soja, glicerina branca bidestilada USP, cloreto de sódio (sal comum), goma xantana, propilenoglicol, ácido sórbico, tripolifosfato de sódio, aroma de churrasco, farinha de arroz, pó húngaro, antioxidantes (BHT/BHA).',
  '13740':
    'Carne mecanicamente separada de aves, miúdos bovinos, proteína texturizada de soja, amido de milho, glicerina bidestilada, cloreto de sódio (sal comum), ácido sórbico, nitrito de sódio, tripolifosfato de sódio, eritorbato de sódio, maltodextrina, glutamato monossódico, aroma de leite, aroma de carne, corante vermelho 40, corante caramelo.',
  '13744':
    'Carne mecanicamente separada de aves, miúdos bovinos, proteína texturizada de soja, amido de milho, glicerina bidestilada, tripolifosfato de sódio, maltodextrina, cloreto de sódio (sal comum), aroma de menta, corante vermelho 40, corante caramelo, ácido sórbico, eritorbato de sódio, nitrito de sódio.',

  // Grupo F: Biscoitos Tradicionais
  '13756':
    'Farinha de trigo, arroz quebrado, farinha de vísceras de aves, gordura de frango, hidrolisado de fígado suíno, sacarose, extrato natural de fumaça, antioxidante natural (tocoferol e essência de alecrim), propionato de cálcio, cloreto de sódio (sal comum), bicarbonato de sódio.',
  '13763':
    'Farinha de trigo, arroz quebrado, farinha de vísceras de aves, gordura de frango, hidrolisado de fígado suíno, sacarose, extrato natural de fumaça, antioxidante natural (tocoferol e essência de alecrim), propionato de cálcio, cloreto de sódio (sal comum), bicarbonato de sódio.',

  // Grupo G: Ossos Palito e Nó
  '13925':
    'Raspa e pele conservada de bovino, quirela de arroz, fécula de mandioca, cloreto de sódio (sal comum).',
  '13932':
    'Raspa e pele conservada de bovino, quirela de arroz, fécula de mandioca, cloreto de sódio (sal comum).',
  '13939':
    'Raspa e pele conservada de bovino, quirela de arroz, fécula de mandioca, cloreto de sódio (sal comum).',
  '13944':
    'Raspa e pele conservada de bovino, quirela de arroz, fécula de mandioca, cloreto de sódio (sal comum).',
  '13953':
    'Subproduto bovino (couro bovino desidratado).',
  '13957':
    'Subproduto bovino (couro bovino desidratado).',
  '13963':
    'Subproduto bovino (couro bovino desidratado).',
  '13968':
    'Subproduto bovino (couro bovino desidratado).',
};

function capitalizeTitle(str: string): string {
  if (!str) return '';

  // 0. Preserva fórmulas canônicas da Hill's Prescription Diet (k/d, c/d, i/d, etc.)
  const hillsCodes = ['k/d', 'c/d', 'i/d', 'u/d', 'r/d', 'w/d', 'z/d', 'j/d', 'a/d', 'l/d', 'y/d', 's/d', 't/d'];
  const placeholderMap = new Map<string, string>();
  let s = str;
  hillsCodes.forEach((code, idx) => {
    const regex = new RegExp(`\\b${code.replace('/', '\\/')}\\b`, 'gi');
    const ph = `__HILLS_CODE_${idx}__`;
    if (regex.test(s)) {
      placeholderMap.set(ph, code.toLowerCase());
      s = s.replace(regex, ph);
    }
  });

  // 1. Normaliza barras "/" substituindo por " e " entre palavras
  s = s.replace(/(\w+)\s*\/\s*(\w+)/g, '$1 e $2').replace(/\s*\/\s*/g, ' e ');

  // 2. Preposições, artigos e conectivos que devem ficar em minúsculo (salvo início de frase)
  const smallWords = new Set(['de', 'da', 'do', 'dos', 'das', 'e', 'em', 'com', 'para', 'ao', 'aos', 'por', 'a', 'as', 'o', 'os', 'by']);

  // 3. Siglas que devem permanecer em maiúsculo
  const acronyms = new Set(['MOS', 'BHA', 'BHT', 'EPA', 'DHA', 'FOS', 'HACCP', 'GMP', 'BPF', 'FIT', 'DNA']);

  // 4. Marcas registradas com grafia mista consagrada
  const specialCasings: Record<string, string> = {
    premier: 'PremieR',
    golden: 'GoldeN',
    'n&d': 'N&D',
    prohealth: 'ProHealth',
    allcats: 'AllCats',
    qualiday: 'Qualiday',
    qualyday: 'Qualiday',
    granplus: 'GranPlus',
    'select by monello': 'Select by Monello',
    monello: 'Monello',
    birbo: 'Birbo',
    bolt: 'Bolt',
    bandit: 'Bandit',
    bancat: 'Bancat',
  };

  let result = s
    .split(/\s+/)
    .map((word, i) => {
      if (!word) return '';

      // Preserva termos como +7 ou 7+
      if (/^\+\d+|\d+\+$/.test(word)) return word;

      // Trata palavras hifenizadas como batata-doce ou sênior-7
      if (word.includes('-')) {
        return word
          .split('-')
          .map((part, pIdx) => {
            if (acronyms.has(part.toUpperCase())) return part.toUpperCase();
            if (specialCasings[part.toLowerCase()]) return specialCasings[part.toLowerCase()];
            if (/^\d+$/.test(part)) return part;
            if (pIdx > 0) return part.toLowerCase();
            return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
          })
          .join('-');
      }

      const upperWord = word.toUpperCase();
      if (acronyms.has(upperWord)) return upperWord;

      const lowerWord = word.toLowerCase();
      if (specialCasings[lowerWord]) return specialCasings[lowerWord];
      if (i > 0 && smallWords.has(lowerWord)) {
        return lowerWord;
      }

      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [ph, code] of placeholderMap.entries()) {
    result = result.replaceAll(ph, code).replaceAll(ph.toLowerCase(), code);
  }

  return result;
}

/**
 * Converte strings numéricas de rotulagem nutricional de forma determinística
 * Reconhece separadores de milhar (1.500) vs decimais (1.40 ou 1,40)
 */
export function parseNutritionNumber(str: string): number {
  const s = str.trim();
  if (s.includes(',') && s.includes('.')) {
    return parseFloat(s.replace(/\./g, '').replace(',', '.'));
  }
  if (s.includes(',')) {
    const parts = s.split(',');
    if (parts.length === 2 && parts[1].length === 3 && parseInt(parts[0], 10) >= 1) {
      return parseFloat(parts[0] + parts[1]);
    }
    return parseFloat(s.replace(',', '.'));
  }
  if (s.includes('.')) {
    const parts = s.split('.');
    if (parts.length === 2 && parts[1].length === 3 && parseInt(parts[0], 10) >= 1) {
      return parseFloat(parts[0] + parts[1]);
    }
    return parseFloat(s);
  }
  return parseFloat(s);
}

/**
 * Extrai texto de containers HTML preservando quebras de linha e separadores de células (:),
 * impedindo concatenações indevidas que fundem nutrientes e porcentagens.
 */
export function extractStructuredText($el: cheerio.Cheerio<any>, $: cheerio.CheerioAPI): string {
  if (!$el || $el.length === 0) return '';

  if ($el.find('table tr').length > 0) {
    const rows: string[] = [];
    $el.find('table tr').each((_, tr) => {
      const cells = $(tr).find('th, td').map((_, c) => $(c).text().trim()).get().filter(Boolean);
      if (cells.length > 0) {
        rows.push(cells.join(' : '));
      }
    });
    if (rows.length > 0) return rows.join('\n');
  }

  const clone = $el.clone();
  clone.find('br').replaceWith('\n');
  clone.find('p, div, tr, li, h1, h2, h3, h4, h5, h6, section, article').each((_, el) => {
    $(el).append('\n');
  });
  clone.find('td, th').each((_, el) => {
    $(el).append(' : ');
  });
  return clone.text().split('\n').map(l => l.trim()).filter(Boolean).join('\n');
}

/**
 * Extrai o corpo textual estruturado removendo scripts e preservando separadores em blocos
 */
export function extractStructuredBodyText($: cheerio.CheerioAPI): string {
  const clone = $('body').clone();
  clone.find('script, style, noscript, svg, nav, footer, header').remove();
  clone.find('br').replaceWith('\n');
  clone.find('p, div, tr, li, h1, h2, h3, h4, h5, h6, section, article, table').each((_, el) => {
    $(el).append('\n');
  });
  clone.find('td, th').each((_, el) => {
    $(el).append(' : ');
  });
  return clone.text().split('\n').map(l => l.trim()).filter(Boolean).join('\n');
}

/**
 * Extrai Cálcio (Mín. e Máx.) de forma precisa a partir do texto de garantias
 */
export function extractCalciumPrecise(
  garText: string,
  foodType: 'SECO' | 'UMIDO' = 'SECO',
  allowDefaults = true
): { min: number; max: number | null } {
  let calcioMinPct = 0;
  let calcioMaxPct: number | null = null;

  const parseVal = (numStr: string, unitStr?: string, trailingText?: string): number => {
    const val = parseNutritionNumber(numStr);
    if (isNaN(val)) return 0;

    if (trailingText) {
      const pctMatch = trailingText.match(/^\s*(?::|\/|\(|-)?\s*(\d+(?:[\.,]\d+)?)\s*%\s*\)?/);
      if (pctMatch) {
        // Em porcentagens nutricionais (ex: "1,134%"), a vírgula/ponto é sempre separador decimal, nunca milhar!
        const pctClean = pctMatch[1].replace(',', '.');
        return parseFloat(pctClean);
      }
      if (!unitStr) {
        const uMatch = trailingText.match(/^\s*(?::|\/|\(|-)?\s*(%|g\/kg|mg\/kg|mg|g)\b/i);
        if (uMatch) unitStr = uMatch[1];
      }
    }

    const unit = (unitStr || '').toLowerCase();
    if (unit === '%') return val;
    if (unit.includes('mg')) {
      // Proteção contra erro evidente de digitação de fabricante (ex: "8 mg/kg" para Cálcio em vez de "8 g/kg" ou "8.000 mg/kg")
      // Em alimento completo para cães e gatos, cálcio e fósforo nunca são inferiores a 0.1% (1.000 mg/kg)
      if (val > 0 && val < 50) {
        return Number((val / 10).toFixed(2));
      }
      return Number((val / 10000).toFixed(4));
    }
    if (!unit && val >= 50) return Number((val / 10000).toFixed(4));
    if (unit.includes('g/kg') || unit === 'g' || (!unit && val > 5.0 && val < 50)) return Number((val / 10).toFixed(2));
    return val;
  };

  // Pré-segmenta garText inserindo quebra de linha antes de nomes de nutrientes para páginas onde todas as garantias vêm na mesma linha
  const normalizedGarText = garText.replace(
    /(?<=\S)\s+(?=(?:Umidade|Prote[íi]na|Extrato|Mat[ée]ria|C[áa]lcio|F[óo]sforo|S[óo]dio|Pot[áa]ssio|Magn[ée]sio|Taurina|Metionina|Ômega|Energia)\b)/gi,
    '\n'
  );

  const clauses = normalizedGarText
    .split(/(?:[\r\n;]+|,(?!\s*\d))/i)
    .map(c => c.trim())
    .filter(Boolean);

  const caClauses = clauses.filter(c =>
    /(?<!\b(?:de|pantotenato|iodato|carbonato|sulfato|aluminossilicato|aluminosilicato|propionato)\s+)\bc[áa]lcio\b/i.test(c)
  );

  const fullCaContext = caClauses.length > 0 ? caClauses.join(' ; ') : (() => {
    const m = normalizedGarText.match(/(?<!\b(?:de|pantotenato|iodato|carbonato|sulfato|aluminossilicato|aluminosilicato|propionato)\s+)\bc[áa]lcio\b[\s\S]{0,180}?(?=(?:f[óo]sforo|s[óo]dio|umidade|prote[íi]na|extrato|mat[ée]ria|cinzas|[\r\n]|$))/i);
    return m ? m[0] : '';
  })();

  if (fullCaContext) {
    const pcts: number[] = [];
    const pctMatches = fullCaContext.matchAll(/(\d+(?:[\.,]\d+)?)\s*%/g);
    for (const pm of pctMatches) {
      pcts.push(parseFloat(pm[1].replace(',', '.')));
    }

    // 2. Check if context has a compound min/max label: e.g. "Cálcio (mín./máx.)" or "Cálcio (mín/máx)" or "Cálcio (mín. - máx.)"
    const isCompoundMinMax = /\bm[íi]n(?:imo|\.?)?\s*[\/\-]\s*m[áa]x(?:imo|\.?)?\b/i.test(fullCaContext);

    if (isCompoundMinMax || (!/\bm[íi]n(?:imo|\.?)?\b/i.test(fullCaContext) && !/\bm[áa]x(?:imo|\.?)?\b/i.test(fullCaContext))) {
      // If there are 2 or more percentages in this line/clause, min is the smaller and max is the larger
      if (pcts.length >= 2) {
        calcioMinPct = Math.min(pcts[0], pcts[1]);
        calcioMaxPct = Math.max(pcts[0], pcts[1]);
        return { min: calcioMinPct, max: calcioMaxPct };
      }

      // Otherwise extract all numbers with possible units
      const numMatches = [...fullCaContext.matchAll(/(\d+(?:[\.,]\d+)?)\s*(?::|\/|\-)?\s*(%|g\/kg|mg\/kg|g)?/gi)];
      if (numMatches.length >= 2) {
        const after0 = fullCaContext.slice(numMatches[0].index! + numMatches[0][0].length, numMatches[0].index! + numMatches[0][0].length + 25);
        const after1 = fullCaContext.slice(numMatches[1].index! + numMatches[1][0].length, numMatches[1].index! + numMatches[1][0].length + 25);
        const v1 = parseVal(numMatches[0][1], numMatches[0][2], after0);
        const v2 = parseVal(numMatches[1][1], numMatches[1][2], after1);
        if (v1 > 0 && v2 > 0) {
          calcioMinPct = Math.min(v1, v2);
          calcioMaxPct = Math.max(v1, v2);
          return { min: calcioMinPct, max: calcioMaxPct };
        }
      }
    }

    // 3. Separate individual min and max labels (must NOT match if it's a compound mín/máx label)
    const minM = fullCaContext.match(/(?:\b(?:m[íi]n(?:imo|\.?)?|m[íi]nimo)\b)(?!\s*[\/\-]\s*m[áa]x)[^\d]*(\d+(?:[\.,]\d+)?)\s*(?::|\/|\-)?\s*(%|g\/kg|mg\/kg|g)?/i);
    const maxM = fullCaContext.match(/(?<!m[íi]n(?:imo|\.?)?\s*[\/\-]\s*)(?:\b(?:m[áa]x(?:imo|\.?)?|m[áa]ximo)\b)[^\d]*(\d+(?:[\.,]\d+)?)\s*(?::|\/|\-)?\s*(%|g\/kg|mg\/kg|g)?/i);

    if (minM) {
      const after = fullCaContext.slice(minM.index! + minM[0].length, minM.index! + minM[0].length + 25);
      calcioMinPct = parseVal(minM[1], minM[2], after);
    }
    if (maxM) {
      const after = fullCaContext.slice(maxM.index! + maxM[0].length, maxM.index! + maxM[0].length + 25);
      calcioMaxPct = parseVal(maxM[1], maxM[2], after);
    }

    if (calcioMinPct > 0 && calcioMaxPct !== null) {
      if (calcioMinPct > calcioMaxPct) {
        const tmp = calcioMinPct;
        calcioMinPct = calcioMaxPct;
        calcioMaxPct = tmp;
      }
      return { min: calcioMinPct, max: calcioMaxPct };
    }

    const rangeM = fullCaContext.match(/(\d+(?:[\.,]\d+)?)\s*(?::|\/|\-)?\s*(%|g\/kg|mg\/kg|g)?\s*(?:-|a|à|\/)\s*(\d+(?:[\.,]\d+)?)\s*(?::|\/|\-)?\s*(%|g\/kg|mg\/kg|g)?/i);
    if (rangeM) {
      const u2 = rangeM[4];
      const u1 = rangeM[2] || u2;
      const v1 = parseVal(rangeM[1], u1);
      const v2 = parseVal(rangeM[3], u2);
      calcioMinPct = Math.min(v1, v2);
      calcioMaxPct = Math.max(v1, v2);
      return { min: calcioMinPct, max: calcioMaxPct };
    }

    if (pcts.length >= 2 && calcioMinPct === 0) {
      calcioMinPct = Math.min(...pcts);
      calcioMaxPct = Math.max(...pcts);
      return { min: calcioMinPct, max: calcioMaxPct };
    }

    if (calcioMinPct === 0 && calcioMaxPct === null) {
      const singleM = fullCaContext.match(/(\d+(?:[\.,]\d+)?)\s*(?::|\/|\-)?\s*(%|g\/kg|mg\/kg|g)?/i);
      if (singleM) {
        const after = fullCaContext.slice(singleM.index! + singleM[0].length, singleM.index! + singleM[0].length + 25);
        const val = parseVal(singleM[1], singleM[2], after);
        if (/\b(?:m[áa]x(?:imo|\.?)?|m[áa]ximo)\b/i.test(fullCaContext)) {
          calcioMaxPct = val;
        } else {
          calcioMinPct = val;
        }
      }
    }
  }

  // Safety fallbacks (proibido preencher defaults artificiais em ALIMENTO_COMPLEMENTAR / petiscos / mastigáveis)
  if (!calcioMinPct) {
    const fallbackM = garText.match(/C[áa]lcio[^\n\d]*\(m[íi]n\.?\)[^\d]*(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i);
    if (fallbackM) {
      calcioMinPct = parseVal(fallbackM[1], fallbackM[2]) || (allowDefaults ? (foodType === 'UMIDO' ? 0.2 : 0.8) : 0);
    } else if (allowDefaults) {
      calcioMinPct = foodType === 'UMIDO' ? 0.2 : 0.8;
    }
  }

  if (calcioMinPct > 4.0) calcioMinPct = Number((calcioMinPct / 10).toFixed(2));
  if (calcioMaxPct && calcioMaxPct > 5.0) calcioMaxPct = Number((calcioMaxPct / 10).toFixed(2));

  return { min: calcioMinPct, max: calcioMaxPct };
}

/**
 * Constrói o nome comercial canônico para produtos GranPlus (Affinity PetCare / BRF Pet)
 * Respeita a fórmula: [Marca] [Linha] [Espécie / Porte] [Fase de Vida / Especialidade] [Sabor] [Formato se Úmido/Petisco]
 */
export function parseGranPlusCommercialName(html: string, sourceUrl: string, $: cheerio.CheerioAPI): string {
  const cleanSlug = (sourceUrl.split('/').pop() || '').toLowerCase().replace(/^-+|-+$/g, '');
  const isGato = /\/gatos\/|gato|gatos|felin/i.test(sourceUrl + ' ' + cleanSlug);
  const isPetisco = /biscoito|bifinho|snack/i.test(cleanSlug);
  const isUmido = !isPetisco && /sache|sach[êe]|pate|pat[êe]/i.test(cleanSlug);

  // Linha
  let line = 'Menu';
  if (/gourmet/i.test(cleanSlug)) line = 'Gourmet';
  else if (/performance/i.test(cleanSlug)) line = 'Performance';
  else if (/choice/i.test(cleanSlug)) line = 'Choice';
  else if (isPetisco) line = 'Snacks';

  // Espécie e Fase de Vida
  const speciePart = isGato ? 'Gatos' : 'Cães';
  let stagePart = 'Adultos';
  if (/filhote|puppy|kitten/i.test(cleanSlug)) stagePart = 'Filhotes';
  else if (/senior|s[êe]nior/i.test(cleanSlug)) stagePart = 'Sênior';

  // Porte (apenas cães)
  let sizePart = '';
  if (!isGato) {
    if (/mini|pequeno/i.test(cleanSlug) && !/medio|grande/i.test(cleanSlug)) {
      sizePart = 'Porte Mini e Pequeno';
    } else if (/medio|grande/i.test(cleanSlug) && !/mini|pequeno/i.test(cleanSlug)) {
      sizePart = 'Porte Médio e Grande';
    }
  }

  // Especialidades / Claims
  let extraClaims = '';
  if (/castrado/i.test(cleanSlug)) extraClaims += ' Castrados';
  if (/light/i.test(cleanSlug)) extraClaims += ' Light';
  if (/trato-urinario/i.test(cleanSlug)) extraClaims += ' Trato Urinário';
  if (/bola-de-pelo/i.test(cleanSlug)) extraClaims += ' Bola de Pelo';

  // Formato
  let formatPart = '';
  if (/pate|pat[êe]/i.test(cleanSlug)) formatPart = 'Patê';
  else if (/sache|sach[êe]/i.test(cleanSlug)) formatPart = 'Sachê';
  else if (/biscoito/i.test(cleanSlug)) formatPart = 'Biscoito';
  else if (/bifinho/i.test(cleanSlug)) formatPart = 'Bifinhos';

  // Sabor a partir do DOM ou Slug
  let flavor = '';
  $('h5').each((_, el) => {
    if ($(el).text().trim().toLowerCase() === 'sabor') {
      const nextTxt = $(el).parent().find('p').first().text().trim() || $(el).next().text().trim();
      if (nextTxt && !nextTxt.toLowerCase().includes('sabor')) {
        flavor = nextTxt;
      }
    }
  });

  if (!flavor) {
    if (/frango-e-arroz|frango-arroz/i.test(cleanSlug)) flavor = 'Frango e Arroz';
    else if (/carne-e-arroz|carne-arroz/i.test(cleanSlug)) flavor = 'Carne e Arroz';
    else if (/ovelha-e-arroz|ovelha-arroz/i.test(cleanSlug)) flavor = 'Ovelha e Arroz';
    else if (/salmao-e-frango|salmao-frango/i.test(cleanSlug)) flavor = 'Salmão e Frango';
    else if (/salmao-e-arroz|salmao-arroz/i.test(cleanSlug)) flavor = 'Salmão e Arroz';
    else if (/frango-e-cenoura|frango-cenoura/i.test(cleanSlug)) flavor = 'Frango e Cenoura';
    else if (/frango-e-carne|frango-carne/i.test(cleanSlug)) flavor = 'Frango e Carne';
    else if (/frango-e-peru|frango-peru/i.test(cleanSlug)) flavor = 'Frango e Peru';
    else if (/carne-e-cenoura/i.test(cleanSlug)) flavor = 'Carne e Cenoura';
    else if (/peru-e-arroz/i.test(cleanSlug)) flavor = 'Peru e Arroz';
    else if (/ovelha/i.test(cleanSlug)) flavor = 'Ovelha';
    else if (/salmao/i.test(cleanSlug)) flavor = 'Salmão';
    else if (/atum/i.test(cleanSlug)) flavor = 'Atum';
    else if (/carne-grelhada/i.test(cleanSlug)) flavor = 'Carne Grelhada';
    else if (/lombo-suino-grelhado/i.test(cleanSlug)) flavor = 'Lombo Suíno Grelhado';
    else if (/frango-assado/i.test(cleanSlug)) flavor = 'Frango Assado';
    else if (/leite/i.test(cleanSlug)) flavor = 'Leite';
    else if (/frango/i.test(cleanSlug)) flavor = 'Frango';
    else if (/carne/i.test(cleanSlug)) flavor = 'Carne';
  }

  let nameParts: string[] = ['GranPlus', line];
  if (formatPart && isPetisco) {
    nameParts = ['GranPlus', formatPart, speciePart, stagePart];
  } else if (formatPart && isUmido) {
    nameParts.push(formatPart, speciePart, stagePart);
  } else {
    nameParts.push(speciePart, stagePart);
  }

  if (sizePart) nameParts.push(sizePart);
  if (extraClaims.trim()) nameParts.push(extraClaims.trim());
  if (flavor) {
    if (!formatPart || !flavor.toLowerCase().includes(formatPart.toLowerCase())) {
      nameParts.push(`Sabor ${flavor}`);
    }
  }

  return nameParts.join(' ').replace(/\s+/g, ' ').replace('Sabor Sabor', 'Sabor').trim();
}

/**
 * Extrator universal de metadados, níveis de garantia e composição a partir do HTML oficial
 */
export function parseProductFromHtml(
  html: string,
  fallbackUrl: string = '',
  options?: { preferSecondImage?: boolean }
): ProductHtmlMetadata {
  const $ = cheerio.load(html);

  // 1. URL e Imagem Oficial
  const ogUrl = $('meta[property="og:url"]').attr('content') || '';
  const canonical = $('link[rel="canonical"]').attr('href') || '';
  let sourceUrl =
    (canonical && canonical.startsWith('http'))
      ? canonical
      : (ogUrl && ogUrl.startsWith('http'))
        ? ogUrl
        : (fallbackUrl && fallbackUrl.startsWith('http'))
          ? fallbackUrl
          : ogUrl || canonical || fallbackUrl || '';

  // Se o canonical ou og:url for a raiz do site mas o fallbackUrl tiver o caminho específico do produto
  if (
    fallbackUrl &&
    (sourceUrl.endsWith('nutrire.ind.br/') ||
      sourceUrl.endsWith('nutrire.ind.br') ||
      sourceUrl.endsWith('vbalimentos.com.br/') ||
      sourceUrl.endsWith('vbalimentos.com.br') ||
      ((fallbackUrl.includes('/produto/') || fallbackUrl.includes('/produtos/')) &&
        !sourceUrl.includes('/produto/') &&
        !sourceUrl.includes('/produtos/')))
  ) {
    sourceUrl = fallbackUrl;
  }

  // Se a URL for relativa, normaliza com o domínio do fallbackUrl ou do fabricante
  if (sourceUrl && !sourceUrl.startsWith('http')) {
    if (fallbackUrl && fallbackUrl.startsWith('http')) {
      try {
        sourceUrl = new URL(sourceUrl, fallbackUrl).href;
      } catch {
        sourceUrl = fallbackUrl;
      }
    } else if (/petlove/i.test(sourceUrl + ' ' + html)) {
      sourceUrl = `https://www.petlove.com.br${sourceUrl.startsWith('/') ? '' : '/'}${sourceUrl}`;
    }
  }

  const isGranPlus = /granplus\.com\.br/i.test(sourceUrl) || /granplus/i.test(fallbackUrl);
  const isFortbrain = /fortbrain\.com\.br/i.test(sourceUrl) || /fortbrain/i.test(fallbackUrl);
  const isNutrire = /nutrire\.ind\.br/i.test(sourceUrl) || /nutrire\.ind\.br/i.test(fallbackUrl);
  const isSpecialNutri = /specialnutri\.com\.br/i.test(sourceUrl) || /specialnutri/i.test(fallbackUrl);
  const isRacoesReis = /racoesreis\.com\.br/i.test(sourceUrl) || /racoesreis/i.test(fallbackUrl);
  const isAlisul = /alisul\.com\.br/i.test(sourceUrl) || /alisul\.com\.br/i.test(fallbackUrl);
  const isPetz = /petz\.com\.br/i.test(sourceUrl) || /petz\.com\.br/i.test(fallbackUrl);
  const isCobasi = /cobasi\.com\.br/i.test(sourceUrl) || /cobasi\.com\.br/i.test(fallbackUrl);
  const isNutrimais = /nutrimais\.ind\.br/i.test(sourceUrl) || /nutrimais/i.test(fallbackUrl);
  const isAlinutri = /alinutri\.ind\.br/i.test(sourceUrl) || /alinutri/i.test(fallbackUrl);
  const isEquilibrio = /equilibrio-petfood\.com/i.test(sourceUrl) || /equilibrio/i.test(fallbackUrl);
  const isMatsuda = /matsudapet\.com\.br/i.test(sourceUrl) || /matsudapet/i.test(fallbackUrl);
  const isGuabi = /guabinatural\.com\.br/i.test(sourceUrl) || /guabinatural/i.test(fallbackUrl);
  const isThree = /threepetfood\.com\.br/i.test(sourceUrl) || /threepetfood/i.test(fallbackUrl);
  const isPetlove = /petlove\.com\.br/i.test(sourceUrl) || /petlove/i.test(fallbackUrl);
  const isVbAlimentos = /vbalimentos\.com\.br/i.test(sourceUrl) || /vbalimentos\.com\.br/i.test(fallbackUrl);
  const isTutano = /tutanopet\.com\.br/i.test(sourceUrl) || /tutanopet\.com\.br/i.test(fallbackUrl) || /tutano/i.test(sourceUrl + ' ' + fallbackUrl);
  const isFoster = /fosterpet\.com\.br/i.test(sourceUrl) || /fosterpet\.com\.br/i.test(fallbackUrl) || /foster/i.test(sourceUrl + ' ' + fallbackUrl);
  const isDalpet = /dalpet\.com\.br/i.test(sourceUrl) || /dalpet\.com\.br/i.test(fallbackUrl) || /dalpet/i.test(sourceUrl + ' ' + fallbackUrl);
  const isOptimum = /optimumpet\.com\.br/i.test(sourceUrl) || /optimumpet/i.test(fallbackUrl);
  const isSnackOrTreat = /dental-care|snack|bifinho|biscoito|osso/i.test(sourceUrl + ' ' + fallbackUrl);

  const racoesReisCompImg = isRacoesReis
    ? $('.post-img.gallery img.big-img[alt="3"]').attr('data-src') ||
    $('.post-img.gallery img.big-img[alt="3"]').attr('src') ||
    $('.post-img.gallery .thumbs img[id="3"]').attr('data-src') ||
    $('.post-img.gallery .thumbs img[id="3"]').attr('src') ||
    $('.post-img.gallery img[data-src*="COMPOSICAO"], .post-img.gallery img[src*="COMPOSICAO"]').first().attr('data-src') ||
    $('.post-img.gallery img[data-src*="COMPOSICAO"], .post-img.gallery img[src*="COMPOSICAO"]').first().attr('src') ||
    ''
    : '';

  let imageUrl =
    (isRacoesReis
      ? $('img.big-img.active').attr('data-src') ||
      $('img.big-img').first().attr('data-src') ||
      $('.post-img img.big-img, article img.big-img').first().attr('data-src') ||
      $('.post-img.gallery img.big-img[alt="1"]').attr('data-src') ||
      $('.post-img.gallery img.big-img[alt="1"]').attr('src') ||
      $('.post-img.gallery .thumbs img[id="1"]').attr('data-src') ||
      $('.post-img.gallery .thumbs img[id="1"]').attr('src') ||
      $('.post-img.gallery img.big-img').first().attr('data-src') ||
      $('.post-img.gallery img.big-img').first().attr('src') ||
      $('.post-img img.big-img, article img.big-img').first().attr('src')
      : null) ||
    $('meta[property="og:image"]').attr('content') ||
    $('img.wp-post-image, .woocommerce-product-gallery__image img').first().attr('src') ||
    null;

  if (imageUrl && (imageUrl.startsWith('data:image/svg') || /hills-logo/i.test(imageUrl) || imageUrl.includes('seo-default') || (isSpecialNutri && imageUrl.includes('og-image')) || (isNutrimais && imageUrl.includes('og-image')))) {
    imageUrl = null;
  }

  if (isNutrimais) {
    let bImg = $('img[src*="/upload/produto/imagem/b_"]').first().attr('src');
    if (!bImg) bImg = $('img[src*="/upload/produto/imagem/"]').first().attr('src');
    if (bImg) {
      imageUrl = bImg.startsWith('http') ? bImg : `https://nutrimais.ind.br${bImg.startsWith('/') ? '' : '/'}${bImg}`;
    }
  }

  if (isAlinutri) {
    let aliImg: string | null = null;
    for (const el of $('img').toArray()) {
      const src = $(el).attr('src') || '';
      if (
        src.includes('wp-content/uploads') &&
        !/logo|icon|tabela|proteinas|ambientes|carnitina|vitaminac|fibras|bandeira|whatsapp|selo|bg-|footer|header/i.test(src)
      ) {
        aliImg = src;
        break;
      }
    }
    if (aliImg) {
      imageUrl = aliImg.startsWith('http') ? aliImg : `https://alinutri.ind.br${aliImg.startsWith('/') ? '' : '/'}${aliImg}`;
    }
  }

  if (isEquilibrio) {
    const eqImg = $('.product-details img, .content-product img, .elementor-widget-image img, img[src*="/wp-content/uploads/"]')
      .filter((_, el) => {
        const s = $(el).attr('src') || $(el).attr('data-src') || '';
        return !s.endsWith('.svg') && !s.includes('flag') && !s.includes('logo') && !s.includes('icon') && !s.includes('sitepress');
      })
      .first()
      .attr('src');
    if (eqImg) {
      imageUrl = eqImg.replace(/-\d+x\d+(\.[a-zA-Z0-9]+)$/, '$1');
    }
  }

  if (isMatsuda) {
    const matImg = $('img[src*="/uploads/produtos/"]').first().attr('src');
    if (matImg) {
      imageUrl = matImg.startsWith('http') ? matImg : `https://matsudapet.com.br${matImg.startsWith('/') ? '' : '/'}${matImg}`;
    }
  }

  if (isGuabi) {
    // Guabi Natural: As embalagens oficiais residem no Azure Blob Storage da BRF Pet
    // NÃO usar img[alt="imagem-racao"] ou /produto/*.png, pois correspondem à foto isolada do grão (kibble-box)
    const rawMatches = html.match(/(?:url=)?(https%3A%2F%2Fbrfsawebsitespet\.blob\.core\.windows\.net%2Fguabi-natural%2F[^&"'\s)]+|https:\/\/brfsawebsitespet\.blob\.core\.windows\.net\/guabi-natural\/[^"'\s)]+)/i);
    if (rawMatches) {
      let rawImg = rawMatches[1] || rawMatches[0];
      try { rawImg = decodeURIComponent(rawImg); } catch {}
      imageUrl = rawImg.replace(/\\u0026/g, '&').replace(/&amp;/g, '&').replace(/[\\"'`\s]+$/, '');
    }
  }


  if (isThree) {
    const rawMatches = html.match(/(?:url=)?(https%3A%2F%2Fbrfsawebsitespet\.blob\.core\.windows\.net%2Fthree%2F[^&"'\s)]+|https:\/\/brfsawebsitespet\.blob\.core\.windows\.net\/three\/[^"'\s)]+)/i);
    if (rawMatches) {
      let rawImg = rawMatches[1] || rawMatches[0];
      try { rawImg = decodeURIComponent(rawImg); } catch {}
      imageUrl = rawImg.replace(/\\u0026/g, '&').replace(/&amp;/g, '&').replace(/[\\"'`\s]+$/, '');
    }
  }

  if (isVbAlimentos) {
    const isExcluded = (s: string) => {
      if (!s || s.startsWith('data:')) return true;
      if (s.includes('/70x70/')) return true;
      if (s.includes('/claims/')) return true;
      if (s.includes('icone') || s.includes('/icones/')) return true;
      if (s.includes('grao') || s.includes('/graos/')) return true;
      if (s.includes('pellet') || s.includes('pellets')) return true;
      if (s.includes('mais-ou-nenos')) return true;
      if (s.includes('tabelas') || s.includes('as-tabelas')) return true;
      if (s.includes('logo') || s.includes('flags') || s.includes('selos') || s.includes('modal_') || s.includes('/marcas/') || s.includes('/banners-')) return true;
      return false;
    };

    const sliderImgs: string[] = [];
    $('.slider img, .owl-carousel img, .slider-for img, [class*="slider"] img, .produto-detalhes img').each((_, el) => {
      const s = $(el).attr('src');
      if (s) sliderImgs.push(s);
    });

    const allImgs: string[] = [];
    $('img').each((_, el) => {
      const s = $(el).attr('src');
      if (s) allImgs.push(s);
    });

    let candidate = sliderImgs.find(s => !isExcluded(s) && (s.includes('/570x500/') || s.includes('3d') || s.includes('/produtos/')));
    if (!candidate) {
      candidate = sliderImgs.find(s => !isExcluded(s));
    }
    if (!candidate) {
      candidate = allImgs.find(s => !isExcluded(s) && s.includes('/570x500/'));
    }
    if (!candidate) {
      candidate = allImgs.find(s => !isExcluded(s) && s.includes('/uploads/'));
    }

    if (candidate) {
      imageUrl = candidate.replace(/\/uploads\/thumbs\/\d+x\d+\//, '/uploads/');
      if (!imageUrl.startsWith('http')) {
        imageUrl = `https://www.vbalimentos.com.br${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
      }
    }
  }

  if (isTutano) {
    const tutanoImg = $('img[src*="/wp-content/uploads/"]')
      .filter((_, el) => {
        const s = $(el).attr('src') || '';
        return !s.includes('logo') && !s.includes('selo') && !s.includes('icon') && !s.includes('pack-tutano') && !s.includes('cropped-') && !s.includes('emoji');
      })
      .first()
      .attr('src');

    if (tutanoImg) {
      imageUrl = tutanoImg.replace(/-\d+x\d+(\.[a-zA-Z]+)$/, '$1');
    }
  }

  if (isFoster) {
    let fosterImg = $('.woocommerce-product-gallery__image img, img.wp-post-image, .elementor-widget-woocommerce-product-images img')
      .first()
      .attr('src');
    if (!fosterImg) {
      fosterImg = $('img[src*="/wp-content/uploads/"]')
        .filter((_, el) => {
          const s = $(el).attr('src') || '';
          return !s.includes('logo') && !s.includes('selo') && !s.includes('icon') && !s.includes('cropped-') && !s.includes('about') && !s.includes('cat-looking');
        })
        .first()
        .attr('src');
    }
    if (fosterImg) {
      imageUrl = fosterImg.replace(/-scaled(-\d+x\d+)?\./i, '.').replace(/-\d+x\d+\./i, '.');
    }
  }

  if (!imageUrl && isSpecialNutri) {
    const specialNutriImg =
      $('img[src*="/arquivos/images/produtos/"]').first().attr('src') ||
      $('img[data-src*="/arquivos/images/produtos/"]').first().attr('data-src');
    if (specialNutriImg) {
      imageUrl = specialNutriImg.startsWith('http')
        ? specialNutriImg
        : `https://specialnutri.com.br${specialNutriImg.startsWith('/') ? '' : '/'}${specialNutriImg}`;
    }
  }

  if (isAlisul) {
    const cleanUrl = (sourceUrl || fallbackUrl || '').replace(/\/$/, '') + '/';
    const alisulMap = alisulBestImages as Record<string, string>;
    const alisulImg = alisulMap[cleanUrl] || alisulMap[cleanUrl.replace(/\/$/, '')];
    if (alisulImg) {
      imageUrl = alisulImg;
    }
  }

  if (isCobasi && imageUrl) {
    imageUrl = imageUrl.replace(/-\d+-\d+\//, '-1500-1500/');
  }

  if (!imageUrl || imageUrl.includes('seo-default') || /specialcat\.com\.br|specialdog\.com\.br|farmina\.com/i.test(sourceUrl)) {
    if (/farmina\.com/i.test(sourceUrl)) {
      const farminaImg = $('img[src*="/fotoprodotti/"]')
        .filter((_, el) => {
          const src = $(el).attr('src') || '';
          return !src.includes('/icone/') && !src.includes('banner') && !src.includes('89x89');
        })
        .first()
        .attr('src');
      if (farminaImg) {
        imageUrl = farminaImg.startsWith('http') ? farminaImg : 'https://www.farmina.com' + farminaImg;
      }
    } else {
      const specialImg = $('img[src*="/assets/uploads/produtos/"]')
        .filter((_, el) => {
          const src = $(el).attr('src') || '';
          return !src.includes('/beneficios/') && !src.includes('/recomendacoes/');
        })
        .first()
        .attr('src');
      if (specialImg) imageUrl = specialImg;
    }
  }

  if (!imageUrl && /biofreshpet\.com\.br/i.test(sourceUrl)) {
    const blobMatch = html.match(/https:\/\/brfsawebsitespet\.blob\.core\.windows\.net\/bio-fresh\/[^\"]+?\.(?:jpg|png|webp|jpeg)[^\"]*?(?:sig=|sig%3D|sv=)[^\"]*/i);
    if (blobMatch) {
      imageUrl = blobMatch[0]
        .replace(/\\u0026/g, '&')
        .replace(/&amp;/g, '&')
        .replace(/[\\]+$/, '')
        .trim();
    }
    if (!imageUrl) {
      const eanMatch =
        html.match(/\"name\":\"C[óo]digo do produto\"[^\}]*?\"content\":\"(\d+)\"/i) ||
        html.match(/seuproduto360\.com\.br\/brf\/(\d+)\//);
      if (eanMatch) {
        imageUrl = `https://seuproduto360.com.br/brf/${eanMatch[1]}/miniatura.jpg`;
      }
    }
  }

  // 1b-2. Extração GranPlus (Affinity PetCare / BRF Pet Azure Blob)
  if (!imageUrl && isGranPlus) {
    // 1. Tenta extrair primeiro de tags <img> do Next.js
    $('img').each((_, el) => {
      if (imageUrl) return;
      const src = $(el).attr('src') || $(el).attr('data-src') || '';
      if (src.includes('brfsawebsitespet.blob.core.windows.net')) {
        const nextUrlMatch = src.match(/url=([^&]+)/i);
        if (nextUrlMatch) {
          let decoded = decodeURIComponent(nextUrlMatch[1]);
          if (decoded.includes('%')) {
            try { decoded = decodeURIComponent(decoded); } catch { }
          }
          imageUrl = decoded;
        } else {
          imageUrl = src;
        }
      }
    });

    // 2. Fallback por regex no HTML / __NEXT_DATA__
    if (!imageUrl) {
      const granBlobMatches = html.match(/(?:url=)?(https%3A%2F%2Fbrfsawebsitespet\.blob\.core\.windows\.net%2Fgran-plus%2F[^&\"\'\s\)]+|https:\\?\/\\?\/brfsawebsitespet\.blob\.core\.windows\.net\/gran-plus\/[^\s"'<>]+)/gi);
      if (granBlobMatches && granBlobMatches.length > 0) {
        // Prefere imagem que contenha .png ou o último match relevante
        let rawImg = granBlobMatches[0];
        if (granBlobMatches.length > 1 && options?.preferSecondImage) {
          rawImg = granBlobMatches[1];
        }
        if (rawImg.includes('%3A')) {
          try { rawImg = decodeURIComponent(rawImg); } catch { }
          if (rawImg.includes('%3A')) {
            try { rawImg = decodeURIComponent(rawImg); } catch { }
          }
        }
        imageUrl = rawImg;
      }
    }

    if (imageUrl) {
      imageUrl = imageUrl
        .replace(/\\u0026/g, '&')
        .replace(/&amp;/g, '&')
        .replace(/\\\//g, '/')
        .replace(/[\\"'`\s]+$/, '');
    }
  }

  // 1c. Extração Royal Canin
  const isRoyalCanin = /royalcanin\.com/i.test(sourceUrl);
  if (!imageUrl && isRoyalCanin) {
    const rcHeroImg = $('[class*="ProductImages"] img, [class*="DAMImage"] img, [data-testid="product-image"] img')
      .filter((_, el) => {
        const src = $(el).attr('src') || $(el).attr('data-src') || '';
        return (
          (src.includes('weshare') || src.includes('aprimocdn')) &&
          !src.includes('topnav') &&
          !src.includes('couch') &&
          !src.includes('emblematic') &&
          !src.includes('fa1fdb76') &&
          !src.includes('087a2034')
        );
      })
      .first()
      .attr('src');
    if (rcHeroImg) {
      imageUrl = rcHeroImg;
    } else {
      const anyRcImg = $('img')
        .filter((_, el) => {
          const alt = $(el).attr('alt') || '';
          const src = $(el).attr('src') || $(el).attr('data-src') || '';
          return (
            (src.includes('weshare') || src.includes('aprimocdn')) &&
            alt.length > 5 &&
            !src.includes('topnav') &&
            !src.includes('couch') &&
            !src.includes('emblematic') &&
            !src.includes('fa1fdb76') &&
            !src.includes('087a2034')
          );
        })
        .first()
        .attr('src');
      if (anyRcImg) imageUrl = anyRcImg;
    }
  }

  // 1d. Extração Purina (Pro Plan, ONE, Cat Chow, Friskies, Fancy Feast, Dog Chow)
  if (/purina\.com\.br/i.test(sourceUrl)) {
    if (options?.preferSecondImage) {
      const secondThumb =
        $('.internal-products-thumbnails img').eq(1).attr('src') ||
        $('.internal-products-card-carousel img').eq(2).attr('src') ||
        $('.internal-products-card-carousel img').eq(1).attr('src');
      if (secondThumb) {
        imageUrl = secondThumb.startsWith('http') ? secondThumb : 'https://purina.com.br' + secondThumb;
      }
    }
    if (!imageUrl || imageUrl.includes('seo-default')) {
      const purinaHero =
        $('img[src*="_FRENTE"]').first().attr('src') ||
        $('.internal-products-card-carousel img, .product-zoom img').first().attr('src') ||
        $('.internal-products-thumbnails img').first().attr('src') ||
        $('main img[src*="/sites/default/files/"]').first().attr('src');
      if (purinaHero) {
        imageUrl = purinaHero.startsWith('http') ? purinaHero : 'https://purina.com.br' + purinaHero;
      }
    }
  }

  // 1e. Extração Pedigree (Mars Petcare)
  if (!imageUrl && /pedigree\.com\.br/i.test(sourceUrl)) {
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const json = JSON.parse($(el).html() || '{}');
        const graph = json['@graph'] || [json];
        for (const item of graph) {
          if (item['@type'] === 'Product' && Array.isArray(item.image) && item.image.length > 0) {
            const frenteImg = item.image.find((img: any) => /frente/i.test(img.url || '')) || item.image[0];
            if (frenteImg?.url) {
              imageUrl = frenteImg.url;
              return false;
            }
          }
        }
      } catch { }
    });
    if (!imageUrl) {
      const pedImg = $('img[src*="Frente"], img[src*="frente"], .productDetail img, .product-card-inner img').first().attr('src');
      if (pedImg) imageUrl = pedImg.startsWith('http') ? pedImg : 'https://www.pedigree.com.br' + pedImg;
    }
  }

  // 1f. Extração Pet Food Solution (ProHealth, Qualiday, AllCats, Special Croc)
  const isPetFoodSolution = /petfoodsolution\.com\.br/i.test(sourceUrl);
  if (!imageUrl && isPetFoodSolution) {
    const pfsImg = $('img')
      .filter((_, el) => {
        const s = $(el).attr('src') || '';
        return /full-|testeira|banner-castrados/i.test(s) && !s.includes('mobile');
      })
      .first()
      .attr('src');
    if (pfsImg) {
      imageUrl = pfsImg.startsWith('http') ? pfsImg : 'https://www.petfoodsolution.com.br/br/' + pfsImg.replace(/^\//, '');
    }
  }

  // 1g. Extração Hill's Pet Nutrition (Science Diet / Prescription Diet)
  const isHills = /hillspet\.com\.br/i.test(sourceUrl);
  if (isHills) {
    let hillsPackshot: string | null = null;

    // 1. Imagem sticky oficial do produto (packshot transparente isolado)
    const stickyImg = $('.product-sticky-image').attr('src') || $('img.product-sticky-image').attr('src');
    if (stickyImg && !/hills-logo|logo/i.test(stickyImg)) {
      hillsPackshot = stickyImg;
    }

    // 2. Imagens com "packshot" no atributo alt
    if (!hillsPackshot) {
      const packshots: string[] = [];
      $('img').each((_, el) => {
        const src = $(el).attr('src') || '';
        const alt = $(el).attr('alt') || '';
        if (/packshot/i.test(alt) && !/hills-logo|logo|icon/i.test(alt) && !/hills-logo/i.test(src)) {
          if (!packshots.includes(src)) packshots.push(src);
        }
      });
      if (packshots.length > 0) {
        hillsPackshot = (options?.preferSecondImage && packshots.length > 1) ? packshots[1] : packshots[0];
      }
    }

    // 3. Imagens do carrossel principal (swiper desktop)
    if (!hillsPackshot) {
      const swiperImg = $('.swiper-image-desktop').first().attr('src');
      if (swiperImg && !/hills-logo|logo/i.test(swiperImg)) {
        hillsPackshot = swiperImg;
      }
    }

    // 4. Qualquer imagem PXM DAM que não seja logo/ícone
    if (!hillsPackshot) {
      $('img').each((_, el) => {
        const src = $(el).attr('src') || '';
        const alt = $(el).attr('alt') || '';
        if ((src.includes('pxmshare') || src.includes('pim/hills')) && !/hills-logo|logo|icon/i.test(alt) && !/hills-logo/i.test(src)) {
          if (!hillsPackshot) hillsPackshot = src;
        }
      });
    }

    if (hillsPackshot) {
      imageUrl = hillsPackshot;
    }
  }

  // 1h. Extração Nutrire (Select by Monello, Monello, Birbo, Bolt, Bandit, Bancat, Monello Bites)
  if (!imageUrl && isNutrire) {
    let nutImg = $('.product-detail .illustration img[src*=".webp"]').first().attr('src');
    if (!nutImg) {
      const illImgs = $('.product-detail .illustration img')
        .map((_, el) => $(el).attr('src'))
        .get()
        .filter(s => s && !s.includes('stamps.png') && !s.includes('assets/'));
      if (illImgs.length >= 3) {
        nutImg = illImgs[2];
      } else if (illImgs.length > 0) {
        nutImg = illImgs[illImgs.length - 1];
      }
    }
    if (!nutImg) {
      nutImg =
        $('.product-detail img[src*=".webp"]').first().attr('src') ||
        $('img[src*="/images/"][src*=".webp"]').first().attr('src') ||
        $('img[src*="/images/"]').last().attr('src');
    }
    if (nutImg) {
      imageUrl = nutImg.startsWith('http')
        ? nutImg
        : `https://www.nutrire.ind.br${nutImg.startsWith('/') ? '' : '/'}${nutImg}`;
    }
  }

  // 1i. Extração Special Nutri
  if (!imageUrl && isSpecialNutri) {
    const specialNutriImg =
      $('img[src*="/arquivos/images/produtos/"]').first().attr('src') ||
      $('img[data-src*="/arquivos/images/produtos/"]').first().attr('data-src');
    if (specialNutriImg) {
      imageUrl = specialNutriImg.startsWith('http')
        ? specialNutriImg
        : `https://specialnutri.com.br${specialNutriImg.startsWith('/') ? '' : '/'}${specialNutriImg}`;
    }
  }

  if (isAlisul) {
    const cleanUrl = (sourceUrl || fallbackUrl || '').replace(/\/$/, '') + '/';
    const alisulMap = alisulBestImages as Record<string, string>;
    const alisulImg = alisulMap[cleanUrl] || alisulMap[cleanUrl.replace(/\/$/, '')];
    if (alisulImg) {
      imageUrl = alisulImg;
    }
  }

  if (isCobasi && imageUrl) {
    imageUrl = imageUrl.replace(/-\d+-\d+\//, '-1500-1500/');
  }

  if (isPetlove) {
    let pImg = $('img[src*="/images/products/"][src*="/product/"]').first().attr('src') ||
      $('meta[property="og:image"]').attr('content') ||
      $('img[src*="/images/products/"]').first().attr('src');
    if (pImg) {
      imageUrl = pImg.replace(/\/product\/|\/mini\//, '/original/');
    }
  }

  // Normalização de URL relativa para absoluta se necessário
  if (imageUrl && !imageUrl.startsWith('http') && sourceUrl.startsWith('http')) {
    try {
      const urlObj = new URL(sourceUrl);
      imageUrl = `${urlObj.origin}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
    } catch { }
  }

  // 1b. Extração Wix Warmup Data (Quatree Pet / Granvita)
  const isQuatree = /quatreepet\.com\.br/i.test(sourceUrl);
  let quatreeLine = 'Quatree';
  if (/supreme/i.test(sourceUrl) && /sache/i.test(sourceUrl)) quatreeLine = 'Quatree Supreme Úmido';
  else if (/sache/i.test(sourceUrl)) quatreeLine = 'Quatree Supreme Úmido';
  else if (/supreme/i.test(sourceUrl)) quatreeLine = 'Quatree Supreme';
  else if (/life/i.test(sourceUrl)) quatreeLine = 'Quatree Life';
  else if (/select/i.test(sourceUrl)) quatreeLine = 'Quatree Select';
  else if (/gourmet/i.test(sourceUrl)) quatreeLine = 'Quatree Gourmet';
  else if (/nugget|snack/i.test(sourceUrl)) quatreeLine = 'Quatree Snacks';
  else if (/miaow/i.test(sourceUrl)) quatreeLine = 'Quatree Miaow';

  let quatreeCompText = '';
  let quatreeGarText = '';
  let quatreeTitleProduct = '';
  let quatreeFlavor = '';
  let quatreeWixImg = '';
  let quatreeAnimalType = '';

  const safeDecode = (str: string): string => {
    try { return decodeURIComponent(str); } catch { return str; }
  };

  if (isQuatree) {
    const warmup = $('#wix-warmup-data').text();
    const targetSlug = safeDecode(sourceUrl.split('/').pop() || '').toLowerCase();
    if (warmup) {
      try {
        const data = JSON.parse(warmup);
        const collections = data.appsWarmupData?.dataBinding?.dataStore?.recordsByCollectionId;
        for (const [colName, records] of Object.entries(collections || {})) {
          for (const [recId, rec] of Object.entries(records as any)) {
            const r = rec as any;
            const matchSlug = Object.values(r).some((v: any) => {
              if (typeof v !== 'string') return false;
              const decodedV = safeDecode(v).toLowerCase();
              return decodedV.includes(`/${targetSlug}`) || decodedV.endsWith(targetSlug);
            });
            if (matchSlug) {
              quatreeTitleProduct = r.tituloProduto || r.ttuloProduto || r.nomeProduto || r.title || r.nome || '';
              // Ignora quando o title do registro for apenas o código técnico ou slug
              if (quatreeTitleProduct.toLowerCase() === targetSlug || /^q[a-z0-9\+]+$/i.test(quatreeTitleProduct)) {
                quatreeTitleProduct = '';
              }
              quatreeFlavor = r.sabor || '';
              quatreeCompText = r.composicaoBasica || r.composioBsica || r.composio || r.composicao || '';
              quatreeGarText = r.niveisDeGarantia || r.nveisDeGarantia || r.niveisGarantia || '';
              quatreeWixImg = r.packFrente || r.packfrente || r.packf || '';
              if (Array.isArray(r.coOuGato)) quatreeAnimalType = r.coOuGato.join(' ');
              else if (typeof r.pet === 'string') quatreeAnimalType = r.pet;
              else if (Array.isArray(r.tipo)) quatreeAnimalType = r.tipo.join(' ');
              else if (typeof r.tipo === 'string') quatreeAnimalType = r.tipo;
              break;
            }
          }
          if (quatreeCompText && quatreeGarText) break;
        }
      } catch (e) { }
    }

    if (!quatreeCompText) {
      const m = html.match(/\"(?:composicaoBasica|composioBsica|composio|composicao)\":\s*\"([^\"]+)\"/i);
      if (m) {
        try { quatreeCompText = JSON.parse('"' + m[1] + '"'); } catch { quatreeCompText = m[1]; }
      }
    }
    if (!quatreeGarText) {
      const m = html.match(/\"(?:niveisDeGarantia|nveisDeGarantia|niveisGarantia)\":\s*\"([^\"]+)\"/i);
      if (m) {
        try { quatreeGarText = JSON.parse('"' + m[1] + '"'); } catch { quatreeGarText = m[1]; }
      }
    }

    // Fallback para páginas como nova-quatree-carne (DOM estático)
    if (!quatreeCompText || !quatreeGarText) {
      let currentSection = '';
      const bodyElements: string[] = [];
      $('p, span, h2, h3, h4').each((_, el) => {
        const t = $(el).clone().children().remove().end().text().trim();
        if (t) bodyElements.push(t);
      });
      for (const line of bodyElements) {
        if (/COMPOSI[ÇC][ÃA]O\s*B[ÁA]SICA/i.test(line)) {
          currentSection = 'COMP';
          continue;
        } else if (/N[ÍI]VEIS\s*DE\s*GARANTIA/i.test(line)) {
          currentSection = 'GAR';
          continue;
        } else if (/ENRIQUECIMENTO|GUIA\s*ALIMENTAR|TABELA/i.test(line)) {
          currentSection = '';
        }

        if (currentSection === 'COMP' && !quatreeCompText && line.length > 50) {
          quatreeCompText = line;
        } else if (currentSection === 'GAR' && line.length > 3) {
          quatreeGarText += (quatreeGarText ? '\n' : '') + line;
        }
      }
    }

    // Resolução da Imagem Oficial Quatree
    if (quatreeWixImg) {
      const m = quatreeWixImg.match(/wix:image:\/\/v1\/([^\/#?]+)/);
      if (m) imageUrl = `https://static.wixstatic.com/media/${m[1]}`;
    }
    if (!imageUrl || imageUrl.includes('default') || imageUrl.includes('11062b')) {
      $('img').each((_, el) => {
        const src = $(el).attr('src') || '';
        if (/PACK|PACKSHOTS|QGourmet|MIAOW/i.test(src) && !/verso|REC|TRANSI/i.test(src)) {
          imageUrl = src;
          return false;
        }
      });
    }
  }

  // 2. Nome Comercial e Slug
  let rawName = '';
  if (isGranPlus) {
    rawName = parseGranPlusCommercialName(html, sourceUrl, $);
  } else if (/specialcat\.com\.br|specialdog\.com\.br/i.test(sourceUrl)) {
    rawName =
      $('h1.font18, h1.fontsite-bold2').last().text().trim() ||
      $('meta[property="og:title"]').attr('content') ||
      '';
  } else if (/premierpet\.com\.br/i.test(sourceUrl)) {
    // PremierPet: og:title is often duplicated/generic across variations, priority to specific h1/breadcrumb
    rawName =
      $('h1.title').first().text().trim() ||
      $('.breadcrumb_last').first().text().trim() ||
      $('h1').first().text().trim() ||
      $('meta[property="og:title"]').attr('content') ||
      '';
  } else if (/farmina\.com/i.test(sourceUrl)) {
    const titleTag = $('title').text().trim();
    const parts = titleTag.split(/\s*-\s*/);
    if (parts.length >= 3) {
      const linePart = parts[2].trim();
      const prodPart = parts.slice(3).join(' ').trim();
      if (prodPart.toLowerCase().startsWith(linePart.toLowerCase())) {
        rawName = prodPart;
      } else if (prodPart) {
        rawName = `${linePart} ${prodPart}`;
      } else {
        rawName = linePart;
      }
    } else {
      rawName = $('h1').first().text().replace(/Informa[çc][õo]es\s+Nutricionais/i, '').trim();
    }
  } else if (/biofreshpet\.com\.br/i.test(sourceUrl)) {
    let h1 = $('h1').first().text().replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();
    if (!h1.toLowerCase().startsWith('biofresh')) {
      h1 = `Biofresh ${h1}`;
    }
    const pushRegex = /self\.__next_f\.push\(\[1,\s*\"([\s\S]*?)\"\]\)/g;
    let chunk;
    let flightText = '';
    while ((chunk = pushRegex.exec(html)) !== null) {
      try {
        flightText += JSON.parse('"' + chunk[1] + '"');
      } catch {
        flightText += chunk[1];
      }
    }
    const subMatch = flightText.match(/\"name\":\"Subt[íi]tulo\"[^\}]*?\"content\":\"([^\"]+)\"/i);
    let sub = subMatch ? subMatch[1].trim() : '';
    if (!sub) {
      const badge = $('[class*="bg-custom-pink"], [class*="bg-custom-green"]').first().text().trim();
      if (badge && badge !== 'Lançamento') sub = badge;
    }
    if (sub && !h1.toLowerCase().includes(sub.toLowerCase())) {
      rawName = `${h1} ${sub}`;
    } else {
      rawName = h1;
    }
  } else if (isQuatree) {
    let namePart = quatreeTitleProduct;
    if (!namePart) {
      if (/nugget/i.test(sourceUrl)) {
        namePart = `Nuggets Bola de Pelo`;
      } else if (/miaow/i.test(sourceUrl)) {
        namePart = `Petisco Cremoso para Gatos`;
      } else {
        const ogTitle = $('meta[property="og:title"]').attr('content') || $('title').text() || '';
        namePart = ogTitle
          .replace(/Nova Quatree Carne\s*\|\s*/i, 'Carne ')
          .replace(/Quatree Pet\s*\|\s*/i, '')
          .replace(/QUATREE GOURMET\s*\|\s*/i, '')
          .replace(/QUATREE SUPREME\s*\|\s*/i, '')
          .replace(/QUATREE SELECT\s*\|\s*/i, '')
          .replace(/QUATREE LIFE\s*\|\s*/i, '')
          .replace(/MIAOW\s*\|\s*Quatree Pet/i, 'Petisco Cremoso para Gatos')
          .replace(/NUGGETS/i, 'Nuggets Bola de Pelo')
          .replace(/\s*\|\s*/g, ' - ')
          .replace(/([A-ZÀ-ÿ])MIX\b/gi, '$1 MIX')
          .replace(/\s+/g, ' ')
          .trim();
      }
    }

    // Se o sabor estiver colado no final do nome (ex: GATOS ADULTOSPEIXE)
    if (quatreeFlavor) {
      const flavRegex = new RegExp(`(${quatreeFlavor})$`, 'i');
      if (flavRegex.test(namePart)) {
        namePart = namePart.replace(flavRegex, ' $1');
      }
    }

    if (!namePart.toLowerCase().includes('quatree')) {
      rawName = `${quatreeLine} ${namePart}`;
    } else {
      rawName = namePart;
    }
    if (quatreeFlavor && !rawName.toLowerCase().includes(quatreeFlavor.toLowerCase()) && !/mix|carne|frango|peixe|salm[ãa]o/i.test(rawName)) {
      rawName = `${rawName} ${quatreeFlavor}`;
    }
    rawName = rawName.replace(/Quatree Miaow Miaow/gi, 'Quatree Miaow');
    rawName = rawName.replace(/,([a-zA-ZÀ-ÿ])/g, ', $1');
  } else if (isRoyalCanin) {
    let rcName = $('h1').first().text().trim();
    if (!rcName) {
      rcName = $('meta[property="og:title"]').attr('content') || $('title').text().replace(/\|\s*Royal Canin.*$/i, '').trim();
    }
    if (rcName && !rcName.toLowerCase().includes('royal canin')) {
      rcName = 'Royal Canin ' + rcName;
    }
    rawName = rcName;
  } else if (/purina\.com\.br/i.test(sourceUrl)) {
    let pName = $('h1').first().text().replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();
    if (!pName) {
      pName = $('title').text().replace(/\|\s*Purina.*$/i, '').trim() || $('meta[property="og:title"]').attr('content') || '';
    }
    rawName = pName;
  } else if (isPetFoodSolution) {
    const cleanPfsSlug = (sourceUrl.split('/').pop() || '').toLowerCase();
    if (/qualidayprolife-caes-filhotesrp/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Indoor Cães Filhotes Raças Pequenas Frango, Batata-Doce e Romã';
    } else if (/qualidayprolife-caes-adultorp/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Indoor Cães Adultos Raças Pequenas Frango, Batata-Doce e Cúrcuma';
    } else if (/qualidayprolife-caes-lightrp/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Indoor Cães Adultos Castrados Light Raças Pequenas Frango, Batata-Doce e Gengibre';
    } else if (/qualidayprolife-caes-seniorrp/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Indoor Cães Sênior Raças Pequenas Frango, Batata-Doce e Romã';
    } else if (/qualidayprolife-caes-filhotesrm/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Cães Filhotes Raças Médias Frango, Batata-Doce e Romã';
    } else if (/qualidayprolife-caes-adultorm/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Cães Adultos Raças Médias Frango, Batata-Doce e Cúrcuma';
    } else if (/qualidayprolife-caes-lightrm/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Cães Adultos Castrados Light Raças Médias Frango, Batata-Doce e Gengibre';
    } else if (/qualidayprolife-caes-seniorrm/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Cães Sênior Raças Médias Frango, Batata-Doce e Romã';
    } else if (/qualidayprolife-caes-umidos-frangovegetais/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Cães Adultos Frango e Vegetais Sachê';
    } else if (/qualidayprolife-caes-umidos-peruvegetais/i.test(cleanPfsSlug)) {
      rawName = 'Qualiday Prolife Cães Adultos Peru e Vegetais Sachê';
    } else if (/allcanis-filhote/i.test(cleanPfsSlug)) {
      rawName = 'AllCanis Cães Filhotes Frango, Carne e Arroz';
    } else if (/allcanis-adultorp/i.test(cleanPfsSlug)) {
      rawName = 'AllCanis Cães Adultos Raças Pequenas Frango, Carne e Arroz';
    } else if (/allcanis-adulto/i.test(cleanPfsSlug)) {
      rawName = 'AllCanis Cães Adultos Frango, Carne e Arroz';
    } else if (/allcanis-lightrp/i.test(cleanPfsSlug)) {
      rawName = 'AllCanis Cães Adultos Castrados Light Raças Pequenas Frango e Arroz';
    } else if (/allcanis-lightrm/i.test(cleanPfsSlug)) {
      rawName = 'AllCanis Cães Adultos Castrados Light Raças Médias e Grandes Frango e Arroz';
    } else if (/allcanis-seniorrp/i.test(cleanPfsSlug)) {
      rawName = 'AllCanis Cães Sênior Raças Pequenas Frango, Carne e Arroz';
    } else if (/allcanis-seniorrmg/i.test(cleanPfsSlug)) {
      rawName = 'AllCanis Cães Sênior Raças Médias e Grandes Frango, Carne e Arroz';
    } else if (/croc-caes-filhote/i.test(cleanPfsSlug)) {
      rawName = 'Special Croc Cães Filhotes Sabor Carne';
    } else if (/croc-caes-adulto/i.test(cleanPfsSlug)) {
      rawName = 'Special Croc Cães Adultos Sabor Carne';
    } else if (/croc-gatos-castrados/i.test(sourceUrl)) {
      rawName = 'Special Croc Gatos Castrados';
    } else if (/prohealth-caes-filhotesrp/i.test(sourceUrl)) {
      rawName = 'ProHealth Cães Filhotes Raças Pequenas';
    } else {
      let t = $('title').text().replace(/\|\s*Pet\s*Food\s*Solution.*$/i, '').trim();
      t = t.replace(/\s*-\s*/g, ' ');
      t = t.replace(/\bQualyday\b/gi, 'Qualiday');
      t = t.replace(/\bFilhote\b/gi, 'Filhotes');
      t = t.replace(/\bCastrado\b/gi, 'Castrados');
      t = t.replace(/\bAdulto\b/gi, 'Adultos');
      if (/qualiday\s*prolife/i.test(t)) {
        if (!/gatos\s*adultos/i.test(t)) {
          t = t.replace(/qualiday\s*prolife/i, 'Qualiday Prolife Gatos Adultos Sabor');
        }
        if (!/pouch|úmido/i.test(t)) {
          t = `${t} Pouch`;
        }
      }
      rawName = t;
    }
  } else if (isHills) {
    let hName = $('h1').first().text().replace(/\s+/g, ' ').trim();
    if (!hName) {
      const metaDesc = $('meta[name="description"]').attr('content') || '';
      const m1 = metaDesc.match(/cães\s+(Hill[’']?s\s+[^é\.\,]+?)(?:\s+é\s+um\s+alimento|\.|\,|$)/i);
      if (m1) {
        hName = m1[1].trim();
      } else {
        const m2 = metaDesc.match(/(Hill[’']?s\s+[^é\.\,]+?)(?:\s+é\s+uma\s+ração|\s+é\s+um\s+alimento|\.|\,|$)/i);
        if (m2) {
          hName = m2[1].trim();
        }
      }
    }
    if (!hName) {
      const slug = sourceUrl.split('/').pop() || '';
      if (slug.includes('wd-glucose-management')) {
        hName = "Hill's Prescription Diet w/d Glucose Management Cães";
      } else {
        hName = slug.replace(/-dry|-canned|-can|-stew/gi, '').replace(/\b(?:sd|pd)-/g, '').split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      }
    }

    const isPrescription = /prescription-diet|\/pd-/i.test(sourceUrl);
    const brandName = isPrescription ? "Hill's Prescription Diet" : "Hill's Science Diet";
    const isCanned = /-canned|-can\b|-stew/i.test(sourceUrl) || (!/-dry/i.test(sourceUrl) && /Alimento em Lata|Alimento Úmido/i.test(hName));

    let nameSuffix = hName
      .replace(/^Hill[’']?s\s+(?:Prescription|Science)\s+Diet\s+/i, '')
      .replace(/^Lata\s+/i, '')
      .replace(/\s*-\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    let finalName = `${brandName} ${nameSuffix}`;
    if (isCanned && !/lata|úmido|guisado|stew/i.test(finalName)) {
      finalName += ' Lata';
    }
    rawName = finalName
      .replace(/para Cães e Gatos/i, 'Cães e Gatos')
      .replace(/para Cães Adultos/i, 'Cães Adultos')
      .replace(/para Cães Idosos/i, 'Cães Idosos')
      .replace(/para Cães Filhotes/i, 'Cães Filhotes')
      .replace(/para Cães/i, 'Cães')
      .replace(/Cães\s+Cães/i, 'Cães')
      .replace(/\s+/g, ' ')
      .trim();
  } else if (isNutrire) {
    let nutTitle =
      $('.product-detail .text h3').first().text().replace(/\s+/g, ' ').trim() ||
      $('h1').first().text().replace(/\s+/g, ' ').trim() ||
      $('meta[property="og:title"]').attr('content') ||
      '';

    // Normaliza hífens longos e travessões
    nutTitle = nutTitle.replace(/[–—]/g, ' ').replace(/\s+/g, ' ').trim();

    // 1. Select by Monello
    nutTitle = nutTitle.replace(/Select\s+By\s+Monello/gi, 'Select by Monello');

    // 2. Monello Especial
    nutTitle = nutTitle.replace(/Monello\s+Especial/gi, 'Monello Especial');

    // 3. Birbo
    if (/^Birbo\s+/i.test(nutTitle)) {
      const isCatBirbo = /gatos?/i.test(nutTitle) || /gatos?/i.test(sourceUrl);
      if (!isCatBirbo && !/c[ãa]es/i.test(nutTitle)) {
        if (/filhote/i.test(nutTitle)) {
          nutTitle = nutTitle.replace(/^Birbo\s+Filhotes/i, 'Birbo Cães Filhotes');
        } else if (/ra[çc]as\s*pequenas/i.test(nutTitle)) {
          nutTitle = nutTitle.replace(/^Birbo\s+Ra[çc]as\s+Pequenas/i, 'Birbo Cães Adultos Raças Pequenas');
        } else if (/carne/i.test(nutTitle)) {
          nutTitle = nutTitle.replace(/^Birbo\s+Carne/i, 'Birbo Cães Adultos Sabor Carne');
        } else if (/cordeiro/i.test(nutTitle)) {
          nutTitle = nutTitle.replace(/^Birbo\s+Cordeiro\s*(?:&|e)\s*Vegetais/i, 'Birbo Cães Adultos Cordeiro e Vegetais');
        } else if (/tradicional/i.test(nutTitle)) {
          nutTitle = nutTitle.replace(/^Birbo\s+Tradicional/i, 'Birbo Cães Adultos Tradicional');
        } else {
          nutTitle = nutTitle.replace(/^Birbo\s+/i, 'Birbo Cães Adultos ');
        }
      } else if (isCatBirbo) {
        if (/blend/i.test(nutTitle)) {
          nutTitle = nutTitle.replace(/^Birbo\s+Gatos\s+Blend/i, 'Birbo Gatos Adultos Blend');
        } else if (/peru/i.test(nutTitle)) {
          nutTitle = nutTitle.replace(/^Birbo\s+Gatos\s+Peru/i, 'Birbo Gatos Adultos Sabor Peru');
        }
      }
    }

    // 4. Bolt
    if (/^Bolt$/i.test(nutTitle) || /^Bolt\s+Mais$/i.test(nutTitle) || /bolt-caes/i.test(sourceUrl)) {
      nutTitle = 'Bolt Cães Adultos';
    }

    // 5. Bandit
    if (/^Bandit$/i.test(nutTitle) || /bandit-caes/i.test(sourceUrl)) {
      nutTitle = 'Bandit Cães Adultos';
    }

    // 6. Bancat
    if (/^Bancat$/i.test(nutTitle) || /bancat-gatos/i.test(sourceUrl)) {
      nutTitle = 'Bancat Gatos Adultos';
    }

    // 7. Monello Bites
    if (
      /Monello\s*Bites/i.test(nutTitle) ||
      /MonelloBites/i.test(sourceUrl) ||
      /Controle.*Peso-Caes|Imunidade-Caes/i.test(sourceUrl)
    ) {
      if (!nutTitle.toLowerCase().startsWith('monello bites')) {
        nutTitle = `Monello Bites ${nutTitle}`;
      }
      const isCatBite = /gatos?|castrados?|bolas?\s*de\s*pelo|oral/i.test(nutTitle + ' ' + sourceUrl);
      const isDogBite = /c[ãa]es|mini|pequena|m[ée]dia|grande/i.test(nutTitle + ' ' + sourceUrl) || !isCatBite;
      if (isCatBite && !/gatos/i.test(nutTitle)) {
        nutTitle = nutTitle.replace(/^Monello\s+Bites\s+/i, 'Monello Bites Gatos Adultos ');
      } else if (isDogBite && !/c[ãa]es/i.test(nutTitle)) {
        nutTitle = nutTitle.replace(/^Monello\s+Bites\s+/i, 'Monello Bites Cães Adultos ');
      }
      nutTitle = nutTitle
        .replace(/M[ée]dias\/Grandes/gi, 'Raças Médias e Grandes')
        .replace(/Mini\/Pequenas/gi, 'Raças Mini e Pequenas')
        .replace(/Minis-Pequenas/gi, 'Raças Mini e Pequenas')
        .replace(/Medias-Grandes/gi, 'Raças Médias e Grandes');
    }

    rawName = nutTitle;
  } else if (isSpecialNutri) {
    const cleanSlug = (sourceUrl.split('/').pop() || '').toLowerCase();
    const lineSlug = sourceUrl.includes('/produto/')
      ? sourceUrl.split('/produto/')[1].split('/')[0].toLowerCase()
      : '';

    let spBrand = 'Special Nutri';
    if (lineSlug === 'super-dog') {
      spBrand = /cat/i.test(cleanSlug) ? 'Super Cat' : 'Super Dog';
    } else if (lineSlug === 'special-care') {
      spBrand = 'Special Care';
    } else if (lineSlug === 'quidog') {
      spBrand = 'Quidog';
    } else if (lineSlug === 'quicats') {
      spBrand = 'Quicats';
    } else if (lineSlug === 'energy') {
      spBrand = /energy-premium/i.test(cleanSlug) ? 'Energy Premium' : 'Energy';
    }

    if (cleanSlug === 'adulto-carnes-e-cereais') {
      rawName = 'Super Dog Cães Adultos Carnes e Cereais';
    } else if (cleanSlug === 'filhotes' && lineSlug === 'super-dog') {
      rawName = 'Super Dog Cães Filhotes';
    } else if (cleanSlug === 'adulto-power') {
      rawName = 'Super Dog Cães Adultos Power';
    } else if (cleanSlug === 'super-cat-adulto-mix') {
      rawName = 'Super Cat Gatos Adultos Mix';
    } else if (cleanSlug === 'special-care-cat') {
      rawName = 'Special Care Gatos Adultos';
    } else if (cleanSlug === 'special-care-filhotes') {
      rawName = 'Special Care Cães Filhotes Frango e Arroz';
    } else if (cleanSlug === 'special-care-gourmet') {
      rawName = 'Special Care Cães Adultos Gourmet';
    } else if (cleanSlug === 'special-care-racas-pequenas') {
      rawName = 'Special Care Cães Adultos Raças Pequenas';
    } else if (cleanSlug === 'special-care-cat-castrado') {
      rawName = 'Special Care Gatos Castrados';
    } else if (cleanSlug === 'baby') {
      rawName = 'Quidog Cães Filhotes Baby';
    } else if (cleanSlug === 'plus-vegetais') {
      rawName = 'Quidog Cães Adultos Plus Vegetais';
    } else if (cleanSlug === 'performance') {
      rawName = 'Quidog Cães Adultos Performance';
    } else if (cleanSlug === 'racas-pequenas' && lineSlug === 'quidog') {
      rawName = 'Quidog Cães Adultos Raças Pequenas';
    } else if (cleanSlug === 'peixe') {
      rawName = 'Quicats Gatos Adultos Sabor Peixe';
    } else if (cleanSlug === 'mix' && lineSlug === 'quicats') {
      rawName = 'Quicats Gatos Adultos Mix';
    } else if (cleanSlug === 'dog-filhotes-mix') {
      rawName = 'Energy Cães Filhotes Mix';
    } else if (cleanSlug === 'dog-adultos-original') {
      rawName = 'Energy Cães Adultos Original';
    } else if (cleanSlug === 'dog-adultos-mix') {
      rawName = 'Energy Cães Adultos Mix';
    } else if (cleanSlug === 'cat-adultos-salmao-e-frango') {
      rawName = 'Energy Gatos Adultos Salmão e Frango';
    } else if (cleanSlug === 'dog-adultos-racas-pequenas-mix') {
      rawName = 'Energy Cães Adultos Raças Pequenas Mix';
    } else if (cleanSlug === 'caes-adultos-energy-premium') {
      rawName = 'Energy Premium Cães Adultos';
    } else if (cleanSlug === 'filhotes-de-caes-energy-premium') {
      rawName = 'Energy Premium Cães Filhotes';
    } else if (cleanSlug === 'caes-de-racas-pequenas-energy-premium') {
      rawName = 'Energy Premium Cães Adultos Raças Pequenas';
    } else if (cleanSlug === 'gatos-proteinas-energy-premium') {
      rawName = 'Energy Premium Gatos Adultos Proteínas';
    } else if (cleanSlug === 'gatos-energy-premium') {
      rawName = 'Energy Premium Gatos Adultos';
    } else {
      const pageTitle = $('title').text().replace(/Special Nutri\s*\|\s*/i, '').trim();
      rawName = `${spBrand} ${pageTitle}`;
    }
  } else if (isRacoesReis) {
    const titleH2 = $('div.title h2').first().text().replace(/\s+/g, ' ').trim();
    const headerH2 = $('h2.header').first().text().replace(/\s+/g, ' ').trim();
    const fullText = (titleH2 + ' ' + headerH2 + ' ' + sourceUrl).toLowerCase();

    let brandName = 'Baw Waw';
    let lineName = '';
    if (/natural[\s_-]*pro/i.test(fullText) || /natural-pro/i.test(sourceUrl) || /alimento-natural/i.test(sourceUrl)) {
      brandName = 'Baw Waw';
      lineName = 'Natural Pro';
    } else if (/beauty\s*pet|cae-ali-bea|gat-ali-bea/i.test(fullText)) {
      brandName = 'Beauty Pet';
      lineName = '';
    } else if (/speto|cae-ali-spt/i.test(fullText)) {
      brandName = 'Speto';
      lineName = '';
    }

    const idMatch = sourceUrl.match(/\/(\d+)\//);
    const id = idMatch ? idMatch[1] : '';

    const isWet = /pat[êe]|enlatado/i.test(fullText);
    const speciesLabel = /gato|gat-/i.test(fullText) ? 'Gatos' : 'Cães';
    let lifeStageLabel = /castrad/i.test(fullText)
      ? 'Castrados'
      : /filhote|em crescimento/i.test(fullText)
        ? 'Filhotes'
        : /s[êe]nior/i.test(fullText)
          ? 'Sênior'
          : 'Adultos';

    let breedSizeLabel = '';
    if (speciesLabel === 'Cães' && !isWet) {
      if (/pequenos?\s*e\s*minis?|pequenas?\s*e\s*minis?/i.test(fullText)) {
        breedSizeLabel = 'Raças Pequenas e Minis';
      } else if (/pequenas?\s*e\s*m[ée]dias?|pequenos|rpm/i.test(fullText)) {
        breedSizeLabel = 'Raças Pequenas e Médias';
      } else if (/m[ée]dias?\s*e\s*grandes?|m[ée]dios?\s*e\s*grandes?|m[ée]dio\s*e\s*grande/i.test(fullText)) {
        breedSizeLabel = 'Raças Médias e Grandes';
      } else if (/ra[çc]as?\s*pequenas?|\brp\b|porte pequeno/i.test(fullText)) {
        breedSizeLabel = 'Raças Pequenas';
      } else if (/ra[çc]as?\s*grandes?|\brg\b|porte grande/i.test(fullText)) {
        breedSizeLabel = 'Raças Grandes';
      } else if (/ra[çc]as?\s*m[ée]dias?|\brm\b|porte m[ée]dio/i.test(fullText)) {
        breedSizeLabel = 'Raças Médias';
      }
    }

    let flavorLabel = '';
    let formatLabel = isWet ? 'Patê' : '';

    if (id === '13782') {
      breedSizeLabel = 'Raças Grandes';
      flavorLabel = 'Dental Care';
      formatLabel = 'Petisco';
    } else if (id === '13788') {
      breedSizeLabel = 'Raças Pequenas';
      flavorLabel = 'Dental Care';
      formatLabel = 'Petisco';
    } else if (id === '13795') {
      breedSizeLabel = 'Raças Médias';
      flavorLabel = 'Dental Care';
      formatLabel = 'Petisco';
    } else if (id === '13803') {
      breedSizeLabel = '';
      flavorLabel = 'Flex';
      formatLabel = 'Snack Funcional';
    } else if (id === '13808') {
      breedSizeLabel = '';
      flavorLabel = 'Sensitive';
      formatLabel = 'Snack Funcional';
    } else if (id === '13812') {
      breedSizeLabel = '';
      flavorLabel = 'Calming';
      formatLabel = 'Snack Funcional';
    } else if (id === '13816') {
      breedSizeLabel = '';
      flavorLabel = 'Digest Mamão e Banana';
      formatLabel = 'Snack Natural';
    } else if (id === '13821') {
      breedSizeLabel = '';
      flavorLabel = 'Relax Maracujá e Camomila';
      formatLabel = 'Snack Natural';
    } else if (id === '13824') {
      breedSizeLabel = '';
      flavorLabel = 'Fit Abóbora e Banana';
      formatLabel = 'Snack Natural';
    } else if (id === '13828') {
      breedSizeLabel = '';
      flavorLabel = 'Carne e Bacon';
      formatLabel = 'Osso Recheado';
    } else if (id === '13834') {
      breedSizeLabel = 'Raças Pequenas e Minis';
      flavorLabel = 'Frutas Vermelhas';
      formatLabel = 'Biscoito';
    } else if (id === '13838') {
      breedSizeLabel = 'Raças Médias e Grandes';
      flavorLabel = 'Frutas Vermelhas';
      formatLabel = 'Biscoito';
    } else if (id === '13843') {
      breedSizeLabel = '';
      lifeStageLabel = 'Filhotes';
      flavorLabel = 'Banana e Aveia';
      formatLabel = 'Biscoito';
    } else if (id === '13694') {
      breedSizeLabel = 'Raças Médias e Grandes';
      flavorLabel = 'Carne';
      formatLabel = 'Bifinho';
    } else if (id === '13704') {
      breedSizeLabel = 'Raças Pequenas e Minis';
      flavorLabel = 'Carne';
      formatLabel = 'Bifinho';
    } else if (id === '13709') {
      breedSizeLabel = 'Raças Médias e Grandes';
      flavorLabel = 'Carne e Vegetais';
      formatLabel = 'Bifinho';
    } else if (id === '13713') {
      breedSizeLabel = 'Raças Pequenas e Minis';
      flavorLabel = 'Carne e Vegetais';
      formatLabel = 'Bifinho';
    } else if (id === '13717') {
      breedSizeLabel = 'Raças Médias e Grandes';
      flavorLabel = 'Frango';
      formatLabel = 'Bifinho';
    } else if (id === '13722') {
      breedSizeLabel = 'Raças Pequenas e Minis';
      flavorLabel = 'Frango';
      formatLabel = 'Bifinho';
    } else if (id === '13726') {
      breedSizeLabel = 'Raças Médias e Grandes';
      flavorLabel = 'Picanha';
      formatLabel = 'Bifinho';
    } else if (id === '13730') {
      breedSizeLabel = 'Raças Pequenas e Minis';
      flavorLabel = 'Picanha';
      formatLabel = 'Bifinho';
    } else if (id === '13735') {
      breedSizeLabel = 'Raças Médias e Grandes';
      flavorLabel = 'Churrasco';
      formatLabel = 'Bifinho';
    } else if (id === '13740') {
      breedSizeLabel = '';
      lifeStageLabel = 'Filhotes';
      flavorLabel = 'Carne e Leite';
      formatLabel = 'Bifinho';
    } else if (id === '13744') {
      breedSizeLabel = '';
      flavorLabel = 'Menta Dental Fresh';
      formatLabel = 'Bifinho';
    } else if (id === '13756') {
      breedSizeLabel = 'Raças Médias e Grandes';
      flavorLabel = '';
      formatLabel = 'Biscoito';
    } else if (id === '13763') {
      breedSizeLabel = 'Raças Pequenas e Minis';
      flavorLabel = '';
      formatLabel = 'Biscoito';
    } else if (id === '13925') {
      breedSizeLabel = '';
      flavorLabel = 'Osso Palito nº 06';
      formatLabel = 'Mastigável';
    } else if (id === '13932') {
      breedSizeLabel = '';
      flavorLabel = 'Osso Palito nº 08';
      formatLabel = 'Mastigável';
    } else if (id === '13939') {
      breedSizeLabel = '';
      flavorLabel = 'Osso Palito nº 10';
      formatLabel = 'Mastigável';
    } else if (id === '13944') {
      breedSizeLabel = '';
      flavorLabel = 'Osso Palito nº 15 Unitário';
      formatLabel = 'Mastigável';
    } else if (id === '13953') {
      breedSizeLabel = '';
      flavorLabel = 'Osso Nó 2/3';
      formatLabel = 'Mastigável';
    } else if (id === '13957') {
      breedSizeLabel = '';
      flavorLabel = 'Osso Nó 3/4';
      formatLabel = 'Mastigável';
    } else if (id === '13963') {
      breedSizeLabel = '';
      flavorLabel = 'Osso Nó 4/5';
      formatLabel = 'Mastigável';
    } else if (id === '13968') {
      breedSizeLabel = '';
      flavorLabel = 'Osso Nó 5/6';
      formatLabel = 'Mastigável';
    } else if (/carne.*frango|frango.*carne/i.test(fullText)) {
      flavorLabel = 'Carne, Frango e Arroz';
    } else if (/carne.*vegetais|vegetais/i.test(fullText)) {
      flavorLabel = 'Carne e Vegetais';
    } else if (/peixe\s*e\s*arroz/i.test(fullText)) {
      flavorLabel = 'Peixe e Arroz';
    } else if (/peixe/i.test(fullText)) {
      flavorLabel = 'Peixe';
    } else if (/salm[ãa]o\s*e\s*arroz/i.test(fullText) || /salm[ãa]o/i.test(fullText)) {
      flavorLabel = 'Salmão e Arroz';
    } else if (/carne\s*e\s*leite|leite/i.test(fullText)) {
      flavorLabel = 'Carne e Leite';
    } else if (/mix/i.test(fullText)) {
      flavorLabel = 'Mix';
    } else if (/frango\s*e\s*arroz/i.test(fullText)) {
      flavorLabel = 'Frango e Arroz';
    } else if (/frango/i.test(fullText)) {
      flavorLabel = isWet ? 'Frango' : 'Frango e Arroz';
    } else if (/carne\s*e\s*arroz/i.test(fullText)) {
      flavorLabel = 'Carne e Arroz';
    } else if (/carne/i.test(fullText)) {
      flavorLabel = 'Carne';
    }

    const nameParts = [brandName, lineName, speciesLabel, breedSizeLabel, lifeStageLabel, flavorLabel, formatLabel].filter(Boolean);
    rawName = nameParts.join(' ').replace(/\s+/g, ' ').trim();
  } else if (isAlisul) {
    const h1 = $('article h1').first().text().replace(/[®™©]/g, '').replace(/&#8211;|–|—/g, '-').replace(/\s+/g, ' ').trim();
    const sub = $('article h1').first().next('p').text().replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();
    let cleanName = h1;

    // 1. Frost
    if (/^frost/i.test(h1)) {
      cleanName = cleanName
        .replace(/Frost\s+Puppy\s+Mini\s*&\s*Small/i, 'Frost Puppy Mini & Small Cães Filhotes Portes Mini e Pequeno')
        .replace(/Frost\s+Puppy\s+Medium\s*&\s*Large/i, 'Frost Puppy Medium & Large Cães Filhotes Portes Médio e Grande')
        .replace(/Frost\s+Adult\s+Mini\s*&\s*Small/i, 'Frost Adult Mini & Small Cães Adultos Portes Mini e Pequeno')
        .replace(/Frost\s+Adult\s+Medium\s*&\s*Large/i, 'Frost Adult Medium & Large Cães Adultos Portes Médio e Grande')
        .replace(/Frost\s+Adult\s+Light\s+Mini\s*&\s*Small/i, 'Frost Adult Light Mini & Small Cães Adultos Portes Mini e Pequeno')
        .replace(/Frost\s+Adult\s+Light\s+All\s*Breeds/i, 'Frost Adult Light Cães Adultos Todas as Raças')
        .replace(/Frost\s+Sensitive\s+Skin\s+Mini\s*&\s*Small/i, 'Frost Sensitive Skin Mini & Small Cães Adultos Portes Mini e Pequeno')
        .replace(/Frost\s+Sensitive\s+Skin\s+All\s*Breeds/i, 'Frost Sensitive Skin Cães Adultos Todas as Raças')
        .replace(/Frost\s+Technical\s+All\s*Breeds/i, 'Frost Technical Cães Adultos Todas as Raças')
        .replace(/Frost\s+Senior\s+Mini\s*&\s*Small/i, 'Frost Senior Mini & Small Cães Idosos Portes Mini e Pequeno')
        .replace(/Frost\s+Senior\s+Medium\s*&\s*Large/i, 'Frost Senior Medium & Large Cães Idosos Portes Médio e Grande')
        .replace(/Frost\s+Kitten/i, 'Frost Kitten Gatos Filhotes')
        .replace(/Frost\s+Cat\s+Indoor\s+Sterilized/i, 'Frost Cat Indoor Gatos Adultos Castrados Ambientes Internos')
        .replace(/Frost\s+Cat\s+Senior\s+Sterilized/i, 'Frost Cat Senior Gatos Idosos Castrados');
    }
    // 2. Atacama
    else if (/^atacama/i.test(h1)) {
      cleanName = cleanName
        .replace(/Atacama\s+Puppies\s+All\s*Breeds[^\n]*/i, 'Atacama Puppies Cães Filhotes Todas as Raças')
        .replace(/Atacama\s+All\s*Breeds[^\n]*/i, 'Atacama Cães Adultos Todas as Raças')
        .replace(/Atacama\s+Cats\s+Sterilized/i, 'Atacama Cats Gatos Adultos Castrados');
    }
    // 3. Funny Dog / Funny Cat
    else if (/^funny\s*dog/i.test(h1)) {
      cleanName = cleanName
        .replace(/Funny\s+Dog\s+Carne/i, 'Funny Dog Cães Adultos Sabor Carne')
        .replace(/Funny\s+Dog\s+Frango/i, 'Funny Dog Cães Adultos Sabor Frango');
    }
    else if (/^funny\s*cat/i.test(h1)) {
      cleanName = cleanName
        .replace(/Funny\s+Cat\s+Frango/i, 'Funny Cat Gatos Adultos Sabor Frango')
        .replace(/Funny\s+Cat\s+Salm[ãa]o/i, 'Funny Cat Gatos Adultos Sabor Salmão');
    }
    // 4. Astro
    else if (/^astro/i.test(h1)) {
      cleanName = cleanName
        .replace(/Astro\s+Junior/i, 'Astro Junior Cães Filhotes Todas as Raças')
        .replace(/Astro\s+Small\s*Breeds/i, 'Astro Small Breeds Cães Adultos Raças Pequenas')
        .replace(/Astro\s+Selection/i, 'Astro Selection Cães Adultos Todas as Raças')
        .replace(/Astro\s+Vitality/i, 'Astro Vitality Cães Adultos Todas as Raças')
        .replace(/Astro\s+Senior/i, 'Astro Senior Cães Idosos Todas as Raças')
        .replace(/Astro\s+Cat\s+Gourmet/i, 'Astro Cat Gourmet Gatos Adultos Salmão e Frango');
    }
    // 5. Bravo
    else if (/^bravo/i.test(h1)) {
      cleanName = cleanName
        .replace(/Bravo\s+Filhotes/i, 'Bravo Formação Essencial Cães Filhotes Todas as Raças')
        .replace(/Bravo\s+Pequeno\s*Porte/i, 'Bravo Pequeno Porte Cães Adultos Raças Pequenas')
        .replace(/Bravo\s+Cordeiro\s*(?:&|e)\s*Arroz/i, 'Bravo Cordeiro e Arroz Cães Adultos Todas as Raças')
        .replace(/Bravo\s+Alta\s*Perfo?rmance/i, 'Bravo Alta Performance Cães Adultos Todas as Raças');
    }
    // 6. Sapeca
    else if (/^sapeca/i.test(h1)) {
      cleanName = cleanName
        .replace(/Sapeca\s+Filhotes/i, 'Sapeca Cães Filhotes Todas as Raças')
        .replace(/Sapeca\s+Pequenas\s*Ra[çc]as/i, 'Sapeca Cães Adultos Raças Pequenas')
        .replace(/Sapeca\s+Adultos/i, 'Sapeca Cães Adultos Todas as Raças');
    }
    // 7. Nhock
    else if (/^nhock/i.test(h1)) {
      cleanName = cleanName
        .replace(/Nhock\s+Junior/i, 'Nhock Junior Cães Filhotes Todas as Raças')
        .replace(/Nhock\s+Mini/i, 'Nhock Mini Cães Adultos Raças Pequenas')
        .replace(/Nhock\s+Classic/i, 'Nhock Classic Cães Adultos Todas as Raças');
    }
    // 8. Trotter
    else if (/^trotter/i.test(h1)) {
      cleanName = cleanName
        .replace(/Trotter\s+Filhotes/i, 'Trotter Cães Filhotes Todas as Raças')
        .replace(/Trotter\s+Pequeno\s*Porte/i, 'Trotter Pequeno Porte Cães Adultos Raças Pequenas')
        .replace(/Trotter\s+Adultos/i, 'Trotter Cães Adultos Todas as Raças')
        .replace(/Trotter\s+Gatos/i, 'Trotter Gatos Adultos Mix de Carnes');
    }
    // 9. Tango
    else if (/^tango/i.test(h1)) {
      cleanName = cleanName
        .replace(/Tango\s+Mix/i, 'Tango Mix Cães Adultos Todas as Raças')
        .replace(/Tango\s+Dia\s*a\s*Dia/i, 'Tango Dia a Dia Cães Adultos Todas as Raças');
    }
    // 10. LeRoy
    else if (/^leroy/i.test(h1)) {
      cleanName = cleanName
        .replace(/Leroy\s+Petit/i, 'LeRoy Petit Gatos Filhotes Frango e Peixe')
        .replace(/Leroy\s+Cocktail\s+do\s*Mar/i, 'LeRoy Cocktail do Mar Gatos Adultos Peixe e Frango')
        .replace(/Leroy\s+Grill[ée]\s+de\s*Carnes/i, 'LeRoy Grillé de Carnes Gatos Adultos Carne e Frango')
        .replace(/Leroy\s+Fillet\s+de\s*Frango/i, 'LeRoy Fillet de Frango Gatos Adultos Frango e Vegetais')
        .replace(/Leroy\s+Buffet\s+Mix/i, 'LeRoy Buffet Mix Gatos Adultos Carne, Peixe e Frango');
    }
    // 11. Jazz
    else if (/^jazz/i.test(h1)) {
      cleanName = cleanName
        .replace(/Jazz\s+Carne/i, 'Jazz Gatos Adultos Sabor Carne')
        .replace(/Jazz\s+Mix/i, 'Jazz Mix Gatos Adultos Carne e Peixe');
    }
    // 12. Alix
    else if (/^alix/i.test(h1)) {
      cleanName = 'Alix Gatos Adultos Mix de Frango e Carne';
    }

    rawName = cleanName.replace(/\s+/g, ' ').trim();
  } else if (isPetlove) {
    let h1 = $('h1').first().text().replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();
    h1 = h1.replace(/^ra[cç][aã]o\s+(?:seca\s+|[uú]mida\s+)?/i, '');
    h1 = h1.replace(/\s*&\s*/g, ' e ');
    if (!/^nutrilus/i.test(h1)) {
      h1 = h1.replace(/^(bifinho|biscoito|petisco)\s+nutrilus/i, 'Nutrilus $1');
      if (!/^nutrilus/i.test(h1)) {
        h1 = `Nutrilus ${h1}`;
      }
    }
    rawName = h1;
  } else if (isPetz) {
    const rawH1 = $('h1').first().text().replace(/\s+/g, ' ').trim();
    const pet = $('dl[data-testid="product-info-pet"] dd').text().trim();
    const idade = $('dl[data-testid="product-info-idade"] dd').text().trim();
    const porte = $('dl[data-testid="product-info-porte-de-raça"] dd, dl[data-testid="product-info-porte"] dd').text().trim();
    const tipo = $('dl[data-testid="product-info-tipo"] dd').text().trim();

    const isGato = /gato/i.test(pet || rawH1);
    const isWet = /pat[êe]|alimento\s+[úu]mido|sach[êe]|ra[cç][aã]o\s+[úu]mida/i.test(tipo + ' ' + rawH1);
    const speciesPart = isGato ? 'Gatos' : 'Cães';

    let lifeStagePart = 'Adultos';
    if (!isWet) {
      if (/filhote/i.test(idade || rawH1)) {
        lifeStagePart = 'Filhotes';
      } else if (/s[êe]nior/i.test(idade || rawH1)) {
        lifeStagePart = 'Sênior';
      } else if (isGato && /castrad/i.test(rawH1)) {
        lifeStagePart = 'Adultos Castrados';
      }
    }

    let breedPart = '';
    if (!isGato && !isWet) {
      if (/mini|pequeno/i.test(porte || rawH1)) {
        breedPart = 'Raças Mini e Pequenas';
      } else if (/m[ée]dio|grande|gigante/i.test(porte || rawH1)) {
        breedPart = 'Raças Médias e Grandes';
      }
    }

    let flavorPart = '';
    if (/carne\s*e\s*frango/i.test(rawH1)) {
      flavorPart = 'Carne e Frango';
    } else if (/salm[aã]o/i.test(rawH1)) {
      flavorPart = 'Salmão';
    } else if (/peixe/i.test(rawH1)) {
      flavorPart = 'Peixe';
    } else if (/frango/i.test(rawH1)) {
      flavorPart = 'Frango';
    } else if (/carne/i.test(rawH1)) {
      flavorPart = 'Carne';
    }

    const parts = [
      'Selections for Pet',
      speciesPart,
      breedPart,
      lifeStagePart,
      flavorPart,
      isWet ? 'Patê' : '',
    ].filter(Boolean);

    rawName = parts.join(' ').replace(/\s+/g, ' ').trim();
  } else if (isNutrimais) {
    const cleanSlug = (sourceUrl.split('/').pop() || '').toLowerCase();
    if (cleanSlug.includes('caes-grandes')) {
      rawName = 'Nutrimais Cães Adultos Raças Médias e Grandes Pele Sensível Salmão';
    } else if (cleanSlug.includes('caes-pequenos')) {
      rawName = 'Nutrimais Cães Adultos Raças Pequenas Pele Sensível Salmão';
    } else if (cleanSlug.includes('gatos')) {
      rawName = 'Nutrimais Gatos Castrados Adultos Pele Sensível Salmão';
    } else {
      const rawH1 = $('h1').first().text().replace(/\s+/g, ' ').trim();
      let name = rawH1
        .replace(/[\d,.]+\s*k?g\b/gi, '')
        .replace(/\bra[çc][ãa]o\b/gi, '')
        .replace(/\bsuper\s*premium\s*natural\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!name.startsWith('Nutrimais')) name = 'Nutrimais ' + name;
      rawName = name;
    }
  } else if (isAlinutri) {
    let raw = $('h1').first().text().replace(/\s+/g, ' ').trim();
    if (!raw) {
      raw = $('title').text().replace(/\s*-\s*Alinutri.*$/i, '').trim();
    }
    raw = raw.replace(/^SACH[ÊE]\s+[ÚU]MIDO\s+/i, '');
    const isWet = /sache|ao-molho|ao\s+molho/i.test(raw + ' ' + sourceUrl);
    if (isWet) {
      raw = raw.replace(/\s*sach[êe]\s*(?:ao\s*molho)?/gi, '').replace(/\s*ao\s*molho/gi, '').trim();
      raw = raw + ' Sachê ao Molho';
    }
    const isSnack = /snack|petisco/i.test(raw + ' ' + sourceUrl);
    if (isSnack) {
      raw = raw.replace(/^snack\s+/i, '').trim() + ' Snack';
    }
    if (/^alinutri\s+/i.test(raw)) {
      raw = raw.replace(/^alinutri\s+/i, '');
    }
    raw = raw.replace(/\bdocat\b/gi, 'DoCat');
    raw = raw.replace(/\bray\s*cat\b/gi, 'Raycat');
    raw = raw.replace(/\bammy\s*cat\b/gi, 'Ammy Cat');
    raw = raw.replace(/\bammy\s*dog\b/gi, 'Ammy Dog');

    const isCat = /gato|gatos|cat|docat|raycat/i.test(raw + ' ' + sourceUrl);
    if (!isCat && !/c[ãa]o|c[ãa]es|filhote|adulto|senior/i.test(raw)) {
      if (/xerife|bidog|ammy-dog|k-dengo|denguinho|evolute/i.test(raw + ' ' + sourceUrl)) {
        raw = raw + ' Cães Adultos';
      }
    }
    rawName = raw;
  } else if (isEquilibrio) {
    const isVet = /veterinary/i.test(sourceUrl);
    const isBlack = /equilibrio-black/i.test(sourceUrl);
    const prefix = isVet ? 'Equilíbrio Veterinary' : (isBlack ? 'Equilíbrio Black' : 'Equilíbrio');
    const h1 = $('h1').first().text().trim();
    const isGato = /produtos-para-gatos/i.test(sourceUrl);
    const cleanH1 = h1.replace(/^(?:Equil[íi]brio\s+)?(?:Veterinary|Black)?\s*/i, '').trim();
    const speciesPart = isVet && isGato && !/gato/i.test(cleanH1) ? 'Gatos ' : '';
    rawName = `${prefix} ${speciesPart}${cleanH1}`.trim();
  } else if (isMatsuda) {
    const h1 = $('h1').first().text().trim();
    const h2 = $('h2').first().text().trim();
    rawName = `${h1} ${h2}`.replace(/\s+/g, ' ').trim();
  } else if (isGuabi) {
    const h1 = $('h1').first().text().trim();
    rawName = `Guabi Natural ${h1.replace(/^Guabi\s+Natural\s*/i, '')}`.trim();
  } else if (isThree) {
    const h1 = $('h1').first().text().replace(/Benef[íi]cios.*$/i, '').trim();
    rawName = h1;
  } else if (isVbAlimentos) {
    let t = $('.titulo-modal h3, .titulo-produto h3, .titulo-produto h1, h1').first().text().trim();
    if (!t) {
      t = $('meta[name="title"]').attr('content') || $('meta[property="og:title"]').attr('content') || '';
    }
    if (!t) {
      t = $('title').text().replace(/\s*-\s*VB\s*Alimentos.*$/i, '').trim();
    }
    rawName = t;
  } else if (isTutano) {
    let t = $('title').text().replace(/–\s*Tutano.*$/i, '').replace(/\|\s*Tutano.*$/i, '').trim();
    if (!t) {
      t = $('h2:contains("Tutano")').first().text().trim();
    }
    t = t.replace(/\s*–\s*/g, ' ').replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^tutano\s+filhotes/i.test(t)) {
      t = t.replace(/^tutano\s+filhotes/i, 'Tutano Cães Filhotes');
    }
    if (/^tutano\s+gatos$/i.test(t)) {
      t = 'Tutano Gatos Sabor Frango';
    }
    rawName = t;
  } else if (isFoster) {
    let t = $('meta[property="og:title"]').attr('content')?.replace(/\s*-\s*Foster.*$/i, '').trim() ||
      $('title').text().replace(/\s*-\s*Foster.*$/i, '').trim();
    t = t.replace(/castradaos/gi, 'Castrados');
    rawName = t;
  } else {
    rawName =
      $('h1.product_title, h1.elementor-heading-title').first().text().trim() ||
      $('h1.title').first().text().trim() ||
      $('h1').first().text().trim() ||
      $('meta[property="og:title"]').attr('content') ||
      '';
  }

  let commercialName = stripWeightFromTitle(
    capitalizeTitle(rawName.replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim())
  );
  commercialName = commercialName.replace(/Selections\s+For\s+Pet/gi, 'Selections for Pet');
  commercialName = commercialName.replace(/\bDocat\b/g, 'DoCat');
  if (isCobasi) {
    commercialName = commercialName
      .replace(/^Ra[cç][aã]o\s+(?:[UÚ]mida\s+)?/i, '')
      .replace(/^Cobasi\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  if (isPetlove) {
    commercialName = commercialName
      .replace(/^Ra[cç][aã]o\s+(?:Seca\s+|[UÚ]mida\s+)?/i, '')
      .replace(/\s*&\s*/g, ' e ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  if (/specialcat\.com\.br|specialdog\.com\.br/i.test(sourceUrl)) {
    if (/^sach[êe]\s+/i.test(commercialName)) {
      const isDog = /special\s*dog|produtos-caes/i.test(commercialName + ' ' + sourceUrl);
      const specieTerm = isDog ? 'Cães' : 'Gatos';
      commercialName = commercialName
        .replace(/^sach[êe]\s+/i, '')
        .replace(/\b(adultos|filhotes|castrados|senior|sênior)\b/i, `${specieTerm} $1`)
        .trim() + ' (Sachê)';
    }
  }
  if (isFoster || /fosterpet\.com\.br/i.test(sourceUrl)) {
    if (!/gatos?/i.test(commercialName)) {
      if (/filhotes/i.test(commercialName) && !/c[ãa]es/i.test(commercialName)) {
        commercialName = commercialName.replace(/\bfilhotes\b/i, 'Cães Filhotes');
      } else if (/adultos/i.test(commercialName) && !/c[ãa]es/i.test(commercialName)) {
        commercialName = commercialName.replace(/\badultos\b/i, 'Cães Adultos');
      } else if (/s[êe]nior/i.test(commercialName) && !/c[ãa]es/i.test(commercialName)) {
        commercialName = commercialName.replace(/\bs[êe]nior\b/i, 'Cães Sênior');
      } else if (/snack|bifinho/i.test(commercialName) && !/c[ãa]es/i.test(commercialName)) {
        commercialName = commercialName.replace(/\bbifinho\b/i, 'Bifinho Cães');
      } else if (/ra[çc]as\s+m[ée]dias\s+e\s+grandes/i.test(commercialName) && !/c[ãa]es/i.test(commercialName)) {
        commercialName = commercialName.replace(/ra[çc]as\s+m[ée]dias\s+e\s+grandes/i, 'Cães Adultos Raças Médias e Grandes');
      } else if (/ra[çc]as\s+pequenas/i.test(commercialName) && !/c[ãa]es/i.test(commercialName)) {
        commercialName = commercialName.replace(/ra[çc]as\s+pequenas/i, 'Cães Adultos Raças Pequenas');
      }
    }
    commercialName = commercialName
      .replace(/\s*&\s*/g, ' e ')
      .replace(/\s*\+7\b/g, ' 7+')
      .replace(/\bfrango\s+e\s+batata\s+doce\b/i, 'Sabor Frango e Batata Doce')
      .replace(/\bsalm[ãa]o\s+e\s+batata\s+doce\b/i, 'Sabor Salmão e Batata Doce')
      .replace(/\bsalm[ãa]o\s+e\s+arroz\b/i, 'Sabor Salmão e Arroz')
      .replace(/\bblend\s+de\s+carnes\b/i, 'Sabor Blend de Carnes')
      .replace(/\bcarne\s+e\s+leite\b/i, 'Sabor Carne e Leite')
      .replace(/\bcarne\s+e\s+arroz\b/i, 'Sabor Carne e Arroz')
      .replace(/\bsabor\s+sabor\b/gi, 'Sabor')
      .replace(/\s+/g, ' ')
      .trim();
  }

  let slug = '';
  if (sourceUrl && !/farmina\.com/i.test(sourceUrl)) {
    if (isNutrire) {
      const lastPart = sourceUrl.split('/').pop() || '';
      const decoded = decodeURIComponent(lastPart).toLowerCase();
      slug = decoded
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    } else if (/purina\.com\.br/i.test(sourceUrl)) {
      const purinaParts = sourceUrl.replace(/\/produto\/?$/i, '').split('/').filter(Boolean);
      const relevant = purinaParts.slice(2).filter((p) => p !== 'produtos' && p !== 'produto').join('-');
      if (relevant && relevant.length > 3) {
        slug = relevant.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      }
    } else {
      const m =
        sourceUrl.match(/\/(?:produto|produtos|products\/[^\/]+)\/([^/]+)\/?$/i) ||
        sourceUrl.match(/\/([^/]+)\/?$/);
      if (m && m[1] && m[1] !== 'produto' && m[1] !== 'products' && m[1] !== 'index' && m[1].length > 3) {
        slug = m[1].replace(/\.php$/i, '').replace(/\.html?$/i, '').replace(/^-+|-+$/g, '');
      }
    }
  }
  if (isDalpet || isFoster || isFortbrain || isSpecialNutri || isRacoesReis || isPetz || isCobasi || isNutrimais || isAlinutri || isPetlove) {
    slug = '';
  }
  if (!slug && commercialName) {
    slug = commercialName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, 'e')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
  if (isVbAlimentos && slug) {
    slug = slug.replace(/-\d+$/, '');
  }

  // 3. Marca e Fabricante
  let brand = 'PremieR';
  let manufacturerLegalName = 'Grandfood Indústria e Comércio Ltda';

  if (/f[óo]rmula\s*natural|adimax|origens|magnus|qualidy/i.test(commercialName) || /adimax\.com\.br/i.test(sourceUrl)) {
    if (/origens/i.test(commercialName) || /origens/i.test(sourceUrl)) {
      brand = 'Origens';
    } else if (/magnus/i.test(commercialName) || /magnus/i.test(sourceUrl)) {
      brand = 'Magnus';
    } else if (/qualidy/i.test(commercialName) || /qualidy/i.test(sourceUrl)) {
      brand = 'Qualidy';
    } else if (/vet\s*care/i.test(commercialName)) {
      brand = 'Fórmula Natural Vet Care';
    } else if (/fresh\s*meat/i.test(commercialName)) {
      brand = 'Fórmula Natural Fresh Meat';
    } else if (/receitas\s*caseiras/i.test(commercialName)) {
      brand = 'Fórmula Natural Receitas Caseiras';
    } else if (/life/i.test(commercialName)) {
      brand = 'Fórmula Natural Life';
    } else if (/gourmet/i.test(commercialName)) {
      brand = 'Fórmula Natural Gourmet';
    } else {
      brand = 'Fórmula Natural';
    }
    manufacturerLegalName = 'Adimax Indústria e Comércio de Alimentos Ltda';
  } else if (/optimum/i.test(commercialName) || isOptimum || /optimumpet\.com\.br/i.test(sourceUrl)) {
    brand = 'Optimum';
    manufacturerLegalName = 'Mars Brasil Alimentos Ltda';
  } else if (/whiskas/i.test(commercialName) || /whiskas\.com\.br/i.test(sourceUrl)) {
    brand = 'Whiskas';
    manufacturerLegalName = 'Mars Brasil Alimentos Ltda';
  } else if (/pedigree/i.test(commercialName) || /pedigree\.com\.br/i.test(sourceUrl)) {
    brand = 'Pedigree';
    manufacturerLegalName = 'Mars Brasil Alimentos Ltda';
  } else if (!isFoster && !/foster/i.test(commercialName) && (/purina\.com\.br/i.test(sourceUrl) || /\bpurina\b|\bpro\s*plan\b|\bdog\s*chow\b|\bcat\s*chow\b|\bfriskies\b|\bfancy\s*feast\b|\bone\b/i.test(commercialName))) {
    manufacturerLegalName = 'Nestlé Brasil Ltda';
    if (/veterinary-diet|veterinary-diets|veterin[áa]ria|vet\s*diet|clinical/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Purina Pro Plan Veterinary Diets';
    } else if (/liveclear/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Purina Pro Plan LiveClear';
    } else if (/purina-one|purina\s*one/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Purina ONE';
    } else if (/pro\s*plan|proplan/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Purina Pro Plan';
    } else if (/dog\s*chow|dogchow/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Purina Dog Chow';
    } else if (/cat\s*chow|catchow/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Purina Cat Chow';
    } else if (/friskies/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Purina Friskies';
    } else if (/fancy\s*feast/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Purina Fancy Feast';
    } else {
      brand = 'Purina';
    }
  } else if (/royal\s*canin/i.test(commercialName) || isRoyalCanin) {
    manufacturerLegalName = 'Royal Canin do Brasil Indústria e Comércio Ltda';
    if (/vet-products|veterin[áa]ria|vet\s*diet|coadjuvante/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Royal Canin Veterinary Diet';
    } else if (/sach[êe]|úmido|umido|gravy|jelly|pouch|lata/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Royal Canin Úmido';
    } else {
      brand = 'Royal Canin';
    }
  } else if (/specialcat\.com\.br|specialdog\.com\.br/i.test(sourceUrl) || /special\s*cat|special\s*dog|bionatural/i.test(commercialName)) {
    const isDog = /special\s*dog|produtos-caes|c[ãa]o|c[ãa]es/i.test(commercialName + ' ' + sourceUrl);
    if (/bionatural/i.test(commercialName) || /bionatural/i.test(sourceUrl)) {
      if (/sensitive/i.test(commercialName) || /sensitive/i.test(sourceUrl)) {
        brand = 'Bionatural Sensitive';
      } else {
        brand = 'Bionatural Prime';
      }
    } else if (/ultralife/i.test(commercialName) || /ultralife/i.test(sourceUrl)) {
      brand = isDog ? 'Special Dog Ultralife' : 'Special Cat Ultralife';
    } else if (/gold\s*life/i.test(commercialName) || /gold-life/i.test(sourceUrl)) {
      brand = 'Special Dog Gold Life';
    } else if (/\bplus\b/i.test(commercialName) || /-plus-/i.test(sourceUrl)) {
      brand = 'Special Dog Plus';
    } else if (/\bpro\b/i.test(commercialName) || /-pro-/i.test(sourceUrl)) {
      brand = 'Special Dog Pro';
    } else if (isDog) {
      brand = 'Special Dog';
    } else {
      brand = 'Special Cat';
    }
    manufacturerLegalName = 'Manfrim Industrial e Comercial Ltda';
  } else if (/golden/i.test(commercialName)) {
    brand = 'GoldeN';
    manufacturerLegalName = 'Grandfood Indústria e Comércio Ltda';
  } else if (/vitta\s*natural/i.test(commercialName)) {
    brand = 'Vitta Natural';
    manufacturerLegalName = 'Grandfood Indústria e Comércio Ltda';
  } else if (/nutri[çc][ãa]o cl[íi]nica/i.test(commercialName)) {
    brand = 'PremieR Nutrição Clínica';
    manufacturerLegalName = 'Grandfood Indústria e Comércio Ltda';
  } else if (/nattu/i.test(commercialName)) {
    brand = 'PremieR Nattu';
    manufacturerLegalName = 'Grandfood Indústria e Comércio Ltda';
  } else if (/farmina/i.test(commercialName) || /farmina\.com/i.test(sourceUrl)) {
    if (/tropical/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D Tropical Selection';
    } else if (/ocean/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D Ocean';
    } else if (/pumpkin/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D Pumpkin';
    } else if (/prime/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D Prime';
    } else if (/ancestral/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D Ancestral Grain';
    } else if (/quinoa/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D Quinoa';
    } else if (/spirulina/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D Spirulina';
    } else if (/white/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D White';
    } else if (/brown/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D Brown';
    } else if (/vet\s*life/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina Vet Life';
    } else if (/cibau/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina Cibau';
    } else if (/matisse/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina Matisse';
    } else if (/ecopet/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina Ecopet Natural';
    } else if (/n&d|n-d|natural\s*&\s*delicious/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Farmina N&D';
    } else {
      brand = 'Farmina';
    }
    manufacturerLegalName = 'Farmina Pet Foods Brasil Ltda';
  } else if (/biofresh/i.test(commercialName) || /biofreshpet\.com\.br/i.test(sourceUrl)) {
    brand = 'Biofresh';
    manufacturerLegalName = 'BRF Pet S.A.';
  } else if (isQuatree || /quatree/i.test(commercialName)) {
    manufacturerLegalName = 'Granvita Alimentos Ltda';
    if (/sache|produtos-saches/i.test(sourceUrl) || /supreme.*(?:úmido|umido|sache)/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Quatree Supreme Úmido';
    } else if (/nugget|snack/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Quatree Snacks';
    } else if (/miaow/i.test(sourceUrl + ' ' + commercialName)) {
      brand = 'Quatree Miaow';
    } else if (/supreme/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Quatree Supreme';
    } else if (/life/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Quatree Life';
    } else if (/select/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Quatree Select';
    } else if (/gourmet/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Quatree Gourmet';
    } else {
      brand = 'Quatree';
    }
  } else if (isPetFoodSolution || /prohealth|allcats|allcanis|qualiday|qualyday|special\s*croc/i.test(commercialName)) {
    manufacturerLegalName = 'Pet Food Solution Indústria e Comércio de Alimentos Ltda';
    if (/allcanis/i.test(commercialName) || /allcanis/i.test(sourceUrl)) {
      brand = 'AllCanis';
    } else if (/prohealth/i.test(commercialName) || /prohealth/i.test(sourceUrl)) {
      brand = 'ProHealth';
    } else if (/qualiday\s*prolife|prolife/i.test(commercialName) || /qualidayprolife|prolife/i.test(sourceUrl)) {
      brand = 'Qualiday Prolife';
    } else if (/qual[iy]day/i.test(commercialName) || /qual[iy]day/i.test(sourceUrl)) {
      brand = 'Qualiday';
    } else if (/allcats|allgats/i.test(commercialName) || /allcats|allgats/i.test(sourceUrl)) {
      brand = 'AllCats';
    } else if (/croc/i.test(commercialName) || /croc/i.test(sourceUrl)) {
      brand = 'Special Croc';
    } else {
      brand = 'Qualiday Prolife';
    }
  } else if (isGranPlus || /granplus/i.test(commercialName)) {
    manufacturerLegalName = 'BRF Pet S.A.';
    const cleanSlug = sourceUrl.split('/').pop()?.toLowerCase() || '';
    if (/biscoito|bifinho|snack/i.test(cleanSlug + ' ' + commercialName)) {
      brand = 'GranPlus Snacks';
    } else if (/gourmet/i.test(cleanSlug + ' ' + commercialName)) {
      brand = 'GranPlus Gourmet';
    } else if (/performance/i.test(cleanSlug + ' ' + commercialName)) {
      brand = 'GranPlus Performance';
    } else if (/choice/i.test(cleanSlug + ' ' + commercialName)) {
      brand = 'GranPlus Choice';
    } else {
      brand = 'GranPlus Menu';
    }
  } else if (isHills || /hillspet\.com\.br/i.test(sourceUrl)) {
    const isPrescription = /prescription-diet|\/pd-/i.test(sourceUrl + ' ' + commercialName);
    brand = isPrescription ? "Hill's Prescription Diet" : "Hill's Science Diet";
    manufacturerLegalName = "Hill's Pet Nutrition / Colgate-Palmolive";
  } else if (isFortbrain || /fortbrain\.com\.br/i.test(sourceUrl) || /brain\s*plus|lux\s*brain|f[ãa]mil|kiara|dodi|mimo'?s/i.test(commercialName)) {
    manufacturerLegalName = 'Answer Alimentos Ltda';
    if (/brain\s*plus\s*super\s*premium/i.test(commercialName)) {
      brand = 'Brain Plus Super Premium';
    } else if (/brain\s*plus/i.test(commercialName)) {
      brand = 'Brain Plus Premium Especial';
    } else if (/lux\s*brain/i.test(commercialName)) {
      brand = 'Lux Brain';
    } else if (/f[ãa]mil/i.test(commercialName)) {
      brand = 'Fãmil';
    } else if (/kiara/i.test(commercialName)) {
      brand = 'Kiara';
    } else if (/dodi/i.test(commercialName)) {
      brand = 'Dodi';
    } else if (/mimo'?s/i.test(commercialName)) {
      brand = "Mimo's";
    } else {
      brand = 'Brain Plus';
    }
  } else if (/fvoalimentos\.com\.br/i.test(sourceUrl) || /bomguy|coldog|dominium|dudogs|zuppy|plus\s*pet|folks|puruca|katita|wolfen|chanin|colcat|ghatum/i.test(commercialName)) {
    manufacturerLegalName = 'FVO Alimentos Ltda';
    const t = (commercialName + ' ' + sourceUrl).toLowerCase();
    if (/zuppy\s*advance/i.test(t)) {
      brand = 'Zuppy Advance';
    } else if (/zuppy\s*cat/i.test(t)) {
      brand = 'Zuppy Cat';
    } else if (/zuppy/i.test(t)) {
      brand = 'Zuppy';
    } else if (/plus\s*pet/i.test(t)) {
      brand = 'Plus Pet';
    } else if (/fanny\s*cat/i.test(t)) {
      brand = 'Fanny Cat';
    } else if (/fanny/i.test(t)) {
      brand = 'Fanny';
    } else if (/bomguy/i.test(t)) {
      brand = 'Bomguy';
    } else if (/coldog/i.test(t)) {
      brand = 'Coldog';
    } else if (/dominium/i.test(t)) {
      brand = 'Dominium';
    } else if (/dudogs/i.test(t)) {
      brand = 'Dudogs';
    } else if (/ducats/i.test(t)) {
      brand = 'Ducats';
    } else if (/folks/i.test(t)) {
      brand = 'Folks';
    } else if (/puruca/i.test(t)) {
      brand = 'Puruca';
    } else if (/katita/i.test(t)) {
      brand = 'Katita';
    } else if (/wolfen/i.test(t)) {
      brand = 'Wolfen';
    } else if (/chanin/i.test(t)) {
      brand = 'Chanin';
    } else if (/colcat/i.test(t)) {
      brand = 'Colcat';
    } else if (/ghatum/i.test(t)) {
      brand = 'Ghatum';
    } else {
      brand = 'FVO Alimentos';
    }
  } else if (
    isNutrire ||
    /nutrire\.ind\.br/i.test(sourceUrl) ||
    /select\s*by\s*monello|monello|birbo|bolt|bandit|bancat/i.test(commercialName)
  ) {
    manufacturerLegalName = 'Nutrire Indústria de Alimentos Ltda';
    const t = (commercialName + ' ' + sourceUrl).toLowerCase();
    if (/select\s*by\s*monello/i.test(t)) {
      brand = 'Select by Monello';
    } else if (/monello\s*bites/i.test(t) || /monellobites/i.test(sourceUrl)) {
      brand = 'Monello Bites';
    } else if (/monello/i.test(t)) {
      brand = 'Monello';
    } else if (/birbo/i.test(t)) {
      brand = 'Birbo';
    } else if (/bolt/i.test(t)) {
      brand = 'Bolt';
    } else if (/bandit/i.test(t)) {
      brand = 'Bandit';
    } else if (/bancat/i.test(t)) {
      brand = 'Bancat';
    } else {
      brand = 'Nutrire';
    }
  } else if (
    isSpecialNutri ||
    /specialnutri\.com\.br/i.test(sourceUrl) ||
    /special\s*nutri|quidog|quicats/i.test(commercialName)
  ) {
    manufacturerLegalName = 'Special Nutri Alimentos Ltda';
    if (/quidog/i.test(commercialName)) {
      brand = 'Quidog';
    } else if (/quicats/i.test(commercialName)) {
      brand = 'Quicats';
    } else if (/special\s*care/i.test(commercialName)) {
      brand = 'Special Care';
    } else if (/super\s*cat/i.test(commercialName)) {
      brand = 'Super Cat';
    } else if (/super\s*dog/i.test(commercialName)) {
      brand = 'Super Dog';
    } else if (/energy\s*premium/i.test(commercialName)) {
      brand = 'Energy Premium';
    } else if (/energy/i.test(commercialName)) {
      brand = 'Energy';
    } else {
      brand = 'Special Nutri';
    }
  } else if (
    isRacoesReis ||
    /racoesreis\.com\.br/i.test(sourceUrl) ||
    /baw\s*waw|beauty\s*pet|speto/i.test(commercialName)
  ) {
    manufacturerLegalName = 'Rações Reis Indústria e Comércio de Alimentos Ltda';
    const fullText = (commercialName + ' ' + sourceUrl).toLowerCase();
    if (/beauty\s*pet/i.test(fullText)) {
      brand = 'Beauty Pet';
    } else if (/speto/i.test(fullText)) {
      brand = 'Speto';
    } else {
      brand = 'Baw Waw';
    }
  } else if (
    isAlisul ||
    /alisul\.com\.br/i.test(sourceUrl) ||
    /frost|atacama|funny\s*dog|funny\s*cat|astro|bravo|sapeca|nhock|trotter|tango|leroy|jazz|alix/i.test(commercialName)
  ) {
    manufacturerLegalName = 'Alisul Alimentos S.A.';
    const fullText = (commercialName + ' ' + sourceUrl).toLowerCase();
    if (/frost/i.test(fullText)) {
      brand = 'Frost';
    } else if (/atacama/i.test(fullText)) {
      brand = 'Atacama';
    } else if (/funny\s*dog/i.test(fullText)) {
      brand = 'Funny Dog';
    } else if (/funny\s*cat/i.test(fullText)) {
      brand = 'Funny Cat';
    } else if (/astro/i.test(fullText)) {
      brand = 'Astro';
    } else if (/bravo/i.test(fullText)) {
      brand = 'Bravo';
    } else if (/sapeca/i.test(fullText)) {
      brand = 'Sapeca';
    } else if (/nhock/i.test(fullText)) {
      brand = 'Nhock';
    } else if (/trotter/i.test(fullText)) {
      brand = 'Trotter';
    } else if (/tango/i.test(fullText)) {
      brand = 'Tango';
    } else if (/leroy/i.test(fullText)) {
      brand = 'LeRoy';
    } else if (/jazz/i.test(fullText)) {
      brand = 'Jazz';
    } else if (/alix/i.test(fullText)) {
      brand = 'Alix';
    } else {
      brand = 'Alisul';
    }
  } else if (isPetz || /selections\s*for\s*pet/i.test(commercialName)) {
    brand = 'Selections for Pets';
    manufacturerLegalName = 'Pet Center Comércio e Participações S.A.';
  } else if (isCobasi || /\bjoy\b/i.test(commercialName)) {
    brand = 'Joy';
    manufacturerLegalName = 'Cobasi Comércio de Produtos Básicos e Artigos para Animais S.A.';
  } else if (isNutrimais || /nutrimais\.ind\.br/i.test(sourceUrl) || /nutrimais/i.test(commercialName)) {
    brand = 'Nutrimais';
    manufacturerLegalName = 'Nutrimais Brasil Indústria e Comércio de Rações Ltda';
  } else if (isAlinutri || /alinutri\.ind\.br/i.test(sourceUrl)) {
    manufacturerLegalName = 'Nutriave Alimentos Ltda.';
    const fullText = (commercialName + ' ' + sourceUrl).toLowerCase();
    if (/nature\s*f[óo]rmula\s*pro|nature-formula-pro/i.test(fullText)) {
      brand = 'Nature Fórmula Pro';
    } else if (/nature\s*f[óo]rmula|nature-formula/i.test(fullText)) {
      brand = 'Nature Fórmula';
    } else if (/receita\s*especial|receita-especial/i.test(fullText)) {
      brand = 'Receita Especial';
    } else if (/docat/i.test(fullText)) {
      brand = 'DoCat';
    } else if (/ray\s*cat|raycat/i.test(fullText)) {
      brand = 'Raycat';
    } else if (/ammy\s*cat/i.test(fullText)) {
      brand = 'Ammy Cat';
    } else if (/ammy\s*dog/i.test(fullText)) {
      brand = 'Ammy Dog';
    } else if (/ammy/i.test(fullText)) {
      brand = 'Ammy';
    } else if (/evolute/i.test(fullText)) {
      brand = 'Evolute';
    } else if (/k-?dengo|kdengo/i.test(fullText)) {
      brand = 'Kdengo';
    } else if (/denguinho/i.test(fullText)) {
      brand = 'Denguinho';
    } else if (/xerife/i.test(fullText)) {
      brand = 'Xerife';
    } else if (/bidog/i.test(fullText)) {
      brand = 'Bidog';
    } else {
      brand = 'Alinutri';
    }
  } else if (isEquilibrio) {
    manufacturerLegalName = 'ADM do Brasil Ltda.';
    if (/veterinary/i.test(sourceUrl)) {
      brand = 'Equilíbrio Veterinary';
    } else if (/equilibrio-black/i.test(sourceUrl)) {
      brand = 'Equilíbrio Black';
    } else {
      brand = 'Equilíbrio';
    }
  } else if (isMatsuda) {
    manufacturerLegalName = 'Matsuda Minas Alimentos Ltda.';
    if (/m-line/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'M-Line';
    } else if (/vittamax/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'VittaMax';
    } else if (/smack/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Smack';
    } else if (/thor/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Thor';
    } else {
      brand = 'Matsuda Pet';
    }
  } else if (isGuabi) {
    brand = 'Guabi Natural';
    manufacturerLegalName = 'BRF Pet S.A.';
  } else if (isThree) {
    manufacturerLegalName = 'BRF Pet S.A.';
    if (/three\s*cats|cat/i.test(commercialName + ' ' + sourceUrl)) {
      brand = 'Three Cats';
    } else {
      brand = 'Three Dogs';
    }
  } else if (isPetlove || /nutrilus/i.test(commercialName)) {
    brand = 'Nutrilus';
    manufacturerLegalName = 'Petsupermarket Comércio de Produtos para Animais S.A.';
  } else if (isVbAlimentos || /vbalimentos\.com\.br/i.test(sourceUrl) || /finotrato|besser|japi|prestige|dogfit|catfit|benvo|pleno/i.test(commercialName)) {
    manufacturerLegalName = 'VB Alimentos Indústria e Comércio Ltda.';
    const t = (commercialName + ' ' + sourceUrl).toLowerCase();
    if (/finotrato\s*nature/i.test(t)) {
      brand = 'Finotrato Nature';
    } else if (/finotrato\s*prime/i.test(t)) {
      brand = 'Finotrato Prime';
    } else if (/finotrato\s*gold/i.test(t)) {
      brand = 'Finotrato Gold';
    } else if (/finotrato\s*select/i.test(t)) {
      brand = 'Finotrato Select';
    } else if (/finotrato\s*sach[êe]|sache/i.test(t)) {
      brand = 'Finotrato Sachê';
    } else if (/finotrato\s*pat[êe]|pate/i.test(t)) {
      brand = 'Finotrato Patê';
    } else if (/finotrato\s*biscoito/i.test(t)) {
      brand = 'Finotrato Biscoito';
    } else if (/finotrato\s*bifinho/i.test(t)) {
      brand = 'Finotrato Bifinho';
    } else if (/finotrato\s*cat\s*nuggets|nuggets/i.test(t)) {
      brand = 'Finotrato Cat Nuggets';
    } else if (/finotrato\s*cat\s*stix|cat\s*stix/i.test(t)) {
      brand = 'Finotrato Cat Stix';
    } else if (/finotrato\s*dog\s*stix|dog\s*stix/i.test(t)) {
      brand = 'Finotrato Dog Stix';
    } else if (/besser\s*natural/i.test(t)) {
      brand = 'Besser Natural';
    } else if (/besser\s*gourmet/i.test(t)) {
      brand = 'Besser Gourmet';
    } else if (/besser/i.test(t)) {
      brand = 'Besser';
    } else if (/japi\s*plus/i.test(t)) {
      brand = 'Japi Plus';
    } else if (/japi\s*tradicional/i.test(t)) {
      brand = 'Japi Tradicional';
    } else if (/japi/i.test(t)) {
      brand = 'Japi';
    } else if (/prestige/i.test(t)) {
      brand = 'Prestige';
    } else if (/dogfit/i.test(t)) {
      brand = 'Dogfit Natural';
    } else if (/catfit/i.test(t)) {
      brand = 'Catfit Natural';
    } else if (/pleno/i.test(t)) {
      brand = 'Pleno';
    } else if (/benvo/i.test(t)) {
      brand = 'Benvo';
    } else {
      brand = 'Finotrato';
    }
  } else if (isTutano || /tutanopet\.com\.br/i.test(sourceUrl) || /\btutano\b/i.test(commercialName)) {
    brand = 'Tutano';
    manufacturerLegalName = 'Cargill Agrícola S.A.';
  } else if (isFoster || /fosterpet\.com\.br/i.test(sourceUrl) || /\bfoster\b/i.test(commercialName)) {
    brand = 'Foster';
    manufacturerLegalName = 'Super Foods Nutrição Animal Ltda.';
  } else if (isDalpet || /dalpet\.com\.br/i.test(sourceUrl) || /\b(?:pro\s*omega|daldog|dalcat)\b/i.test(commercialName)) {
    if (/pro[-_\s]*[oôó]mega/i.test(commercialName)) {
      brand = 'Pro Ômega';
    } else if (/dalcat/i.test(commercialName)) {
      brand = 'DalCat';
    } else if (/daldog/i.test(commercialName)) {
      brand = 'DalDog';
    } else {
      brand = 'DalPet';
    }
    manufacturerLegalName = 'Dalpet Alimentos Ltda.';
  }

  // Se não foi identificado pelo nome nem URL, mas o breadcrumb indicar PremieR
  if (
    !commercialName.startsWith('PremieR') &&
    !commercialName.startsWith('GoldeN') &&
    !commercialName.startsWith('Golden') &&
    !commercialName.startsWith('Vitta') &&
    !commercialName.startsWith("Hill's") &&
    !commercialName.startsWith('GranPlus') &&
    !isGranPlus &&
    !isNutrire &&
    !isSpecialNutri &&
    !isRacoesReis &&
    !isAlisul &&
    !isPetz &&
    !isCobasi &&
    !isPetlove &&
    !isNutrimais &&
    !isAlinutri &&
    !isEquilibrio &&
    !isMatsuda &&
    !isGuabi &&
    !isThree &&
    !isVbAlimentos &&
    !isTutano &&
    !isFoster &&
    !isDalpet &&
    !/dalpet\.com\.br/i.test(sourceUrl) &&
    !/\b(?:pro\s*omega|daldog|dalcat)\b/i.test(commercialName) &&
    !/fosterpet\.com\.br/i.test(sourceUrl) &&
    !/\bfoster\b/i.test(commercialName) &&
    !/tutanopet\.com\.br/i.test(sourceUrl) &&
    !/\btutano\b/i.test(commercialName) &&
    !/vbalimentos\.com\.br/i.test(sourceUrl) &&
    !/finotrato|besser|japi|prestige|dogfit|catfit|benvo|pleno/i.test(commercialName) &&
    !/alinutri\.ind\.br/i.test(sourceUrl) &&
    !/nature\s*f[óo]rmula|receita\s*especial|docat|raycat|ammy|evolute|kdengo|denguinho|xerife|bidog/i.test(commercialName) &&
    !/nutrimais/i.test(commercialName) &&
    !/nutrimais\.ind\.br/i.test(sourceUrl) &&
    !/selections/i.test(commercialName) &&
    !/joy/i.test(commercialName) &&
    !/baw\s*waw|beauty\s*pet|speto/i.test(commercialName) &&
    !/granplus/i.test(commercialName) &&
    !/granplus\.com\.br/i.test(sourceUrl) &&
    !/nutrilus/i.test(commercialName) &&
    !/petlove\.com\.br/i.test(sourceUrl) &&
    !/optimum/i.test(commercialName) &&
    !/optimumpet\.com\.br/i.test(sourceUrl) &&
    !/equilibrio|matsuda|vittamax|m-line|smack|thor|guabi|three\s*dogs|three\s*cats/i.test(commercialName) &&
    !/equilibrio-petfood\.com|matsudapet\.com\.br|guabinatural\.com\.br|threepetfood\.com\.br/i.test(sourceUrl) &&
    !/f[óo]rmula\s*natural|adimax|origens|magnus|qualidy|whiskas|pedigree|royal|purina|biofresh|guabi|special|bionatural|farmina|n&d|cibau|matisse|ecopet|quatree|prohealth|allcats|qualiday|qualyday|croc|hill|brain|lux\s*brain|f[ãa]mil|famil|kiara|dodi|mimo|fortbrain|fvo|bomguy|coldog|dominium|dudogs|ducats|zuppy|plus\s*pet|fanny|folks|puruca|katita|wolfen|chanin|colcat|ghatum|nutrire|monello|birbo|bolt|bandit|bancat|specialnutri|quidog|quicats|super\s*dog|super\s*cat|special\s*care|frost|atacama|funny\s*dog|funny\s*cat|astro|bravo|sapeca|nhock|trotter|tango|leroy|jazz|alix/i.test(commercialName) &&
    !/specialcat|specialdog|adimax\.com\.br|farmina\.com|quatreepet\.com\.br|royalcanin\.com|purina\.com\.br|petfoodsolution\.com\.br|hillspet\.com\.br|fortbrain\.com\.br|fvoalimentos\.com\.br|nutrire\.ind\.br|specialnutri\.com\.br|racoesreis\.com\.br|alisul\.com\.br|petz\.com\.br|cobasi\.com\.br/i.test(sourceUrl)
  ) {
    commercialName = 'PremieR ' + commercialName;
  }
  commercialName = commercialName.replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();

  // 4. Espécie, Fase de Vida, Porte, Formato
  const isDual = /c[ãa]es\s*e\s*gatos/i.test(commercialName) || /c[ãa]es\s*e\s*gatos/i.test(sourceUrl);
  const isGato = /gato|gatos|felin|catchow|cat-chow|fancy-feast|friskies|miaow|nugget|ducats?|bancat|\/cats\/|\bcat\b|\bcats\b/i.test(commercialName + ' ' + sourceUrl + ' ' + quatreeAnimalType);
  const isCao = !isGato && (/c[ãa]o|c[ãa]es|cachorro|dogchow|dog-chow|bolt|bandit|\/dogs\//i.test(commercialName) || /c[ãa]o|c[ãa]es|cachorro|dogchow|dog-chow|bolt|bandit|\/dogs\//i.test(sourceUrl) || (!isRoyalCanin && /canin/i.test(commercialName + ' ' + sourceUrl)));

  let species: 'GATO' | 'CAO' | 'CAO_E_GATO' = 'CAO';
  if (isDual) species = 'CAO_E_GATO';
  else if (isGato) species = 'GATO';
  else if (isCao) species = 'CAO';

  let lifeStage: 'ADULTO' | 'CRESCIMENTO_INICIAL' | 'CRESCIMENTO_FINAL' | 'SENIOR' = 'ADULTO';
  if (/filhote|junior|j[úu]nior|puppy|kitten|crescimento/i.test(commercialName + ' ' + sourceUrl)) lifeStage = 'CRESCIMENTO_INICIAL';
  else if (/7 a 11 anos|acima de 12 anos|senior|sênior|melhor\s*idade|idoso|mature|maduro|7\s*\+|10\s*\+/i.test(commercialName) || /10\+|senior-7/i.test(sourceUrl)) lifeStage = 'SENIOR';

  let breedSize: 'TODOS' | 'MINI_PEQUENO' | 'MEDIO_GRANDE' = 'TODOS';
  if (/porte\s*pequeno|pequeno\s*porte|mini|ra[çc]as?\s*pequenas?|small\s*bites/i.test(commercialName + ' ' + sourceUrl)) {
    breedSize = 'MINI_PEQUENO';
  } else if (/porte\s*grande|grande\s*porte|grandes\s*e\s*gigantes|m[ée]dio|medium|maxi|giant|ra[çc]as?\s*(?:m[ée]dias|grandes|gigantes)/i.test(commercialName + ' ' + sourceUrl)) {
    breedSize = 'MEDIO_GRANDE';
  }

  let foodType: 'SECO' | 'UMIDO' =
    /úmido|umido|gourmet|sach[êe]|pat[êe]|lata|creminho|linha-umida/i.test(commercialName + ' ' + sourceUrl) ? 'UMIDO' : 'SECO';
  if (isQuatree && /miaow/i.test(commercialName + ' ' + sourceUrl)) {
    foodType = 'UMIDO';
  } else if (isQuatree && !/sache|úmido|umido/i.test(commercialName + ' ' + sourceUrl)) {
    foodType = 'SECO';
  } else if (isSpecialNutri) {
    foodType = 'SECO';
  } else if (isVbAlimentos) {
    if (/sach[êe]|sache|pat[êe]|pate/i.test(commercialName + ' ' + sourceUrl)) {
      foodType = 'UMIDO';
    } else {
      foodType = 'SECO';
    }
  }

  // 4.1 Categoria Legal e Condição Coadjuvante
  let legalCategory: 'ALIMENTO_COMPLETO' | 'ALIMENTO_COADJUVANTE' | 'ALIMENTO_COMPLEMENTAR' = 'ALIMENTO_COMPLETO';
  let coadjuvanteCondition: string | null = null;

  if (/nutri[çc][ãa]o cl[íi]nica|vet\s*care|vet\s*life|veterinary-diet|prescription-diet|\/pd-|coadjuvante|\/veterinary\/|equilibrio\s*veterinary/i.test(commercialName + ' ' + sourceUrl)) {
    legalCategory = 'ALIMENTO_COADJUVANTE';
    const t = (commercialName + ' ' + sourceUrl).toLowerCase();
    if (/renal|\bre\b|\bk-?d\b|kidney/i.test(t)) coadjuvanteCondition = 'RENAL';
    else if (/urin[áa]ri|struvite|ossalati|\bst\b|\bc-?d\b|\bu-?d\b/i.test(t)) coadjuvanteCondition = 'URINARIO';
    else if (/recupera|convalescence|\ba-?d\b|urgent/i.test(t)) coadjuvanteCondition = 'RECUPERACAO';
    else if (/obesidade|obesity|overweight|perda de peso|controle de peso|\bod\b|\br-?d\b|\bw-?d\b|metabolic|glucose/i.test(t)) coadjuvanteCondition = 'OBESIDADE';
    else if (/diabet/i.test(t)) coadjuvanteCondition = 'DIABETES';
    else if (/gastro|gastrointestinal|\bgi\b|\bi-?d\b|biome|intestinal/i.test(t)) coadjuvanteCondition = 'GASTROINTESTINAL';
    else if (/hipoalerg|hypoallergenic|hydroli|ultrahypo|pele sens[íi]vel|fish & potato|pork & potato|\bz-?d\b|\bd-?d\b|derm/i.test(t)) coadjuvanteCondition = 'HIPOALERGENICO';
    else if (/hep[áa]t|hepatic|\bl-?d\b/i.test(t)) coadjuvanteCondition = 'HEPATICO';
    else if (/card[ií]ac/i.test(t)) coadjuvanteCondition = 'CARDIACO';
    else if (/articular|joint|\bjt\b|\bj-?d\b/i.test(t)) coadjuvanteCondition = 'ARTICULAR';
    else if (/onc|on-care/i.test(t)) coadjuvanteCondition = 'OUTRO';
    else coadjuvanteCondition = 'OUTRO';
  } else if (
    !/(?:oral[-\s]*care|cuidado\s*dental)/i.test(commercialName + ' ' + sourceUrl) &&
    (/(?:cookie|cookies|biscuit|biscuits|biscoito|biscoitos|snack|snacks|petisco|petiscos|party\s*mix|party-mix|bifinho|bifinhos|creminho|mastig[áa]vel|\bosso\b|\bossos\b|casco|orelha|traqueia|chifre|(?<!small[_\s-]|mini[_\s-]|medium[_\s-]|maxi[_\s-]|large[_\s-])\bbites\b|nugget|miaow|dentastix|dental\s*(?:clean|bar|stick|bites|snack|petisco|mastig[áa]vel)|biscrok|filezitos|marrobone|\bmolho\s+especial\b|molho-especial|(?<!ao[-\s]+)\bmolho\b)/i.test(commercialName + ' ' + sourceUrl) ||
      /n[ãa]o\s+substitui\s+(?:o\s+)?alimento\s+completo/i.test(html) ||
      (/alimento\s+espec[íi]fico/i.test(html) && !/alimento\s+completo/i.test(html)) ||
      /n&d-natural/i.test(sourceUrl) ||
      /premier.*gourmet/i.test(commercialName) ||
      (/guabi.*natural/i.test(commercialName + ' ' + sourceUrl) && /sach[êe]|sache/i.test(commercialName + ' ' + sourceUrl)) ||
      /complementar\s+a\s+alimenta[çc][ãa]o/i.test(html) ||
      (!/alimento\s+completo/i.test(html) && /gourmet/i.test(commercialName) && !/golden.*gourmet.*gato|quatree|purina|proplan|fancy\s*feast|granplus|special\s*care|specialnutri|astro/i.test(commercialName + ' ' + sourceUrl)))
  ) {
    legalCategory = 'ALIMENTO_COMPLEMENTAR';
  }
  if (isSpecialNutri) {
    legalCategory = 'ALIMENTO_COMPLETO';
  }
  if ((isGuabi || isThree) && foodType === 'SECO') {
    legalCategory = 'ALIMENTO_COMPLETO';
  }
  if (isRacoesReis && /dental-care|snack|bifinho|biscoito|osso/i.test(sourceUrl + ' ' + commercialName)) {
    legalCategory = 'ALIMENTO_COMPLEMENTAR';
  }
  if (isVbAlimentos && /bifinho|biscoito|stix|nugget|snack/i.test(commercialName + ' ' + sourceUrl)) {
    legalCategory = 'ALIMENTO_COMPLEMENTAR';
  }
  if (isFoster && /snack|bifinho/i.test(commercialName + ' ' + sourceUrl)) {
    legalCategory = 'ALIMENTO_COMPLEMENTAR';
  }

  // 5. Extração de Composição e Garantias a partir do DOM
  let compText = isQuatree ? quatreeCompText : '';
  let garText = isQuatree ? quatreeGarText : '';

  if (isPetz) {
    const petzComp = $('dl[data-testid="product-info-composição"] dd').text().trim();
    if (petzComp) compText = petzComp;
    const petzGar = $('dl[data-testid="product-info-níveis-de-garantia"] dd').text().trim();
    if (petzGar) garText = petzGar;
  }

  if (isCobasi) {
    const container = $('div[class*="DetailsContainerAccordion"]').first();
    if (container.length) {
      container.find('td, th').each((_, el) => {
        $(el).append(' ');
      });
      container.find('tr').each((_, el) => {
        $(el).append('\n');
      });

      container.find('h2, h3').each((_, el) => {
        const heading = $(el).text().trim();
        if (!compText && /^(?:Ingredientes|Composi[çc][ãa]o\s*B[áa]sica)/i.test(heading)) {
          let nextNode = el.nextSibling;
          const textParts: string[] = [];
          while (nextNode) {
            if (nextNode.type === 'tag' && nextNode.name && /^(?:h2|h3)$/i.test(nextNode.name)) break;
            if (nextNode.type === 'text') textParts.push((nextNode as any).data);
            else if (nextNode.type === 'tag') textParts.push($(nextNode).text());
            nextNode = nextNode.nextSibling;
          }
          compText = textParts.join(' ').replace(/\s+/g, ' ').trim();
        } else if (!garText && /N[íi]veis\s+de\s+Garantia/i.test(heading)) {
          let nextNode = el.nextSibling;
          const textParts: string[] = [];
          while (nextNode) {
            if (nextNode.type === 'tag' && nextNode.name && /^(?:h2|h3)$/i.test(nextNode.name)) break;
            if (nextNode.type === 'text') textParts.push((nextNode as any).data);
            else if (nextNode.type === 'tag') textParts.push($(nextNode).text());
            nextNode = nextNode.nextSibling;
          }
          garText = textParts.join(' ').replace(/\s+/g, ' ').trim();
        }
      });
    }
  }

  if (isPetlove) {
    $('.properties__list').each((_, el) => {
      const propName = $(el).find('.properties__list__name').text().trim();
      if (/composi/i.test(propName)) {
        compText = $(el).find('.properties__list__value').text().trim();
      }
    });

    $('.long-specification table, table').each((_, table) => {
      const prevHeading = $(table).parent().find('h2, h3, h4, .font-heading').text() ||
        $(table).prev('h2, h3, h4').text();
      const tableText = $(table).text();
      if (/n[íi]veis\s+de\s+garantia/i.test(prevHeading) || /umidade|prote[íi]na\s+bruta|extrato\s+et[ée]reo/i.test(tableText)) {
        const rows: string[] = [];
        $(table).find('tr').each((_, tr) => {
          const cells = $(tr).find('td, th').map((_, c) => $(c).text().trim()).get();
          if (cells.length >= 2) {
            rows.push(cells.join(' : '));
          }
        });
        if (rows.length > 0 && !garText) {
          garText = rows.join('\n');
        }
      }
    });
  }

  if (isNutrimais) {
    const compP = $('p.composicao-basica__texto').text().trim();
    if (compP) {
      compText = compP;
    }
    const tableFormula = $('table.tabela-formula__table');
    if (tableFormula.length) {
      const rows: string[] = [];
      tableFormula.find('tr').each((_, tr) => {
        const tds = $(tr).find('td').map((_, td) => $(td).text().trim()).get();
        if (tds.length >= 2) {
          rows.push(tds.join(' '));
        }
      });
      if (rows.length) {
        garText = rows.join('\n');
      }
    }
  }

  if (isAlinutri) {
    const compPanel = $('#garantia').text().trim();
    if (compPanel) {
      compText = compPanel;
    }
    const garPanel = $('#niveis_nutricionais').text().trim();
    if (garPanel) {
      garText = garPanel;
    }
  }

  if (isEquilibrio) {
    let compTarget = '';
    let garTarget = '';
    $('button, a').each((_, el) => {
      const t = $(el).text().trim();
      if (/Composi[çc][ãa]o\s+B[áa]sica/i.test(t)) {
        const target = $(el).attr('data-target') || $(el).attr('href');
        if (target && target.startsWith('#')) compTarget = target;
      } else if (/N[íi]veis\s+de\s+Garantia/i.test(t)) {
        const target = $(el).attr('data-target') || $(el).attr('href');
        if (target && target.startsWith('#')) garTarget = target;
      }
    });

    if (compTarget && $(compTarget).length) {
      compText = $(compTarget).text().trim().replace(/\s+/g, ' ');
    }
    if (!compText && $('#detalhamento-target-1, #mobile-detalhamento-target-1').length) {
      compText = $('#detalhamento-target-1, #mobile-detalhamento-target-1').first().text().trim().replace(/\s+/g, ' ');
    }
    if (!compText) {
      $('*').each((_, el) => {
        const fullText = $(el).text().trim().replace(/\s+/g, ' ');
        if (
          !compText &&
          /Composi[çc][ãa]o\s+[Bb][áa]sica/i.test(fullText) &&
          fullText.length > 50 &&
          fullText.length < 3000 &&
          !fullText.includes('Umidade (máx.)') &&
          !fullText.includes('Proteína Bruta (mín.)')
        ) {
          compText = fullText.replace(/^.*?Composi[çc][ãa]o\s+[Bb][áa]sica\s*/i, '').trim();
        }
      });
    }

    if (garTarget && $(garTarget).length) {
      const eqRows: string[] = [];
      $(`${garTarget} table tr`).each((_, tr) => {
        const cells = $(tr).find('td, th').map((_, c) => $(c).text().trim()).get();
        if (cells.length >= 2) eqRows.push(cells.join(' : '));
      });
      if (eqRows.length) garText = eqRows.join('\n');
      if (!garText) garText = $(garTarget).text().trim();
    }
    if (!garText && $('#detalhamento-target-0, #mobile-detalhamento-target-0').length) {
      const eqRows: string[] = [];
      $('#detalhamento-target-0 table tr, #mobile-detalhamento-target-0 table tr').each((_, tr) => {
        const cells = $(tr).find('td, th').map((_, c) => $(c).text().trim()).get();
        if (cells.length >= 2) eqRows.push(cells.join(' : '));
      });
      if (eqRows.length) garText = eqRows.join('\n');
      if (!garText) garText = $('#detalhamento-target-0, #mobile-detalhamento-target-0').first().text().trim();
    }
  }

  if (isMatsuda) {
    if (!compText) {
      $('p, div').each((_, el) => {
        const t = $(el).text().trim();
        if (!compText && /Composi[çc][ãa]o\s+b[áa]sica/i.test(t)) {
          const m = t.match(/Composi[çc][ãa]o\s+b[áa]sica[^\n:]*:\s*([\s\S]+)/i);
          if (m) compText = m[1].trim();
        }
      });
      if (!compText) {
        $('p, div').each((_, el) => {
          const t = $(el).text().trim();
          if (!compText && /Farinha de vísceras|Farinha de carne|Milho integral/i.test(t) && t.length > 50) {
            const m = t.match(/(?:Composi[çc][ãa]o\s+b[áa]sica[^\n:]*:\s*)?([\s\S]+)/i);
            compText = m ? m[1].trim() : t;
          }
        });
      }
      if (compText) {
        compText = compText.replace(/^[\s\S]*?Composi[çc][ãa]o\s+b[áa]sica(?:\s+do\s+produto)?[:\s]*/i, '').trim();
      }
    }
    if (!garText) {
      const mRows: string[] = [];
      $('table tr').each((_, tr) => {
        const row = $(tr).find('th, td').map((_, cell) => $(cell).text().trim()).get().join(' : ');
        if (row.length > 2) mRows.push(row);
      });
      if (mRows.length) garText = mRows.join('\n');
    }
  }

  if ((isGuabi || isThree) && !garText) {
    const gRows: string[] = [];
    $('h2').each((_, el) => {
      const h = $(el).text().trim();
      if (/Prote[íi]na|Extrato|Umidade|Mat[ée]ria|C[áa]lcio|F[óo]sforo|S[óo]dio|[Ôo]mega|EPA|DHA|Taurina|Energia/i.test(h)) {
        const val = $(el).next('p').text().trim() || $(el).parent().find('p').text().trim();
        if (val) gRows.push(`${h} ${val}`);
      }
    });
    if (gRows.length > 0) garText = gRows.join('\n');
  }

  // 5a-0. Extração de Next.js Flight Payload (Biofresh / GranPlus / Guabi / Three / BRF Pet)
  if (/biofreshpet\.com\.br|granplus\.com\.br|guabinatural\.com\.br|threepetfood\.com\.br/i.test(sourceUrl) || isGranPlus || isGuabi || isThree || html.includes('categoria-composicao-basica')) {
    const pushRegex = /self\.__next_f\.push\(\[1,\s*\"([\s\S]*?)\"\]\)/g;
    let chunk;
    let flightText = '';
    while ((chunk = pushRegex.exec(html)) !== null) {
      try {
        flightText += JSON.parse('"' + chunk[1] + '"');
      } catch {
        flightText += chunk[1];
      }
    }

    // Se for GranPlus / Guabi / Three, extrai níveis de garantia diretamente do DOM estruturado
    if ((isGranPlus || isGuabi || isThree) && !garText) {
      const granRows: string[] = [];
      $('h2').each((_, el) => {
        const t = $(el).text().trim();
        if (/Prote[íi]na|Extrato|Umidade|Mat[ée]ria|C[áa]lcio|F[óo]sforo|S[óo]dio|[Ôo]mega|EPA|DHA|Taurina/i.test(t)) {
          const valText = $(el).parent().text().replace(/\s+/g, ' ').trim();
          if (valText) granRows.push(valText);
        }
      });
      if (granRows.length > 0) {
        garText = granRows.join('\n');
      }
    }

    if (!compText) {
      const compDefMatch = flightText.match(/\"name\":\"Composi[çc][ãa]o B[áa]sica\"[^\}]*?\"content\":(?:\"\$([a-zA-Z0-9]+)\"|(\"[^\"]+\"))/i);
      if (compDefMatch) {
        if (compDefMatch[1]) {
          const compId = compDefMatch[1];
          let compContentMatch = flightText.match(new RegExp(`(?:^|\\n)${compId}:(?:T[0-9a-f]+,)?\"?([\\s\\S]*?)(?:\"?\\n[0-9a-f]+:|$)`));
          if (!compContentMatch) {
            compContentMatch = flightText.match(new RegExp(`(?:^|\\n)${compId}:(?:T[0-9a-f]+,)?([\\s\\S]*?)(?:\\n[0-9a-f]+:|$)`));
          }
          if (compContentMatch) {
            compText = compContentMatch[1].trim();
          }
        } else if (compDefMatch[2]) {
          compText = compDefMatch[2].replace(/^\"|\"$/g, '').trim();
        }
      }
      if (!compText) {
        const compRaw =
          flightText.match(/categoria-composicao-basica[\s\S]*?(Seleção de carnes frescas|Seleção de Ingredientes|Farinha de vísceras[^\"]+)/i) ||
          flightText.match(/(?:Farinha de [vV][íi]sceras|Carne mecanicamente separada|Carne de [bB]ovino|Mi[úu]dos de [oO]vinos|Quirera de [aA]rroz)[^\"\\]+/i);
        if (compRaw) compText = compRaw[1] ? compRaw[1].trim() : compRaw[0].trim();
      }
    }

    if (compText && /Sele[çc][ãa]o\s+de\s+Ingredientes/i.test(compText)) {
      const colonIdx = compText.indexOf(':');
      if (colonIdx !== -1) {
        compText = compText.slice(colonIdx + 1).trim();
      }
    }

    if (!garText) {
      const garDefMatch = flightText.match(/\"name\":\"N[íi]veis de garantia\"[^\}]*?\"content\":(?:\"\$([a-zA-Z0-9]+)\"|(\"[^\"]+\"))/i);
      if (garDefMatch) {
        if (garDefMatch[1]) {
          const garId = garDefMatch[1];
          const garContentMatch = flightText.match(new RegExp(`(?:^|\\n)${garId}:(?:T[0-9a-f]+,)?\"?([\\s\\S]*?)(?:\"?\\n[0-9a-f]+:|$)`));
          if (garContentMatch) {
            garText = garContentMatch[1].trim();
          }
        } else if (garDefMatch[2]) {
          garText = garDefMatch[2].replace(/^\"|\"$/g, '').trim();
        }
      }
      if (!garText) {
        const garRaw = flightText.match(/(?:<div>\s*<h2>Umidade[\s\S]*?Energia Metaboliz[áa]vel[\s\S]*?<\/div>)/i);
        if (garRaw) garText = garRaw[0].trim();
      }
    }
  }

  // 5a-0b. Extração Royal Canin Brasil
  if (isRoyalCanin) {
    $('[class*="ProductNutritionalInfo_nutritional-item-wrapper"]').each((_, el) => {
      const subtitle = $(el).find('[class*="nutritional-item-subtitle"]').text().trim().toUpperCase();
      const content = $(el).find('[data-testid="product-nutrition-content"]').text().trim();
      if ((subtitle.includes('COMPOSIÇÃO') || subtitle.includes('INGREDIENTES')) && !compText) {
        compText = content;
      } else if ((subtitle.includes('GARANTIDA') || subtitle.includes('ANÁLISE')) && !garText) {
        garText = content;
      } else if (subtitle.includes('ENERGIA')) {
        if (garText) garText += ' ' + content;
        else garText = content;
      }
    });
  }

  // 5a-0c. Accordions da Purina (Dog Chow, Cat Chow, Purina ONE, Pro Plan)
  if (/purina\.com\.br/i.test(sourceUrl) || $('#ingredientBody').length > 0 || $('[id*="ingredient"]').length > 0) {
    const candidates: string[] = [];
    $('#ingredientBody p, #ingredientBody div, .accordion-collapse p, .accordion-body p, [id*="ingredient"] p, div.composicao-basica p, p, div').each((_, el) => {
      const text = $(el).clone().children().remove().end().text().trim().replace(/\s+/g, ' ')
        || $(el).text().trim().replace(/\s+/g, ' ');
      if (text.length > 50 && (text.match(/,/g) || []).length >= 4) {
        if (/farinha|carne|gr[ãa]o\s+de\s+milho|milho|trigo|quirera|arroz|f[íi]gado|gl[úu]ten/i.test(text)) {
          if (!/^(?:Sem\s+adi[çc][ãa]o|Fortalece|Composto\s+mineral|Especifica[çc][õo]es\s+do\s+produto|Apoia\s+os|Alimento\s+completo|Para\s+gatos\s+a\s+partir|Para\s+c[ãa]es|Eventuais\s+substitutivos)/i.test(text)) {
            if (!candidates.includes(text)) candidates.push(text);
          }
        }
      }
    });

    candidates.sort((a, b) => {
      const clean = (s: string) => s
        .replace(/^(?:PREBI[ÓO]TICO\s+NATURAL\s+SEM\s+CORANTES[^\n]*?ALIMENTO\s+COMPLETO\s+PARA\s+GATOS\s*)/i, '')
        .replace(/^(?:LISTA\s+DE\s+INGREDIENTES\s*)?(?:Composi[çc][ãa]o\s+(?:b[áa]sica|qualitativa)?[^:]*:\s*|do\s+produto\s*:\s*)/i, '')
        .trim();
      const aClean = clean(a);
      const bClean = clean(b);
      const aStarts = /^(?:Carne|Farinha|Gr[ãa]o|Milho|Trigo|Quirera|Arroz|Mi[úu]dos)/i.test(aClean);
      const bStarts = /^(?:Carne|Farinha|Gr[ãa]o|Milho|Trigo|Quirera|Arroz|Mi[úu]dos)/i.test(bClean);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return bClean.length - aClean.length;
    });

    if (candidates.length > 0) {
      let best = candidates[0];
      best = best.replace(/^(?:PREBI[ÓO]TICO\s+NATURAL\s+SEM\s+CORANTES[^\n]*?ALIMENTO\s+COMPLETO\s+PARA\s+GATOS\s*)/i, '');
      best = best.replace(/^(?:LISTA\s+DE\s+INGREDIENTES\s*)?(?:Composi[çc][ãa]o\s+(?:b[áa]sica|qualitativa)?[^:]*:\s*|do\s+produto\s*:\s*)/i, '');
      best = best.trim();
      compText = best;
    }

    if (!garText) {
      $('.accordion-item').each((_, el) => {
        const headerText = $(el).find('.accordion-header, button').text().trim().toLowerCase();
        if (headerText.includes('garantia') || headerText.includes('nutricional')) {
          garText = extractStructuredText($(el).find('.accordion-body, .accordion-collapse'), $);
        }
      });
    }
  }

  // 5a-0d. Extração Hill's Pet Nutrition (Accordions AEM e Tabela de Matéria Seca)
  if (isHills) {
    $('.cmp-accordion__button').each((_, btn) => {
      const title = $(btn).find('.cmp-accordion__title').text().trim() || $(btn).text().trim();
      if (/ingrediente/i.test(title)) {
        const panel = $(btn).closest('.cmp-accordion__item').find('.cmp-accordion__panel');
        const txt = panel.text().replace(/\s+/g, ' ').trim();
        if (txt && !compText) compText = txt;
      }
    });

    if (!compText) {
      $('.text-segments, .textTool').each((_, el) => {
        const t = $(el).text().replace(/\s+/g, ' ').trim();
        if (/Quirera|Farinha de|Grão de|Carne de|Frango/i.test(t) && t.length > 50 && t.length < 2500) {
          if (!compText && t.includes(',')) compText = t;
        }
      });
    }

    $('table').each((_, tbl) => {
      const text = $(tbl).text();
      if (/Matéria Seca|Nutriente/i.test(text)) {
        const rows: string[] = [];
        $(tbl).find('tr').each((__, tr) => {
          const cells = $(tr).find('td,th').map((___, td) => $(td).text().trim().replace(/\s+/g, ' ')).get();
          if (cells.length >= 2) {
            rows.push(cells.join(' : '));
          }
        });
        if (rows.length > 0 && !garText) {
          garText = rows.join('\n');
        }
      }
    });
  }

  // 5-fortbrain. Fortbrain / Answer Alimentos (.composicao-basica e .niveis-garantia)
  if (!compText && $('.composicao-basica, #composicao-basica').length > 0) {
    const el = $('.composicao-basica, #composicao-basica');
    const clone = el.clone();
    clone.find('h1, h2, h3, h4, .brand, .product-header').remove();
    const rawHtml = clone.html() || '';
    const spaced = rawHtml
      .replace(/&nbsp;/g, ' ')
      .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, ' ')
      .replace(/<(?:p|div|li|tr|br|h[1-6])(?:\s+[^>]*)?>/gi, ' ');
    const txt = cheerio.load(spaced).root().text().replace(/\s+/g, ' ').trim();
    if (txt) compText = txt;
  }
  if (!garText && $('.niveis-garantia, #niveis-garantia').length > 0) {
    const el = $('.niveis-garantia, #niveis-garantia');
    const clone = el.clone();
    clone.find('h1, h2, h3, h4').remove();
    const txt = extractStructuredText(clone, $);
    if (txt) garText = txt;
  }

  // 5-nutrire. Nutrire Alimentos (Select by Monello, Monello, Birbo, Bolt, Bandit, Bancat, Monello Bites)
  if (isNutrire) {
    $('h5').each((_, el) => {
      const heading = $(el).text().trim();
      const parent = $(el).parent();
      if (/composição/i.test(heading) && !compText) {
        let txt = parent.text().replace(/\s+/g, ' ').trim();
        txt = txt
          .replace(/^Especifica[çc][õo]es\s*/i, '')
          .replace(/^COMPOSI[ÇC][ÃA]O\s*(?:B[ÁA]SICA)?\s*(?:DO\s*PRODUTO)?[:\s]*/i, '')
          .trim();
        compText = txt;
      } else if (/garantia/i.test(heading) && !garText) {
        const garItems: string[] = [];
        parent.find('li, tr, p').each((_, item) => {
          const t = $(item).text().replace(/\s+/g, ' ').trim();
          if (t && !/N[ÍI]VEIS\s*DE\s*GARANTIA/i.test(t)) garItems.push(t);
        });
        if (garItems.length > 0) {
          garText = garItems.join('\n');
        } else {
          let txt = parent.text().replace(/\s+/g, ' ').trim();
          txt = txt
            .replace(/^Especifica[çc][õo]es\s*/i, '')
            .replace(/^N[ÍI]VEIS\s*DE\s*GARANTIA[:\s]*/i, '')
            .trim();
          garText = txt;
        }
      }
    });
  }

  // 5-specialnutri. Special Nutri Alimentos (.card-rotulo com .card-header e .card-body)
  if (isSpecialNutri) {
    $('.card-rotulo').each((_, el) => {
      const header = $(el).find('.card-header').text().trim();
      if (/n[íi]veis\s*de\s*garantia/i.test(header) && !garText) {
        garText = extractStructuredText($(el).find('.card-body'), $);
      } else if (/composi[çc][ãa]o/i.test(header) && !compText) {
        const p = $(el).find('.card-body').find('p').first();
        compText = (p.length > 0 ? p.text() : $(el).find('.card-body').text()).replace(/\s+/g, ' ').trim();
      }
    });
  }

  // 5-alisul. Alisul Alimentos (Frost, Atacama, Funny Dog, Funny Cat, Astro, Bravo, Sapeca, Nhock, Trotter, Tango, LeRoy, Jazz, Alix)
  if (isAlisul) {
    const tabs: string[] = [];
    $('.listaTextosItem').each((_, el) => {
      tabs.push($(el).text().replace(/\s+/g, ' ').trim());
    });
    if (tabs[1] && (!compText || compText.length < 20)) {
      compText = tabs[1];
    }
    if (tabs[2] && (!garText || garText.length < 20)) {
      garText = tabs[2];
    }
    if (tabs[3]) {
      garText = (garText ? garText + ' ' : '') + tabs[3];
    }
  }

  // 5-vbalimentos. VB Alimentos (Finotrato, Besser, Japi, Prestige, Dogfit, Catfit, Pleno, Benvo)
  if (isVbAlimentos) {
    const vbComp = $('#composicao-basica, div[id*="composicao"]').find('.entry-text').text().trim();
    if (vbComp && (!compText || compText.length < 20)) {
      compText = vbComp;
    }
    const vbGar = $('#niveis-de-garantia, div[id*="garantia"]').find('.entry-text').text().trim();
    if (vbGar && (!garText || garText.length < 20)) {
      garText = vbGar;
    }
  }

  // 5-tutano. Tutano Pet (Cargill Agrícola S.A. / Nutron Pet)
  if (isTutano) {
    const tutanoComp = $('.accordion:contains("Composição")').next('.panel').text().trim();
    if (tutanoComp && (!compText || compText.length < 20)) {
      compText = tutanoComp;
    }
    const garTable = $('.table-content').first();
    if (garTable.length > 0) {
      const rows: string[] = [];
      garTable.find('tr').each((_, tr) => {
        const tds = $(tr).find('td');
        if (tds.length >= 2) {
          const k = $(tds[0]).text().trim();
          const v = $(tds[1]).text().trim();
          if (k && v) rows.push(`${k} : ${v}`);
        }
      });
      if (rows.length > 0 && (!garText || garText.length < 20)) {
        garText = rows.join('\n');
      }
    }
  }

  // 5-foster. Foster Pet (Lupus Alimentos / Super Foods Nutrição Animal Ltda.)
  if (isFoster) {
    if (!compText || compText.length < 20) {
      $('h1, h2, h3, h4').each((_, el) => {
        if (/composi[çc][ãa]o/i.test($(el).text())) {
          const nextWidget = $(el).closest('.elementor-widget').next('.elementor-widget');
          if (nextWidget.length > 0 && !compText) {
            compText = nextWidget.text().trim().replace(/\s+/g, ' ');
          }
        }
      });
    }

    if (!garText || garText.length < 20) {
      $('table').each((_, tbl) => {
        const headerText = $(tbl).text();
        if (headerText.includes('Umidade') && headerText.includes('Proteína')) {
          const rows: string[] = [];
          $(tbl).find('tr').each((_, tr) => {
            const tds = $(tr).find('td, th');
            if (tds.length >= 2) {
              const k = $(tds[0]).text().trim().replace(/\s+/g, ' ');
              const v = $(tds[1]).text().trim().replace(/\s+/g, ' ');
              if (k && v && !k.toLowerCase().includes('atributo')) {
                rows.push(`${k} : ${v}`);
              }
            }
          });
          if (rows.length > 0 && !garText) garText = rows.join('\n');
        }
      });
    }
  }

  // 5a. JetTabs / Accordions / Elementor Nested Tabs (.e-n-tab-title)
  $('.e-n-tab-title').each((_, el) => {
    const title = $(el).text().trim();
    const controls = $(el).attr('aria-controls');
    if (controls) {
      const contentEl = $(`#${controls}`);
      if (contentEl.length > 0) {
        const content = extractStructuredText(contentEl, $);
        if (/composi[çc][ãa]o/i.test(title) && content && (!compText || compText.length < content.length)) {
          compText = content;
        }
        if (/garantia/i.test(title) && content && (!garText || garText.length < content.length)) {
          garText = content;
        }
      }
    }
  });

  $('.jet-toggle, .elementor-accordion-item').each((i, el) => {
    const title = $(el).find('.jet-toggle__label-text, .elementor-tab-title').text().trim();
    const contentEl = $(el).find('.jet-toggle__content, .elementor-tab-content');
    const content = extractStructuredText(contentEl, $);
    if (/composi[çc][ãa]o/i.test(title) && (!compText || compText.length < content.length)) compText = content;
    if (/garantia/i.test(title) && (!garText || garText.length < content.length)) garText = content;
  });

  // 5b. Accordions da PremieRpet (.mob-accordion)
  if (!compText || !garText) {
    $('.mob-accordion__header').each((_, el) => {
      const title = $(el).text().trim();
      const body = $(el).next('.mob-accordion__body');
      if (/composi[çc][ãa]o/i.test(title)) {
        if (!compText) {
          const paragraphs = body.find('p').map((_, el) => $(el).text().trim()).get().filter(Boolean);
          if (paragraphs.length > 0) {
            compText = paragraphs.join(' ');
          } else {
            const p = body.text().trim();
            if (p) compText = p;
          }
        }
        if (!garText) {
          const tableText = extractStructuredText(body, $);
          if (tableText) garText = tableText;
        }
      }
      if (/garantia/i.test(title) && !garText) {
        garText = extractStructuredText(body, $);
      }
    });
  }

  // 5b-2. PetRankings Ficha Técnica Custodiada (.ingredients-box)
  if (!compText && $('.ingredients-box').length > 0) {
    compText = $('.ingredients-box').first().text().trim();
  }

  // 5c. Elementor Off-Canvas / Abas Modernas (PremieRpet)
  if (!compText) {
    const elComp = $('[class*="e-off-canvas"][aria-label*="Composi"], div[aria-label*="Composi"]');
    if (elComp.length > 0) compText = extractStructuredText(elComp, $);
  }
  if (!garText) {
    const elGar = $('[class*="e-off-canvas"][aria-label*="Garantia"], div[aria-label*="Garantia"]');
    if (elGar.length > 0) garText = extractStructuredText(elGar, $);
  }

  // 5d. Abas WooCommerce (PremieR Pet, etc.)
  if (!compText) {
    const elComp = $('#tab-composicao, #tab-composicao_basica, .woocommerce-Tabs-panel--composicao, div[id*="composic"]');
    if (elComp.length > 0) compText = extractStructuredText(elComp, $);
  }
  if (!garText) {
    const elGar = $('#tab-niveis_garantia, #tab-garantias, .woocommerce-Tabs-panel--niveis_garantia, div[id*="garanti"]');
    if (elGar.length > 0) garText = extractStructuredText(elGar, $);
  }

  // 5d. Whiskas / Mars Petcare (Drupal)
  if (!compText) {
    $('.description-heading').each((_, el) => {
      if (/ingrediente/i.test($(el).text())) {
        const nextContent = $(el).next('.pdp_cooking_base_class__content-wysiwig, div').text().trim();
        if (nextContent && !compText) compText = nextContent;
      }
    });
  }
  if (!garText) {
    const nutritionTableText = $('.nutrition-table').text().trim();
    if (nutritionTableText && /prote[íi]na|umidade|extrato\s*et[ée]reo|mat[ée]ria\s*fibrosa/i.test(nutritionTableText)) {
      garText = nutritionTableText;
    }
  }

  // 5d-1. Elementos Semânticos Genéricos / Dossiê Sintético (.composicao-basica e .niveis-garantia)
  if (!compText) {
    const elComp = $('.composicao-basica, [class*="composicao-basica"]');
    if (elComp.length > 0) compText = extractStructuredText(elComp, $);
  }
  if (!garText) {
    const elGar = $('.niveis-garantia, [class*="niveis-garantia"]');
    if (elGar.length > 0) garText = extractStructuredText(elGar, $);
  }

  // 5d-2. Pedigree / Mars Petcare
  if (!compText && /pedigree\.com\.br/i.test(sourceUrl)) {
    const pedComp = $('li.ingredients .text p, .ingredients .text, .pdp_accordion_detail_block200-ingredients .text').first().text().trim();
    if (pedComp) compText = pedComp;
  }
  if (!garText && /pedigree\.com\.br/i.test(sourceUrl)) {
    const pedGarRows: string[] = [];
    $('li.nutritional-info table tr, .nutritional-info table tr').each((_, tr) => {
      const row = $(tr).find('th, td').map((_, cell) => $(cell).text().trim()).get().join(' : ');
      if (row && row.length > 2 && !row.startsWith('Porte') && !row.startsWith('Quantidade')) {
        pedGarRows.push(row);
      }
    });
    if (pedGarRows.length > 0) {
      garText = pedGarRows.join('\n');
    } else {
      const pedGar = $('li.nutritional-info table, li.nutritional-info .text, .nutritional-info table').first().text().trim();
      if (pedGar) garText = pedGar;
    }
  }

  // 5d-3. Purina / Nestlé Purina (Dog Chow, Cat Chow, Purina ONE, Pro Plan)
  if (!compText && (/purina\.com\.br/i.test(sourceUrl) || $('#ingredientBody').length > 0 || $('[id*="ingredient"]').length > 0)) {
    const candidates: string[] = [];
    $('#ingredientBody p, #ingredientBody div, .accordion-collapse p, .accordion-body p, [id*="ingredient"] p, div.composicao-basica p, p, div').each((_, el) => {
      const text = $(el).clone().children().remove().end().text().trim().replace(/\s+/g, ' ')
        || $(el).text().trim().replace(/\s+/g, ' ');
      if (text.length > 50 && (text.match(/,/g) || []).length >= 4) {
        if (/farinha|carne|gr[ãa]o\s+de\s+milho|milho|trigo|quirera|arroz|f[íi]gado|gl[úu]ten/i.test(text)) {
          if (!/^(?:Sem\s+adi[çc][ãa]o|Fortalece|Composto\s+mineral|Especifica[çc][õo]es\s+do\s+produto|Apoia\s+os|Alimento\s+completo|Para\s+gatos\s+a\s+partir|Para\s+c[ãa]es|Eventuais\s+substitutivos)/i.test(text)) {
            if (!candidates.includes(text)) candidates.push(text);
          }
        }
      }
    });

    candidates.sort((a, b) => {
      const clean = (s: string) => s
        .replace(/^(?:PREBI[ÓO]TICO\s+NATURAL\s+SEM\s+CORANTES[^\n]*?ALIMENTO\s+COMPLETO\s+PARA\s+GATOS\s*)/i, '')
        .replace(/^(?:LISTA\s+DE\s+INGREDIENTES\s*)?(?:Composi[çc][ãa]o\s+(?:b[áa]sica|qualitativa)?[^:]*:\s*|do\s+produto\s*:\s*)/i, '')
        .trim();
      const aClean = clean(a);
      const bClean = clean(b);
      const aStarts = /^(?:Carne|Farinha|Gr[ãa]o|Milho|Trigo|Quirera|Arroz|Mi[úu]dos)/i.test(aClean);
      const bStarts = /^(?:Carne|Farinha|Gr[ãa]o|Milho|Trigo|Quirera|Arroz|Mi[úu]dos)/i.test(bClean);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return bClean.length - aClean.length;
    });

    if (candidates.length > 0) {
      let best = candidates[0];
      best = best.replace(/^(?:PREBI[ÓO]TICO\s+NATURAL\s+SEM\s+CORANTES[^\n]*?ALIMENTO\s+COMPLETO\s+PARA\s+GATOS\s*)/i, '');
      best = best.replace(/^(?:LISTA\s+DE\s+INGREDIENTES\s*)?(?:Composi[çc][ãa]o\s+(?:b[áa]sica|qualitativa)?[^:]*:\s*|do\s+produto\s*:\s*)/i, '');
      best = best.trim();
      compText = best;
    }
  }

  // 5e. Special Cat / Special Dog / Special Croc (Manfrim)
  if (!compText) {
    const specialComp = $('#descricao-composicao').text().trim();
    if (specialComp) {
      compText = specialComp;
    } else {
      $('p, div, h2, h3, h4').each((_, el) => {
        const t = $(el).text().trim();
        if (/^Composi[çc][ãa]o\s+(?:qualitativa|b[áa]sica)[:\s]*$/i.test(t)) {
          const nextP = $(el).nextAll('p, div').first().text().trim();
          if (nextP && !compText) compText = nextP;
        }
      });
    }
  }
  if (!garText) {
    const specialGar = $('#descricao-garantia').text().trim();
    if (specialGar) garText = specialGar;
  }

  // 5f. Farmina Pet Foods (.titoletto, p.comp)
  if (!compText || !garText) {
    $('span.titoletto').each((_, el) => {
      const title = $(el).text().trim();
      const content = $(el).nextAll('p.comp, p').first().text().trim();
      if (/composi/i.test(title) && !compText) compText = content;
      if (/garanti/i.test(title) && !garText) garText = content;
    });
  }

  // 5f-2. Pet Food Solution (Composição básica/qualitativa e Níveis de garantia)
  if (isPetFoodSolution) {
    if (!compText) {
      const body = $('body').text();
      const m = body.match(/Composi[çc][ãa]o\s+(?:b[áa]sica|qualitativa)[^:]*:\s*([\s\S]{30,3500}?)(?:Enriquecimento|N[íi]veis|Modo|$)/i);
      if (m) compText = m[1].trim();
    }
    if (!garText) {
      const body = $('body').text();
      const m = body.match(/N[íi]veis\s+de\s+garantia[\s\S]{30,3000}?(?:Modo\s+de\s+Uso|Guia|Enriquecimento|$)/i);
      if (m) garText = m[0].trim();
    }
  }

  // 5g. Fallback de tabelas HTML
  if (!garText) {
    const tableRows: string[] = [];
    $('table tr').each((_, tr) => {
      const row = $(tr).find('th, td').map((_, cell) => $(cell).text().trim()).get().join(' : ');
      if (row && row.length > 2 && !row.startsWith('Porte') && !row.startsWith('Quantidade')) {
        tableRows.push(row);
      }
    });
    if (tableRows.length > 0) {
      garText = tableRows.join('\n');
    } else {
      const tableText = $('table').first().text().trim();
      if (tableText) garText = tableText;
    }
  }

  // 5g. Fallback de texto corrido
  const bodyText = extractStructuredBodyText($);
  if (!compText) {
    const m =
      bodyText.match(/composi[çc][ãa]o\s*(?:b[áa]sica|qualitativa)?[^\n]*\n([\s\S]{50,4000}?)(?:N[íi]veis\s+de\s+garantia|An[áa]lise\s+garantida|Enriquecimento|$)/i) ||
      bodyText.match(/Ingredientes\s*[:\n]\s*([\s\S]{50,4000}?)(?:An[áa]lise\s+garantida|N[íi]veis\s+de\s+garantia|Guia\s+alimentar|$)/i);
    if (m) compText = m[1].trim();
  }

  // Fallback curado para páginas onde o fabricante omitiu a composição no HTML ou publicou em inglês
  for (const [key, val] of Object.entries(CURATED_INGREDIENTS_FALLBACKS)) {
    if ((sourceUrl && sourceUrl.includes(key)) || (racoesReisCompImg && racoesReisCompImg.includes(key))) {
      if (
        !compText ||
        compText.length < 15 ||
        (compText.match(/,/g) || []).length < 2 ||
        /dispon[íi]vel nos tamanhos/i.test(compText) ||
        /Chicken viscera|brewers rice|ground corn|dehydrated poultry/i.test(compText) ||
        !/farinha|carne|arroz|milho|ave|frango|peixe|gl[úu]ten|prote[íi]na|ovo|soja/i.test(compText) ||
        (isRacoesReis && isSnackOrTreat)
      ) {
        compText = val;
        break;
      }
    }
  }

  // Validação estrita de ingredientes: se não contiver nenhum ingrediente zootécnico básico, descarta
  if (compText && (/dispon[íi]vel nos tamanhos/i.test(compText) || !/farinha|carne|arroz|milho|ave|frango|peixe|gl[úu]ten|prote[íi]na|ovo|soja|subproduto|couro|bovin|raspa/i.test(compText))) {
    compText = '';
  }

  if (!garText) {
    const m = bodyText.match(/(?:N[íi]veis\s+de\s+garantia|An[áa]lise\s+garantida)[\s\S]{50,4000}?(?:Enriquecimento|Tabela\s+de\s+consumo|Guia\s+alimentar|$)/i);
    if (m) garText = m ? m[0] : bodyText;
  }

  // 6. Níveis de Garantia
  // Remove tags HTML de garText e compText preservando quebras de linha em garText
  garText = garText.replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ');
  // Limpeza de notas de rodapé numéricas ou sobrescritas coladas a (mín.) ou (máx.) antes de dígitos de garantia
  garText = garText.replace(/\((?:m[íi]n|m[áa]x|m[íi]n\/m[áa]x)[^\)]*\)\s*([0-9¹²³⁴⁵⁶⁷⁸⁹\*]+)(?=\s+\d)/gi, (match, fn) => {
    return match.slice(0, match.length - fn.length);
  });
  compText = compText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  const parseValFromText = (text: string, pattern: RegExp): number | null => {
    const m = text.match(pattern);
    if (!m) return null;
    const rawVal = m[1];
    const val = parseNutritionNumber(rawVal);
    let capturedUnit = m[2];
    const matchEnd = (m.index ?? 0) + m[0].length;
    const afterSnippet = text.slice(matchEnd, matchEnd + 25);

    if (!capturedUnit) {
      const unitMatch = afterSnippet.match(/^\s*(?::\s*)?(%|g\/kg|mg\/kg|\bg\b)/i);
      if (unitMatch) {
        capturedUnit = unitMatch[1];
      }
    }

    const unit = (capturedUnit || '%').toLowerCase();

    // Se a unidade capturada não for % e houver percentual explícito logo após (ex: "90 g/kg (9%)" ou "20 g/kg : 2,00%")
    if (unit !== '%') {
      const parenPctMatch = afterSnippet.match(/^\s*(?::|\()?\s*(\d+(?:[\.,]\d+)?)\s*%\s*\)?/);
      if (parenPctMatch) {
        return parseNutritionNumber(parenPctMatch[1]);
      }
    }

    if (unit.includes('mg') || (!capturedUnit && val >= 50)) return Number((val / 10000).toFixed(4));
    if (unit.includes('g/kg') || unit === 'g' || (!capturedUnit && val > 5.0 && val < 50)) return Number((val / 10).toFixed(2));
    return val;
  };

  const parseGuarantee = (pattern: RegExp): number => {
    const m = garText.match(pattern);
    if (!m) return 0;
    return parseValFromText(garText.slice(m.index ?? 0), pattern) || 0;
  };

  const isComplementarParser = legalCategory === 'ALIMENTO_COMPLEMENTAR';

  let umidadeMaxPct = isHills
    ? 0
    : parseGuarantee(/(?:Umidade|Humedad)[^\d]*?(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i) ||
      (isComplementarParser ? 0 : foodType === 'UMIDO' ? 86.0 : 10.0);

  let proteinaBrutaMinPct =
    parseGuarantee(/Prote[íi]na(?:\s+(?:Bruta|Cruda|Bruna))?t?[^\d]*?(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i);

  // Correção de erro de digitação de rótulo oficial (ex: "1000 g/kg" em ração seca com 34% de PB)
  if (umidadeMaxPct >= 90 && proteinaBrutaMinPct > 15) {
    umidadeMaxPct = 10.0;
  }
  if (umidadeMaxPct > 50) foodType = 'UMIDO';

  let extratoEtereoMinPct =
    parseGuarantee(/(?:Extrato\s+Et[ée]r[eé]?[io]t?|Gordura\s*(?:Bruta|Total)?|L[íi]p[ií]d[ie]?os?)[^\d]*?(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i);

  let materiaMineralMaxPct =
    parseGuarantee(/(?:Mat[ée]ria\s+Mineralt?|Cinzas?|Cenizas?)[^\d]*?(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i) || 0;

  let materiaFibrosaMaxPct =
    parseGuarantee(/(?:Mat[ée]ria|Fibra)\s*(?:Fibrosa|Bruta|Cruda)[^\d]*?(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i) ||
    (isComplementarParser ? 0 : foodType === 'UMIDO' ? 1.5 : 3.5);

  // Extração determinística de Cálcio Mín. e Máx. (sem defaults artificiais em petiscos/mastigáveis)
  let { min: calcioMinPct, max: calcioMaxPct } = extractCalciumPrecise(
    garText,
    foodType,
    !isComplementarParser
  );

  let fosforoMinPct =
    parseGuarantee(/F[óo]sforo[^\d]*?(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i) ||
    (isComplementarParser ? 0 : foodType === 'UMIDO' ? 0.15 : 0.7);

  // Produtos mastigáveis / complementares sem tabela de níveis de garantia (IN MAPA 30/2009 e Portaria SDA 871/2023)
  if (isComplementarParser && proteinaBrutaMinPct <= 0 && extratoEtereoMinPct <= 0) {
    umidadeMaxPct = 0;
    materiaFibrosaMaxPct = 0;
    materiaMineralMaxPct = 0;
    calcioMinPct = 0;
    calcioMaxPct = null;
    fosforoMinPct = 0;
  }

  if (fosforoMinPct > 0 && fosforoMinPct < 0.05 && foodType === 'UMIDO') {
    // Correção de erro tipográfico de rotulagem do fabricante (ex: "3 mg/kg" em vez de "3 g/kg" = 0,30%)
    fosforoMinPct = 0.3;
  }

  // Fallback comprovado de rotulagem oficial para AllCanis Sênior Raças Médias e Grandes
  // (O site oficial do fabricante omitiu a primeira coluna da tabela por erro na página HTML)
  if (/allcanis-seniorrmg/i.test(sourceUrl) && (!proteinaBrutaMinPct || proteinaBrutaMinPct === 0)) {
    proteinaBrutaMinPct = 24.0;
    extratoEtereoMinPct = 9.0;
    materiaFibrosaMaxPct = 5.0;
    materiaMineralMaxPct = 8.5;
    calcioMinPct = 1.0;
    calcioMaxPct = 1.8;
    fosforoMinPct = 0.65;
  }

  let sodioMinPct: number | null = null;
  const sMatch = garText.match(/(?<!(?:de|com)\s+)\bS[óo]dio(?!\s*de)\b[^\d]{0,45}(?:(?:m[íi]n\.?|m[íi]nimo)[^\d]{0,20})?(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i);
  if (sMatch && !/sel[êe]nio\s+de\s+s[óo]dio|cloreto\s+de\s+s[óo]dio|iodato|hexametafosfato/i.test(sMatch[0])) {
    sodioMinPct = parseValFromText(garText.slice(sMatch.index!), /(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i);
  }
  if (sodioMinPct !== null && (sodioMinPct > 3.0 || sodioMinPct <= 0)) {
    sodioMinPct = null;
  }

  const omega3MinPct =
    parseGuarantee(/[ÔO]mega\s*3[^\d]*?(\d+(?:[\.,]\d+)?)\s*(%|g\/kg|mg\/kg|g)?/i) || null;


  // Energia Metabolizável
  let energiaMetabolizavelKcalKg: number | null = null;
  const emMatch =
    garText.match(/(\d{3,4}(?:[\.,]\d+)?|\d{1,2}(?:[\.,]\d{3}))\s*kcal(?:\/kg)?\b/i) ||
    bodyText.match(/(\d{3,4}(?:[\.,]\d+)?|\d{1,2}(?:[\.,]\d{3}))\s*kcal(?:\/kg)?\b/i) ||
    bodyText.match(/EM\s+Kcal\/Kg\s+(\d+(?:[\.,]\d+)?)/i);
  if (emMatch) {
    const raw = emMatch[1].trim();
    if (raw.includes(',')) {
      energiaMetabolizavelKcalKg = Math.round(parseFloat(raw.replace(',', '.')));
    } else if (raw.includes('.')) {
      const parts = raw.split('.');
      if (parts[1] && parts[1].length === 3) {
        energiaMetabolizavelKcalKg = parseInt(raw.replace('.', ''), 10);
      } else {
        energiaMetabolizavelKcalKg = Math.round(parseFloat(raw));
      }
    } else {
      energiaMetabolizavelKcalKg = parseInt(raw, 10);
    }
  }

  // 7. Ingredientes
  let cleanComp = compText
    .replace(/^(?:LISTA\s+DE\s+INGREDIENTES\s*)?(?:Composi[çc][ãa]o\s*(?:b[áa]sica|qualitativa)?[^:]*:\s*|do\s+produto\s*:\s*|do\s+alimento\s*:\s*)/i, '')
    .replace(/^do\s+produto\s*:\s*/i, '')
    .replace(/-- \d+ of \d+ --/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  cleanComp = cleanComp.split(/Eventuais\s+substitut(?:os|ivos)[:\s]/i)[0];
  cleanComp = cleanComp.split(/Cont[ée]m,?\s+(?:na\s+composi[çc][ãa]o,?\s+)?alimento\s+geneticamente\s+modificado[:\s]/i)[0];
  cleanComp = cleanComp.split(/Esp[ée]cies\s+(?:doadoras|modificadoras)(?:\s+d[eo]\s+genes?)?[:\s]/i)[0];
  cleanComp = cleanComp.split(/\*Cont[ée]m/i)[0];
  cleanComp = cleanComp.split(/\*Ingredientes/i)[0];

  if (isNutrire && /Ingredientes\s+selecionados/i.test(cleanComp)) {
    cleanComp = cleanComp
      .replace(/Ingredientes\s+selecionados[^\(]*\(/gi, '')
      .replace(/\)\.?\s*Frutas,\s*vegetais[^\(]*\(/gi, ', ')
      .replace(/\)\.?\s*$/, '');
  }

  // Remove prefixos residuais do Next.js Flight no início do texto (ex: "30:T4aa,")
  cleanComp = cleanComp.replace(/^[0-9a-f]+:[A-Za-z0-9_$,\\]+,\s*/i, '');

  // Remove qualquer payload/código residual do Next.js Flight, tags e cards adicionais
  cleanComp = cleanComp.replace(/\.?[0-9a-f]+:[A-Za-z0-9_$,\\]+[\s\S]*$/i, '.');
  cleanComp = cleanComp.replace(/\.?[0-9a-f]+:\{[\s\S]*$/i, '.');
  cleanComp = cleanComp.replace(/\{"name"[\s\S]*$/i, '');
  cleanComp = cleanComp.replace(/\"id\":[\s\S]*$/i, '');
  cleanComp = cleanComp.replace(/\\u003c[\s\S]*$/i, '');
  cleanComp = cleanComp.replace(/<div[\s\S]*$/i, '');
  cleanComp = cleanComp.replace(/\b(?:FORTALECE|STRENGTHENS|Selecci[oó]n|Selection|Composici[oó]n|Guia alimentar|N[íi]veis de garantia)\b[\s\S]*$/i, '');

  // Remove prefixos residuais no início do texto limpo
  cleanComp = cleanComp.replace(/^(?:LISTA\s+DE\s+INGREDIENTES\s*)?(?:Composi[çc][ãa]o\s*(?:b[áa]sica|qualitativa)?(?::\s*|\s+)|do\s+produto\s*:\s*|do\s+alimento\s*:\s*)/i, '').trim();

  // Correção de erro de digitação de fabricante: parênteses desbalanceados ao declarar sub-cortes de carne
  // Ex: "Cordeiro (carne de ovino, farinha de carne e ossos de ovino (mín. 6%), farinha de vísceras..."
  const openParens = (cleanComp.match(/\(/g) || []).length;
  const closeParens = (cleanComp.match(/\)/g) || []).length;
  if (openParens > closeParens) {
    cleanComp = cleanComp.replace(/\((m[íi]n\.\s*[\d,]+%)\),\s*(farinha|óleo|gordura|quirera|arroz|milho|polpa|ovo|levedura|amido)/gi, '($1)), $2');
  }

  const topIngredientsList: string[] = [];
  let cur = '';
  let parenDepth = 0;
  for (let i = 0; i < cleanComp.length; i++) {
    const c = cleanComp[i];
    if (c === '(' || c === '[' || c === '{') parenDepth++;
    else if (c === ')' || c === ']' || c === '}') parenDepth = Math.max(0, parenDepth - 1);

    if ((c === ',' || c === ';') && parenDepth === 0) {
      const prevIsDigit = i > 0 && /\d/.test(cleanComp[i - 1]);
      const nextIsDigit = i < cleanComp.length - 1 && /\d/.test(cleanComp[i + 1]);
      if (prevIsDigit && nextIsDigit) {
        cur += c;
        continue;
      }
      let item = cur.trim();
      item = item.replace(/\.?[0-9a-f]+:[A-Za-z0-9_$,\\]+[\s\S]*$/i, '');
      item = item.replace(/\.?[0-9a-f]+:\{[\s\S]*$/i, '');
      item = item.replace(/\{"name"[\s\S]*$/i, '');
      item = item.replace(/\"id\":[\s\S]*$/i, '');
      item = item.replace(/\b(?:FORTALECE|STRENGTHENS|Selecci[oó]n|Selection|Composici[oó]n)\b[\s\S]*$/i, '');
      item = item.replace(/\.$/, '').trim();
      if (item && item.length > 1) {
        const cleaned = stripFootnotesFromIngredient(item);
        if (cleaned) topIngredientsList.push(normalizeIngredient(cleaned));
      }
      cur = '';
    } else {
      cur += c;
    }
  }
  if (cur.trim()) {
    let item = cur.trim();
    item = item.replace(/\.?[0-9a-f]+:[A-Za-z0-9_$,\\]+[\s\S]*$/i, '');
    item = item.replace(/\.?[0-9a-f]+:\{[\s\S]*$/i, '');
    item = item.replace(/\{"name"[\s\S]*$/i, '');
    item = item.replace(/\"id\":[\s\S]*$/i, '');
    item = item.replace(/\b(?:FORTALECE|STRENGTHENS|Selecci[oó]n|Selection|Composici[oó]n)\b[\s\S]*$/i, '');
    item = item.replace(/\.$/, '').trim();
    if (item && item.length > 1) {
      const cleaned = stripFootnotesFromIngredient(item);
      if (cleaned) topIngredientsList.push(normalizeIngredient(cleaned));
    }
  }

  // 8. Transgênicos e Antioxidantes
  const fullContextText = compText + ' ' + bodyText;

  const hasExplicitDoadoras = /Esp[ée]cies\s+(?:doadoras|modificadoras)/i.test(fullContextText);
  const hasExplicitGmo = /\*Cont[ée]m.*transg|transg[êe]nico|alimento\s+geneticamente\s+modificado/i.test(compText);
  const hasAsteriskGmo =
    /(?:milho|soja|algod[ãa]o|canola|trigo)(?:[^\n,;]*?)\*+/i.test(compText) ||
    (/\*+/.test(compText) && /(?:milho|soja|gl[úu]ten\s+de\s+milho|farelo\s+proteico\s+de\s+milho)/i.test(compText));
  const hasNumberGmo =
    /(?:milho|soja|algod[ãa]o|canola|trigo)\w*[0-9¹²³⁴⁵⁶⁷⁸⁹]/i.test(compText) ||
    /(?:milho|soja|algod[ãa]o|canola|trigo)\s*[0-9¹²³⁴⁵⁶⁷⁸⁹]/i.test(compText);

  const isFreeOfGmo =
    !hasExplicitDoadoras &&
    !hasNumberGmo &&
    /n[ãa]o\s+transg[êe]nico|sem\s+transg[êe]nico|livre\s+de\s+(?:ingredientes\s+)?geneticamente\s+modificados?|100%\s+livre\s+de\s+transg[êe]nicos?/i.test(
      compText + ' ' + bodyText.slice(0, 1500)
    );

  const isHillsGmo =
    isHills &&
    !isFreeOfGmo &&
    /(?:milho|soja|farelo\s+proteico\s+de\s+milho|gl[úu]ten\s+de\s+milho|farelo\s+de\s+soja|[óo]leo\s+de\s+soja)/i.test(compText);

  const isNutrireGmo =
    isNutrire &&
    !isFreeOfGmo &&
    /(?:milho|soja|farelo\s+proteico\s+de\s+milho|gl[úu]ten\s+de\s+milho|farelo\s+de\s+soja|[óo]leo\s+de\s+soja)/i.test(compText);

  const containsGmo = (hasExplicitDoadoras || hasExplicitGmo || hasAsteriskGmo || hasNumberGmo || isHillsGmo || isNutrireGmo) && !isFreeOfGmo;

  let gmoIngredients: string | null = null;
  if (containsGmo) {
    const speciesSourceText = /Esp[ée]cies\s+(?:doadoras|modificadoras)/i.test(compText) ? compText : fullContextText;
    const doadorasPattern = /Esp[ée]cies\s+(?:doadoras|modificadoras)(?:\s+d(?:e|o|os|as)\s+genes?)?[:\s]*([\s\S]+?)(?=(?:\.\s*(?:[A-ZÀ-ÿ]{3,}|$)|[\r\n]|Enriquecimento|Indica[çc][ãa]o|N[íi]veis|Modo|Guia|Condi[çc][õo]es|Eventuais|Recomenda[çc]|$))/i;
    const doadorasMatch =
      speciesSourceText.match(doadorasPattern) ||
      speciesSourceText.match(/Esp[ée]cies\s+(?:doadoras|modificadoras)[:\s]*([^.<]+)/i);

    const gmoMatch =
      compText.match(/(?:alimento\s+geneticamente\s+modificado|\*Cont[ée]m)\s*[:\s]*([^.]+)/i);

    // Identifica quais grãos são transgênicos
    const hasAnyGrainFootnote =
      /(?:milho|soja|algod[ãa]o|canola|trigo)(?:[^\n,;]*?)\*+|(?:milho|soja|algod[ãa]o|canola|trigo)\w*[0-9¹²³⁴⁵⁶⁷⁸⁹]|(?:milho|soja|algod[ãa]o|canola|trigo)\s*[0-9¹²³⁴⁵⁶⁷⁸⁹]|\*+/i.test(compText);

    const detectedGrains: string[] = [];
    if (
      /milho|farelo\s+proteico\s+de\s+milho|gl[úu]ten\s+de\s+milho/i.test(compText) &&
      (!hasAnyGrainFootnote || isHills || isNutrire || isSpecialNutri ||
        /milho(?:[^\n,;]*?)\*+|milho\w*[0-9¹²³⁴⁵⁶⁷⁸⁹]|\bmilho\s*[0-9¹²³⁴⁵⁶⁷⁸⁹]|milho[^\n,;]*?[0-9¹²³⁴⁵⁶⁷⁸⁹]|\*+/i.test(compText))
    ) {
      detectedGrains.push('Milho');
    }
    if (
      /soja/i.test(compText) &&
      (!hasAnyGrainFootnote || isHills || isNutrire || isSpecialNutri ||
        /soja(?:[^\n,;]*?)\*+|soja\w*[0-9¹²³⁴⁵⁶⁷⁸⁹]|\bsoja\s*[0-9¹²³⁴⁵⁶⁷⁸⁹]|soja[^\n,;]*?[0-9¹²³⁴⁵⁶⁷⁸⁹]|\*+/i.test(compText))
    ) {
      detectedGrains.push('Soja');
    }
    if (/trigo/i.test(compText) && (/trigo\s*\*+|trigo\w*[0-9¹²³⁴⁵⁶⁷⁸⁹]|\btrigo\s*[0-9¹²³⁴⁵⁶⁷⁸⁹]/i.test(compText))) {
      detectedGrains.push('Trigo');
    }
    if (/algod[ãa]o/i.test(compText) && (/algod[ãa]o\s*\*+|algod[ãa]o\w*[0-9¹²³⁴⁵⁶⁷⁸⁹]|\balgod[ãa]o\s*[0-9¹²³⁴⁵⁶⁷⁸⁹]/i.test(compText))) {
      detectedGrains.push('Algodão');
    }
    if (/canola/i.test(compText) && (/canola\s*\*+|canola\w*[0-9¹²³⁴⁵⁶⁷⁸⁹]|\bcanola\s*[0-9¹²³⁴⁵⁶⁷⁸⁹]/i.test(compText))) {
      detectedGrains.push('Canola');
    }

    const grainsLabel = detectedGrains.length > 0 ? detectedGrains.join(' e ') : 'Derivados de grãos';
    let suffix = 'geneticamente modificados';
    if (detectedGrains.length === 1) {
      suffix = detectedGrains[0] === 'Soja' ? 'geneticamente modificada' : 'geneticamente modificado';
    }

    let agroDonors: string | null = null;
    if (!doadorasMatch) {
      const agroMatches = compText.match(/(?:\*{1,2}|espécies\s+doadoras[^\n:]*[:\s]*)\s*([A-Z][a-z]+\s+[a-z]+(?:,\s*[A-Z][a-z]+\s+[a-z]+)+)/gi);
      if (agroMatches) {
        const speciesSet = new Set<string>();
        for (const m of agroMatches) {
          const cleaned = m.replace(/^[\*\s]+|^(?:espécies\s+doadoras[^\n:]*[:\s]*)/gi, '').trim();
          cleaned.split(',').forEach(s => {
            const sp = s.replace(/[\.\*]/g, '').trim();
            if (sp && sp.length > 3 && !/alimento|produto|enriquecimento/i.test(sp)) speciesSet.add(sp);
          });
        }
        if (speciesSet.size > 0) agroDonors = Array.from(speciesSet).join(', ');
      }
    }

    if (doadorasMatch) {
      let cleanDoadoras = doadorasMatch[1]
        .replace(/<[^>]+>/g, ' ')
        .replace(/^(?:d(?:e|o|os|as)\s+genes?[:\s]*)+/i, '')
        .replace(/^[0-9¹²³⁴⁵⁶⁷⁸⁹\s;,-]+/, '')
        .replace(/;\s*[0-9¹²³⁴⁵⁶⁷⁸⁹]+\s*/g, '; ')
        .replace(/[*†‡¹²³⁴⁵⁶⁷⁸⁹0-9]+/g, '')
        .split(/(?:Enriquecimento|Vitaminas|Indica[çc][ãa]o|N[íi]veis|Modo|Condi[çc][õo]es|Eventuais)/i)[0]
        .replace(/\..*$/, '')
        .replace(/;/g, ', ')
        .replace(/\s*,\s*/g, ', ')
        .replace(/(?:,\s*)+/g, ', ')
        .replace(/^,\s*|,\s*$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      const termoEspecies = /modificadoras/i.test(doadorasMatch[0]) ? 'espécies modificadoras de genes' : 'espécies doadoras de gene';
      gmoIngredients = `${grainsLabel} ${suffix} (${termoEspecies}: ${cleanDoadoras})`;
    } else if (agroDonors) {
      gmoIngredients = `${grainsLabel} ${suffix} (espécies doadoras de gene: ${agroDonors})`;
    } else if (gmoMatch) {
      gmoIngredients = gmoMatch[1]
        .replace(/^[,\s]*(?:na\s+composi[çc][ãa]o,?\s*)?(?:alimento\s+geneticamente\s+modificado\s*[:\s]*)?/i, '')
        .trim();
    } else if (detectedGrains.length > 0) {
      gmoIngredients = `${grainsLabel} ${suffix}`;
    }
  }


  const antioxidantType: 'NATURAL' | 'SINTETICO' = detectAntioxidantType(compText);


  return {
    commercialName,
    slug,
    brand,
    manufacturerLegalName,
    species,
    lifeStage,
    breedSize,
    foodType,
    legalCategory,
    coadjuvanteCondition,
    sourceUrl,
    imageUrl,
    umidadeMaxPct,
    proteinaBrutaMinPct,
    extratoEtereoMinPct,
    materiaMineralMaxPct,
    materiaFibrosaMaxPct,
    calcioMinPct,
    calcioMaxPct,
    fosforoMinPct,
    sodioMinPct,
    omega3MinPct,
    energiaMetabolizavelKcalKg,
    topIngredientsList,
    containsGmo,
    gmoIngredients,
    antioxidantType,
  };
}

export const SYNTHETIC_ANTIOXIDANT_REGEX =
  /(?<![a-zA-Z0-9])B\.?\s*H\.?\s*[AT](?![a-zA-Z0-9])|butil[-\s]*hidroxi?[-\s]*(?:tolueno|anisol)|hidr[oó]xido\s+de\s+tolueno\s+butilado|propil\s*galato|galato\s+de\s+propila|etoxiquin|ethoxyquin|(?<![a-zA-Z0-9])T\.?\s*B\.?\s*H\.?\s*Q(?![a-zA-Z0-9])|terc[-\s]*butil[-\s]*hidroquinona|\bINS\s*32[014]\b/i;

export function hasSyntheticAntioxidant(text: string): boolean {
  if (!text) return false;
  // Remove expressões negativas ("sem BHA/BHT", "livre de BHT e BHA", "não contém BHT")
  // para evitar falsos positivos em textos promocionais que eventualmente vazem para o bloco.
  const sanitized = text.replace(
    /\b(?:sem|livre\s+de|isent[oa]s?\s+de|zero|n[aã]o\s+cont[eé]m)\s+[^.;\n]{0,80}/gi,
    ' '
  );
  return SYNTHETIC_ANTIOXIDANT_REGEX.test(sanitized);
}

export function detectAntioxidantType(compText: string): 'NATURAL' | 'SINTETICO' {
  return hasSyntheticAntioxidant(compText) ? 'SINTETICO' : 'NATURAL';
}
