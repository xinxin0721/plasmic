import { renderHook, act } from "@testing-library/react";
import { createMemoryHistory, MemoryHistory } from "history";
import * as React from "react";
import { Router } from "react-router";
import { useProjectsFilter } from "./useProjectsFilter";
import type {
  ApiProject,
  ApiCmsDatabase,
  ProjectId,
  WorkspaceId,
  CmsDatabaseId,
} from "@/wab/shared/ApiSchema";

// -- Fixture helpers --

function makeProject(overrides: Partial<ApiProject> = {}): ApiProject {
  return {
    id: `proj-${Math.random()}` as ProjectId,
    name: "Test Project",
    hostUrl: null,
    clonedFromProjectId: null,
    inviteOnly: false,
    defaultAccessLevel: "editor",
    workspaceId: null,
    workspaceName: null,
    parentTeamId: null,
    teamId: null,
    teamName: null,
    projectApiToken: null,
    featureTier: null,
    uiConfig: null,
    contentCreatorConfig: null,
    extraData: null,
    readableByPublic: false,
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    deletedAt: null,
    createdById: null,
    updatedById: null,
    deletedById: null,
    ...overrides,
  };
}

function makeDatabase(overrides: Partial<ApiCmsDatabase> = {}): ApiCmsDatabase {
  return {
    id: `db-${Math.random()}` as CmsDatabaseId,
    name: "Test Database",
    workspaceId: "ws-1" as WorkspaceId,
    extraData: { locales: [] },
    tables: [],
    publicToken: "pub",
    secretToken: undefined,
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    deletedAt: null,
    createdById: null,
    updatedById: null,
    deletedById: null,
    ...overrides,
  };
}

// -- Test helpers --

function createWrapper(history: MemoryHistory) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(Router, { history }, children);
  };
}

const sampleProjects = [
  makeProject({ name: "Alpha App", updatedAt: "2024-06-01T00:00:00Z" }),
  makeProject({ name: "Beta Site", updatedAt: "2024-06-02T00:00:00Z" }),
  makeProject({
    name: "Gamma Tool",
    workspaceName: "Design Team",
    updatedAt: "2024-06-03T00:00:00Z",
  }),
];

const sampleDatabases = [
  makeDatabase({ name: "Products DB", updatedAt: "2024-06-01T00:00:00Z" }),
  makeDatabase({ name: "Orders DB", updatedAt: "2024-06-02T00:00:00Z" }),
];

// -- Tests --

describe("useProjectsFilter", () => {
  it("reads initial query from URL search params", () => {
    const history = createMemoryHistory({
      initialEntries: ["/projects?q=Alpha"],
    });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper: createWrapper(history) }
    );

    expect(result.current.props.query).toBe("Alpha");
    expect(result.current.projects).toHaveLength(1);
    expect(result.current.projects[0].name).toBe("Alpha App");
  });

  it("returns empty query when URL has no search param", () => {
    const history = createMemoryHistory({ initialEntries: ["/projects"] });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper: createWrapper(history) }
    );

    expect(result.current.props.query).toBe("");
    expect(result.current.projects).toHaveLength(sampleProjects.length);
  });

  it("updates URL when setQuery is called", () => {
    const history = createMemoryHistory({ initialEntries: ["/projects"] });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper: createWrapper(history) }
    );

    act(() => {
      result.current.props.setQuery("Beta");
    });

    expect(result.current.props.query).toBe("Beta");
    const params = new URLSearchParams(history.location.search);
    expect(params.get("q")).toBe("Beta");
    expect(result.current.projects).toHaveLength(1);
    expect(result.current.projects[0].name).toBe("Beta Site");
  });

  it("removes query param from URL when setQuery is called with empty string", () => {
    const history = createMemoryHistory({
      initialEntries: ["/projects?q=Alpha"],
    });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper: createWrapper(history) }
    );

    expect(result.current.props.query).toBe("Alpha");

    act(() => {
      result.current.props.setQuery("");
    });

    expect(result.current.props.query).toBe("");
    expect(history.location.search).not.toContain("q=");
    expect(result.current.projects).toHaveLength(sampleProjects.length);
  });

  it("preserves existing URL params when setting query", () => {
    const history = createMemoryHistory({
      initialEntries: ["/orgs/team1?inviteId=abc123"],
    });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper: createWrapper(history) }
    );

    act(() => {
      result.current.props.setQuery("Gamma");
    });

    const params = new URLSearchParams(history.location.search);
    expect(params.get("inviteId")).toBe("abc123");
    expect(params.get("q")).toBe("Gamma");
  });

  it("restores query after remount (simulates page refresh)", () => {
    const history = createMemoryHistory({
      initialEntries: ["/projects?q=persist"],
    });
    const wrapper = createWrapper(history);

    // First mount
    const { result: first, unmount } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper }
    );
    expect(first.current.props.query).toBe("persist");

    // Unmount (simulating navigation away)
    unmount();

    // Remount with same history (simulating coming back / refresh)
    const { result: second } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper }
    );
    expect(second.current.props.query).toBe("persist");
  });

  it("syncs query state when URL changes externally (e.g. browser back/forward)", () => {
    const history = createMemoryHistory({
      initialEntries: ["/projects", "/projects?q=foo"],
      initialIndex: 1,
    });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper: createWrapper(history) }
    );

    // Initially reads "foo" from URL
    expect(result.current.props.query).toBe("foo");

    // Simulate browser back: navigate to the previous entry (no query)
    act(() => {
      history.goBack();
    });

    // useEffect should sync local state with the new URL
    expect(result.current.props.query).toBe("");

    // Simulate browser forward: navigate back to the entry with query
    act(() => {
      history.goForward();
    });

    expect(result.current.props.query).toBe("foo");
  });

  it("filters databases using the same matcher as projects", () => {
    const history = createMemoryHistory({
      initialEntries: ["/projects?q=Products"],
    });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper: createWrapper(history) }
    );

    expect(result.current.props.query).toBe("Products");
    expect(result.current.databases).toHaveLength(1);
    expect(result.current.databases[0].name).toBe("Products DB");
    expect(result.current.projects).toHaveLength(0);
  });

  it("orderBy from localStorage is independent of URL query", () => {
    const history = createMemoryHistory({
      initialEntries: ["/projects?q=Alpha"],
    });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, sampleDatabases),
      { wrapper: createWrapper(history) }
    );

    // Default orderBy is "updatedAt"
    expect(result.current.props.orderBy).toBe("updatedAt");

    // Change orderBy
    act(() => {
      result.current.props.setOrderBy("name");
    });

    expect(result.current.props.orderBy).toBe("name");
    // URL query should still be intact
    const params = new URLSearchParams(history.location.search);
    expect(params.get("q")).toBe("Alpha");
  });

  it("matches workspace name when matchWorkspace is true", () => {
    const history = createMemoryHistory({
      initialEntries: ["/projects?q=Design"],
    });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, [], true),
      { wrapper: createWrapper(history) }
    );

    // "Design Team" is a workspace name on "Gamma Tool"
    expect(result.current.projects).toHaveLength(1);
    expect(result.current.projects[0].name).toBe("Gamma Tool");
  });

  it("does not match workspace name when matchWorkspace is false", () => {
    const history = createMemoryHistory({
      initialEntries: ["/projects?q=Design"],
    });
    const { result } = renderHook(
      () => useProjectsFilter(sampleProjects, [], false),
      { wrapper: createWrapper(history) }
    );

    expect(result.current.projects).toHaveLength(0);
  });
});
