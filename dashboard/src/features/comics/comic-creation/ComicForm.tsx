import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { isAxiosError } from "axios";
import { Image, ImagePlus, Search, X } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useState } from "react";
import { toast } from "sonner";
import { MediaDropZone } from "@/components/media-drop-zone";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { MediaPickerSheet } from "@/features/articles/article-creation/MediaPickerSheet";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
    type Comic,
    createAdminComic,
    deleteAdminComic,
    updateAdminComic,
    updateAdminComicStatus,
} from "@/services/comics";

interface ComicAuthor {
    _id: string;
    name: string;
    isAdmin: boolean;
}

interface ComicFormProps {
    authors: ComicAuthor[];
    initialComic?: Comic;
    currentUserId: string;
    isAdmin: boolean;
    onLastSavedChange: (date: Date) => void;
}

type FormErrors = Partial<Record<"title" | "authors" | "image", string>>;

/** Extracts an error message from an API response. */
function getErrorMessage(error: unknown, fallback: string) {
    if (isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message || fallback;
    }

    return fallback;
}

/**
 * Returns a valid HTTP or HTTPS image URL, or null if invalid.
 */
function getSafeImageUrl(value: string): string | null {
    try {
        const url = new URL(value.trim());

        if (url.protocol === "https:" || url.protocol === "http:") {
            return url.href;
        }

        return null;
    } catch {
        return null;
    }
}

/** Displays the form for creating and editing comics. */
export default function ComicForm({
    authors,
    initialComic,
    currentUserId,
    isAdmin,
    onLastSavedChange,
}: ComicFormProps) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [title, setTitle] = useState(initialComic?.title || "");
    const [imageUrl, setImageUrl] = useState(initialComic?.imageUrl || "");
    const safeImageUrl = getSafeImageUrl(imageUrl);

    const [selectedAuthors, setSelectedAuthors] = useState<string[]>(
        initialComic
            ? [...initialComic.authors]
                  .sort((a, b) => a.order - b.order)
                  .flatMap((author) =>
                      author.authorId ? [author.authorId._id] : [],
                  )
            : [currentUserId],
    );

    const [authorSearch, setAuthorSearch] = useState("");
    const [isCreatingAuthor, setIsCreatingAuthor] = useState(false);
    const [createdAuthors, setCreatedAuthors] = useState<ComicAuthor[]>([]);
    const [published, setPublished] = useState(
        initialComic?.published ?? false,
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [hideImage, setHideImage] = useState(false);
    const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
    const [mediaPreviewFailed, setMediaPreviewFailed] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [formErrors, setFormErrors] = useState<FormErrors>({});
    const [allowComments, setAllowComments] = useState(
        initialComic?.allowComments ?? true,
    );

    const [submitMessage, setSubmitMessage] = useState<{
        type: "success" | "error";
        message: string;
    } | null>(null);

    const isLocked = published && !isAdmin;
    const disabled = isLocked || isSubmitting || isCreatingAuthor;

    const availableAuthors = [
        ...authors,
        ...createdAuthors.filter(
            (created) => !authors.some((author) => author._id === created._id),
        ),
    ];

    const filteredAuthors = authorSearch.trim()
        ? availableAuthors.filter((author) =>
              author.name
                  .toLowerCase()
                  .includes(authorSearch.trim().toLowerCase()),
          )
        : [];

    /** Clears the error associated with a field. */
    const clearFieldError = (field: keyof FormErrors) => {
        setFormErrors((prev) => ({
            ...prev,
            [field]: undefined,
        }));
    };

    /** Returns an author's display name. */
    const getAuthorDisplayName = (id: string) => {
        const author = availableAuthors.find((item) => item._id === id);

        if (author) {
            return `${author.name}${author.isAdmin ? " (admin)" : ""}`;
        }

        return (
            initialComic?.authors.find((item) => item.authorId?._id === id)
                ?.authorId?.name || "Unknown"
        );
    };

    /** Adds an author to the selected authors. */
    const handleAuthorSelect = (id: string) => {
        setSelectedAuthors((prev) =>
            prev.includes(id) ? prev : [...prev, id],
        );
        setAuthorSearch("");
        clearFieldError("authors");
    };

    /** Selects an existing author or creates a new one on Enter. */
    const handleAuthorEnter = async (
        event: KeyboardEvent<HTMLInputElement>,
    ) => {
        if (event.key === "Escape") {
            setAuthorSearch("");
            return;
        }

        if (event.key !== "Enter") return;

        event.preventDefault();

        const term = authorSearch.trim();

        if (!term || disabled) return;

        const exactMatch = availableAuthors.find(
            (author) => author.name.trim().toLowerCase() === term.toLowerCase(),
        );

        if (exactMatch) {
            handleAuthorSelect(exactMatch._id);
            return;
        }

        if (filteredAuthors.length > 0) return;

        if (!isAdmin) {
            toast.error("Only admins can create new authors.");
            return;
        }

        try {
            setIsCreatingAuthor(true);

            const createdUser = await apiClient.post<unknown, ComicAuthor>(
                "/users",
                {
                    name: term,
                    isAdmin: false,
                },
            );

            if (!createdUser?._id) {
                toast.error("Failed to create author.");
                return;
            }

            const createdAuthor: ComicAuthor = {
                _id: createdUser._id,
                name: createdUser.name || term,
                isAdmin: false,
            };

            setCreatedAuthors((prev) =>
                prev.some((author) => author._id === createdAuthor._id)
                    ? prev
                    : [...prev, createdAuthor],
            );

            handleAuthorSelect(createdAuthor._id);

            await queryClient.invalidateQueries({
                queryKey: ["users"],
            });

            toast.success(`Author "${term}" created`);
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to create author."));
        } finally {
            setIsCreatingAuthor(false);
        }
    };

    /** Removes an author from the selected authors. */
    const handleAuthorRemove = (id: string) => {
        setSelectedAuthors((prev) =>
            prev.filter((authorId) => authorId !== id),
        );
    };

    /** Updates the image and resets the preview. */
    const handleImageChange = (url: string) => {
        setImageUrl(url);
        setMediaPreviewFailed(false);

        if (url.trim()) {
            clearFieldError("image");
        }
    };

    /** Handles image selection from the media library. */
    const handleMediaPickerSelect = (selection: unknown) => {
        if (typeof selection === "string") {
            handleImageChange(selection);
        } else if (
            selection &&
            typeof selection === "object" &&
            "url" in selection &&
            typeof selection.url === "string"
        ) {
            handleImageChange(selection.url);
        } else {
            toast.error("Unable to select image");
            return;
        }

        setMediaPickerOpen(false);
    };

    /** Validates required fields before saving. */
    const validateRequiredFields = (requireImage: boolean): FormErrors => {
        const errors: FormErrors = {};

        if (!title.trim()) {
            errors.title = "Title is required.";
        }

        if (selectedAuthors.length === 0) {
            errors.authors = "At least one author is required.";
        }

        if (requireImage && !imageUrl.trim()) {
            errors.image = "A comic image is required.";
        }

        return errors;
    };

    /** Refreshes cached comic data after a mutation. */
    const refreshComics = () => {
        void queryClient.invalidateQueries({
            queryKey: ["admin-comics"],
        });

        void queryClient.invalidateQueries({
            queryKey: ["admin-comic"],
        });
    };

    /** Creates or updates a comic and optionally publishes it. */
    const handleSave = async (publishAfterSave = false) => {
        if (disabled || (publishAfterSave && !isAdmin)) return;

        const errors = validateRequiredFields(publishAfterSave || published);

        setFormErrors(errors);

        if (Object.keys(errors).length > 0) return;

        setIsSubmitting(true);
        setSubmitMessage(null);

        let savedComic: Comic | undefined;

        try {
            const payload = {
                title: title.trim(),
                authors: selectedAuthors,
                imageUrl: imageUrl.trim(),
                allowComments,
            };

            savedComic = initialComic
                ? await updateAdminComic(initialComic._id, payload)
                : await createAdminComic(payload);

            setPublished(savedComic.published);
            onLastSavedChange(new Date());

            if (publishAfterSave) {
                await updateAdminComicStatus(savedComic._id, true);
                setPublished(true);
            }

            if (initialComic) {
                setSubmitMessage({
                    type: "success",
                    message: publishAfterSave
                        ? "Comic published."
                        : "Changes saved.",
                });
            }
        } catch (error) {
            const message = getErrorMessage(error, "Failed to save comic.");

            setSubmitMessage({
                type: "error",
                message: savedComic
                    ? `Comic saved, but publication failed: ${message}`
                    : message,
            });

            if (savedComic && !initialComic) {
                toast.error(
                    `Draft created, but publication failed: ${message}`,
                );
            }
        } finally {
            setIsSubmitting(false);
        }

        if (savedComic) {
            refreshComics();

            if (!initialComic) {
                await navigate({
                    to: "/comics/$comicId/edit",
                    params: { comicId: savedComic._id },
                    replace: true,
                });
            }
        }
    };

    /** Unpublishes a comic while retaining its content. */
    const handleUnpublish = async () => {
        if (!initialComic || !isAdmin || disabled) return;

        setIsSubmitting(true);
        setSubmitMessage(null);

        try {
            await updateAdminComicStatus(initialComic._id, false);

            setPublished(false);
            onLastSavedChange(new Date());
            refreshComics();

            setSubmitMessage({
                type: "success",
                message: "Comic unpublished.",
            });
        } catch (error) {
            setSubmitMessage({
                type: "error",
                message: getErrorMessage(error, "Failed to unpublish comic."),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    /** Permanently deletes the current comic. */
    const handleDeleteComic = async () => {
        if (!initialComic || disabled) return;

        setIsSubmitting(true);
        setSubmitMessage(null);

        try {
            await deleteAdminComic(initialComic._id);
            refreshComics();

            await navigate({
                to: "/comics",
                replace: true,
            });
        } catch (error) {
            setSubmitMessage({
                type: "error",
                message: getErrorMessage(error, "Failed to delete comic."),
            });
        } finally {
            setIsSubmitting(false);
            setDeleteDialogOpen(false);
        }
    };

    /** Handles the form's default save action. */
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void handleSave();
    };

    return (
        <>
            {submitMessage && (
                <div
                    role="status"
                    className={`mb-4 p-4 rounded-md ${
                        submitMessage.type === "success"
                            ? "bg-green-100/80 border border-green-200 text-green-800"
                            : "bg-red-100/80 border border-red-200 text-red-800"
                    }`}
                >
                    {submitMessage.message}
                </div>
            )}

            <Card>
                <CardContent>
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-6 pt-6"
                        noValidate
                    >
                        {isLocked && (
                            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-2 rounded-md text-sm">
                                Only admins can edit published comics.
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="title" className="gap-0">
                                Title
                                <span className="text-destructive">*</span>
                            </Label>

                            <Input
                                id="title"
                                value={title}
                                disabled={disabled}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setTitle(value);

                                    if (value.trim()) {
                                        clearFieldError("title");
                                    }
                                }}
                                placeholder="Enter comic title"
                                maxLength={200}
                                className={cn(
                                    "text-8xl font-semibold",
                                    formErrors.title &&
                                        "border-destructive focus-visible:ring-destructive",
                                )}
                                aria-invalid={Boolean(formErrors.title)}
                                aria-required="true"
                            />

                            {formErrors.title && (
                                <p className="text-xs text-destructive">
                                    {formErrors.title}
                                </p>
                            )}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                            <div className="space-y-6">
                                {/* Comic Image */}
                                <div className="space-y-2">
                                    <Label htmlFor="comic-image">
                                        Comic Image
                                    </Label>

                                    <MediaDropZone
                                        onUpload={handleImageChange}
                                        disabled={disabled}
                                    />

                                    <div className="relative flex items-center justify-center">
                                        <div className="absolute inset-0 flex items-center">
                                            <div className="w-full border-t border-muted" />
                                        </div>

                                        <span className="relative bg-background px-2 text-xs text-muted-foreground">
                                            or
                                        </span>
                                    </div>

                                    <div className="relative">
                                        <Input
                                            id="comic-image"
                                            value={imageUrl}
                                            disabled={disabled}
                                            onChange={(e) =>
                                                handleImageChange(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Paste comic image URL"
                                            className={cn(
                                                "pr-11",
                                                formErrors.image &&
                                                    "border-destructive focus-visible:ring-destructive",
                                            )}
                                            aria-invalid={Boolean(
                                                formErrors.image,
                                            )}
                                        />

                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            onMouseDown={(e) =>
                                                e.preventDefault()
                                            }
                                            onClick={() =>
                                                setMediaPickerOpen(true)
                                            }
                                            disabled={disabled}
                                            className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2"
                                            aria-label="Open media picker"
                                        >
                                            <ImagePlus className="h-4 w-4" />
                                        </Button>
                                    </div>

                                    {formErrors.image && (
                                        <p className="text-xs text-destructive">
                                            {formErrors.image}
                                        </p>
                                    )}

                                    <MediaPickerSheet
                                        open={mediaPickerOpen}
                                        onOpenChange={setMediaPickerOpen}
                                        onSelect={handleMediaPickerSelect}
                                        disabled={disabled}
                                    />
                                </div>

                                {/* Image preview */}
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
                                    <div className="space-y-4">
                                        <div className="flex items-center space-x-2">
                                            <Switch
                                                id="allow-comments"
                                                checked={allowComments}
                                                onCheckedChange={
                                                    setAllowComments
                                                }
                                                disabled={disabled}
                                            />
                                            <Label htmlFor="allow-comments">
                                                Allow comments
                                            </Label>
                                        </div>
                                    </div>
                                )}

                                {/* Save and publish actions */}
                                <div className="flex flex-wrap gap-4">
                                    {!isLocked && (
                                        <Button
                                            type="submit"
                                            disabled={disabled}
                                        >
                                            {isSubmitting
                                                ? "Saving..."
                                                : initialComic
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

                            <div className="space-y-6">
                                {/* Authors - Searchable Input */}
                                <div className="space-y-2">
                                    <Label htmlFor="authors" className="gap-0">
                                        Author(s)
                                        <span className="text-destructive">
                                            *
                                        </span>
                                    </Label>

                                    <div
                                        className={cn(
                                            "flex flex-wrap gap-2 p-2 border rounded-md min-h-10",
                                            formErrors.authors &&
                                                "border-destructive",
                                        )}
                                    >
                                        {selectedAuthors.map((id) => (
                                            <Badge
                                                key={id}
                                                variant="secondary"
                                                className="px-3 py-1 text-sm flex items-center gap-1"
                                            >
                                                {getAuthorDisplayName(id)}

                                                {!disabled && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleAuthorRemove(
                                                                id,
                                                            )
                                                        }
                                                        className="ml-1 hover:text-destructive"
                                                        aria-label="Remove author"
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </button>
                                                )}
                                            </Badge>
                                        ))}

                                        {selectedAuthors.length === 0 && (
                                            <span className="text-muted-foreground text-sm">
                                                No authors selected
                                            </span>
                                        )}
                                    </div>

                                    {formErrors.authors && (
                                        <p className="text-xs text-destructive">
                                            {formErrors.authors}
                                        </p>
                                    )}

                                    {!isLocked && !isSubmitting && (
                                        <div className="relative">
                                            <div className="relative">
                                                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

                                                <Input
                                                    id="authors"
                                                    value={authorSearch}
                                                    onChange={(e) =>
                                                        setAuthorSearch(
                                                            e.target.value,
                                                        )
                                                    }
                                                    onKeyDown={
                                                        handleAuthorEnter
                                                    }
                                                    disabled={isCreatingAuthor}
                                                    placeholder="Search for authors by name..."
                                                    className="pl-10"
                                                />
                                            </div>

                                            {authorSearch.trim() && (
                                                <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
                                                    {isCreatingAuthor ? (
                                                        <div className="p-3 text-muted-foreground text-center">
                                                            Creating author...
                                                        </div>
                                                    ) : filteredAuthors.length >
                                                      0 ? (
                                                        filteredAuthors.map(
                                                            (author) => (
                                                                <button
                                                                    key={
                                                                        author._id
                                                                    }
                                                                    type="button"
                                                                    className="w-full text-left p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                                                    onClick={() =>
                                                                        handleAuthorSelect(
                                                                            author._id,
                                                                        )
                                                                    }
                                                                >
                                                                    <div className="font-medium">
                                                                        {getAuthorDisplayName(
                                                                            author._id,
                                                                        )}
                                                                    </div>
                                                                </button>
                                                            ),
                                                        )
                                                    ) : (
                                                        <div className="p-3 text-muted-foreground text-center">
                                                            <p>
                                                                No authors found
                                                            </p>

                                                            {isAdmin &&
                                                                authorSearch.trim()
                                                                    .length >
                                                                    0 && (
                                                                    <p className="text-xs mt-1">
                                                                        Press
                                                                        Enter to
                                                                        create "
                                                                        {authorSearch.trim()}
                                                                        "
                                                                    </p>
                                                                )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Delete Comic */}
                        {initialComic && !isLocked && (
                            <div className="border-t pt-6">
                                <AlertDialog
                                    open={deleteDialogOpen}
                                    onOpenChange={setDeleteDialogOpen}
                                >
                                    <AlertDialogTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            disabled={disabled}
                                        >
                                            Delete Comic
                                        </Button>
                                    </AlertDialogTrigger>

                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>
                                                Delete comic?
                                            </AlertDialogTitle>

                                            <AlertDialogDescription>
                                                This will permanently delete
                                                this comic. This action cannot
                                                be undone.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>

                                        <AlertDialogFooter>
                                            <AlertDialogCancel
                                                disabled={disabled}
                                            >
                                                Cancel
                                            </AlertDialogCancel>

                                            <AlertDialogAction
                                                disabled={disabled}
                                                className="bg-destructive text-white hover:bg-destructive/90"
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    void handleDeleteComic();
                                                }}
                                            >
                                                Delete Comic
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        )}
                    </form>
                </CardContent>
            </Card>
        </>
    );
}
