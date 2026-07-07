import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageTitle } from "@/components/app-shell";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { projects, type Funding } from "@/lib/mock-data";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/financiamento/novo")({
  head: () => ({
    meta: [{ title: "Nova Fonte de Financiamento · Gestão de Portfólio Inteligente" }],
  }),
  component: NovoFinanciamento,
});

function NovoFinanciamento() {
  const navigate = useNavigate();
  const [tipo, setTipo] = useState<Funding["tipo"]>("Público");
  const [status, setStatus] = useState<Funding["status"]>("Em análise");
  const [projetoId, setProjetoId] = useState<string>(projects[0]?.id ?? "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    toast.success("Fonte de financiamento cadastrada com sucesso");
    navigate({ to: "/financiamento" });
  }

  return (
    <>
      <PageTitle
        title="Nova Fonte de Financiamento"
        subtitle="Registre um edital, incentivo fiscal ou fomento vinculado ao portfólio"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/financiamento"><ArrowLeft className="mr-1 h-4 w-4" />Voltar</Link>
            </Button>
            <Button form="novo-fin" type="submit" className="bg-primary-gradient shadow-elevated">
              <Save className="mr-1 h-4 w-4" /> Salvar financiamento
            </Button>
          </>
        }
      />

      <form id="novo-fin" onSubmit={submit} className="grid gap-4">
        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Identificação</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="prog">Programa / Edital <span className="text-destructive">*</span></Label>
              <Input id="prog" required placeholder="Ex.: FINEP Inovação Contínua 2026" />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="obs">Descrição / Observações</Label>
              <Textarea id="obs" rows={3} placeholder="Objeto do fomento, contrapartidas e obrigações" />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo <span className="text-destructive">*</span></Label>
              <Select value={tipo} onValueChange={(v) => setTipo(v as Funding["tipo"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Público">Público</SelectItem>
                  <SelectItem value="Privado">Privado</SelectItem>
                  <SelectItem value="Incentivo Fiscal">Incentivo Fiscal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status <span className="text-destructive">*</span></Label>
              <Select value={status} onValueChange={(v) => setStatus(v as Funding["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Vigente">Vigente</SelectItem>
                  <SelectItem value="Em análise">Em análise</SelectItem>
                  <SelectItem value="Encerrado">Encerrado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Vínculo e valores</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <Label>Projeto vinculado <span className="text-destructive">*</span></Label>
              <Select value={projetoId} onValueChange={setProjetoId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="valor">Valor aprovado (BRL) <span className="text-destructive">*</span></Label>
              <Input id="valor" required type="number" min={0} step={1000} placeholder="1200000" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contrapartida">Contrapartida (BRL)</Label>
              <Input id="contrapartida" type="number" min={0} step={1000} placeholder="0" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader><CardTitle className="text-base">Vigência</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ini">Início da vigência <span className="text-destructive">*</span></Label>
              <Input id="ini" type="date" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fim">Fim da vigência</Label>
              <Input id="fim" type="date" />
            </div>
          </CardContent>
        </Card>
      </form>
    </>
  );
}
