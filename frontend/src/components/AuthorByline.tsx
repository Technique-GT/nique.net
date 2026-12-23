import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ArticleDocument } from "../types/article";
import { getArticleAuthorNames } from "../utils/articlePresentation";

interface AuthorBylineProps {
    article: ArticleDocument;
    category?: string;
}

function AuthorByline({ article, category }: AuthorBylineProps) {
    const names = useMemo(() => getArticleAuthorNames(article), [article]);
    const fullNames = names.join(", ");
    const prefix = category ? `${category.toUpperCase()} • ` : "";

    const containerRef = useRef<HTMLSpanElement>(null);
    const measureRef = useRef<HTMLSpanElement>(null);
    const [displayText, setDisplayText] = useState(prefix + fullNames);

    useLayoutEffect(() => {
        const container = containerRef.current;
        const measure = measureRef.current;

        if (!container || !measure) return;

        let active = true;

        const update = () => {
            if (!active) return;

            const availableWidth = container.clientWidth;

            for (let count = names.length; count >= 1; count--) {
                const visibleNames = names.slice(0, count).join(", ");
                const candidate = prefix + visibleNames;

                measure.textContent = candidate;

                if (measure.getBoundingClientRect().width <= availableWidth) {
                    setDisplayText(candidate);
                    return;
                }
            }

            setDisplayText(prefix + names[0]);
        };

        update();

        const observer = new ResizeObserver(update);
        observer.observe(container);

        document.fonts.ready.then(update);

        return () => {
            active = false;
            observer.disconnect();
        };
    }, [names, prefix]);

    return (
        <span
            ref={containerRef}
            className="relative block w-full min-w-0 pointer-events-auto"
            title={fullNames}
        >
            <span className="block truncate" aria-hidden="true">
                {displayText}
            </span>
            <span className="sr-only">{prefix + fullNames}</span>
            <span
                ref={measureRef}
                aria-hidden="true"
                className="absolute invisible whitespace-nowrap w-max pointer-events-none"
            />
        </span>
    );
}

export default AuthorByline;
