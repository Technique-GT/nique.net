import ComicGallery from "../components/ComicGallery";
import Navbar from "../components/Navbar";

/**
 * Displays the main gallery of published Technique comics.
 */
export default function Comics() {
    return (
        <>
            <Navbar />

            <main className="max-w-[95%] md:max-w-[80%] m-auto p-5 min-h-screen">
                <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                    Comics
                </h4>

                <div className="mt-5">
                    <ComicGallery />
                </div>
            </main>
        </>
    );
}
