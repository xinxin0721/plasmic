import { fakeStudioCtx } from "@/wab/client/test/fake-init-ctx";
import {
  ApiCommentThread,
  CommentThreadId,
} from "@/wab/shared/ApiSchema";

function createMockThread(id: CommentThreadId): ApiCommentThread {
  return {
    id,
    location: {},
    resolved: false,
    comments: [],
    commentThreadHistories: [],
    createdAt: new Date().toISOString(),
    createdById: "user1",
    updatedAt: new Date().toISOString(),
    updatedById: "user1",
  } as ApiCommentThread;
}

describe("CommentsCtx thread drafts", () => {
  describe("thread draft persistence across object replacement", () => {
    it("should preserve draft when thread object is replaced with same id", () => {
      const { studioCtx } = fakeStudioCtx();
      const commentsCtx = studioCtx.commentsCtx;

      const threadId = "thread-123" as CommentThreadId;
      const originalThread = createMockThread(threadId);
      const draftText = "This is my draft reply";

      // Set draft using the original thread object
      commentsCtx.setThreadDraft(originalThread, draftText);

      // Verify draft is retrievable with original thread
      expect(commentsCtx.getThreadDraft(originalThread)).toBe(draftText);

      // Simulate fetchComments() replacing the thread object with a new one
      // (same id, different object reference)
      const newThreadObject = createMockThread(threadId);
      expect(newThreadObject).not.toBe(originalThread);

      // Draft should still be accessible with the new thread object
      expect(commentsCtx.getThreadDraft(newThreadObject)).toBe(draftText);
    });

    it("should preserve draft when using thread id directly", () => {
      const { studioCtx } = fakeStudioCtx();
      const commentsCtx = studioCtx.commentsCtx;

      const threadId = "thread-456" as CommentThreadId;
      const thread = createMockThread(threadId);
      const draftText = "Another draft";

      // Set draft using thread object
      commentsCtx.setThreadDraft(thread, draftText);

      // Retrieve draft using thread id
      expect(commentsCtx.getThreadDraft(threadId)).toBe(draftText);

      // Clear draft using thread id
      commentsCtx.clearThreadDraft(threadId);
      expect(commentsCtx.getThreadDraft(threadId)).toBe("");
    });

    it("should clear draft after successful comment submission", () => {
      const { studioCtx } = fakeStudioCtx();
      const commentsCtx = studioCtx.commentsCtx;

      const threadId = "thread-789" as CommentThreadId;
      const thread = createMockThread(threadId);
      const draftText = "Draft to be submitted";

      // Set draft
      commentsCtx.setThreadDraft(thread, draftText);
      expect(commentsCtx.getThreadDraft(thread)).toBe(draftText);

      // Clear draft (simulating successful submission)
      commentsCtx.clearThreadDraft(thread);

      // Draft should be empty
      expect(commentsCtx.getThreadDraft(thread)).toBe("");
      expect(commentsCtx.getThreadDraft(threadId)).toBe("");
    });

    it("should handle multiple thread drafts independently", () => {
      const { studioCtx } = fakeStudioCtx();
      const commentsCtx = studioCtx.commentsCtx;

      const threadId1 = "thread-1" as CommentThreadId;
      const threadId2 = "thread-2" as CommentThreadId;
      const thread1 = createMockThread(threadId1);
      const thread2 = createMockThread(threadId2);

      commentsCtx.setThreadDraft(thread1, "Draft for thread 1");
      commentsCtx.setThreadDraft(thread2, "Draft for thread 2");

      expect(commentsCtx.getThreadDraft(thread1)).toBe("Draft for thread 1");
      expect(commentsCtx.getThreadDraft(thread2)).toBe("Draft for thread 2");

      // Clear one draft, other should remain
      commentsCtx.clearThreadDraft(thread1);
      expect(commentsCtx.getThreadDraft(thread1)).toBe("");
      expect(commentsCtx.getThreadDraft(thread2)).toBe("Draft for thread 2");
    });
  });

  describe("arena draft behavior (unchanged)", () => {
    it("should use object reference for arena drafts", () => {
      const { studioCtx } = fakeStudioCtx();
      const commentsCtx = studioCtx.commentsCtx;

      const arena1 = {} as any;
      const arena2 = {} as any;

      commentsCtx.setArenaDraft(arena1, "Arena 1 draft");
      commentsCtx.setArenaDraft(arena2, "Arena 2 draft");

      expect(commentsCtx.getArenaDraft(arena1)).toBe("Arena 1 draft");
      expect(commentsCtx.getArenaDraft(arena2)).toBe("Arena 2 draft");

      // Different object reference should not have draft
      const arena3 = {} as any;
      expect(commentsCtx.getArenaDraft(arena3)).toBe("");
    });
  });
});
