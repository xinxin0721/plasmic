import {
  filterDataSources,
  isTutorialSource,
  supportsReadOps,
} from "@/wab/client/components/TopFrame/DataSourcePicker";
import { DataSourceMeta } from "@/wab/shared/data-sources-meta/data-sources";

// ── mocks ────────────────────────────────────────────────────────────

jest.mock("@/wab/shared/data-sources-meta/data-source-registry", () => ({
  ...jest.requireActual(
    "@/wab/shared/data-sources-meta/data-source-registry"
  ),
  getDataSourceMeta: jest.fn(),
}));

import { getDataSourceMeta } from "@/wab/shared/data-sources-meta/data-source-registry";

const mockedMeta = getDataSourceMeta as jest.MockedFunction<
  typeof getDataSourceMeta
>;

// ── helpers ──────────────────────────────────────────────────────────

function stubMeta(sourceType: string, ops: ("read" | "write")[]) {
  mockedMeta.mockImplementation((type: string) => {
    if (type === sourceType) {
      return {
        id: sourceType,
        ops: ops.map((t, i) => ({
          name: `${t}_op_${i}`,
          args: {},
          type: t,
        })),
      } as unknown as DataSourceMeta;
    }
    return jest.requireActual(
      "@/wab/shared/data-sources-meta/data-source-registry"
    ).getDataSourceMeta(type);
  });
}

function stubAllMeta(opsMap: Record<string, ("read" | "write")[]>) {
  mockedMeta.mockImplementation((type: string) => {
    const ops = opsMap[type];
    if (!ops) {
      return jest.requireActual(
        "@/wab/shared/data-sources-meta/data-source-registry"
      ).getDataSourceMeta(type);
    }
    return {
      id: type,
      ops: ops.map((t, i) => ({
        name: `${t}_op_${i}`,
        args: {},
        type: t,
      })),
    } as unknown as DataSourceMeta;
  });
}

function src(id: string, name: string, source: string) {
  return { id, name, source, workspaceId: "ws1", settings: {} };
}

// ── tests ────────────────────────────────────────────────────────────

describe("isTutorialSource", () => {
  it("identifies tutorialdb sources", () => {
    expect(isTutorialSource("tutorialdb")).toBe(true);
  });

  it("returns false for non-tutorial types", () => {
    expect(isTutorialSource("postgres")).toBe(false);
    expect(isTutorialSource("http")).toBe(false);
  });
});

describe("supportsReadOps", () => {
  it("returns true when at least one read op exists", () => {
    stubMeta("postgres", ["read", "write"]);
    expect(supportsReadOps("postgres")).toBe(true);
  });

  it("returns false when only write ops exist", () => {
    stubMeta("postgres", ["write"]);
    expect(supportsReadOps("postgres")).toBe(false);
  });

  it("returns false when ops array is empty", () => {
    stubMeta("postgres", []);
    expect(supportsReadOps("postgres")).toBe(false);
  });
});

describe("filterDataSources – search", () => {
  beforeEach(() => {
    stubAllMeta({
      postgres: ["read", "write"],
      http: ["read", "write"],
      tutorialdb: ["read"],
    });
  });

  it("returns all sources when query is empty", () => {
    const sources = [
      src("1", "My Postgres", "postgres"),
      src("2", "HTTP API", "http"),
    ];
    const result = filterDataSources(sources, false, "");
    expect(result.nonTutorialSources).toHaveLength(2);
    expect(result.tutorialSources).toHaveLength(0);
  });

  it("filters non-tutorial sources by case-insensitive name match", () => {
    const sources = [
      src("1", "My Postgres", "postgres"),
      src("2", "HTTP API", "http"),
      src("3", "Other Postgres", "postgres"),
    ];
    const result = filterDataSources(sources, false, "postgres");
    expect(result.nonTutorialSources.map((s) => s.id)).toEqual(["1", "3"]);
  });

  it("filters tutorial sources by name as well", () => {
    const sources = [
      src("1", "My Postgres", "postgres"),
      src("t1", "Tutorial Alpha", "tutorialdb"),
      src("t2", "Tutorial Beta", "tutorialdb"),
    ];
    const result = filterDataSources(sources, false, "alpha");
    expect(result.nonTutorialSources).toHaveLength(0);
    expect(result.tutorialSources.map((s) => s.id)).toEqual(["t1"]);
  });

  it("matches partial names", () => {
    const sources = [src("1", "Production DB", "postgres")];
    const result = filterDataSources(sources, false, "prod");
    expect(result.nonTutorialSources).toHaveLength(1);
  });

  it("returns empty arrays when nothing matches", () => {
    const sources = [src("1", "My Postgres", "postgres")];
    const result = filterDataSources(sources, false, "zzz");
    expect(result.nonTutorialSources).toHaveLength(0);
    expect(result.tutorialSources).toHaveLength(0);
  });
});

describe("filterDataSources – tutorial grouping", () => {
  beforeEach(() => {
    stubAllMeta({
      postgres: ["read"],
      tutorialdb: ["read"],
    });
  });

  it("separates tutorialdb into tutorialSources", () => {
    const sources = [
      src("1", "PG", "postgres"),
      src("t1", "Tutorial DB", "tutorialdb"),
    ];
    const result = filterDataSources(sources, false, "");
    expect(result.nonTutorialSources.map((s) => s.id)).toEqual(["1"]);
    expect(result.tutorialSources.map((s) => s.id)).toEqual(["t1"]);
  });

  it("returns empty tutorialSources when there are no tutorials", () => {
    const sources = [src("1", "PG", "postgres")];
    const result = filterDataSources(sources, false, "");
    expect(result.nonTutorialSources).toHaveLength(1);
    expect(result.tutorialSources).toHaveLength(0);
  });

  it("keeps multiple tutorial sources in the tutorial group", () => {
    const sources = [
      src("t1", "Tutorial One", "tutorialdb"),
      src("t2", "Tutorial Two", "tutorialdb"),
      src("t3", "Tutorial Three", "tutorialdb"),
    ];
    const result = filterDataSources(sources, false, "");
    expect(result.nonTutorialSources).toHaveLength(0);
    expect(result.tutorialSources).toHaveLength(3);
  });
});

describe("filterDataSources – readOpsOnly", () => {
  it("keeps sources with at least one read op", () => {
    stubAllMeta({
      postgres: ["read", "write"],
      http: ["read"],
    });
    const sources = [
      src("1", "PG", "postgres"),
      src("2", "HTTP", "http"),
    ];
    const result = filterDataSources(sources, true, "");
    expect(result.nonTutorialSources.map((s) => s.id)).toEqual(["1", "2"]);
  });

  it("excludes sources that only have write ops", () => {
    stubAllMeta({
      postgres: ["read", "write"],
      http: ["write"],
    });
    const sources = [
      src("1", "PG", "postgres"),
      src("2", "HTTP", "http"),
    ];
    const result = filterDataSources(sources, true, "");
    expect(result.nonTutorialSources.map((s) => s.id)).toEqual(["1"]);
  });

  it("applies readOpsOnly to tutorial sources too", () => {
    stubAllMeta({
      postgres: ["read"],
      tutorialdb: ["write"],
    });
    const sources = [
      src("1", "PG", "postgres"),
      src("t1", "Tutorial", "tutorialdb"),
    ];
    const result = filterDataSources(sources, true, "");
    expect(result.nonTutorialSources).toHaveLength(1);
    expect(result.tutorialSources).toHaveLength(0);
  });

  it("returns empty when readOpsOnly is true and no sources support read", () => {
    stubAllMeta({
      postgres: ["write"],
      http: ["write"],
      tutorialdb: ["write"],
    });
    const sources = [
      src("1", "PG", "postgres"),
      src("2", "HTTP", "http"),
      src("t1", "Tutorial", "tutorialdb"),
    ];
    const result = filterDataSources(sources, true, "");
    expect(result.nonTutorialSources).toHaveLength(0);
    expect(result.tutorialSources).toHaveLength(0);
  });

  it("skips the readOps check when readOpsOnly is false", () => {
    stubAllMeta({
      postgres: ["write"],
      http: ["write"],
    });
    const sources = [
      src("1", "PG", "postgres"),
      src("2", "HTTP", "http"),
    ];
    const result = filterDataSources(sources, false, "");
    expect(result.nonTutorialSources).toHaveLength(2);
  });
});

describe("filterDataSources – combined filters", () => {
  beforeEach(() => {
    stubAllMeta({
      postgres: ["read", "write"],
      http: ["write"],
      tutorialdb: ["read"],
    });
  });

  it("applies both readOpsOnly and search together", () => {
    const sources = [
      src("1", "My Postgres", "postgres"),
      src("2", "My HTTP", "http"),
      src("t1", "My Tutorial", "tutorialdb"),
    ];
    const result = filterDataSources(sources, true, "my");
    // postgres has read + matches "my" → included
    // http has only write → excluded by readOpsOnly
    // tutorialdb has read + matches "my" → included
    expect(result.nonTutorialSources.map((s) => s.id)).toEqual(["1"]);
    expect(result.tutorialSources.map((s) => s.id)).toEqual(["t1"]);
  });

  it("readOpsOnly narrows first, then search further narrows", () => {
    const sources = [
      src("1", "Alpha Postgres", "postgres"),
      src("2", "Beta Postgres", "postgres"),
      src("3", "Gamma HTTP", "http"),
    ];
    const result = filterDataSources(sources, true, "alpha");
    expect(result.nonTutorialSources.map((s) => s.id)).toEqual(["1"]);
  });
});

describe("selectedSourceId preservation", () => {
  it("filtering does not mutate or depend on the selected id", () => {
    stubAllMeta({ postgres: ["read"] });
    const sources = [
      src("1", "PG Alpha", "postgres"),
      src("2", "PG Beta", "postgres"),
    ];
    const selectedSourceId = "2";

    // Search narrows to only source "1"
    const narrowed = filterDataSources(sources, false, "alpha");
    expect(narrowed.nonTutorialSources.map((s) => s.id)).toEqual(["1"]);
    // The selected id is still "2" — the caller's state is untouched

    // Clearing the search restores all sources including the selected one
    const restored = filterDataSources(sources, false, "");
    expect(restored.nonTutorialSources.map((s) => s.id)).toContain(
      selectedSourceId
    );
  });
});
