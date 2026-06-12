import { DataSourceModal } from "@/wab/client/components/modals/DataSourceModal";
import { Spinner } from "@/wab/client/components/widgets";
import Button from "@/wab/client/components/widgets/Button";
import { Icon } from "@/wab/client/components/widgets/Icon";
import IconButton from "@/wab/client/components/widgets/IconButton";
import { Modal } from "@/wab/client/components/widgets/Modal";
import Select from "@/wab/client/components/widgets/Select";
import { useAppCtx } from "@/wab/client/contexts/AppContexts";
import RefreshsvgIcon from "@/wab/client/plasmic/plasmic_kit_icons/icons/PlasmicIcon__RefreshSvg";
import { ApiProject, WorkspaceId } from "@/wab/shared/ApiSchema";
import {
  DataSourceType,
  getDataSourceMeta,
} from "@/wab/shared/data-sources-meta/data-source-registry";
import {
  A_DATA_SOURCE_LOWER,
  DATA_SOURCE_CAP,
  DATA_SOURCE_LOWER,
  DATA_SOURCE_PLURAL_LOWER,
} from "@/wab/shared/Labels";
import { APP_ROUTES } from "@/wab/shared/route/app-routes";
import { fillRoute } from "@/wab/shared/route/route";
import { Form, Input } from "antd";
import React from "react";
import useSWR from "swr";

/**
 * Check if a data source type supports at least one read operation.
 */
export function supportsReadOps(sourceType: string): boolean {
  return getDataSourceMeta(sourceType).ops.some((op) => op.type === "read");
}

/**
 * Check whether a data source type is the built-in tutorial database.
 */
export function isTutorialSource(sourceType: string): boolean {
  return sourceType === "tutorialdb";
}

/**
 * Filter and split data sources into non-tutorial / tutorial groups,
 * applying readOpsOnly and search query constraints.
 */
export function filterDataSources(
  sources: { name: string; source: string }[],
  readOpsOnly: boolean,
  searchQuery: string
) {
  const query = searchQuery.toLowerCase();
  const matches = (s: { name: string; source: string }) => {
    if (readOpsOnly && !supportsReadOps(s.source)) return false;
    if (query && !s.name.toLowerCase().includes(query)) return false;
    return true;
  };
  return {
    nonTutorialSources: sources.filter(
      (s) => !isTutorialSource(s.source) && matches(s)
    ),
    tutorialSources: sources.filter(
      (s) => isTutorialSource(s.source) && matches(s)
    ),
  };
}

interface DataSourcePickerProps {
  sourceType?: DataSourceType;
  existingSourceId: string | undefined;
  readOpsOnly?: boolean;
  onSelected: (result: { sourceId: string } | undefined) => Promise<void>;
  onCanceled: () => void;
  project: ApiProject;
}

export function DataSourcePicker({
  sourceType,
  existingSourceId,
  readOpsOnly,
  onSelected,
  onCanceled,
  project,
}: DataSourcePickerProps) {
  const appCtx = useAppCtx();

  const thisProjectsWorkspace =
    project.workspaceId &&
    appCtx.workspaces.find((w) => w.id === project.workspaceId);
  const { data, mutate, isValidating } = useSWR(
    () =>
      thisProjectsWorkspace
        ? `/data-source/sources?workspaceId=${thisProjectsWorkspace!.id}`
        : null,
    async () => await appCtx.api.listDataSources(thisProjectsWorkspace!.id)
  );

  const [addNewDataSourceForWorkspace, setAddNewDataSourceForWorkspace] =
    React.useState<WorkspaceId>();
  const [selectedSourceId, setSelectedSourceId] =
    React.useState(existingSourceId);
  const [searchQuery, setSearchQuery] = React.useState("");

  return (
    <>
      <Modal
        open
        title={`Select ${DATA_SOURCE_LOWER}`}
        onCancel={onCanceled}
        footer={null}
        onOk={() =>
          onSelected(
            selectedSourceId ? { sourceId: selectedSourceId } : undefined
          )
        }
      >
        <Form
          labelCol={{
            span: 4,
          }}
          wrapperCol={{
            span: 20,
          }}
          onFinish={async () => {
            await onSelected(
              selectedSourceId ? { sourceId: selectedSourceId } : undefined
            );
          }}
        >
          {!thisProjectsWorkspace ? (
            <Form.Item wrapperCol={{ span: 24 }}>
              Your project doesn't belong in a workspace. You can only use data
              sources from a project in a workspace.
            </Form.Item>
          ) : !data ? (
            <Form.Item wrapperCol={{ span: 24 }}>
              <Spinner />
            </Form.Item>
          ) : (
            (() => {
              const sources =
                data.find(
                  ({ workspace, dataSources }) =>
                    workspace.id === thisProjectsWorkspace.id
                )?.dataSources ?? [];
              const { nonTutorialSources, tutorialSources } = filterDataSources(
                sources,
                !!readOpsOnly,
                searchQuery
              );
              const hasFilteredSources =
                nonTutorialSources.length > 0 || tutorialSources.length > 0;
              return (
                <Form.Item label={DATA_SOURCE_CAP} name={"sourceId"}>
                  <Input
                    placeholder="Search integrations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    allowClear
                    style={{ marginBottom: 8 }}
                  />
                  <div className="flex">
                    <Select
                      name={"dataSource"}
                      value={selectedSourceId}
                      onChange={(selectedId) => {
                        if (selectedId === "create") {
                          setAddNewDataSourceForWorkspace(
                            thisProjectsWorkspace.id
                          );
                        } else {
                          setSelectedSourceId(selectedId ?? undefined);
                        }
                      }}
                      placeholder={`Select ${A_DATA_SOURCE_LOWER} from your workspace to use`}
                      isDisabled={isValidating}
                      type="bordered"
                      className="flex-fill"
                    >
                      <Select.Option
                        key="create"
                        textValue={`Create new ${DATA_SOURCE_LOWER}`}
                        value="create"
                      >
                        Create a new {DATA_SOURCE_LOWER}...
                      </Select.Option>
                      {nonTutorialSources.map((source) => (
                        <Select.Option
                          key={source.id}
                          textValue={source.name}
                          value={source.id}
                        >
                          {source.name}
                        </Select.Option>
                      ))}
                      {tutorialSources.length > 0 && (
                        <Select.OptionGroup title="Plasmic Tutorial Integrations">
                          {tutorialSources.map((source) => (
                            <Select.Option
                              key={source.id}
                              textValue={source.name}
                              value={source.id}
                            >
                              {source.name}
                            </Select.Option>
                          ))}
                        </Select.OptionGroup>
                      )}
                    </Select>
                    <IconButton onClick={() => mutate()}>
                      <Icon icon={RefreshsvgIcon} />
                    </IconButton>
                  </div>
                  {!hasFilteredSources && (
                    <div
                      style={{ color: "#999", marginTop: 4 }}
                      data-test-id="data-source-picker-empty"
                    >
                      {searchQuery
                        ? "No matching integrations."
                        : "Your workspace has no integrations that support the required operations."}
                    </div>
                  )}
                </Form.Item>
              );
            })()
          )}
          <Form.Item wrapperCol={{ offset: 4, span: 20 }}>
            <Button
              className="mr-sm"
              type="primary"
              htmlType="submit"
              data-test-id="prompt-submit"
              disabled={!selectedSourceId}
            >
              Confirm
            </Button>
            <Button className="mr-sm" onClick={onCanceled}>
              Cancel
            </Button>
            {thisProjectsWorkspace && (
              <a
                target={"_blank"}
                href={
                  fillRoute(APP_ROUTES.workspace, {
                    workspaceId: thisProjectsWorkspace.id,
                  }) + "#tab=dataSources"
                }
              >
                Manage {DATA_SOURCE_PLURAL_LOWER}
              </a>
            )}
          </Form.Item>
        </Form>
      </Modal>
      {addNewDataSourceForWorkspace && (
        <DataSourceModal
          key={addNewDataSourceForWorkspace}
          appCtx={appCtx}
          editingDataSource="new"
          workspaceId={addNewDataSourceForWorkspace}
          onDone={() => setAddNewDataSourceForWorkspace(undefined)}
          onUpdate={async (source) => {
            await mutate();
            setSelectedSourceId(source.id);
          }}
          dataSourceType={sourceType}
          readOpsOnly={readOpsOnly}
        />
      )}
    </>
  );
}
