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
import { statusLabel, type ProjectStatus } from "@/lib/mock-data";
import { ArrowLeft, Save, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/projetos/novo")({
  head: () => ({
    meta: [{ title: "Novo Projeto · Gestão de Portfólio Inteligente" }],
  }),
  component: NovoProjeto,
});

function NovoProjeto() {
  const navigate = useNavigate();
  const [keywords, setKeywords] = useState<string[]>(["ESG", "PD&I"]);
  const [kwInput, setKwInput] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("proposto");

  function addKw() {
    const v = kwInput.trim();
    if (v && !keywords.includes(v)) setKeywords([...keywords, v]);
    setKwInput("");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    toast.success("Projeto cadastrado com sucesso");
    navigate({ to: "/projetos" });
  }

  return (
    <>
      <PageTitle
        title="Novo Projeto"
        subtitle="Cadastre um projeto no portfólio para avaliação e priorização"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/projetos"><ArrowLeft className="mr-1 h-4 w-4" />Voltar</Link>
            </Button>
            <Button form="novo-projeto" type="submit" className="bg-primary-gradient shadow-elevated">
              <Save className="mr-1 h-4 w-4" /> Salvar projeto
            </Button>
          </>
        }
      />

      <form id="novo-projeto" onSubmit={submit} className="grid gap-4">
        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Identificação</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="codigo">Código do projeto <span className="text-destructive">*</span></Label>
              <Input id="codigo" required placeholder="Ex.: INV-2025-071" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nome">Nome do projeto <span className="text-destructive">*</span></Label>
              <Input id="nome" required placeholder="Ex.: Reator Catalítico de Baixa Emissão" />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="desc">Descrição técnica <span className="text-destructive">*</span></Label>
              <Textarea id="desc" required rows={4} placeholder="Objetivo, escopo e diferenciais técnicos" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="area">Área responsável <span className="text-destructive">*</span></Label>
              <Input id="area" required placeholder="Ex.: Engenharia de Processos" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="conta">Conta contábil</Label>
              <Input id="conta" placeholder="3.1.02.000" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Classificação</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(statusLabel) as ProjectStatus[]).map((s) => (
                    <SelectItem key={s} value={s}>{statusLabel[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Periodicidade de apuração</Label>
              <Select defaultValue="mensal">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mensal">Mensal</SelectItem>
                  <SelectItem value="trimestral">Trimestral</SelectItem>
                  <SelectItem value="semestral">Semestral</SelectItem>
                  <SelectItem value="anual">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Elegibilidade Lei do Bem</Label>
              <Select defaultValue="avaliar">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="avaliar">A avaliar por IA</SelectItem>
                  <SelectItem value="elegivel">Elegível</SelectItem>
                  <SelectItem value="parcial">Parcial</SelectItem>
                  <SelectItem value="nao">Não elegível</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Gera propriedade intelectual?</Label>
              <Select defaultValue="nao">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sim">Sim</SelectItem>
                  <SelectItem value="nao">Não</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Prioridade para a empresa?</Label>
              <Select defaultValue="nao">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sim">Sim</SelectItem>
                  <SelectItem value="nao">Não</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <Label>Palavras-chave</Label>
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-input bg-background p-2">
                {keywords.map((k) => (
                  <Badge key={k} variant="secondary" className="gap-1">
                    {k}
                    <button type="button" onClick={() => setKeywords(keywords.filter((x) => x !== k))}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
                <input
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  placeholder="Adicionar e pressionar Enter"
                  value={kwInput}
                  onChange={(e) => setKwInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { e.preventDefault(); addKw(); }
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Equipe e parceiros</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rt">Responsável técnico <span className="text-destructive">*</span></Label>
              <Input id="rt" required placeholder="Nome completo" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ri">Responsável institucional <span className="text-destructive">*</span></Label>
              <Input id="ri" required placeholder="Nome completo" />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="parc">Parceiros externos</Label>
              <Input id="parc" placeholder="Universidades, ICTs, empresas parceiras" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Datas</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ini">Data de início <span className="text-destructive">*</span></Label>
              <Input id="ini" type="date" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fim">Previsão de encerramento</Label>
              <Input id="fim" type="date" />
            </div>
          </CardContent>
        </Card>
      </form>
    </>
  );
}
