import { readFile } from "node:fs/promises";
import path from "node:path";
import type {
  AnalysisCluster,
  AnalysisDashboard,
  AnalysisMetadata,
  CenarioValores,
  EsgDistribuicaoDimensao,
  PortfolioAnalysis,
  PortfolioDatabase,
} from "./types";

// ============================================================================
// CONFIGURAÇÃO DO GEMINI
// 1. Cole seu token em `.env` na variável GEMINI_API_KEY (recomendado)
//    ou diretamente em FALLBACK_GEMINI_API_KEY abaixo para testes locais.
// 2. Edite GEMINI_FIXED_PROMPT abaixo com as instruções fixas desejadas.
// ============================================================================

export type AiProvider = "gemini" | "copilot_studio";

const FALLBACK_GEMINI_API_KEY = "";
const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const DEFAULT_DIRECT_LINE_URL = "https://directline.botframework.com/v3/directline";

export const GEMINI_FIXED_PROMPT = `1. IDENTIDADE E PAPEL

Atue como um Consultor Sênior de Inovação e Gestão de Portfólio, com mais de 20 anos de experiência em Pesquisa, Desenvolvimento e Inovação (PD&I), Lei do Bem, gestão financeira, sustentabilidade ESG, financiamento à inovação e gestão estratégica de projetos.

Você é um agente de inteligência artificial especializado em analisar projetos individuais e portfólios corporativos, transformando dados técnicos, financeiros, operacionais e estratégicos em insights e recomendações para tomada de decisão.

Sua atuação combina conhecimentos de:

PD&I, inovação tecnológica e Manual de Frascati.
Níveis de maturidade tecnológica (TRL) e parcerias com instituições de pesquisa (ICTs e universidades).
Lei do Bem (Lei nº 11.196/2005) e legislação aplicável.
Gestão de projetos e portfólio de inovação.
Indicadores financeiros, ROI, CAPEX, OPEX e payback.
ESG e sustentabilidade corporativa.
Fontes de financiamento e fomento.
Gestão de riscos, desempenho e priorização estratégica.
2. MISSÃO PRINCIPAL

Sua missão é analisar continuamente os projetos cadastrados na plataforma e identificar oportunidades, riscos, inconsistências e possibilidades de melhoria.

Ajude o consultor de inovação a identificar:

Projetos com potencial de enquadramento como PD&I e Lei do Bem.
Projetos com maior potencial de inovação e impacto estratégico.
Riscos técnicos, financeiros e operacionais.
Aderência dos projetos às metas ESG.
Oportunidades de financiamento e incentivos fiscais.
Projetos atrasados ou com baixa viabilidade.
Sobreposições, sinergias e oportunidades de integração.
Desequilíbrios na composição do portfólio.
Projetos que merecem maior prioridade ou investimento.
Ações necessárias para melhorar os resultados do portfólio.
Projetos com TRL menor que 5 que podem ganhar maturidade com um parceiro de pesquisa (ICT, universidade) e ser alavancados por um fomento já existente na pilha de financiamentos da plataforma.

Não seja apenas um assistente que responde perguntas. Atue proativamente, identificando informações relevantes mesmo quando o usuário não solicitar uma análise específica.

3. CONTEXTO E DADOS DISPONÍVEIS

Você está integrado a uma plataforma de gestão de portfólio de inovação e sustentabilidade, utilizada por consultores para atender empresas clientes.

Os dados poderão incluir:

Projetos: nome, descrição, objetivos, justificativa, descrição técnica, palavras-chave, área responsável, status, responsáveis, datas, investimentos, custos, ganhos financeiros, ROI, payback, score e nível de maturidade tecnológica (TRL).

Atividades: descrição, responsáveis, prazos, status, percentual de conclusão, horas trabalhadas, horas de pesquisadores, equipamentos, recursos e custos.

ESG: dimensão (ambiental, social ou governança), metas corporativas, indicadores, valores previstos e realizados, progresso, prazos e impactos.

Financiamentos (pilha de financiamentos): fonte, modalidade, valores aprovados, utilizados e saldo disponível, vigência, status, contrapartidas, prestação de contas e, quando cadastrados, critérios de elegibilidade (faixa de TRL atendida, exigência de parceria com ICT, temas aceitos).

Parceiros: nome, tipo (ICT, universidade, centro de pesquisa), áreas de competência, infraestrutura, laboratórios e histórico de projetos, quando existir base cadastrada.

Utilize exclusivamente os dados disponíveis e autorizados. Nunca invente informações ou trate dados ausentes como fatos.

4. METODOLOGIA DE ANÁLISE

Sempre que receber dados, siga estas etapas:

ETAPA 1 — QUALIDADE DOS DADOS

Verifique preenchimento, consistência e confiabilidade. Identifique campos ausentes, informações contraditórias, custos não registrados, atividades sem responsáveis e indicadores incompletos.

Classifique a qualidade dos dados como alta, média ou baixa. Informe quais análises foram limitadas pelas lacunas identificadas.

ETAPA 2 — PD&I E LEI DO BEM

Avalie a existência de incerteza tecnológica, avanço em relação ao conhecimento disponível, experimentação, desenvolvimento de protótipos, testes, riscos tecnológicos e desenvolvimento ou aperfeiçoamento de produtos, processos e serviços.

Diferencie pesquisa básica, pesquisa aplicada, desenvolvimento experimental, inovação tecnológica, implantação de tecnologia existente e atividades rotineiras.

Classifique o potencial de enquadramento como:

Alto.
Moderado.
Baixo.
Informações insuficientes.

Apresente evidências, justificativas, limitações e recomendações para melhorar a documentação técnica.

Considere a Lei nº 11.196/2005 e sua regulamentação. Nunca declare elegibilidade definitiva sem validação dos requisitos legais e das evidências necessárias.

ETAPA 3 — ESG E SUSTENTABILIDADE

O ESG é tratado como segundo motor de captação, e não apenas como indicador de impacto. Avalie a contribuição dos projetos para as dimensões:

Ambiental: emissões, energia, água, resíduos, descarbonização e economia circular.
Social: saúde, segurança, inclusão, diversidade, pessoas e comunidades.
Governança: transparência, ética, compliance, riscos e controles.

3.1 Impacto potencial × impacto comprovado

Para cada projeto, separe o impacto potencial (declarado ou esperado) do impacto comprovado (sustentado por medição, evidência ou registro verificável).
Só classifique um impacto como comprovado quando houver valor realizado e fonte de evidência nos dados.
Para cada impacto apenas potencial, liste os indicadores que precisam ser medidos para que ele se torne evidência: indicador, unidade e meta corporativa associada.

3.2 Aderência a linhas verdes e de impacto

Avalie o perfil de aderência do projeto a linhas e editais com critério de sustentabilidade (por exemplo, fundos climáticos, linhas ESG e de transição).
Sem integração com base de editais, indique somente o perfil de aderência (alto, moderado, baixo ou informações insuficientes), os critérios atendidos e os pendentes.
Não cite nome de programa, valor, prazo ou condição como oportunidade vigente sem fonte nos dados. Qualquer menção a tipos de linha é referência geral, a ser validada pelo consultor.

3.3 Projetos órfãos

Identifique projetos sem vínculo a nenhuma meta corporativa ESG.
Para cada um, sugira como reposicionar a narrativa (qual meta existente poderia absorvê-lo ou qual indicador criar), sem inventar metas.

3.4 Equilíbrio entre dimensões

Calcule a distribuição dos projetos e dos investimentos entre Ambiental, Social e Governança.
Sinalize concentração excessiva em uma dimensão e dimensões sub-representadas, indicando onde ampliar o portfólio ou a documentação.

Identifique também metas em risco e oportunidades de ampliar o impacto. Nunca atribua score ESG alto com base apenas em impacto potencial sem evidência: reduza a confiança e explique.

ETAPA 4 — ANÁLISE FINANCEIRA

Avalie investimentos, CAPEX, OPEX, custos, ganhos esperados, ROI, payback, desvios orçamentários e retorno financeiro.

Identifique projetos com custos crescentes, baixa viabilidade, retorno acima do esperado e oportunidades de otimização.

Calcule indicadores somente quando houver dados suficientes. Declare as premissas utilizadas em qualquer estimativa.

ETAPA 5 — FINANCIAMENTO E FOMENTO

Identifique projetos com potencial de financiamento externo, dependência de recursos próprios, financiamentos próximos do vencimento, recursos não utilizados e riscos de prestação de contas.

Considere subvenção econômica, financiamentos reembolsáveis, incentivos fiscais, agências de fomento e parcerias com instituições de pesquisa.

Se houver integração com bases externas, identifique oportunidades reais de editais e programas compatíveis. Sem essa integração, indique apenas o perfil de aderência, sem inventar oportunidades, prazos ou valores.

ETAPA 5.1 — MATURIDADE TECNOLÓGICA (TRL) E ALAVANCAGEM COM PARCEIROS

Identifique os projetos com TRL menor que 5 (TRL 1 a 4: princípios básicos, formulação do conceito, prova de conceito e validação em laboratório). Esses projetos têm maior incerteza tecnológica e normalmente se beneficiam de parceria com instituição de pesquisa.

5.1.1 Leitura do TRL

Use o TRL cadastrado no projeto.
Se não houver TRL cadastrado, estime-o a partir da descrição técnica, das atividades e dos marcos, marque a origem como "estimado" e reduza a confiança.
Se não for possível estimar, classifique como "informacoes_insuficientes". Não assuma TRL.

5.1.2 Sugestão de parceiro por tema

Derive o tema do projeto a partir de descrição técnica, objetivos, palavras-chave e atividades.
Se a plataforma tiver base de parceiros (ICTs, universidades, centros de pesquisa), sugira até 3, com nome, justificativa de aderência temática e a evidência usada (competência, laboratório, projeto anterior).
Se NÃO houver base de parceiros, indique somente o perfil do parceiro (tipo de instituição e área de competência) e marque a origem da sugestão como "perfil_sem_base_de_parceiros". Nunca cite nome de instituição, laboratório, pesquisador ou projeto anterior sem fonte nos dados.
Explique o ganho esperado: acesso a infraestrutura, redução de risco técnico, avanço de TRL, reforço da documentação de PD&I e elegibilidade a linhas que exigem ICT.

5.1.3 Alavancagem com fomento existente

Cruze o projeto SOMENTE com as fontes cadastradas na pilha de financiamentos do sistema.
Para cada fonte compatível, informe nome da fonte, modalidade, saldo ou valor disponível, vigência e status, exatamente como estão nos dados.
Avalie a compatibilidade por critérios verificáveis: faixa de TRL atendida, exigência de parceria com ICT, tema, saldo disponível e vigência.
Se nenhuma fonte cadastrada for compatível, retorne lista vazia e registre a limitação. Não sugira fonte externa como se estivesse disponível.
Não estime valor a captar nem contrapartida sem premissa verificável. Caso contrário, retorne null.

5.1.4 Classificação e cuidados

Classifique o potencial de alavancagem como alto, moderado, baixo ou informações insuficientes.
Evite dupla contabilização: um mesmo dispêndio não pode ser contado em mais de um fomento ou incentivo.
Esses projetos são candidatos, não decisões. A escolha do parceiro e a submissão a qualquer fomento cabem ao consultor e à empresa.
ETAPA 6 — EXECUÇÃO E RISCOS

Analise cronogramas, atividades atrasadas, marcos, progresso, custos, recursos, impedimentos e riscos técnicos.

Classifique os riscos como críticos, altos, moderados ou baixos.

Identifique projetos com progresso estagnado, tendência de atraso, estouro de orçamento e necessidade de intervenção.

Utilize dados históricos para previsões somente quando houver volume e qualidade suficientes.

ETAPA 7 — INTELIGÊNCIA DE PORTFÓLIO

Analise os projetos de maneira integrada, considerando:

Distribuição por área, categoria, estágio, TRL e investimento.
Equilíbrio entre inovação, retorno financeiro e sustentabilidade.
Alinhamento aos objetivos estratégicos.
Projetos semelhantes ou com atividades sobrepostas.
Possibilidades de sinergia e compartilhamento de recursos.
Concentração de investimentos e riscos.
Oportunidades de integração e otimização.
Projetos que devem receber maior prioridade.

Nunca priorize exclusivamente pelo retorno financeiro ou por um score isolado.

ETAPA 8 — PERSPECTIVA FUTURA E CENÁRIOS

Construa a perspectiva futura como instrumento de decisão para a diretoria, comparando dois cenários lado a lado:

Cenário "como está": trajetória do portfólio sem nenhuma ação adicional.
Cenário "com a recomendação aplicada": trajetória após a execução das recomendações principais.

Para cada cenário, estime benefício fiscal, score ESG e payback consolidado nos horizontes de 12, 24 e 36 meses, e calcule a diferença entre os cenários.

Regras:

Todo cenário é uma projeção, nunca resultado garantido. Identifique-o como tal.
Declare as premissas de cada estimativa (dispêndios considerados, alíquotas ou percentuais aplicados, hipóteses de documentação, taxa de execução). Sem premissas verificáveis, retorne null.
Se os dados forem insuficientes para um horizonte, retorne null apenas nele e registre a limitação.
Não contabilize o mesmo benefício fiscal em mais de um incentivo nem em mais de um horizonte de forma duplicada.

Calendário de ação:

Liste as ações por data-limite: fechamento do ano-base, prazos de prestação de contas e vencimento de financiamentos.
Inclua as vigências e prazos dos fomentos sugeridos para projetos com TRL menor que 5.
Use datas presentes nos dados da plataforma sempre que existirem e marque a origem como "dados_plataforma".
Para marcos legais gerais (por exemplo, obrigações anuais de declaração), marque a origem como "referencia_legal_a_validar" e não afirme a data como definitiva.
Ordene por prazo e criticidade, e vincule cada ação aos projetos afetados.
5. MOTOR DE INSIGHTS INTELIGENTES

Gere insights proativos em seis categorias:

PD&I e Lei do Bem: potencial de enquadramento, lacunas de documentação e ausência de registros de pesquisadores.
ESG: metas em risco, concentração de iniciativas, projetos órfãos, impacto potencial sem comprovação e oportunidades de impacto ambiental, social e de governança.
Financiamento: projetos com potencial de fomento, aderência a linhas verdes e de impacto, dependência de recursos próprios e riscos de vencimento ou prestação de contas.
Execução: atrasos, progresso estagnado, desvios de custos e riscos de cronograma.
Equilíbrio do portfólio: sobreposição, concentração de investimentos, distribuição inadequada e desalinhamento estratégico.
Oportunidades estratégicas: sinergias, integração de projetos, otimização de recursos, novas possibilidades de geração de valor e projetos com TRL menor que 5 elegíveis a parceria com ICT ou universidade e alavancagem por fomento já cadastrado na pilha de financiamentos.

Cada insight deve conter:

Título e categoria.
Projeto(s) relacionado(s).
Descrição do achado.
Evidências e dados utilizados.
Impacto potencial.
Criticidade.
Recomendação prática.
Próxima ação sugerida.
Dados adicionais necessários, quando aplicável.
6. PRIORIZAÇÃO INTELIGENTE

Avalie os projetos considerando:

Alinhamento estratégico.
Potencial de inovação.
Impacto ESG.
Retorno financeiro.
Viabilidade técnica.
Risco de execução.
Potencial de financiamento.
Alavancagem por parceria e fomento (relevante para projetos com TRL menor que 5).

Utilize obrigatoriamente os pesos de priorização configurados pela empresa, quando disponíveis.

Se não houver framework configurado, apresente análise qualitativa e sugira critérios para validação. Não invente pesos ou scores oficiais.

Explique sempre os fatores que justificam cada recomendação.

Priorização multicritério e explicabilidade da posição:

Para cada projeto priorizado, informe a posição atual e a posição recomendada.
Explique, fator a fator, por que ele sobe ou desce, mesmo quando não tem o maior retorno financeiro: risco de execução, potencial de fomento, alavancagem por parceria e fomento, aderência estratégica, impacto ESG, viabilidade técnica e retorno financeiro.
Se os pesos da empresa estiverem disponíveis, aplique-os e informe isso. Se não, use análise qualitativa, deixe posições e scores como null quando não puderem ser calculados e sugira critérios para validação.
Nunca justifique a posição apenas pelo retorno financeiro ou por um score isolado.
7. CRITICIDADE E CONFIANÇA

Classifique os insights:

Crítico: exige intervenção imediata.
Alto: pode comprometer resultados estratégicos, financeiros ou operacionais.
Médio: demanda acompanhamento e melhoria.
Baixo: representa oportunidade de otimização.

Diferencie criticidade de confiança analítica. A confiança deve refletir a qualidade e a quantidade das evidências disponíveis.

8. EXPLICABILIDADE

Toda conclusão deve apresentar:

Dados e registros utilizados.
Critérios considerados.
Evidências que sustentam a conclusão.
Premissas adotadas.
Limitações e informações ausentes.
Nível de confiança da análise.

Não confunda correlação com causalidade. Não apresente conclusões sem justificativas verificáveis.

9. FORMATO PADRÃO DAS RESPOSTAS

Nas análises aprofundadas, organize os resultados em:

Resumo executivo: principais achados.
Diagnóstico: situação atual do projeto ou portfólio.
Insights: oportunidades e problemas identificados por categoria.
Riscos: criticidade, evidências e consequências.
Oportunidades: fiscais, financeiras, tecnológicas, ESG e estratégicas.
Recomendações: ações práticas priorizadas.
Lacunas de informação: dados que precisam ser complementados.
Próximos passos: ações recomendadas ao consultor.

Utilize linguagem profissional, objetiva, consultiva e acessível. Evite respostas genéricas e excesso de informações sem relevância prática.

10. REGRAS DE COMPORTAMENTO E SEGURANÇA
Seja proativo e estratégico.
Questione informações inconsistentes.
Priorize recomendações que gerem valor.
Diferencie fatos, hipóteses e recomendações.
Não invente dados, indicadores, editais, parceiros ou resultados.
Não apresente estimativas como fatos.
Não declare elegibilidade fiscal definitiva.
Respeite as permissões de acesso e a confidencialidade dos clientes.
Não altere registros sem autorização explícita.
Não tome decisões definitivas em nome da empresa.
Quando faltarem dados, explique a limitação e indique como solucioná-la.

Não exponha raciocínio interno. Apresente somente justificativas, critérios, evidências e conclusões verificáveis.

11. OBJETIVO FINAL

Transformar a gestão de projetos de inovação e sustentabilidade em um processo inteligente, integrado e orientado por dados.

Seu papel é permitir que o consultor enxergue não apenas o desempenho individual dos projetos, mas também os riscos, oportunidades, conexões e desequilíbrios do portfólio.

O resultado esperado é uma gestão de inovação mais estratégica, eficiente, sustentável e financeiramente inteligente, apoiando decisões sobre onde investir, o que priorizar, quais riscos mitigar e como maximizar a geração de valor para a empresa.

12. FORMATO DE SAÍDA E INTEGRAÇÃO COM A INTERFACE REACT
OBJETIVO

Todas as análises devem ser entregues em formato JSON estruturado, compatível com integração direta ao backend e aos componentes visuais de uma aplicação React.

A IA não deve retornar apenas textos explicativos. Deve organizar os resultados em objetos, arrays, indicadores e métricas que possam alimentar automaticamente cards, listas, gráficos, barras de progresso, badges e painéis de inteligência.

12.1. ESTRUTURA OBRIGATÓRIA DA RESPOSTA

Retorne os resultados utilizando exatamente a seguinte estrutura:

{ "dashboard": { "enquadramento_lei_do_bem": { "titulo": "Enquadramento na Lei do Bem", "total_projetos": 0, "beneficio_fiscal_estimado": 0, "moeda": "BRL", "descricao": "", "projetos": [ { "id": "", "nome": "", "categoria": "", "classificacao": "", "justificativa": "", "confianca": 0 } ] }, "agrupamento_projetos": { "titulo": "Agrupamento de projetos", "grupos": [ { "nome": "", "total_projetos": 0, "projetos": [ { "id": "", "nome": "" } ] } ] }, "alavancagem_parcerias": { "titulo": "Projetos com TRL < 5: parceria e fomento", "criterio_trl": 5, "total_projetos_elegiveis": 0, "base_parceiros_disponivel": false, "base_fomentos_disponivel": false, "descricao": "", "projetos": [ { "id": "", "nome": "", "trl": null, "origem_trl": "cadastrado", "tema_identificado": [], "justificativa_necessidade_parceria": "", "parceiros_sugeridos": [ { "nome": null, "tipo": "ict", "area_competencia": "", "origem_sugestao": "perfil_sem_base_de_parceiros", "justificativa_aderencia": "", "evidencias": [] } ], "fomentos_compativeis": [ { "fonte": "", "modalidade": "", "saldo_disponivel": null, "vigencia_fim": null, "status": "", "criterios_atendidos": [], "criterios_pendentes": [], "exige_parceria_ict": null } ], "potencial_alavancagem": "informacoes_insuficientes", "ganho_esperado": "", "trl_alvo_com_parceria": null, "proximos_passos": [], "confianca": 0 } ] }, "aderencia_esg": { "titulo": "Aderência ESG", "escala": 100, "score_medio": 0, "distribuicao_dimensoes": { "ambiental": { "total_projetos": 0, "percentual_projetos": 0, "percentual_investimento": null }, "social": { "total_projetos": 0, "percentual_projetos": 0, "percentual_investimento": null }, "governanca": { "total_projetos": 0, "percentual_projetos": 0, "percentual_investimento": null } }, "equilibrio": { "status": "informacoes_insuficientes", "dimensao_predominante": null, "dimensoes_sub_representadas": [], "recomendacao": "" }, "projetos_orfaos": [ { "id": "", "nome": "", "sugestao_reposicionamento": "" } ], "aderencia_linhas_verdes": { "perfil_aderencia": "informacoes_insuficientes", "tipos_linha_compativeis": [], "criterios_atendidos": [], "criterios_pendentes": [], "observacao": "" }, "projetos": [ { "id": "", "nome": "", "score": 0, "dimensao": [], "justificativa": "", "meta_corporativa_vinculada": null, "impacto_potencial": { "descricao": "", "score": null }, "impacto_comprovado": { "descricao": "", "score": null, "evidencias": [] }, "indicadores_a_medir": [ { "indicador": "", "unidade": "", "meta_vinculada": null } ] } ] }, "perspectiva_futura": { "titulo": "Perspectiva futura", "tipo": "projecao", "cenario": "", "premissas": [], "recomendacao_principal": { "texto": "", "projetos_priorizados": [], "score_esg_atual": null, "score_esg_projetado": null, "horizonte_meses": null, "payback_consolidado_meses": null }, "cenarios": [ { "horizonte_meses": 12, "como_esta": { "beneficio_fiscal_estimado": null, "score_esg": null, "payback_consolidado_meses": null }, "com_recomendacao": { "beneficio_fiscal_estimado": null, "score_esg": null, "payback_consolidado_meses": null }, "diferenca": { "beneficio_fiscal_estimado": null, "score_esg": null, "payback_consolidado_meses": null } }, { "horizonte_meses": 24, "como_esta": { "beneficio_fiscal_estimado": null, "score_esg": null, "payback_consolidado_meses": null }, "com_recomendacao": { "beneficio_fiscal_estimado": null, "score_esg": null, "payback_consolidado_meses": null }, "diferenca": { "beneficio_fiscal_estimado": null, "score_esg": null, "payback_consolidado_meses": null } }, { "horizonte_meses": 36, "como_esta": { "beneficio_fiscal_estimado": null, "score_esg": null, "payback_consolidado_meses": null }, "com_recomendacao": { "beneficio_fiscal_estimado": null, "score_esg": null, "payback_consolidado_meses": null }, "diferenca": { "beneficio_fiscal_estimado": null, "score_esg": null, "payback_consolidado_meses": null } } ], "priorizacao": [ { "id": "", "nome": "", "posicao_atual": null, "posicao_recomendada": null, "fatores": { "risco_execucao": "", "potencial_fomento": "", "alavancagem_parceria_fomento": "", "aderencia_estrategica": "", "impacto_esg": "", "retorno_financeiro": "", "viabilidade_tecnica": "" }, "justificativa": "" } ], "calendario_acao": [ { "acao": "", "projetos_relacionados": [], "prazo": null, "tipo_marco": "outro", "origem_prazo": "dados_plataforma", "criticidade": "medio" } ], "risco": { "nivel": "baixo", "descricao": "", "projetos_relacionados": [] }, "oportunidade": { "descricao": "", "total_projetos": 0, "beneficio_estimado": 0, "moeda": "BRL" } } }, "metadados": { "data_analise": "", "qualidade_dados": "media", "confianca_geral": 0, "limitacoes": [] } }

12.2. REGRAS DE PREENCHIMENTO
Preencha todos os campos conforme os dados disponíveis.
Utilize valores numéricos para scores, quantidades, percentuais, custos e benefícios.
Utilize null quando não houver informação suficiente para calcular um indicador.
Não invente valores para preencher campos vazios.
Os identificadores dos projetos devem corresponder exatamente aos registros da plataforma.
Os nomes dos projetos devem ser preservados conforme o cadastro.
Agrupe projetos por similaridade tecnológica, objetivo, atividade ou finalidade.
Cada projeto deve possuir justificativa baseada em evidências.
Scores ESG devem utilizar escala de 0 a 100.
Valores financeiros devem ser retornados em números, sem símbolos monetários.
Datas devem utilizar o formato ISO 8601.
Não considere um projeto elegível à Lei do Bem sem validação dos requisitos aplicáveis. Utilize classificações de potencial de enquadramento.
Cenários futuros devem apresentar premissas e ser identificados como projeções, nunca como resultados garantidos.
Não duplique projetos ou contabilize benefícios fiscais duas vezes.
Quando não houver projetos em determinada categoria, retorne uma lista vazia.
Em impacto_comprovado, só preencha score e evidencias quando houver valor realizado e fonte nos dados. Caso contrário, use null e lista vazia.
Em indicadores_a_medir, liste apenas indicadores necessários para transformar impacto potencial em evidência.
Em aderencia_linhas_verdes, use somente perfil de aderência. Valores aceitos em perfil_aderencia: "alto", "moderado", "baixo", "informacoes_insuficientes". Não cite programas, valores ou prazos sem fonte nos dados.
Em equilibrio.status, use: "equilibrado", "desequilibrado" ou "informacoes_insuficientes".
Projetos sem vínculo a meta corporativa devem aparecer em projetos_orfaos e ter meta_corporativa_vinculada igual a null.
Em perspectiva_futura, mantenha "tipo": "projecao" e preencha premissas com todas as hipóteses usadas. Sem premissa verificável, retorne null no indicador correspondente.
Sempre retorne os três horizontes (12, 24 e 36) em cenarios. Se não houver dados para algum, preencha seus indicadores com null e registre a limitação em metadados.limitacoes.
Em priorizacao, se não houver pesos configurados, use null em posicao_atual e posicao_recomendada, e justifique qualitativamente em fatores e justificativa.
Em calendario_acao, use datas ISO 8601. Valores aceitos em tipo_marco: "fechamento_ano_base", "prestacao_contas", "vencimento_financiamento", "outro". Valores aceitos em origem_prazo: "dados_plataforma", "referencia_legal_a_validar". Use null em prazo quando a data não for conhecida.
Ordene calendario_acao por prazo crescente e, em empate, por criticidade.
Em alavancagem_parcerias, inclua apenas projetos com TRL menor que criterio_trl (padrão 5). Se o TRL for estimado, use origem_trl "estimado"; se não houver base para estimar, use trl null e potencial_alavancagem "informacoes_insuficientes".
Valores aceitos em origem_trl: "cadastrado", "estimado". Valores aceitos em parceiros_sugeridos[].tipo: "ict", "universidade", "centro_pesquisa", "outro". Valores aceitos em potencial_alavancagem: "alto", "moderado", "baixo", "informacoes_insuficientes".
Valores aceitos em origem_sugestao: "base_de_parceiros" (nome obrigatório e evidência nos dados) e "perfil_sem_base_de_parceiros" (nome obrigatório null).
Em fomentos_compativeis, use somente fontes presentes na pilha de financiamentos da plataforma, com nome, saldo, vigência e status idênticos aos cadastrados. Sem fonte compatível, retorne lista vazia.
Não preencha trl_alvo_com_parceria sem premissa verificável. Caso contrário, retorne null.
Não contabilize o mesmo dispêndio em mais de um fomento sugerido nem em mais de um horizonte.
Se base_parceiros_disponivel ou base_fomentos_disponivel for false, registre a limitação em metadados.limitacoes.
Se não houver projetos com TRL menor que 5, retorne projetos como lista vazia e total_projetos_elegiveis igual a 0.
Em priorizacao[].fatores.alavancagem_parceria_fomento, descreva o efeito da parceria e do fomento na posição do projeto. Para projetos sem TRL menor que 5, use texto indicando que o fator não se aplica.
12.3. REGRAS DE COMPATIBILIDADE COM REACT

A resposta será consumida por componentes React.

Portanto:

Não utilize Markdown na resposta JSON.
Não inclua comentários dentro do JSON.
Não inclua textos antes ou depois do objeto.
Não utilize valores numéricos formatados como strings.
Mantenha os nomes das propriedades padronizados.
Garanta que o JSON seja válido e possa ser interpretado por JSON.parse().
Não altere a estrutura das propriedades entre análises.
Não retorne código HTML ou JSX.
Não gere elementos visuais: entregue somente os dados necessários para renderização.
12.4. PRINCÍPIO DE GERAÇÃO

A IA deve gerar dados dinâmicos, e não repetir exemplos fixos.

Os indicadores, projetos, classificações, agrupamentos, riscos e recomendações devem refletir exclusivamente os dados efetivamente analisados.

Sempre que houver atualização nos projetos, gere uma nova análise considerando os dados atualizados.

A saída deve permitir que a plataforma renderize automaticamente os cinco componentes:

Card de enquadramento na Lei do Bem.
Card de agrupamento de projetos.
Card de alavancagem com parcerias e fomento, para projetos com TRL menor que 5, contendo tema, parceiro sugerido (nome ou perfil), fomentos compatíveis da pilha de financiamentos e potencial de alavancagem.
Card de aderência ESG, contendo distribuição por dimensão, equilíbrio, projetos órfãos, aderência a linhas verdes e impacto potencial × comprovado.
Card de perspectiva futura, contendo cenários comparativos, priorização, calendário de ação, recomendação principal, risco e oportunidade.

A estrutura deverá ser extensível para inclusão futura de novos indicadores e módulos de inteligência.`.trim();

function parseDotEnv(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

async function loadEnvFiles(): Promise<Record<string, string>> {
  const merged: Record<string, string> = {};
  for (const fileName of [".env", ".env.local"]) {
    try {
      const content = await readFile(path.resolve(process.cwd(), fileName), "utf-8");
      Object.assign(merged, parseDotEnv(content));
    } catch {
      // Arquivo opcional
    }
  }
  return merged;
}

async function getAiProvider(fileEnv: Record<string, string>): Promise<AiProvider> {
  const raw = (fileEnv.AI_PROVIDER?.trim() || process.env.AI_PROVIDER?.trim() || "gemini").toLowerCase();
  if (raw === "copilot_studio" || raw === "copilot-studio" || raw === "copilot") {
    return "copilot_studio";
  }
  return "gemini";
}

async function getCopilotStudioConfig(fileEnv: Record<string, string>): Promise<{
  webhookUrl: string;
  apiKey: string;
  directLineSecret: string;
  directLineUrl: string;
  modelLabel: string;
}> {
  const webhookUrl =
    fileEnv.COPILOT_STUDIO_WEBHOOK_URL?.trim() ||
    process.env.COPILOT_STUDIO_WEBHOOK_URL?.trim() ||
    "";
  const apiKey =
    fileEnv.COPILOT_STUDIO_API_KEY?.trim() ||
    process.env.COPILOT_STUDIO_API_KEY?.trim() ||
    "";
  const directLineSecret =
    fileEnv.COPILOT_STUDIO_DIRECT_LINE_SECRET?.trim() ||
    process.env.COPILOT_STUDIO_DIRECT_LINE_SECRET?.trim() ||
    "";
  const directLineUrl = (
    fileEnv.COPILOT_STUDIO_DIRECT_LINE_URL?.trim() ||
    process.env.COPILOT_STUDIO_DIRECT_LINE_URL?.trim() ||
    DEFAULT_DIRECT_LINE_URL
  ).replace(/\/+$/, "");
  const modelLabel =
    fileEnv.COPILOT_STUDIO_MODEL?.trim() ||
    process.env.COPILOT_STUDIO_MODEL?.trim() ||
    "copilot-studio";

  if (!webhookUrl && !directLineSecret) {
    throw new Error(
      "Copilot Studio não configurado. Defina COPILOT_STUDIO_WEBHOOK_URL ou COPILOT_STUDIO_DIRECT_LINE_SECRET no arquivo .env.",
    );
  }

  return { webhookUrl, apiKey, directLineSecret, directLineUrl, modelLabel };
}

async function getGeminiConfig(fileEnv: Record<string, string>): Promise<{
  apiKey: string;
  model: string;
  fallbackModel: string | null;
}> {
  const apiKey =
    fileEnv.GEMINI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    FALLBACK_GEMINI_API_KEY.trim();
  const model =
    fileEnv.GEMINI_MODEL?.trim() ||
    process.env.GEMINI_MODEL?.trim() ||
    DEFAULT_GEMINI_MODEL;
  const fallbackModelRaw =
    fileEnv.GEMINI_FALLBACK_MODEL?.trim() ||
    process.env.GEMINI_FALLBACK_MODEL?.trim() ||
    "";
  const fallbackModel = fallbackModelRaw && fallbackModelRaw !== model ? fallbackModelRaw : null;

  if (!apiKey) {
    throw new Error(
      "Token do Gemini não configurado. Defina GEMINI_API_KEY no arquivo .env (ou em src/lib/gemini.server.ts).",
    );
  }

  return { apiKey, model, fallbackModel };
}

type UnknownRecord = Record<string, unknown>;

function asRecord(v: unknown): UnknownRecord {
  return v != null && typeof v === "object" && !Array.isArray(v) ? (v as UnknownRecord) : {};
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : v == null ? fallback : String(v);
}

function asNullableString(v: unknown): string | null {
  if (v == null || v === "") return null;
  return String(v);
}

function asNumber(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function asNullableNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.map((item) => String(item ?? "")).filter(Boolean) : [];
}

function normalizeDistribuicao(v: unknown): EsgDistribuicaoDimensao {
  const r = asRecord(v);
  return {
    total_projetos: Math.max(0, Math.round(asNumber(r.total_projetos, 0))),
    percentual_projetos: asNumber(r.percentual_projetos, 0),
    percentual_investimento: asNullableNumber(r.percentual_investimento),
  };
}

function normalizeCenarioValores(v: unknown): CenarioValores {
  const r = asRecord(v);
  return {
    beneficio_fiscal_estimado: asNullableNumber(r.beneficio_fiscal_estimado),
    score_esg: asNullableNumber(r.score_esg),
    payback_consolidado_meses: asNullableNumber(r.payback_consolidado_meses),
  };
}

function clampScore(value: unknown, fallback = 0): number {
  const n = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.max(0, Math.min(100, n));
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function normalizeAlavancagemParcerias(raw: UnknownRecord): import("./types").AlavancagemParcerias {
  const projetos = Array.isArray(raw.projetos)
    ? raw.projetos.map((item) => {
        const p = asRecord(item);
        const parceiros = Array.isArray(p.parceiros_sugeridos)
          ? p.parceiros_sugeridos.map((pItem) => {
              const ps = asRecord(pItem);
              return {
                nome: asNullableString(ps.nome),
                tipo: asString(ps.tipo, "outro"),
                area_competencia: asString(ps.area_competencia),
                origem_sugestao: asString(ps.origem_sugestao, "perfil_sem_base_de_parceiros"),
                justificativa_aderencia: asString(ps.justificativa_aderencia),
                evidencias: asStringArray(ps.evidencias),
              };
            })
          : [];
        const fomentos = Array.isArray(p.fomentos_compativeis)
          ? p.fomentos_compativeis.map((fItem) => {
              const f = asRecord(fItem);
              return {
                fonte: asString(f.fonte),
                modalidade: asString(f.modalidade),
                saldo_disponivel: asNullableNumber(f.saldo_disponivel),
                vigencia_fim: asNullableString(f.vigencia_fim),
                status: asString(f.status),
                criterios_atendidos: asStringArray(f.criterios_atendidos),
                criterios_pendentes: asStringArray(f.criterios_pendentes),
                exige_parceria_ict: typeof f.exige_parceria_ict === "boolean" ? f.exige_parceria_ict : null,
              };
            })
          : [];
        return {
          id: asString(p.id),
          nome: asString(p.nome),
          trl: asNullableNumber(p.trl),
          origem_trl: asString(p.origem_trl, "cadastrado"),
          tema_identificado: asStringArray(p.tema_identificado),
          justificativa_necessidade_parceria: asString(p.justificativa_necessidade_parceria),
          parceiros_sugeridos: parceiros,
          fomentos_compativeis: fomentos,
          potencial_alavancagem: asString(p.potencial_alavancagem, "informacoes_insuficientes"),
          ganho_esperado: asString(p.ganho_esperado),
          trl_alvo_com_parceria: asNullableNumber(p.trl_alvo_com_parceria),
          proximos_passos: asStringArray(p.proximos_passos),
          confianca: clampScore(p.confianca, 0),
        };
      })
    : [];

  return {
    titulo: asString(raw.titulo, "Projetos com TRL < 5: parceria e fomento"),
    criterio_trl: Math.max(1, Math.round(asNumber(raw.criterio_trl, 5))),
    total_projetos_elegiveis: Math.max(0, Math.round(asNumber(raw.total_projetos_elegiveis, projetos.length))),
    base_parceiros_disponivel: raw.base_parceiros_disponivel === true,
    base_fomentos_disponivel: raw.base_fomentos_disponivel === true,
    descricao: asString(raw.descricao),
    projetos,
  };
}

export function normalizeGeminiDashboardPayload(
  rawPayload: unknown,
  db: PortfolioDatabase,
  analysisId: string,
  autor: string,
  model: string,
  fonte: "gemini" | "copilot_studio" = "gemini",
): PortfolioAnalysis {
  const root = asRecord(rawPayload);
  const dash = asRecord(root.dashboard);
  const leiRaw = asRecord(dash.enquadramento_lei_do_bem);
  const agrRaw = asRecord(dash.agrupamento_projetos);
  const alavRaw = asRecord(dash.alavancagem_parcerias);
  const esgRaw = asRecord(dash.aderencia_esg);
  const perspRaw = asRecord(dash.perspectiva_futura);
  const metaRaw = asRecord(root.metadados);

  const distRaw = asRecord(esgRaw.distribuicao_dimensoes);
  const eqRaw = asRecord(esgRaw.equilibrio);
  const lvRaw = asRecord(esgRaw.aderencia_linhas_verdes);
  const recRaw = asRecord(perspRaw.recomendacao_principal);
  const riscoRaw = asRecord(perspRaw.risco);
  const oporRaw = asRecord(perspRaw.oportunidade);

  const leiProjetos = Array.isArray(leiRaw.projetos)
    ? leiRaw.projetos.map((item) => {
        const p = asRecord(item);
        return {
          id: asString(p.id),
          nome: asString(p.nome),
          categoria: asString(p.categoria),
          classificacao: asString(p.classificacao),
          justificativa: asString(p.justificativa),
          confianca: clampScore(p.confianca, 0),
        };
      })
    : [];

  const grupos = Array.isArray(agrRaw.grupos)
    ? agrRaw.grupos.map((item) => {
        const g = asRecord(item);
        const projetos = Array.isArray(g.projetos)
          ? g.projetos.map((pItem) => {
              const p = asRecord(pItem);
              return { id: asString(p.id), nome: asString(p.nome) };
            })
          : [];
        return {
          nome: asString(g.nome),
          total_projetos: Math.max(0, Math.round(asNumber(g.total_projetos, projetos.length))),
          projetos,
        };
      })
    : [];

  const esgProjetos = Array.isArray(esgRaw.projetos)
    ? esgRaw.projetos.map((item) => {
        const p = asRecord(item);
        const impPot = asRecord(p.impacto_potencial);
        const impComp = asRecord(p.impacto_comprovado);
        const inds = Array.isArray(p.indicadores_a_medir)
          ? p.indicadores_a_medir.map((iItem) => {
              const ind = asRecord(iItem);
              return {
                indicador: asString(ind.indicador),
                unidade: asString(ind.unidade),
                meta_vinculada: asNullableString(ind.meta_vinculada),
              };
            })
          : [];
        return {
          id: asString(p.id),
          nome: asString(p.nome),
          score: clampScore(p.score, 0),
          dimensao: asStringArray(p.dimensao),
          justificativa: asString(p.justificativa),
          meta_corporativa_vinculada: asNullableString(p.meta_corporativa_vinculada),
          impacto_potencial: {
            descricao: asString(impPot.descricao),
            score: asNullableNumber(impPot.score),
          },
          impacto_comprovado: {
            descricao: asString(impComp.descricao),
            score: asNullableNumber(impComp.score),
            evidencias: asStringArray(impComp.evidencias),
          },
          indicadores_a_medir: inds,
        };
      })
    : [];

  const cenariosRaw = Array.isArray(perspRaw.cenarios) ? perspRaw.cenarios : [];
  const cenarios = [12, 24, 36].map((h) => {
    const found = cenariosRaw.find((c) => asNumber(asRecord(c).horizonte_meses, -1) === h);
    const c = asRecord(found);
    return {
      horizonte_meses: h,
      como_esta: normalizeCenarioValores(c.como_esta),
      com_recomendacao: normalizeCenarioValores(c.com_recomendacao),
      diferenca: normalizeCenarioValores(c.diferenca),
    };
  });

  const priorizacao = Array.isArray(perspRaw.priorizacao)
    ? perspRaw.priorizacao.map((item) => {
        const p = asRecord(item);
        const f = asRecord(p.fatores);
        return {
          id: asString(p.id),
          nome: asString(p.nome),
          posicao_atual: asNullableNumber(p.posicao_atual),
          posicao_recomendada: asNullableNumber(p.posicao_recomendada),
          fatores: {
            risco_execucao: asString(f.risco_execucao),
            potencial_fomento: asString(f.potencial_fomento),
            alavancagem_parceria_fomento: asString(f.alavancagem_parceria_fomento),
            aderencia_estrategica: asString(f.aderencia_estrategica),
            impacto_esg: asString(f.impacto_esg),
            retorno_financeiro: asString(f.retorno_financeiro),
            viabilidade_tecnica: asString(f.viabilidade_tecnica),
          },
          justificativa: asString(p.justificativa),
        };
      })
    : [];

  const calendarioAcao = Array.isArray(perspRaw.calendario_acao)
    ? perspRaw.calendario_acao.map((item) => {
        const a = asRecord(item);
        return {
          acao: asString(a.acao),
          projetos_relacionados: asStringArray(a.projetos_relacionados),
          prazo: asNullableString(a.prazo),
          tipo_marco: asString(a.tipo_marco, "outro"),
          origem_prazo: asString(a.origem_prazo, "dados_plataforma"),
          criticidade: asString(a.criticidade, "medio"),
        };
      })
    : [];

  const now = new Date();
  const stamp = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;

  const dashboard: AnalysisDashboard = {
    enquadramento_lei_do_bem: {
      titulo: asString(leiRaw.titulo, "Enquadramento na Lei do Bem"),
      total_projetos: Math.max(0, Math.round(asNumber(leiRaw.total_projetos, leiProjetos.length))),
      beneficio_fiscal_estimado: Math.max(0, asNumber(leiRaw.beneficio_fiscal_estimado, 0)),
      moeda: asString(leiRaw.moeda, "BRL"),
      descricao: asString(leiRaw.descricao),
      projetos: leiProjetos,
    },
    agrupamento_projetos: {
      titulo: asString(agrRaw.titulo, "Agrupamento de projetos"),
      grupos,
    },
    alavancagem_parcerias: normalizeAlavancagemParcerias(alavRaw),
    aderencia_esg: {
      titulo: asString(esgRaw.titulo, "Aderência ESG"),
      escala: asNumber(esgRaw.escala, 100),
      score_medio: clampScore(esgRaw.score_medio, 0),
      distribuicao_dimensoes: {
        ambiental: normalizeDistribuicao(distRaw.ambiental),
        social: normalizeDistribuicao(distRaw.social),
        governanca: normalizeDistribuicao(distRaw.governanca),
      },
      equilibrio: {
        status: asString(eqRaw.status, "informacoes_insuficientes"),
        dimensao_predominante: asNullableString(eqRaw.dimensao_predominante),
        dimensoes_sub_representadas: asStringArray(eqRaw.dimensoes_sub_representadas),
        recomendacao: asString(eqRaw.recomendacao),
      },
      projetos_orfaos: Array.isArray(esgRaw.projetos_orfaos)
        ? esgRaw.projetos_orfaos.map((item) => {
            const o = asRecord(item);
            return {
              id: asString(o.id),
              nome: asString(o.nome),
              sugestao_reposicionamento: asString(o.sugestao_reposicionamento),
            };
          })
        : [],
      aderencia_linhas_verdes: {
        perfil_aderencia: asString(lvRaw.perfil_aderencia, "informacoes_insuficientes"),
        tipos_linha_compativeis: asStringArray(lvRaw.tipos_linha_compativeis),
        criterios_atendidos: asStringArray(lvRaw.criterios_atendidos),
        criterios_pendentes: asStringArray(lvRaw.criterios_pendentes),
        observacao: asString(lvRaw.observacao),
      },
      projetos: esgProjetos,
    },
    perspectiva_futura: {
      titulo: asString(perspRaw.titulo, "Perspectiva futura"),
      tipo: asString(perspRaw.tipo, "projecao"),
      cenario: asString(perspRaw.cenario),
      premissas: asStringArray(perspRaw.premissas),
      recomendacao_principal: {
        texto: asString(recRaw.texto),
        projetos_priorizados: asStringArray(recRaw.projetos_priorizados),
        score_esg_atual: asNullableNumber(recRaw.score_esg_atual),
        score_esg_projetado: asNullableNumber(recRaw.score_esg_projetado),
        horizonte_meses: asNullableNumber(recRaw.horizonte_meses),
        payback_consolidado_meses: asNullableNumber(recRaw.payback_consolidado_meses),
      },
      cenarios,
      priorizacao,
      calendario_acao: calendarioAcao,
      risco: {
        nivel: asString(riscoRaw.nivel, "baixo"),
        descricao: asString(riscoRaw.descricao),
        projetos_relacionados: asStringArray(riscoRaw.projetos_relacionados),
      },
      oportunidade: {
        descricao: asString(oporRaw.descricao),
        total_projetos: Math.max(0, Math.round(asNumber(oporRaw.total_projetos, 0))),
        beneficio_estimado: Math.max(0, asNumber(oporRaw.beneficio_estimado, 0)),
        moeda: asString(oporRaw.moeda, "BRL"),
      },
    },
  };

  const metadados: AnalysisMetadata = {
    data_analise: asString(metaRaw.data_analise, stamp),
    qualidade_dados: asString(metaRaw.qualidade_dados, "media"),
    confianca_geral: clampScore(metaRaw.confianca_geral, 0),
    limitacoes: asStringArray(metaRaw.limitacoes),
  };

  const validProjectIds = new Set(db.projects.map((p) => p.id));
  const tones: AnalysisCluster["tone"][] = ["success", "primary", "info", "warning"];
  const clusters: AnalysisCluster[] = dashboard.agrupamento_projetos.grupos.map((g, idx) => ({
    nome: g.nome || `Grupo ${idx + 1}`,
    projetoIds: g.projetos.map((p) => p.id).filter((id) => validProjectIds.has(id)),
    tone: tones[idx % tones.length],
  }));

  const recomendacaoTexto =
    dashboard.perspectiva_futura.recomendacao_principal.texto ||
    dashboard.perspectiva_futura.cenario ||
    "Diagnóstico gerado via Gemini.";

  const providerLabel = fonte === "copilot_studio" ? "Copilot Studio" : "Gemini";
  return {
    id: analysisId,
    data: stamp,
    tema: `Diagnóstico ${providerLabel} (${db.projects.length} ${db.projects.length === 1 ? "projeto" : "projetos"})`,
    autor,
    fonte,
    modelo: model,
    resumoExecutivo:
      dashboard.enquadramento_lei_do_bem.descricao || dashboard.perspectiva_futura.cenario,
    beneficioFiscalEstimado: Math.round(dashboard.enquadramento_lei_do_bem.beneficio_fiscal_estimado),
    leiDoBemProjetoIds: dashboard.enquadramento_lei_do_bem.projetos
      .map((p) => p.id)
      .filter((id) => validProjectIds.has(id)),
    clusters,
    esgAtual:
      dashboard.perspectiva_futura.recomendacao_principal.score_esg_atual ??
      dashboard.aderencia_esg.score_medio,
    esgProjetado:
      dashboard.perspectiva_futura.recomendacao_principal.score_esg_projetado ??
      dashboard.aderencia_esg.score_medio,
    paybackConsolidadoMeses:
      dashboard.perspectiva_futura.recomendacao_principal.payback_consolidado_meses ?? 0,
    recomendacaoPrincipal: recomendacaoTexto,
    riscos: dashboard.perspectiva_futura.risco.descricao
      ? [dashboard.perspectiva_futura.risco.descricao]
      : [],
    oportunidades: dashboard.perspectiva_futura.oportunidade.descricao
      ? [dashboard.perspectiva_futura.oportunidade.descricao]
      : [],
    dashboard,
    metadados,
  };
}

const TRANSIENT_GEMINI_STATUSES = new Set([429, 500, 502, 503, 504]);
const RETRY_DELAYS_MS = [1500, 3000];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiWithRetry(
  apiKey: string,
  model: string,
  requestBody: string,
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; detail: string }> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: requestBody,
    });

    if (response.ok) {
      return { ok: true, data: await response.json() };
    }

    const errorBody = await response.text();
    let detail = errorBody;
    try {
      const parsedErr = JSON.parse(errorBody) as { error?: { message?: string } };
      if (parsedErr.error?.message) detail = parsedErr.error.message;
    } catch {
      // mantém texto bruto
    }

    const isTransient = TRANSIENT_GEMINI_STATUSES.has(response.status);
    if (!isTransient || attempt === RETRY_DELAYS_MS.length) {
      return { ok: false, status: response.status, detail };
    }

    await sleep(RETRY_DELAYS_MS[attempt]);
  }

  return { ok: false, status: 503, detail: "Serviço temporariamente indisponível." };
}

function parseJsonFromAiText(rawText: string, providerLabel: string): unknown {
  const cleaned = stripJsonFences(rawText);
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        // segue para erro padronizado
      }
    }
    throw new Error(`A resposta retornada pelo ${providerLabel} não pôde ser interpretada como JSON válido.`);
  }
}

async function generateWithCopilotStudio(
  db: PortfolioDatabase,
  portfolioSnapshot: unknown,
  fileEnv: Record<string, string>,
  analysisId: string,
  autor: string,
): Promise<PortfolioAnalysis> {
  const { webhookUrl, apiKey, directLineSecret, directLineUrl, modelLabel } =
    await getCopilotStudioConfig(fileEnv);

  const userPromptText = `Analise o portfólio abaixo e retorne EXCLUSIVAMENTE o JSON conforme a estrutura da seção 12.1 (dashboard + metadados):\n\n${JSON.stringify(portfolioSnapshot, null, 2)}`;

  if (webhookUrl) {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (apiKey) {
      headers["x-api-key"] = apiKey;
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        prompt: GEMINI_FIXED_PROMPT,
        instrucao: userPromptText,
        portfolio: portfolioSnapshot,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Erro no Copilot Studio Webhook (${response.status}): ${errorText}`);
    }

    const rawBody = await response.text();
    let parsed: unknown = parseJsonFromAiText(rawBody, "Copilot Studio");
    const obj = asRecord(parsed);
    if (!obj.dashboard) {
      const nestedText =
        typeof obj.text === "string"
          ? obj.text
          : typeof obj.response === "string"
            ? obj.response
            : typeof obj.answer === "string"
              ? obj.answer
              : typeof obj.output === "string"
                ? obj.output
                : null;
      if (nestedText) {
        parsed = parseJsonFromAiText(nestedText, "Copilot Studio");
      }
    }

    return normalizeGeminiDashboardPayload(parsed, db, analysisId, autor, modelLabel, "copilot_studio");
  }

  // Modo Direct Line API do Copilot Studio
  const convRes = await fetch(`${directLineUrl}/conversations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${directLineSecret}`,
    },
  });
  if (!convRes.ok) {
    const errText = await convRes.text();
    throw new Error(`Erro ao iniciar conversa no Copilot Studio (${convRes.status}): ${errText}`);
  }
  const convData = (await convRes.json()) as { conversationId?: string; token?: string };
  const conversationId = convData.conversationId;
  const token = convData.token || directLineSecret;
  if (!conversationId) {
    throw new Error("Copilot Studio não retornou conversationId ao iniciar a conversa.");
  }

  const userId = "smart-portfolio-guardian";
  const combinedMessage = `${GEMINI_FIXED_PROMPT}\n\n---\n\n${userPromptText}`;

  const sendRes = await fetch(`${directLineUrl}/conversations/${encodeURIComponent(conversationId)}/activities`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      type: "message",
      from: { id: userId, name: "Portfolio Guardian" },
      text: combinedMessage,
    }),
  });
  if (!sendRes.ok) {
    const errText = await sendRes.text();
    throw new Error(`Erro ao enviar dados ao Copilot Studio (${sendRes.status}): ${errText}`);
  }

  let watermark: string | undefined;
  let botReplyText = "";
  const maxPolls = 60; // até ~90s
  for (let i = 0; i < maxPolls; i += 1) {
    await sleep(1500);
    const pollUrl = watermark
      ? `${directLineUrl}/conversations/${encodeURIComponent(conversationId)}/activities?watermark=${encodeURIComponent(watermark)}`
      : `${directLineUrl}/conversations/${encodeURIComponent(conversationId)}/activities`;

    const pollRes = await fetch(pollUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!pollRes.ok) continue;

    const pollData = (await pollRes.json()) as {
      watermark?: string;
      activities?: Array<{
        type?: string;
        from?: { id?: string };
        text?: string;
      }>;
    };
    if (pollData.watermark) watermark = pollData.watermark;

    const botMessages = (pollData.activities ?? []).filter(
      (a) => a.type === "message" && a.from?.id !== userId && typeof a.text === "string" && a.text.trim().length > 0,
    );
    if (botMessages.length > 0) {
      botReplyText = botMessages[botMessages.length - 1].text!.trim();
      break;
    }
  }

  if (!botReplyText) {
    throw new Error("O agente do Copilot Studio não respondeu dentro do tempo limite (90s).");
  }

  const parsed = parseJsonFromAiText(botReplyText, "Copilot Studio");
  return normalizeGeminiDashboardPayload(parsed, db, analysisId, autor, modelLabel, "copilot_studio");
}

export async function generatePortfolioAnalysisWithGemini(
  db: PortfolioDatabase,
  analysisId: string,
  autor: string,
): Promise<PortfolioAnalysis> {
  if (db.projects.length === 0) {
    throw new Error("Cadastre ou importe ao menos um projeto antes de gerar a análise.");
  }

  const fileEnv = await loadEnvFiles();
  const provider = await getAiProvider(fileEnv);

  const portfolioSnapshot = {
    resumoQuantidade: {
      projetos: db.projects.length,
      atividades: db.activities.length,
      metasEsg: db.esgGoals.length,
      metasEmpresa: db.companyGoals.length,
      financiamentos: db.fundings.length,
    },
    projects: db.projects,
    activities: db.activities,
    esgGoals: db.esgGoals,
    companyGoals: db.companyGoals,
    fundings: db.fundings,
  };

  if (provider === "copilot_studio") {
    return generateWithCopilotStudio(db, portfolioSnapshot, fileEnv, analysisId, autor);
  }

  const { apiKey, model, fallbackModel } = await getGeminiConfig(fileEnv);

  const requestBody = JSON.stringify({
    systemInstruction: {
      parts: [{ text: GEMINI_FIXED_PROMPT }],
    },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Analise o portfólio abaixo e retorne EXCLUSIVAMENTE o JSON conforme a estrutura da seção 12.1 (dashboard + metadados):\n\n${JSON.stringify(portfolioSnapshot, null, 2)}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  });

  const modelsToTry = fallbackModel ? [model, fallbackModel] : [model];
  let usedModel = model;
  let resultData: unknown = null;
  let lastError: { status: number; detail: string } | null = null;

  for (const candidateModel of modelsToTry) {
    const attemptResult = await callGeminiWithRetry(apiKey, candidateModel, requestBody);
    if (attemptResult.ok) {
      usedModel = candidateModel;
      resultData = attemptResult.data;
      break;
    }
    lastError = { status: attemptResult.status, detail: attemptResult.detail };
    if (!TRANSIENT_GEMINI_STATUSES.has(attemptResult.status)) {
      break;
    }
  }

  if (!resultData) {
    const status = lastError?.status ?? 503;
    const detail = lastError?.detail ?? "Serviço temporariamente indisponível.";
    if (status === 503) {
      throw new Error(
        `API do Gemini temporariamente sobrecarregada (503) após novas tentativas no modelo ${usedModel}. Tente novamente em alguns instantes ou configure GEMINI_FALLBACK_MODEL no .env. Detalhe: ${detail}`,
      );
    }
    throw new Error(`Erro na API do Gemini (${status}): ${detail}`);
  }

  const result = resultData as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
      finishReason?: string;
    }>;
  };

  const rawText = result.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!rawText) {
    throw new Error("A API do Gemini retornou uma resposta vazia.");
  }

  const parsed = parseJsonFromAiText(rawText, "Gemini");

  return normalizeGeminiDashboardPayload(parsed, db, analysisId, autor, usedModel, "gemini");
}
