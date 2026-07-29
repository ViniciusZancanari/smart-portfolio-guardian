import { createFileRoute, Link, notFound } from "@tanstack/react-router";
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
  DialogTrigger,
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
  projects,
  statusLabel,
  activities as allActivities,
  esgGoals,
  fundings,
  formatBRL,
  type Activity,
} from "@/lib/mock-data";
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

export const Route = createFileRoute("/_app/projetos/$id")({
  head: ({ params }) => ({
    meta: [{ title: `${params.id} · Gestão de Portfólio Inteligente` }],
  }),
  loader: ({ params }) => {
    const project = projects.find((p) => p.id === params.id);
    if (!project) throw notFound();
    return { project };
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
  const data = Route.useLoaderData() as { project: (typeof projects)[number] };
  const p = data.project;
  const [activities, setActivities] = useState<Activity[]>(
    allActivities.filter((a) => a.projetoId === p.id)
  );
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);

  const projectFundings = fundings.filter((f) => f.projetoId === p.id);
  const projectGoals = esgGoals.filter((g) => g.projetosVinculados.includes(p.id));

  function openActivity(a?: Activity) {
    setEditing(a ?? null);
    setOpen(true);
  }

  function saveActivity(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      nome: String(fd.get("nome") ?? ""),
      responsavel: String(fd.get("responsavel") ?? ""),
      inicio: String(fd.get("inicio") ?? ""),
      fim: String(fd.get("fim") ?? ""),
      status: String(fd.get("status") ?? "planejada") as Activity["status"],
    };
    if (editing) {
      setActivities((xs) => xs.map((x) => (x.id === editing.id ? { ...x, ...data } : x)));
      toast.success("Atividade atualizada");
    } else {
      setActivities((xs) => [
        ...xs,
        { id: `A${Date.now()}`, projetoId: p.id, ...data },
      ]);
      toast.success("Atividade adicionada");
    }
    setOpen(false);
  }

  function removeActivity(id: string) {
    setActivities((xs) => xs.filter((x) => x.id !== id));
    toast.success("Atividade removida");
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
            <Button variant="outline"><Archive className="mr-1 h-4 w-4" /> Arquivar</Button>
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
          <TabsTrigger value="atividades">Atividades ({activities.length})</TabsTrigger>
          <TabsTrigger value="financiamento">Financiamentos ({projectFundings.length})</TabsTrigger>
          <TabsTrigger value="esg">Metas ESG ({projectGoals.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card className="border-border/60 shadow-card lg:col-span-2">
            <CardHeader><CardTitle className="text-base">Descrição</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="text-muted-foreground">{p.descricao}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Info label="Responsável técnico" value={p.responsavelTecnico} />
                <Info label="Responsável institucional" value={p.responsavelInstitucional} />
                <Info label="Área" value={p.area} />
                <Info label="Conta contábil" value={p.contaContabil} />
                <Info label="Código do projeto" value={p.codigo} />
                <Info label="Propriedade intelectual" value={p.propriedadeIntelectual ? "Sim" : "Não"} />
                <Info label="Prioridade para a empresa" value={p.prioridade ? "Sim" : "Não"} />
                <Info label="Ganho mensal" value={formatBRL(p.ganhoMensal)} />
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

          <Card className="border-border/60 shadow-card">
            <CardHeader><CardTitle className="text-base">Aderência ESG</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {[
                { label: "Ambiental (E)", v: p.esg.ambiental },
                { label: "Social (S)", v: p.esg.social },
                { label: "Governança (G)", v: p.esg.governanca },
              ].map((x) => (
                <div key={x.label}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-muted-foreground">{x.label}</span>
                    <span className="font-semibold text-foreground">{x.v}</span>
                  </div>
                  <Progress value={x.v} />
                </div>
              ))}
              <div className="mt-4 space-y-2 rounded-lg bg-muted/50 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">PD&amp;I (IA)</span>
                  <span className="font-medium">{p.pdi ? "Sim" : "Não"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Lei do Bem</span>
                  <span className="font-medium capitalize">{p.leiDoBem}</span>
                </div>
              </div>
            </CardContent>
          </Card>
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
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild><span /></DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar atividade" : "Nova atividade"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveActivity} className="space-y-3">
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
              <Select name="status" defaultValue={editing?.status ?? "planejada"}>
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
              <Button type="submit" className="bg-primary-gradient">Salvar</Button>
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
