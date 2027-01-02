import type { Comment } from "../types/comment";
import { getDeviceId } from "../utils/deviceId";
import apiClient, { unwrap } from "./apiClient";

/**
 * Retrieves approved comments and replies for published content.
 */
const fetchCommentsByContent = async (
    contentId: string,
    signal?: AbortSignal,
): Promise<Comment[]> => {
    const response = await apiClient.get(
        `/comments/content/${encodeURIComponent(contentId)}`,
        {
            signal,
            headers: { "x-device-id": getDeviceId() },
        },
    );

    return unwrap(response.data);
};

/**
 * Submits a comment or reply for moderation.
 */
const createComment = async (
    contentId: string,
    payload: {
        content: string;
        username?: string;
        parentCommentId?: string;
    },
): Promise<Comment> => {
    const body = {
        contentId,
        content: payload.content,
        username: payload.username || "Anonymous",
        ...(payload.parentCommentId
            ? { parentCommentId: payload.parentCommentId }
            : {}),
    };

    const response = await apiClient.post("/comments", body);
    return unwrap(response.data);
};

/**
 * Sets or removes a device's reaction to a comment.
 */
const setCommentReaction = async (
    commentId: string,
    reaction: "up" | "down" | null,
): Promise<Comment> => {
    const response = await apiClient.put(
        `/comments/${commentId}/reaction`,
        { reaction, deviceId: getDeviceId() },
        { headers: { "x-device-id": getDeviceId() } },
    );

    return unwrap(response.data);
};

export default {
    fetchCommentsByContent,
    createComment,
    setCommentReaction,
};
