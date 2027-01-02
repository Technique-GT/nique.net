import { Link } from "react-router-dom";
import type { ArticleListProps } from "../types/article";
import {
    getArticleDescription,
    getArticleImage,
    getArticleLink,
} from "../utils/articlePresentation";
import AuthorByline from "./AuthorByline";

interface SideArticleProps extends ArticleListProps {
    hasBreak?: boolean;
    hasDesc?: boolean;
    aspectRatio?: string;
}

function SideArticle({
    articles,
    hasBreak = true,
    hasDesc = false,
    aspectRatio = "",
}: SideArticleProps) {
    return (
        <div className="w-full">
            {articles.map((article) => {
                const link = getArticleLink(article);
                const image = getArticleImage(article);
                const desc = getArticleDescription(article);
                return (
                    <div key={article._id || article.slug}>
                        <Link
                            to={link}
                            className="cursor-pointer w-full grid grid-cols-4 justify-between gap-1"
                        >
                            <div className="col-span-3 min-w-0 flex flex-col justify-start">
                                <h3 className="title text-[#1A1E47] font-bold text-xl/6 mb-2">
                                    {article.title}
                                </h3>
                                <h6 className="text-nique-blue text-sm">
                                    <AuthorByline content={article} />
                                </h6>
                            </div>
                            {image && (
                                <img
                                    src={image}
                                    loading="lazy"
                                    alt={article.title}
                                    className={`${aspectRatio ? aspectRatio : "aspect-square"} w-full rounded-md object-cover col-span-1`}
                                />
                            )}
                        </Link>
                        {hasDesc && (
                            <p
                                className="text-[#1A1E47] text-sm overflow-hidden"
                                style={{
                                    display: "-webkit-box",
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: "vertical",
                                }}
                            >
                                {desc}
                            </p>
                        )}
                        {hasBreak ? (
                            <hr className="my-3" />
                        ) : (
                            <div className="my-3" />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

export default SideArticle;
