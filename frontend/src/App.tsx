// app.tsx

import { lazy, Suspense } from "react";
// import ReactGA from 'react-ga4';
import {
    Route,
    BrowserRouter as Router,
    Routes,
    useLocation,
} from "react-router-dom";
import Footer from "./components/Footer";
import HomeSkeleton from "./components/HomeSkeleton";
import Seo from "./components/Seo";
import Spinner from "./components/Spinner";

const Home = lazy(() => import("./pages/Home"));
const Life = lazy(() => import("./pages/Life"));
const Article = lazy(() => import("./pages/Article"));
const Sports = lazy(() => import("./pages/Sports"));
const Comics = lazy(() => import("./pages/Comics"));
const Comic = lazy(() => import("./pages/Comic"));
const AuthorPage = lazy(() => import("./pages/Authors"));
const Cartoonist = lazy(() => import("./pages/Cartoonist"));

const Opinions = lazy(() => import("./pages/Opinions"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const Contact = lazy(() => import("./pages/Contact"));
const News = lazy(() => import("./pages/News"));
const Entertainment = lazy(() => import("./pages/Entertainment"));
const SubmitAd = lazy(() => import("./pages/SubmitAd"));
const About = lazy(() => import("./pages/About"));

function RouteSeo() {
    const location = useLocation();
    const path = location.pathname;

    const routeMeta: Record<string, { title: string; description: string }> = {
        "/": {
            title: "The South's Liveliest College Newspaper",
            description:
                "Technique is Georgia Tech's independent student newspaper covering campus news, life, sports, entertainment, and opinion.",
        },
        "/news": {
            title: "News",
            description:
                "Campus and local coverage from Georgia Tech's student newspaper.",
        },
        "/life": {
            title: "Life",
            description:
                "Life at Georgia Tech: events, organizations, features, and student stories.",
        },
        "/opinions": {
            title: "Opinions",
            description:
                "Editorials, op-eds, and letters from the Georgia Tech community.",
        },
        "/entertainment": {
            title: "Entertainment",
            description:
                "Music, film, arts, and entertainment coverage from Technique.",
        },
        "/sports": {
            title: "Sports",
            description:
                "Georgia Tech and Atlanta sports coverage from Technique.",
        },
        "/comics": {
            title: "Comics & Puzzles",
            description:
                "Comics and illustrations from Georgia Tech's student newspaper.",
        },
        "/about": {
            title: "About",
            description:
                "Learn about Technique, Georgia Tech's independent student newspaper since 1911.",
        },
        "/contact": {
            title: "Contact",
            description: "Contact editors and staff at Technique.",
        },
        "/submit-ad": {
            title: "Submit an Ad",
            description: "Advertising information and media kit for Technique.",
        },
        "/search": {
            title: "Search",
            description: "Search Technique articles by keyword.",
        },
    };

    const meta = routeMeta[path];
    if (!meta) {
        return null;
    }

    return (
        <Seo
            title={meta.title}
            description={meta.description}
            canonicalPath={path}
            noindex={path === "/search"}
        />
    );
}

function RouteFallback() {
    const location = useLocation();

    if (location.pathname === "/") {
        return <HomeSkeleton />;
    }

    return (
        <div className="flex justify-center items-center h-screen">
            <Spinner />
        </div>
    );
}

function App() {
    return (
        <Router>
            <RouteSeo />
            <div className="App min-h-screen flex flex-col">
                <div className="flex-1">
                    <Suspense fallback={<RouteFallback />}>
                        <Routes>
                            {/* Public routes */}
                            <Route path="/" element={<Home />} />
                            <Route path="/life" element={<Life />} />
                            <Route
                                path="/author/:authorName"
                                element={<AuthorPage />}
                            />
                            <Route
                                path="/cartoonist/:authorName"
                                element={<Cartoonist />}
                            />
                            <Route
                                path="/:category/:slug"
                                element={<Article />}
                            />
                            <Route path="/:id" element={<Article />} />
                            <Route path="/sports" element={<Sports />} />
                            <Route path="/comics" element={<Comics />} />
                            <Route path="/comics/:slug" element={<Comic />} />
                            <Route path="/search" element={<SearchPage />} />
                            <Route path="/news" element={<News />} />
                            <Route
                                path="/entertainment"
                                element={<Entertainment />}
                            />
                            <Route path="/submit-ad" element={<SubmitAd />} />
                            <Route path="/about" element={<About />} />
                            <Route path="/contact" element={<Contact />} />
                            <Route path="/opinions" element={<Opinions />} />
                        </Routes>
                    </Suspense>
                </div>
                <Footer />
            </div>
        </Router>
    );
}

export default App;
