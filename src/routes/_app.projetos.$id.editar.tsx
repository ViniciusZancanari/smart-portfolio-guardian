import { createFileRoute, Link, notFound, useNavigate, useRouter } from "@tanstack/react-router";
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
import { getProjectBundleFn, updateProjectFn } from "@/lib/portfolio.functions";
import { statusLabel, type LeiDoBemStatus, type ProjectStatus } from "@/lib/types";
import { ArrowLeft, Save, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/projetos/$id/editar")({
  head: ({ params }) => ({
    meta: [{ title: `Editar ${params.id} · Gestão de Portfólio Inteligente` }],
  }),
  loader: async ({ params }: { params: { id: string } }) => {
    const bundle = await getProjectBundleFn({ data: params.id });
    if (!bundle) throw notFound();
    return { project: bundle.project };
  },
  notFoundComponent: () => (
    <div className="p-12 text-center">
      <h2 className="text-xl font-semibold">Projeto não encontrado</h2>
      <Button asChild className="mt-4">
        <Link to="/projetos">Voltar aos projetos</Link>
      </Button>
    </div>
  ),
  component: EditarProjeto,
});

function EditarProjeto() {
  const { project: p } = Route.useLoaderData();
  const navigate = useNavigate();
  const router = useRouter();
  const { id } = Route.useParams();
  const [saving, setSaving] = useState(false);

  const [codigo, setCodigo] = useState(p.codigo);
  const [propIntel, setPropIntel] = useState<string>(p.propriedadeIntelectual ? "sim" : "nao");
  const [prioridade, setPrioridade] = useState<string>(p.prioridade ? "sim" : "nao");
  const [nome, setNome] = useState(p.nome);
  const [descricao, setDescricao] = useState(p.descricao);
  const [area, setArea] = useState(p.area);
  const [conta, setConta] = useState(p.contaContabil);
  const [status, setStatus] = useState<ProjectStatus>(p.status);
  const [leiDoBem, setLeiDoBem] = useState<LeiDoBemStatus>(p.leiDoBem);
  const [pdi, setPdi] = useState<string>(p.pdi ? "sim" : "nao");
  const [rt, setRt] = useState(p.responsavelTecnico);
  const [ri, setRi] = useState(p.responsavelInstitucional);
  const [parceiros, setParceiros] = useState(p.parceiros ?? "");
  const [progresso, setProgresso] = useState<number>(p.progresso);
  const [custo, setCusto] = useState<number>(p.custoTotal);
  const [ganho, setGanho] = useState<number>(p.ganhoMensal);
  const [payback, setPayback] = useState<number>(p.paybackMeses);
  const [keywords, setKeywords] = useState<string[]>(p.palavrasChave);
  const [kwInput, setKwInput] = useState("");

  function addKw() {
    const v = kwInput.trim();
    if (v && !keywords.includes(v)) setKeywords([...keywords, v]);
    setKwInput("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProjectFn({
        data: {
          id,
          codigo,
          nome,
          descricao,
          area,
          contaContabil: conta,
          status,
          pdi: pdi === "sim",
          leiDoBem,
          propriedadeIntelectual: propIntel === "sim",
          prioridade: prioridade === "sim",
          palavrasChave: keywords,
          responsavelTecnico: rt,
          responsavelInstitucional: ri,
          parceiros,
          progresso,
          paybackMeses: payback,
          custoTotal: custo,
          ganhoMensal: ganho,
        },
      });
      await router.invalidate();
      toast.success("Projeto atualizado com sucesso");
      navigate({ to: "/projetos/$id", params: { id } });
    } catch {
      toast.error("Erro ao atualizar projeto");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageTitle
        title={`Editar ${p.id}`}
        subtitle={p.nome}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/projetos/$id" params={{ id }}>
                <ArrowLeft className="mr-1 h-4 w-4" />
                Cancelar
              </Link>
            </Button>
            <Button form="editar-projeto" type="submit" disabled={saving} className="bg-primary-gradient shadow-elevated">
              <Save className="mr-1 h-4 w-4" /> {saving ? "Salvando..." : "Salvar alterações"}
            </Button>
          </>
        }
      />

      <form id="editar-projeto" onSubmit={submit} className="grid gap-4">
        <Card className="border-border/60 shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Identificação</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="codigo">Código do projeto <span className="text-destructive">*</span></Label>
              <Input id="codigo" required value={codigo} onChange={(e) => setCodigo(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nome">Nome do projeto <span className="text-destructive">*</span></Label>
              <Input id="nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="desc">Descrição técnica <span className="text-destructive">*</span></Label>
              <Textarea id="desc" required rows={4} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="area">Área responsável <span className="text-destructive">*</span></Label>
              <Input id="area" required value={area} onChange={(e) => setArea(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="conta">Conta contábil</Label>
              <Input id="conta" value={conta} onChange={(e) => setConta(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Classificação</CardTitle>
          </CardHeader>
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
              <Label>Enquadramento PD&amp;I</Label>
              <Select value={pdi} onValueChange={setPdi}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sim">Sim</SelectItem>
                  <SelectItem value="nao">Não</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Elegibilidade Lei do Bem</Label>
              <Select value={leiDoBem} onValueChange={(v) => setLeiDoBem(v as LeiDoBemStatus)}>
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
              <Select value={propIntel} onValueChange={setPropIntel}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sim">Sim</SelectItem>
                  <SelectItem value="nao">Não</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Prioridade para a empresa?</Label>
              <Select value={prioridade} onValueChange={setPrioridade}>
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
          <CardHeader>
            <CardTitle className="text-base">Equipe</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rt">Responsável técnico <span className="text-destructive">*</span></Label>
              <Input id="rt" required value={rt} onChange={(e) => setRt(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ri">Responsável institucional <span className="text-destructive">*</span></Label>
              <Input id="ri" required value={ri} onChange={(e) => setRi(e.target.value)} />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="parc">Parceiros externos</Label>
              <Input id="parc" value={parceiros} onChange={(e) => setParceiros(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Execução e viabilidade</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="prog">Progresso (%)</Label>
              <Input id="prog" type="number" min={0} max={100} value={progresso} onChange={(e) => setProgresso(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="payback">Payback (meses)</Label>
              <Input id="payback" type="number" min={0} value={payback} onChange={(e) => setPayback(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="custo">Custo total (R$)</Label>
              <Input id="custo" type="number" min={0} value={custo} onChange={(e) => setCusto(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ganho">Ganho mensal (R$)</Label>
              <Input id="ganho" type="number" min={0} value={ganho} onChange={(e) => setGanho(Number(e.target.value))} />
            </div>
          </CardContent>
        </Card>
      </form>
    </>
  );
}
