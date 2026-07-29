import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageTitle } from "@/components/app-shell";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fundings, projects, formatBRL, type Funding } from "@/lib/mock-data";
import { Plus, Pencil, Trash2, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/_app/financiamento/")({
  head: () => ({
    meta: [
      { title: "Fontes de Financiamento · Gestão de Portfólio Inteligente" },
      { name: "description", content: "Visão consolidada de fomentos, incentivos fiscais e vigências do portfólio." },
    ],
  }),
  component: Financiamento,
});

function Financiamento() {
  const [tipo, setTipo] = useState<"todos" | Funding["tipo"]>("todos");
  const [status, setStatus] = useState<"todos" | Funding["status"]>("todos");

  const filtered = useMemo(
    () =>
      fundings.filter(
        (f) => (tipo === "todos" || f.tipo === tipo) && (status === "todos" || f.status === status)
      ),
    [tipo, status]
  );

  const totalVigente = fundings.filter((f) => f.status === "Vigente").reduce((s, f) => s + f.valorAprovado, 0);
  const totalAnalise = fundings.filter((f) => f.status === "Em análise").reduce((s, f) => s + f.valorAprovado, 0);
  const totalIncentivo = fundings.filter((f) => f.tipo === "Incentivo Fiscal").reduce((s, f) => s + f.valorAprovado, 0);

  const statusCls: Record<Funding["status"], string> = {
    Vigente: "bg-success/15 text-success",
    "Em análise": "bg-warning/15 text-warning",
    Encerrado: "bg-muted text-muted-foreground",
  };

  return (
    <>
      <PageTitle
        title="Fontes de Financiamento"
        subtitle="Fomentos, incentivos fiscais e vigências consolidados"
        actions={
          <Button asChild className="bg-primary-gradient shadow-elevated">
            <Link to="/financiamento/novo"><Plus className="mr-1 h-4 w-4" /> Novo financiamento</Link>
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-3">
        {[
          { label: "Vigente", value: totalVigente, tone: "text-success" },
          { label: "Em análise", value: totalAnalise, tone: "text-warning" },
          { label: "Incentivos fiscais", value: totalIncentivo, tone: "text-primary" },
        ].map((k) => (
          <Card key={k.label} className="border-border/60 shadow-card">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs uppercase text-muted-foreground">{k.label}</p>
                <p className={`mt-1 text-2xl font-semibold ${k.tone}`}>{formatBRL(k.value)}</p>
              </div>
              <TrendingUp className={`h-6 w-6 ${k.tone}`} />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mb-4 border-border/60 shadow-card">
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Tipo</label>
            <Select value={tipo} onValueChange={(v) => setTipo(v as typeof tipo)}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="Público">Público</SelectItem>
                <SelectItem value="Privado">Privado</SelectItem>
                <SelectItem value="Incentivo Fiscal">Incentivo Fiscal</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Status</label>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="Vigente">Vigente</SelectItem>
                <SelectItem value="Em análise">Em análise</SelectItem>
                <SelectItem value="Encerrado">Encerrado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Programa / Edital</TableHead>
                <TableHead>Projeto</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Vigência</TableHead>
                <TableHead className="text-right">Valor aprovado</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((f) => {
                const projeto = projects.find((p) => p.id === f.projetoId);
                return (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">{f.programa}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{projeto?.nome ?? f.projetoId}</TableCell>
                    <TableCell><Badge variant="secondary">{f.tipo}</Badge></TableCell>
                    <TableCell className="text-sm">{f.vigencia}</TableCell>
                    <TableCell className="text-right font-semibold">{formatBRL(f.valorAprovado)}</TableCell>
                    <TableCell><Badge className={statusCls[f.status]}>{f.status}</Badge></TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
