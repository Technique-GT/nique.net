import { env } from "@nique/shared/publicEnv";
import type { HTMLAttributes } from "react";
import { Button } from "@/components/ui/button";

type UserAuthFormProps = HTMLAttributes<HTMLFormElement>;

export function UserAuthForm({ className }: UserAuthFormProps) {
    return (
        <div className={`${className}`}>
            <Button asChild className="w-full">
                <a
                    href={`${env.VITE_API_URL}/auth/google?redirect=${encodeURIComponent(`${window.location.origin}/dash`)}`}
                    className="inline-flex w-full items-center justify-center gap-2"
                >
                    <img
                        src="/google-color.svg"
                        alt="Google login icon"
                        aria-hidden="true"
                    />
                    <span>Continue with Google</span>
                </a>
            </Button>
        </div>
    );
}
