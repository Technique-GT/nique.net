import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type ContentTitleFieldProps = {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    disabled?: boolean;
    error?: string;
    maxLength?: number;
};

/** Displays a required title field with validation feedback. */
export function ContentTitleField({
    value,
    onChange,
    placeholder,
    disabled = false,
    error,
    maxLength,
}: ContentTitleFieldProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor="title" className="gap-0">
                Title
                <span className="text-destructive">*</span>
            </Label>

            <Input
                id="title"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                disabled={disabled}
                maxLength={maxLength}
                className={cn(
                    "text-8xl font-semibold",
                    error &&
                        "border-destructive focus-visible:ring-destructive",
                )}
                aria-invalid={Boolean(error)}
                aria-required="true"
            />

            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
