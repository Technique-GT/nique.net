import { ImagePlus } from "lucide-react";
import { MediaDropZone } from "@/components/media-drop-zone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { MediaPickerSheet } from "./MediaPickerSheet";

type ContentImageFieldProps = {
    id: string;
    value: string;
    placeholder: string;
    disabled?: boolean;
    error?: string;
    onChange: (url: string) => void;
    pickerOpen: boolean;
    onPickerOpenChange: (open: boolean) => void;
    onPickerSelect: (url: string) => void;
    onOpenPicker?: () => void;
    onPrefetchPicker?: () => void;
};

/**
 * Provides image uploading, URL input and media library selection
 * for content editors.
 *
 * The parent form manages the selected URL and validation.
 */
export function ContentImageField({
    id,
    value,
    placeholder,
    disabled = false,
    error,
    onChange,
    pickerOpen,
    onPickerOpenChange,
    onPickerSelect,
    onOpenPicker,
    onPrefetchPicker,
}: ContentImageFieldProps) {
    return (
        <div className="space-y-2">
            <MediaDropZone onUpload={onChange} disabled={disabled} />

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
                    id={id}
                    value={value}
                    disabled={disabled}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={placeholder}
                    className={cn(
                        "pr-11",
                        error &&
                            "border-destructive focus-visible:ring-destructive",
                    )}
                    aria-invalid={Boolean(error)}
                />

                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={onPrefetchPicker}
                    onFocus={onPrefetchPicker}
                    onClick={() => {
                        if (onOpenPicker) {
                            onOpenPicker();
                        } else {
                            onPickerOpenChange(true);
                        }
                    }}
                    disabled={disabled}
                    className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2"
                    aria-label="Open media picker"
                >
                    <ImagePlus className="h-4 w-4" />
                </Button>
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <MediaPickerSheet
                open={pickerOpen}
                onOpenChange={onPickerOpenChange}
                onSelect={onPickerSelect}
                disabled={disabled}
            />
        </div>
    );
}
