import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageTitle } from "@/components/app-shell";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { projects } from "@/lib/mock-data";
import { ArrowLeft, Save, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/metas/nova")({
  head: () => ({
    meta: [{ title: "Nova Meta ESG · Gestão de Portfólio Inteligente" }],
  }),
  component: NovaMeta,
});

function NovaMeta() {
  const navigate = useNavigate();
  const [dimensao, setDimensao] = useState<"E" | "S" | "G">("E");
  const [vinculos, setVinculos] = useState<string[]>([]);

  function toggleVinculo(id: string) {
    setVinculos((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    toast.success("Meta ESG cadastrada com sucesso");
    navigate({ to: "/metas" });
  }

  return (
    <>
      <PageTitle
        title="Nova Meta ESG"
        subtitle="Defina indicador, prazo e projetos vinculados"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/metas"><ArrowLeft className="mr-1 h-4 w-4" />Voltar</Link>
            </Button>
            <Button form="nova-meta" type="submit" className="bg-primary-gradient shadow-elevated">
              <Save className="mr-1 h-4 w-4" /> Salvar meta
            </Button>
          </>
        }
      />

      <form id="nova-meta" onSubmit={submit} className="grid gap-4">
        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Definição</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="titulo">Título da meta <span className="text-destructive">*</span></Label>
              <Input id="titulo" required placeholder="Ex.: Reduzir emissões Escopo 1 em 30%" />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="desc">Descrição</Label>
              <Textarea id="desc" rows={3} placeholder="Contexto, escopo e método de apuração" />
            </div>
            <div className="space-y-1.5">
              <Label>Dimensão <span className="text-destructive">*</span></Label>
              <Select value={dimensao} onValueChange={(v) => setDimensao(v as "E" | "S" | "G")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="E">Ambiental</SelectItem>
                  <SelectItem value="S">Social</SelectItem>
                  <SelectItem value="G">Governança</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="indicador">Indicador <span className="text-destructive">*</span></Label>
              <Input id="indicador" required placeholder="Ex.: tCO₂e evitadas" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Metas e prazo</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="baseline">Baseline</Label>
              <Input id="baseline" type="number" placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="alvo">Valor-alvo <span className="text-destructive">*</span></Label>
              <Input id="alvo" required type="number" placeholder="100" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prazo">Prazo (AAAA-MM) <span className="text-destructive">*</span></Label>
              <Input id="prazo" required type="month" />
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
