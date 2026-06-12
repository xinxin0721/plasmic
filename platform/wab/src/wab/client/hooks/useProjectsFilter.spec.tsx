import { renderHook, act } from "@testing-library/react";
import { createMemoryHistory, MemoryHistory } from "history";
import * as React from "react";
import { Router } from "react-router-dom";
import {
  getQueryParam,
  buildSearchWithQuery,
  useProjectsFilter,
} from "./useProjectsFilter";

// -- Pure function tests --

describe("getQueryParam", () => {
  it("returns empty string for empty search", () => {
    expect(getQueryParam("")).toBe("");
  });

  it("returns empty string when q is missing", () => {
    expect(getQueryParam("?inviteId=abc")).toBe("");
  });

  it("returns q value when present", () => {
    expect(getQueryParam("?q=hello")).toBe("hello");
  });

  it("handles search without leading ?", () => {
    expect(getQueryParam("q=hello")).toBe("hello");
  });

  it("returns empty string when q is explicitly empty", () => {
    expect(getQueryParam("?q=")).toBe("");
  });

  it("returns q among multiple params", () => {
    expect(getQueryParam("?inviteId=abc&q=hello&other=1")).toBe("hello");
  });

  it("decodes percent-encoded value", () => {
    expect(getQueryParam("?q=hello%20world")).toBe("hello world");
  });
});

describe("buildSearchWithQuery", () => {
  it("sets q on empty search", () => {
    expect(buildSearchWithQuery("", "hello")).toBe("q=hello");
  });

  it("removes q when query is empty", () => {
    expect(buildSearchWithQuery("q=old", "")).toBe("");
  });

  it("preserves other params when setting q", () => {
    const result = buildSearchWithQuery("inviteId=abc", "hello");
    expect(result).toContain("inviteId=abc");
    expect(result).toContain("q=hello");
  });

  it("preserves other params when removing q", () => {
    expect(buildSearchWithQuery("inviteId=abc&q=old", "")).toBe("inviteId=abc");
  });

  it("replaces existing q value", () => {
    expect(buildSearchWithQuery("q=old", "new")).toBe("q=new");
  });

  it("handles search with leading ?", () => {
    expect(buildSearchWithQuery("?q=old", "new")).toBe("q=new");
  });

  it("encodes special characters", () => {
    const result = buildSearchWithQuery("", "a&b");
    const parsed = new URLSearchParams(result);
    expect(parsed.get("q")).toBe("a&b");
  });
});

// -- Hook integration tests --

function createWrapper(history: MemoryHistory) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <Router history={history}>{children}</Router>;
  };
}

const mockProject = (name: string, updatedAt = "2024-01-01") =>
  ({ name, updatedAt, workspaceName: "" }) as any;

const mockDatabase = (name: string, updatedAt = "2024-01-01") =>
  ({ name, updatedAt }) as any;

describe("useProjectsFilter URL sync", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("initializes query from URL q param", () => {
    const history = createMemoryHistory({ initialEntries: ["/?q=test"] });
    const { result } = renderHook(
      () => useProjectsFilter([], []),
      { wrapper: createWrapper(history) }
    );
    expect(result.current.props.query).toBe("test");
  });

  it("initializes with empty query when no q param", () => {
    const history = createMemoryHistory({ initialEntries: ["/"] });
    const { result } = renderHook(
      () => useProjectsFilter([], []),
      { wrapper: createWrapper(history) }
    );
    expect(result.current.props.query).toBe("");
  });

  it("writes q to URL when setQuery is called", () => {
    const history = createMemoryHistory({ initialEntries: ["/"] });
    const { result } = renderHook(
      () => useProjectsFilter([], []),
      { wrapper: createWrapper(history) }
    );

    act(() => result.current.props.setQuery("search"));
    expect(history.location.search).toBe("?q=search");
  });

  it("removes q from URL when query is cleared", () => {
    const history = createMemoryHistory({ initialEntries: ["/?q=test"] });
    const { result } = renderHook(
      () => useProjectsFilter([], []),
      { wrapper: createWrapper(history) }
    );

    act(() => result.current.props.setQuery(""));
    expect(history.location.search).toBe("");
  });

  it("preserves other URL params when setting q", () => {
    const history = createMemoryHistory({
      initialEntries: ["/?inviteId=abc"],
    });
    const { result } = renderHook(
      () => useProjectsFilter([], []),
      { wrapper: createWrapper(history) }
    );

    act(() => result.current.props.setQuery("hello"));
    expect(history.location.search).toContain("inviteId=abc");
    expect(history.location.search).toContain("q=hello");
  });

  it("preserves other URL params when clearing q", () => {
    const history = createMemoryHistory({
      initialEntries: ["/?inviteId=abc&q=test"],
    });
    const { result } = renderHook(
      () => useProjectsFilter([], []),
      { wrapper: createWrapper(history) }
    );

    act(() => result.current.props.setQuery(""));
    expect(history.location.search).toBe("?inviteId=abc");
  });

  it("uses history.replace, not push", () => {
    const history = createMemoryHistory({ initialEntries: ["/"] });
    const { result } = renderHook(
      () => useProjectsFilter([], []),
      { wrapper: createWrapper(history) }
    );

    const initialLength = history.length;
    act(() => result.current.props.setQuery("a"));
    act(() => result.current.props.setQuery("ab"));
    act(() => result.current.props.setQuery("abc"));
    expect(history.length).toBe(initialLength);
  });

  it("filters projects using query from URL", () => {
    const history = createMemoryHistory({ initialEntries: ["/?q=alpha"] });
    const projects = [mockProject("alpha"), mockProject("beta")];
    const { result } = renderHook(
      () => useProjectsFilter(projects, []),
      { wrapper: createWrapper(history) }
    );
    expect(result.current.projects.map((p) => p.name)).toEqual(["alpha"]);
  });

  it("filters databases using query from URL", () => {
    const history = createMemoryHistory({ initialEntries: ["/?q=db1"] });
    const dbs = [mockDatabase("db1"), mockDatabase("db2")];
    const { result } = renderHook(
      () => useProjectsFilter([], dbs),
      { wrapper: createWrapper(history) }
    );
    expect(result.current.databases.map((d) => d.name)).toEqual(["db1"]);
  });
});
