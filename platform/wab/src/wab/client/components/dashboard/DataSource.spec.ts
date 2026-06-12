import { handleMoveDataSource } from "@/wab/client/components/dashboard/DataSource";
import { promptMoveToWorkspace } from "@/wab/client/components/dashboard/dashboard-actions";
import { notification } from "antd";
import { WorkspaceId } from "@/wab/shared/ApiSchema";

jest.mock("@/wab/client/components/dashboard/dashboard-actions", () => ({
  promptMoveToWorkspace: jest.fn(),
}));

jest.mock("antd", () => ({
  notification: { success: jest.fn() },
}));

const mockPrompt = promptMoveToWorkspace as jest.MockedFunction<
  typeof promptMoveToWorkspace
>;

function makeFakeAppCtx() {
  return {
    api: {
      updateDataSource: jest.fn().mockResolvedValue(undefined),
    },
  } as any;
}

function makeFakeSource(workspaceId: string) {
  return {
    id: "ds-1",
    name: "My Integration",
    workspaceId: workspaceId as WorkspaceId,
    source: "postgres" as any,
    settings: {},
  };
}

describe("handleMoveDataSource", () => {
  beforeEach(() => jest.clearAllMocks());

  it("passes source.workspaceId to promptMoveToWorkspace", async () => {
    mockPrompt.mockResolvedValue(undefined);
    const appCtx = makeFakeAppCtx();
    const source = makeFakeSource("ws-current");
    const onUpdate = jest.fn();

    await handleMoveDataSource(appCtx, source, onUpdate);

    expect(mockPrompt).toHaveBeenCalledWith(
      appCtx,
      "ws-current",
      false,
      "Move"
    );
  });

  it("does not call updateDataSource when user cancels", async () => {
    mockPrompt.mockResolvedValue(undefined);
    const appCtx = makeFakeAppCtx();
    const source = makeFakeSource("ws-current");
    const onUpdate = jest.fn();

    await handleMoveDataSource(appCtx, source, onUpdate);

    expect(appCtx.api.updateDataSource).not.toHaveBeenCalled();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("calls updateDataSource and notifies on success", async () => {
    const targetWorkspace = { id: "ws-target", name: "Target WS" };
    mockPrompt.mockResolvedValue({
      result: "workspace",
      workspace: targetWorkspace as any,
    });
    const appCtx = makeFakeAppCtx();
    const source = makeFakeSource("ws-current");
    const onUpdate = jest.fn().mockResolvedValue(undefined);

    await handleMoveDataSource(appCtx, source, onUpdate);

    expect(appCtx.api.updateDataSource).toHaveBeenCalledWith("ds-1", {
      workspaceId: "ws-target",
    });
    expect(notification.success).toHaveBeenCalledWith({
      message: "Integration My Integration moved to Target WS",
    });
    expect(onUpdate).toHaveBeenCalled();
  });
});
