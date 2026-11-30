import type { Funding, FundingDetails } from "./types";

export type ParsedFundingPdfResult = {
  programa: string;
  observacoes: string;
  tipo: Funding["tipo"];
  status: Funding["status"];
  valorAprovado: number;
  fimVigencia: string;
  detalhes: FundingDetails;
  rawText: string;
};

const PT_MONTHS: Record<string, string> = {
  janeiro: "01",
  jan: "01",
  fevereiro: "02",
  fev: "02",
  marco: "03",
  março: "03",
  mar: "03",
  abril: "04",
  abr: "04",
  maio: "05",
  mai: "05",
  junho: "06",
  jun: "06",
  julho: "07",
  jul: "07",
  agosto: "08",
  ago: "08",
  setembro: "09",
  set: "09",
  outubro: "10",
  out: "10",
  novembro: "11",
  nov: "11",
  dezembro: "12",
  dez: "12",
};

function parseBrazilianNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (/não especificado/i.test(cleaned)) return null;

  // Ex.: "500.000,00" or "500.000" or "50.000.000,00"
  const match = cleaned.match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/);
  if (!match) return null;
  const intPart = match[1].replace(/\./g, "");
  const decPart = match[2] ?? "00";
  const value = Number.parseFloat(`${intPart}.${decPart}`);
  return Number.isFinite(value) ? value : null;
}

function parseDateToIso(raw: string | undefined): string {
  if (!raw) return "";
  const cleaned = raw.trim().toLowerCase();

  const isoMatch = cleaned.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return isoMatch[0];

  const brNumeric = cleaned.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (brNumeric) {
    const [, d, m, y] = brNumeric;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // Ex.: "26 janeiro 2027" or "26 de janeiro de 2027"
  const ptMatch = cleaned.match(/(\d{1,2})\s+(?:de\s+)?([a-zç]+)\s+(?:de\s+)?(\d{4})/i);
  if (ptMatch) {
    const day = ptMatch[1].padStart(2, "0");
    const month = PT_MONTHS[ptMatch[2].toLowerCase()];
    const year = ptMatch[3];
    if (month) return `${year}-${month}-${day}`;
  }

  return "";
}

function splitListValues(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;\n•|]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && !/^não especificado$/i.test(item));
}

function extractSection(text: string, labels: string[], stopLabels: string[]): string {
  const escapedStarts = labels.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const escapedStops = stopLabels.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const regex = new RegExp(
    `(?:${escapedStarts})\\s*:?\\s*([\\s\\S]*?)(?=(?:\\n|\\s)(?:${escapedStops})\\s*:|$)`,
    "i",
  );
  const match = text.match(regex);
  return match ? match[1].replace(/\s+/g, " ").trim() : "";
}

const KNOWN_LABELS = [
  "Programa / Chamada",
  "Programa/Chamada",
  "Organizações apoiadas",
  "Tipo de apoio",
  "Valor mín. apoiado",
  "Valor min. apoiado",
  "Valor máx. apoiado",
  "Valor max. apoiado",
  "TRL Mín",
  "TRL Min",
  "TRL Máx",
  "TRL Max",
  "Tipo de prazo",
  "Status",
  "Data limite",
  "Objetivo",
  "Observação",
  "Observações",
  "Tecnologias Tendência",
  "Países elegíveis",
  "Regiões elegíveis",
];

function inferTipo(text: string, tipoApoio: string): Funding["tipo"] {
  const combined = `${text}\n${tipoApoio}`.toLowerCase();
  if (combined.includes("incentivo fiscal") || combined.includes("lei do bem")) {
    return "Incentivo Fiscal";
  }
  if (combined.includes("privado") && !combined.includes("público")) {
    return "Privado";
  }
  return "Público";
}

function inferStatus(rawStatus: string, text: string): Funding["status"] {
  const s = rawStatus.toLowerCase();
  if (s.includes("open") || s.includes("aberto") || s.includes("aberta") || s.includes("vigente")) {
    return "Vigente";
  }
  if (s.includes("closed") || s.includes("encerrado") || s.includes("encerrada") || s.includes("fechado")) {
    return "Encerrado";
  }
  if (/\bstatus\s*:?\s*open\b/i.test(text)) {
    return "Vigente";
  }
  return "Em análise";
}

async function extractTextFromPdfBuffer(bytes: Uint8Array): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjs.getDocument({
    data: bytes,
    useWorkerFetch: false,
    disableFontFace: true,
  });
  const doc = await loadingTask.promise;
  const pages: string[] = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum += 1) {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = "";
    let lastY: number | null = null;

    for (const item of content.items) {
      if (!("str" in item)) continue;
      const str = item.str;
      const y = Array.isArray(item.transform) ? Number(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = str;
      } else {
        currentLine = currentLine ? `${currentLine} ${str}` : str;
      }
      if (y !== null) lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    pages.push(lines.join("\n"));
  }

  return pages.join("\n\n").trim();
}

export async function parseFundingPdf(
  fileName: string,
  base64Content: string,
): Promise<ParsedFundingPdfResult> {
  const cleanBase64 = base64Content.includes(",")
    ? base64Content.split(",")[1]
    : base64Content;
  const buffer = Buffer.from(cleanBase64, "base64");
  const rawText = await extractTextFromPdfBuffer(new Uint8Array(buffer));

  if (!rawText) {
    throw new Error("Não foi possível extrair texto do PDF selecionado.");
  }

  const normalized = rawText.replace(/\r/g, "");

  const programaRaw = extractSection(
    normalized,
    ["Programa / Chamada", "Programa/Chamada", "Chamada", "Edital"],
    KNOWN_LABELS,
  );
  const organizacoesApoiadas = extractSection(
    normalized,
    ["Organizações apoiadas"],
    KNOWN_LABELS,
  );
  const tipoApoio = extractSection(normalized, ["Tipo de apoio"], KNOWN_LABELS);
  const valorMinStr = extractSection(
    normalized,
    ["Valor mín. apoiado", "Valor min. apoiado"],
    KNOWN_LABELS,
  );
  const valorMaxStr = extractSection(
    normalized,
    ["Valor máx. apoiado", "Valor max. apoiado"],
    KNOWN_LABELS,
  );
  const trlMin = extractSection(normalized, ["TRL Mín", "TRL Min"], KNOWN_LABELS);
  const trlMax = extractSection(normalized, ["TRL Máx", "TRL Max"], KNOWN_LABELS);
  const tipoPrazo = extractSection(normalized, ["Tipo de prazo"], KNOWN_LABELS);
  const statusRaw = extractSection(normalized, ["Status"], KNOWN_LABELS);
  const dataLimiteRaw = extractSection(normalized, ["Data limite"], KNOWN_LABELS);
  const objetivo = extractSection(normalized, ["Objetivo"], KNOWN_LABELS);
  const observacao = extractSection(
    normalized,
    ["Observação", "Observações"],
    KNOWN_LABELS,
  );
  const tecnologiasRaw = extractSection(
    normalized,
    ["Tecnologias Tendência"],
    KNOWN_LABELS,
  );
  const paisesRaw = extractSection(normalized, ["Países elegíveis"], KNOWN_LABELS);
  const regioesRaw = extractSection(normalized, ["Regiões elegíveis"], KNOWN_LABELS);

  const valorMinimoApoiado = parseBrazilianNumber(valorMinStr);
  const valorMaximoApoiado = parseBrazilianNumber(valorMaxStr);
  const fimVigencia = parseDateToIso(dataLimiteRaw);

  const fallbackProgram =
    normalized
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l.length > 5 && !/^(fapesp|abgi)$/i.test(l)) ??
    fileName.replace(/\.pdf$/i, "");

  const programa = programaRaw || fallbackProgram;
  const valorAprovado =
    valorMaximoApoiado ??
    valorMinimoApoiado ??
    parseBrazilianNumber(normalized.match(/R\$\s*[\d.,]+/i)?.[0]) ??
    0;

  const obsParts: string[] = [];
  if (objetivo) obsParts.push(`Objetivo: ${objetivo}`);
  if (observacao) obsParts.push(`Observação: ${observacao}`);
  if (!objetivo && !observacao) obsParts.push(normalized.slice(0, 1500));

  const detalhes: FundingDetails = {
    organizacoesApoiadas: organizacoesApoiadas || undefined,
    tipoApoio: tipoApoio || undefined,
    valorMinimoApoiado,
    valorMaximoApoiado,
    trlMin: trlMin || undefined,
    trlMax: trlMax || undefined,
    tipoPrazo: tipoPrazo || undefined,
    dataLimite: dataLimiteRaw || fimVigencia || undefined,
    objetivo: objetivo || undefined,
    tecnologiasTendencia: splitListValues(tecnologiasRaw),
    paisesElegiveis: splitListValues(paisesRaw),
    regioesElegiveis: splitListValues(regioesRaw),
    fonteArquivo: fileName,
  };

  return {
    programa,
    observacoes: obsParts.join("\n\n"),
    tipo: inferTipo(normalized, tipoApoio),
    status: inferStatus(statusRaw, normalized),
    valorAprovado,
    fimVigencia,
    detalhes,
    rawText,
  };
}
