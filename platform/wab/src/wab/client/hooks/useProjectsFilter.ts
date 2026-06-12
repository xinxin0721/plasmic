import { ProjectsFilterProps } from "@/wab/client/components/dashboard/ProjectsFilter";
import { Matcher } from "@/wab/client/components/view-common";
import { ApiCmsDatabase, ApiProject } from "@/wab/shared/ApiSchema";
import { sortBy } from "lodash";
import * as React from "react";
import { useHistory, useLocation } from "react-router";
import { useLocalStorage } from "react-use";

const orderByStorageKey = "projectsFilter-orderBy";
const defaultOrderBy = "updatedAt";
const SEARCH_QUERY_PARAM = "q";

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
  const location = useLocation();
  const history = useHistory();

  const [orderBy, setOrderBy] = useLocalStorage<string | null>(
    orderByStorageKey,
    defaultOrderBy
  );

  const [query, setQueryRaw] = React.useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get(SEARCH_QUERY_PARAM) ?? "";
  });

  const setQuery = React.useCallback(
    (newQuery: string) => {
      setQueryRaw(newQuery);
      const params = new URLSearchParams(location.search);
      if (newQuery) {
        params.set(SEARCH_QUERY_PARAM, newQuery);
      } else {
        params.delete(SEARCH_QUERY_PARAM);
      }
      const newSearch = params.toString();
      history.replace(
        newSearch ? `${location.pathname}?${newSearch}` : location.pathname
      );
    },
    [history, location.pathname, location.search]
  );

  // Sync local state when URL changes externally (e.g. browser back/forward)
  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlQuery = params.get(SEARCH_QUERY_PARAM) ?? "";
    setQueryRaw((prev) => (prev !== urlQuery ? urlQuery : prev));
  }, [location.search]);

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
