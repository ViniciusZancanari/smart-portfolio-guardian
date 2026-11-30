import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageTitle } from "@/components/app-shell";
import {
  archiveProjectFn,
  deleteActivityFn,
  getProjectBundleFn,
  saveActivityFn,
} from "@/lib/portfolio.functions";
import {
  formatBRL,
  leiDoBemLabel,
  statusLabel,
  type Activity,
} from "@/lib/types";
import {
  ArrowLeft,
  Pencil,
  Archive,
  Plus,
  Trash2,
  Calendar,
  User,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/projetos/$id/")({
  head: ({ params }) => ({
    meta: [{ title: `${params.id} · Gestão de Portfólio Inteligente` }],
  }),
  loader: async ({ params }: { params: { id: string } }) => {
    const bundle = await getProjectBundleFn({ data: params.id });
    if (!bundle) throw notFound();
    return bundle;
  },
  notFoundComponent: () => (
    <div className="p-12 text-center">
      <h2 className="text-xl font-semibold">Projeto não encontrado</h2>
      <Button asChild className="mt-4"><Link to="/projetos">Voltar aos projetos</Link></Button>
    </div>
  ),
  component: ProjetoDetalhe,
});

const activityStatusMeta: Record<Activity["status"], { label: string; icon: typeof CheckCircle2; cls: string }> = {
  planejada: { label: "Planejada", icon: Clock, cls: "text-muted-foreground bg-muted" },
  em_andamento: { label: "Em andamento", icon: Clock, cls: "text-info bg-info/15" },
  concluida: { label: "Concluída", icon: CheckCircle2, cls: "text-success bg-success/15" },
  atrasada: { label: "Atrasada", icon: AlertCircle, cls: "text-destructive bg-destructive/15" },
};

function ProjetoDetalhe() {
  const router = useRouter();
  const {
    project: p,
    activities,
    fundings: projectFundings,
    goals: projectGoals,
    companyGoals: projectCompanyGoals,
  } = Route.useLoaderData();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [activityStatus, setActivityStatus] = useState<Activity["status"]>("planejada");
  const [savingActivity, setSavingActivity] = useState(false);

  function openActivity(a?: Activity) {
    setEditing(a ?? null);
    setActivityStatus(a?.status ?? "planejada");
    setOpen(true);
  }

  async function saveActivity(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingActivity(true);
    const fd = new FormData(e.currentTarget);
    try {
      await saveActivityFn({
        data: {
          id: editing?.id,
          projetoId: p.id,
          nome: String(fd.get("nome") ?? ""),
          responsavel: String(fd.get("responsavel") ?? ""),
          inicio: String(fd.get("inicio") ?? ""),
          fim: String(fd.get("fim") ?? ""),
          status: activityStatus,
        },
      });
      await router.invalidate();
      toast.success(editing ? "Atividade atualizada" : "Atividade adicionada");
      setOpen(false);
    } catch {
      toast.error("Não foi possível salvar a atividade");
    } finally {
      setSavingActivity(false);
    }
  }

  async function removeActivity(id: string) {
    try {
      await deleteActivityFn({ data: id });
      await router.invalidate();
      toast.success("Atividade removida");
    } catch {
      toast.error("Não foi possível remover a atividade");
    }
  }

  async function arquivarProjeto() {
    try {
      await archiveProjectFn({ data: p.id });
      await router.invalidate();
      toast.success("Projeto arquivado");
    } catch {
      toast.error("Não foi possível arquivar o projeto");
    }
  }

  return (
    <>
      <PageTitle
        title={p.nome}
        subtitle={`${p.id} · ${p.area}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/projetos"><ArrowLeft className="mr-1 h-4 w-4" /> Voltar</Link>
            </Button>
            <Button
              variant="outline"
              onClick={arquivarProjeto}
              disabled={p.status === "encerrado"}
            >
              <Archive className="mr-1 h-4 w-4" /> {p.status === "encerrado" ? "Arquivado" : "Arquivar"}
            </Button>
            <Button asChild className="bg-primary-gradient shadow-elevated">
              <Link to="/projetos/$id/editar" params={{ id: p.id }}><Pencil className="mr-1 h-4 w-4" /> Editar</Link>
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-4">
        {[
          { label: "Score", value: p.score, tone: "text-brand-gradient" },
          { label: "Status", value: statusLabel[p.status], tone: "text-foreground" },
          { label: "Payback", value: `${p.paybackMeses} meses`, tone: "text-foreground" },
          { label: "Custo total", value: formatBRL(p.custoTotal), tone: "text-foreground" },
        ].map((k) => (
          <Card key={k.label} className="border-border/60 shadow-card">
            <CardContent className="p-4">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{k.label}</p>
              <p className={`mt-1 text-2xl font-semibold ${k.tone}`}>{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="geral">
        <TabsList>
          <TabsTrigger value="geral">Informações gerais</TabsTrigger>
          <TabsTrigger value="leiDoBem">Ficha Lei do Bem</TabsTrigger>
          <TabsTrigger value="atividades">Atividades ({activities.length})</TabsTrigger>
          <TabsTrigger value="financiamento">Financiamentos ({projectFundings.length})</TabsTrigger>
          <TabsTrigger value="esg">Metas ESG ({projectGoals.length})</TabsTrigger>
          <TabsTrigger value="metasEmpresa">Metas da empresa ({projectCompanyGoals.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card className="border-border/60 shadow-card lg:col-span-3">
            <CardHeader><CardTitle className="text-base">Descrição</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="text-muted-foreground">{p.descricao}</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Info label="Responsável técnico" value={p.responsavelTecnico} />
                <Info label="Responsável institucional" value={p.responsavelInstitucional} />
                <Info label="Área" value={p.area} />
                <Info label="Conta contábil" value={p.contaContabil} />
                <Info label="Código do projeto" value={p.codigo} />
                <Info label="Propriedade intelectual" value={p.propriedadeIntelectual ? "Sim" : "Não"} />
                <Info label="Prioridade para a empresa" value={p.prioridade ? "Sim" : "Não"} />
                <Info label="PD&I (IA)" value={p.pdi ? "Sim" : "Não"} />
                <Info label="Lei do Bem" value={leiDoBemLabel[p.leiDoBem]} />
                <Info label="Ganho mensal" value={formatBRL(p.ganhoMensal)} />
                <Info label="Parceiros externos" value={p.parceiros || "—"} />
                <Info label="Atualizado em" value={p.atualizadoEm} />
              </div>
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Palavras-chave</p>
                <div className="flex flex-wrap gap-1">
                  {p.palavrasChave.map((k) => <Badge key={k} variant="secondary">{k}</Badge>)}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leiDoBem" className="mt-4 space-y-4">
          {p.leiDoBemDados ? (
            <>
              <Card className="border-border/60 shadow-card">
                <CardHeader><CardTitle className="text-base">Identificação, Contatos e Governança ABGi</CardTitle></CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Info label="ID Planilha" value={p.leiDoBemDados.idPlanilha || "—"} />
                  <Info label="#" value={p.leiDoBemDados.numeroSequencial || "—"} />
                  <Info label="Ano base" value={p.leiDoBemDados.anoBase || "—"} />
                  <Info label="Empresa Beneficiária" value={p.leiDoBemDados.empresaBeneficiaria || "—"} />
                  <Info label="Contato resp. técnico" value={p.leiDoBemDados.contatoResponsavelTecnico || "—"} />
                  <Info label="Responsável financeiro" value={p.leiDoBemDados.responsavelFinanceiro || "—"} />
                  <Info label="Contato resp. financeiro" value={p.leiDoBemDados.contatoResponsavelFinanceiro || "—"} />
                  <Info label="Fase do projeto" value={p.leiDoBemDados.faseProjeto || "—"} />
                  <Info label="Início" value={p.dataInicio || "—"} />
                  <Info label="Fim" value={p.previsaoFim || "—"} />
                  <Info label="Técnico Abgi responsável" value={p.leiDoBemDados.tecnicoAbgiResponsavel || "—"} />
                  <Info label="Financeiro Abgi responsável" value={p.leiDoBemDados.financeiroAbgiResponsavel || "—"} />
                  <Info label="Valor total dos dispêndios" value={formatBRL(p.leiDoBemDados.valorTotalDispendios)} />
                  <Info label="Benefício Líquido" value={formatBRL(p.leiDoBemDados.beneficioLiquido)} />
                  <Info label="Agrupamento" value={p.leiDoBemDados.agrupamento || "—"} />
                  <Info label="Subgrupo agrupamento" value={p.leiDoBemDados.subgrupoAgrupamento || "—"} />
                  <div className="sm:col-span-2 lg:col-span-4">
                    <Info label="Adicionar ao texto do agrupamento" value={p.leiDoBemDados.adicionarTextoAgrupamento || "—"} />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/60 shadow-card">
                <CardHeader><CardTitle className="text-base">Conteúdo Técnico, Inovação e Resultados</CardTitle></CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <Info label="O que é?" value={p.leiDoBemDados.oQueE || "—"} />
                  <Info label="Elemento inovador" value={p.leiDoBemDados.elementoInovador || "—"} />
                  <Info label="Solução anterior ao desenvolvimento" value={p.leiDoBemDados.solucaoAnterior || "—"} />
                  <Info label="Detalhes técnicos" value={p.leiDoBemDados.detalhesTecnicos || "—"} />
                  <Info label="Desafio principal" value={p.leiDoBemDados.desafioPrincipal || "—"} />
                  <Info label="Solução proposta para o desafio" value={p.leiDoBemDados.solucaoProposta || "—"} />
                  <Info label="Atividades antes do ano base" value={p.leiDoBemDados.atividadesAntesAnoBase || "—"} />
                  <Info label="Atividades no ano base" value={p.leiDoBemDados.atividadesNoAnoBase || "—"} />
                  <Info label="Atividades planejadas para os próximos anos" value={p.leiDoBemDados.atividadesProximosAnos || "—"} />
                  <Info label="Resultados econômicos" value={p.leiDoBemDados.resultadosEconomicos || "—"} />
                  <Info label="Resultados de inovação" value={p.leiDoBemDados.resultadosInovacao || "—"} />
                  <Info label="Justificativa" value={p.leiDoBemDados.justificativa || "—"} />
                  <div className="md:col-span-2">
                    <Info label="Observações" value={p.leiDoBemDados.observacoes || "—"} />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/60 shadow-card">
                <CardHeader><CardTitle className="text-base">Classificação, TRL e Entrevistas Trimestrais</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Info label="Potencial" value={p.leiDoBemDados.potencial || "—"} />
                    <Info label="Atividade inovativa" value={p.leiDoBemDados.atividadeInovativa || "—"} />
                    <Info label="Tipo de inovação" value={p.leiDoBemDados.tipoInovacao || "—"} />
                    <Info label="Grau de inovação" value={p.leiDoBemDados.grauInovacao || "—"} />
                    <Info label="Amplitude da inovação" value={p.leiDoBemDados.amplitudeInovacao || "—"} />
                    <Info label="TRL Inicial" value={p.leiDoBemDados.trlInicial || "—"} />
                    <Info label="TRL Final" value={p.leiDoBemDados.trlFinal || "—"} />
                    <Info label="Justificativa TRL" value={p.leiDoBemDados.justificativaTrl || "—"} />
                  </div>
                  <div className="grid gap-3 md:grid-cols-4">
                    {[
                      {
                        tri: "1º Tri",
                        data: p.leiDoBemDados.dataEntrevista1Tri,
                        tentativas: p.leiDoBemDados.tentativas1Tri,
                        status: p.leiDoBemDados.statusEntrevista1Tri,
                        potencial: p.leiDoBemDados.potencial1Tri,
                      },
                      {
                        tri: "2º Tri",
                        data: p.leiDoBemDados.dataEntrevista2Tri,
                        tentativas: p.leiDoBemDados.tentativas2Tri,
                        status: p.leiDoBemDados.statusEntrevista2Tri,
                        potencial: p.leiDoBemDados.potencial2Tri,
                      },
                      {
                        tri: "3º Tri",
                        data: p.leiDoBemDados.dataEntrevista3Tri,
                        tentativas: p.leiDoBemDados.tentativas3Tri,
                        status: p.leiDoBemDados.statusEntrevista3Tri,
                        potencial: p.leiDoBemDados.potencial3Tri,
                      },
                      {
                        tri: "4º Tri",
                        data: p.leiDoBemDados.dataEntrevista4Tri,
                        tentativas: p.leiDoBemDados.tentativas4Tri,
                        status: p.leiDoBemDados.statusEntrevista4Tri,
                        potencial: p.leiDoBemDados.potencial4Tri,
                      },
                    ].map((t) => (
                      <div key={t.tri} className="rounded-lg border border-border/60 p-3 text-xs space-y-1">
                        <p className="font-semibold text-foreground">{t.tri}</p>
                        <p className="text-muted-foreground">Data: <b className="text-foreground">{t.data || "—"}</b></p>
                        <p className="text-muted-foreground">Tentativas: <b className="text-foreground">{t.tentativas || "—"}</b></p>
                        <p className="text-muted-foreground">Status: <b className="text-foreground">{t.status || "—"}</b></p>
                        <p className="text-muted-foreground">Potencial: <b className="text-foreground">{t.potencial || "—"}</b></p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="border-border/60 shadow-card">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                Este projeto foi cadastrado manualmente e não possui ficha estendida importada da planilha Lei do Bem.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="atividades" className="mt-4">
          <Card className="border-border/60 shadow-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Atividades</CardTitle>
                <p className="text-xs text-muted-foreground">Planejamento e execução do projeto</p>
              </div>
              <Button onClick={() => openActivity()} className="bg-primary-gradient shadow-elevated">
                <Plus className="mr-1 h-4 w-4" /> Nova atividade
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {activities.map((a) => {
                const meta = activityStatusMeta[a.status];
                const Icon = meta.icon;
                return (
                  <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border/60 p-3">
                    <div className={`rounded-md p-2 ${meta.cls}`}><Icon className="h-4 w-4" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{a.nome}</p>
                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><User className="h-3 w-3" />{a.responsavel}</span>
                        <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" />{a.inicio} → {a.fim}</span>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">{meta.label}</Badge>
                    <Button variant="ghost" size="icon" onClick={() => openActivity(a)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => removeActivity(a.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                );
              })}
              {activities.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma atividade cadastrada.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financiamento" className="mt-4">
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-0">
              <div className="divide-y">
                {projectFundings.map((f) => (
                  <div key={f.id} className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium">{f.programa}</p>
                      <p className="text-xs text-muted-foreground">{f.tipo} · Vigência {f.vigencia}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatBRL(f.valorAprovado)}</p>
                      <Badge variant="secondary" className="text-[10px]">{f.status}</Badge>
                    </div>
                  </div>
                ))}
                {projectFundings.length === 0 && (
                  <p className="p-8 text-center text-sm text-muted-foreground">Sem financiamentos vinculados.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="esg" className="mt-4">
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-0">
              <div className="divide-y">
                {projectGoals.map((g) => (
                  <div key={g.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{g.titulo}</p>
                        <p className="text-xs text-muted-foreground">Dimensão {g.dimensao} · Prazo {g.prazo}</p>
                      </div>
                      <p className="text-sm font-semibold">{g.progresso}%</p>
                    </div>
                    <Progress className="mt-2" value={g.progresso} />
                  </div>
                ))}
                {projectGoals.length === 0 && (
                  <p className="p-8 text-center text-sm text-muted-foreground">Sem metas vinculadas.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metasEmpresa" className="mt-4">
          <Card className="border-border/60 shadow-card">
            <CardContent className="p-0">
              <div className="divide-y">
                {projectCompanyGoals.map((g) => (
                  <div key={g.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{g.titulo}</p>
                        <p className="text-xs text-muted-foreground">{g.categoria} · Prazo {g.prazo}</p>
                      </div>
                      <p className="text-sm font-semibold">{g.progresso}%</p>
                    </div>
                    <Progress className="mt-2" value={g.progresso} />
                  </div>
                ))}
                {projectCompanyGoals.length === 0 && (
                  <p className="p-8 text-center text-sm text-muted-foreground">Sem metas da empresa vinculadas.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar atividade" : "Nova atividade"}</DialogTitle>
          </DialogHeader>
          <form key={editing?.id ?? "new"} onSubmit={saveActivity} className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nome</Label>
              <Input name="nome" defaultValue={editing?.nome ?? ""} required />
            </div>
            <div className="space-y-1.5">
              <Label>Responsável</Label>
              <Input name="responsavel" defaultValue={editing?.responsavel ?? ""} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Início</Label>
                <Input type="date" name="inicio" defaultValue={editing?.inicio ?? ""} required />
              </div>
              <div className="space-y-1.5">
                <Label>Fim</Label>
                <Input type="date" name="fim" defaultValue={editing?.fim ?? ""} required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={activityStatus} onValueChange={(v) => setActivityStatus(v as Activity["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planejada">Planejada</SelectItem>
                  <SelectItem value="em_andamento">Em andamento</SelectItem>
                  <SelectItem value="concluida">Concluída</SelectItem>
                  <SelectItem value="atrasada">Atrasada</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={savingActivity} className="bg-primary-gradient">
                {savingActivity ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground">{value}</p>
    </div>
  );
}
