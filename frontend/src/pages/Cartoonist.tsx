import { isAxiosError } from "axios";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { AuthorSocialLinks } from "../components/AuthorSocialLinks";
import ComicCard from "../components/ComicCard";
import Navbar from "../components/Navbar";
import Seo from "../components/Seo";
import Spinner from "../components/Spinner";
import authorService from "../services/authorService";
import comicService from "../services/comicService";
import type { AuthorProfile } from "../types/article";
import type { Comic } from "../types/comic";

const PAGE_SIZE = 24;

const DEFAULT_AUTHOR_AVATAR =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120' fill='none'%3E%3Crect width='120' height='120' rx='60' fill='%23E5E7EB'/%3E%3Ccircle cx='60' cy='45' r='22' fill='%239CA3AF'/%3E%3Cpath d='M25 100c0-19.33 15.67-35 35-35s35 15.67 35 35' fill='%239CA3AF'/%3E%3C/svg%3E";

/** Validates external social media links. */
function toSafeExternalUrl(value: string): string | null {
    const raw = value.trim();

    if (!raw) return null;

    try {
        const parsed = new URL(raw);

        return parsed.protocol === "http:" || parsed.protocol === "https:"
            ? parsed.toString()
            : null;
    } catch {
        return null;
    }
}

/** Displays a cartoonist's profile and published comics. */
function CartoonistProfile({ authorName }: { authorName: string }) {
    const [author, setAuthor] = useState<AuthorProfile | null>(null);
    const [isAuthorLoading, setIsAuthorLoading] = useState(true);
    const [authorError, setAuthorError] = useState<string | null>(null);
    const [imageFailed, setImageFailed] = useState(false);

    const [comics, setComics] = useState<Comic[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isComicsLoading, setIsComicsLoading] = useState(true);
    const [comicsError, setComicsError] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        /** Retrieves the cartoonist's existing staff profile. */
        const loadAuthor = async () => {
            try {
                const data = await authorService.fetchAuthorByName(
                    authorName,
                    controller.signal,
                );

                if (!controller.signal.aborted) {
                    setAuthor(data);
                }
            } catch (error) {
                if (controller.signal.aborted) return;

                setAuthorError(
                    isAxiosError(error) && error.response?.status === 404
                        ? "Cartoonist not found."
                        : "Unable to load this cartoonist right now.",
                );
            } finally {
                if (!controller.signal.aborted) {
                    setIsAuthorLoading(false);
                }
            }
        };

        void loadAuthor();

        return () => controller.abort();
    }, [authorName]);

    const authorId = author?._id;

    useEffect(() => {
        if (!authorId) return;

        const controller = new AbortController();

        /** Retrieves published comics belonging to this cartoonist. */
        const loadComics = async () => {
            setIsComicsLoading(true);
            setComicsError(null);

            try {
                const response = await comicService.fetchPublishedComics(
                    page,
                    PAGE_SIZE,
                    authorId,
                    controller.signal,
                );

                if (controller.signal.aborted) return;

                setComics((previous) => {
                    const combined =
                        page === 1
                            ? response.data
                            : [...previous, ...response.data];

                    return Array.from(
                        new Map(
                            combined.map((comic) => [comic._id, comic]),
                        ).values(),
                    );
                });

                setTotalPages(response.pagination.totalPages);
            } catch {
                if (!controller.signal.aborted) {
                    setComicsError("Unable to load comics.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsComicsLoading(false);
                }
            }
        };

        void loadComics();

        return () => controller.abort();
    }, [authorId, page]);

    const safeSocials = useMemo(() => {
        if (!author?.socialLinks) return [];

        return author.socialLinks
            .map((link) => {
                const platform = link.platform.trim();
                const url = toSafeExternalUrl(link.url);

                return platform && url ? { platform, url } : null;
            })
            .filter(
                (
                    entry,
                ): entry is {
                    platform: string;
                    url: string;
                } => entry !== null,
            );
    }, [author?.socialLinks]);

    const displayImage =
        !imageFailed &&
        typeof author?.profilePictureUrl === "string" &&
        author.profilePictureUrl.trim().length > 0
            ? author.profilePictureUrl
            : DEFAULT_AUTHOR_AVATAR;

    if (isAuthorLoading) {
        return (
            <>
                <Seo title={`${authorName} - Cartoonist`} />
                <Navbar />

                <div className="flex h-screen items-center justify-center">
                    <Spinner />
                </div>
            </>
        );
    }

    if (authorError || !author) {
        return (
            <>
                <Seo title="Cartoonist unavailable" noindex />
                <Navbar />

                <div className="mx-auto max-w-4xl p-6">
                    <h1 className="text-3xl font-bold text-nique-blue">
                        {authorError || "Cartoonist not found."}
                    </h1>
                </div>
            </>
        );
    }

    return (
        <>
            <Seo
                title={`${author.name} - Cartoonist`}
                description={`${author.name}'s published comics on Technique.`}
                canonicalPath={`/cartoonist/${encodeURIComponent(author.name)}`}
            />

            <Navbar />

            <div className="mx-auto max-w-6xl space-y-8 p-6">
                <section className="rounded-lg p-6">
                    <div className="flex flex-col gap-6 md:flex-row md:items-start">
                        <img
                            src={displayImage}
                            alt={`${author.name} profile`}
                            className="size-28 rounded-full border border-slate-200 object-cover bg-slate-100"
                            onError={() => setImageFailed(true)}
                        />

                        <div className="space-y-3">
                            <h3 className="text-3xl font-bold text-nique-blue">
                                {author.name}
                            </h3>

                            {author.bio?.trim() && (
                                <p className="max-w-3xl text-base text-nique-blue/90 whitespace-pre-wrap wrap-break-word">
                                    {author.bio}
                                </p>
                            )}

                            {safeSocials.length > 0 && (
                                <AuthorSocialLinks
                                    socials={safeSocials}
                                    className="pt-1"
                                />
                            )}
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-bold text-nique-blue">
                        Comics by {author.name}
                    </h2>

                    {comicsError && (
                        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {comicsError}
                        </div>
                    )}

                    {comics.length === 0 &&
                        !isComicsLoading &&
                        !comicsError && (
                            <p className="text-nique-blue/80">
                                No published comics yet.
                            </p>
                        )}

                    {comics.length > 0 && (
                        <div className="columns-1 sm:columns-2 lg:columns-3 gap-5">
                            {comics.map((comic) => (
                                <div
                                    key={comic._id}
                                    className="break-inside-avoid inline-block w-full mb-5"
                                >
                                    <ComicCard comic={comic} />
                                </div>
                            ))}
                        </div>
                    )}

                    {isComicsLoading && (
                        <div className="flex justify-center py-2">
                            <Spinner />
                        </div>
                    )}

                    {!isComicsLoading && !comicsError && page < totalPages && (
                        <div className="flex justify-center">
                            <button
                                type="button"
                                onClick={() =>
                                    setPage((current) => current + 1)
                                }
                                className="rounded-md bg-nique-blue px-4 py-2 text-sm font-medium text-white hover:bg-nique-blue-hover"
                            >
                                <h4>Load more</h4>
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}

/** Opens a cartoonist profile using the name in the URL. */
export default function Cartoonist() {
    const { authorName } = useParams();
    const name = authorName?.trim() || "";

    return <CartoonistProfile key={name} authorName={name} />;
}
