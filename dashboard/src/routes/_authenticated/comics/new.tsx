import { createFileRoute, useNavigate } from "@tanstack/react-router";
import ComicCreation from "@/features/comics/comic-creation/comic-creation";

export const Route = createFileRoute("/_authenticated/comics/new")({
    component: NewComicPage,
});

/** Connects the new comic editor to the comic routes. */
function NewComicPage() {
    const navigate = useNavigate();

    return (
        <ComicCreation
            onCreated={(id) => {
                void navigate({
                    to: "/comics/$comicId/edit",
                    params: { comicId: id },
                    replace: true,
                });
            }}
            onDeleted={() => {
                void navigate({
                    to: "/comics",
                    replace: true,
                });
            }}
        />
    );
}
