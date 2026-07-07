import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PageTitle } from "@/components/app-shell";
import { projects } from "@/lib/mock-data";
import { Sparkles, Download, History, FileCheck2, Layers, Leaf, Telescope } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/analise")({
  head: () => ({
    meta: [
      { title: "Análise Inteligente · Gestão de Portfólio Inteligente" },
      { name: "description", content: "Insights gerados por IA sobre Lei do Bem, aderência ESG e priorização estratégica." },
    ],
  }),
  component: Analise,
});

const historico = [
  { id: "H-014", data: "2026-07-02 09:12", tema: "Lei do Bem – exercício 2026", autor: "Vinicius" },
  { id: "H-013", data: "2026-06-28 16:40", tema: "Priorização trimestral", autor: "Marta" },
  { id: "H-012", data: "2026-06-15 11:03", tema: "Aderência ESG – Escopo 1", autor: "Rodrigo" },
];

function Analise() {
  const [loading, setLoading] = useState(false);
  const [hasResults, setHasResults] = useState(true);

  function gerar() {
    setLoading(true);
    setHasResults(false);
    setTimeout(() => {
      setLoading(false);
      setHasResults(true);
      toast.success("Análise gerada com sucesso");
    }, 1600);
  }

  const topLeiBem = projects.filter((p) => p.leiDoBem === "elegivel").slice(0, 4);
  const topEsg = [...projects].sort((a, b) => b.esg.ambiental + b.esg.social + b.esg.governanca - (a.esg.ambiental + a.esg.social + a.esg.governanca)).slice(0, 3);

  return (
    <>
      <PageTitle
        title="Análise Inteligente"
        subtitle="Insights automáticos gerados por IA sobre o portfólio"
        actions={
          <>
            <Button variant="outline"><Download className="mr-1 h-4 w-4" /> Exportar</Button>
            <Button onClick={gerar} disabled={loading} className="bg-primary-gradient shadow-elevated">
              <Sparkles className="mr-1 h-4 w-4" /> {loading ? "Analisando..." : "Gerar nova análise"}
            </Button>
          </>
        }
      />

      {loading && (
        <Card className="mb-4 border-border/60 shadow-card">
          <CardContent className="space-y-3 p-6">
            <p className="text-sm text-muted-foreground">Processando 6 projetos, avaliando critérios...</p>
            <Progress value={68} />
          </CardContent>
        </Card>
      )}

      {hasResults && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileCheck2 className="h-4 w-4 text-primary" /> Enquadramento na Lei do Bem
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {topLeiBem.length} projetos com forte aderência aos critérios da Lei nº 11.196/05.
                Estimativa preliminar de benefício fiscal de <b className="text-foreground">R$ 2,1 milhões</b>.
              </p>
              <div className="space-y-2">
                {topLeiBem.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg bg-muted/40 p-3 text-sm">
                    <div>
                      <p className="font-medium">{p.nome}</p>
                      <p className="text-xs text-muted-foreground">{p.id} · {p.area}</p>
                    </div>
                    <Badge className="bg-success/15 text-success">Elegível</Badge>
                  </div>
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
              {[
                { g: "Descarbonização & Energia", ps: ["PRJ-001", "PRJ-003"], cor: "bg-success/15 text-success" },
                { g: "Governança & Cadeia", ps: ["PRJ-002"], cor: "bg-primary/15 text-primary" },
                { g: "Bioeconomia", ps: ["PRJ-004"], cor: "bg-info/15 text-info" },
                { g: "Impacto Social", ps: ["PRJ-005"], cor: "bg-warning/15 text-warning" },
              ].map((c) => (
                <div key={c.g} className="flex items-center justify-between rounded-lg border border-border/60 p-3">
                  <div>
                    <p className="font-medium">{c.g}</p>
                    <div className="mt-1 flex gap-1">
                      {c.ps.map((id) => <Badge key={id} variant="secondary" className="text-[10px]">{id}</Badge>)}
                    </div>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${c.cor}`}>{c.ps.length} projetos</span>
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
                <Telescope className="h-4 w-4 text-primary" /> Perspectiva futura
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="rounded-lg bg-primary-gradient p-4 text-primary-foreground shadow-elevated">
                Priorizar <b>PRJ-001</b> e <b>PRJ-004</b> pode elevar o índice ESG agregado
                de <b>68</b> para <b>81</b> em 12 meses, com payback consolidado de 22 meses.
              </p>
              <ul className="space-y-2">
                <li className="rounded-lg border border-border/60 p-3">
                  <b>Risco:</b> PRJ-006 apresenta atraso crítico — recomenda-se replanejar cronograma.
                </li>
                <li className="rounded-lg border border-border/60 p-3">
                  <b>Oportunidade:</b> Combinar PRJ-003 + PRJ-001 aumenta elegibilidade Lei do Bem em 18%.
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="mt-4 border-border/60 shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4" /> Histórico de análises
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {historico.map((h) => (
            <div key={h.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-medium">{h.tema}</p>
                <p className="text-xs text-muted-foreground">{h.id} · {h.data} · por {h.autor}</p>
              </div>
              <Button variant="ghost" size="sm">Ver</Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
