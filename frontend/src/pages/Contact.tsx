import Navbar from "../components/Navbar";
import { general, gtStaff, niqueStaff } from "../types/contact-emails";

/**
 * Creates a mailto link for an email address.
 *
 * @param {string} email - The email address used by the link.
 * @param {string} [text] - Optional text to display instead of the email address.
 * @return {JSX.Element} An anchor element that opens the email address in the user's mail client.
 */
function renderEmailLink(email: string, text?: string) {
    return (
        <a
            href={`mailto:${email}`}
            className="text-nique-blue underline hover:text-nique-light-blue"
        >
            {text || email}
        </a>
    );
}

/**
 * Creates an unordered list of staff contacts.
 *
 * @param {Record<string, { role: string, name: string, email: string }>} staff - Staff contacts keyed by role category.
 * @return {JSX.Element} A list of staff roles and linked names.
 */
function listStaff(
    staff: Record<string, { role: string; name: string; email: string }>,
) {
    return (
        <ul>
            {Object.values(staff).map(({ role, name, email }) => (
                <li key={role}>
                    {role}: {renderEmailLink(email, name)}
                </li>
            ))}
        </ul>
    );
}

/**
 * Renders the public contact page for The Technique.
 *
 * @return {JSX.Element} The contact page content.
 */
function Contact() {
    return (
        <>
            <Navbar />
            <main className="content-page">
                <h1>
                    Contact <i>The Technique</i>
                </h1>

                <section className="content-stack space-y-1">
                    <p>
                        Contact {renderEmailLink(general.tips)} for all story
                        tips and inquiries.
                    </p>
                    <p>
                        To submit a letter to the editor contact{" "}
                        {niqueStaff.opinions.name}, our Opinions Editor, at{" "}
                        {renderEmailLink(niqueStaff.opinions.email)}.
                    </p>
                    <p>
                        If you are interested in contributing to{" "}
                        <i>The Technique</i> contact{" "}
                        {renderEmailLink(general.hello)} and join our Slack at{" "}
                        <a
                            href="https://gt-technique.slack.com"
                            rel="noopener noreferrer"
                            className="underline"
                        >
                            gt-technique.slack.com
                        </a>{" "}
                        by logging in with your Georgia Tech account and
                        searching "The Technique".
                    </p>
                    <p>
                        For advertising inquiries, contact{" "}
                        {renderEmailLink(general.ads)}.
                    </p>
                    <p>
                        For all other inquiries contact the appropriate staff
                        member below.
                    </p>
                </section>

                <h1>Staff Contacts</h1>
                {listStaff(niqueStaff)}

                <h1>Georgia Tech Administrative Staff</h1>
                {listStaff(gtStaff)}
            </main>
        </>
    );
}

export default Contact;
