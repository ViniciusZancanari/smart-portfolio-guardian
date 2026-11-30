import { createServerFn } from "@tanstack/react-start";
import type {
  Activity,
  CompanyGoal,
  EsgGoal,
  Funding,
  PortfolioAnalysis,
  PortfolioDatabase,
  Project,
  ProjectBundle,
} from "./types";
import type {
  CreateCompanyGoalInput,
  CreateFundingInput,
  CreateGoalInput,
  CreateProjectInput,
  ImportProjectRowInput,
  SaveActivityInput,
  UpdateCompanyGoalInput,
  UpdateFundingInput,
  UpdateGoalInput,
  UpdateProjectInput,
} from "./db.server";

export const getPortfolioDatabaseFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<PortfolioDatabase> => {
    const { readDatabase } = await import("./db.server");
    return readDatabase();
  },
);

export const getProjectsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<Project[]> => {
    const { listProjects } = await import("./db.server");
    return listProjects();
  },
);

export const getProjectBundleFn = createServerFn({ method: "GET" })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<ProjectBundle | null> => {
    const { getProjectBundle } = await import("./db.server");
    return getProjectBundle(id);
  });

export const createProjectFn = createServerFn({ method: "POST" })
  .validator((input: CreateProjectInput) => input)
  .handler(async ({ data }): Promise<Project> => {
    const { createProject } = await import("./db.server");
    return createProject(data);
  });

export const updateProjectFn = createServerFn({ method: "POST" })
  .validator((input: UpdateProjectInput) => input)
  .handler(async ({ data }): Promise<Project> => {
    const { updateProject } = await import("./db.server");
    return updateProject(data);
  });

export const importProjectsFn = createServerFn({ method: "POST" })
  .validator((rows: ImportProjectRowInput[]) => rows)
  .handler(
    async ({
      data,
    }): Promise<{ createdCount: number; updatedCount: number; projects: Project[] }> => {
      const { importProjects } = await import("./db.server");
      return importProjects(data);
    },
  );

export const archiveProjectFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<Project> => {
    const { archiveProject } = await import("./db.server");
    return archiveProject(id);
  });

export const saveActivityFn = createServerFn({ method: "POST" })
  .validator((input: SaveActivityInput) => input)
  .handler(async ({ data }): Promise<Activity> => {
    const { saveActivity } = await import("./db.server");
    return saveActivity(data);
  });

export const deleteActivityFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<{ ok: true }> => {
    const { deleteActivity } = await import("./db.server");
    await deleteActivity(id);
    return { ok: true };
  });

export const createGoalFn = createServerFn({ method: "POST" })
  .validator((input: CreateGoalInput) => input)
  .handler(async ({ data }): Promise<EsgGoal> => {
    const { createGoal } = await import("./db.server");
    return createGoal(data);
  });

export const updateGoalFn = createServerFn({ method: "POST" })
  .validator((input: UpdateGoalInput) => input)
  .handler(async ({ data }): Promise<EsgGoal> => {
    const { updateGoal } = await import("./db.server");
    return updateGoal(data);
  });

export const deleteGoalFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<{ ok: true }> => {
    const { deleteGoal } = await import("./db.server");
    await deleteGoal(id);
    return { ok: true };
  });

export const createCompanyGoalFn = createServerFn({ method: "POST" })
  .validator((input: CreateCompanyGoalInput) => input)
  .handler(async ({ data }): Promise<CompanyGoal> => {
    const { createCompanyGoal } = await import("./db.server");
    return createCompanyGoal(data);
  });

export const updateCompanyGoalFn = createServerFn({ method: "POST" })
  .validator((input: UpdateCompanyGoalInput) => input)
  .handler(async ({ data }): Promise<CompanyGoal> => {
    const { updateCompanyGoal } = await import("./db.server");
    return updateCompanyGoal(data);
  });

export const deleteCompanyGoalFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<{ ok: true }> => {
    const { deleteCompanyGoal } = await import("./db.server");
    await deleteCompanyGoal(id);
    return { ok: true };
  });

export const createFundingFn = createServerFn({ method: "POST" })
  .validator((input: CreateFundingInput) => input)
  .handler(async ({ data }): Promise<Funding> => {
    const { createFunding } = await import("./db.server");
    return createFunding(data);
  });

export const updateFundingFn = createServerFn({ method: "POST" })
  .validator((input: UpdateFundingInput) => input)
  .handler(async ({ data }): Promise<Funding> => {
    const { updateFunding } = await import("./db.server");
    return updateFunding(data);
  });

export const deleteFundingFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<{ ok: true }> => {
    const { deleteFunding } = await import("./db.server");
    await deleteFunding(id);
    return { ok: true };
  });

export const parseFundingPdfFn = createServerFn({ method: "POST" })
  .validator((input: { fileName: string; base64: string }) => input)
  .handler(async ({ data }) => {
    const { parseFundingPdf } = await import("./funding-pdf.server");
    return parseFundingPdf(data.fileName, data.base64);
  });

export const generateAnalysisFn = createServerFn({ method: "POST" })
  .validator((input?: { autor?: string }) => input ?? {})
  .handler(async ({ data }): Promise<PortfolioAnalysis> => {
    const { generateAnalysis } = await import("./db.server");
    return generateAnalysis(data.autor);
  });

export const dismissAlertFn = createServerFn({ method: "POST" })
  .validator((alertId: string) => alertId)
  .handler(async ({ data: alertId }): Promise<string[]> => {
    const { dismissAlert } = await import("./db.server");
    return dismissAlert(alertId);
  });
