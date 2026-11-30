import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppHeader, type HeaderAlert } from "@/components/app-shell";
import { getPortfolioDatabaseFn } from "@/lib/portfolio.functions";

export const Route = createFileRoute("/_app")({
  loader: async () => {
    const db = await getPortfolioDatabaseFn();
    const dismissed = new Set(db.dismissedAlerts ?? []);
    const alerts: HeaderAlert[] = [
      ...db.projects
        .filter((p) => p.atrasado)
        .map((p) => ({
          id: `prj-${p.id}`,
          titulo: `${p.id} com atraso`,
          detalhe: p.nome,
          to: "/projetos/$id" as const,
          params: { id: p.id },
        })),
      ...db.esgGoals
        .filter((g) => g.progresso < 35)
        .map((g) => ({
          id: `goal-${g.id}`,
          titulo: `Meta ESG ${g.id} em risco (${g.progresso}%)`,
          detalhe: g.titulo,
          to: "/metas" as const,
        })),
      ...db.companyGoals
        .filter((g) => g.progresso < 35)
        .map((g) => ({
          id: `cgoal-${g.id}`,
          titulo: `Meta Empresa ${g.id} em risco (${g.progresso}%)`,
          detalhe: g.titulo,
          to: "/metas-empresa" as const,
        })),
    ].filter((a) => !dismissed.has(a.id));
    return { alerts };
  },
  component: AppLayout,
});

function AppLayout() {
  const { alerts } = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-background">
      <AppHeader alerts={alerts} />
      <main className="mx-auto max-w-[1400px] px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
