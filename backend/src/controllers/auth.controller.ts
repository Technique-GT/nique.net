import crypto from "node:crypto";
import type { CookieOptions, Request, Response } from "express";

import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { env } from "#env";
import {
    type AuthRequest,
    getTokenFromRequest,
} from "../middleware/auth.middleware";
import RevokedToken from "../models/RevokedToken";
import User from "../models/User";
import { hashToken, safeErrorResponse } from "../utils/security";

const IS_PROD = env.NODE_ENV === "production";

/** Backend endpoint registered with Google to receive OAuth callbacks. */
const GOOGLE_REDIRECT_URI = `${env.API_URL}/auth/google/callback` as string;

/** Optional profile fields returned by Google's OpenID Connect UserInfo endpoint. */
type GoogleProfile = {
    sub?: string;
    email?: string;
    email_verified?: boolean;
};

/** Minimal user shape this controller relies on for authentication and token claims. */
type AuthUserShape = {
    _id: string;
    name: string;
    isAdmin: boolean;
    email?: string;
    googleSub?: string;
};

/** Session cookie options. */
const SESSION_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: true,
    sameSite: IS_PROD ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
} as CookieOptions;

/** Auth cookie options. */
const AUTH_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: true,
    sameSite: IS_PROD ? "none" : "lax",
    maxAge: 10 * 60 * 1000, // 10 minute
} as CookieOptions;

/** Cookie used to verify that the OAuth callback belongs to the login flow that was started. */
const AUTH_COOKIE_NAME = "oauth_state";

/**
 * Type-only view of the User model used by this controller.
 */
const AuthUser = User as unknown as mongoose.Model<AuthUserShape>;

/**
 * Builds Google's authorization URL and a random state value for the callback check.
 * @returns The authorization URL and state value that must be stored for callback validation.
 */
const buildGoogleAuthUrl = () => {
    const params = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID as string,
        redirect_uri: GOOGLE_REDIRECT_URI as string,
        response_type: "code",
        scope: "openid email profile",
        access_type: "offline",
        prompt: "consent",
    });

    const state = crypto.randomBytes(16).toString("hex");
    params.set("state", state);

    return {
        url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
        state,
    };
};

/**
 * Signs the user claims used by the application's authentication middleware.
 * @param user - User attributes to include in the token.
 * @returns A signed JWT that expires after seven days.
 */
const generateToken = (user: {
    _id: string;
    name: string;
    isAdmin: boolean;
}) => {
    return jwt.sign(
        { id: user._id, name: user.name, isAdmin: user.isAdmin },
        env.JWT_SIGNING_SECRET,
        {
            expiresIn: "7d",
        },
    );
};

/**
 * Exchanges Google's authorization code for its token response.
 * @param code - Authorization code received by the callback.
 * @returns The parsed JSON response from Google's token endpoint.
 * @throws When Google's token endpoint responds with a non-success status.
 */
const exchangeCodeForTokens = async (code: string) => {
    const body = new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID as string,
        client_secret: env.GOOGLE_CLIENT_SECRET as string,
        redirect_uri: GOOGLE_REDIRECT_URI as string,
        grant_type: "authorization_code",
    });

    const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Google token exchange failed: ${errorText}`);
    }

    return response.json();
};

/**
 * Retrieves the Google profile associated with an access token.
 * @param accessToken - Access token returned by Google's token endpoint.
 * @returns The parsed JSON response from Google's UserInfo endpoint.
 * @throws When Google's UserInfo endpoint responds with a non-success status.
 */
const fetchGoogleProfile = async (accessToken: string) => {
    const response = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        {
            headers: { Authorization: `Bearer ${accessToken}` },
        },
    );

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Google userinfo failed: ${errorText}`);
    }

    return response.json();
};

/**
 * Starts Google sign-in, or uses the configured development account in development mode.
 * Sets the relevant cookie and redirects the browser to Google or the dashboard.
 */
export const googleAuth = async (
    _req: Request,
    res: Response,
): Promise<void> => {
    try {
        if (env.NODE_ENV === "development") {
            const user = await AuthUser.findOne({
                name: "Technique WebDev",
            });

            if (!user) {
                res.status(404).json({
                    message: "Development login account not found",
                });
                return;
            }

            res.cookie(
                env.JWT_COOKIE_NAME,
                generateToken(user),
                SESSION_COOKIE_OPTIONS,
            );
            res.redirect(env.DASHBOARD_URL);
            return;
        }

        const { url, state } = buildGoogleAuthUrl();

        res.cookie(AUTH_COOKIE_NAME, state, AUTH_COOKIE_OPTIONS);
        res.redirect(url);
    } catch (error) {
        res.status(500).json(safeErrorResponse("Authentication failed", error));
    }
};

/**
 * Validates Google's OAuth callback, authorizes the matching user, and establishes a session.
 * On success it sets the JWT cookie and redirects to the dashboard; OAuth errors are redirected
 * there with an error query parameter.
 * @param req - OAuth callback request containing the provider response and state cookie.
 * @param res - Response used to set cookies, redirect, or report a callback failure.
 */
export const googleAuthCallback = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const code = req.query.code as string;
        const state = req.query.state as string;
        const storedState = req.cookies?.[AUTH_COOKIE_NAME] as
            | string
            | undefined;

        res.clearCookie(AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS);

        const appRedirect = `${env.DASHBOARD_URL}/dash`;

        if (req.query.error) {
            // Return to the dashboard with the provider's error for display.
            const separator = appRedirect.includes("?") ? "&" : "?";
            res.redirect(
                `${appRedirect}${separator}error=${encodeURIComponent(req.query.error as string)}`,
            );
            return;
        }

        if (!code || !state || !storedState || state !== storedState) {
            res.status(400).json({ message: "Invalid OAuth state" });
            return;
        }

        const tokenResponse = await exchangeCodeForTokens(code);
        const profile = (await fetchGoogleProfile(
            (tokenResponse as { access_token: string }).access_token,
        )) as GoogleProfile;
        const googleSub =
            typeof profile?.sub === "string" ? profile.sub.trim() : "";

        if (!googleSub) {
            res.status(403).json({ message: "Google profile missing sub" });
            return;
        }

        const email =
            typeof profile?.email === "string"
                ? profile.email.trim().toLowerCase()
                : "";
        const emailVerified = profile?.email_verified === true;

        let user = await AuthUser.findOne({ googleSub });

        if (!user && email && emailVerified) {
            user = await AuthUser.findOne({ email });
            if (user?.googleSub && user.googleSub !== googleSub) {
                res.status(403).json({
                    message: "Google account does not match this user",
                });
                return;
            }

            if (user && !user.googleSub) {
                user.googleSub = googleSub;
                await user.save();
            }
        }

        if (!user) {
            res.status(403).json({ message: "User not authorized" });
            return;
        }

        const token = generateToken(user);
        res.cookie(env.JWT_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
        res.redirect(appRedirect);
    } catch (error) {
        res.status(500).json(
            safeErrorResponse("Authentication callback failed", error),
        );
    }
};

/**
 * Clears the session cookie and records a presented token as revoked until its expiration.
 * @param req - Request containing the session token, if present.
 * @param res - Response used to clear the cookie and report the logout result.
 */
export const logout = async (req: Request, res: Response): Promise<void> => {
    const token = getTokenFromRequest(req);

    res.clearCookie(env.JWT_COOKIE_NAME, SESSION_COOKIE_OPTIONS);

    if (!token) {
        res.json({ success: true, message: "Logged out successfully" });
        return;
    }

    try {
        const decoded = jwt.decode(token) as {
            exp?: number;
            id?: string;
        } | null;
        const expiresAt = decoded?.exp ? new Date(decoded.exp * 1000) : null;

        if (!expiresAt) {
            res.json({ success: true, message: "Logged out successfully" });
            return;
        }

        const tokenHash = hashToken(token);
        await RevokedToken.updateOne(
            { tokenHash },
            {
                $setOnInsert: {
                    tokenHash,
                    userId: decoded?.id
                        ? new mongoose.Types.ObjectId(decoded.id)
                        : undefined,
                    expiresAt,
                },
            },
            { upsert: true },
        );

        res.json({ success: true, message: "Logged out successfully" });
    } catch (error) {
        res.status(500).json(safeErrorResponse("Logout failed", error));
    }
};

/**
 * Returns the authenticated user's record.
 * Responds with 401 when the request has no user ID or the user record no longer exists.
 * @param req - Authenticated request populated by the auth middleware.
 * @param res - Response used to return the user record or an error.
 */
export const getCurrentUser = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const userId =
            typeof req.user === "object" && req.user !== null
                ? req.user.id
                : undefined;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: "Not authenticated",
            });
            return;
        }

        const user = await AuthUser.findById(userId);
        if (!user) {
            res.status(401).json({ success: false, message: "User not found" });
            return;
        }

        res.json({ success: true, data: user });
    } catch (error) {
        res.status(500).json(safeErrorResponse("Error fetching user", error));
    }
};
