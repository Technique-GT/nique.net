import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Image } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ContentAuthorPicker } from "@/features/content/content-creation/ContentAuthorPicker";
import { ContentImageField } from "@/features/content/content-creation/ContentImageField";
import { ContentTitleField } from "@/features/content/content-creation/ContentTitleField";
import { useContentAuthors } from "@/features/content/content-creation/useContentAuthors";
import { DeleteContentDialog } from "@/features/content/content-library/DeleteContentDialog";
import {
    type Comic,
    createAdminComic,
    deleteAdminComic,
    updateAdminComic,
    updateAdminComicStatus,
} from "@/services/comics";

/** Author information used by the comic editor. */
type ComicAuthor = {
    _id: string;
    name: string;
    isAdmin: boolean;
};

type ComicFormProps = {
    authors: ComicAuthor[];
    initialComic?: Comic;
    currentUserId: string;
    isAdmin: boolean;
    onLastSavedChange: (date: Date) => void;
    onCreated: (id: string) => void;
    onDeleted: () => void;
};

type FormErrors = Partial<Record<"title" | "authors" | "image", string>>;

/** Converts a backend user into a selectable comic author. */
function mapUserToAuthor(user: unknown): ComicAuthor {
    const value = (
        typeof user === "object" && user !== null ? user : {}
    ) as Partial<ComicAuthor>;

    return {
        _id: typeof value._id === "string" ? value._id : "",
        name: typeof value.name === "string" ? value.name : "Unknown",
        isAdmin: value.isAdmin === true,
    };
}

/** Returns an author's name with an admin indicator when applicable. */
function getAuthorDisplayName(author: ComicAuthor) {
    return `${author.name}${author.isAdmin ? " (admin)" : ""}`;
}

/** Returns a valid HTTP or HTTPS image URL. */
function getSafeImageUrl(value: string): string | null {
    try {
        const url = new URL(value.trim());

        return url.protocol === "http:" || url.protocol === "https:"
            ? url.href
            : null;
    } catch {
        return null;
    }
}

/** Extracts a user-facing error message from an API response. */
function getErrorMessage(error: unknown, fallback: string) {
    return isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || fallback
        : fallback;
}

/**
 * Creates and edits comics using shared content editor components.
 * Handles comic validation, saving, publishing and deletion.
 */
export default function ComicForm({
    authors,
    initialComic,
    currentUserId,
    isAdmin,
    onLastSavedChange,
    onCreated,
    onDeleted,
}: ComicFormProps) {
    const queryClient = useQueryClient();

    const [comicId, setComicId] = useState(initialComic?._id);
    const [title, setTitle] = useState(initialComic?.title ?? "");
    const [imageUrl, setImageUrl] = useState(initialComic?.imageUrl ?? "");
    const [published, setPublished] = useState(
        initialComic?.published ?? false,
    );
    const [allowComments, setAllowComments] = useState(
        initialComic?.allowComments ?? true,
    );

    const [selectedAuthors, setSelectedAuthors] = useState<ComicAuthor[]>(() =>
        initialComic
            ? [...initialComic.authors]
                  .sort((a, b) => a.order - b.order)
                  .flatMap((author) => {
                      if (!author.authorId) return [];

                      return [
                          authors.find(
                              (item) => item._id === author.authorId?._id,
                          ) ?? mapUserToAuthor(author.authorId),
                      ];
                  })
            : authors.filter((author) => author._id === currentUserId),
    );

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState<FormErrors>({});
    const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
    const [mediaPreviewFailed, setMediaPreviewFailed] = useState(false);
    const [hideImage, setHideImage] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

    const isLocked =
        !isAdmin &&
        (published ||
            Boolean(initialComic && initialComic.ownerId !== currentUserId));

    const canManage = !isLocked && !isSubmitting;
    const safeImageUrl = getSafeImageUrl(imageUrl);

    /** Clears validation feedback for an individual field. */
    const clearFieldError = (field: keyof FormErrors) => {
        setFormErrors((prev) => ({
            ...prev,
            [field]: undefined,
        }));
    };

    const {
        authorSearch,
        filteredAuthors,
        showAuthorResults,
        isCreatingAuthor,
        handleAuthorSearch,
        handleAuthorSelect,
        handleAuthorRemove,
        handleAuthorEnter,
    } = useContentAuthors<ComicAuthor>({
        authors,
        setSelectedAuthors,
        canManage,
        isAdmin,
        getSearchFields: (author) => [author.name],
        mapUserToAuthor,
        onAuthorSelected: () => clearFieldError("authors"),
    });

    const disabled = !canManage || isCreatingAuthor;

    /** Updates the selected image and resets its preview. */
    const handleImageChange = (url: string) => {
        setImageUrl(url);
        setMediaPreviewFailed(false);

        if (getSafeImageUrl(url)) {
            clearFieldError("image");
        }
    };

    /** Validates fields required for saving or publishing a comic. */
    const validateRequiredFields = (requireImage: boolean): FormErrors => {
        const errors: FormErrors = {};

        if (!title.trim()) {
            errors.title = "Title is required.";
        } else if (title.trim().length > 200) {
            errors.title = "Title cannot exceed 200 characters.";
        }

        if (selectedAuthors.length === 0) {
            errors.authors = "At least one author is required.";
        }

        if (requireImage && !imageUrl.trim()) {
            errors.image = "A comic image is required.";
        } else if (imageUrl.trim() && !safeImageUrl) {
            errors.image = "Enter a valid HTTP or HTTPS image URL.";
        }

        return errors;
    };

    /** Invalidates cached comic library and editor data. */
    const refreshComics = () => {
        void queryClient.invalidateQueries({
            queryKey: ["admin-comics"],
        });

        void queryClient.invalidateQueries({
            queryKey: ["admin-comic"],
        });
    };

    /** Saves a comic and optionally publishes it. */
    const handleSave = async (publishAfterSave = false) => {
        if (disabled || (publishAfterSave && !isAdmin)) return;

        const errors = validateRequiredFields(published || publishAfterSave);

        setFormErrors(errors);

        if (Object.keys(errors).length > 0) return;

        setIsSubmitting(true);

        let savedId: string | undefined;
        let createdId: string | undefined;

        try {
            const payload = {
                title: title.trim(),
                authors: selectedAuthors.map((author, order) => ({
                    authorId: author._id,
                    order,
                })),
                imageUrl: imageUrl.trim(),
                allowComments,
            };

            const savedComic = comicId
                ? await updateAdminComic(comicId, payload)
                : await createAdminComic(payload);

            savedId = savedComic._id;

            if (!comicId) {
                createdId = savedId;
                setComicId(savedId);
            }

            setPublished(savedComic.published);
            onLastSavedChange(new Date());

            if (publishAfterSave) {
                await updateAdminComicStatus(savedId, true);
                setPublished(true);
            }

            toast.success(
                publishAfterSave
                    ? "Comic published."
                    : comicId
                      ? "Changes saved."
                      : "Comic draft created.",
            );
        } catch (error) {
            const message = getErrorMessage(error, "Failed to save comic.");

            toast.error(
                savedId
                    ? `Comic saved, but publication failed: ${message}`
                    : message,
            );
        } finally {
            if (savedId) refreshComics();

            setIsSubmitting(false);
        }

        if (createdId) {
            onCreated(createdId);
        }
    };

    /** Unpublishes an existing comic without deleting its content. */
    const handleUnpublish = async () => {
        if (!comicId || !isAdmin || disabled) return;

        setIsSubmitting(true);

        try {
            await updateAdminComicStatus(comicId, false);

            setPublished(false);
            onLastSavedChange(new Date());
            refreshComics();

            toast.success("Comic unpublished.");
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to unpublish comic."));
        } finally {
            setIsSubmitting(false);
        }
    };

    /** Permanently deletes the comic after confirmation. */
    const handleDelete = async () => {
        if (!comicId || disabled) return;

        setIsSubmitting(true);

        try {
            await deleteAdminComic(comicId);

            setDeleteDialogOpen(false);
            refreshComics();

            toast.success("Comic deleted.");
            onDeleted();
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to delete comic."));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            <Card>
                <CardContent>
                    <form
                        className="space-y-6 pt-6"
                        onSubmit={(event) => {
                            event.preventDefault();
                            void handleSave();
                        }}
                        noValidate
                    >
                        {isLocked && (
                            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-2 rounded-md text-sm">
                                You do not have permission to edit this comic.
                            </div>
                        )}

                        <ContentTitleField
                            value={title}
                            onChange={(value) => {
                                setTitle(value);

                                if (value.trim()) {
                                    clearFieldError("title");
                                }
                            }}
                            placeholder="Enter comic title"
                            maxLength={200}
                            disabled={disabled}
                            error={formErrors.title}
                        />

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                            <div className="space-y-6">
                                {/* Comic image */}
                                <div className="space-y-2">
                                    <Label htmlFor="comic-image">
                                        Comic Image
                                    </Label>

                                    <ContentImageField
                                        id="comic-image"
                                        value={imageUrl}
                                        placeholder="Paste comic image URL"
                                        disabled={disabled}
                                        error={formErrors.image}
                                        onChange={handleImageChange}
                                        pickerOpen={mediaPickerOpen}
                                        onPickerOpenChange={setMediaPickerOpen}
                                        onPickerSelect={(url) => {
                                            handleImageChange(url);
                                            setMediaPickerOpen(false);
                                        }}
                                    />
                                </div>

                                {/* Full-size image preview */}
                                <div className="space-y-2">
                                    <Button
                                        type="button"
                                        variant="link"
                                        onClick={() =>
                                            setHideImage((prev) => !prev)
                                        }
                                        className="text-xs p-0 m-0 bg-transparent border-0 shadow-none hover:underline"
                                    >
                                        {hideImage
                                            ? "Show Preview"
                                            : "Hide Preview"}
                                    </Button>

                                    {!hideImage && (
                                        <div className="bg-muted/50 rounded-md overflow-hidden">
                                            {safeImageUrl &&
                                            !mediaPreviewFailed ? (
                                                <img
                                                    src={safeImageUrl}
                                                    alt={
                                                        title || "Comic preview"
                                                    }
                                                    className="w-full h-auto object-contain"
                                                    onError={() =>
                                                        setMediaPreviewFailed(
                                                            true,
                                                        )
                                                    }
                                                />
                                            ) : (
                                                <div className="flex items-center justify-center min-h-40 text-muted-foreground">
                                                    <Image className="w-6 h-6" />
                                                    <span className="ml-2">
                                                        {mediaPreviewFailed
                                                            ? "Unable to load image"
                                                            : "Comic image preview"}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {isAdmin && (
                                    <div className="flex items-center space-x-2">
                                        <Switch
                                            id="allow-comments"
                                            checked={allowComments}
                                            onCheckedChange={setAllowComments}
                                            disabled={disabled}
                                        />
                                        <Label htmlFor="allow-comments">
                                            Allow comments
                                        </Label>
                                    </div>
                                )}

                                {/* Save and publication actions */}
                                <div className="flex flex-wrap gap-4">
                                    {!isLocked && (
                                        <Button
                                            type="submit"
                                            disabled={disabled}
                                        >
                                            {isSubmitting
                                                ? "Saving..."
                                                : comicId
                                                  ? "Save Changes"
                                                  : "Create Draft"}
                                        </Button>
                                    )}

                                    {isAdmin && !published && (
                                        <Button
                                            type="button"
                                            variant="constructive"
                                            disabled={disabled}
                                            onClick={() =>
                                                void handleSave(true)
                                            }
                                        >
                                            Publish Comic
                                        </Button>
                                    )}

                                    {isAdmin && published && (
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            disabled={disabled}
                                            onClick={handleUnpublish}
                                        >
                                            Unpublish
                                        </Button>
                                    )}
                                </div>
                            </div>

                            <ContentAuthorPicker
                                selectedAuthors={selectedAuthors}
                                filteredAuthors={filteredAuthors}
                                searchTerm={authorSearch}
                                showResults={showAuthorResults}
                                canManage={canManage}
                                isAdmin={isAdmin}
                                isCreating={isCreatingAuthor}
                                error={formErrors.authors}
                                getAuthorDisplayName={getAuthorDisplayName}
                                onSearchChange={handleAuthorSearch}
                                onSearchKeyDown={handleAuthorEnter}
                                onSelect={handleAuthorSelect}
                                onRemove={handleAuthorRemove}
                            />
                        </div>

                        {comicId && !isLocked && (
                            <div className="border-t pt-6">
                                <Button
                                    type="button"
                                    variant="destructive"
                                    disabled={disabled}
                                    onClick={() => setDeleteDialogOpen(true)}
                                >
                                    Delete Comic
                                </Button>
                            </div>
                        )}
                    </form>
                </CardContent>
            </Card>

            <DeleteContentDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                contentName="comic"
                title={title}
                deleting={isSubmitting && deleteDialogOpen}
                onConfirm={handleDelete}
            />
        </>
    );
}
