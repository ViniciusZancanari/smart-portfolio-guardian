import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PageTitle } from "@/components/app-shell";
import { getPortfolioDatabaseFn } from "@/lib/portfolio.functions";
import { formatBRL, statusLabel } from "@/lib/types";
import {
  FolderKanban,
  AlertTriangle,
  Target,
  Building2,
  Landmark,
  Plus,
  Sparkles,
  ArrowRight,
  TrendingUp,
} from "lucide-react";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard · Gestão de Portfólio Inteligente" },
      { name: "description", content: "Visão consolidada do portfólio: projetos ativos, atrasos, metas ESG e financiamentos." },
    ],
  }),
  loader: () => getPortfolioDatabaseFn(),
  component: Dashboard,
});

function Dashboard() {
  const { projects, esgGoals, companyGoals, fundings, analyses } = Route.useLoaderData();

  const ativos = projects.filter((p) => !["encerrado", "suspenso"].includes(p.status)).length;
  const atrasados = projects.filter((p) => p.atrasado).length;
  const metasRisco =
    esgGoals.filter((m) => m.progresso < 35).length +
    companyGoals.filter((m) => m.progresso < 35).length;
  const fundingVigente = fundings.filter((f) => f.status === "Vigente");
  const totalFunding = fundingVigente.reduce((s, f) => s + f.valorAprovado, 0);
  const recentes = [...projects].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)).slice(0, 4);
  const latestAnalysis = analyses[0];

  const kpis = [
    {
      icon: FolderKanban,
      label: "Projetos ativos",
      value: ativos,
      hint: `${projects.length} no portfólio`,
      tone: "text-primary",
    },
    {
      icon: AlertTriangle,
      label: "Projetos com atraso",
      value: atrasados,
      hint: "requer atenção",
      tone: "text-destructive",
    },
    {
      icon: Target,
      label: "Metas em risco",
      value: metasRisco,
      hint: `${esgGoals.length} ESG · ${companyGoals.length} empresa`,
      tone: "text-warning",
    },
    {
      icon: Landmark,
      label: "Financiamentos vigentes",
      value: formatBRL(totalFunding),
      hint: `${fundingVigente.length} programas ativos`,
      tone: "text-success",
    },
  ];

  return (
    <>
      <PageTitle
        title="Dashboard"
        subtitle="Visão consolidada do portfólio, riscos e financiamentos"
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/analise">
                <Sparkles className="mr-1 h-4 w-4" /> Análise Inteligente
              </Link>
            </Button>
            <Button asChild className="bg-primary-gradient shadow-elevated">
              <Link to="/projetos/novo">
                <Plus className="mr-1 h-4 w-4" /> Novo Projeto
              </Link>
            </Button>
          </>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="border-border/60 shadow-card">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {k.label}
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-foreground">{k.value}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{k.hint}</p>
                  </div>
                  <div className={`rounded-lg bg-muted p-2 ${k.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 border-border/60 shadow-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Projetos recentes</CardTitle>
              <p className="text-xs text-muted-foreground">Últimas atualizações no portfólio</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/projetos">
                Ver todos <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentes.map((p) => (
              <Link
                key={p.id}
                to="/projetos/$id"
                params={{ id: p.id }}
                className="group block rounded-lg border border-border/60 p-4 transition hover:border-primary/40 hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">{p.id}</span>
                      <Badge variant="secondary" className="text-[10px]">
                        {statusLabel[p.status]}
                      </Badge>
                      {p.pdi && <Badge className="bg-info/15 text-info hover:bg-info/20 text-[10px]">PD&amp;I</Badge>}
                      {p.leiDoBem === "elegivel" && (
                        <Badge className="bg-success/15 text-success hover:bg-success/20 text-[10px]">Lei do Bem</Badge>
                      )}
                      {p.atrasado && (
                        <Badge className="bg-destructive/15 text-destructive hover:bg-destructive/20 text-[10px]">
                          Atrasado
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 truncate font-medium text-foreground group-hover:text-primary">
                      {p.nome}
                    </p>
                    <p className="text-xs text-muted-foreground">{p.area} · {p.responsavelTecnico}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Score</p>
                    <p className="text-brand-gradient text-xl font-semibold">{p.score}</p>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Progresso</span>
                    <span>{p.progresso}%</span>
                  </div>
                  <Progress value={p.progresso} className="mt-1 h-1.5" />
                </div>
              </Link>
            ))}
            {recentes.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nenhum projeto cadastrado ainda.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Ações rápidas</CardTitle>
            <p className="text-xs text-muted-foreground">Atalhos do dia a dia</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { to: "/projetos/novo", label: "Cadastrar novo projeto", icon: Plus },
              { to: "/analise", label: "Gerar análise inteligente", icon: Sparkles },
              { to: "/metas", label: "Atualizar metas ESG", icon: Target },
              { to: "/metas-empresa", label: "Atualizar metas da empresa", icon: Building2 },
              { to: "/financiamento", label: "Ver financiamentos", icon: Landmark },
            ].map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.to}
                  to={a.to}
                  className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2.5 text-sm transition hover:border-primary/40 hover:bg-accent/40"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" />
                    {a.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              );
            })}

            <div className="mt-4 rounded-lg bg-primary-gradient p-4 text-primary-foreground shadow-elevated">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide">
                <TrendingUp className="h-4 w-4" /> Insight IA
              </div>
              <p className="mt-2 text-sm">
                {latestAnalysis
                  ? latestAnalysis.recomendacaoPrincipal
                  : `${ativos} projetos ativos no portfólio. Gere uma análise inteligente para recomendações detalhadas.`}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    </>
  );
}
