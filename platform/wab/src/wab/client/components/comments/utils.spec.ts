import {
  TplCommentThread,
  TplCommentThreads,
  computeCommentStats,
  filterThreadsBySearch,
  getSubjectVariantsKey,
} from "@/wab/client/components/comments/utils";
import { ApiComment } from "@/wab/shared/ApiSchema";
import * as Components from "@/wab/shared/core/components";
import { ComponentType } from "@/wab/shared/core/components";
import * as Tpls from "@/wab/shared/core/tpls";
import { StateParam, TplNode } from "@/wab/shared/model/classes";
import {
  mkBaseVariant,
  mkComponentVariantGroup,
  mkVariant,
} from "@/wab/shared/Variants";
import * as STpls from "@/wab/test/tpls";

describe("computeCommentStats", () =>
  it("should correctly compute comment stats", function () {
    const xs1: TplNode[] = [];
    const xs2: TplNode[] = [];

    xs1[0] = Tpls.mkTplTag("div", [
      (xs1[1] = STpls.mkTplTestText("hello")),
      (xs1[2] = Tpls.mkTplTag("span")),
      (xs2[3] = Tpls.mkTplTag("span")),
      (xs2[4] = STpls.mkTplTestText("goodbye")),
    ]);

    xs2[0] = Tpls.mkTplTag("div", [
      (xs2[1] = STpls.mkTplTestText("hello")),
      (xs2[2] = Tpls.mkTplTag("span")),
      (xs2[3] = Tpls.mkTplTag("span")),
      (xs2[4] = STpls.mkTplTestText("goodbye")),
    ]);

    const v0 = mkBaseVariant();
    const v1SingleChoiceVariants = [0, 1, 2].map((i) => {
      return mkVariant({
        name: `v1-single-variant${i}`,
      });
    });

    const v1SingleGroup = mkComponentVariantGroup({
      // The param is neglible for this test
      param: {} as StateParam,
      multi: false,
      variants: v1SingleChoiceVariants,
    });

    const component1 = Components.mkComponent({
      name: "my component1",
      type: ComponentType.Plain,
      tplTree: xs1[0],
      variants: [v0],
      variantGroups: [v1SingleGroup],
    });

    Tpls.trackComponentRoot(component1);

    const v2SingleChoiceVariants = [0, 1, 2].map((i) => {
      return mkVariant({
        name: `v2-single-variant${i}`,
      });
    });

    const v2SingleGroup = mkComponentVariantGroup({
      // The param is neglible for this test
      param: {} as StateParam,
      multi: false,
      variants: v2SingleChoiceVariants,
    });

    const component2 = Components.mkComponent({
      name: "my component2",
      type: ComponentType.Plain,
      tplTree: xs2[0],
      variants: [v0],
      variantGroups: [v2SingleGroup],
    });

    Tpls.trackComponentRoot(component2);

    const commentThreads: TplCommentThreads = [
      {
        id: "5adfa1dd-57b4-4e25-9e1d-da71674711b2",
        subjectInfo: {
          subject: xs1[1],
          variants: [v0],
        },
        resolved: false,
        comments: [
          {
            id: "688f1b66-425e-4589-b855-93a043b3b020",
            commentThreadId: "5adfa1dd-57b4-4e25-9e1d-da71674711b2",
            body: "test",
          } as ApiComment,
          {
            id: "5998a352-b1fe-4176-a9c0-0de8842968fe",
            commentThreadId: "5adfa1dd-57b4-4e25-9e1d-da71674711b2",
            body: "test 2",
          } as ApiComment,
          {
            id: "18f1fdfb-700a-4ac7-89f4-07f84388d804",
            commentThreadId: "5adfa1dd-57b4-4e25-9e1d-da71674711b2",
            body: "test 2",
          } as ApiComment,
        ],
      } as TplCommentThread,
      {
        id: "6adfa1dd-57b4-4e25-9e1d-da71674711b2",
        subjectInfo: {
          subject: xs1[2],
          variants: [v1SingleChoiceVariants[0]],
        },
        resolved: false,
        comments: [
          {
            id: "688f1b66-425e-4589-b855-93a043b3b020",
            commentThreadId: "6adfa1dd-57b4-4e25-9e1d-da71674711b2",
            body: "test",
          } as ApiComment,
        ],
      } as TplCommentThread,
      {
        id: "7adfa1dd-57b4-4e25-9e1d-da71674711b2",
        subjectInfo: {
          subject: xs2[3],
          variants: [v0],
        },
        resolved: false,
        comments: [
          {
            id: "688f1b66-425e-4589-b855-93a043b3b020",
            commentThreadId: "7adfa1dd-57b4-4e25-9e1d-da71674711b2",
            body: "test",
          } as ApiComment,
          {
            id: "5998a352-b1fe-4176-a9c0-0de8842968fe",
            commentThreadId: "7adfa1dd-57b4-4e25-9e1d-da71674711b2",
            body: "test 2",
          } as ApiComment,
        ],
      } as TplCommentThread,
      {
        id: "8adfa1dd-57b4-4e25-9e1d-da71674711b2",
        subjectInfo: {
          subject: xs2[4],
          variants: [v0],
        },
        resolved: false,
        comments: [
          {
            id: "688f1b66-425e-4589-b855-93a043b3b020",
            commentThreadId: "8adfa1dd-57b4-4e25-9e1d-da71674711b2",
            body: "test",
          } as ApiComment,
        ],
      } as TplCommentThread,
      {
        id: "5adfa1dd-57b4-4e25-9e1d-da71674711b3",
        subjectInfo: {
          subject: xs2[4],
          variants: [v2SingleChoiceVariants[0]],
        },
        resolved: false,
        comments: [
          {
            id: "688f1b66-425e-4589-b855-93a043b3b021",
            commentThreadId: "5adfa1dd-57b4-4e25-9e1d-da71674711b3",
            body: "test 3",
          } as ApiComment,
          {
            id: "688f1b66-425e-4589-b855-93a043b3b022",
            commentThreadId: "5adfa1dd-57b4-4e25-9e1d-da71674711b3",
            body: "test 4",
          } as ApiComment,
        ],
      } as TplCommentThread,
    ];

    const {
      commentStatsByComponent,
      commentStatsBySubject,
      commentStatsByVariant,
    } = computeCommentStats(commentThreads);
    expect(commentStatsByComponent).toEqual(
      new Map([
        [component1.uuid, { commentCount: 2, replyCount: 2 }],
        [component2.uuid, { commentCount: 3, replyCount: 2 }],
      ])
    );
    expect(commentStatsBySubject).toEqual(
      new Map([
        [xs1[1].uuid, { commentCount: 1, replyCount: 2 }],
        [xs1[2].uuid, { commentCount: 1, replyCount: 0 }],
        [xs2[3].uuid, { commentCount: 1, replyCount: 1 }],
        [xs2[4].uuid, { commentCount: 2, replyCount: 1 }],
      ])
    );
    expect(commentStatsByVariant).toEqual(
      new Map([
        [
          getSubjectVariantsKey(xs1[1], [v0]),
          { commentCount: 1, replyCount: 2 },
        ],
        [
          getSubjectVariantsKey(xs1[2], [v1SingleChoiceVariants[0]]),
          { commentCount: 1, replyCount: 0 },
        ],
        [
          getSubjectVariantsKey(xs2[3], [v0]),
          { commentCount: 1, replyCount: 1 },
        ],
        [
          getSubjectVariantsKey(xs2[4], [v0]),
          { commentCount: 1, replyCount: 0 },
        ],
        [
          getSubjectVariantsKey(xs2[4], [v2SingleChoiceVariants[0]]),
          { commentCount: 1, replyCount: 1 },
        ],
      ])
    );
  }));

describe("filterThreadsBySearch", () => {
  function makeThread(
    label: string,
    comments: { body: string; deletedAt?: string | null }[]
  ): TplCommentThread {
    return {
      label,
      comments: comments.map((c, i) => ({
        id: `c-${label}-${i}`,
        body: c.body,
        commentThreadId: `t-${label}`,
        deletedAt: c.deletedAt ?? null,
      })),
    } as TplCommentThread;
  }

  const threads: TplCommentThread[] = [
    makeThread("Button", [{ body: "Click me to submit the form" }]),
    makeThread("Header", [
      { body: "The logo is too small" },
      { body: "Also fix the nav links" },
    ]),
    makeThread("Deleted element", [
      { body: "This should not appear", deletedAt: "2024-06-01" },
    ]),
    makeThread("Card", [
      { body: "Visible comment about pricing" },
      { body: "Hidden deleted comment about secrets", deletedAt: "2024-06-01" },
    ]),
  ];

  it("returns all threads for empty query", () => {
    expect(filterThreadsBySearch(threads, "")).toBe(threads);
  });

  it("returns all threads for whitespace-only query", () => {
    expect(filterThreadsBySearch(threads, "   ")).toBe(threads);
  });

  it("matches by thread label (case-insensitive)", () => {
    const result = filterThreadsBySearch(threads, "button");
    expect(result).toHaveLength(1);
    expect(result[0].label).toBe("Button");
  });

  it("matches by non-deleted comment body", () => {
    const result = filterThreadsBySearch(threads, "logo");
    expect(result).toHaveLength(1);
    expect(result[0].label).toBe("Header");
  });

  it("does not match deleted comment body", () => {
    // "secrets" only exists in a deleted comment of the "Card" thread
    const result = filterThreadsBySearch(threads, "secrets");
    expect(result).toHaveLength(0);
  });

  it("matches visible comment but not deleted in same thread", () => {
    // "pricing" is in a visible comment of "Card"
    const result = filterThreadsBySearch(threads, "pricing");
    expect(result).toHaveLength(1);
    expect(result[0].label).toBe("Card");
  });

  it("does not match when only deleted comments contain query", () => {
    // "should not appear" is only in a deleted comment of "Deleted element"
    const result = filterThreadsBySearch(threads, "should not appear");
    expect(result).toHaveLength(0);
  });

  it("returns empty array when nothing matches", () => {
    const result = filterThreadsBySearch(threads, "nonexistent");
    expect(result).toHaveLength(0);
  });

  it("matches multiple threads via body substring", () => {
    // "the" appears in body of Button ("the form") and Header ("the logo", "the nav")
    const result = filterThreadsBySearch(threads, "the");
    expect(result).toHaveLength(2);
    expect(result.map((t) => t.label).sort()).toEqual(["Button", "Header"]);
  });

  it("matches thread by label even if all comments are deleted", () => {
    // "Deleted element" label contains "deleted"
    const result = filterThreadsBySearch(threads, "deleted");
    expect(result.some((t) => t.label === "Deleted element")).toBe(true);
  });

  it("supports substring matching", () => {
    // "sub" matches "submit" in Button's comment body
    const result = filterThreadsBySearch(threads, "sub");
    expect(result).toHaveLength(1);
    expect(result[0].label).toBe("Button");
  });
});
