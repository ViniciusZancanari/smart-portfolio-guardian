import { createFileRoute } from "@tanstack/react-router";
import { GoalsListView, esgCategories, esgCategoryOrder } from "@/components/goals-view";
import { deleteGoalFn, getPortfolioDatabaseFn, updateGoalFn } from "@/lib/portfolio.functions";

export const Route = createFileRoute("/_app/metas/")({
  head: () => ({
    meta: [
      { title: "Metas ESG · Gestão de Portfólio Inteligente" },
      { name: "description", content: "Metas ambientais, sociais e de governança vinculadas ao portfólio." },
    ],
  }),
  loader: () => getPortfolioDatabaseFn(),
  component: MetasEsg,
});

function MetasEsg() {
  const { esgGoals, projects } = Route.useLoaderData();

  return (
    <GoalsListView
      title="Metas ESG"
      subtitle="Ambientais, Sociais e de Governança vinculadas aos projetos"
      newTo="/metas/nova"
      categoryFilterLabel="Dimensão"
      allCategoriesLabel="Todas"
      editDialogTitle="Atualizar meta ESG"
      emptyText="Nenhuma meta ESG encontrada para os filtros selecionados."
      updateSuccessText="Meta ESG atualizada"
      updateErrorText="Erro ao atualizar meta ESG"
      deleteSuccessText="Meta ESG removida"
      deleteErrorText="Erro ao remover meta ESG"
      categories={esgCategories}
      categoryOrder={esgCategoryOrder}
      goals={esgGoals.map((g) => ({ ...g, category: g.dimensao }))}
      projects={projects}
      onSave={({ id, titulo, category, indicador, prazo, progresso, projetosVinculados }) =>
        updateGoalFn({
          data: {
            id,
            titulo,
            dimensao: category,
            indicador,
            prazo,
            progresso,
            projetosVinculados,
          },
        })
      }
      onDelete={(id) => deleteGoalFn({ data: id })}
    />
  );
}
