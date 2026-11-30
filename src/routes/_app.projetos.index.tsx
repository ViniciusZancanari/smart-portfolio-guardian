import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PageTitle } from "@/components/app-shell";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getProjectsFn } from "@/lib/portfolio.functions";
import { formatBRL, statusLabel, type ProjectStatus } from "@/lib/types";
import { Plus, Search, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/_app/projetos/")({
  head: () => ({
    meta: [
      { title: "Projetos · Gestão de Portfólio Inteligente" },
      { name: "description", content: "Portfólio completo de projetos com score, status e metas ESG." },
    ],
  }),
  loader: () => getProjectsFn(),
  component: ProjetosList,
});

function ProjetosList() {
  const projects = Route.useLoaderData();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ProjectStatus | "todos">("todos");
  const [pdi, setPdi] = useState<"todos" | "sim" | "nao">("todos");

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (status !== "todos" && p.status !== status) return false;
      if (pdi === "sim" && !p.pdi) return false;
      if (pdi === "nao" && p.pdi) return false;
      if (q && !`${p.nome} ${p.id} ${p.codigo} ${p.area}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [projects, q, status, pdi]);

  return (
    <>
      <PageTitle
        title="Projetos"
        subtitle={`${filtered.length} de ${projects.length} projetos no portfólio`}
        actions={
          <Button asChild className="bg-primary-gradient shadow-elevated">
            <Link to="/projetos/novo">
              <Plus className="mr-1 h-4 w-4" /> Novo Projeto
            </Link>
          </Button>
        }
      />

      <Card className="mb-4 border-border/60 shadow-card">
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div className="min-w-[240px] flex-1">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Buscar</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, ID ou área" className="pl-9" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Status</label>
            <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus | "todos")}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                {(Object.keys(statusLabel) as ProjectStatus[]).map((s) => (
                  <SelectItem key={s} value={s}>{statusLabel[s]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">PD&amp;I</label>
            <Select value={pdi} onValueChange={(v) => setPdi(v as "todos" | "sim" | "nao")}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="sim">Sim</SelectItem>
                <SelectItem value="nao">Não</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {filtered.map((p) => (
          <Link
            key={p.id}
            to="/projetos/$id"
            params={{ id: p.id }}
            className="group grid gap-3 rounded-xl border border-border/60 bg-card p-4 shadow-card transition hover:border-primary/40 hover:shadow-elevated md:grid-cols-[1fr_auto]"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">{p.codigo}</span>
                {p.prioridade && <Badge className="bg-primary/15 text-primary hover:bg-primary/20 text-[10px]">Prioritário</Badge>}
                {p.propriedadeIntelectual && <Badge variant="outline" className="text-[10px]">PI</Badge>}
                <Badge variant="secondary" className="text-[10px]">{statusLabel[p.status]}</Badge>
                {p.pdi && <Badge className="bg-info/15 text-info hover:bg-info/20 text-[10px]">PD&amp;I</Badge>}
                {p.leiDoBem === "elegivel" && <Badge className="bg-success/15 text-success hover:bg-success/20 text-[10px]">Lei do Bem</Badge>}
                {p.leiDoBem === "parcial" && <Badge className="bg-warning/15 text-warning hover:bg-warning/20 text-[10px]">Lei do Bem · parcial</Badge>}
                {p.leiDoBem === "avaliar" && <Badge variant="outline" className="text-[10px]">Lei do Bem · a avaliar</Badge>}
                {p.atrasado && <Badge className="bg-destructive/15 text-destructive hover:bg-destructive/20 text-[10px]">Atrasado</Badge>}
              </div>
              <p className="mt-1 font-semibold text-foreground group-hover:text-primary">{p.nome}</p>
              <p className="text-sm text-muted-foreground line-clamp-1">{p.descricao}</p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
                <span>Área: <b className="text-foreground">{p.area}</b></span>
                <span>Resp.: <b className="text-foreground">{p.responsavelTecnico}</b></span>
                <span>Custo: <b className="text-foreground">{formatBRL(p.custoTotal)}</b></span>
                <span>Payback: <b className="text-foreground">{p.paybackMeses}m</b></span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2 md:min-w-[180px]">
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Score</p>
                <p className="text-brand-gradient text-2xl font-semibold leading-none">{p.score}</p>
              </div>
              <div className="w-full">
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>Progresso</span><span>{p.progresso}%</span>
                </div>
                <Progress value={p.progresso} className="mt-0.5 h-1.5" />
              </div>
              <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-primary opacity-0 transition group-hover:opacity-100">
                Abrir <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </Link>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
            Nenhum projeto corresponde aos filtros.
          </div>
        )}
      </div>
    </>
  );
}
