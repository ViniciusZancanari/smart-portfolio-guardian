import { createFileRoute } from "@tanstack/react-router";
import { GoalsListView, companyCategories, companyCategoryOrder } from "@/components/goals-view";
import {
  deleteCompanyGoalFn,
  getPortfolioDatabaseFn,
  updateCompanyGoalFn,
} from "@/lib/portfolio.functions";

export const Route = createFileRoute("/_app/metas-empresa/")({
  head: () => ({
    meta: [
      { title: "Metas da Empresa · Gestão de Portfólio Inteligente" },
      { name: "description", content: "Metas estratégicas, financeiras, operacionais e de inovação da empresa." },
    ],
  }),
  loader: () => getPortfolioDatabaseFn(),
  component: MetasEmpresa,
});

function MetasEmpresa() {
  const { companyGoals, projects } = Route.useLoaderData();

  return (
    <GoalsListView
      title="Metas da Empresa"
      subtitle="Objetivos financeiros, operacionais e de inovação vinculados ao portfólio"
      newTo="/metas-empresa/nova"
      categoryFilterLabel="Categoria"
      allCategoriesLabel="Todas"
      editDialogTitle="Atualizar meta da empresa"
      emptyText="Nenhuma meta da empresa encontrada para os filtros selecionados."
      updateSuccessText="Meta da empresa atualizada"
      updateErrorText="Erro ao atualizar meta da empresa"
      deleteSuccessText="Meta da empresa removida"
      deleteErrorText="Erro ao remover meta da empresa"
      categories={companyCategories}
      categoryOrder={companyCategoryOrder}
      goals={companyGoals.map((g) => ({ ...g, category: g.categoria }))}
      projects={projects}
      onSave={({ id, titulo, category, indicador, prazo, progresso, projetosVinculados }) =>
        updateCompanyGoalFn({
          data: {
            id,
            titulo,
            categoria: category,
            indicador,
            prazo,
            progresso,
            projetosVinculados,
          },
        })
      }
      onDelete={(id) => deleteCompanyGoalFn({ data: id })}
    />
  );
}
