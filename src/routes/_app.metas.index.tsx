import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageTitle } from "@/components/app-shell";
import { esgGoals, projects } from "@/lib/mock-data";
import { Plus, Leaf, Users, Scale, Link2 } from "lucide-react";

export const Route = createFileRoute("/_app/metas/")({
  head: () => ({
    meta: [
      { title: "Metas ESG · Gestão de Portfólio Inteligente" },
      { name: "description", content: "Metas ambientais, sociais e de governança vinculadas ao portfólio." },
    ],
  }),
  component: MetasEsg,
});

const dimensaoMeta = {
  E: { label: "Ambiental", icon: Leaf, cls: "bg-success/15 text-success" },
  S: { label: "Social", icon: Users, cls: "bg-info/15 text-info" },
  G: { label: "Governança", icon: Scale, cls: "bg-primary/15 text-primary" },
} as const;

function MetasEsg() {
  const [dim, setDim] = useState<"todos" | "E" | "S" | "G">("todos");
  const [prazo, setPrazo] = useState<"todos" | "curto" | "medio" | "longo">("todos");

  const filtered = useMemo(() => {
    return esgGoals.filter((g) => {
      if (dim !== "todos" && g.dimensao !== dim) return false;
      const y = parseInt(g.prazo.slice(0, 4), 10);
      if (prazo === "curto" && y > 2027) return false;
      if (prazo === "medio" && (y < 2028 || y > 2029)) return false;
      if (prazo === "longo" && y < 2030) return false;
      return true;
    });
  }, [dim, prazo]);

  const summary = {
    E: esgGoals.filter((g) => g.dimensao === "E").length,
    S: esgGoals.filter((g) => g.dimensao === "S").length,
    G: esgGoals.filter((g) => g.dimensao === "G").length,
  };

  return (
    <>
      <PageTitle
        title="Metas ESG"
        subtitle="Ambientais, Sociais e de Governança vinculadas aos projetos"
        actions={
          <Button asChild className="bg-primary-gradient shadow-elevated">
            <Link to="/metas/nova"><Plus className="mr-1 h-4 w-4" /> Nova meta</Link>
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-3">
        {(["E", "S", "G"] as const).map((d) => {
          const meta = dimensaoMeta[d];
          const Icon = meta.icon;
          return (
            <Card key={d} className="border-border/60 shadow-card">
              <CardContent className="flex items-center gap-3 p-4">
                <div className={`rounded-lg p-2 ${meta.cls}`}><Icon className="h-5 w-5" /></div>
                <div>
                  <p className="text-xs uppercase text-muted-foreground">{meta.label}</p>
                  <p className="text-xl font-semibold">{summary[d]} metas</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mb-4 border-border/60 shadow-card">
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Dimensão</label>
            <Select value={dim} onValueChange={(v) => setDim(v as typeof dim)}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas</SelectItem>
                <SelectItem value="E">Ambiental</SelectItem>
                <SelectItem value="S">Social</SelectItem>
                <SelectItem value="G">Governança</SelectItem>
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
          const meta = dimensaoMeta[g.dimensao];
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
                <Badge className={meta.cls}>{meta.label}</Badge>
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
                  {vincs.map((v) => <Badge key={v} variant="secondary" className="text-[10px]">{v}</Badge>)}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
