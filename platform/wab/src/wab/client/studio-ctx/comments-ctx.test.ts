import { fakeStudioCtx } from "@/wab/client/test/fake-init-ctx";
import {
  ApiCommentThread,
  CommentThreadId,
} from "@/wab/shared/ApiSchema";

function makeThread(id: string): ApiCommentThread {
  return {
    id: id as CommentThreadId,
    location: {},
    resolved: false,
    comments: [],
    commentThreadHistories: [],
  } as ApiCommentThread;
}

describe("CommentsCtx thread drafts", () => {
  it("preserves reply draft when thread object is replaced with same id", () => {
    const { studioCtx } = fakeStudioCtx();
    const commentsCtx = studioCtx.commentsCtx;

    const threadA = makeThread("thread-1");
    commentsCtx.setThreadDraft(threadA, "my reply draft");

    // Simulate fetchComments() replacing the thread object
    const threadB = makeThread("thread-1");
    expect(threadA).not.toBe(threadB); // different reference

    expect(commentsCtx.getThreadDraft(threadB)).toBe("my reply draft");
  });

  it("clears draft via new thread object with same id", () => {
    const { studioCtx } = fakeStudioCtx();
    const commentsCtx = studioCtx.commentsCtx;

    const threadA = makeThread("thread-1");
    commentsCtx.setThreadDraft(threadA, "draft text");

    const threadB = makeThread("thread-1");
    commentsCtx.clearThreadDraft(threadB);

    expect(commentsCtx.getThreadDraft(threadA)).toBe("");
    expect(commentsCtx.getThreadDraft(threadB)).toBe("");
  });

  it("keeps drafts independent across different thread ids", () => {
    const { studioCtx } = fakeStudioCtx();
    const commentsCtx = studioCtx.commentsCtx;

    const thread1 = makeThread("thread-1");
    const thread2 = makeThread("thread-2");

    commentsCtx.setThreadDraft(thread1, "draft for thread 1");
    commentsCtx.setThreadDraft(thread2, "draft for thread 2");

    expect(commentsCtx.getThreadDraft(thread1)).toBe("draft for thread 1");
    expect(commentsCtx.getThreadDraft(thread2)).toBe("draft for thread 2");

    commentsCtx.clearThreadDraft(thread1);
    expect(commentsCtx.getThreadDraft(thread1)).toBe("");
    expect(commentsCtx.getThreadDraft(thread2)).toBe("draft for thread 2");
  });

  it("returns empty string for thread with no draft", () => {
    const { studioCtx } = fakeStudioCtx();
    const commentsCtx = studioCtx.commentsCtx;

    const thread = makeThread("thread-no-draft");
    expect(commentsCtx.getThreadDraft(thread)).toBe("");
  });
});
