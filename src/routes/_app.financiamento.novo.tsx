import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageTitle } from "@/components/app-shell";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createFundingFn, getProjectsFn, parseFundingPdfFn } from "@/lib/portfolio.functions";
import { formatBRL, type Funding, type FundingDetails } from "@/lib/types";
import { ArrowLeft, FileText, Loader2, Save, Upload } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/financiamento/novo")({
  head: () => ({
    meta: [{ title: "Nova Fonte de Financiamento · Gestão de Portfólio Inteligente" }],
  }),
  loader: () => getProjectsFn(),
  component: NovoFinanciamento,
});

const NO_PROJECT_VALUE = "__none__";

function NovoFinanciamento() {
  const navigate = useNavigate();
  const router = useRouter();
  const projects = Route.useLoaderData();
  const [saving, setSaving] = useState(false);

  const [programa, setPrograma] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [tipo, setTipo] = useState<Funding["tipo"]>("Público");
  const [status, setStatus] = useState<Funding["status"]>("Em análise");
  const [projetoId, setProjetoId] = useState<string>("");
  const [valorAprovado, setValorAprovado] = useState<number>(500000);
  const [contrapartida, setContrapartida] = useState<number>(0);
  const [inicioVigencia, setInicioVigencia] = useState(() => new Date().toISOString().slice(0, 10));
  const [fimVigencia, setFimVigencia] = useState("");
  const [detalhes, setDetalhes] = useState<FundingDetails | undefined>(undefined);
  const [pdfFileName, setPdfFileName] = useState("");
  const [parsingPdf, setParsingPdf] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  function readFileAsBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Erro ao ler o arquivo PDF."));
      reader.readAsDataURL(file);
    });
  }

  async function handlePdfSelect(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Selecione um arquivo no formato .pdf");
      return;
    }
    setParsingPdf(true);
    setPdfFileName(file.name);
    try {
      const base64 = await readFileAsBase64(file);
      const parsed = await parseFundingPdfFn({ data: { fileName: file.name, base64 } });
      if (parsed.programa) setPrograma(parsed.programa);
      if (parsed.observacoes) setObservacoes(parsed.observacoes);
      setTipo(parsed.tipo);
      setStatus(parsed.status);
      if (parsed.valorAprovado > 0) setValorAprovado(parsed.valorAprovado);
      if (parsed.fimVigencia) setFimVigencia(parsed.fimVigencia);
      setDetalhes(parsed.detalhes);
      toast.success("Informações do PDF importadas! Revise os campos antes de salvar.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível ler o PDF.");
    } finally {
      setParsingPdf(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createFundingFn({
        data: {
          programa,
          observacoes,
          tipo,
          status,
          projetoId,
          valorAprovado,
          contrapartida,
          inicioVigencia,
          fimVigencia,
          detalhes,
        },
      });
      await router.invalidate();
      toast.success("Fonte de financiamento cadastrada com sucesso");
      navigate({ to: "/financiamento" });
    } catch {
      toast.error("Erro ao cadastrar financiamento");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageTitle
        title="Nova Fonte de Financiamento"
        subtitle="Registre um edital, incentivo fiscal ou fomento vinculado ao portfólio"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/financiamento"><ArrowLeft className="mr-1 h-4 w-4" />Voltar</Link>
            </Button>
            <Button form="novo-fin" type="submit" disabled={saving} className="bg-primary-gradient shadow-elevated">
              <Save className="mr-1 h-4 w-4" /> {saving ? "Salvando..." : "Salvar financiamento"}
            </Button>
          </>
        }
      />

      <form id="novo-fin" onSubmit={submit} className="grid gap-4">
        <Card className="border-border/60 shadow-card">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" />
                Importar PDF de Fomento / Edital (opcional)
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Envie um PDF (ex.: ficha ABGi / chamada FAPESP, FINEP, BNDES) para preencher automaticamente os dados do fomento.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={parsingPdf}
              onClick={() => pdfInputRef.current?.click()}
            >
              {parsingPdf ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-1.5 h-4 w-4" />
              )}
              {parsingPdf ? "Lendo PDF..." : "Selecionar PDF"}
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => handlePdfSelect(e.target.files?.[0])}
            />
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handlePdfSelect(e.dataTransfer.files?.[0]);
              }}
              onClick={() => pdfInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/20 px-6 py-6 text-center transition hover:border-primary/50 hover:bg-muted/40"
            >
              <FileText className="mb-2 h-7 w-7 text-primary" />
              <p className="text-sm font-medium text-foreground">
                {pdfFileName
                  ? `PDF importado: ${pdfFileName}`
                  : "Clique ou arraste o PDF do edital / chamada aqui"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Extrai programa, tipo de apoio, valores mín./máx., TRL, data limite, objetivo, tecnologias e elegibilidade.
              </p>
            </div>

            {detalhes && (
              <div className="grid gap-3 rounded-lg border border-border/60 bg-muted/30 p-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                {detalhes.organizacoesApoiadas && (
                  <div>
                    <span className="text-muted-foreground">Organizações apoiadas</span>
                    <p className="font-medium text-foreground">{detalhes.organizacoesApoiadas}</p>
                  </div>
                )}
                {detalhes.tipoApoio && (
                  <div>
                    <span className="text-muted-foreground">Tipo de apoio</span>
                    <p className="font-medium text-foreground">{detalhes.tipoApoio}</p>
                  </div>
                )}
                {(detalhes.valorMinimoApoiado != null || detalhes.valorMaximoApoiado != null) && (
                  <div>
                    <span className="text-muted-foreground">Faixa apoiada</span>
                    <p className="font-medium text-foreground">
                      {detalhes.valorMinimoApoiado != null ? formatBRL(detalhes.valorMinimoApoiado) : "—"} a{" "}
                      {detalhes.valorMaximoApoiado != null ? formatBRL(detalhes.valorMaximoApoiado) : "—"}
                    </p>
                  </div>
                )}
                {(detalhes.trlMin || detalhes.trlMax) && (
                  <div>
                    <span className="text-muted-foreground">TRL</span>
                    <p className="font-medium text-foreground">
                      {detalhes.trlMin || "—"} / {detalhes.trlMax || "—"}
                    </p>
                  </div>
                )}
                {detalhes.dataLimite && (
                  <div>
                    <span className="text-muted-foreground">Data limite</span>
                    <p className="font-medium text-foreground">{detalhes.dataLimite}</p>
                  </div>
                )}
                {detalhes.tecnologiasTendencia && detalhes.tecnologiasTendencia.length > 0 && (
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground">Tecnologias tendência</span>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {detalhes.tecnologiasTendencia.map((t) => (
                        <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {((detalhes.paisesElegiveis && detalhes.paisesElegiveis.length > 0) ||
                  (detalhes.regioesElegiveis && detalhes.regioesElegiveis.length > 0)) && (
                  <div>
                    <span className="text-muted-foreground">Elegibilidade geográfica</span>
                    <p className="font-medium text-foreground">
                      {[...(detalhes.paisesElegiveis ?? []), ...(detalhes.regioesElegiveis ?? [])].join(" · ")}
                    </p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Identificação</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="prog">Programa / Edital <span className="text-destructive">*</span></Label>
              <Input id="prog" required value={programa} onChange={(e) => setPrograma(e.target.value)} placeholder="Ex.: FINEP Inovação Contínua 2026" />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="obs">Descrição / Observações</Label>
              <Textarea id="obs" rows={3} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Objeto do fomento, contrapartidas e obrigações" />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo <span className="text-destructive">*</span></Label>
              <Select value={tipo} onValueChange={(v) => setTipo(v as Funding["tipo"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Público">Público</SelectItem>
                  <SelectItem value="Privado">Privado</SelectItem>
                  <SelectItem value="Incentivo Fiscal">Incentivo Fiscal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status <span className="text-destructive">*</span></Label>
              <Select value={status} onValueChange={(v) => setStatus(v as Funding["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Vigente">Vigente</SelectItem>
                  <SelectItem value="Em análise">Em análise</SelectItem>
                  <SelectItem value="Encerrado">Encerrado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Vínculo e valores</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <Label>Projeto vinculado</Label>
              <Select
                value={projetoId || NO_PROJECT_VALUE}
                onValueChange={(v) => setProjetoId(v === NO_PROJECT_VALUE ? "" : v)}
              >
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue placeholder="Nenhum projeto vinculado (opcional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_PROJECT_VALUE}>Nenhum projeto vinculado</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="valor">Valor aprovado (R$) <span className="text-destructive">*</span></Label>
              <Input id="valor" required type="number" min={0} step={1000} value={valorAprovado} onChange={(e) => setValorAprovado(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contrapartida">Contrapartida (%)</Label>
              <Input
                id="contrapartida"
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={contrapartida}
                onChange={(e) => setContrapartida(Math.max(0, Math.min(100, Number(e.target.value))))}
              />
              {valorAprovado > 0 && contrapartida > 0 && (
                <p className="text-xs text-muted-foreground">
                  Equivalente a {formatBRL((valorAprovado * contrapartida) / 100)}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Vigência</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ini">Início da vigência <span className="text-destructive">*</span></Label>
              <Input id="ini" type="date" required value={inicioVigencia} onChange={(e) => setInicioVigencia(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fim">Fim da vigência</Label>
              <Input id="fim" type="date" value={fimVigencia} onChange={(e) => setFimVigencia(e.target.value)} />
            </div>
          </CardContent>
        </Card>
      </form>
    </>
  );
}
