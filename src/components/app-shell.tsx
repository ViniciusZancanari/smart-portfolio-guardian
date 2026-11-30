import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { Bell, Wrench, ChevronDown, LayoutDashboard, FolderKanban, Target, Building2, Landmark, Sparkles, Home, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { dismissAlertFn } from "@/lib/portfolio.functions";

export type HeaderAlert =
  | {
      id: string;
      titulo: string;
      detalhe: string;
      to: "/projetos/$id";
      params: { id: string };
    }
  | {
      id: string;
      titulo: string;
      detalhe: string;
      to: "/metas" | "/metas-empresa";
    };

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/projetos", label: "Projetos", icon: FolderKanban },
  { to: "/metas", label: "Metas ESG", icon: Target },
  { to: "/metas-empresa", label: "Metas da Empresa", icon: Building2 },
  { to: "/financiamento", label: "Financiamento", icon: Landmark },
  { to: "/analise", label: "Análise IA", icon: Sparkles },
];

export function AppHeader({ alerts = [] }: { alerts?: HeaderAlert[] }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const router = useRouter();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const visibleAlerts = alerts.filter((a) => !dismissedIds.includes(a.id));

  async function handleAlertClick(alertId: string) {
    setDismissedIds((prev) => (prev.includes(alertId) ? prev : [...prev, alertId]));
    try {
      await dismissAlertFn({ data: alertId });
      await router.invalidate();
    } catch {
      // mantém estado otimista caso falhe
    }
  }

  return (
    <header className="bg-brand-gradient sticky top-0 z-40 w-full">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-8 px-6">
        <Link to="/dashboard" className="flex items-center gap-3 text-primary-foreground">
          <div className="flex items-center rounded-lg bg-white/95 px-2.5 py-1 shadow-sm">
            <img src="/abgi-logo.png" alt="ABGi" className="h-6 w-auto" />
          </div>
          <span className="text-lg font-semibold tracking-tight">
            Gestão <span className="font-light">de Portfólio.</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm text-primary-foreground/90 transition hover:bg-primary-foreground/15"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
          {nav.slice(1).map((n) => {
            const active = path === n.to || path.startsWith(`${n.to}/`);
            const Icon = n.icon;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition ${
                  active
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "text-primary-foreground/90 hover:bg-primary-foreground/15"
                }`}
              >
                <Icon className="h-4 w-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="sm"
                className="rounded-full bg-background/95 text-foreground hover:bg-background"
              >
                <Bell className="h-4 w-4" />
                <span className="ml-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background">
                  {visibleAlerts.length}
                </span>
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>Alertas do portfólio</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {visibleAlerts.length === 0 ? (
                <div className="px-2 py-3 text-xs text-muted-foreground">
                  Nenhum alerta ativo no momento.
                </div>
              ) : (
                visibleAlerts.map((a) => (
                  <DropdownMenuItem key={a.id} asChild>
                    {a.to === "/projetos/$id" ? (
                      <Link
                        to="/projetos/$id"
                        params={a.params}
                        onClick={() => void handleAlertClick(a.id)}
                        className="flex flex-col items-start gap-0.5"
                      >
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {a.titulo}
                        </span>
                        <span className="line-clamp-1 text-xs text-muted-foreground">
                          {a.detalhe}
                        </span>
                      </Link>
                    ) : (
                      <Link
                        to={a.to}
                        onClick={() => void handleAlertClick(a.id)}
                        className="flex flex-col items-start gap-0.5"
                      >
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-warning">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {a.titulo}
                        </span>
                        <span className="line-clamp-1 text-xs text-muted-foreground">
                          {a.detalhe}
                        </span>
                      </Link>
                    )}
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="sm"
                className="rounded-full bg-background/95 text-foreground hover:bg-background"
              >
                <Wrench className="h-4 w-4" />
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Atalhos rápidos</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/projetos/novo">Cadastrar projeto</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/metas/nova">Cadastrar meta ESG</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/metas-empresa/nova">Cadastrar meta da empresa</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/financiamento/novo">Cadastrar financiamento</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/analise">Gerar análise IA</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="sm"
                className="rounded-full bg-background/95 text-foreground hover:bg-background"
              >
                <span className="mr-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                  V
                </span>
                Vinicius
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Minha conta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/dashboard">Visão geral</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/analise">Análise IA</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/">Sair</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-brand-gradient text-2xl font-semibold uppercase tracking-wide">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
