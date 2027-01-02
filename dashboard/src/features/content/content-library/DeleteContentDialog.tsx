import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type DeleteContentDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    contentName: string;
    title?: string;
    deleting?: boolean;
    onConfirm: () => void | Promise<void>;
};

/**
 * Confirms permanent deletion of a content item.
 * Prevents duplicate submissions and dismissal while deletion is pending.
 */
export function DeleteContentDialog({
    open,
    onOpenChange,
    contentName,
    title,
    deleting = false,
    onConfirm,
}: DeleteContentDialogProps) {
    return (
        <AlertDialog
            open={open}
            onOpenChange={(value) => {
                if (!deleting) onOpenChange(value);
            }}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>

                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently
                        delete the {contentName} "{title}" from the database.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={deleting}>
                        Cancel
                    </AlertDialogCancel>

                    <AlertDialogAction
                        disabled={deleting}
                        className="bg-destructive text-destructive-foreground"
                        onClick={(event) => {
                            event.preventDefault();
                            if (!deleting) void onConfirm();
                        }}
                    >
                        {deleting ? "Deleting..." : "Delete"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
