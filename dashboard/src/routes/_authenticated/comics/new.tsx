import { createFileRoute } from "@tanstack/react-router";
import ComicCreation from "@/features/comics/comic-creation/comic-creation";

export const Route = createFileRoute("/_authenticated/comics/new")({
    component: ComicCreation,
});
