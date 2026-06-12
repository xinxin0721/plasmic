import { ApiWorkspace, WorkspaceId } from "@/wab/shared/ApiSchema";
import { getCandidateWorkspacesForMove } from "./dashboard-actions";

function makeWorkspace(id: string): ApiWorkspace {
  return { id } as ApiWorkspace;
}

describe("getCandidateWorkspacesForMove", () => {
  const ws1 = makeWorkspace("ws-1");
  const ws2 = makeWorkspace("ws-2");
  const ws3 = makeWorkspace("ws-3");
  const workspaces = [ws1, ws2, ws3];

  it("excludes the current workspace from candidates", () => {
    const result = getCandidateWorkspacesForMove(workspaces, "ws-2" as WorkspaceId);
    expect(result.map((w) => w.id)).toEqual(["ws-1", "ws-3"]);
  });

  it("returns all workspaces when currentWorkspaceId is null", () => {
    const result = getCandidateWorkspacesForMove(workspaces, null);
    expect(result).toEqual(workspaces);
  });

  it("returns all workspaces when currentWorkspaceId does not match any", () => {
    const result = getCandidateWorkspacesForMove(
      workspaces,
      "ws-unknown" as WorkspaceId
    );
    expect(result).toEqual(workspaces);
  });

  it("returns empty array when current workspace is the only one", () => {
    const result = getCandidateWorkspacesForMove([ws1], "ws-1" as WorkspaceId);
    expect(result).toEqual([]);
  });
});
