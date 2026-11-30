import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Gestão de Portfólio Inteligente" },
      { name: "description", content: "Plataforma de priorização de projetos com impacto ESG, PD&I e incentivos fiscais." },
      { property: "og:title", content: "Gestão de Portfólio Inteligente" },
      { property: "og:description", content: "Priorize projetos com impacto ESG, PD&I e Lei do Bem em uma plataforma única e auditável." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("vinicius@abgi.com");
  const [senha, setSenha] = useState("••••••••");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <div className="absolute inset-0 bg-brand-gradient opacity-90" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.25),transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(107,62,245,0.4),transparent_50%)]" />

      <div className="relative z-10 grid w-full max-w-5xl gap-8 lg:grid-cols-2 lg:items-center">
        <div className="hidden text-primary-foreground lg:block">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex items-center rounded-xl bg-white/95 px-3.5 py-1.5 shadow-sm">
              <img src="/abgi-logo.png" alt="ABGi" className="h-8 w-auto" />
            </div>
            <span className="text-3xl font-semibold tracking-tight">
              Gestão <span className="font-light">de Portfólio.</span>
            </span>
          </div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Gestão de Portfólio Inteligente
          </h1>
          <p className="mt-4 max-w-md text-lg text-primary-foreground/90">
            Priorize projetos com base em impacto ESG, PD&amp;I e elegibilidade a incentivos fiscais.
            Decisões rastreáveis, auditáveis e orientadas por IA.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-primary-foreground/90">
            {[
              "Framework de priorização por score",
              "Análise automática de aderência à Lei do Bem",
              "Rastreabilidade completa de decisões e evidências",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-foreground/20">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <Card className="border-0 bg-card/95 p-8 shadow-elevated backdrop-blur-md">
          <div className="mb-6">
            <img src="/abgi-logo.png" alt="ABGi" className="mb-4 h-7 w-auto lg:hidden" />
            <h2 className="text-brand-gradient text-2xl font-semibold uppercase tracking-wide">
              Acesso à Plataforma
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Entre com suas credenciais corporativas.
            </p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="senha">Senha</Label>
                <button type="button" className="text-xs text-primary hover:underline">
                  Esqueci a senha
                </button>
              </div>
              <Input id="senha" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full bg-primary-gradient shadow-elevated">
              Entrar
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Ao continuar, você concorda com as políticas de segurança e compliance da plataforma.
            </p>
          </form>
        </Card>
      </div>

      <p className="absolute bottom-4 z-10 text-xs text-primary-foreground/80">
        © 2026 Gestão de Portfólio Inteligente · <Link to="/dashboard" className="underline">acesso demonstrativo</Link>
      </p>
    </div>
  );
}
