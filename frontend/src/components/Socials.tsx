import {
    FaFacebook,
    FaInstagram,
    FaLinkedin,
    FaYoutube,
} from "react-icons/fa6";

/** Social media links in display order. */
const socialLinks = [
    {
        name: "Instagram",
        href: "https://www.instagram.com/gt_nique",
        icon: FaInstagram,
    },
    {
        name: "Facebook",
        href: "https://www.facebook.com/thenique",
        icon: FaFacebook,
    },
    {
        name: "YouTube",
        href: "https://www.youtube.com/@gt_nique",
        icon: FaYoutube,
    },
    {
        name: "LinkedIn",
        href: "https://www.linkedin.com/company/technique-newspaper/",
        icon: FaLinkedin,
    },
];

type SocialsProps = {
    /** Styling for the social media links container. */
    className: string;

    /** Styling applied to each individual link. */
    linkClassName: string;
};

/**
 * Displays social media icons and links.
 * Allows different styling depending on where the component is used.
 */
export default function Socials({ className, linkClassName }: SocialsProps) {
    return (
        <p className={className}>
            {socialLinks.map(({ name, href, icon: Icon }) => (
                <a
                    key={name}
                    className={linkClassName}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Technique ${name}`}
                >
                    <Icon />
                </a>
            ))}
        </p>
    );
}
