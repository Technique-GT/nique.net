import { useEffect, useMemo, useRef, useState } from "react";
import commentService from "../services/commentService";
import type { Comment as CommentType } from "../types/comment";
import Comment from "./Comment";
import SuccessTick from "./SuccessTick";

type DisplayComment = {
    _id: string;
    commentId: string;
    content: string;
    createdAt: string;
    thumbsUp: number;
    thumbsDown: number;
    myReaction: "up" | "down" | null;
    parentCommentId?: string;
    username: string;
    replies: DisplayComment[];
};

/**
 * Map API comment (backend shape) to display format.
 * backend uses `username` directly, not `author.name/avatar`.
 */
const mapApiCommentToDisplay = (comment: CommentType): DisplayComment => {
    return {
        _id: comment._id,
        commentId: comment._id,
        content: comment.content,
        createdAt:
            typeof comment.createdAt === "string"
                ? comment.createdAt
                : String(comment.createdAt),
        thumbsUp: comment.thumbsUp ?? 0,
        thumbsDown: comment.thumbsDown ?? 0,
        myReaction: comment.myReaction ?? null,
        parentCommentId: comment.parentCommentId,
        username: comment.username || "Anonymous",
        replies: (comment.replies || []).map(mapApiCommentToDisplay),
    };
};

const sortRepliesByOldest = (list: DisplayComment[]): DisplayComment[] => {
    const mapped = list.map((comment) => ({
        ...comment,
        replies: sortRepliesByOldest(comment.replies || []),
    }));
    return mapped.sort(
        (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
};

const sortComments = (
    list: DisplayComment[],
    sortMode: "Best" | "Newest" | "Oldest",
): DisplayComment[] => {
    const withSortedReplies = list.map((comment) => ({
        ...comment,
        replies: sortRepliesByOldest(comment.replies || []),
    }));

    switch (sortMode) {
        case "Oldest":
            return [...withSortedReplies].sort(
                (a, b) =>
                    new Date(a.createdAt).getTime() -
                    new Date(b.createdAt).getTime(),
            );
        case "Newest":
            return [...withSortedReplies].sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
            );
        default:
            return [...withSortedReplies].sort(
                (a, b) => (b.thumbsUp || 0) - (a.thumbsUp || 0),
            );
    }
};

interface ContentCommentsProps {
    contentId: string;
    allowComments: boolean;
}

/**
 * Displays comments, sorting, replies, and the comment
 * submission form for any published content type.
 */
export default function ContentComments({
    contentId,
    allowComments,
}: ContentCommentsProps) {
    const [comments, setComments] = useState<DisplayComment[]>([]);
    const [numCommentsToView, setNumCommentsToView] = useState(5);
    const [commentsSortBy, setCommentsSort] = useState<
        "Best" | "Newest" | "Oldest"
    >("Best");

    const [isLoading, setIsLoading] = useState(allowComments);
    const [loadError, setLoadError] = useState<string | null>(null);

    const [newCommentName, setNewCommentName] = useState("");
    const [newCommentText, setNewCommentText] = useState("");
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const [showSubmitMessage, setShowSubmitMessage] = useState(false);
    const [commentSubmitError, setCommentSubmitError] = useState<string | null>(
        null,
    );

    const submitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!allowComments) return;

        const controller = new AbortController();

        const loadComments = async () => {
            setIsLoading(true);
            setLoadError(null);

            try {
                const fetchedComments =
                    await commentService.fetchCommentsByContent(
                        contentId,
                        controller.signal,
                    );

                if (!controller.signal.aborted) {
                    setComments(fetchedComments.map(mapApiCommentToDisplay));
                }
            } catch {
                if (!controller.signal.aborted) {
                    setLoadError("Unable to load comments.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        void loadComments();

        return () => controller.abort();
    }, [contentId, allowComments]);

    useEffect(() => {
        return () => {
            if (submitTimer.current !== null) {
                clearTimeout(submitTimer.current);
            }
        };
    }, []);

    const sortedComments = useMemo(
        () => sortComments(comments, commentsSortBy),
        [comments, commentsSortBy],
    );

    /** Temporarily displays the moderation confirmation message. */
    const showConfirmation = () => {
        if (submitTimer.current !== null) {
            clearTimeout(submitTimer.current);
        }

        setShowSubmitMessage(true);

        submitTimer.current = setTimeout(() => {
            setShowSubmitMessage(false);
        }, 3000);
    };

    const handleSubmitComment = async () => {
        if (!allowComments || !newCommentText.trim() || isSubmittingComment) {
            return;
        }

        setIsSubmittingComment(true);
        setCommentSubmitError(null);

        try {
            await commentService.createComment(contentId, {
                content: newCommentText.trim(),
                username: newCommentName.trim() || undefined,
            });

            showConfirmation();
            setNewCommentText("");
            setNewCommentName("");
        } catch {
            setCommentSubmitError(
                "Unable to submit your comment. Please try again.",
            );
        } finally {
            setIsSubmittingComment(false);
        }
    };

    const updateCommentsSort = () => {
        setNumCommentsToView(5);

        setCommentsSort((prev) => {
            if (prev === "Best") return "Newest";
            if (prev === "Newest") return "Oldest";
            return "Best";
        });
    };

    if (!allowComments) {
        return (
            <section className="space-y-4">
                <h3 className="text-xl font-semibold text-nique-blue">
                    Comments
                </h3>
                <p className="text-sm text-nique-blue">
                    Comments are disabled.
                </p>
            </section>
        );
    }

    return (
        <section className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-nique-blue">
                    Comments ({comments.length})
                </h3>

                <button
                    type="button"
                    onClick={updateCommentsSort}
                    className="text-sm text-nique-blue underline"
                >
                    Sort: {commentsSortBy}
                </button>
            </div>

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading comments...</p>
            ) : loadError ? (
                <p className="text-sm text-red-600">{loadError}</p>
            ) : (
                <>
                    <div className="grid gap-4">
                        {sortedComments
                            .slice(0, numCommentsToView)
                            .map((comment) => (
                                <Comment
                                    key={comment.commentId}
                                    {...comment}
                                    contentId={contentId}
                                    onReplySubmitted={showConfirmation}
                                />
                            ))}
                    </div>

                    {numCommentsToView < sortedComments.length && (
                        <button
                            type="button"
                            onClick={() =>
                                setNumCommentsToView((prev) => prev + 5)
                            }
                            className="text-sm text-nique-blue underline"
                        >
                            Load more comments
                        </button>
                    )}
                </>
            )}

            <div className="space-y-2">
                <h4 className="text-lg font-semibold text-nique-blue">
                    Leave a comment
                </h4>

                <input
                    value={newCommentName}
                    onChange={(event) => setNewCommentName(event.target.value)}
                    placeholder="Name"
                    aria-label="Name"
                    className="w-full border border-nique-blue/40 rounded-md px-3 py-2"
                />

                <textarea
                    value={newCommentText}
                    onChange={(event) => setNewCommentText(event.target.value)}
                    placeholder="Comment"
                    aria-label="Comment"
                    maxLength={1000}
                    className="w-full border border-nique-blue/40 rounded-md px-3 py-2"
                    rows={4}
                />

                {commentSubmitError && (
                    <p className="text-sm text-red-600">{commentSubmitError}</p>
                )}

                <div className="flex flex-row">
                    <button
                        type="button"
                        onClick={handleSubmitComment}
                        disabled={!newCommentText.trim() || isSubmittingComment}
                        className="px-4 py-2 bg-nique-blue text-white rounded-md disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <span className="font-sans-serif text-lg">
                            {isSubmittingComment ? "Submitting..." : "Submit"}
                        </span>
                    </button>

                    {showSubmitMessage && (
                        <div
                            role="status"
                            className="flex flex-row submit-toast fixed top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 bg-gray-200/70 text-nique-blue backdrop-blur-xs py-2 px-4 gap-2 rounded-md items-center"
                        >
                            <SuccessTick className="text-nique-blue" />
                            <p>
                                Your comment has been submitted and is awaiting
                                approval. Check back in a bit!
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
