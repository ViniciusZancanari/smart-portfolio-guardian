import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageTitle } from "@/components/app-shell";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createProjectFn, getProjectsFn, importProjectsFn } from "@/lib/portfolio.functions";
import {
  downloadProjectsTemplateXlsx,
  parseProjectsSpreadsheet,
  type ImportedProjectRow,
} from "@/lib/excel-import";
import {
  formatBRL,
  statusLabel,
  type LeiDoBemStatus,
  type Project,
  type ProjectStatus,
} from "@/lib/types";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Save,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/projetos/novo")({
  head: () => ({
    meta: [{ title: "Novo Projeto · Gestão de Portfólio Inteligente" }],
  }),
  loader: () => getProjectsFn(),
  component: NovoProjeto,
});

function NovoProjeto() {
  const navigate = useNavigate();
  const router = useRouter();
  const existingProjects = Route.useLoaderData();
  const [tab, setTab] = useState<"manual" | "importar">("manual");
  const [saving, setSaving] = useState(false);

  // Manual form state
  const [codigo, setCodigo] = useState("");
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [area, setArea] = useState("");
  const [contaContabil, setContaContabil] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("proposto");
  const [periodicidade, setPeriodicidade] = useState<NonNullable<Project["periodicidade"]>>("mensal");
  const [pdi, setPdi] = useState<"sim" | "nao">("sim");
  const [leiDoBem, setLeiDoBem] = useState<LeiDoBemStatus>("avaliar");
  const [propIntel, setPropIntel] = useState<"sim" | "nao">("nao");
  const [prioridade, setPrioridade] = useState<"sim" | "nao">("nao");
  const [keywords, setKeywords] = useState<string[]>(["ESG", "PD&I"]);
  const [kwInput, setKwInput] = useState("");
  const [rt, setRt] = useState("");
  const [ri, setRi] = useState("");
  const [parceiros, setParceiros] = useState("");
  const [dataInicio, setDataInicio] = useState(() => new Date().toISOString().slice(0, 10));
  const [previsaoFim, setPrevisaoFim] = useState("");
  const [custoTotal, setCustoTotal] = useState<number>(500000);
  const [ganhoMensal, setGanhoMensal] = useState<number>(25000);
  const [paybackMeses, setPaybackMeses] = useState<number>(20);

  // Excel import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [sheetName, setSheetName] = useState("");
  const [importedRows, setImportedRows] = useState<ImportedProjectRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const existingIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of existingProjects) {
      ids.add(p.id);
      if (p.leiDoBemDados?.idPlanilha) ids.add(p.leiDoBemDados.idPlanilha);
    }
    return ids;
  }, [existingProjects]);

  const validRows = useMemo(
    () => importedRows.filter((r) => r.errors.length === 0),
    [importedRows],
  );
  const invalidRowsCount = importedRows.length - validRows.length;
  const updateCount = validRows.filter(
    (r) => r.leiDoBemDados.idPlanilha && existingIds.has(r.leiDoBemDados.idPlanilha),
  ).length;
  const createCount = validRows.length - updateCount;

  function addKw() {
    const v = kwInput.trim();
    if (v && !keywords.includes(v)) setKeywords([...keywords, v]);
    setKwInput("");
  }

  async function submitManual(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await createProjectFn({
        data: {
          codigo,
          nome,
          descricao,
          area,
          contaContabil,
          status,
          periodicidade,
          pdi: pdi === "sim",
          leiDoBem,
          propriedadeIntelectual: propIntel === "sim",
          prioridade: prioridade === "sim",
          palavrasChave: keywords,
          responsavelTecnico: rt,
          responsavelInstitucional: ri,
          parceiros,
          dataInicio,
          previsaoFim,
          custoTotal,
          ganhoMensal,
          paybackMeses,
        },
      });
      await router.invalidate();
      toast.success(`Projeto ${created.id} cadastrado com sucesso`);
      navigate({ to: "/projetos/$id", params: { id: created.id } });
    } catch {
      toast.error("Erro ao salvar projeto no banco de dados");
    } finally {
      setSaving(false);
    }
  }

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setParseError(null);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseProjectsSpreadsheet(buffer, file.name);
      setSheetName(parsed.sheetName);
      setImportedRows(parsed.rows);
      if (parsed.rows.length === 0) {
        setParseError("Nenhuma linha de projeto encontrada abaixo do cabeçalho.");
      }
    } catch (error) {
      setImportedRows([]);
      setParseError(
        error instanceof Error ? error.message : "Erro ao ler a planilha selecionada.",
      );
    }
  }

  async function confirmImport() {
    if (validRows.length === 0) {
      toast.error("Nenhuma linha válida para importar");
      return;
    }
    setImporting(true);
    try {
      const res = await importProjectsFn({
        data: validRows.map((r) => ({
          nome: r.nome,
          codigo: r.codigo,
          area: r.area,
          responsavelTecnico: r.responsavelTecnico,
          parceiros: r.parceiros,
          dataInicio: r.dataInicio,
          previsaoFim: r.previsaoFim,
          palavrasChave: r.palavrasChave,
          leiDoBemDados: r.leiDoBemDados,
        })),
      });
      await router.invalidate();
      toast.success(
        `Importação concluída: ${res.createdCount} criado(s), ${res.updatedCount} atualizado(s)`,
      );
      navigate({ to: "/projetos" });
    } catch {
      toast.error("Erro ao salvar os projetos importados no banco JSON");
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <PageTitle
        title="Novo Projeto"
        subtitle="Cadastre manualmente ou importe uma planilha Excel/CSV (modelo Lei do Bem)"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/projetos"><ArrowLeft className="mr-1 h-4 w-4" />Voltar</Link>
            </Button>
            {tab === "manual" ? (
              <Button form="novo-projeto" type="submit" disabled={saving} className="bg-primary-gradient shadow-elevated">
                <Save className="mr-1 h-4 w-4" /> {saving ? "Salvando..." : "Salvar projeto"}
              </Button>
            ) : (
              <Button
                type="button"
                disabled={importing || validRows.length === 0}
                onClick={confirmImport}
                className="bg-primary-gradient shadow-elevated"
              >
                <Upload className="mr-1 h-4 w-4" />
                {importing ? "Importando..." : `Importar ${validRows.length} projeto(s)`}
              </Button>
            )}
          </>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as "manual" | "importar")}>
        <TabsList className="mb-4">
          <TabsTrigger value="manual">Cadastro manual</TabsTrigger>
          <TabsTrigger value="importar" className="gap-1.5">
            <FileSpreadsheet className="h-4 w-4" />
            Importar Excel / CSV
          </TabsTrigger>
        </TabsList>

        <TabsContent value="importar" className="space-y-4">
          <Card className="border-border/60 shadow-card">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Importar planilha de projetos (Lei do Bem)</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Suporta arquivos <b>.xlsx</b>, <b>.xls</b> e <b>.csv</b> com todas as 60 colunas do modelo ABGi / Inova.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={downloadProjectsTemplateXlsx}>
                <Download className="mr-1.5 h-4 w-4" /> Baixar modelo (.xlsx)
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.ods"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileSelect(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/20 px-6 py-10 text-center transition hover:border-primary/50 hover:bg-muted/40"
              >
                <FileSpreadsheet className="mb-3 h-10 w-10 text-primary" />
                <p className="text-sm font-medium text-foreground">
                  {fileName ? `Arquivo selecionado: ${fileName}` : "Clique para selecionar ou arraste a planilha aqui"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  O cabeçalho será identificado automaticamente a partir de &quot;Nome do Projeto&quot; e &quot;Código do Projeto&quot;.
                  {sheetName ? ` · Aba lida: ${sheetName}` : ""}
                </p>
              </div>

              {parseError && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{parseError}</span>
                </div>
              )}

              {importedRows.length > 0 && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{importedRows.length} linha(s) lida(s)</Badge>
                    <Badge className="bg-success/15 text-success">{createCount} novo(s)</Badge>
                    <Badge className="bg-info/15 text-info">{updateCount} atualização(ões)</Badge>
                    {invalidRowsCount > 0 && (
                      <Badge className="bg-destructive/15 text-destructive">
                        {invalidRowsCount} com erro (serão ignoradas)
                      </Badge>
                    )}
                  </div>

                  <div className="max-h-[420px] overflow-auto rounded-lg border border-border/60">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Linha</TableHead>
                          <TableHead>Ação</TableHead>
                          <TableHead>Código</TableHead>
                          <TableHead>Nome do Projeto</TableHead>
                          <TableHead>Área</TableHead>
                          <TableHead>Resp. Técnico</TableHead>
                          <TableHead className="text-right">Dispêndios</TableHead>
                          <TableHead className="text-right">Benefício Líq.</TableHead>
                          <TableHead>Validação</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importedRows.map((r) => {
                          const isUpdate =
                            Boolean(r.leiDoBemDados.idPlanilha) &&
                            existingIds.has(r.leiDoBemDados.idPlanilha);
                          const hasErrors = r.errors.length > 0;
                          return (
                            <TableRow key={r.rowNumber}>
                              <TableCell className="font-mono text-xs">{r.rowNumber}</TableCell>
                              <TableCell>
                                {hasErrors ? (
                                  <Badge className="bg-destructive/15 text-destructive">Erro</Badge>
                                ) : isUpdate ? (
                                  <Badge className="bg-info/15 text-info">Atualizar</Badge>
                                ) : (
                                  <Badge className="bg-success/15 text-success">Criar</Badge>
                                )}
                              </TableCell>
                              <TableCell className="font-mono text-xs">{r.codigo || "—"}</TableCell>
                              <TableCell className="max-w-[220px] truncate font-medium">
                                {r.nome || "—"}
                              </TableCell>
                              <TableCell className="text-xs">{r.area}</TableCell>
                              <TableCell className="text-xs">
                                <div>{r.responsavelTecnico || "—"}</div>
                                <div className="text-muted-foreground">
                                  {r.leiDoBemDados.contatoResponsavelTecnico || "sem e-mail"}
                                </div>
                              </TableCell>
                              <TableCell className="text-right text-xs">
                                {formatBRL(r.leiDoBemDados.valorTotalDispendios)}
                              </TableCell>
                              <TableCell className="text-right text-xs">
                                {formatBRL(r.leiDoBemDados.beneficioLiquido)}
                              </TableCell>
                              <TableCell className="max-w-[260px] text-xs">
                                {hasErrors ? (
                                  <span className="text-destructive">{r.errors.join("; ")}</span>
                                ) : r.warnings.length > 0 ? (
                                  <span className="text-warning">{r.warnings.join("; ")}</span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-success">
                                    <CheckCircle2 className="h-3.5 w-3.5" /> OK
                                  </span>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manual">
          <form id="novo-projeto" onSubmit={submitManual} className="grid gap-4">
            <Card className="border-border/60 shadow-card">
              <CardHeader><CardTitle className="text-base">Identificação</CardTitle></CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="codigo">Código do projeto <span className="text-destructive">*</span></Label>
                  <Input id="codigo" required value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ex.: INV-2025-071" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="nome">Nome do projeto <span className="text-destructive">*</span></Label>
                  <Input id="nome" required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Reator Catalítico de Baixa Emissão" />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="desc">Descrição técnica <span className="text-destructive">*</span></Label>
                  <Textarea id="desc" required rows={4} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Objetivo, escopo e diferenciais técnicos" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="area">Área responsável <span className="text-destructive">*</span></Label>
                  <Input id="area" required value={area} onChange={(e) => setArea(e.target.value)} placeholder="Ex.: Engenharia de Processos" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conta">Conta contábil</Label>
                  <Input id="conta" value={contaContabil} onChange={(e) => setContaContabil(e.target.value)} placeholder="3.1.02.000" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/60 shadow-card">
              <CardHeader><CardTitle className="text-base">Classificação</CardTitle></CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.keys(statusLabel) as ProjectStatus[]).map((s) => (
                        <SelectItem key={s} value={s}>{statusLabel[s]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Periodicidade de apuração</Label>
                  <Select value={periodicidade} onValueChange={(v) => setPeriodicidade(v as NonNullable<Project["periodicidade"]>)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mensal">Mensal</SelectItem>
                      <SelectItem value="trimestral">Trimestral</SelectItem>
                      <SelectItem value="semestral">Semestral</SelectItem>
                      <SelectItem value="anual">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Enquadramento PD&amp;I</Label>
                  <Select value={pdi} onValueChange={(v) => setPdi(v as "sim" | "nao")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sim">Sim</SelectItem>
                      <SelectItem value="nao">Não</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Elegibilidade Lei do Bem</Label>
                  <Select value={leiDoBem} onValueChange={(v) => setLeiDoBem(v as LeiDoBemStatus)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="avaliar">A avaliar por IA</SelectItem>
                      <SelectItem value="elegivel">Elegível</SelectItem>
                      <SelectItem value="parcial">Parcial</SelectItem>
                      <SelectItem value="nao">Não elegível</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Gera propriedade intelectual?</Label>
                  <Select value={propIntel} onValueChange={(v) => setPropIntel(v as "sim" | "nao")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sim">Sim</SelectItem>
                      <SelectItem value="nao">Não</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Prioridade para a empresa?</Label>
                  <Select value={prioridade} onValueChange={(v) => setPrioridade(v as "sim" | "nao")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sim">Sim</SelectItem>
                      <SelectItem value="nao">Não</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 md:col-span-3">
                  <Label>Palavras-chave</Label>
                  <div className="flex flex-wrap items-center gap-2 rounded-md border border-input bg-background p-2">
                    {keywords.map((k) => (
                      <Badge key={k} variant="secondary" className="gap-1">
                        {k}
                        <button type="button" onClick={() => setKeywords(keywords.filter((x) => x !== k))}>
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                    <input
                      className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                      placeholder="Adicionar e pressionar Enter"
                      value={kwInput}
                      onChange={(e) => setKwInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); addKw(); }
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/60 shadow-card">
              <CardHeader><CardTitle className="text-base">Equipe e parceiros</CardTitle></CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="rt">Responsável técnico <span className="text-destructive">*</span></Label>
                  <Input id="rt" required value={rt} onChange={(e) => setRt(e.target.value)} placeholder="Nome completo" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ri">Responsável institucional <span className="text-destructive">*</span></Label>
                  <Input id="ri" required value={ri} onChange={(e) => setRi(e.target.value)} placeholder="Nome completo" />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="parc">Parceiros externos</Label>
                  <Input id="parc" value={parceiros} onChange={(e) => setParceiros(e.target.value)} placeholder="Universidades, ICTs, empresas parceiras" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/60 shadow-card">
              <CardHeader><CardTitle className="text-base">Viabilidade</CardTitle></CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="custo">Custo total (R$)</Label>
                  <Input id="custo" type="number" min={0} step={1000} value={custoTotal} onChange={(e) => setCustoTotal(Number(e.target.value))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ganho">Ganho mensal (R$)</Label>
                  <Input id="ganho" type="number" min={0} step={500} value={ganhoMensal} onChange={(e) => setGanhoMensal(Number(e.target.value))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="payback">Payback (meses)</Label>
                  <Input id="payback" type="number" min={1} value={paybackMeses} onChange={(e) => setPaybackMeses(Number(e.target.value))} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/60 shadow-card">
              <CardHeader><CardTitle className="text-base">Datas</CardTitle></CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ini">Data de início <span className="text-destructive">*</span></Label>
                  <Input id="ini" type="date" required value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fim">Previsão de encerramento</Label>
                  <Input id="fim" type="date" value={previsaoFim} onChange={(e) => setPrevisaoFim(e.target.value)} />
                </div>
              </CardContent>
            </Card>
          </form>
        </TabsContent>
      </Tabs>
    </>
  );
}
