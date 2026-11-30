import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageTitle } from "@/components/app-shell";
import type { CompanyGoalCategory, EsgGoal, Project } from "@/lib/types";
import { ArrowLeft, DollarSign, Gauge, Leaf, Link2, Pencil, Plus, Rocket, Save, Scale, Trash2, Users, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";

export const esgCategories: Record<EsgGoal["dimensao"], GoalCategoryMeta> = {
  E: { label: "Ambiental", icon: Leaf, cls: "bg-success/15 text-success" },
  S: { label: "Social", icon: Users, cls: "bg-info/15 text-info" },
  G: { label: "Governança", icon: Scale, cls: "bg-primary/15 text-primary" },
};

export const esgCategoryOrder = ["E", "S", "G"] as const;

export const companyCategories: Record<CompanyGoalCategory, GoalCategoryMeta> = {
  Financeira: { label: "Financeira", icon: DollarSign, cls: "bg-success/15 text-success" },
  Operacional: { label: "Operacional", icon: Gauge, cls: "bg-info/15 text-info" },
  Inovação: { label: "Inovação", icon: Rocket, cls: "bg-primary/15 text-primary" },
};

export const companyCategoryOrder = ["Financeira", "Operacional", "Inovação"] as const;

export type GoalCategoryMeta = {
  label: string;
  icon: LucideIcon;
  cls: string;
};

export type GoalRecord<TCategory extends string> = {
  id: string;
  titulo: string;
  descricao?: string;
  category: TCategory;
  prazo: string;
  baseline?: number;
  alvo?: number;
  progresso: number;
  projetosVinculados: string[];
  indicador: string;
};

type GoalsListViewProps<TCategory extends string> = {
  title: string;
  subtitle: string;
  newTo: "/metas/nova" | "/metas-empresa/nova";
  categoryFilterLabel: string;
  allCategoriesLabel: string;
  editDialogTitle: string;
  emptyText: string;
  updateSuccessText: string;
  updateErrorText: string;
  deleteSuccessText: string;
  deleteErrorText: string;
  categories: Record<TCategory, GoalCategoryMeta>;
  categoryOrder: readonly TCategory[];
  goals: GoalRecord<TCategory>[];
  projects: Project[];
  onSave: (payload: {
    id: string;
    titulo: string;
    category: TCategory;
    indicador: string;
    prazo: string;
    progresso: number;
    projetosVinculados: string[];
  }) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
};

export function GoalsListView<TCategory extends string>({
  title,
  subtitle,
  newTo,
  categoryFilterLabel,
  allCategoriesLabel,
  editDialogTitle,
  emptyText,
  updateSuccessText,
  updateErrorText,
  deleteSuccessText,
  deleteErrorText,
  categories,
  categoryOrder,
  goals,
  projects,
  onSave,
  onDelete,
}: GoalsListViewProps<TCategory>) {
  const router = useRouter();
  const [catFilter, setCatFilter] = useState<"todos" | TCategory>("todos");
  const [prazo, setPrazo] = useState<"todos" | "curto" | "medio" | "longo">("todos");

  const [editing, setEditing] = useState<GoalRecord<TCategory> | null>(null);
  const [editTitulo, setEditTitulo] = useState("");
  const [editCategory, setEditCategory] = useState<TCategory>(categoryOrder[0]);
  const [editIndicador, setEditIndicador] = useState("");
  const [editPrazo, setEditPrazo] = useState("");
  const [editProgresso, setEditProgresso] = useState(0);
  const [editVinculos, setEditVinculos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return goals.filter((g) => {
      if (catFilter !== "todos" && g.category !== catFilter) return false;
      const y = parseInt(g.prazo.slice(0, 4), 10);
      if (prazo === "curto" && y > 2027) return false;
      if (prazo === "medio" && (y < 2028 || y > 2029)) return false;
      if (prazo === "longo" && y < 2030) return false;
      return true;
    });
  }, [goals, catFilter, prazo]);

  function openEdit(g: GoalRecord<TCategory>) {
    setEditing(g);
    setEditTitulo(g.titulo);
    setEditCategory(g.category);
    setEditIndicador(g.indicador);
    setEditPrazo(g.prazo);
    setEditProgresso(g.progresso);
    setEditVinculos(g.projetosVinculados);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await onSave({
        id: editing.id,
        titulo: editTitulo,
        category: editCategory,
        indicador: editIndicador,
        prazo: editPrazo,
        progresso: editProgresso,
        projetosVinculados: editVinculos,
      });
      await router.invalidate();
      toast.success(updateSuccessText);
      setEditing(null);
    } catch {
      toast.error(updateErrorText);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await onDelete(id);
      await router.invalidate();
      toast.success(deleteSuccessText);
    } catch {
      toast.error(deleteErrorText);
    }
  }

  return (
    <>
      <PageTitle
        title={title}
        subtitle={subtitle}
        actions={
          <Button asChild className="bg-primary-gradient shadow-elevated">
            <Link to={newTo}><Plus className="mr-1 h-4 w-4" /> Nova meta</Link>
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-3">
        {categoryOrder.map((key) => {
          const meta = categories[key];
          const Icon = meta.icon;
          const count = goals.filter((g) => g.category === key).length;
          return (
            <Card key={key} className="border-border/60 shadow-card">
              <CardContent className="flex items-center gap-3 p-4">
                <div className={`rounded-lg p-2 ${meta.cls}`}><Icon className="h-5 w-5" /></div>
                <div>
                  <p className="text-xs uppercase text-muted-foreground">{meta.label}</p>
                  <p className="text-xl font-semibold">{count} {count === 1 ? "meta" : "metas"}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mb-4 border-border/60 shadow-card">
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">{categoryFilterLabel}</label>
            <Select value={catFilter} onValueChange={(v) => setCatFilter(v as typeof catFilter)}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">{allCategoriesLabel}</SelectItem>
                {categoryOrder.map((key) => (
                  <SelectItem key={key} value={key}>{categories[key].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Prazo</label>
            <Select value={prazo} onValueChange={(v) => setPrazo(v as typeof prazo)}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="curto">Curto (≤ 2027)</SelectItem>
                <SelectItem value="medio">Médio (2028–2029)</SelectItem>
                <SelectItem value="longo">Longo (≥ 2030)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {filtered.map((g) => {
          const meta = categories[g.category];
          const Icon = meta.icon;
          const vincs = g.projetosVinculados.map((id) => projects.find((p) => p.id === id)?.nome ?? id);
          return (
            <Card key={g.id} className="border-border/60 shadow-card">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div className="flex items-center gap-3">
                  <div className={`rounded-lg p-2 ${meta.cls}`}><Icon className="h-5 w-5" /></div>
                  <div>
                    <CardTitle className="text-base">{g.titulo}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      Indicador: <b>{g.indicador}</b> · Prazo: <b>{g.prazo}</b>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Badge className={meta.cls}>{meta.label}</Badge>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(g)} aria-label="Editar meta">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(g.id)} aria-label="Remover meta">
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-muted-foreground">Progresso</span>
                    <span className="font-semibold">{g.progresso}%</span>
                  </div>
                  <Progress value={g.progresso} />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Link2 className="h-3 w-3" />
                  <span>Projetos vinculados:</span>
                  {vincs.length > 0 ? (
                    vincs.map((v) => <Badge key={v} variant="secondary" className="text-[10px]">{v}</Badge>)
                  ) : (
                    <span>Nenhum</span>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
        {filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
            {emptyText}
          </div>
        )}
      </div>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editDialogTitle}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveEdit} className="space-y-3">
            <div className="space-y-1.5">
              <Label>Título</Label>
              <Input value={editTitulo} onChange={(e) => setEditTitulo(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{categoryFilterLabel}</Label>
                <Select value={editCategory} onValueChange={(v) => setEditCategory(v as TCategory)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {categoryOrder.map((key) => (
                      <SelectItem key={key} value={key}>{categories[key].label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Progresso (%)</Label>
                <Input type="number" min={0} max={100} value={editProgresso} onChange={(e) => setEditProgresso(Number(e.target.value))} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Indicador</Label>
                <Input value={editIndicador} onChange={(e) => setEditIndicador(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Prazo (AAAA-MM)</Label>
                <Input type="month" value={editPrazo} onChange={(e) => setEditPrazo(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Projetos vinculados</Label>
              <div className="flex flex-wrap gap-1.5">
                {editVinculos.map((id) => {
                  const p = projects.find((x) => x.id === id);
                  return (
                    <Badge key={id} variant="secondary" className="gap-1">
                      {p?.nome ?? id}
                      <button type="button" onClick={() => setEditVinculos((prev) => prev.filter((x) => x !== id))}>
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  );
                })}
              </div>
              <Select
                value=""
                onValueChange={(v) => v && !editVinculos.includes(v) && setEditVinculos((prev) => [...prev, v])}
              >
                <SelectTrigger><SelectValue placeholder="Vincular projeto..." /></SelectTrigger>
                <SelectContent>
                  {projects
                    .filter((p) => !editVinculos.includes(p.id))
                    .map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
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
    </>
  );
}

type NewGoalViewProps<TCategory extends string> = {
  title: string;
  subtitle: string;
  backTo: "/metas" | "/metas-empresa";
  categoryFieldLabel: string;
  placeholderTitulo: string;
  placeholderIndicador: string;
  successText: string;
  errorText: string;
  categories: Record<TCategory, GoalCategoryMeta>;
  categoryOrder: readonly TCategory[];
  projects: Project[];
  onCreate: (payload: {
    titulo: string;
    descricao: string;
    category: TCategory;
    indicador: string;
    baseline: number;
    alvo: number;
    prazo: string;
    progresso: number;
    projetosVinculados: string[];
  }) => Promise<unknown>;
};

export function NewGoalView<TCategory extends string>({
  title,
  subtitle,
  backTo,
  categoryFieldLabel,
  placeholderTitulo,
  placeholderIndicador,
  successText,
  errorText,
  categories,
  categoryOrder,
  projects,
  onCreate,
}: NewGoalViewProps<TCategory>) {
  const navigate = useNavigate();
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [category, setCategory] = useState<TCategory>(categoryOrder[0]);
  const [indicador, setIndicador] = useState("");
  const [baseline, setBaseline] = useState<number>(0);
  const [alvo, setAlvo] = useState<number>(100);
  const [prazo, setPrazo] = useState("2027-12");
  const [progresso, setProgresso] = useState<number>(0);
  const [vinculos, setVinculos] = useState<string[]>([]);

  function toggleVinculo(id: string) {
    setVinculos((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreate({
        titulo,
        descricao,
        category,
        indicador,
        baseline,
        alvo,
        prazo,
        progresso,
        projetosVinculados: vinculos,
      });
      await router.invalidate();
      toast.success(successText);
      navigate({ to: backTo });
    } catch {
      toast.error(errorText);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageTitle
        title={title}
        subtitle={subtitle}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to={backTo}><ArrowLeft className="mr-1 h-4 w-4" />Voltar</Link>
            </Button>
            <Button form="nova-meta-form" type="submit" disabled={saving} className="bg-primary-gradient shadow-elevated">
              <Save className="mr-1 h-4 w-4" /> {saving ? "Salvando..." : "Salvar meta"}
            </Button>
          </>
        }
      />

      <form id="nova-meta-form" onSubmit={submit} className="grid gap-4">
        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Definição</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="titulo">Título da meta <span className="text-destructive">*</span></Label>
              <Input id="titulo" required value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder={placeholderTitulo} />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="desc">Descrição</Label>
              <Textarea id="desc" rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Contexto, escopo e método de apuração" />
            </div>
            <div className="space-y-1.5">
              <Label>{categoryFieldLabel} <span className="text-destructive">*</span></Label>
              <Select value={category} onValueChange={(v) => setCategory(v as TCategory)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categoryOrder.map((key) => (
                    <SelectItem key={key} value={key}>{categories[key].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="indicador">Indicador <span className="text-destructive">*</span></Label>
              <Input id="indicador" required value={indicador} onChange={(e) => setIndicador(e.target.value)} placeholder={placeholderIndicador} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Metas e prazo</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="baseline">Baseline</Label>
              <Input id="baseline" type="number" value={baseline} onChange={(e) => setBaseline(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="alvo">Valor-alvo <span className="text-destructive">*</span></Label>
              <Input id="alvo" required type="number" value={alvo} onChange={(e) => setAlvo(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="progresso">Progresso inicial (%)</Label>
              <Input id="progresso" type="number" min={0} max={100} value={progresso} onChange={(e) => setProgresso(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prazo">Prazo (AAAA-MM) <span className="text-destructive">*</span></Label>
              <Input id="prazo" required type="month" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Projetos vinculados</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {vinculos.map((id) => {
                const p = projects.find((x) => x.id === id);
                return (
                  <Badge key={id} variant="secondary" className="gap-1">
                    {p?.nome ?? id}
                    <button type="button" onClick={() => toggleVinculo(id)}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                );
              })}
              {vinculos.length === 0 && (
                <p className="text-xs text-muted-foreground">Nenhum projeto selecionado</p>
              )}
            </div>
            <Select value="" onValueChange={(v) => v && toggleVinculo(v)}>
              <SelectTrigger><SelectValue placeholder="Adicionar projeto…" /></SelectTrigger>
              <SelectContent>
                {projects
                  .filter((p) => !vinculos.includes(p.id))
                  .map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </form>
    </>
  );
}
