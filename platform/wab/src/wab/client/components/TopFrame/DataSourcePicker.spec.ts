import { ApiDataSource } from "@/wab/shared/ApiSchema";

jest.mock("@/wab/shared/data-sources-meta/data-source-registry", () => ({
  getDataSourceMeta: (type: string) => {
    const metas: Record<string, { ops: { type: string }[] }> = {
      postgres: { ops: [{ type: "read" }, { type: "write" }] },
      tutorialdb: { ops: [{ type: "read" }, { type: "write" }] },
      zapier: { ops: [{ type: "write" }] },
      http: { ops: [{ type: "read" }] },
    };
    return metas[type] ?? { ops: [] };
  },
}));

import { filterDataSources } from "@/wab/client/components/TopFrame/DataSourcePicker";

function makeSources(): ApiDataSource[] {
  return [
    {
      id: "pg-1",
      name: "My Postgres DB",
      source: "postgres",
      workspaceId: "w1" as any,
      settings: {},
    },
    {
      id: "pg-2",
      name: "Production Database",
      source: "postgres",
      workspaceId: "w1" as any,
      settings: {},
    },
    {
      id: "zap-1",
      name: "Zapier Hook",
      source: "zapier",
      workspaceId: "w1" as any,
      settings: {},
    },
    {
      id: "http-1",
      name: "REST API",
      source: "http",
      workspaceId: "w1" as any,
      settings: {},
    },
    {
      id: "tut-1",
      name: "Tutorial DB One",
      source: "tutorialdb",
      workspaceId: "w1" as any,
      settings: {},
    },
    {
      id: "tut-2",
      name: "Tutorial DB Two",
      source: "tutorialdb",
      workspaceId: "w1" as any,
      settings: {},
    },
  ];
}

describe("filterDataSources", () => {
  const sources = makeSources();

  describe("tutorial grouping", () => {
    it("splits tutorialdb sources into tutorialSources", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        ""
      );
      expect(tutorialSources.map((s) => s.id)).toEqual(["tut-1", "tut-2"]);
      expect(nonTutorialSources.every((s) => s.source !== "tutorialdb")).toBe(
        true
      );
    });

    it("puts non-tutorialdb sources into nonTutorialSources", () => {
      const { nonTutorialSources } = filterDataSources(sources, "");
      expect(nonTutorialSources.map((s) => s.id)).toEqual([
        "pg-1",
        "pg-2",
        "zap-1",
        "http-1",
      ]);
    });
  });

  describe("search filtering", () => {
    it("returns all sources when search is empty", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        ""
      );
      expect(nonTutorialSources).toHaveLength(4);
      expect(tutorialSources).toHaveLength(2);
    });

    it("filters non-tutorial sources by name", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        "postgres"
      );
      expect(nonTutorialSources.map((s) => s.id)).toEqual(["pg-1"]);
      expect(tutorialSources).toHaveLength(0);
    });

    it("filters tutorial sources by name", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        "Tutorial DB One"
      );
      expect(nonTutorialSources).toHaveLength(0);
      expect(tutorialSources.map((s) => s.id)).toEqual(["tut-1"]);
    });

    it("is case-insensitive", () => {
      const { nonTutorialSources } = filterDataSources(sources, "POSTGRES");
      expect(nonTutorialSources.map((s) => s.id)).toEqual(["pg-1"]);
    });

    it("trims whitespace from query", () => {
      const { nonTutorialSources } = filterDataSources(sources, "  REST  ");
      expect(nonTutorialSources.map((s) => s.id)).toEqual(["http-1"]);
    });

    it("returns empty arrays when nothing matches", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        "nonexistent"
      );
      expect(nonTutorialSources).toHaveLength(0);
      expect(tutorialSources).toHaveLength(0);
    });

    it("matches partial names across both groups", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        "DB"
      );
      expect(nonTutorialSources.map((s) => s.id)).toEqual(["pg-1"]);
      expect(tutorialSources.map((s) => s.id)).toEqual(["tut-1", "tut-2"]);
    });
  });

  describe("readOpsOnly filtering", () => {
    it("excludes write-only sources when readOpsOnly is true", () => {
      const { nonTutorialSources } = filterDataSources(sources, "", true);
      const ids = nonTutorialSources.map((s) => s.id);
      expect(ids).toContain("pg-1");
      expect(ids).toContain("http-1");
      expect(ids).not.toContain("zap-1");
    });

    it("keeps sources with at least one read op", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        "",
        true
      );
      expect(nonTutorialSources.map((s) => s.id)).toEqual([
        "pg-1",
        "pg-2",
        "http-1",
      ]);
      expect(tutorialSources.map((s) => s.id)).toEqual(["tut-1", "tut-2"]);
    });

    it("includes all sources when readOpsOnly is false", () => {
      const { nonTutorialSources } = filterDataSources(sources, "", false);
      expect(nonTutorialSources).toHaveLength(4);
    });

    it("returns empty when readOpsOnly + search matches only write-only sources", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        "zapier",
        true
      );
      expect(nonTutorialSources).toHaveLength(0);
      expect(tutorialSources).toHaveLength(0);
    });
  });

  describe("combined search + readOpsOnly", () => {
    it("applies both filters together", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        "production",
        true
      );
      expect(nonTutorialSources.map((s) => s.id)).toEqual(["pg-2"]);
      expect(tutorialSources).toHaveLength(0);
    });

    it("returns empty when no source passes both filters", () => {
      const { nonTutorialSources, tutorialSources } = filterDataSources(
        sources,
        "nonexistent",
        true
      );
      expect(nonTutorialSources).toHaveLength(0);
      expect(tutorialSources).toHaveLength(0);
    });
  });

  describe("existingSourceId preservation", () => {
    it("does not remove a selected source from results when it matches the search", () => {
      const existingId = "pg-1";
      const { nonTutorialSources } = filterDataSources(
        sources,
        "postgres",
        false
      );
      expect(nonTutorialSources.some((s) => s.id === existingId)).toBe(true);
    });

    it("filtering does not mutate the input array", () => {
      const mutableSources = makeSources();
      const originalLength = mutableSources.length;
      filterDataSources(mutableSources, "postgres", true);
      expect(mutableSources).toHaveLength(originalLength);
    });

    it("clearing search restores all sources including the selected one", () => {
      const existingId = "pg-1";

      // Narrow search excludes existing source
      const narrowed = filterDataSources(sources, "REST", false);
      expect(narrowed.nonTutorialSources.some((s) => s.id === existingId)).toBe(
        false
      );

      // Clear search restores it
      const restored = filterDataSources(sources, "", false);
      expect(
        restored.nonTutorialSources.some((s) => s.id === existingId)
      ).toBe(true);
    });
  });
});
