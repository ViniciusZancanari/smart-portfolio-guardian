import { createFileRoute } from "@tanstack/react-router";
import { NewGoalView, esgCategories, esgCategoryOrder } from "@/components/goals-view";
import { createGoalFn, getProjectsFn } from "@/lib/portfolio.functions";

export const Route = createFileRoute("/_app/metas/nova")({
  head: () => ({
    meta: [{ title: "Nova Meta ESG · Gestão de Portfólio Inteligente" }],
  }),
  loader: () => getProjectsFn(),
  component: NovaMeta,
});

function NovaMeta() {
  const projects = Route.useLoaderData();

  return (
    <NewGoalView
      title="Nova Meta ESG"
      subtitle="Defina indicador, prazo e projetos vinculados"
      backTo="/metas"
      categoryFieldLabel="Dimensão"
      placeholderTitulo="Ex.: Reduzir emissões Escopo 1 em 30%"
      placeholderIndicador="Ex.: tCO₂e evitadas"
      successText="Meta ESG cadastrada com sucesso"
      errorText="Erro ao cadastrar meta ESG"
      categories={esgCategories}
      categoryOrder={esgCategoryOrder}
      projects={projects}
      onCreate={({ titulo, descricao, category, indicador, baseline, alvo, prazo, progresso, projetosVinculados }) =>
        createGoalFn({
          data: {
            titulo,
            descricao,
            dimensao: category,
            indicador,
            baseline,
            alvo,
            prazo,
            progresso,
            projetosVinculados,
          },
        })
      }
    />
  );
}
