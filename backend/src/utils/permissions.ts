import type { IArticle } from "../models/Article";

export const canEditArticle = (user: any, article: IArticle) => {
    if (user.isAdmin) return true;
    if (article.ownerId.toString() === user.id) return true;
    return article.authors.some((a) => a.authorId.toString() === user.id);
};

export const canManageAuthors = (user: any, article: IArticle) => {
    if (user.isAdmin) return true;
    return article.ownerId.toString() === user.id;
};

export const canDeleteArticle = (user: any, article: IArticle) => {
    if (user.isAdmin) return true;
    return (
        article.ownerId.toString() === user.id &&
        article.reviewStatus === "draft"
    );
};

/**
 * Determines whether a user can publish content.
 */
export const canPublishContent = (user: { isAdmin?: boolean }) => {
    return !!user.isAdmin;
};
