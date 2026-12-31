import { createFileRoute, useNavigate } from "@tanstack/react-router";
import ComicCreation from "@/features/comics/comic-creation/comic-creation";

export const Route = createFileRoute("/_authenticated/comics/$comicId/edit")({
    component: EditComicPage,
});

/** Loads the comic editor using the ID from the route. */
function EditComicPage() {
    const { comicId } = Route.useParams();
    const navigate = useNavigate();

    return (
        <ComicCreation
            key={comicId}
            comicId={comicId}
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
