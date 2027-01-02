import { createFileRoute, useNavigate } from "@tanstack/react-router";
import ComicList from "@/features/comics/comic-library/list";

export const Route = createFileRoute("/_authenticated/comics/")({
    component: ComicsPage,
});

/** Connects the Comics Library to its creation and editing routes. */
function ComicsPage() {
    const navigate = useNavigate();

    return (
        <ComicList
            onCreate={() => {
                void navigate({ to: "/comics/new" });
            }}
            onEdit={(comic) => {
                void navigate({
                    to: "/comics/$comicId/edit",
                    params: { comicId: comic._id },
                });
            }}
        />
    );
}
