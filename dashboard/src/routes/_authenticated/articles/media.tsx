import { createFileRoute } from "@tanstack/react-router";
import MediaLibrary from "@/features/content/media-library/media-library";

export const Route = createFileRoute("/_authenticated/articles/media")({
    component: MediaLibrary,
});
