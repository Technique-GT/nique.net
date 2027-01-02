import { Search, X } from "lucide-react";
import type { KeyboardEventHandler, ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type ContentAuthorPickerProps<T extends { _id: string }> = {
    selectedAuthors: T[];
    filteredAuthors: T[];
    searchTerm: string;
    showResults: boolean;
    canManage: boolean;
    isAdmin: boolean;
    isCreating: boolean;
    error?: string;
    getAuthorDisplayName: (author: T) => string;
    onSearchChange: (value: string) => void;
    onSearchKeyDown: KeyboardEventHandler<HTMLInputElement>;
    onSelect: (author: T) => void;
    onRemove: (id: string) => void;
    renderDetails?: (author: T) => ReactNode;
    placeholder?: string;
};

/**
 * Displays selected authors and a searchable list of available authors.
 *
 * Selection, creation and editing permissions are managed by the
 * parent content form.
 */
export function ContentAuthorPicker<T extends { _id: string }>({
    selectedAuthors,
    filteredAuthors,
    searchTerm,
    showResults,
    canManage,
    isAdmin,
    isCreating,
    error,
    getAuthorDisplayName,
    onSearchChange,
    onSearchKeyDown,
    onSelect,
    onRemove,
    renderDetails,
    placeholder = "Search for authors by name...",
}: ContentAuthorPickerProps<T>) {
    return (
        <div className="space-y-2">
            <Label htmlFor="authors" className="gap-0">
                Author(s)
                <span className="text-destructive">*</span>
            </Label>

            {/* Selected authors */}
            <div
                className={cn(
                    "flex flex-wrap gap-2 p-2 border rounded-md min-h-10",
                    error && "border-destructive",
                )}
            >
                {selectedAuthors.map((author) => (
                    <Badge
                        key={author._id}
                        variant="secondary"
                        className="px-3 py-1 text-sm flex items-center gap-1"
                    >
                        {getAuthorDisplayName(author)}

                        {canManage && (
                            <button
                                type="button"
                                disabled={isCreating}
                                onClick={() => onRemove(author._id)}
                                className="ml-1 hover:text-destructive"
                                aria-label={`Remove ${getAuthorDisplayName(author)}`}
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

            {error && <p className="text-xs text-destructive">{error}</p>}

            {/* Author search and selection */}
            {canManage && (
                <div className="relative">
                    <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

                        <Input
                            id="authors"
                            value={searchTerm}
                            onChange={(event) =>
                                onSearchChange(event.target.value)
                            }
                            onKeyDown={onSearchKeyDown}
                            disabled={isCreating}
                            placeholder={placeholder}
                            className="pl-10"
                            aria-invalid={Boolean(error)}
                        />
                    </div>

                    {showResults && (
                        <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
                            {isCreating ? (
                                <div className="p-3 text-muted-foreground text-center">
                                    Creating author...
                                </div>
                            ) : filteredAuthors.length > 0 ? (
                                filteredAuthors.map((author) => (
                                    <button
                                        key={author._id}
                                        type="button"
                                        className="w-full text-left p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                        onClick={() => onSelect(author)}
                                    >
                                        <div className="font-medium">
                                            {getAuthorDisplayName(author)}
                                        </div>

                                        {renderDetails && (
                                            <div className="text-sm text-muted-foreground">
                                                {renderDetails(author)}
                                            </div>
                                        )}
                                    </button>
                                ))
                            ) : (
                                <div className="p-3 text-muted-foreground text-center">
                                    <p>No authors found</p>

                                    {isAdmin && searchTerm.trim() && (
                                        <p className="text-xs mt-1">
                                            Press Enter to create "
                                            {searchTerm.trim()}"
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
