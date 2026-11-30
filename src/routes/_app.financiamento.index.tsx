import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageTitle } from "@/components/app-shell";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  deleteFundingFn,
  getPortfolioDatabaseFn,
  updateFundingFn,
} from "@/lib/portfolio.functions";
import { formatBRL, type Funding } from "@/lib/types";
import { Plus, Pencil, Trash2, TrendingUp, FileText, Upload } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/financiamento/")({
  head: () => ({
    meta: [
      { title: "Fontes de Financiamento · Gestão de Portfólio Inteligente" },
      { name: "description", content: "Visão consolidada de fomentos, incentivos fiscais e vigências do portfólio." },
    ],
  }),
  loader: () => getPortfolioDatabaseFn(),
  component: Financiamento,
});

const NO_PROJECT_VALUE = "__none__";

function Financiamento() {
  const router = useRouter();
  const { fundings, projects } = Route.useLoaderData();
  const [tipo, setTipo] = useState<"todos" | Funding["tipo"]>("todos");
  const [status, setStatus] = useState<"todos" | Funding["status"]>("todos");

  const [editing, setEditing] = useState<Funding | null>(null);
  const [viewing, setViewing] = useState<Funding | null>(null);
  const [editPrograma, setEditPrograma] = useState("");
  const [editTipo, setEditTipo] = useState<Funding["tipo"]>("Público");
  const [editStatus, setEditStatus] = useState<Funding["status"]>("Vigente");
  const [editProjetoId, setEditProjetoId] = useState("");
  const [editValor, setEditValor] = useState(0);
  const [editContrapartida, setEditContrapartida] = useState(0);
  const [editVigencia, setEditVigencia] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(
    () =>
      fundings.filter(
        (f) => (tipo === "todos" || f.tipo === tipo) && (status === "todos" || f.status === status),
      ),
    [fundings, tipo, status],
  );

  const totalVigente = fundings.filter((f) => f.status === "Vigente").reduce((s, f) => s + f.valorAprovado, 0);
  const totalAnalise = fundings.filter((f) => f.status === "Em análise").reduce((s, f) => s + f.valorAprovado, 0);
  const totalIncentivo = fundings.filter((f) => f.tipo === "Incentivo Fiscal").reduce((s, f) => s + f.valorAprovado, 0);

  const statusCls: Record<Funding["status"], string> = {
    Vigente: "bg-success/15 text-success",
    "Em análise": "bg-warning/15 text-warning",
    Encerrado: "bg-muted text-muted-foreground",
  };

  function openEdit(f: Funding) {
    setEditing(f);
    setEditPrograma(f.programa);
    setEditTipo(f.tipo);
    setEditStatus(f.status);
    setEditProjetoId(f.projetoId ?? "");
    setEditValor(f.valorAprovado);
    setEditContrapartida(f.contrapartida ?? 0);
    setEditVigencia(f.vigencia);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await updateFundingFn({
        data: {
          id: editing.id,
          programa: editPrograma,
          tipo: editTipo,
          status: editStatus,
          projetoId: editProjetoId,
          valorAprovado: editValor,
          contrapartida: editContrapartida,
          vigencia: editVigencia,
        },
      });
      await router.invalidate();
      toast.success("Financiamento atualizado");
      setEditing(null);
    } catch {
      toast.error("Erro ao atualizar financiamento");
    } finally {
      setSaving(false);
    }
  }

  async function removeFunding(id: string) {
    try {
      await deleteFundingFn({ data: id });
      await router.invalidate();
      toast.success("Financiamento removido");
    } catch {
      toast.error("Erro ao remover financiamento");
    }
  }

  return (
    <>
      <PageTitle
        title="Fontes de Financiamento"
        subtitle="Fomentos, incentivos fiscais e vigências consolidados"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/financiamento/novo"><Upload className="mr-1 h-4 w-4" /> Importar PDF</Link>
            </Button>
            <Button asChild className="bg-primary-gradient shadow-elevated">
              <Link to="/financiamento/novo"><Plus className="mr-1 h-4 w-4" /> Novo financiamento</Link>
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-3">
        {[
          { label: "Vigente", value: totalVigente, tone: "text-success" },
          { label: "Em análise", value: totalAnalise, tone: "text-warning" },
          { label: "Incentivos fiscais", value: totalIncentivo, tone: "text-primary" },
        ].map((k) => (
          <Card key={k.label} className="border-border/60 shadow-card">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs uppercase text-muted-foreground">{k.label}</p>
                <p className={`mt-1 text-2xl font-semibold ${k.tone}`}>{formatBRL(k.value)}</p>
              </div>
              <TrendingUp className={`h-6 w-6 ${k.tone}`} />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mb-4 border-border/60 shadow-card">
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Tipo</label>
            <Select value={tipo} onValueChange={(v) => setTipo(v as typeof tipo)}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="Público">Público</SelectItem>
                <SelectItem value="Privado">Privado</SelectItem>
                <SelectItem value="Incentivo Fiscal">Incentivo Fiscal</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Status</label>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="Vigente">Vigente</SelectItem>
                <SelectItem value="Em análise">Em análise</SelectItem>
                <SelectItem value="Encerrado">Encerrado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Programa / Edital</TableHead>
                <TableHead>Projeto</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Vigência</TableHead>
                <TableHead className="text-right">Valor aprovado</TableHead>
                <TableHead className="text-right">Contrapartida</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((f) => {
                const projeto = projects.find((p) => p.id === f.projetoId);
                return (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">{f.programa}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {f.projetoId ? (projeto?.nome ?? f.projetoId) : "Sem projeto vinculado"}
                    </TableCell>
                    <TableCell><Badge variant="secondary">{f.tipo}</Badge></TableCell>
                    <TableCell className="text-sm">{f.vigencia}</TableCell>
                    <TableCell className="text-right font-semibold">{formatBRL(f.valorAprovado)}</TableCell>
                    <TableCell className="text-right text-sm">{f.contrapartida ?? 0}%</TableCell>
                    <TableCell><Badge className={statusCls[f.status]}>{f.status}</Badge></TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {(f.observacoes || f.detalhes) && (
                          <Button variant="ghost" size="icon" onClick={() => setViewing(f)} aria-label="Ver detalhes do fomento">
                            <FileText className="h-4 w-4 text-primary" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => openEdit(f)} aria-label="Editar financiamento">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => removeFunding(f.id)} aria-label="Remover financiamento">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    Nenhum financiamento encontrado para os filtros aplicados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Editar financiamento</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveEdit} className="min-w-0 space-y-4">
            <div className="space-y-1.5">
              <Label>Programa / Edital</Label>
              <Input value={editPrograma} onChange={(e) => setEditPrograma(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Projeto vinculado</Label>
              <Select
                value={editProjetoId || NO_PROJECT_VALUE}
                onValueChange={(v) => setEditProjetoId(v === NO_PROJECT_VALUE ? "" : v)}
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Tipo</Label>
                <Select value={editTipo} onValueChange={(v) => setEditTipo(v as Funding["tipo"])}>
                  <SelectTrigger className="w-full min-w-0"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Público">Público</SelectItem>
                    <SelectItem value="Privado">Privado</SelectItem>
                    <SelectItem value="Incentivo Fiscal">Incentivo Fiscal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={editStatus} onValueChange={(v) => setEditStatus(v as Funding["status"])}>
                  <SelectTrigger className="w-full min-w-0"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Vigente">Vigente</SelectItem>
                    <SelectItem value="Em análise">Em análise</SelectItem>
                    <SelectItem value="Encerrado">Encerrado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Valor aprovado (R$)</Label>
                <Input type="number" min={0} step={1000} value={editValor} onChange={(e) => setEditValor(Number(e.target.value))} required />
              </div>
              <div className="space-y-1.5">
                <Label>Contrapartida (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={editContrapartida}
                  onChange={(e) => setEditContrapartida(Math.max(0, Math.min(100, Number(e.target.value))))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Vigência</Label>
                <Input value={editVigencia} onChange={(e) => setEditVigencia(e.target.value)} required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button type="submit" disabled={saving} className="bg-primary-gradient">
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={viewing !== null} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{viewing?.programa}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-4 text-sm">
              {viewing.detalhes && (
                <div className="grid gap-3 rounded-lg border border-border/60 bg-muted/30 p-3 text-xs sm:grid-cols-2">
                  {viewing.detalhes.organizacoesApoiadas && (
                    <div>
                      <span className="text-muted-foreground">Organizações apoiadas</span>
                      <p className="font-medium text-foreground">{viewing.detalhes.organizacoesApoiadas}</p>
                    </div>
                  )}
                  {viewing.detalhes.tipoApoio && (
                    <div>
                      <span className="text-muted-foreground">Tipo de apoio</span>
                      <p className="font-medium text-foreground">{viewing.detalhes.tipoApoio}</p>
                    </div>
                  )}
                  {(viewing.detalhes.valorMinimoApoiado != null || viewing.detalhes.valorMaximoApoiado != null) && (
                    <div>
                      <span className="text-muted-foreground">Faixa apoiada</span>
                      <p className="font-medium text-foreground">
                        {viewing.detalhes.valorMinimoApoiado != null ? formatBRL(viewing.detalhes.valorMinimoApoiado) : "—"} a{" "}
                        {viewing.detalhes.valorMaximoApoiado != null ? formatBRL(viewing.detalhes.valorMaximoApoiado) : "—"}
                      </p>
                    </div>
                  )}
                  {(viewing.detalhes.trlMin || viewing.detalhes.trlMax) && (
                    <div>
                      <span className="text-muted-foreground">TRL</span>
                      <p className="font-medium text-foreground">
                        {viewing.detalhes.trlMin || "—"} / {viewing.detalhes.trlMax || "—"}
                      </p>
                    </div>
                  )}
                  {viewing.detalhes.dataLimite && (
                    <div>
                      <span className="text-muted-foreground">Data limite</span>
                      <p className="font-medium text-foreground">{viewing.detalhes.dataLimite}</p>
                    </div>
                  )}
                  {viewing.detalhes.fonteArquivo && (
                    <div>
                      <span className="text-muted-foreground">Arquivo importado</span>
                      <p className="font-medium text-foreground">{viewing.detalhes.fonteArquivo}</p>
                    </div>
                  )}
                  {viewing.detalhes.tecnologiasTendencia && viewing.detalhes.tecnologiasTendencia.length > 0 && (
                    <div className="sm:col-span-2">
                      <span className="text-muted-foreground">Tecnologias tendência</span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {viewing.detalhes.tecnologiasTendencia.map((t) => (
                          <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {((viewing.detalhes.paisesElegiveis && viewing.detalhes.paisesElegiveis.length > 0) ||
                    (viewing.detalhes.regioesElegiveis && viewing.detalhes.regioesElegiveis.length > 0)) && (
                    <div className="sm:col-span-2">
                      <span className="text-muted-foreground">Elegibilidade geográfica</span>
                      <p className="font-medium text-foreground">
                        {[...(viewing.detalhes.paisesElegiveis ?? []), ...(viewing.detalhes.regioesElegiveis ?? [])].join(" · ")}
                      </p>
                    </div>
                  )}
                </div>
              )}
              {viewing.observacoes && (
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Descrição / Observações</Label>
                  <p className="whitespace-pre-wrap rounded-lg border border-border/60 bg-background p-3 text-xs leading-relaxed text-foreground">
                    {viewing.observacoes}
                  </p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setViewing(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
