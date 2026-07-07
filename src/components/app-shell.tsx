import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, Wrench, ChevronDown, LayoutDashboard, FolderKanban, Target, Landmark, Sparkles, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/projetos", label: "Projetos", icon: FolderKanban },
  { to: "/metas", label: "Metas ESG", icon: Target },
  { to: "/financiamento", label: "Financiamento", icon: Landmark },
  { to: "/analise", label: "Análise IA", icon: Sparkles },
];

export function AppHeader() {
  const path = useRouterState({ select: (s) => s.location.pathname });

  return (
    <header className="bg-brand-gradient sticky top-0 z-40 w-full">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-8 px-6">
        <Link to="/dashboard" className="flex items-center gap-2 text-primary-foreground">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-foreground/15 backdrop-blur-sm">
            <span className="text-lg">▶</span>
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
            const active = path.startsWith(n.to);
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
          <Button
            variant="secondary"
            size="sm"
            className="rounded-full bg-background/95 text-foreground hover:bg-background"
          >
            <Bell className="h-4 w-4" />
            <span className="ml-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background">
              3
            </span>
            <ChevronDown className="ml-1 h-3 w-3" />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="rounded-full bg-background/95 text-foreground hover:bg-background"
          >
            <Wrench className="h-4 w-4" />
            <ChevronDown className="ml-1 h-3 w-3" />
          </Button>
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
              <DropdownMenuItem>Perfil</DropdownMenuItem>
              <DropdownMenuItem>Preferências</DropdownMenuItem>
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
