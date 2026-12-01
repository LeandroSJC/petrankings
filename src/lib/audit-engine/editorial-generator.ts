import { Especie, FaseVida, TipoAlimento, CategoriaLegal, ExtratoPilarItem } from './types';
import { getAbinpetStandard } from './abinpet-standards';

export interface EditorialGenerationParams {
  commercialName: string;
  brand: string;
  species: Especie;
  lifeStage: FaseVida;
  foodType: TipoAlimento;
  legalCategory: CategoriaLegal;
  coadjuvanteCondition?: string | null;
  proteinaBrutaMinPct: number;
  energiaMetabolizavelKcalKg?: number | null;
  antioxidantType: 'NATURAL' | 'SINTETICO' | 'MISTO';
  containsGmo: boolean;
  topIngredients: string[];
  scoreTotal: number | null;
  classificationTier: string;
  extratoPontos?: ExtratoPilarItem[];
  calcioMinPct?: number;
  calcioMaxPct?: number | null;
  fosforoMinPct?: number;
  umidadeMaxPct?: number;
  extratoEtereoMinPct?: number;
}

/**
 * @deprecated ATENÇÃO: O PetRankings eliminou fallbacks determinísticos silenciosos.
 * Todo parecer editorial deve ser gerado estritamente via IA (Google Gemini).
 * Esta função é mantida apenas para compatibilidade com scripts legados.
 * 
 * Regras Inegociáveis (AGENTS.md & pet-editorial-copywriter):
 * 1. Proibição absoluta de invenção de dados ou cópia acrítica de slogans comerciais do fabricante.
 * 2. Tom estritamente técnico, imparcial e alinhado com a pontuação e os critérios da 11ª Edição do Manual ABINPET.
 * 3. Coerência total com a espécie, fase de vida, ingredientes reais do rótulo e classificação obtida.
 * 4. Inspeção cirúrgica de matéria seca (MS), extrato etéreo, cálcio, fósforo, conservantes e transgênicos.
 */
export function generateTechnicalEditorialOpinion(params: EditorialGenerationParams): string {
  const {
    commercialName,
    brand,
    species,
    lifeStage,
    foodType,
    legalCategory,
    coadjuvanteCondition,
    proteinaBrutaMinPct,
    energiaMetabolizavelKcalKg,
    antioxidantType,
    containsGmo,
    topIngredients,
    scoreTotal,
    classificationTier,
    calcioMinPct,
    calcioMaxPct,
    fosforoMinPct,
    umidadeMaxPct,
    extratoEtereoMinPct,
  } = params;

  // 1. Identificação do Público-Alvo e Espécie
  const speciesDesc = species === 'CAO_E_GATO' ? 'cães e gatos' : species === 'GATO' ? 'gatos' : 'cães';
  const isCastrado = /castrad/i.test(commercialName);
  const isLight = /light|baixas?\s+calorias|controle\s+de\s+peso|reduced\s+calorie|weight\s+care|peso\s+perfeito/i.test(commercialName);
  let faseDesc = 'adultos';
  if (lifeStage === 'CRESCIMENTO_INICIAL') {
    faseDesc = `${speciesDesc} filhotes em fase de crescimento inicial`;
  } else if (lifeStage === 'CRESCIMENTO_FINAL') {
    faseDesc = `${speciesDesc} filhotes em desenvolvimento`;
  } else if (lifeStage === 'SENIOR') {
    faseDesc = `${speciesDesc} idosos (sênior)`;
  } else if (isCastrado) {
    faseDesc = `${speciesDesc} adultos castrados`;
  } else {
    faseDesc = `${speciesDesc} adultos`;
  }

  // 2. Segmento Comercial de Posicionamento
  let segmento = 'Super Premium';
  if (/nattu/i.test(brand)) {
    segmento = 'Super Premium Natural';
  } else if (/golden/i.test(brand)) {
    segmento = 'Premium Especial';
  } else if (/vitta|whiskas|pedigree/i.test(brand)) {
    segmento = 'Premium';
  } else if (/royal\s*canin|premier/i.test(brand)) {
    segmento = 'Super Premium';
  }

  const tipoFormat = foodType === 'UMIDO' ? 'úmido' : 'seco';
  const calStr = energiaMetabolizavelKcalKg
    ? ` e densidade calórica de ${energiaMetabolizavelKcalKg.toLocaleString('pt-BR')} kcal/kg`
    : '';

  const VEICULO_LIQUIDO_REGEX = /^(água|agua|caldo)\b/i;
  const ingredientesNutritivos =
    foodType === 'UMIDO'
      ? (topIngredients || []).filter((ing) => !VEICULO_LIQUIDO_REGEX.test(ing.trim()))
      : topIngredients || [];

  const primeiroIngrediente =
    ingredientesNutritivos && ingredientesNutritivos.length > 0 && ingredientesNutritivos[0].trim().length > 2
      ? ingredientesNutritivos[0].trim().replace(/\.$/, '')
      : null;

  // Cálculos de Matéria Seca (MS)
  const standard = getAbinpetStandard(species, lifeStage, foodType, isLight);
  const safePb = Number.isFinite(proteinaBrutaMinPct) ? proteinaBrutaMinPct : 0;
  const umidade = Math.min(Math.max(Number.isFinite(umidadeMaxPct) ? (umidadeMaxPct as number) : 10, 0), 95);
  const fatorMS = (100 - umidade) / 100;
  const divisor = fatorMS > 0 ? fatorMS : 1;
  const pbMS = Number((safePb / divisor).toFixed(2));
  const eeMS =
    extratoEtereoMinPct !== undefined && Number.isFinite(extratoEtereoMinPct)
      ? Number((extratoEtereoMinPct / divisor).toFixed(2))
      : null;
  const caMaxMS = calcioMaxPct ? Number((calcioMaxPct / divisor).toFixed(2)) : null;
  const caMinMS = calcioMinPct ? Number((calcioMinPct / divisor).toFixed(2)) : null;
  const fosfMS = fosforoMinPct ? Number((fosforoMinPct / divisor).toFixed(2)) : null;
  const relCaP =
    calcioMinPct && fosforoMinPct && fosforoMinPct > 0
      ? Number((calcioMinPct / fosforoMinPct).toFixed(2))
      : null;

  // =========================================================================
  // CASO 1: ALIMENTO COADJUVANTE (Prescrição Dietoterápica Clínica)
  // =========================================================================
  if (legalCategory === 'ALIMENTO_COADJUVANTE') {
    const condicoesMap: Record<string, string> = {
      RENAL: 'doença renal crônica',
      URINARIO: 'afecções do trato urinário e controle de urólitos',
      OBESIDADE: 'manejo e perda de peso corpóreo',
      HEPATICO: 'suporte e proteção à função hepática',
      HIPOALERGENICO: 'hipersensibilidade e reações adversas a alimentos',
      GASTROINTESTINAL: 'distúrbios e sensibilidade gastrintestinal',
      CARDIOPATA: 'suporte complementar à função cardíaca',
      DIABETES: 'controle glicêmico em diabetes mellitus',
      RECUPERACAO: 'convalescença e recuperação nutricional intensiva',
    };
    const condStr =
      coadjuvanteCondition && condicoesMap[coadjuvanteCondition]
        ? condicoesMap[coadjuvanteCondition]
        : coadjuvanteCondition
        ? `suporte clínico a quadros de ${coadjuvanteCondition.toLowerCase()}`
        : 'suporte clínico veterinário sob medida';

    const conservStr =
      antioxidantType === 'NATURAL' ? 'antioxidantes 100% naturais' : 'conservantes sintéticos BHA/BHT';
    const gmoStr = containsGmo ? 'presença de grãos transgênicos' : 'fórmula livre de transgênicos';

    return `Alimento ${tipoFormat} dietoterápico coadjuvante formulado especialmente para suporte nutricional a ${speciesDesc} com ${condStr}. Apresenta ${proteinaBrutaMinPct}% de proteína bruta${calStr}, ${conservStr} e ${gmoStr}. Produto de indicação clínica restrita, devendo ser utilizado sob estrita prescrição e acompanhamento contínuo do médico-veterinário.`;
  }

  // =========================================================================
  // CASO 2: ALIMENTO COMPLEMENTAR (Petiscos, Snacks, Cookies e Sachês Toppers)
  // =========================================================================
  if (legalCategory === 'ALIMENTO_COMPLEMENTAR') {
    const isSnack = /cookie|biscoito|snack|petisco|bites/i.test(commercialName);
    const tipoCompl = isSnack
      ? 'petisco / agrado'
      : foodType === 'UMIDO'
      ? 'sachê úmido complementar (topper de hidratação)'
      : 'alimento complementar';

    const conservStr =
      antioxidantType === 'NATURAL' ? 'conservação natural' : 'conservantes sintéticos (BHA/BHT)';

    return `Alimento específico / complementar (${tipoCompl}) formulado para ${faseDesc}, contendo ${proteinaBrutaMinPct}% de proteína bruta e ${conservStr}. Por não conter formulação vitamínico-mineral completa para suprir as necessidades exclusivas diárias, destina-se apenas a agrado, enriquecimento ambiental e recompensa, exigindo oferta moderada em conjunto com a refeição balanceada de rotina.`;
  }

  // =========================================================================
  // CASO 3: ALIMENTO COMPLETO COM SCORE DETERMINÍSTICO DE RANKING
  // =========================================================================
  const score = scoreTotal ?? 0;

  // Frase de primeiro ingrediente
  let ingredienteStr = '';
  if (primeiroIngrediente) {
    const ingLower = primeiroIngrediente.toLowerCase();
    const isCms = /mecanicamente separada|cms|carca[çc]a/i.test(ingLower);
    const isProteinaNobre = /farinha de|carne|frango|salm[aã]o|peixe|cordeiro|peru|pat[oô]|su[íi]n/i.test(ingLower);
    if (isCms) {
      ingredienteStr = ` Sua formulação tem como principal fonte proteica ${ingLower}.`;
    } else if (isProteinaNobre) {
      ingredienteStr = ` Sua formulação destaca-se pela inclusão de ${ingLower} como principal fonte proteica nobre.`;
    } else {
      ingredienteStr = ` Apresenta ${ingLower} no topo da composição declarada.`;
    }
  }

  // Resumo de aditivos e transparência
  const aditivosFrase =
    antioxidantType === 'NATURAL' && !containsGmo
      ? 'Pontua com excelência em transparência pela conservação 100% natural e ausência total de ingredientes transgênicos.'
      : antioxidantType === 'NATURAL' && containsGmo
      ? 'Utiliza conservantes naturais, porém inclui derivados de cereais transgênicos na fórmula.'
      : antioxidantType !== 'NATURAL' && !containsGmo
      ? 'Livre de transgênicos, porém recorre a conservantes sintéticos (BHA/BHT) para estabilização.'
      : 'Como ressalvas na análise de aditivos, constatam-se a presença de conservantes químicos sintéticos (BHA/BHT) e o emprego de cereais transgênicos.';

  // -------------------------------------------------------------------------
  // 3.1 NÍVEL OURO (Score >= 90)
  // -------------------------------------------------------------------------
  if (score >= 90) {
    const faixaLabel = 'Nível Ouro';
    const mineralBalanço =
      relCaP !== null
        ? ` Relação cálcio:fósforo perfeitamente balanceada em ${relCaP}:1, dentro da faixa ideal da ABINPET.`
        : '';

    const conformidadeTexto = isLight
      ? `O produto cumpre integralmente os parâmetros da 11ª Edição do Manual ABINPET e diretrizes FEDIAF/NRC para controle calórico com confortável margem de segurança industrial na matéria seca (${pbMS}% de proteína bruta${eeMS ? ` e ${eeMS}% de extrato etéreo` : ''}).`
      : `O produto cumpre integralmente os parâmetros da 11ª Edição do Manual ABINPET com confortável margem de segurança industrial na matéria seca (${pbMS}% de proteína bruta${eeMS ? ` e ${eeMS}% de extrato etéreo` : ''}).`;

    return `Alimento ${tipoFormat} do segmento ${segmento} para ${faseDesc}, classificado no ${faixaLabel} com ${score} pontos pela avaliação técnica do PetRankings.${ingredienteStr} ${conformidadeTexto}${mineralBalanço} ${aditivosFrase}`;
  }

  // -------------------------------------------------------------------------
  // 3.2 NÍVEL PRATA (Score 75 a 89)
  // -------------------------------------------------------------------------
  if (score >= 75) {
    const faixaLabel = 'Nível Prata';
    const caPStr =
      relCaP !== null
        ? relCaP >= 1.0 && relCaP <= 2.0
          ? ` Apresenta relação cálcio:fósforo calculada em ${relCaP}:1 (faixa tolerada).`
          : ` Apresenta relação cálcio:fósforo calculada em ${relCaP}:1, fora da proporção recomendada.`
        : '';

    return `A ${commercialName} obteve a classificação ${faixaLabel} (${score} pts) ao demonstrar excelente atendimento aos parâmetros da 11ª Edição do Manual ABINPET na matéria seca (${pbMS}% de proteína bruta).${ingredienteStr}${caPStr} ${aditivosFrase}`;
  }

  // -------------------------------------------------------------------------
  // 3.3 NÍVEL BRONZE (Score 60 a 74)
  // -------------------------------------------------------------------------
  if (score >= 60) {
    const faixaLabel = 'Nível Bronze';
    const caPStr =
      relCaP !== null
        ? relCaP >= 1.0 && relCaP <= 2.0
          ? ` Apresenta relação cálcio:fósforo calculada em ${relCaP}:1 (faixa aceitável de tolerância).`
          : ` Apresenta relação cálcio:fósforo calculada em ${relCaP}:1, fora da proporção recomendada.`
        : '';

    return `A ${commercialName} obteve a classificação ${faixaLabel} (${score} pts) ao demonstrar atendimento aos pisos regulatórios da 11ª Edição do Manual ABINPET na matéria seca (${pbMS}% de proteína bruta).${ingredienteStr}${caPStr} ${aditivosFrase}`;
  }

  // -------------------------------------------------------------------------
  // 3.3 SOB OBSERVAÇÃO (Score < 60)
  // -------------------------------------------------------------------------
  const motivos: string[] = [];

  // Diagnóstico Cálcio Máximo
  if (caMaxMS && caMaxMS > standard.calcioMaxSeguroMS) {
    const caMaxDeclarado = calcioMaxPct ? calcioMaxPct.toFixed(2).replace(/\.?0+$/, '').replace('.', ',') : '';
    const caMaxMSStr = caMaxMS.toFixed(2).replace('.', ',');
    const tetoStr = standard.calcioMaxSeguroMS.toFixed(2).replace('.', ',');
    motivos.push(
      `o nível de cálcio máximo declarado de ${caMaxDeclarado}% (${caMaxMSStr}% na matéria seca) ultrapassa o teto de segurança da ABINPET (${tetoStr}% MS)`
    );
  }

  // Diagnóstico Proteína Bruta
  if (pbMS < standard.proteinaBrutaMinMS) {
    const pbMSStr = pbMS.toFixed(2).replace('.', ',');
    const pisoStr = standard.proteinaBrutaMinMS.toFixed(2).replace('.', ',');
    motivos.push(
      `o teor de proteína bruta na matéria seca (${pbMSStr}% MS) está abaixo do piso mínimo de segurança da ABINPET (${pisoStr}% MS)`
    );
  }

  // Diagnóstico Extrato Etéreo (Gordura)
  if (eeMS !== null && eeMS < standard.extratoEtereoMinMS) {
    const eeMSStr = eeMS.toFixed(2).replace('.', ',');
    const pisoEEStr = standard.extratoEtereoMinMS.toFixed(2).replace('.', ',');
    if (isCastrado) {
      motivos.push(
        `o teor de extrato etéreo declarado na matéria seca (${eeMSStr}% MS) apresenta valor reduzido para manejo de peso de castrados, situando-se abaixo do piso geral de manutenção da ABINPET (${pisoEEStr}% MS)`
      );
    } else {
      motivos.push(
        `o teor de extrato etéreo na matéria seca (${eeMSStr}% MS) está abaixo do piso mínimo estipulado pela ABINPET (${pisoEEStr}% MS)`
      );
    }
  }

  // Diagnóstico Relação Cálcio:Fósforo
  if (relCaP !== null && (relCaP < standard.relacaoCaPToleranciaMin || relCaP > standard.relacaoCaPToleranciaMax)) {
    const relStr = relCaP.toFixed(2).replace('.', ',');
    motivos.push(
      `a relação cálcio:fósforo calculada em ${relStr}:1 encontra-se fora da faixa segura de tolerância da ABINPET (mínimo 1,0:1 e máximo 2,0:1), gerando desbalanço mineral`
    );
  }

  // Fallback de motivo caso nenhum dos 4 limites clássicos tenha sido o único gatilho
  let motivoFinal = '';
  if (motivos.length > 0) {
    motivoFinal = motivos.join(', além de ');
  } else {
    motivoFinal =
      'os nutrientes declarados na matéria seca operam no limite estrito ou inconformes com os parâmetros de segurança técnica da 11ª Edição do Manual ABINPET';
  }

  const advertenciaFinal =
    'Diante dos apontamentos da análise técnica, recomenda-se cautela do tutor na escolha e prévia avaliação com médico-veterinário.';
  const aditivosFormatado = aditivosFrase.charAt(0).toLowerCase() + aditivosFrase.slice(1);

  return `A ${commercialName} recebeu a classificação Sob Observação (${score} pts) na avaliação técnica do PetRankings.${ingredienteStr} A pontuação foi penalizada porque ${motivoFinal}. Adicionalmente, ${aditivosFormatado} ${advertenciaFinal}`;
}

/**
 * Gerador de Parecer Editorial do PetRankings alimentado pelo Google Gemini AI.
 * Utiliza o modelo gemini-3.8-flash (com contingência para gemini-3.6-flash e gemini-3.5-flash-lite) com fundamentação estrita nas normas do
 * Manual Pet Food Brasil (ABINPET 11ª Edição) e dados probatórios da ficha técnica.
 * 
 * REGRA CRÍTICA: Se a chave GEMINI_API_KEY não estiver configurada, ocorrer erro de rede, cota ou indisponibilidade
 * em todos os modelos da API, a execução é IMEDIATAMENTE interrompida lançando exceção, sem geração determinística simulada.
 */
export async function generateEditorialOpinionWithGemini(
  params: EditorialGenerationParams
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const errorMsg = '❌ [Gemini API] Variável de ambiente GEMINI_API_KEY não configurada. Operação interrompida obrigatoriamente.';
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  try {
    const {
      commercialName,
      brand,
      species,
      lifeStage,
      foodType,
      legalCategory,
      coadjuvanteCondition,
      proteinaBrutaMinPct,
      extratoEtereoMinPct,
      antioxidantType,
      containsGmo,
      topIngredients,
      scoreTotal,
      classificationTier,
      calcioMinPct,
      calcioMaxPct,
      fosforoMinPct,
      umidadeMaxPct,
      extratoPontos,
    } = params;

    const isLight = /light|baixas?\s+calorias|controle\s+de\s+peso|reduced\s+calorie|weight\s+care|peso\s+perfeito/i.test(commercialName);
    const standard = getAbinpetStandard(species, lifeStage, foodType, isLight);
    const umidade = Math.min(Math.max(umidadeMaxPct ?? 10, 0), 95);
    const fatorMS = (100 - umidade) / 100;
    const divisor = fatorMS > 0 ? fatorMS : 1;
    const pbMS = Number((proteinaBrutaMinPct / divisor).toFixed(2));
    const eeMS = extratoEtereoMinPct !== undefined ? Number((extratoEtereoMinPct / divisor).toFixed(2)) : null;
    const caMaxMS = calcioMaxPct ? Number((calcioMaxPct / divisor).toFixed(2)) : null;
    const relCaP =
      calcioMinPct && fosforoMinPct && fosforoMinPct > 0
        ? (calcioMinPct / fosforoMinPct).toFixed(2)
        : null;

    const pointsSummary = extratoPontos
      ? extratoPontos
          .map((p) => `- ${p.pilar}: ${p.pontos_obtidos}/${p.pontos_max} pts (${p.justificativa})`)
          .join('\n')
      : 'Não especificado';

    const systemPrompt = `Você é o Redator Técnico e Especialista em Nutrição Animal do PetRankings (portal independente brasileiro de avaliação nutricional e análise de rótulos de alimentos para cães e gatos).
Sua missão é redigir um "Parecer Editorial do Especialista" conciso, transparente, empático e tecnicamente rigoroso.

DIRETRIZES INEGOCIÁVEIS:
1. FIDELIDADE ESTRITA AOS DADOS (TOLERÂNCIA ZERO A DADOS INVENTADOS):
   - Nunca invente, deduza ou simule dados que não constem expressamente na ficha técnica informada. Se algo não estiver declarado, não afirme sua existência nem estime valores.
   - Baseie-se estritamente nas normas do Manual Pet Food Brasil (ABINPET 11ª Edição) e nos dados probatórios fornecidos.
2. ZERO MARKETING:
   - É terminantemente proibido usar frases de efeito, slogans do fabricante ou adjetivos comerciais vazios ("delicioso", "completo e saboroso", "amor pelo seu pet", "a melhor escolha").
3. PROIBIÇÃO DOS TERMOS "AUDITORIA", "PERÍCIA" E "LAUDO":
   - É expressamente proibido o uso das palavras "auditoria", "auditado", "perícia", "pericial", "laudo" ou derivados. O PetRankings é um portal independente de jornalismo de dados e curadoria técnica.
   - Utilize exclusivamente termos como: "avaliação técnica", "análise de rótulo", "confronto documental".
4. ANTI-SLOP E HUMANIZAÇÃO COM TRADUÇÃO PRÁTICA:
   - É expressamente proibido o uso de fórmulas artificiais e clichês de IA ("divisor de águas", "imperativo salientar", "no cenário atual", "mergulhando mais a fundo", "em suma", "com isso em mente").
   - Tradução prática imediata: Todo conceito bromatológico citado (MS, Extrato Etéreo, balanço Ca:P, cinzas/minerais, prebióticos) deve ser acompanhado de uma explicação simples do que aquilo representa na rotina do pet (fezes menores, proteção dos rins, saciedade, pelagem saudável).
5. TRANSPARÊNCIA COM O TUTOR:
   - Se o produto estiver "Sob Observação" (score < 60): Explique de forma clara e respeitosa o motivo técnico pelo qual o produto perdeu pontos na avaliação técnica (ex: excesso de cálcio na matéria seca acima do teto seguro da ABINPET, relação cálcio:fósforo desbalanceada, presença de conservantes sintéticos BHA/BHT, uso de transgênicos, densidade proteica modesta, ou teor de gordura reduzido para castrados que opera abaixo do piso geral de manutenção da ABINPET). Recomende cautela e consulta veterinária.
   - Se o produto for Nível Prata, Ouro ou Diamante (score >= 60): Apresente uma análise equilibrada de seus pontos fortes (ex: atendimento pleno aos parâmetros regulatórios da ABINPET) sem ocultar pontos de atenção caso existam (ex: BHA/BHT ou transgênicos).
   - Se for Alimento Complementar (petisco/cookie/topper): Deixe explícito que não é alimento completo, servindo apenas para recompensa/agrado e exigindo moderação para não desbalancear a dieta diária.
   - Se for Alimento Coadjuvante: Destaque a indicação terapêutica e a exigência de prescrição e acompanhamento veterinário.
6. FORMATO E EXTENSÃO:
   - Escreva em texto corrido (1 parágrafo fluido, 3 a 5 frases bem estruturadas, entre 50 e 90 palavras).
   - NÃO use marcadores (bullets), NÃO use negrito (**texto**), NÃO use títulos. Retorne APENAS o texto puro do parecer.`;

    const VEICULO_LIQUIDO_REGEX = /^(água|agua|caldo)\b/i;
    const ingredientesNutritivos =
      foodType === 'UMIDO'
        ? (topIngredients || []).filter((ing) => !VEICULO_LIQUIDO_REGEX.test(ing.trim()))
        : topIngredients || [];

    const userPrompt = `Redija o parecer editorial para o seguinte produto avaliado:
- Nome Comercial: ${commercialName}
- Marca: ${brand}
- Espécie: ${species === 'CAO_E_GATO' ? 'Cães e Gatos (Caninos e Felinos)' : species === 'GATO' ? 'Gatos (Felinos)' : 'Cães (Caninos)'}
- Fase de Vida: ${lifeStage}
- Tipo de Alimento: ${foodType} (${foodType === 'UMIDO' ? 'Úmido' : 'Seco'})
- Categoria Legal MAPA: ${legalCategory} ${coadjuvanteCondition ? `(Condição: ${coadjuvanteCondition})` : ''}
- Nota da Avaliação: ${scoreTotal !== null ? `${scoreTotal} / 100 pontos` : 'Não aplicável (Classificação por Regime Especial)'}
- Faixa de Classificação: ${classificationTier}
- Proteína Bruta: ${proteinaBrutaMinPct}% (calculado ${pbMS}% na matéria seca vs mínimo ABINPET ${standard.proteinaBrutaMinMS}% MS)
${eeMS !== null ? `- Extrato Etéreo (Gordura): ${extratoEtereoMinPct}% (calculado ${eeMS}% na matéria seca vs piso ABINPET ${standard.extratoEtereoMinMS}% MS)` : ''}
- Cálcio Declarado: Mín ${calcioMinPct ?? 'N/D'}% | Máx ${calcioMaxPct ?? 'N/D'}% (${caMaxMS ? `${caMaxMS}% na matéria seca vs teto seguro ABINPET ${standard.calcioMaxSeguroMS}% MS` : ''})
- Fósforo Mínimo: ${fosforoMinPct ?? 'N/D'}% (${relCaP ? `Relação Ca:P calculada ${relCaP}:1` : ''})
- Conservantes: ${antioxidantType === 'NATURAL' ? 'Conservantes 100% Naturais' : 'Conservantes Sintéticos (BHA/BHT)'}
- Transgênicos: ${containsGmo ? 'Contém ingredientes transgênicos' : 'Livre de transgênicos'}
- Principais Ingredientes Nutritivos: ${ingredientesNutritivos.slice(0, 5).join(', ') || 'Não informados'}${foodType === 'UMIDO' ? ' (desconsiderando a água/caldo físico de cocção exigido pelo MAPA)' : ''}
- Extrato dos Pilares da Avaliação:
${pointsSummary}`;

    const modelsToTry = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
    let res: Response | null = null;
    let lastErrorDetails = '';

    for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
      const currentModel = modelsToTry[attempt];
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 35000);

        res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: {
                parts: [{ text: systemPrompt }],
              },
              contents: [{ parts: [{ text: userPrompt }] }],
              safetySettings: [
                { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
                { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
                { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
                { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
              ],
            }),
            signal: controller.signal,
          }
        );

        clearTimeout(timeoutId);

        if (res.ok) {
          break;
        }

        const errorBody = await res.text().catch(() => '');
        lastErrorDetails = `Modelo ${currentModel} (HTTP ${res.status}): ${errorBody.slice(0, 300)}`;

        if (res.status === 402) {
          const msg = `🛑 [INTERRUPÇÃO MANDATÓRIA] Créditos da API Gemini esgotados (HTTP 402): ${lastErrorDetails}`;
          console.error(`\n${msg}`);
          throw new Error(msg);
        }

        if (res.status === 403 || res.status === 401) {
          const msg = `🛑 [INTERRUPÇÃO MANDATÓRIA] Falha de autenticação/chave na API Gemini (HTTP ${res.status}): ${lastErrorDetails}`;
          console.error(`\n${msg}`);
          throw new Error(msg);
        }

        if (res.status === 503 || res.status === 429) {
          console.warn(`[Gemini Editorial] Modelo ${currentModel} retornou status ${res.status}. Tentando próximo modelo...`);
          await new Promise((r) => setTimeout(r, 2000));
        }
      } catch (err: any) {
        if (err.message?.includes('[INTERRUPÇÃO MANDATÓRIA]')) {
          throw err;
        }
        lastErrorDetails = `Erro de rede/conexão com ${currentModel}: ${err.message}`;
        console.warn(`[Gemini Editorial] Erro na tentativa com ${currentModel}: ${err.message}.`);
        if (attempt < modelsToTry.length - 1) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    }

    if (!res || !res.ok) {
      const errMsg = `🛑 [INTERRUPÇÃO MANDATÓRIA] Todas as APIs do Gemini falharam (${modelsToTry.join(', ')}). Último erro: ${lastErrorDetails}`;
      console.error(`\n${errMsg}`);
      throw new Error(errMsg);
    }

    const data = await res.json();
    const candidate = data.candidates?.[0];

    if (candidate?.finishReason && candidate.finishReason !== 'STOP' && candidate.finishReason !== 'MAX_TOKENS') {
      const blockMsg = `🛑 [INTERRUPÇÃO MANDATÓRIA] Gemini interrompeu a geração por finishReason="${candidate.finishReason}".`;
      console.error(`\n${blockMsg}`);
      throw new Error(blockMsg);
    }

    const rawText = candidate?.content?.parts?.[0]?.text?.trim();

    if (rawText && rawText.length > 30) {
      // Higienização defensiva pós-geração para conformidade estrita com as regras do projeto
      let cleaned = rawText
        .replace(/\*\*/g, '')
        .replace(/^["'“”«»]|["'“”«»]$/g, '')
        .replace(/\bauditoria\b/gi, 'avaliação técnica')
        .replace(/\bauditado\b/gi, 'avaliado')
        .replace(/\bauditar\b/gi, 'analisar')
        .replace(/\blaudo pericial\b/gi, 'parecer técnico')
        .replace(/\blaudo\b/gi, 'parecer')
        .replace(/\bperícia\b/gi, 'análise documental')
        .replace(/\s+/g, ' ')
        .trim();

      return cleaned;
    }

    const emptyMsg = `🛑 [INTERRUPÇÃO MANDATÓRIA] Resposta vazia ou com menos de 30 caracteres recebida da API Gemini para "${commercialName}".`;
    console.error(`\n${emptyMsg}`);
    throw new Error(emptyMsg);
  } catch (error: any) {
    console.error(`❌ [Gemini Editorial] Interrompendo processamento devido a falha na IA: ${error.message}`);
    throw error;
  }
}


