import { ProjectsFilterProps } from "@/wab/client/components/dashboard/ProjectsFilter";
import { Matcher } from "@/wab/client/components/view-common";
import { ApiCmsDatabase, ApiProject } from "@/wab/shared/ApiSchema";
import { sortBy } from "lodash";
import * as React from "react";
import { useHistory } from "react-router-dom";
import { useLocalStorage } from "react-use";

const orderByStorageKey = "projectsFilter-orderBy";
const defaultOrderBy = "updatedAt";

export function getQueryParam(search: string): string {
  return new URLSearchParams(search).get("q") || "";
}

export function buildSearchWithQuery(
  currentSearch: string,
  query: string
): string {
  const params = new URLSearchParams(currentSearch);
  if (query) {
    params.set("q", query);
  } else {
    params.delete("q");
  }
  return params.toString();
}

interface UseProjectsFilter {
  projects: ApiProject[];
  databases: ApiCmsDatabase[];
  props: ProjectsFilterProps;
  matcher: Matcher;
}

export function useProjectsFilter(
  unsortedProjects: ApiProject[] | undefined,
  unsortedDatabases: ApiCmsDatabase[] | undefined,
  matchWorkspace = true
): UseProjectsFilter {
  const history = useHistory();
  const [orderBy, setOrderBy] = useLocalStorage<string | null>(
    orderByStorageKey,
    defaultOrderBy
  );
  const [query, setQueryState] = React.useState(() =>
    getQueryParam(history.location.search)
  );

  const setQuery = React.useCallback(
    (newQuery: string) => {
      setQueryState(newQuery);
      const newSearch = buildSearchWithQuery(
        history.location.search,
        newQuery
      );
      history.replace({
        ...history.location,
        search: newSearch ? `?${newSearch}` : "",
      });
    },
    [history]
  );

  const matcher = new Matcher(query);
  const filteredProjects = unsortedProjects?.filter(
    (p) =>
      matcher.matches(p.name) ||
      (matchWorkspace && matcher.matches(p.workspaceName || ""))
  );
  const filteredDatabases = unsortedDatabases?.filter((d) =>
    matcher.matches(d.name)
  );

  const projects =
    orderBy === "updatedAt"
      ? sortBy(filteredProjects, (p) => p.updatedAt).reverse()
      : sortBy(filteredProjects, (p) => p.name);

  const databases =
    orderBy === "updatedAt"
      ? sortBy(filteredDatabases, (p) => p.updatedAt).reverse()
      : sortBy(filteredDatabases, (p) => p.name);

  return {
    projects,
    databases,
    matcher,
    props: {
      query,
      setQuery,
      orderBy: orderBy || defaultOrderBy,
      setOrderBy,
    },
  };
}
