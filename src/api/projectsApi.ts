import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { SerializedError } from "@reduxjs/toolkit";
import type { NewProject, Project, ProjectSummary } from "../utils/types";

// Seconds a cached project list is reused before opening Load refetches it.
// The list is shared, so it can change, but reopening the dialog shouldn't
// mean waiting for the network every time.
export const LIST_MAX_AGE_SECONDS = 60;

export const projectsApi = createApi({
  reducerPath: "projectsApi",
  baseQuery: fetchBaseQuery({
    // Absolute so it also works in tests, where relative URLs can't be fetched.
    baseUrl: `${globalThis.location?.origin ?? ""}/.netlify/functions`,
  }),
  tagTypes: ["Project"],
  endpoints: (builder) => ({
    // Names and thumbnails only, newest first.
    getProjects: builder.query<ProjectSummary[], void>({
      query: () => "projects",
      providesTags: (result = []) => [
        { type: "Project", id: "LIST" },
        ...result.map(({ id }) => ({ type: "Project" as const, id })),
      ],
    }),
    // One project with its strokes. Kept for a while so reopening a drawing
    // is instant.
    getProject: builder.query<Project, string>({
      query: (id) => ({ url: "projects", params: { id } }),
      providesTags: (_result, _error, id) => [{ type: "Project", id }],
      keepUnusedDataFor: 300,
    }),
    // Saving marks the list as out of date, so the next Load includes it.
    saveProject: builder.mutation<Project, NewProject>({
      query: (project) => ({ url: "projects", method: "POST", body: project }),
      invalidatesTags: [{ type: "Project", id: "LIST" }],
    }),
  }),
});

export const { useGetProjectsQuery, useSaveProjectMutation } = projectsApi;

// A readable message from an RTK Query error.
export function getErrorMessage(
  error: FetchBaseQueryError | SerializedError | undefined
): string {
  if (!error) return "Something went wrong";
  if ("status" in error) {
    const data = error.data as { error?: unknown } | undefined;
    if (data && typeof data.error === "string") return data.error;
    if ("error" in error && typeof error.error === "string") return error.error;
    return `Request failed with status ${error.status}`;
  }
  return error.message ?? "Something went wrong";
}
