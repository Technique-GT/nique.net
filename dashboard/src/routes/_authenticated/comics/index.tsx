import { createFileRoute } from "@tanstack/react-router";
import ComicList from "@/features/comics/comic-library/list";

export const Route = createFileRoute("/_authenticated/comics/")({
    component: ComicList,
});
