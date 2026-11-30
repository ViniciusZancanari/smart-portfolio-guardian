import type {
  Activity,
  CompanyGoal,
  CompanyGoalContributionType,
  CompanyGoalPriority,
  EsgGoal,
  Funding,
  Project,
  ProjectRisk,
} from "./types";

export const SCORING_FRAMEWORK_VERSION = "2.0.0";

export type ScoreRange = "baixo" | "medio" | "alto";
export type ScoreStatus = "calculado" | "dados insuficientes";

export type SubindicatorDetail = {
  chave: string;
  nome: string;
  nota: number | null;
  pesoOriginal: number;
  pesoAplicado: number;
  valorEntrada: unknown;
  ausente: boolean;
  motivoAusencia?: string;
};

export type CriterionScoreResult = {
  valor: number | null;
  status: ScoreStatus;
  faixa: ScoreRange | null;
  detalhamento: SubindicatorDetail[];
  ausentes: string[];
  versaoFramework: string;
};

export type ScoreCriterionKey =
  | "alinhamentoEstrategico"
  | "impactoEsg"
  | "viabilidadeEconomica"
  | "potencialFomento"
  | "execucaoERisco";

export type ProjectScoresResult = Record<ScoreCriterionKey, CriterionScoreResult>;

export type FundingMapProvider = {
  getOpenOpportunitiesCount: (projectId: string) => number | null;
};

export const defaultFundingMapStub: FundingMapProvider = {
  getOpenOpportunitiesCount: () => null,
};

export type ScoreCalculationContext = {
  project: Project;
  companyGoals?: CompanyGoal[];
  esgGoals?: EsgGoal[];
  activities?: Activity[];
  risks?: ProjectRisk[];
  fundings?: Funding[];
  fundingMapProvider?: FundingMapProvider;
  referenceDate?: Date;
};

export type PrioritizationThresholds = Partial<Record<ScoreCriterionKey, number>>;

export type PrioritizationFailure = {
  criterio: ScoreCriterionKey;
  nome: string;
  minimoExigido: number;
  valorAtual: number | null;
  motivo: "abaixo_do_minimo" | "dados_insuficientes";
};

export type PrioritizationEvaluation = {
  aptoParaAprovacao: boolean;
  criteriosAbaixoDoMinimo: PrioritizationFailure[];
  resumo: string;
};

type RawSubindicator = {
  chave: string;
  nome: string;
  pesoOriginal: number;
  nota: number | null;
  valorEntrada: unknown;
  motivoAusencia?: string;
};

export const CRITERION_LABELS: Record<ScoreCriterionKey, string> = {
  alinhamentoEstrategico: "Alinhamento estratégico",
  impactoEsg: "Impacto ESG",
  viabilidadeEconomica: "Viabilidade econômica",
  potencialFomento: "Potencial de fomento e incentivo",
  execucaoERisco: "Execução e risco",
};

const PRIORITY_WEIGHTS: Record<CompanyGoalPriority, number> = {
  alta: 1,
  media: 0.6,
  baixa: 0.3,
};

const CONTRIBUTION_WEIGHTS: Record<CompanyGoalContributionType, number> = {
  direta: 1,
  indireta: 0.5,
};

const IN_PROGRESS_STATUSES = new Set(["aprovado", "suspenso", "encerrado"]);

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function getScoreRange(valor: number | null): ScoreRange | null {
  if (valor == null || !Number.isFinite(valor)) return null;
  const clamped = clampScore(valor);
  if (clamped < 40) return "baixo";
  if (clamped < 70) return "medio";
  return "alto";
}

function aggregateSubindicators(items: RawSubindicator[]): CriterionScoreResult {
  const available = items.filter((item) => item.nota !== null && Number.isFinite(item.nota));
  const ausentes = items.filter((item) => item.nota === null || !Number.isFinite(item.nota)).map((i) => i.nome);
  const availableWeightSum = available.reduce((sum, item) => sum + item.pesoOriginal, 0);

  if (availableWeightSum < 60 || available.length === 0) {
    return {
      valor: null,
      status: "dados insuficientes",
      faixa: null,
      detalhamento: items.map((item) => ({
        chave: item.chave,
        nome: item.nome,
        nota: item.nota !== null && Number.isFinite(item.nota) ? round2(clampScore(item.nota)) : null,
        pesoOriginal: item.pesoOriginal,
        pesoAplicado: 0,
        valorEntrada: item.valorEntrada,
        ausente: item.nota === null || !Number.isFinite(item.nota),
        motivoAusencia: item.motivoAusencia,
      })),
      ausentes,
      versaoFramework: SCORING_FRAMEWORK_VERSION,
    };
  }

  let weightedSum = 0;
  const detalhamento: SubindicatorDetail[] = items.map((item) => {
    const isMissing = item.nota === null || !Number.isFinite(item.nota);
    if (isMissing) {
      return {
        chave: item.chave,
        nome: item.nome,
        nota: null,
        pesoOriginal: item.pesoOriginal,
        pesoAplicado: 0,
        valorEntrada: item.valorEntrada,
        ausente: true,
        motivoAusencia: item.motivoAusencia,
      };
    }

    const clampedNote = clampScore(item.nota as number);
    const appliedWeightPct = (item.pesoOriginal / availableWeightSum) * 100;
    weightedSum += (appliedWeightPct / 100) * clampedNote;

    return {
      chave: item.chave,
      nome: item.nome,
      nota: round2(clampedNote),
      pesoOriginal: item.pesoOriginal,
      pesoAplicado: round2(appliedWeightPct),
      valorEntrada: item.valorEntrada,
      ausente: false,
    };
  });

  const finalValue = round2(clampScore(weightedSum));
  return {
    valor: finalValue,
    status: "calculado",
    faixa: getScoreRange(finalValue),
    detalhamento,
    ausentes,
    versaoFramework: SCORING_FRAMEWORK_VERSION,
  };
}

/**
 * Critério 1 – Alinhamento estratégico
 */
export function calculateStrategicAlignmentScore(
  project: Project,
  companyGoals: CompanyGoal[] = [],
): CriterionScoreResult {
  const linkedGoals = companyGoals.filter((g) => g.projetosVinculados.includes(project.id));

  let contribNota: number | null = null;
  let contribMotivo: string | undefined;

  if (linkedGoals.length === 0) {
    contribNota = 0;
  } else {
    const validGoalValues = linkedGoals
      .map((g) => {
        if (!g.prioridade || !g.tipoContribuicao) return null;
        const pW = PRIORITY_WEIGHTS[g.prioridade];
        const tW = CONTRIBUTION_WEIGHTS[g.tipoContribuicao];
        if (pW == null || tW == null) return null;
        return pW * tW * 100;
      })
      .filter((v): v is number => v !== null);

    if (validGoalValues.length === 0) {
      contribNota = null;
      contribMotivo = "Metas corporativas vinculadas sem prioridade ou tipo de contribuição";
    } else {
      contribNota = clampScore(Math.max(...validGoalValues));
    }
  }

  const coverageNota = linkedGoals.length === 0 ? 0 : linkedGoals.length === 1 ? 60 : 100;
  const sponsorRaw = project.responsavelInstitucional?.trim() ?? "";
  const hasSponsor = sponsorRaw.length > 0 && sponsorRaw.toLowerCase() !== "não informado";
  const sponsorNota = hasSponsor ? 100 : 0;

  return aggregateSubindicators([
    {
      chave: "contribuicao_metas_corporativas",
      nome: "Contribuição para as metas corporativas",
      pesoOriginal: 60,
      nota: contribNota,
      valorEntrada: linkedGoals.map((g) => ({
        id: g.id,
        prioridade: g.prioridade ?? null,
        tipoContribuicao: g.tipoContribuicao ?? null,
      })),
      motivoAusencia: contribMotivo,
    },
    {
      chave: "cobertura_metas",
      nome: "Cobertura de metas",
      pesoOriginal: 20,
      nota: coverageNota,
      valorEntrada: linkedGoals.length,
    },
    {
      chave: "patrocinio_institucional",
      nome: "Patrocínio institucional",
      pesoOriginal: 20,
      nota: sponsorNota,
      valorEntrada: sponsorRaw || null,
    },
  ]);
}

function scoreSingleEsgGoal(
  goal: EsgGoal,
  dimension: "E" | "S" | "G",
  beneficiariosDiretos: number | undefined,
): CriterionScoreResult {
  const valorMeta = goal.valorMeta ?? goal.alvo ?? null;
  const progressoAtual = goal.progressoAtual ?? goal.progresso ?? null;
  const linhaDeBase = goal.linhaDeBase ?? goal.baseline ?? null;
  const contribuicao = goal.contribuicaoEsperadaProjeto ?? null;

  let contribNota: number | null = null;
  let contribMotivo: string | undefined;

  if (valorMeta !== null && progressoAtual !== null && Number.isFinite(valorMeta) && Number.isFinite(progressoAtual)) {
    const lacuna = valorMeta - progressoAtual;
    if (lacuna <= 0) {
      contribNota = 100;
    } else if (contribuicao !== null && Number.isFinite(contribuicao) && contribuicao >= 0) {
      contribNota = clampScore((contribuicao / lacuna) * 100);
    } else {
      contribNota = null;
      contribMotivo = `Meta ${goal.id} sem contribuição esperada do projeto`;
    }
  } else {
    contribNota = null;
    contribMotivo = `Meta ${goal.id} sem valor da meta ou progresso atual`;
  }

  let mensurabilidadeNota: number;
  if (goal.indicadorDescritivo) {
    mensurabilidadeNota = 0;
  } else if (linhaDeBase !== null && Number.isFinite(linhaDeBase) && valorMeta !== null && Number.isFinite(valorMeta)) {
    mensurabilidadeNota = 100;
  } else if (valorMeta !== null && Number.isFinite(valorMeta)) {
    mensurabilidadeNota = 50;
  } else {
    mensurabilidadeNota = 0;
  }

  const evidenciaNota = Array.isArray(goal.evidencias) && goal.evidencias.length > 0 ? 100 : 0;

  if (dimension === "S") {
    let alcanceNota: number | null = null;
    let alcanceMotivo: string | undefined;
    if (beneficiariosDiretos == null || !Number.isFinite(beneficiariosDiretos) || beneficiariosDiretos < 0) {
      alcanceNota = null;
      alcanceMotivo = "Beneficiários diretos não informados";
    } else if (beneficiariosDiretos <= 100) {
      alcanceNota = 30;
    } else if (beneficiariosDiretos <= 1000) {
      alcanceNota = 60;
    } else {
      alcanceNota = 100;
    }

    return aggregateSubindicators([
      {
        chave: "contribuicao_meta_social",
        nome: "Contribuição para as metas (S)",
        pesoOriginal: 40,
        nota: contribNota,
        valorEntrada: { valorMeta, progressoAtual, contribuicao },
        motivoAusencia: contribMotivo,
      },
      {
        chave: "mensurabilidade_social",
        nome: "Mensurabilidade (S)",
        pesoOriginal: 20,
        nota: mensurabilidadeNota,
        valorEntrada: { linhaDeBase, valorMeta, indicadorDescritivo: Boolean(goal.indicadorDescritivo) },
      },
      {
        chave: "evidencia_social",
        nome: "Evidência (S)",
        pesoOriginal: 15,
        nota: evidenciaNota,
        valorEntrada: goal.evidencias?.length ?? 0,
      },
      {
        chave: "alcance_social",
        nome: "Alcance (beneficiários diretos)",
        pesoOriginal: 25,
        nota: alcanceNota,
        valorEntrada: beneficiariosDiretos ?? null,
        motivoAusencia: alcanceMotivo,
      },
    ]);
  }

  return aggregateSubindicators([
    {
      chave: `contribuicao_meta_${dimension.toLowerCase()}`,
      nome: `Contribuição para as metas (${dimension})`,
      pesoOriginal: 50,
      nota: contribNota,
      valorEntrada: { valorMeta, progressoAtual, contribuicao },
      motivoAusencia: contribMotivo,
    },
    {
      chave: `mensurabilidade_${dimension.toLowerCase()}`,
      nome: `Mensurabilidade (${dimension})`,
      pesoOriginal: 30,
      nota: mensurabilidadeNota,
      valorEntrada: { linhaDeBase, valorMeta, indicadorDescritivo: Boolean(goal.indicadorDescritivo) },
    },
    {
      chave: `evidencia_${dimension.toLowerCase()}`,
      nome: `Evidência (${dimension})`,
      pesoOriginal: 20,
      nota: evidenciaNota,
      valorEntrada: goal.evidencias?.length ?? 0,
    },
  ]);
}

function scoreEsgDimension(
  dimension: "E" | "S" | "G",
  esgGoals: EsgGoal[],
  project: Project,
): { nota: number | null; valorEntrada: unknown; motivoAusencia?: string } {
  const dimGoals = esgGoals.filter(
    (g) => g.dimensao === dimension && g.projetosVinculados.includes(project.id),
  );

  // Sem meta vinculada à dimensão -> nota é 0 (não é dado ausente)
  if (dimGoals.length === 0) {
    return {
      nota: 0,
      valorEntrada: { metasVinculadas: 0 },
    };
  }

  const results = dimGoals.map((g) => scoreSingleEsgGoal(g, dimension, project.beneficiariosDiretos));
  const validResults = results.filter((r) => r.valor !== null);

  if (validResults.length === 0) {
    return {
      nota: null,
      valorEntrada: { metasVinculadas: dimGoals.map((g) => g.id) },
      motivoAusencia: `Dados insuficientes nas metas da dimensão ${dimension}`,
    };
  }

  const avg = validResults.reduce((sum, r) => sum + (r.valor as number), 0) / validResults.length;
  return {
    nota: clampScore(avg),
    valorEntrada: {
      metasVinculadas: dimGoals.map((g) => g.id),
      resultadosPorMeta: results.map((r, idx) => ({ id: dimGoals[idx].id, valor: r.valor, ausentes: r.ausentes })),
    },
  };
}

/**
 * Critério 2 – Impacto ESG (ESG = 0,50 * S + 0,25 * E + 0,25 * G)
 */
export function calculateEsgImpactScore(
  project: Project,
  esgGoals: EsgGoal[] = [],
): CriterionScoreResult {
  const social = scoreEsgDimension("S", esgGoals, project);
  const ambiental = scoreEsgDimension("E", esgGoals, project);
  const governanca = scoreEsgDimension("G", esgGoals, project);

  return aggregateSubindicators([
    {
      chave: "dimensao_social",
      nome: "Dimensão Social (S)",
      pesoOriginal: 50,
      nota: social.nota,
      valorEntrada: social.valorEntrada,
      motivoAusencia: social.motivoAusencia,
    },
    {
      chave: "dimensao_ambiental",
      nome: "Dimensão Ambiental (E)",
      pesoOriginal: 25,
      nota: ambiental.nota,
      valorEntrada: ambiental.valorEntrada,
      motivoAusencia: ambiental.motivoAusencia,
    },
    {
      chave: "dimensao_governanca",
      nome: "Dimensão Governança (G)",
      pesoOriginal: 25,
      nota: governanca.nota,
      valorEntrada: governanca.valorEntrada,
      motivoAusencia: governanca.motivoAusencia,
    },
  ]);
}

function getDirectCostsTotal(project: Project): number | null {
  const c = project.custos;
  if (!c) return null;
  const parts = [c.pesquisadores, c.equipamentos, c.insumos, c.materiais];
  if (parts.every((p) => p == null || !Number.isFinite(p))) {
    return null;
  }
  return parts.reduce<number>((sum, p) => sum + (p != null && Number.isFinite(p) && p > 0 ? p : 0), 0);
}

/**
 * Critério 3 – Viabilidade econômica
 */
export function calculateEconomicViabilityScore(project: Project): CriterionScoreResult {
  const custosDiretos = getDirectCostsTotal(project);
  const ganhoMensal = project.ganhoMensal;

  let paybackNota: number | null = null;
  let paybackMotivo: string | undefined;

  if (ganhoMensal == null || !Number.isFinite(ganhoMensal)) {
    paybackNota = null;
    paybackMotivo = "Ganho mensal não informado";
  } else if (ganhoMensal <= 0) {
    paybackNota = 0;
  } else if (custosDiretos === null) {
    paybackNota = null;
    paybackMotivo = "Custos diretos (pesquisadores, equipamentos, insumos, materiais) não informados";
  } else {
    const paybackMeses = custosDiretos / ganhoMensal;
    if (paybackMeses <= 12) {
      paybackNota = 100;
    } else if (paybackMeses >= 60) {
      paybackNota = 0;
    } else {
      paybackNota = clampScore((100 * (60 - paybackMeses)) / 48);
    }
  }

  let confiabilidadeNota: number | null = null;
  let confiabilidadeMotivo: string | undefined;
  switch (project.origemEstimativaGanho) {
    case "comprovado_ou_contratado":
      confiabilidadeNota = 100;
      break;
    case "estimado_com_premissas":
      confiabilidadeNota = 60;
      break;
    case "sem_base":
      confiabilidadeNota = 20;
      break;
    default:
      confiabilidadeNota = null;
      confiabilidadeMotivo = "Origem da estimativa de ganho não informada";
  }

  return aggregateSubindicators([
    {
      chave: "payback",
      nome: "Payback",
      pesoOriginal: 70,
      nota: paybackNota,
      valorEntrada: { custosDiretos, ganhoMensal: ganhoMensal ?? null },
      motivoAusencia: paybackMotivo,
    },
    {
      chave: "confiabilidade_ganho",
      nome: "Confiabilidade do ganho",
      pesoOriginal: 30,
      nota: confiabilidadeNota,
      valorEntrada: project.origemEstimativaGanho ?? null,
      motivoAusencia: confiabilidadeMotivo,
    },
  ]);
}

/**
 * Critério 4 – Potencial de fomento e incentivo
 */
export function calculateFundingPotentialScore(
  project: Project,
  fundings: Funding[] = [],
  fundingMapProvider: FundingMapProvider = defaultFundingMapStub,
): CriterionScoreResult {
  let leiDoBemNota: number | null = null;
  let leiDoBemMotivo: string | undefined;

  if (!project.pdi) {
    leiDoBemNota = 0;
  } else if (project.leiDoBem === "elegivel") {
    leiDoBemNota = 100;
  } else if (project.leiDoBem === "parcial") {
    leiDoBemNota = 50;
  } else if (project.leiDoBem === "nao") {
    leiDoBemNota = 0;
  } else {
    leiDoBemNota = null;
    leiDoBemMotivo = "Elegibilidade à Lei do Bem pendente de avaliação";
  }

  const custoTotal = project.custoTotal;
  const custos = project.custos;
  let dispendiosNota: number | null = null;
  let dispendiosMotivo: string | undefined;

  if (!Number.isFinite(custoTotal) || custoTotal <= 0) {
    dispendiosNota = null;
    dispendiosMotivo = "Custo total do projeto não informado ou igual a zero";
  } else if (!project.pdi) {
    dispendiosNota = 0;
  } else if (
    !custos ||
    [custos.pesquisadores, custos.equipamentos, custos.insumos].every(
      (v) => v == null || !Number.isFinite(v),
    )
  ) {
    dispendiosNota = null;
    dispendiosMotivo = "Dispêndios de P&D (pesquisadores, equipamentos, insumos) não informados";
  } else {
    const pdiCosts =
      (custos.pesquisadores && custos.pesquisadores > 0 ? custos.pesquisadores : 0) +
      (custos.equipamentos && custos.equipamentos > 0 ? custos.equipamentos : 0) +
      (custos.insumos && custos.insumos > 0 ? custos.insumos : 0);
    dispendiosNota = clampScore((pdiCosts / custoTotal) * 100);
  }

  let fomentoCaptadoNota: number | null = null;
  let fomentoCaptadoMotivo: string | undefined;
  const projectFundings = fundings.filter(
    (f) => f.projetoId === project.id && f.status !== "Em análise",
  );
  const valorCaptado = projectFundings.reduce(
    (sum, f) => sum + (Number.isFinite(f.valorAprovado) && f.valorAprovado > 0 ? f.valorAprovado : 0),
    0,
  );

  if (!Number.isFinite(custoTotal) || custoTotal <= 0) {
    fomentoCaptadoNota = null;
    fomentoCaptadoMotivo = "Custo total do projeto não informado ou igual a zero";
  } else {
    fomentoCaptadoNota = clampScore((valorCaptado / custoTotal) * 100);
  }

  const openOpportunities = fundingMapProvider.getOpenOpportunitiesCount(project.id);
  let oportunidadesNota: number | null = null;
  let oportunidadesMotivo: string | undefined;
  if (openOpportunities === null || !Number.isFinite(openOpportunities) || openOpportunities < 0) {
    oportunidadesNota = null;
    oportunidadesMotivo = "Integração com Funding Map não disponível (stub)";
  } else if (openOpportunities === 0) {
    oportunidadesNota = 0;
  } else if (openOpportunities === 1) {
    oportunidadesNota = 60;
  } else {
    oportunidadesNota = 100;
  }

  return aggregateSubindicators([
    {
      chave: "lei_do_bem",
      nome: "Lei do Bem",
      pesoOriginal: 40,
      nota: leiDoBemNota,
      valorEntrada: { pdi: project.pdi, leiDoBem: project.leiDoBem },
      motivoAusencia: leiDoBemMotivo,
    },
    {
      chave: "dispendios_elegiveis",
      nome: "Dispêndios elegíveis",
      pesoOriginal: 30,
      nota: dispendiosNota,
      valorEntrada: { custos: project.custos ?? null, custoTotal },
      motivoAusencia: dispendiosMotivo,
    },
    {
      chave: "fomento_captado",
      nome: "Fomento já captado",
      pesoOriginal: 15,
      nota: fomentoCaptadoNota,
      valorEntrada: { valorCaptado, custoTotal },
      motivoAusencia: fomentoCaptadoMotivo,
    },
    {
      chave: "oportunidades_abertas",
      nome: "Oportunidades abertas",
      pesoOriginal: 15,
      nota: oportunidadesNota,
      valorEntrada: openOpportunities,
      motivoAusencia: oportunidadesMotivo,
    },
  ]);
}

function scoreOpenRisks(risks: ProjectRisk[], projectId: string): { nota: number; highCount: number } {
  const highCount = risks.filter(
    (r) =>
      r.projetoId === projectId &&
      r.status !== "mitigado" &&
      r.status !== "encerrado" &&
      r.criticidade === "alta",
  ).length;

  const nota = highCount === 0 ? 100 : highCount === 1 ? 50 : 0;
  return { nota, highCount };
}

function computePlannedProgress(
  dataInicio: string | undefined,
  previsaoFim: string | undefined,
  referenceDate: Date,
): number | null {
  if (!dataInicio || !previsaoFim) return null;
  const start = new Date(dataInicio).getTime();
  const end = new Date(previsaoFim).getTime();
  const ref = referenceDate.getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  if (ref <= start) return null;
  const pct = ((ref - start) / (end - start)) * 100;
  return clampScore(pct);
}

function parseNumericTrl(value: string | undefined): number | null {
  if (!value) return null;
  const match = value.match(/\d+/);
  if (!match) return null;
  const num = Number.parseInt(match[0], 10);
  return num >= 1 && num <= 9 ? num : null;
}

/**
 * Critério 5 – Execução e risco
 */
export function calculateExecutionAndRiskScore(
  project: Project,
  activities: Activity[] = [],
  risks: ProjectRisk[] = [],
  referenceDate: Date = new Date(),
): CriterionScoreResult {
  const riskResult = scoreOpenRisks(risks, project.id);

  if (IN_PROGRESS_STATUSES.has(project.status)) {
    const progressoPlanejado =
      project.progressoPlanejado != null && Number.isFinite(project.progressoPlanejado)
        ? project.progressoPlanejado
        : computePlannedProgress(project.dataInicio, project.previsaoFim, referenceDate);

    let cronogramaNota: number | null = null;
    let cronogramaMotivo: string | undefined;

    if (
      project.progresso == null ||
      !Number.isFinite(project.progresso) ||
      progressoPlanejado == null ||
      !Number.isFinite(progressoPlanejado) ||
      progressoPlanejado <= 0
    ) {
      cronogramaNota = null;
      cronogramaMotivo = "Progresso planejado até a data não informado ou igual a zero";
    } else {
      cronogramaNota = clampScore((project.progresso / progressoPlanejado) * 100);
    }

    const projectActivities = activities.filter((a) => a.projetoId === project.id);
    let atividadesNota: number | null = null;
    let atividadesMotivo: string | undefined;

    if (projectActivities.length === 0) {
      atividadesNota = null;
      atividadesMotivo = "Nenhuma atividade cadastrada para o projeto";
    } else {
      const delayedCount = projectActivities.filter((a) => a.status === "atrasada").length;
      atividadesNota = clampScore((1 - delayedCount / projectActivities.length) * 100);
    }

    return aggregateSubindicators([
      {
        chave: "aderencia_cronograma",
        nome: "Aderência ao cronograma",
        pesoOriginal: 50,
        nota: cronogramaNota,
        valorEntrada: { progressoReal: project.progresso, progressoPlanejado },
        motivoAusencia: cronogramaMotivo,
      },
      {
        chave: "atividades_em_dia",
        nome: "Atividades em dia",
        pesoOriginal: 30,
        nota: atividadesNota,
        valorEntrada: {
          totalAtividades: projectActivities.length,
          atrasadas: projectActivities.filter((a) => a.status === "atrasada").length,
        },
        motivoAusencia: atividadesMotivo,
      },
      {
        chave: "riscos_abertos",
        nome: "Riscos abertos",
        pesoOriginal: 20,
        nota: riskResult.nota,
        valorEntrada: { riscosAltos: riskResult.highCount },
      },
    ]);
  }

  // Projetos propostos / em avaliação / priorizados
  const trl =
    project.trl ??
    parseNumericTrl(project.leiDoBemDados?.trlFinal) ??
    parseNumericTrl(project.leiDoBemDados?.trlInicial);

  let trlNota: number | null = null;
  let trlMotivo: string | undefined;
  if (trl == null || !Number.isFinite(trl) || trl < 1 || trl > 9) {
    trlNota = null;
    trlMotivo = "TRL (1 a 9) não informado";
  } else {
    trlNota = clampScore((trl / 9) * 100);
  }

  let equipeNota: number | null = null;
  let equipeMotivo: string | undefined;
  const alocados = project.pesquisadoresAlocados;
  const necessarios = project.pesquisadoresNecessarios;
  if (
    alocados == null ||
    !Number.isFinite(alocados) ||
    alocados < 0 ||
    necessarios == null ||
    !Number.isFinite(necessarios) ||
    necessarios <= 0
  ) {
    equipeNota = null;
    equipeMotivo = "Pesquisadores alocados ou necessários não informados";
  } else {
    equipeNota = clampScore((alocados / necessarios) * 100);
  }

  return aggregateSubindicators([
    {
      chave: "maturidade_tecnica",
      nome: "Maturidade técnica (TRL)",
      pesoOriginal: 40,
      nota: trlNota,
      valorEntrada: trl ?? null,
      motivoAusencia: trlMotivo,
    },
    {
      chave: "capacidade_equipe",
      nome: "Capacidade da equipe",
      pesoOriginal: 30,
      nota: equipeNota,
      valorEntrada: { pesquisadoresAlocados: alocados ?? null, pesquisadoresNecessarios: necessarios ?? null },
      motivoAusencia: equipeMotivo,
    },
    {
      chave: "riscos_identificados",
      nome: "Riscos identificados",
      pesoOriginal: 30,
      nota: riskResult.nota,
      valorEntrada: { riscosAltos: riskResult.highCount },
    },
  ]);
}

/**
 * Calcula todos os 5 scores independentes do projeto sem unificá-los.
 */
export function calculateProjectScores(ctx: ScoreCalculationContext): ProjectScoresResult {
  return {
    alinhamentoEstrategico: calculateStrategicAlignmentScore(ctx.project, ctx.companyGoals),
    impactoEsg: calculateEsgImpactScore(ctx.project, ctx.esgGoals),
    viabilidadeEconomica: calculateEconomicViabilityScore(ctx.project),
    potencialFomento: calculateFundingPotentialScore(
      ctx.project,
      ctx.fundings,
      ctx.fundingMapProvider,
    ),
    execucaoERisco: calculateExecutionAndRiskScore(
      ctx.project,
      ctx.activities,
      ctx.risks,
      ctx.referenceDate,
    ),
  };
}

export const DEFAULT_PRIORITIZATION_THRESHOLDS: PrioritizationThresholds = {
  impactoEsg: 40,
  viabilidadeEconomica: 40,
};

/**
 * Verifica notas mínimas configuráveis por critério sem unificar os scores.
 */
export function evaluatePrioritization(
  scores: ProjectScoresResult,
  minimos: PrioritizationThresholds = DEFAULT_PRIORITIZATION_THRESHOLDS,
): PrioritizationEvaluation {
  const criteriosAbaixoDoMinimo: PrioritizationFailure[] = [];

  for (const [key, threshold] of Object.entries(minimos) as Array<[ScoreCriterionKey, number | undefined]>) {
    if (threshold == null || !Number.isFinite(threshold)) continue;
    const score = scores[key];
    if (score.valor === null) {
      criteriosAbaixoDoMinimo.push({
        criterio: key,
        nome: CRITERION_LABELS[key],
        minimoExigido: threshold,
        valorAtual: null,
        motivo: "dados_insuficientes",
      });
    } else if (score.valor < threshold) {
      criteriosAbaixoDoMinimo.push({
        criterio: key,
        nome: CRITERION_LABELS[key],
        minimoExigido: threshold,
        valorAtual: score.valor,
        motivo: "abaixo_do_minimo",
      });
    }
  }

  const aptoParaAprovacao = criteriosAbaixoDoMinimo.length === 0;
  const resumo = aptoParaAprovacao
    ? "Projeto atende a todas as notas mínimas configuradas e pode seguir para aprovação."
    : `Bloqueado para aprovação: ${criteriosAbaixoDoMinimo
        .map((c) =>
          c.motivo === "dados_insuficientes"
            ? `${c.nome} (dados insuficientes, mínimo ${c.minimoExigido})`
            : `${c.nome} (${c.valorAtual} < ${c.minimoExigido})`,
        )
        .join("; ")}.`;

  return {
    aptoParaAprovacao,
    criteriosAbaixoDoMinimo,
    resumo,
  };
}
