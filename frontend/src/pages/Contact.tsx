import Navbar from "../components/Navbar";
import { general, gtStaff, niqueStaff } from "../types/contact-emails";

function renderEmailLink(email: string, text?: string) {
    return (
        <>
            {" "}
            <a
                href={`mailto:${email}`}
                className="text-nique-blue underline hover:text-nique-light-blue"
            >
                {text || email}
            </a>
        </>
    );
}

function listStaff(
    staff: Record<string, { role: string; name: string; email: string }>,
) {
    return Object.values(staff).map(({ role, name, email }) => (
        <p key={role}>
            {role}:{renderEmailLink(email, name)}
        </p>
    ));
}

function Contact() {
    return (
        <>
            <Navbar />
            <main className="content-page">
                <h1>
                    Contact <i>The Technique</i>
                </h1>

                <section className="content-stack">
                    <p>
                        Contact{renderEmailLink(general.tips)} for all story
                        tips and inquiries.
                    </p>
                    <p>
                        To submit a letter to the editor contact{" "}
                        {niqueStaff.opinions.name}, our Opinions Editor, at
                        {renderEmailLink(niqueStaff.opinions.email)}.
                    </p>
                    <p>
                        If you are interested in contributing to{" "}
                        <i>The Technique</i> contact
                        {renderEmailLink(general.hello)} and join our Slack at{" "}
                        <a
                            href="https://gt-technique.slack.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-nique-blue underline hover:text-nique-light-blue"
                        >
                            gt-technique.slack.com
                        </a>{" "}
                        by logging in with your Georgia Tech account and
                        searching "The Technique".
                    </p>
                    <p>
                        For advertising inquiries, contact
                        {renderEmailLink(general.ads)}.
                    </p>
                    <p>
                        For all other inquiries contact the appropriate staff
                        member below.
                    </p>
                </section>

                <h1 className="content-section-heading">Staff Contacts</h1>
                {listStaff(niqueStaff)}

                <h1>Georgia Tech Administrative Staff</h1>
                {listStaff(gtStaff)}
            </main>
        </>
    );
}

export default Contact;
