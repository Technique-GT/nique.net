/**
 * A comment or reply associated with any published content type.
 */
export interface Comment {
    _id: string;
    contentId: string;
    parentCommentId?: string;
    content: string;
    username: string;
    thumbsUp: number;
    thumbsDown: number;
    myReaction?: "up" | "down" | null;
    approved: boolean;
    createdAt: Date | string;
    updatedAt: Date | string;
    replies?: Comment[];
}
