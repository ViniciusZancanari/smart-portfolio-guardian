export type ProjectStatus =
  | "proposto"
  | "em_avaliacao"
  | "priorizado"
  | "aprovado"
  | "suspenso"
  | "encerrado";

export type LeiDoBemStatus = "elegivel" | "parcial" | "nao" | "avaliar";

export type LeiDoBemProjectData = {
  idPlanilha: string;
  numeroSequencial: string;
  anoBase: string;
  empresaBeneficiaria: string;
  responsavelFinanceiro: string;
  contatoResponsavelTecnico: string;
  contatoResponsavelFinanceiro: string;
  oQueE: string;
  elementoInovador: string;
  solucaoAnterior: string;
  detalhesTecnicos: string;
  desafioPrincipal: string;
  solucaoProposta: string;
  atividadesAntesAnoBase: string;
  atividadesNoAnoBase: string;
  atividadesProximosAnos: string;
  resultadosEconomicos: string;
  resultadosInovacao: string;
  observacoes: string;
  justificativa: string;
  dataEntrevista1Tri: string;
  tentativas1Tri: string;
  dataEntrevista2Tri: string;
  tentativas2Tri: string;
  dataEntrevista3Tri: string;
  tentativas3Tri: string;
  dataEntrevista4Tri: string;
  tentativas4Tri: string;
  statusEntrevista1Tri: string;
  statusEntrevista2Tri: string;
  statusEntrevista3Tri: string;
  statusEntrevista4Tri: string;
  potencial: string;
  potencial1Tri: string;
  potencial2Tri: string;
  potencial3Tri: string;
  potencial4Tri: string;
  atividadeInovativa: string;
  tipoInovacao: string;
  grauInovacao: string;
  trlInicial: string;
  trlFinal: string;
  justificativaTrl: string;
  amplitudeInovacao: string;
  faseProjeto: string;
  tecnicoAbgiResponsavel: string;
  financeiroAbgiResponsavel: string;
  valorTotalDispendios: number;
  beneficioLiquido: number;
  agrupamento: string;
  adicionarTextoAgrupamento: string;
  subgrupoAgrupamento: string;
};

export type GainEstimateOrigin =
  | "comprovado_ou_contratado"
  | "estimado_com_premissas"
  | "sem_base";

export type ProjectCosts = {
  pesquisadores?: number;
  equipamentos?: number;
  insumos?: number;
  materiais?: number;
};

export type RiskCriticality = "baixa" | "media" | "alta";

export type ProjectRisk = {
  id: string;
  projetoId: string;
  titulo: string;
  descricao?: string;
  criticidade: RiskCriticality;
  status?: "aberto" | "mitigado" | "encerrado";
  criadoEm?: string;
};

export type Project = {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  area: string;
  responsavelTecnico: string;
  responsavelInstitucional: string;
  parceiros?: string;
  status: ProjectStatus;
  periodicidade?: "mensal" | "trimestral" | "semestral" | "anual";
  contaContabil: string;
  score: number;
  pdi: boolean;
  propriedadeIntelectual: boolean;
  prioridade: boolean;
  leiDoBem: LeiDoBemStatus;
  progresso: number;
  progressoPlanejado?: number;
  paybackMeses: number;
  custoTotal: number;
  ganhoMensal: number;
  origemEstimativaGanho?: GainEstimateOrigin;
  beneficiariosDiretos?: number;
  trl?: number;
  pesquisadoresAlocados?: number;
  pesquisadoresNecessarios?: number;
  custos?: ProjectCosts;
  atrasado: boolean;
  esg: { ambiental: number; social: number; governanca: number };
  metas: string[];
  fomentos: string[];
  dataInicio?: string;
  previsaoFim?: string;
  atualizadoEm: string;
  palavrasChave: string[];
  leiDoBemDados?: LeiDoBemProjectData;
};

export type Activity = {
  id: string;
  projetoId: string;
  nome: string;
  responsavel: string;
  inicio: string;
  fim: string;
  status: "planejada" | "em_andamento" | "concluida" | "atrasada";
};

export type EsgGoal = {
  id: string;
  titulo: string;
  descricao?: string;
  dimensao: "E" | "S" | "G";
  prazo: string;
  baseline?: number;
  alvo?: number;
  valorMeta?: number;
  progressoAtual?: number;
  linhaDeBase?: number;
  contribuicaoEsperadaProjeto?: number;
  indicadorDescritivo?: boolean;
  evidencias?: string[];
  progresso: number;
  projetosVinculados: string[];
  indicador: string;
};

export type CompanyGoalCategory = "Financeira" | "Operacional" | "Inovação";

export type CompanyGoalPriority = "alta" | "media" | "baixa";

export type CompanyGoalContributionType = "direta" | "indireta";

export type CompanyGoal = {
  id: string;
  titulo: string;
  descricao?: string;
  categoria: CompanyGoalCategory;
  prioridade?: CompanyGoalPriority;
  tipoContribuicao?: CompanyGoalContributionType;
  prazo: string;
  baseline?: number;
  alvo?: number;
  progresso: number;
  projetosVinculados: string[];
  indicador: string;
};

export type FundingDetails = {
  organizacoesApoiadas?: string;
  tipoApoio?: string;
  valorMinimoApoiado?: number | null;
  valorMaximoApoiado?: number | null;
  trlMin?: string;
  trlMax?: string;
  tipoPrazo?: string;
  dataLimite?: string;
  objetivo?: string;
  tecnologiasTendencia?: string[];
  paisesElegiveis?: string[];
  regioesElegiveis?: string[];
  fonteArquivo?: string;
};

export type Funding = {
  id: string;
  programa: string;
  observacoes?: string;
  tipo: "Público" | "Privado" | "Incentivo Fiscal";
  status: "Vigente" | "Em análise" | "Encerrado";
  valorAprovado: number;
  contrapartida?: number;
  inicioVigencia?: string;
  fimVigencia?: string;
  vigencia: string;
  projetoId: string;
  detalhes?: FundingDetails;
};

export type AnalysisCluster = {
  nome: string;
  projetoIds: string[];
  tone: "success" | "primary" | "info" | "warning";
};

export type LeiDoBemProjetoAnalise = {
  id: string;
  nome: string;
  categoria: string;
  classificacao: string;
  justificativa: string;
  confianca: number;
};

export type AgrupamentoGrupo = {
  nome: string;
  total_projetos: number;
  projetos: Array<{ id: string; nome: string }>;
};

export type EsgDistribuicaoDimensao = {
  total_projetos: number;
  percentual_projetos: number;
  percentual_investimento: number | null;
};

export type EsgProjetoAnalise = {
  id: string;
  nome: string;
  score: number;
  dimensao: string[];
  justificativa: string;
  meta_corporativa_vinculada: string | null;
  impacto_potencial: {
    descricao: string;
    score: number | null;
  };
  impacto_comprovado: {
    descricao: string;
    score: number | null;
    evidencias: string[];
  };
  indicadores_a_medir: Array<{
    indicador: string;
    unidade: string;
    meta_vinculada: string | null;
  }>;
};

export type CenarioValores = {
  beneficio_fiscal_estimado: number | null;
  score_esg: number | null;
  payback_consolidado_meses: number | null;
};

export type PerspectivaCenario = {
  horizonte_meses: number;
  como_esta: CenarioValores;
  com_recomendacao: CenarioValores;
  diferenca: CenarioValores;
};

export type AlavancagemParceiroSugerido = {
  nome: string | null;
  tipo: string;
  area_competencia: string;
  origem_sugestao: string;
  justificativa_aderencia: string;
  evidencias: string[];
};

export type AlavancagemFomentoCompativel = {
  fonte: string;
  modalidade: string;
  saldo_disponivel: number | null;
  vigencia_fim: string | null;
  status: string;
  criterios_atendidos: string[];
  criterios_pendentes: string[];
  exige_parceria_ict: boolean | null;
};

export type AlavancagemProjetoItem = {
  id: string;
  nome: string;
  trl: number | null;
  origem_trl: string;
  tema_identificado: string[];
  justificativa_necessidade_parceria: string;
  parceiros_sugeridos: AlavancagemParceiroSugerido[];
  fomentos_compativeis: AlavancagemFomentoCompativel[];
  potencial_alavancagem: string;
  ganho_esperado: string;
  trl_alvo_com_parceria: number | null;
  proximos_passos: string[];
  confianca: number;
};

export type AlavancagemParcerias = {
  titulo: string;
  criterio_trl: number;
  total_projetos_elegiveis: number;
  base_parceiros_disponivel: boolean;
  base_fomentos_disponivel: boolean;
  descricao: string;
  projetos: AlavancagemProjetoItem[];
};

export type PerspectivaPriorizacaoItem = {
  id: string;
  nome: string;
  posicao_atual: number | null;
  posicao_recomendada: number | null;
  fatores: {
    risco_execucao: string;
    potencial_fomento: string;
    alavancagem_parceria_fomento: string;
    aderencia_estrategica: string;
    impacto_esg: string;
    retorno_financeiro: string;
    viabilidade_tecnica: string;
  };
  justificativa: string;
};

export type CalendarioAcaoItem = {
  acao: string;
  projetos_relacionados: string[];
  prazo: string | null;
  tipo_marco: string;
  origem_prazo: string;
  criticidade: string;
};

export type AnalysisDashboard = {
  enquadramento_lei_do_bem: {
    titulo: string;
    total_projetos: number;
    beneficio_fiscal_estimado: number;
    moeda: string;
    descricao: string;
    projetos: LeiDoBemProjetoAnalise[];
  };
  agrupamento_projetos: {
    titulo: string;
    grupos: AgrupamentoGrupo[];
  };
  alavancagem_parcerias: AlavancagemParcerias;
  aderencia_esg: {
    titulo: string;
    escala: number;
    score_medio: number;
    distribuicao_dimensoes: {
      ambiental: EsgDistribuicaoDimensao;
      social: EsgDistribuicaoDimensao;
      governanca: EsgDistribuicaoDimensao;
    };
    equilibrio: {
      status: string;
      dimensao_predominante: string | null;
      dimensoes_sub_representadas: string[];
      recomendacao: string;
    };
    projetos_orfaos: Array<{
      id: string;
      nome: string;
      sugestao_reposicionamento: string;
    }>;
    aderencia_linhas_verdes: {
      perfil_aderencia: string;
      tipos_linha_compativeis: string[];
      criterios_atendidos: string[];
      criterios_pendentes: string[];
      observacao: string;
    };
    projetos: EsgProjetoAnalise[];
  };
  perspectiva_futura: {
    titulo: string;
    tipo: string;
    cenario: string;
    premissas: string[];
    recomendacao_principal: {
      texto: string;
      projetos_priorizados: string[];
      score_esg_atual: number | null;
      score_esg_projetado: number | null;
      horizonte_meses: number | null;
      payback_consolidado_meses: number | null;
    };
    cenarios: PerspectivaCenario[];
    priorizacao: PerspectivaPriorizacaoItem[];
    calendario_acao: CalendarioAcaoItem[];
    risco: {
      nivel: string;
      descricao: string;
      projetos_relacionados: string[];
    };
    oportunidade: {
      descricao: string;
      total_projetos: number;
      beneficio_estimado: number;
      moeda: string;
    };
  };
};

export type AnalysisMetadata = {
  data_analise: string;
  qualidade_dados: string;
  confianca_geral: number;
  limitacoes: string[];
};

export type PortfolioAnalysis = {
  id: string;
  data: string;
  tema: string;
  autor: string;
  fonte?: "gemini" | "copilot_studio" | "local";
  modelo?: string;
  resumoExecutivo?: string;
  beneficioFiscalEstimado: number;
  leiDoBemProjetoIds: string[];
  clusters: AnalysisCluster[];
  esgAtual: number;
  esgProjetado: number;
  paybackConsolidadoMeses: number;
  recomendacaoPrincipal: string;
  riscos: string[];
  oportunidades: string[];
  dashboard?: AnalysisDashboard;
  metadados?: AnalysisMetadata;
};

export type PortfolioDatabase = {
  projects: Project[];
  activities: Activity[];
  esgGoals: EsgGoal[];
  companyGoals: CompanyGoal[];
  fundings: Funding[];
  risks: ProjectRisk[];
  analyses: PortfolioAnalysis[];
  dismissedAlerts?: string[];
};

export type ProjectBundle = {
  project: Project;
  activities: Activity[];
  fundings: Funding[];
  goals: EsgGoal[];
  companyGoals: CompanyGoal[];
  risks: ProjectRisk[];
};

export const statusLabel: Record<ProjectStatus, string> = {
  proposto: "Proposto",
  em_avaliacao: "Em avaliação",
  priorizado: "Priorizado",
  aprovado: "Aprovado",
  suspenso: "Suspenso",
  encerrado: "Encerrado",
};

export const leiDoBemLabel: Record<LeiDoBemStatus, string> = {
  elegivel: "Elegível",
  parcial: "Parcial",
  nao: "Não elegível",
  avaliar: "A avaliar",
};

export const formatBRL = (v: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v);

export const PROJECT_SCORE_ESG_GOAL_POINTS = 20;
export const PROJECT_SCORE_COMPANY_GOAL_POINTS = 20;

export function computeProjectScore(input: {
  hasEsgGoal?: boolean;
  hasCompanyGoal?: boolean;
  pdi: boolean;
  propriedadeIntelectual: boolean;
  prioridade: boolean;
  leiDoBem: LeiDoBemStatus;
  paybackMeses: number;
}): number {
  let score = 0;
  if (input.hasEsgGoal) score += PROJECT_SCORE_ESG_GOAL_POINTS;
  if (input.hasCompanyGoal) score += PROJECT_SCORE_COMPANY_GOAL_POINTS;
  if (input.pdi) score += 15;
  if (input.propriedadeIntelectual) score += 13;
  if (input.prioridade) score += 12;
  if (input.leiDoBem === "elegivel") score += 12;
  else if (input.leiDoBem === "parcial") score += 6;
  else if (input.leiDoBem === "avaliar") score += 3;
  if (input.paybackMeses > 0 && input.paybackMeses <= 18) score += 8;
  else if (input.paybackMeses > 18 && input.paybackMeses <= 30) score += 4;
  return Math.max(10, Math.min(99, score));
}
