import * as XLSX from "xlsx";
import type { LeiDoBemProjectData } from "./types";

export const LEI_DO_BEM_HEADERS = [
  "id",
  "#",
  "Ano base",
  "Empresa Beneficiária",
  "Nome do Projeto",
  "Código do Projeto",
  "Área",
  "Responsável técnico",
  "Contato responsável técnico",
  "Responsável financeiro",
  "Contato responsável financeiro",
  "O que é?",
  "Elemento inovador",
  "Solução anterior ao desenvolvimento",
  "Detalhes técnicos",
  "Desafio principal",
  "Solução proposta para o desafio",
  "Início",
  "Fim",
  "Atividades antes do ano base",
  "Atividades no ano base",
  "Atividades planejadas para os próximos anos",
  "Resultados econômicos",
  "Resultados de inovação",
  "Observações",
  "Palavras chave",
  "Justificativa",
  "Data da entrevista (1º Tri)",
  "Tentativas (1° tri)",
  "Data da entrevista (2º Tri)",
  "Tentativas (2° tri)",
  "Data da entrevista (3º Tri)",
  "Tentativas (3° tri)",
  "Data da entrevista (4º Tri)",
  "Tentativas (4° tri)",
  "Status da entrevista (1º Tri ou única)",
  "Status da entrevista (2º Tri)",
  "Status da entrevista (3º Tri)",
  "Status da entrevista (4º Tri)",
  "Potencial",
  "Potencial (1º Tri)",
  "Potencial (2º Tri)",
  "Potencial (3º Tri)",
  "Potencial (4º Tri)",
  "Atividade inovativa",
  "Tipo de inovação",
  "Grau de inovação",
  "TRL Inicial",
  "TRL Final",
  "Justificativa TRL",
  "Parcerias",
  "Amplitude da inovação",
  "Fase do projeto",
  "Técnico Abgi responsável",
  "Financeiro Abgi responsável",
  "Valor total dos dispêndios",
  "Benefício Líquido",
  "Agrupamento",
  "Adicionar ao texto do agrupamento",
  "Subgrupo ao qual o agrupamento pertence",
] as const;

export type ImportedProjectRow = {
  rowNumber: number;
  nome: string;
  codigo: string;
  area: string;
  responsavelTecnico: string;
  parceiros: string;
  dataInicio: string;
  previsaoFim: string;
  palavrasChave: string[];
  leiDoBemDados: LeiDoBemProjectData;
  errors: string[];
  warnings: string[];
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[º°]/g, "o")
    .replace(/\s+/g, " ");
}

function cleanText(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).trim();
}

function parseDateValue(value: unknown): string {
  if (value == null || value === "") return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "number" && Number.isFinite(value) && value > 20000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      const y = String(parsed.y).padStart(4, "0");
      const m = String(parsed.m).padStart(2, "0");
      const d = String(parsed.d).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  }
  const str = String(value).trim();
  const brMatch = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (brMatch) {
    const d = brMatch[1].padStart(2, "0");
    const m = brMatch[2].padStart(2, "0");
    const y = brMatch[3].length === 2 ? `20${brMatch[3]}` : brMatch[3];
    return `${y}-${m}-${d}`;
  }
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, "0")}-${isoMatch[3].padStart(2, "0")}`;
  }
  return str;
}

function parseMoneyValue(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return Math.round(value * 100) / 100;
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  const cleaned = raw.replace(/[R$\s]/g, "");
  // Brazilian format (1.234.567,89) vs US format (1234567.89)
  const hasComma = cleaned.includes(",");
  const normalized = hasComma
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned.replace(/,/g, "");
  const num = Number.parseFloat(normalized);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
}

function splitKeywords(value: string): string[] {
  if (!value.trim()) return [];
  const sep = value.includes(";") ? ";" : ",";
  return value
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean);
}

function decodeCsvText(buffer: ArrayBuffer): string {
  const utf8 = new TextDecoder("utf-8").decode(buffer);
  if (utf8.includes("\uFFFD")) {
    return new TextDecoder("windows-1252").decode(buffer);
  }
  return utf8;
}

function readWorkbookFromBuffer(buffer: ArrayBuffer, fileName: string): XLSX.WorkBook {
  if (fileName.toLowerCase().endsWith(".csv")) {
    const text = decodeCsvText(buffer);
    return XLSX.read(text, { type: "string", cellDates: true });
  }
  return XLSX.read(buffer, { type: "array", cellDates: true });
}

export function parseProjectsSpreadsheet(
  buffer: ArrayBuffer,
  fileName: string,
): { rows: ImportedProjectRow[]; sheetName: string } {
  const workbook = readWorkbookFromBuffer(buffer, fileName);
  let targetSheetName = workbook.SheetNames[0] ?? "";
  let matrix: unknown[][] = [];
  let headerRowIndex = -1;

  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
      blankrows: true,
    });
    const foundIdx = rows.findIndex((row) => {
      const normalized = row.map(normalizeHeader);
      return (
        normalized.includes("nome do projeto") &&
        normalized.includes("codigo do projeto")
      );
    });
    if (foundIdx !== -1) {
      targetSheetName = name;
      matrix = rows;
      headerRowIndex = foundIdx;
      break;
    }
  }

  if (headerRowIndex === -1) {
    throw new Error(
      "Não foi possível localizar o cabeçalho da planilha ('Nome do Projeto' e 'Código do Projeto'). Verifique se o arquivo segue o modelo esperado.",
    );
  }

  const headerCells = matrix[headerRowIndex].map(normalizeHeader);
  const colIndex = new Map<string, number>();
  headerCells.forEach((h, idx) => {
    if (h && !colIndex.has(h)) {
      colIndex.set(h, idx);
    }
  });

  const getCell = (row: unknown[], ...aliases: string[]): unknown => {
    for (const alias of aliases) {
      const idx = colIndex.get(normalizeHeader(alias));
      if (idx !== undefined) return row[idx];
    }
    return "";
  };

  const parsedRows: ImportedProjectRow[] = [];

  for (let i = headerRowIndex + 1; i < matrix.length; i++) {
    const row = matrix[i];
    if (!row || row.every((cell) => cleanText(cell) === "")) continue;

    const idPlanilha = cleanText(getCell(row, "id"));
    const numeroSequencial = cleanText(getCell(row, "#"));
    const anoBase = cleanText(getCell(row, "Ano base"));
    const empresaBeneficiaria = cleanText(getCell(row, "Empresa Beneficiária"));
    const nome = cleanText(getCell(row, "Nome do Projeto"));
    const codigo = cleanText(getCell(row, "Código do Projeto"));
    const areaRaw = cleanText(getCell(row, "Área"));
    const area = areaRaw || "Geral";
    const responsavelTecnico = cleanText(getCell(row, "Responsável técnico"));
    const contatoResponsavelTecnico = cleanText(getCell(row, "Contato responsável técnico"));
    const responsavelFinanceiro = cleanText(getCell(row, "Responsável financeiro"));
    const contatoResponsavelFinanceiro = cleanText(getCell(row, "Contato responsável financeiro"));
    const oQueE = cleanText(getCell(row, "O que é?"));
    const elementoInovador = cleanText(getCell(row, "Elemento inovador"));
    const solucaoAnterior = cleanText(getCell(row, "Solução anterior ao desenvolvimento"));
    const detalhesTecnicos = cleanText(getCell(row, "Detalhes técnicos"));
    const desafioPrincipal = cleanText(getCell(row, "Desafio principal"));
    const solucaoProposta = cleanText(getCell(row, "Solução proposta para o desafio"));
    const inicio = parseDateValue(getCell(row, "Início"));
    const fim = parseDateValue(getCell(row, "Fim"));
    const atividadesAntesAnoBase = cleanText(getCell(row, "Atividades antes do ano base"));
    const atividadesNoAnoBase = cleanText(getCell(row, "Atividades no ano base"));
    const atividadesProximosAnos = cleanText(
      getCell(row, "Atividades planejadas para os próximos anos"),
    );
    const resultadosEconomicos = cleanText(getCell(row, "Resultados econômicos"));
    const resultadosInovacao = cleanText(getCell(row, "Resultados de inovação"));
    const observacoes = cleanText(getCell(row, "Observações"));
    const palavrasChaveRaw = cleanText(getCell(row, "Palavras chave"));
    const justificativa = cleanText(getCell(row, "Justificativa"));
    const dataEntrevista1Tri = parseDateValue(getCell(row, "Data da entrevista (1º Tri)"));
    const tentativas1Tri = cleanText(getCell(row, "Tentativas (1° tri)", "Tentativas (1º tri)"));
    const dataEntrevista2Tri = parseDateValue(getCell(row, "Data da entrevista (2º Tri)"));
    const tentativas2Tri = cleanText(getCell(row, "Tentativas (2° tri)", "Tentativas (2º tri)"));
    const dataEntrevista3Tri = parseDateValue(getCell(row, "Data da entrevista (3º Tri)"));
    const tentativas3Tri = cleanText(getCell(row, "Tentativas (3° tri)", "Tentativas (3º tri)"));
    const dataEntrevista4Tri = parseDateValue(getCell(row, "Data da entrevista (4º Tri)"));
    const tentativas4Tri = cleanText(getCell(row, "Tentativas (4° tri)", "Tentativas (4º tri)"));
    const statusEntrevista1Tri = cleanText(
      getCell(row, "Status da entrevista (1º Tri ou única)"),
    );
    const statusEntrevista2Tri = cleanText(getCell(row, "Status da entrevista (2º Tri)"));
    const statusEntrevista3Tri = cleanText(getCell(row, "Status da entrevista (3º Tri)"));
    const statusEntrevista4Tri = cleanText(getCell(row, "Status da entrevista (4º Tri)"));
    const potencial = cleanText(getCell(row, "Potencial"));
    const potencial1Tri = cleanText(getCell(row, "Potencial (1º Tri)"));
    const potencial2Tri = cleanText(getCell(row, "Potencial (2º Tri)"));
    const potencial3Tri = cleanText(getCell(row, "Potencial (3º Tri)"));
    const potencial4Tri = cleanText(getCell(row, "Potencial (4º Tri)"));
    const atividadeInovativa = cleanText(getCell(row, "Atividade inovativa"));
    const tipoInovacao = cleanText(getCell(row, "Tipo de inovação"));
    const grauInovacao = cleanText(getCell(row, "Grau de inovação"));
    const trlInicial = cleanText(getCell(row, "TRL Inicial"));
    const trlFinal = cleanText(getCell(row, "TRL Final"));
    const justificativaTrl = cleanText(getCell(row, "Justificativa TRL"));
    const parcerias = cleanText(getCell(row, "Parcerias"));
    const amplitudeInovacao = cleanText(getCell(row, "Amplitude da inovação"));
    const faseProjeto = cleanText(getCell(row, "Fase do projeto"));
    const tecnicoAbgiResponsavel = cleanText(getCell(row, "Técnico Abgi responsável"));
    const financeiroAbgiResponsavel = cleanText(getCell(row, "Financeiro Abgi responsável"));
    const valorTotalDispendios = parseMoneyValue(getCell(row, "Valor total dos dispêndios"));
    const beneficioLiquido = parseMoneyValue(getCell(row, "Benefício Líquido"));
    const agrupamento = cleanText(getCell(row, "Agrupamento"));
    const adicionarTextoAgrupamento = cleanText(
      getCell(row, "Adicionar ao texto do agrupamento"),
    );
    const subgrupoAgrupamento = cleanText(
      getCell(row, "Subgrupo ao qual o agrupamento pertence"),
    );

    const errors: string[] = [];
    const warnings: string[] = [];

    if (!nome) errors.push("Nome do Projeto é obrigatório");
    if (!codigo) errors.push("Código do Projeto é obrigatório");
    if (!responsavelTecnico) errors.push("Responsável técnico é obrigatório");
    if (!contatoResponsavelTecnico) {
      errors.push("Contato responsável técnico (e-mail) é obrigatório");
    } else if (!EMAIL_RE.test(contatoResponsavelTecnico)) {
      errors.push("Contato responsável técnico não é um e-mail válido");
    }
    if (contatoResponsavelFinanceiro && !EMAIL_RE.test(contatoResponsavelFinanceiro)) {
      warnings.push("Contato responsável financeiro não parece um e-mail válido");
    }
    if (!areaRaw) {
      warnings.push("Área vazia: será vinculada a 'Geral'");
    }
    if (agrupamento && (!adicionarTextoAgrupamento || !subgrupoAgrupamento)) {
      warnings.push(
        "Agrupamento preenchido sem 'Adicionar ao texto do agrupamento' ou 'Subgrupo'",
      );
    }
    if (subgrupoAgrupamento) {
      const subNum = Number(subgrupoAgrupamento);
      if (Number.isNaN(subNum) || subNum < 0 || subNum > 10) {
        warnings.push("Subgrupo do agrupamento deve ser um número entre 0 e 10");
      }
    }

    parsedRows.push({
      rowNumber: i + 1,
      nome,
      codigo,
      area,
      responsavelTecnico,
      parceiros: parcerias,
      dataInicio: inicio,
      previsaoFim: fim,
      palavrasChave: splitKeywords(palavrasChaveRaw),
      leiDoBemDados: {
        idPlanilha,
        numeroSequencial,
        anoBase,
        empresaBeneficiaria,
        responsavelFinanceiro,
        contatoResponsavelTecnico,
        contatoResponsavelFinanceiro,
        oQueE,
        elementoInovador,
        solucaoAnterior,
        detalhesTecnicos,
        desafioPrincipal,
        solucaoProposta,
        atividadesAntesAnoBase,
        atividadesNoAnoBase,
        atividadesProximosAnos,
        resultadosEconomicos,
        resultadosInovacao,
        observacoes,
        justificativa,
        dataEntrevista1Tri,
        tentativas1Tri,
        dataEntrevista2Tri,
        tentativas2Tri,
        dataEntrevista3Tri,
        tentativas3Tri,
        dataEntrevista4Tri,
        tentativas4Tri,
        statusEntrevista1Tri,
        statusEntrevista2Tri,
        statusEntrevista3Tri,
        statusEntrevista4Tri,
        potencial,
        potencial1Tri,
        potencial2Tri,
        potencial3Tri,
        potencial4Tri,
        atividadeInovativa,
        tipoInovacao,
        grauInovacao,
        trlInicial,
        trlFinal,
        justificativaTrl,
        amplitudeInovacao,
        faseProjeto,
        tecnicoAbgiResponsavel,
        financeiroAbgiResponsavel,
        valorTotalDispendios,
        beneficioLiquido,
        agrupamento,
        adicionarTextoAgrupamento,
        subgrupoAgrupamento,
      },
      errors,
      warnings,
    });
  }

  return { rows: parsedRows, sheetName: targetSheetName };
}

export function downloadProjectsTemplateXlsx() {
  const rows: unknown[][] = [
    ["", "LEI DO BEM | PROJETOS"],
    [],
    ["", "Instruções de preenchimento"],
    ["", ...LEI_DO_BEM_HEADERS],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Projetos");
  XLSX.writeFile(wb, "modelo-projetos-lei-do-bem.xlsx");
}
