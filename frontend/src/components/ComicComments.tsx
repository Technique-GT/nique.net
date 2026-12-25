import { useEffect, useMemo, useRef, useState } from "react";
import commentService from "../services/commentService";
import type { Comment as CommentType } from "../types/article";
import Comment from "./Comment";
import SuccessTick from "./SuccessTick";

interface ComicCommentsProps {
    comicId: string;
    allowComments: boolean;
}

type DisplayComment = {
    commentId: string;
    content: string;
    createdAt: string;
    thumbsUp: number;
    thumbsDown: number;
    myReaction: "up" | "down" | null;
    username: string;
    replies: DisplayComment[];
};

type SortMode = "Best" | "Newest" | "Oldest";

/** Converts API comments into the existing comment component format. */
function mapComment(comment: CommentType): DisplayComment {
    return {
        commentId: comment._id,
        content: comment.content,
        createdAt: String(comment.createdAt),
        thumbsUp: comment.thumbsUp ?? 0,
        thumbsDown: comment.thumbsDown ?? 0,
        myReaction: comment.myReaction ?? null,
        username: comment.username || "Anonymous",
        replies: (comment.replies || []).map(mapComment),
    };
}

/** Sorts nested replies chronologically. */
function sortReplies(list: DisplayComment[]): DisplayComment[] {
    return list
        .map((comment) => ({
            ...comment,
            replies: sortReplies(comment.replies),
        }))
        .sort(
            (a, b) =>
                new Date(a.createdAt).getTime() -
                new Date(b.createdAt).getTime(),
        );
}

/** Sorts top-level comments using the selected sorting mode. */
function sortComments(
    list: DisplayComment[],
    mode: SortMode,
): DisplayComment[] {
    const comments = list.map((comment) => ({
        ...comment,
        replies: sortReplies(comment.replies),
    }));

    switch (mode) {
        case "Oldest":
            return comments.sort(
                (a, b) =>
                    new Date(a.createdAt).getTime() -
                    new Date(b.createdAt).getTime(),
            );

        case "Newest":
            return comments.sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
            );

        default:
            return comments.sort((a, b) => b.thumbsUp - a.thumbsUp);
    }
}

/** Displays the comments section for an individual comic. */
export default function ComicComments({
    comicId,
    allowComments,
}: ComicCommentsProps) {
    const [comments, setComments] = useState<DisplayComment[]>([]);
    const [commentsSortBy, setCommentsSort] = useState<SortMode>("Best");
    const [numCommentsToView, setNumCommentsToView] = useState(5);

    const [newCommentName, setNewCommentName] = useState("");
    const [newCommentText, setNewCommentText] = useState("");
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const [commentSubmitError, setCommentSubmitError] = useState<string | null>(
        null,
    );
    const [showSubmitMessage, setShowSubmitMessage] = useState(false);

    const messageTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!allowComments) return;

        const controller = new AbortController();

        /** Loads approved comments for the comic. */
        const loadComments = async () => {
            try {
                const result = await commentService.fetchCommentsByComic(
                    comicId,
                    controller.signal,
                );

                if (!controller.signal.aborted) {
                    setComments(result.map(mapComment));
                }
            } catch {
                if (!controller.signal.aborted) {
                    setComments([]);
                }
            }
        };

        void loadComments();

        return () => controller.abort();
    }, [comicId, allowComments]);

    useEffect(() => {
        return () => {
            if (messageTimeout.current) {
                clearTimeout(messageTimeout.current);
            }
        };
    }, []);

    const sortedComments = useMemo(
        () => sortComments(comments, commentsSortBy),
        [comments, commentsSortBy],
    );

    /** Displays the existing comment approval notification. */
    const showSuccessMessage = () => {
        if (messageTimeout.current) {
            clearTimeout(messageTimeout.current);
        }

        setShowSubmitMessage(true);

        messageTimeout.current = setTimeout(
            () => setShowSubmitMessage(false),
            3000,
        );
    };

    /** Submits a new comic comment for moderation. */
    const handleSubmitComment = async () => {
        if (!newCommentText.trim() || isSubmittingComment) {
            return;
        }

        setIsSubmittingComment(true);
        setCommentSubmitError(null);

        try {
            await commentService.createComment(
                comicId,
                {
                    content: newCommentText.trim(),
                    username: newCommentName.trim() || "Anonymous",
                },
                "comic",
            );

            showSuccessMessage();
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

    /** Cycles through the existing comment sorting options. */
    const updateCommentsSort = () => {
        setNumCommentsToView(5);

        setCommentsSort((prev) => {
            if (prev === "Best") return "Newest";
            if (prev === "Newest") return "Oldest";
            return "Best";
        });
    };

    return (
        <section className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-nique-blue">
                    Comments ({allowComments ? comments.length : 0})
                </h3>

                {allowComments && (
                    <button
                        type="button"
                        onClick={updateCommentsSort}
                        className="text-sm text-nique-blue underline"
                    >
                        Sort: {commentsSortBy}
                    </button>
                )}
            </div>

            {allowComments ? (
                <>
                    <div className="grid gap-4">
                        {sortedComments
                            .slice(0, numCommentsToView)
                            .map((comment) => (
                                <Comment
                                    key={comment.commentId}
                                    {...comment}
                                    contentId={comicId}
                                    contentType="comic"
                                    onReplySubmitted={showSuccessMessage}
                                />
                            ))}
                    </div>

                    {numCommentsToView < comments.length && (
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

                    <div className="space-y-2">
                        <h4 className="text-lg font-semibold text-nique-blue">
                            Leave a comment
                        </h4>

                        <input
                            value={newCommentName}
                            onChange={(event) =>
                                setNewCommentName(event.target.value)
                            }
                            placeholder="Name"
                            className="w-full border border-nique-blue/40 rounded-md px-3 py-2"
                        />

                        <textarea
                            value={newCommentText}
                            onChange={(event) =>
                                setNewCommentText(event.target.value)
                            }
                            placeholder="Comment"
                            className="w-full border border-nique-blue/40 rounded-md px-3 py-2"
                            rows={4}
                        />

                        {commentSubmitError && (
                            <p className="text-sm text-red-600">
                                {commentSubmitError}
                            </p>
                        )}

                        <div className="flex flex-row">
                            <button
                                type="button"
                                onClick={handleSubmitComment}
                                disabled={
                                    !newCommentText.trim() ||
                                    isSubmittingComment
                                }
                                className="px-4 py-2 bg-nique-blue text-white rounded-md disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                <h4>
                                    {isSubmittingComment
                                        ? "Submitting..."
                                        : "Submit"}
                                </h4>
                            </button>

                            {showSubmitMessage && (
                                <div className="flex flex-row submit-toast fixed top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 bg-gray-200/70 text-nique-blue backdrop-blur-xs py-2 px-4 gap-2 rounded-md items-center">
                                    <SuccessTick className="text-nique-blue" />
                                    <p>
                                        Your comment has been submitted and is
                                        awaiting approval. Check back in a bit!
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            ) : (
                <p className="text-nique-blue">
                    Comments are disabled for this comic.
                </p>
            )}
        </section>
    );
}
