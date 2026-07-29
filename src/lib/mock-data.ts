export type ProjectStatus =
  | "proposto"
  | "em_avaliacao"
  | "priorizado"
  | "aprovado"
  | "suspenso"
  | "encerrado";

export type Project = {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  area: string;
  responsavelTecnico: string;
  responsavelInstitucional: string;
  status: ProjectStatus;
  contaContabil: string;
  score: number;
  pdi: boolean;
  propriedadeIntelectual: boolean;
  prioridade: boolean;
  leiDoBem: "elegivel" | "parcial" | "nao";
  progresso: number;
  paybackMeses: number;
  custoTotal: number;
  ganhoMensal: number;
  atrasado: boolean;
  esg: { ambiental: number; social: number; governanca: number };
  metas: string[];
  fomentos: string[];
  atualizadoEm: string;
  palavrasChave: string[];
};

export const statusLabel: Record<ProjectStatus, string> = {
  proposto: "Proposto",
  em_avaliacao: "Em avaliação",
  priorizado: "Priorizado",
  aprovado: "Aprovado",
  suspenso: "Suspenso",
  encerrado: "Encerrado",
};

export const projects: Project[] = [
  {
    id: "PRJ-001",
    codigo: "INV-2024-014",
    nome: "Reator Catalítico de Baixa Emissão",
    descricao:
      "Desenvolvimento de reator com nova formulação catalítica reduzindo emissões de CO₂ em 42% no processo produtivo.",
    area: "Engenharia de Processos",
    responsavelTecnico: "Dra. Marina Alencar",
    responsavelInstitucional: "Rodrigo Bastos",
    status: "aprovado",
    contaContabil: "3.1.02.014",
    score: 92,
    pdi: true,
    propriedadeIntelectual: true,
    prioridade: true,
    leiDoBem: "elegivel",
    progresso: 68,
    paybackMeses: 18,
    custoTotal: 1_850_000,
    ganhoMensal: 102_000,
    atrasado: false,
    esg: { ambiental: 88, social: 62, governanca: 74 },
    metas: ["Reduzir emissões 30% até 2028", "ISO 14001 Nível A"],
    fomentos: ["FINEP Inovação", "Lei do Bem"],
    atualizadoEm: "2026-06-28",
    palavrasChave: ["catálise", "descarbonização", "PD&I"],
  },
  {
    id: "PRJ-002",
    codigo: "INV-2024-021",
    nome: "Plataforma de Rastreabilidade Social",
    descricao:
      "Sistema blockchain para rastrear origem de matérias-primas e impacto em comunidades fornecedoras.",
    area: "TI & Governança",
    responsavelTecnico: "Eng. Lucas Prado",
    responsavelInstitucional: "Ana Beatriz Souza",
    status: "priorizado",
    contaContabil: "3.1.02.021",
    score: 84,
    pdi: true,
    propriedadeIntelectual: true,
    prioridade: false,
    leiDoBem: "parcial",
    progresso: 41,
    paybackMeses: 24,
    custoTotal: 920_000,
    ganhoMensal: 38_500,
    atrasado: true,
    esg: { ambiental: 40, social: 90, governanca: 86 },
    metas: ["100% fornecedores auditáveis"],
    fomentos: ["BNDES Funtec"],
    atualizadoEm: "2026-06-30",
    palavrasChave: ["blockchain", "supply chain", "social"],
  },
  {
    id: "PRJ-003",
    codigo: "INV-2024-033",
    nome: "IA para Otimização Energética",
    descricao:
      "Modelos preditivos para redução de consumo energético em plantas fabris utilizando dados de sensoriamento.",
    area: "P&D Digital",
    responsavelTecnico: "Dr. Hugo Ferrari",
    responsavelInstitucional: "Marta Cavalcanti",
    status: "em_avaliacao",
    contaContabil: "3.1.02.033",
    score: 78,
    pdi: true,
    propriedadeIntelectual: false,
    prioridade: true,
    leiDoBem: "elegivel",
    progresso: 22,
    paybackMeses: 14,
    custoTotal: 640_000,
    ganhoMensal: 58_000,
    atrasado: false,
    esg: { ambiental: 82, social: 48, governanca: 60 },
    metas: ["-18% consumo energético"],
    fomentos: ["Lei do Bem", "Embrapii"],
    atualizadoEm: "2026-07-02",
    palavrasChave: ["IA", "energia", "IoT"],
  },
  {
    id: "PRJ-004",
    codigo: "INV-2025-041",
    nome: "Bioplástico a partir de Resíduo Agroindustrial",
    descricao:
      "Rota de síntese verde para produção de biopolímero a partir de bagaço de cana e cascas de frutas.",
    area: "Química Verde",
    responsavelTecnico: "Dra. Camila Rios",
    responsavelInstitucional: "Roberto Neves",
    status: "proposto",
    contaContabil: "3.1.02.041",
    score: 71,
    pdi: true,
    propriedadeIntelectual: true,
    prioridade: true,
    leiDoBem: "elegivel",
    progresso: 8,
    paybackMeses: 30,
    custoTotal: 2_400_000,
    ganhoMensal: 88_000,
    atrasado: false,
    esg: { ambiental: 94, social: 72, governanca: 55 },
    metas: ["Circularidade 60% até 2030"],
    fomentos: ["FINEP", "Lei do Bem"],
    atualizadoEm: "2026-06-25",
    palavrasChave: ["bioeconomia", "circular", "polímero"],
  },
  {
    id: "PRJ-005",
    codigo: "INV-2025-055",
    nome: "Programa de Inclusão Técnica Regional",
    descricao:
      "Capacitação técnica de 1.200 jovens de comunidades adjacentes às plantas, com trilha de contratação.",
    area: "Recursos Humanos",
    responsavelTecnico: "Paulo Vitor Lima",
    responsavelInstitucional: "Fernanda Klein",
    status: "aprovado",
    contaContabil: "3.1.02.055",
    score: 76,
    pdi: false,
    propriedadeIntelectual: false,
    prioridade: false,
    leiDoBem: "nao",
    progresso: 54,
    paybackMeses: 36,
    custoTotal: 480_000,
    ganhoMensal: 14_000,
    atrasado: false,
    esg: { ambiental: 20, social: 96, governanca: 68 },
    metas: ["1200 pessoas capacitadas"],
    fomentos: ["Rouanet Educação"],
    atualizadoEm: "2026-06-22",
    palavrasChave: ["social", "educação", "diversidade"],
  },
  {
    id: "PRJ-006",
    codigo: "INV-2025-062",
    nome: "Tratamento Avançado de Efluentes",
    descricao:
      "Membrana cerâmica de alta seletividade para tratamento de efluentes industriais e reúso de água.",
    area: "Sustentabilidade",
    responsavelTecnico: "Dr. Renato Fischer",
    responsavelInstitucional: "Juliana Prado",
    status: "suspenso",
    contaContabil: "3.1.02.062",
    score: 58,
    pdi: true,
    propriedadeIntelectual: true,
    prioridade: false,
    leiDoBem: "parcial",
    progresso: 33,
    paybackMeses: 42,
    custoTotal: 3_100_000,
    ganhoMensal: 62_000,
    atrasado: true,
    esg: { ambiental: 92, social: 44, governanca: 70 },
    metas: ["Reúso de água 45%"],
    fomentos: ["ANA Fundo Água"],
    atualizadoEm: "2026-06-15",
    palavrasChave: ["água", "efluentes", "PD&I"],
  },
];

export type Activity = {
  id: string;
  projetoId: string;
  nome: string;
  responsavel: string;
  inicio: string;
  fim: string;
  status: "planejada" | "em_andamento" | "concluida" | "atrasada";
};

export const activities: Activity[] = [
  { id: "A1", projetoId: "PRJ-001", nome: "Síntese do catalisador v3", responsavel: "Marina Alencar", inicio: "2026-05-10", fim: "2026-06-20", status: "concluida" },
  { id: "A2", projetoId: "PRJ-001", nome: "Testes em bancada – 200h", responsavel: "Igor Rezende", inicio: "2026-06-21", fim: "2026-07-30", status: "em_andamento" },
  { id: "A3", projetoId: "PRJ-001", nome: "Documentação Lei do Bem", responsavel: "Bruno Tavares", inicio: "2026-07-15", fim: "2026-08-15", status: "planejada" },
  { id: "A4", projetoId: "PRJ-002", nome: "Piloto blockchain fornecedores", responsavel: "Lucas Prado", inicio: "2026-05-01", fim: "2026-06-15", status: "atrasada" },
  { id: "A5", projetoId: "PRJ-002", nome: "Onboarding comunidades", responsavel: "Ana Souza", inicio: "2026-06-01", fim: "2026-08-30", status: "em_andamento" },
  { id: "A6", projetoId: "PRJ-003", nome: "Coleta de dados sensores", responsavel: "Hugo Ferrari", inicio: "2026-06-15", fim: "2026-07-30", status: "em_andamento" },
];

export type EsgGoal = {
  id: string;
  titulo: string;
  dimensao: "E" | "S" | "G";
  prazo: string;
  progresso: number;
  projetosVinculados: string[];
  indicador: string;
};

export const esgGoals: EsgGoal[] = [
  { id: "M1", titulo: "Reduzir emissões Escopo 1 em 30%", dimensao: "E", prazo: "2028-12", progresso: 42, projetosVinculados: ["PRJ-001", "PRJ-006"], indicador: "tCO₂e evitadas" },
  { id: "M2", titulo: "Reúso hídrico 45% até 2027", dimensao: "E", prazo: "2027-12", progresso: 28, projetosVinculados: ["PRJ-006"], indicador: "% reúso" },
  { id: "M3", titulo: "1200 jovens capacitados", dimensao: "S", prazo: "2027-06", progresso: 54, projetosVinculados: ["PRJ-005"], indicador: "pessoas" },
  { id: "M4", titulo: "100% fornecedores auditáveis", dimensao: "G", prazo: "2028-12", progresso: 41, projetosVinculados: ["PRJ-002"], indicador: "% cadeia" },
  { id: "M5", titulo: "Circularidade de materiais 60%", dimensao: "E", prazo: "2030-12", progresso: 12, projetosVinculados: ["PRJ-004"], indicador: "% circular" },
  { id: "M6", titulo: "Zero incidentes de compliance", dimensao: "G", prazo: "2026-12", progresso: 88, projetosVinculados: ["PRJ-002", "PRJ-001"], indicador: "incidentes" },
];

export type Funding = {
  id: string;
  programa: string;
  tipo: "Público" | "Privado" | "Incentivo Fiscal";
  status: "Vigente" | "Em análise" | "Encerrado";
  valorAprovado: number;
  vigencia: string;
  projetoId: string;
};

export const fundings: Funding[] = [
  { id: "F1", programa: "FINEP Inovação Contínua 2025", tipo: "Público", status: "Vigente", valorAprovado: 1_200_000, vigencia: "2025-08 → 2027-08", projetoId: "PRJ-001" },
  { id: "F2", programa: "Lei do Bem – Exercício 2026", tipo: "Incentivo Fiscal", status: "Vigente", valorAprovado: 780_000, vigencia: "2026", projetoId: "PRJ-001" },
  { id: "F3", programa: "BNDES Funtec Rastreabilidade", tipo: "Público", status: "Em análise", valorAprovado: 640_000, vigencia: "2026-10 → 2028-10", projetoId: "PRJ-002" },
  { id: "F4", programa: "Embrapii Digital", tipo: "Público", status: "Vigente", valorAprovado: 420_000, vigencia: "2026-03 → 2027-03", projetoId: "PRJ-003" },
  { id: "F5", programa: "Rouanet Educação", tipo: "Incentivo Fiscal", status: "Vigente", valorAprovado: 380_000, vigencia: "2026", projetoId: "PRJ-005" },
  { id: "F6", programa: "ANA Fundo Água", tipo: "Público", status: "Encerrado", valorAprovado: 950_000, vigencia: "2024-06 → 2026-01", projetoId: "PRJ-006" },
];

export const formatBRL = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
