import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  computeProjectScore,
  type Activity,
  type AnalysisCluster,
  type CompanyGoal,
  type EsgGoal,
  type Funding,
  type FundingDetails,
  type LeiDoBemProjectData,
  type LeiDoBemStatus,
  type PortfolioAnalysis,
  type PortfolioDatabase,
  type Project,
  type ProjectBundle,
  type ProjectStatus,
} from "./types";

const DB_DIR = path.resolve(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "db.json");

const EMPTY_DB: PortfolioDatabase = {
  projects: [],
  activities: [],
  esgGoals: [],
  companyGoals: [],
  fundings: [],
  risks: [],
  analyses: [],
  dismissedAlerts: [],
};

let writeQueue: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next;
}

async function ensureDbFile(): Promise<PortfolioDatabase> {
  let raw: string;
  try {
    raw = await readFile(DB_PATH, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
      const empty = structuredClone(EMPTY_DB);
      await mkdir(DB_DIR, { recursive: true });
      await writeFile(DB_PATH, JSON.stringify(empty, null, 2), "utf-8");
      return empty;
    }
    throw error;
  }

  if (!raw.trim()) {
    const empty = structuredClone(EMPTY_DB);
    await writeFile(DB_PATH, JSON.stringify(empty, null, 2), "utf-8");
    return empty;
  }

  const parsed = JSON.parse(raw) as Partial<PortfolioDatabase>;
  return {
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    esgGoals: Array.isArray(parsed.esgGoals) ? parsed.esgGoals : [],
    companyGoals: Array.isArray(parsed.companyGoals) ? parsed.companyGoals : [],
    fundings: Array.isArray(parsed.fundings) ? parsed.fundings : [],
    risks: Array.isArray(parsed.risks) ? parsed.risks : [],
    analyses: Array.isArray(parsed.analyses) ? parsed.analyses : [],
    dismissedAlerts: Array.isArray(parsed.dismissedAlerts) ? parsed.dismissedAlerts : [],
  };
}

export async function readDatabase(): Promise<PortfolioDatabase> {
  return ensureDbFile();
}

async function saveDatabase(db: PortfolioDatabase): Promise<void> {
  await mkdir(DB_DIR, { recursive: true });
  await writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function nextSequenceId(existingIds: string[], prefix: string, pad = 3): string {
  let max = 0;
  for (const id of existingIds) {
    const match = id.match(/\d+$/);
    if (match) {
      const n = Number.parseInt(match[0], 10);
      if (n > max) max = n;
    }
  }
  return `${prefix}${String(max + 1).padStart(pad, "0")}`;
}

function computeScoreForProject(
  project: Pick<
    Project,
    "id" | "pdi" | "propriedadeIntelectual" | "prioridade" | "leiDoBem" | "paybackMeses"
  >,
  db: Pick<PortfolioDatabase, "esgGoals" | "companyGoals">,
): number {
  return computeProjectScore({
    hasEsgGoal: db.esgGoals.some((g) => g.projetosVinculados.includes(project.id)),
    hasCompanyGoal: db.companyGoals.some((g) => g.projetosVinculados.includes(project.id)),
    pdi: project.pdi,
    propriedadeIntelectual: project.propriedadeIntelectual,
    prioridade: project.prioridade,
    leiDoBem: project.leiDoBem,
    paybackMeses: project.paybackMeses,
  });
}

function recalculateAllProjectScores(db: PortfolioDatabase): void {
  for (const project of db.projects) {
    project.score = computeScoreForProject(project, db);
  }
}

// --- Projects ---

export async function listProjects(): Promise<Project[]> {
  const db = await readDatabase();
  return db.projects;
}

export async function getProjectBundle(projectId: string): Promise<ProjectBundle | null> {
  const db = await readDatabase();
  const project = db.projects.find((p) => p.id === projectId) ?? null;
  if (!project) return null;
  return {
    project,
    activities: db.activities.filter((a) => a.projetoId === projectId),
    fundings: db.fundings.filter((f) => f.projetoId === projectId),
    goals: db.esgGoals.filter((g) => g.projetosVinculados.includes(projectId)),
    companyGoals: db.companyGoals.filter((g) => g.projetosVinculados.includes(projectId)),
    risks: (db.risks ?? []).filter((r) => r.projetoId === projectId),
  };
}

export type CreateProjectInput = {
  codigo: string;
  nome: string;
  descricao: string;
  area: string;
  contaContabil: string;
  status: Project["status"];
  periodicidade?: Project["periodicidade"];
  pdi: boolean;
  leiDoBem: Project["leiDoBem"];
  propriedadeIntelectual: boolean;
  prioridade: boolean;
  palavrasChave: string[];
  responsavelTecnico: string;
  responsavelInstitucional: string;
  parceiros?: string;
  dataInicio: string;
  previsaoFim?: string;
  custoTotal?: number;
  ganhoMensal?: number;
  paybackMeses?: number;
  esg?: { ambiental: number; social: number; governanca: number };
};

export async function createProject(input: CreateProjectInput): Promise<Project> {
  return withLock(async () => {
    const db = await readDatabase();
    const id = nextSequenceId(
      db.projects.map((p) => p.id),
      "PRJ-",
      3,
    );
    const esg = input.esg ?? { ambiental: 70, social: 60, governanca: 65 };
    const custoTotal = input.custoTotal ?? 500000;
    const ganhoMensal = input.ganhoMensal ?? 25000;
    const paybackMeses =
      input.paybackMeses ??
      (ganhoMensal > 0 ? Math.max(1, Math.round(custoTotal / ganhoMensal)) : 24);

    const project: Project = {
      id,
      codigo: input.codigo,
      nome: input.nome,
      descricao: input.descricao,
      area: input.area,
      responsavelTecnico: input.responsavelTecnico,
      responsavelInstitucional: input.responsavelInstitucional,
      parceiros: input.parceiros ?? "",
      status: input.status,
      periodicidade: input.periodicidade ?? "mensal",
      contaContabil: input.contaContabil || "3.1.02.000",
      score: computeProjectScore({
        hasEsgGoal: false,
        hasCompanyGoal: false,
        pdi: input.pdi,
        propriedadeIntelectual: input.propriedadeIntelectual,
        prioridade: input.prioridade,
        leiDoBem: input.leiDoBem,
        paybackMeses,
      }),
      pdi: input.pdi,
      propriedadeIntelectual: input.propriedadeIntelectual,
      prioridade: input.prioridade,
      leiDoBem: input.leiDoBem,
      progresso: 0,
      paybackMeses,
      custoTotal,
      ganhoMensal,
      atrasado: false,
      esg,
      metas: [],
      fomentos: [],
      dataInicio: input.dataInicio,
      previsaoFim: input.previsaoFim ?? "",
      atualizadoEm: todayISO(),
      palavrasChave: input.palavrasChave,
    };

    db.projects.unshift(project);
    await saveDatabase(db);
    return project;
  });
}

export type UpdateProjectInput = {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  area: string;
  contaContabil: string;
  status: Project["status"];
  pdi: boolean;
  leiDoBem: Project["leiDoBem"];
  propriedadeIntelectual: boolean;
  prioridade: boolean;
  palavrasChave: string[];
  responsavelTecnico: string;
  responsavelInstitucional: string;
  parceiros?: string;
  progresso: number;
  paybackMeses: number;
  custoTotal: number;
  ganhoMensal: number;
  esg?: { ambiental: number; social: number; governanca: number };
};

export async function updateProject(input: UpdateProjectInput): Promise<Project> {
  return withLock(async () => {
    const db = await readDatabase();
    const index = db.projects.findIndex((p) => p.id === input.id);
    if (index === -1) {
      throw new Error(`Projeto ${input.id} não encontrado`);
    }
    const current = db.projects[index];
    const esg = input.esg ?? current.esg;
    const updated: Project = {
      ...current,
      codigo: input.codigo,
      nome: input.nome,
      descricao: input.descricao,
      area: input.area,
      contaContabil: input.contaContabil,
      status: input.status,
      pdi: input.pdi,
      leiDoBem: input.leiDoBem,
      propriedadeIntelectual: input.propriedadeIntelectual,
      prioridade: input.prioridade,
      palavrasChave: input.palavrasChave,
      responsavelTecnico: input.responsavelTecnico,
      responsavelInstitucional: input.responsavelInstitucional,
      parceiros: input.parceiros ?? current.parceiros,
      progresso: input.progresso,
      paybackMeses: input.paybackMeses,
      custoTotal: input.custoTotal,
      ganhoMensal: input.ganhoMensal,
      esg,
      score: computeScoreForProject(
        {
          id: current.id,
          pdi: input.pdi,
          propriedadeIntelectual: input.propriedadeIntelectual,
          prioridade: input.prioridade,
          leiDoBem: input.leiDoBem,
          paybackMeses: input.paybackMeses,
        },
        db,
      ),
      atualizadoEm: todayISO(),
    };
    db.projects[index] = updated;
    await saveDatabase(db);
    return updated;
  });
}

export type ImportProjectRowInput = {
  nome: string;
  codigo: string;
  area: string;
  responsavelTecnico: string;
  parceiros: string;
  dataInicio: string;
  previsaoFim: string;
  palavrasChave: string[];
  leiDoBemDados: LeiDoBemProjectData;
};

function inferLeiDoBemStatus(potencial: string): LeiDoBemStatus {
  const norm = potencial
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (!norm) return "avaliar";
  if (norm.includes("nao") || norm.includes("sem potencial") || norm.includes("inapto")) {
    return "nao";
  }
  if (norm.includes("baixo") || norm.includes("parcial")) return "parcial";
  if (norm.includes("alto") || norm.includes("medio") || norm.includes("elegivel") || norm.includes("sim")) {
    return "elegivel";
  }
  return "avaliar";
}

function inferProjectStatus(fase: string): ProjectStatus {
  const norm = fase
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (norm.includes("encerrad") || norm.includes("concluid") || norm.includes("finaliz")) {
    return "encerrado";
  }
  if (norm.includes("suspens") || norm.includes("cancelad")) return "suspenso";
  if (norm.includes("aprovad") || norm.includes("andamento") || norm.includes("execuc")) {
    return "aprovado";
  }
  if (norm.includes("prioriz")) return "priorizado";
  if (norm.includes("avaliac") || norm.includes("analise")) return "em_avaliacao";
  return "proposto";
}

export async function importProjects(
  rows: ImportProjectRowInput[],
): Promise<{ createdCount: number; updatedCount: number; projects: Project[] }> {
  return withLock(async () => {
    const db = await readDatabase();
    let createdCount = 0;
    let updatedCount = 0;
    const affected: Project[] = [];

    for (const row of rows) {
      const ld = row.leiDoBemDados;
      const existingIndex = ld.idPlanilha
        ? db.projects.findIndex(
            (p) => p.id === ld.idPlanilha || p.leiDoBemDados?.idPlanilha === ld.idPlanilha,
          )
        : -1;

      const custoTotal = ld.valorTotalDispendios || 0;
      const ganhoMensal =
        ld.beneficioLiquido > 0 ? Math.round(ld.beneficioLiquido / 12) : 0;
      const paybackMeses =
        custoTotal > 0 && ganhoMensal > 0
          ? Math.max(1, Math.round(custoTotal / ganhoMensal))
          : 24;
      const descricao =
        ld.oQueE || ld.detalhesTecnicos || ld.desafioPrincipal || ld.solucaoProposta || row.nome;
      const responsavelInstitucional =
        ld.responsavelFinanceiro ||
        ld.tecnicoAbgiResponsavel ||
        ld.empresaBeneficiaria ||
        "Não informado";
      const leiDoBem = inferLeiDoBemStatus(ld.potencial || ld.potencial1Tri);
      const status = inferProjectStatus(ld.faseProjeto);
      const pdi = true;
      const esg =
        existingIndex >= 0
          ? db.projects[existingIndex].esg
          : { ambiental: 70, social: 65, governanca: 75 };

      if (existingIndex >= 0) {
        const current = db.projects[existingIndex];
        const updated: Project = {
          ...current,
          codigo: row.codigo,
          nome: row.nome,
          descricao,
          area: row.area || "Geral",
          responsavelTecnico: row.responsavelTecnico,
          responsavelInstitucional,
          parceiros: row.parceiros,
          status: ld.faseProjeto ? status : current.status,
          pdi,
          leiDoBem,
          custoTotal: custoTotal || current.custoTotal,
          ganhoMensal: ganhoMensal || current.ganhoMensal,
          paybackMeses,
          dataInicio: row.dataInicio || current.dataInicio,
          previsaoFim: row.previsaoFim || current.previsaoFim,
          palavrasChave:
            row.palavrasChave.length > 0 ? row.palavrasChave : current.palavrasChave,
          score: computeScoreForProject(
            {
              id: current.id,
              pdi,
              propriedadeIntelectual: current.propriedadeIntelectual,
              prioridade: current.prioridade,
              leiDoBem,
              paybackMeses,
            },
            db,
          ),
          atualizadoEm: todayISO(),
          leiDoBemDados: ld,
        };
        db.projects[existingIndex] = updated;
        affected.push(updated);
        updatedCount += 1;
      } else {
        const id = nextSequenceId(
          db.projects.map((p) => p.id),
          "PRJ-",
          3,
        );
        const created: Project = {
          id,
          codigo: row.codigo,
          nome: row.nome,
          descricao,
          area: row.area || "Geral",
          responsavelTecnico: row.responsavelTecnico,
          responsavelInstitucional,
          parceiros: row.parceiros,
          status,
          periodicidade: "mensal",
          contaContabil: "3.1.02.000",
          score: computeProjectScore({
            hasEsgGoal: false,
            hasCompanyGoal: false,
            pdi,
            propriedadeIntelectual: false,
            prioridade: false,
            leiDoBem,
            paybackMeses,
          }),
          pdi,
          propriedadeIntelectual: false,
          prioridade: false,
          leiDoBem,
          progresso: 0,
          paybackMeses,
          custoTotal,
          ganhoMensal,
          atrasado: false,
          esg,
          metas: [],
          fomentos: ld.agrupamento ? [`Agrupamento ${ld.agrupamento}`] : [],
          dataInicio: row.dataInicio,
          previsaoFim: row.previsaoFim,
          atualizadoEm: todayISO(),
          palavrasChave: row.palavrasChave,
          leiDoBemDados: ld,
        };
        db.projects.unshift(created);
        affected.push(created);
        createdCount += 1;
      }
    }

    await saveDatabase(db);
    return { createdCount, updatedCount, projects: affected };
  });
}

export async function archiveProject(id: string): Promise<Project> {
  return withLock(async () => {
    const db = await readDatabase();
    const index = db.projects.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new Error(`Projeto ${id} não encontrado`);
    }
    db.projects[index] = {
      ...db.projects[index],
      status: "encerrado",
      atualizadoEm: todayISO(),
    };
    await saveDatabase(db);
    return db.projects[index];
  });
}

// --- Activities ---

export type SaveActivityInput = {
  id?: string;
  projetoId: string;
  nome: string;
  responsavel: string;
  inicio: string;
  fim: string;
  status: Activity["status"];
};

export async function saveActivity(input: SaveActivityInput): Promise<Activity> {
  return withLock(async () => {
    const db = await readDatabase();
    if (input.id) {
      const index = db.activities.findIndex((a) => a.id === input.id);
      if (index === -1) {
        throw new Error(`Atividade ${input.id} não encontrada`);
      }
      const updated: Activity = {
        ...db.activities[index],
        nome: input.nome,
        responsavel: input.responsavel,
        inicio: input.inicio,
        fim: input.fim,
        status: input.status,
      };
      db.activities[index] = updated;
      await syncProjectDelayedFlag(db, input.projetoId);
      await saveDatabase(db);
      return updated;
    }

    const created: Activity = {
      id: nextSequenceId(
        db.activities.map((a) => a.id),
        "A",
        1,
      ),
      projetoId: input.projetoId,
      nome: input.nome,
      responsavel: input.responsavel,
      inicio: input.inicio,
      fim: input.fim,
      status: input.status,
    };
    db.activities.push(created);
    await syncProjectDelayedFlag(db, input.projetoId);
    await saveDatabase(db);
    return created;
  });
}

export async function deleteActivity(id: string): Promise<void> {
  return withLock(async () => {
    const db = await readDatabase();
    const target = db.activities.find((a) => a.id === id);
    db.activities = db.activities.filter((a) => a.id !== id);
    if (target) {
      await syncProjectDelayedFlag(db, target.projetoId);
    }
    await saveDatabase(db);
  });
}

async function syncProjectDelayedFlag(db: PortfolioDatabase, projetoId: string) {
  const projectIndex = db.projects.findIndex((p) => p.id === projetoId);
  if (projectIndex === -1) return;
  const projectActivities = db.activities.filter((a) => a.projetoId === projetoId);
  if (projectActivities.length > 0) {
    const hasLate = projectActivities.some((a) => a.status === "atrasada");
    const completed = projectActivities.filter((a) => a.status === "concluida").length;
    db.projects[projectIndex] = {
      ...db.projects[projectIndex],
      atrasado: hasLate,
      progresso: Math.max(
        db.projects[projectIndex].progresso,
        Math.round((completed / projectActivities.length) * 100),
      ),
      atualizadoEm: todayISO(),
    };
  }
}

// --- Shared goal persistence helper ---

type BaseGoal = {
  id: string;
  titulo: string;
  descricao?: string;
  prazo: string;
  baseline?: number;
  alvo?: number;
  progresso: number;
  projetosVinculados: string[];
  indicador: string;
};

async function createGoalInCollection<T extends BaseGoal>(
  key: "esgGoals" | "companyGoals",
  prefix: string,
  extra: Omit<T, keyof BaseGoal>,
  base: Omit<BaseGoal, "id">,
): Promise<T> {
  return withLock(async () => {
    const db = await readDatabase();
    const list = db[key] as unknown as T[];
    const id = nextSequenceId(
      list.map((g) => g.id),
      prefix,
      1,
    );
    const goal = {
      ...base,
      ...extra,
      id,
      descricao: base.descricao ?? "",
      baseline: base.baseline ?? 0,
      progresso: Math.max(0, Math.min(100, base.progresso)),
    } as T;
    list.push(goal);
    recalculateAllProjectScores(db);
    await saveDatabase(db);
    return goal;
  });
}

async function updateGoalInCollection<T extends BaseGoal>(
  key: "esgGoals" | "companyGoals",
  id: string,
  patch: Partial<T>,
): Promise<T> {
  return withLock(async () => {
    const db = await readDatabase();
    const list = db[key] as unknown as T[];
    const index = list.findIndex((g) => g.id === id);
    if (index === -1) throw new Error(`Meta ${id} não encontrada`);
    const nextProgresso =
      typeof patch.progresso === "number"
        ? Math.max(0, Math.min(100, patch.progresso))
        : list[index].progresso;
    list[index] = {
      ...list[index],
      ...patch,
      progresso: nextProgresso,
    };
    recalculateAllProjectScores(db);
    await saveDatabase(db);
    return list[index];
  });
}

async function deleteGoalInCollection(key: "esgGoals" | "companyGoals", id: string): Promise<void> {
  return withLock(async () => {
    const db = await readDatabase();
    if (key === "esgGoals") {
      db.esgGoals = db.esgGoals.filter((g) => g.id !== id);
    } else {
      db.companyGoals = db.companyGoals.filter((g) => g.id !== id);
    }
    recalculateAllProjectScores(db);
    await saveDatabase(db);
  });
}

// --- ESG Goals ---

export type CreateGoalInput = {
  titulo: string;
  descricao?: string;
  dimensao: EsgGoal["dimensao"];
  indicador: string;
  baseline?: number;
  alvo: number;
  prazo: string;
  progresso?: number;
  projetosVinculados: string[];
};

export async function createGoal(input: CreateGoalInput): Promise<EsgGoal> {
  return createGoalInCollection<EsgGoal>(
    "esgGoals",
    "M",
    { dimensao: input.dimensao },
    {
      titulo: input.titulo,
      descricao: input.descricao,
      indicador: input.indicador,
      baseline: input.baseline,
      alvo: input.alvo,
      prazo: input.prazo,
      progresso: input.progresso ?? 0,
      projetosVinculados: input.projetosVinculados,
    },
  );
}

export type UpdateGoalInput = {
  id: string;
  titulo: string;
  dimensao: EsgGoal["dimensao"];
  indicador: string;
  prazo: string;
  progresso: number;
  projetosVinculados: string[];
};

export async function updateGoal(input: UpdateGoalInput): Promise<EsgGoal> {
  return updateGoalInCollection<EsgGoal>("esgGoals", input.id, {
    titulo: input.titulo,
    dimensao: input.dimensao,
    indicador: input.indicador,
    prazo: input.prazo,
    progresso: input.progresso,
    projetosVinculados: input.projetosVinculados,
  });
}

export async function deleteGoal(id: string): Promise<void> {
  return deleteGoalInCollection("esgGoals", id);
}

// --- Company Goals ---

export type CreateCompanyGoalInput = {
  titulo: string;
  descricao?: string;
  categoria: CompanyGoal["categoria"];
  indicador: string;
  baseline?: number;
  alvo: number;
  prazo: string;
  progresso?: number;
  projetosVinculados: string[];
};

export async function createCompanyGoal(input: CreateCompanyGoalInput): Promise<CompanyGoal> {
  return createGoalInCollection<CompanyGoal>(
    "companyGoals",
    "C",
    { categoria: input.categoria },
    {
      titulo: input.titulo,
      descricao: input.descricao,
      indicador: input.indicador,
      baseline: input.baseline,
      alvo: input.alvo,
      prazo: input.prazo,
      progresso: input.progresso ?? 0,
      projetosVinculados: input.projetosVinculados,
    },
  );
}

export type UpdateCompanyGoalInput = {
  id: string;
  titulo: string;
  categoria: CompanyGoal["categoria"];
  indicador: string;
  prazo: string;
  progresso: number;
  projetosVinculados: string[];
};

export async function updateCompanyGoal(input: UpdateCompanyGoalInput): Promise<CompanyGoal> {
  return updateGoalInCollection<CompanyGoal>("companyGoals", input.id, {
    titulo: input.titulo,
    categoria: input.categoria,
    indicador: input.indicador,
    prazo: input.prazo,
    progresso: input.progresso,
    projetosVinculados: input.projetosVinculados,
  });
}

export async function deleteCompanyGoal(id: string): Promise<void> {
  return deleteGoalInCollection("companyGoals", id);
}

// --- Fundings ---

export type CreateFundingInput = {
  programa: string;
  observacoes?: string;
  tipo: Funding["tipo"];
  status: Funding["status"];
  projetoId: string;
  valorAprovado: number;
  contrapartida?: number;
  inicioVigencia: string;
  fimVigencia?: string;
  detalhes?: FundingDetails;
};

function formatVigencia(inicio: string, fim?: string): string {
  const startYM = inicio ? inicio.slice(0, 7) : "";
  const endYM = fim ? fim.slice(0, 7) : "";
  if (startYM && endYM) return `${startYM} → ${endYM}`;
  return startYM || endYM || String(new Date().getFullYear());
}

export async function createFunding(input: CreateFundingInput): Promise<Funding> {
  return withLock(async () => {
    const db = await readDatabase();
    const id = nextSequenceId(
      db.fundings.map((f) => f.id),
      "F",
      1,
    );
    const funding: Funding = {
      id,
      programa: input.programa,
      observacoes: input.observacoes ?? "",
      tipo: input.tipo,
      status: input.status,
      projetoId: input.projetoId,
      valorAprovado: input.valorAprovado,
      contrapartida: input.contrapartida ?? 0,
      inicioVigencia: input.inicioVigencia,
      fimVigencia: input.fimVigencia ?? "",
      vigencia: formatVigencia(input.inicioVigencia, input.fimVigencia),
      ...(input.detalhes ? { detalhes: input.detalhes } : {}),
    };
    db.fundings.push(funding);
    await saveDatabase(db);
    return funding;
  });
}

export type UpdateFundingInput = {
  id: string;
  programa: string;
  tipo: Funding["tipo"];
  status: Funding["status"];
  projetoId: string;
  valorAprovado: number;
  contrapartida?: number;
  vigencia: string;
};

export async function updateFunding(input: UpdateFundingInput): Promise<Funding> {
  return withLock(async () => {
    const db = await readDatabase();
    const index = db.fundings.findIndex((f) => f.id === input.id);
    if (index === -1) throw new Error(`Financiamento ${input.id} não encontrado`);
    db.fundings[index] = {
      ...db.fundings[index],
      programa: input.programa,
      tipo: input.tipo,
      status: input.status,
      projetoId: input.projetoId,
      valorAprovado: input.valorAprovado,
      contrapartida: input.contrapartida ?? db.fundings[index].contrapartida ?? 0,
      vigencia: input.vigencia,
    };
    await saveDatabase(db);
    return db.fundings[index];
  });
}

export async function deleteFunding(id: string): Promise<void> {
  return withLock(async () => {
    const db = await readDatabase();
    db.fundings = db.fundings.filter((f) => f.id !== id);
    await saveDatabase(db);
  });
}

// --- Alerts ---

export async function dismissAlert(alertId: string): Promise<string[]> {
  return withLock(async () => {
    const db = await readDatabase();
    const list = new Set(db.dismissedAlerts ?? []);
    list.add(alertId);
    db.dismissedAlerts = Array.from(list);
    await saveDatabase(db);
    return db.dismissedAlerts;
  });
}

// --- Analyses ---

export async function generateAnalysis(autor = "Vinicius"): Promise<PortfolioAnalysis> {
  const db = await readDatabase();
  const nextId = nextSequenceId(
    db.analyses.map((a) => a.id),
    "H-",
    3,
  );
  const { generatePortfolioAnalysisWithGemini } = await import("./gemini.server");
  const analysis = await generatePortfolioAnalysisWithGemini(db, nextId, autor);

  return withLock(async () => {
    const latestDb = await readDatabase();
    analysis.id = nextSequenceId(
      latestDb.analyses.map((a) => a.id),
      "H-",
      3,
    );
    latestDb.analyses.unshift(analysis);
    await saveDatabase(latestDb);
    return analysis;
  });
}
