import { createFileRoute } from "@tanstack/react-router";
import { NewGoalView, companyCategories, companyCategoryOrder } from "@/components/goals-view";
import { createCompanyGoalFn, getProjectsFn } from "@/lib/portfolio.functions";

export const Route = createFileRoute("/_app/metas-empresa/nova")({
  head: () => ({
    meta: [{ title: "Nova Meta da Empresa · Gestão de Portfólio Inteligente" }],
  }),
  loader: () => getProjectsFn(),
  component: NovaMetaEmpresa,
});

function NovaMetaEmpresa() {
  const projects = Route.useLoaderData();

  return (
    <NewGoalView
      title="Nova Meta da Empresa"
      subtitle="Defina indicador estratégico, prazo e projetos vinculados"
      backTo="/metas-empresa"
      categoryFieldLabel="Categoria"
      placeholderTitulo="Ex.: Aumentar receita com novos produtos em 25%"
      placeholderIndicador="Ex.: % receita de inovação"
      successText="Meta da empresa cadastrada com sucesso"
      errorText="Erro ao cadastrar meta da empresa"
      categories={companyCategories}
      categoryOrder={companyCategoryOrder}
      projects={projects}
      onCreate={({ titulo, descricao, category, indicador, baseline, alvo, prazo, progresso, projetosVinculados }) =>
        createCompanyGoalFn({
          data: {
            titulo,
            descricao,
            categoria: category,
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
