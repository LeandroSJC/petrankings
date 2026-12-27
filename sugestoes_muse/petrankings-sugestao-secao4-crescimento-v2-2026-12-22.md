# Sugestão de documento: PetRankings, crescimento, monetização e ciclo de dados

Proposta de nova seção para o AGENTS.md do PetRankings, elaborada em 22/12/2026 a partir da leitura do AGENTS.md e do DRS v9.1 e dos dados reais de Umami e Google Search Console. Para análise da IA do projeto antes de qualquer implementação. Nenhuma regra abaixo altera as invariantes existentes. Onde houver conflito, as invariantes atuais prevalecem.

Nota de numeração: no AGENTS.md compartilhado para esta análise, o documento termina na seção 3, a Matriz de Especialistas. Por isso a proposta abaixo é numerada como seção 4. Se a versão vigente do projeto tiver seções adicionais, basta renumerar, sem mudar o conteúdo.

Nota de escopo: a Matriz de Especialistas já prevê skills para afiliados, AdSense, SEO, Search Console e dados estruturados. Esta proposta não duplica essas skills. Ela sugere apenas a cadência operacional e os critérios de aceite que conectam essas skills aos indicadores de crescimento e monetização.

---

## 4. Crescimento, Monetização e Ciclo de Dados

### 4.1. Monetização sem violar a muralha (DRS, seção 2, item 4)

Responsável na matriz: `affiliate-store-engine`, com `adsense-monetization-architect` para anúncios.

- Toda ficha de produto publicada exibe ao menos um caminho de compra: lojas vinculadas cadastradas no admin e, na ausência de loja cadastrada, botão de busca de afiliado montado a partir de nome comercial e marca, com tag centralizada em configuração única do projeto.
- Antes de criar mecanismo novo, verificar por que o fallback `productUrl` já previsto na skill `affiliate-store-engine` não está gerando caminho de compra nas fichas sem loja cadastrada. A correção deve reutilizar esse fallback, se ele já existir no código.
- Lojas cadastradas manualmente e botão automático coexistem. O automático só é omitido quando já existe loja manual da mesma varejista, para não duplicar.
- Texto de botão honesto: link de busca é rotulado como busca, por exemplo "Buscar na Amazon", nunca como oferta direta do SKU.
- Todos os links comerciais com `target="_blank"` e `rel="sponsored noopener noreferrer"`.
- Declaração de afiliado visível junto aos botões, incluindo a declaração exigida pelo Programa de Associados da Amazon. A declaração reforça, e nunca substitui, a independência editorial.
- Proibido exibir preço fixo em botão, ficha ou guia. Preço desatualizado viola regras de programas de afiliado e a Invariante 6, de custódia oficial e zero invenção de dados.
- Clique em link comercial registrado como evento no Umami, com identificação da loja, para medir conversão por varejista sem coletar dado pessoal.
- Verificação periódica de links comerciais quebrados, reaproveitando o script `check-links.ts` já previsto na matriz, com registro em relatório interno. Link quebrado é removido ou substituído, nunca mantido.
- Critério de aceite mensurável: percentual de fichas publicadas com caminho de compra ativo, reportado a cada ciclo mensal, com meta de 100%.

### 4.2. Ciclo mensal de dados (Search Console e Umami)

Responsáveis na matriz: `search-console-indexing-watchdog` e `nextjs-performance-seo`. Pautas novas seguem `pet-editorial-copywriter`.

- Uma vez por mês, exportar Consultas e Páginas do Search Console e registrar cliques, impressões, CTR e posição média, separando ruído de consultas sem relação com pet food, como comparações genéricas de marcas, das consultas reais do nicho.
- Páginas em posição média entre 4 e 15 com impressões relevantes entram em fila de otimização de título, meta description e links internos, respeitando a fórmula bimembre dos guias e a nomenclatura de produtos sem prefixo e sem pesos.
- Consultas reais recorrentes no formato de pergunta do tutor, como avaliação de produto específico, alimentam a pauta de guias, após conferência de ineditismo no acervo e manutenção da paridade Cães e Gatos.
- Nenhuma otimização pode prometer dado que o banco não possui: preço, custo por dia, nota fora da escala 0 a 100 do Motor V5 ou nota para alimento coadjuvante, cujo `scoreTotal` é `null`.
- Resultado de cada otimização é medido no ciclo seguinte. Alteração sem efeito medido em dois ciclos é revertida ou substituída.

### 4.3. Distribuição e captura de audiência

- O portal não deve depender de uma única fonte de tráfego. Todo guia novo nasce com caminho de captura de e-mail, via newsletter, e formato de reaproveitamento para redes sociais, sem alterar autoria institucional nem norma culta.
- Captura de e-mail usa a estrutura de contatos já existente no admin, com consentimento explícito e a mesma proteção tripla dos formulários públicos prevista na Invariante 5: honeypot, trava temporal e rate limit em banco.
- Nenhum canal de distribuição pode prometer resultado clínico, ranking ordinal ou qualquer afirmação vedada pelas invariantes editoriais.

### 4.4. Orçamentos numéricos de performance

Responsável na matriz: `nextjs-performance-seo`, com `content-caching-strategy` e `adsense-monetization-architect` para slots anti-CLS.

- Definir e registrar tetos mensuráveis para páginas públicas: LCP, CLS e peso total da página em conexão móvel típica.
- Regressão acima do teto bloqueia publicação até correção, salvo exceção registrada com justificativa e prazo.
- Imagens de capa e packshots seguem o pipeline WebP existente, com dimensões declaradas para evitar deslocamento de layout.

### 4.5. Credibilidade institucional demonstrável

Responsável na matriz: `schema-org-structured-data-expert`, em conformidade com o DRS, seção 13.

- Toda ficha e todo guia exibem autoria institucional, data de atualização e link para a página de metodologia.
- A página de metodologia descreve, em linguagem acessível ao tutor, o Motor V5, a custódia documental e a muralha entre curadoria e monetização, sem citar documentos internos.
- Schema estruturado reflete apenas o que a página afirma. Nota editorial nunca é apresentada como média de avaliações de consumidores, em linha com o DRS, seção 2, item 3, que veda votação de usuários.

### 4.6. Alinhamento documental

- DRS e AGENTS.md devem descrever o mesmo protocolo de custódia. Hoje o DRS v9.1 cita comprovante oficial em PDF, na seção 2, item 2, e fidelidade estrita ao PDF, no item 9, enquanto a Invariante 6 do AGENTS.md determina custódia em HTML com SHA-256, sem dependência de PDFs. Registrar em ADR qual protocolo vale e atualizar o documento divergente.
- Exemplos de esquema de dados nos documentos não devem conter campos formalmente dispensados. O exemplo JSON do DRS, seção 11, ainda traz `cnpj_fabricante` e `registro_mapa`, dispensados pelo próprio DRS na seção 2, item 8. Remover do exemplo para não induzir recriação indevida.
- Toda regra nova de crescimento ou monetização entra neste documento e, quando for regra de negócio, também no DRS, mantendo os dois sincronizados.

### 4.7. Indicadores acompanhados

- Tráfego: visitantes, visualizações, origem e tempo médio, via Umami.
- Busca: cliques, impressões úteis, CTR e posição média, via Search Console, com ruído de consultas estranhas ao nicho reportado à parte.
- Monetização: cliques por varejista, comissões por programa e páginas com caminho de compra ativo sobre o total de fichas publicadas.
- Audiência própria: assinantes de newsletter e origem de cada assinatura.
- Nenhum indicador autoriza violar invariante editorial, regulatória ou de segurança para melhorar número.
