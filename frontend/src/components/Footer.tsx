import { niqueStaff } from "../types/contact-emails";

function Footer() {
    return (
        <footer className="w-full bg-white text-sm">
            <div className="mx-auto max-w-[80%] py-10 px-5">
                <p className="text-left">
                    Copyright &copy; {new Date().getFullYear()}{" "}
                    {niqueStaff.editor.name}, Editor-in-Chief,{" "}
                    <i>The Technique</i>
                </p>
            </div>
        </footer>
    );
}

export default Footer;
