import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageTitle } from "@/components/app-shell";
import { generateAnalysisFn, getPortfolioDatabaseFn } from "@/lib/portfolio.functions";
import { formatBRL, type AnalysisCluster, type AlavancagemProjetoItem } from "@/lib/types";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  FileCheck2,
  Handshake,
  History,
  Layers,
  Leaf,
  ListOrdered,
  Sparkles,
  Telescope,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/analise")({
  head: () => ({
    meta: [
      { title: "Análise Inteligente · Gestão de Portfólio Inteligente" },
      { name: "description", content: "Insights gerados por IA sobre Lei do Bem, aderência ESG e priorização estratégica." },
    ],
  }),
  loader: () => getPortfolioDatabaseFn(),
  component: Analise,
});

const clusterToneClass: Record<AnalysisCluster["tone"], string> = {
  success: "bg-success/15 text-success",
  primary: "bg-primary/15 text-primary",
  info: "bg-info/15 text-info",
  warning: "bg-warning/15 text-warning",
};

function fmtNullableBRL(v: number | null | undefined) {
  return v == null ? "—" : formatBRL(v);
}

function fmtNullableNum(v: number | null | undefined, suffix = "") {
  return v == null ? "—" : `${v}${suffix}`;
}

function Analise() {
  const router = useRouter();
  const { projects, analyses } = Route.useLoaderData();
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeAnalysis = analyses.find((a) => a.id === selectedId) ?? analyses[0] ?? null;

  async function gerar() {
    setLoading(true);
    try {
      const created = await generateAnalysisFn({ data: { autor: "Vinicius" } });
      await router.invalidate();
      setSelectedId(created.id);
      toast.success("Análise gerada com Gemini e salva no banco de dados");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível gerar a análise com o Gemini",
      );
    } finally {
      setLoading(false);
    }
  }

  function exportar() {
    if (!activeAnalysis) {
      toast.error("Nenhuma análise disponível para exportar");
      return;
    }
    const payload = activeAnalysis.dashboard
      ? {
          dashboard: activeAnalysis.dashboard,
          metadados: activeAnalysis.metadados,
        }
      : {
          analise: activeAnalysis,
          projetosReferenciados: projects.filter((p) =>
            activeAnalysis.leiDoBemProjetoIds.includes(p.id),
          ),
        };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analise-${activeAnalysis.id.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Relatório ${activeAnalysis.id} exportado`);
  }

  const dash = activeAnalysis?.dashboard;
  const meta = activeAnalysis?.metadados;

  // Fallback for legacy analyses without `dashboard`
  const leiBemProjects = activeAnalysis
    ? projects.filter((p) => activeAnalysis.leiDoBemProjetoIds.includes(p.id))
    : projects.filter((p) => p.leiDoBem === "elegivel");

  const topEsg = [...projects]
    .sort(
      (a, b) =>
        b.esg.ambiental +
        b.esg.social +
        b.esg.governanca -
        (a.esg.ambiental + a.esg.social + a.esg.governanca),
    )
    .slice(0, 3);

  return (
    <>
      <PageTitle
        title="Análise Inteligente"
        subtitle="Insights automáticos gerados via Gemini sobre o portfólio"
        actions={
          <>
            <Button variant="outline" onClick={exportar}>
              <Download className="mr-1 h-4 w-4" /> Exportar JSON
            </Button>
            <Button onClick={gerar} disabled={loading} className="bg-primary-gradient shadow-elevated">
              <Sparkles className="mr-1 h-4 w-4" /> {loading ? "Analisando..." : "Gerar nova análise"}
            </Button>
          </>
        }
      />

      {loading && (
        <Card className="mb-4 border-border/60 shadow-card">
          <CardContent className="space-y-3 p-6">
            <p className="text-sm text-muted-foreground">
              Consultando o Gemini para analisar {projects.length} projeto(s), metas e financiamentos...
            </p>
            <Progress value={72} />
          </CardContent>
        </Card>
      )}

      {!loading && !activeAnalysis && (
        <Card className="border-dashed border-border shadow-card">
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            Nenhuma análise gerada ainda. Cadastre ou importe projetos e clique em{" "}
            <b>Gerar nova análise</b>.
          </CardContent>
        </Card>
      )}

      {!loading && activeAnalysis && dash && (
        <div className="space-y-4">
          {meta && (
            <Card className="border-border/60 shadow-card">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{activeAnalysis.id}</Badge>
                  {activeAnalysis.modelo && <Badge className="bg-primary/15 text-primary">{activeAnalysis.modelo}</Badge>}
                  <span className="text-muted-foreground">
                    Data: <b className="text-foreground">{meta.data_analise || activeAnalysis.data}</b>
                  </span>
                  <span className="text-muted-foreground">
                    Qualidade dos dados: <b className="text-foreground">{meta.qualidade_dados}</b>
                  </span>
                  <span className="text-muted-foreground">
                    Confiança geral: <b className="text-foreground">{meta.confianca_geral}%</b>
                  </span>
                </div>
                {meta.limitacoes.length > 0 && (
                  <p className="text-muted-foreground">
                    <b>Limitações:</b> {meta.limitacoes.join(" · ")}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            {/* 1. Enquadramento na Lei do Bem */}
            <Card className="border-border/60 shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  <span className="flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-primary" />
                    {dash.enquadramento_lei_do_bem.titulo}
                  </span>
                  <Badge variant="secondary">
                    {dash.enquadramento_lei_do_bem.total_projetos} projetos
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {dash.enquadramento_lei_do_bem.descricao ||
                    "Estimativa preliminar de enquadramento na Lei nº 11.196/05."}
                </p>
                <div className="rounded-lg bg-muted/50 p-3 text-sm">
                  Benefício fiscal estimado:{" "}
                  <b className="text-foreground">
                    {formatBRL(dash.enquadramento_lei_do_bem.beneficio_fiscal_estimado)}
                  </b>
                </div>
                <div className="space-y-2">
                  {dash.enquadramento_lei_do_bem.projetos.map((p) => (
                    <div key={`${p.id}-${p.nome}`} className="rounded-lg border border-border/60 p-3 text-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Link
                            to="/projetos/$id"
                            params={{ id: p.id }}
                            className="font-medium hover:text-primary"
                          >
                            {p.nome}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {p.id} · {p.categoria || "Sem categoria"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {p.classificacao && (
                            <Badge className="bg-success/15 text-success">{p.classificacao}</Badge>
                          )}
                          <Badge variant="outline" className="text-[10px]">
                            Confiança {p.confianca}%
                          </Badge>
                        </div>
                      </div>
                      {p.justificativa && (
                        <p className="mt-2 text-xs text-muted-foreground">{p.justificativa}</p>
                      )}
                    </div>
                  ))}
                  {dash.enquadramento_lei_do_bem.projetos.length === 0 && (
                    <p className="text-xs text-muted-foreground">Nenhum projeto listado nesta análise.</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* 2. Agrupamento de projetos */}
            <Card className="border-border/60 shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Layers className="h-4 w-4 text-primary" />
                  {dash.agrupamento_projetos.titulo}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {dash.agrupamento_projetos.grupos.map((g, idx) => {
                  const tones: AnalysisCluster["tone"][] = ["success", "primary", "info", "warning"];
                  const tone = tones[idx % tones.length];
                  return (
                    <div key={`${g.nome}-${idx}`} className="rounded-lg border border-border/60 p-3">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">{g.nome}</p>
                        <span className={`rounded-full px-2 py-0.5 text-xs ${clusterToneClass[tone]}`}>
                          {g.total_projetos} {g.total_projetos === 1 ? "projeto" : "projetos"}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {g.projetos.map((p) => (
                          <Badge key={`${p.id}-${p.nome}`} variant="secondary" className="text-[10px]">
                            {p.id ? `${p.id} · ` : ""}{p.nome}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {dash.agrupamento_projetos.grupos.length === 0 && (
                  <p className="text-xs text-muted-foreground">Nenhum agrupamento retornado.</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 3. Alavancagem TRL < 5: Parceria e Fomento */}
          {(dash.alavancagem_parcerias?.projetos?.length ?? 0) > 0 && (
            <Card className="border-border/60 shadow-card">
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                  <span className="flex items-center gap-2">
                    <Handshake className="h-4 w-4 text-primary" />
                    {dash.alavancagem_parcerias.titulo}
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <Badge variant="secondary">
                      {dash.alavancagem_parcerias.total_projetos_elegiveis} projeto(s) elegível(is)
                    </Badge>
                    <Badge variant="outline">TRL &lt; {dash.alavancagem_parcerias.criterio_trl}</Badge>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {dash.alavancagem_parcerias.descricao && (
                  <p className="text-sm text-muted-foreground">{dash.alavancagem_parcerias.descricao}</p>
                )}
                {dash.alavancagem_parcerias.projetos.map((proj) => (
                  <div key={`${proj.id}-alav`} className="rounded-lg border border-border/60 p-3 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link
                          to="/projetos/$id"
                          params={{ id: proj.id }}
                          className="font-medium hover:text-primary"
                        >
                          {proj.nome}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {proj.id} · TRL {proj.trl ?? "?"}{" "}
                          <span className="opacity-70">({proj.origem_trl})</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          className={
                            proj.potencial_alavancagem === "alto"
                              ? "bg-success/15 text-success"
                              : proj.potencial_alavancagem === "moderado"
                                ? "bg-warning/15 text-warning"
                                : "bg-muted text-muted-foreground"
                          }
                        >
                          {proj.potencial_alavancagem}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          Confiança {proj.confianca}%
                        </Badge>
                      </div>
                    </div>

                    {proj.tema_identificado.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {proj.tema_identificado.map((t) => (
                          <Badge key={t} variant="secondary" className="text-[10px]">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {proj.justificativa_necessidade_parceria && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        <b>Necessidade de parceria:</b> {proj.justificativa_necessidade_parceria}
                      </p>
                    )}

                    {proj.ganho_esperado && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        <b>Ganho esperado:</b> {proj.ganho_esperado}
                        {proj.trl_alvo_com_parceria != null && (
                          <span> · TRL alvo: <b>{proj.trl_alvo_com_parceria}</b></span>
                        )}
                      </p>
                    )}

                    {proj.parceiros_sugeridos.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <p className="text-xs font-semibold">Parceiros sugeridos:</p>
                        {proj.parceiros_sugeridos.map((ps, idx) => (
                          <div key={idx} className="rounded bg-muted/30 p-2 text-xs">
                            <span className="font-medium">
                              {ps.nome ?? "Perfil recomendado"}{" "}
                              <Badge variant="outline" className="ml-1 text-[10px]">{ps.tipo}</Badge>
                            </span>
                            {ps.area_competencia && (
                              <span className="text-muted-foreground"> · {ps.area_competencia}</span>
                            )}
                            {ps.justificativa_aderencia && (
                              <p className="mt-0.5 text-muted-foreground">{ps.justificativa_aderencia}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {proj.fomentos_compativeis.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <p className="text-xs font-semibold">Fomentos compatíveis:</p>
                        {proj.fomentos_compativeis.map((fm, idx) => (
                          <div key={idx} className="rounded bg-muted/30 p-2 text-xs">
                            <span className="font-medium">{fm.fonte}</span>
                            <span className="text-muted-foreground">
                              {" · "}{fm.modalidade}
                              {fm.saldo_disponivel != null && ` · Saldo: ${formatBRL(fm.saldo_disponivel)}`}
                              {fm.vigencia_fim && ` · Até: ${fm.vigencia_fim}`}
                              {fm.status && ` · ${fm.status}`}
                            </span>
                            {fm.exige_parceria_ict != null && (
                              <Badge variant="outline" className="ml-1 text-[10px]">
                                ICT {fm.exige_parceria_ict ? "obrigatório" : "não exigido"}
                              </Badge>
                            )}
                            {fm.criterios_atendidos.length > 0 && (
                              <p className="mt-0.5 text-muted-foreground">
                                ✓ {fm.criterios_atendidos.join(" · ")}
                              </p>
                            )}
                            {fm.criterios_pendentes.length > 0 && (
                              <p className="text-muted-foreground">
                                ⚠ Pendente: {fm.criterios_pendentes.join(" · ")}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {proj.proximos_passos.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs font-semibold">Próximos passos:</p>
                        <ul className="mt-0.5 list-disc pl-4 text-xs text-muted-foreground">
                          {proj.proximos_passos.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* 4. Aderência ESG */}
          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                <span className="flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-primary" />
                  {dash.aderencia_esg.titulo}
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <Badge variant="secondary">
                    Score médio: {dash.aderencia_esg.score_medio}/{dash.aderencia_esg.escala}
                  </Badge>
                  <Badge variant="outline">
                    Equilíbrio: {dash.aderencia_esg.equilibrio.status}
                  </Badge>
                  <Badge variant="outline">
                    Linhas verdes: {dash.aderencia_esg.aderencia_linhas_verdes.perfil_aderencia}
                  </Badge>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                {(
                  [
                    ["Ambiental", dash.aderencia_esg.distribuicao_dimensoes.ambiental],
                    ["Social", dash.aderencia_esg.distribuicao_dimensoes.social],
                    ["Governança", dash.aderencia_esg.distribuicao_dimensoes.governanca],
                  ] as const
                ).map(([label, d]) => (
                  <div key={label} className="rounded-lg border border-border/60 p-3 text-xs">
                    <p className="font-semibold text-foreground">{label}</p>
                    <p className="mt-1 text-muted-foreground">
                      {d.total_projetos} projeto(s) · {d.percentual_projetos}% do portfólio
                      {d.percentual_investimento != null ? ` · ${d.percentual_investimento}% investimento` : ""}
                    </p>
                  </div>
                ))}
              </div>

              {(dash.aderencia_esg.equilibrio.recomendacao ||
                dash.aderencia_esg.aderencia_linhas_verdes.observacao) && (
                <div className="grid gap-3 md:grid-cols-2 text-xs">
                  {dash.aderencia_esg.equilibrio.recomendacao && (
                    <div className="rounded-lg bg-muted/40 p-3">
                      <p className="font-semibold text-foreground">Equilíbrio ESG</p>
                      <p className="mt-1 text-muted-foreground">
                        {dash.aderencia_esg.equilibrio.recomendacao}
                      </p>
                    </div>
                  )}
                  {dash.aderencia_esg.aderencia_linhas_verdes.observacao && (
                    <div className="rounded-lg bg-muted/40 p-3">
                      <p className="font-semibold text-foreground">Aderência a linhas verdes</p>
                      <p className="mt-1 text-muted-foreground">
                        {dash.aderencia_esg.aderencia_linhas_verdes.observacao}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-3">
                {dash.aderencia_esg.projetos.map((p) => (
                  <div key={`${p.id}-${p.nome}`} className="rounded-lg border border-border/60 p-3">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{p.nome}</span>
                        {p.dimensao.map((d) => (
                          <Badge key={d} variant="secondary" className="text-[10px]">
                            {d}
                          </Badge>
                        ))}
                        {p.meta_corporativa_vinculada && (
                          <Badge variant="outline" className="text-[10px]">
                            Meta: {p.meta_corporativa_vinculada}
                          </Badge>
                        )}
                      </div>
                      <span className="font-semibold">{p.score}</span>
                    </div>
                    <Progress value={p.score} />
                    {p.justificativa && (
                      <p className="mt-2 text-xs text-muted-foreground">{p.justificativa}</p>
                    )}
                    <div className="mt-2 grid gap-2 text-xs md:grid-cols-2">
                      <div className="rounded bg-muted/30 p-2">
                        <b>Impacto potencial:</b> {p.impacto_potencial.descricao || "—"}{" "}
                        {p.impacto_potencial.score != null ? `(${p.impacto_potencial.score})` : ""}
                      </div>
                      <div className="rounded bg-muted/30 p-2">
                        <b>Impacto comprovado:</b> {p.impacto_comprovado.descricao || "—"}{" "}
                        {p.impacto_comprovado.score != null ? `(${p.impacto_comprovado.score})` : ""}
                      </div>
                    </div>
                    {p.indicadores_a_medir.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                        {p.indicadores_a_medir.map((ind, idx) => (
                          <Badge key={`${ind.indicador}-${idx}`} variant="outline" className="font-normal">
                            {ind.indicador} ({ind.unidade})
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {dash.aderencia_esg.projetos_orfaos.length > 0 && (
                <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs">
                  <p className="font-semibold text-foreground">Projetos sem vínculo a meta corporativa</p>
                  <ul className="mt-1 space-y-1">
                    {dash.aderencia_esg.projetos_orfaos.map((o) => (
                      <li key={o.id}>
                        <b>{o.id} · {o.nome}:</b> {o.sugestao_reposicionamento}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 4. Perspectiva futura */}
          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-base">
                <span className="flex items-center gap-2">
                  <Telescope className="h-4 w-4 text-primary" />
                  {dash.perspectiva_futura.titulo}
                </span>
                <Badge variant="outline" className="text-[10px]">
                  {dash.perspectiva_futura.tipo}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="rounded-lg bg-primary-gradient p-4 text-primary-foreground shadow-elevated">
                <p className="font-medium">
                  {dash.perspectiva_futura.recomendacao_principal.texto || dash.perspectiva_futura.cenario}
                </p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs opacity-90">
                  <span>
                    ESG atual: <b>{fmtNullableNum(dash.perspectiva_futura.recomendacao_principal.score_esg_atual)}</b>
                  </span>
                  <span>
                    ESG projetado: <b>{fmtNullableNum(dash.perspectiva_futura.recomendacao_principal.score_esg_projetado)}</b>
                  </span>
                  <span>
                    Horizonte: <b>{fmtNullableNum(dash.perspectiva_futura.recomendacao_principal.horizonte_meses, " meses")}</b>
                  </span>
                  <span>
                    Payback consolidado: <b>{fmtNullableNum(dash.perspectiva_futura.recomendacao_principal.payback_consolidado_meses, " meses")}</b>
                  </span>
                </div>
              </div>

              {dash.perspectiva_futura.cenario && (
                <p className="text-xs text-muted-foreground">
                  <b>Cenário:</b> {dash.perspectiva_futura.cenario}
                </p>
              )}

              {dash.perspectiva_futura.premissas.length > 0 && (
                <div className="rounded-lg bg-muted/40 p-3 text-xs">
                  <p className="font-semibold text-foreground">Premissas da projeção</p>
                  <ul className="mt-1 list-disc pl-4 text-muted-foreground">
                    {dash.perspectiva_futura.premissas.map((prem, i) => (
                      <li key={i}>{prem}</li>
                    ))}
                  </ul>
                </div>
              )}

              {dash.perspectiva_futura.cenarios.length > 0 && (
                <div className="overflow-auto rounded-lg border border-border/60">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Horizonte</TableHead>
                        <TableHead>Cenário atual (Benefício / ESG / Payback)</TableHead>
                        <TableHead>Com recomendação</TableHead>
                        <TableHead>Diferença</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dash.perspectiva_futura.cenarios.map((c) => (
                        <TableRow key={c.horizonte_meses} className="text-xs">
                          <TableCell className="font-semibold">{c.horizonte_meses} meses</TableCell>
                          <TableCell>
                            {fmtNullableBRL(c.como_esta.beneficio_fiscal_estimado)} · ESG{" "}
                            {fmtNullableNum(c.como_esta.score_esg)} ·{" "}
                            {fmtNullableNum(c.como_esta.payback_consolidado_meses, "m")}
                          </TableCell>
                          <TableCell>
                            {fmtNullableBRL(c.com_recomendacao.beneficio_fiscal_estimado)} · ESG{" "}
                            {fmtNullableNum(c.com_recomendacao.score_esg)} ·{" "}
                            {fmtNullableNum(c.com_recomendacao.payback_consolidado_meses, "m")}
                          </TableCell>
                          <TableCell>
                            {fmtNullableBRL(c.diferenca.beneficio_fiscal_estimado)} · ESG{" "}
                            {fmtNullableNum(c.diferenca.score_esg)} ·{" "}
                            {fmtNullableNum(c.diferenca.payback_consolidado_meses, "m")}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-border/60 p-3 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-destructive">
                    <AlertTriangle className="h-4 w-4" />
                    Risco principal ({dash.perspectiva_futura.risco.nivel})
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {dash.perspectiva_futura.risco.descricao || "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-border/60 p-3 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    Oportunidade ({dash.perspectiva_futura.oportunidade.total_projetos} projetos ·{" "}
                    {formatBRL(dash.perspectiva_futura.oportunidade.beneficio_estimado)})
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {dash.perspectiva_futura.oportunidade.descricao || "—"}
                  </p>
                </div>
              </div>

              {dash.perspectiva_futura.priorizacao.length > 0 && (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <ListOrdered className="h-3.5 w-3.5" /> Priorização
                  </p>
                  <div className="grid gap-2 md:grid-cols-2">
                    {dash.perspectiva_futura.priorizacao.map((item) => (
                      <div key={`${item.id}-${item.nome}`} className="rounded-lg border border-border/60 p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{item.nome}</span>
                          <Badge variant="secondary" className="text-[10px]">
                            {item.posicao_atual ?? "—"} → {item.posicao_recomendada ?? "—"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-muted-foreground">{item.justificativa}</p>
                        {item.fatores.alavancagem_parceria_fomento && (
                          <p className="mt-1 text-muted-foreground">
                            <b>Alavancagem parceria/fomento:</b> {item.fatores.alavancagem_parceria_fomento}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dash.perspectiva_futura.calendario_acao.length > 0 && (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <CalendarClock className="h-3.5 w-3.5" /> Calendário de ação
                  </p>
                  <div className="divide-y rounded-lg border border-border/60">
                    {dash.perspectiva_futura.calendario_acao.map((a, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                        <div>
                          <p className="font-medium text-foreground">{a.acao}</p>
                          <p className="text-muted-foreground">
                            Prazo: {a.prazo ?? "A definir"} · Marco: {a.tipo_marco} · Origem: {a.origem_prazo}
                          </p>
                        </div>
                        <Badge variant="outline">{a.criticidade}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && activeAnalysis && !dash && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileCheck2 className="h-4 w-4 text-primary" /> Enquadramento na Lei do Bem
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {leiBemProjects.length} projetos com forte aderência aos critérios da Lei nº 11.196/05.
                Estimativa preliminar de benefício fiscal de{" "}
                <b className="text-foreground">{formatBRL(activeAnalysis.beneficioFiscalEstimado)}</b>.
              </p>
              <div className="space-y-2">
                {leiBemProjects.map((p) => (
                  <Link
                    key={p.id}
                    to="/projetos/$id"
                    params={{ id: p.id }}
                    className="flex items-center justify-between rounded-lg bg-muted/40 p-3 text-sm transition hover:bg-muted/70"
                  >
                    <div>
                      <p className="font-medium">{p.nome}</p>
                      <p className="text-xs text-muted-foreground">{p.id} · {p.area}</p>
                    </div>
                    <Badge className="bg-success/15 text-success">Elegível</Badge>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Layers className="h-4 w-4 text-primary" /> Agrupamento de projetos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {activeAnalysis.clusters.map((c) => (
                <div key={c.nome} className="flex items-center justify-between rounded-lg border border-border/60 p-3">
                  <div>
                    <p className="font-medium">{c.nome}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {c.projetoIds.map((id) => (
                        <Badge key={id} variant="secondary" className="text-[10px]">
                          {id}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${clusterToneClass[c.tone]}`}>
                    {c.projetoIds.length} {c.projetoIds.length === 1 ? "projeto" : "projetos"}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Leaf className="h-4 w-4 text-primary" /> Aderência ESG
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {topEsg.map((p) => {
                const media = Math.round((p.esg.ambiental + p.esg.social + p.esg.governanca) / 3);
                return (
                  <div key={p.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-medium">{p.nome}</span>
                      <span className="font-semibold">{media}</span>
                    </div>
                    <Progress value={media} />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Telescope className="h-4 w-4 text-primary" /> Perspectiva futura ({activeAnalysis.id})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="rounded-lg bg-primary-gradient p-4 text-primary-foreground shadow-elevated">
                {activeAnalysis.recomendacaoPrincipal}
              </p>
              <ul className="space-y-2">
                {activeAnalysis.riscos.map((r, i) => (
                  <li key={`r-${i}`} className="rounded-lg border border-border/60 p-3">
                    <b>Risco:</b> {r}
                  </li>
                ))}
                {activeAnalysis.oportunidades.map((o, i) => (
                  <li key={`o-${i}`} className="rounded-lg border border-border/60 p-3">
                    <b>Oportunidade:</b> {o}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="mt-4 border-border/60 shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4" /> Histórico de análises ({analyses.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {analyses.map((h) => {
            const isSelected = activeAnalysis?.id === h.id;
            return (
              <div key={h.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{h.tema}</p>
                    {isSelected && <Badge variant="secondary" className="text-[10px]">Exibindo</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">{h.id} · {h.data} · por {h.autor}</p>
                </div>
                <Button
                  variant={isSelected ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setSelectedId(h.id)}
                >
                  {isSelected ? "Selecionada" : "Ver"}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </>
  );
}
