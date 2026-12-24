import crypto from "node:crypto";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import {
    type AuthRequest,
    getTokenFromRequest,
} from "../middleware/auth.middleware";
import RevokedToken from "../models/RevokedToken";
import User from "../models/User";
import { env } from "../utils/env";
import { hashToken, safeErrorResponse } from "../utils/security";

// Type definitions for Google profile and authenticated user shape
type GoogleProfile = {
    sub?: string;
    email?: string;
    email_verified?: boolean;
};

type AuthUserShape = {
    _id: string;
    name: string;
    isAdmin: boolean;
    email?: string;
    googleSub?: string;
    socialLinks: unknown[];
};

// Environment variables
const isProd = env.NODE_ENV === "production";

// Cookie and authentication related constants
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const OAUTH_STATE_COOKIE = "oauth_state";
const OAUTH_REDIRECT_COOKIE = "oauth_redirect";

const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: (isProd ? "none" : "lax") as "none" | "lax",
    maxAge: COOKIE_MAX_AGE,
};

// Auth user model cast to include AuthUserShape
const AuthUser = User as unknown as mongoose.Model<AuthUserShape>;

const generateToken = (user: {
    _id: string;
    name: string;
    isAdmin: boolean;
}) => {
    return jwt.sign(
        { id: user._id, name: user.name, isAdmin: user.isAdmin },
        env.JWT_TOKEN,
        {
            expiresIn: "7d",
        },
    );
};

const getPrimaryClientUrl = () => {
    const raw = env.CLIENT_URLS || "";
    return raw
        .split(",")
        .map((value) => value.trim())
        .find(Boolean);
};

export const getCurrentUser = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        if (!req.user?.id) {
            res.status(401).json({
                success: false,
                message: "Not authenticated",
            });
            return;
        }

        const user = await AuthUser.findById(req.user.id).select("-password");
        if (!user) {
            res.status(401).json({ success: false, message: "User not found" });
            return;
        }

        res.json({ success: true, data: user });
    } catch (error) {
        res.status(500).json(safeErrorResponse("Error fetching user", error));
    }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
    const token = getTokenFromRequest(req);

    res.clearCookie("jwt", cookieOptions);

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

const buildGoogleAuthUrl = () => {
    const params = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID as string,
        redirect_uri: env.GOOGLE_REDIRECT_URI as string,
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

const exchangeCodeForTokens = async (code: string) => {
    const body = new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID as string,
        client_secret: env.GOOGLE_CLIENT_SECRET as string,
        redirect_uri: env.GOOGLE_REDIRECT_URI as string,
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

export const googleAuth = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const redirect =
            typeof req.query.redirect === "string" ? req.query.redirect : "";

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

            res.cookie("jwt", generateToken(user), cookieOptions);
            const appRedirect =
                redirect || getPrimaryClientUrl() || env.APP_BASE_URL || "/";
            res.redirect(appRedirect);
            return;
        }

        const { url, state } = buildGoogleAuthUrl();

        res.cookie(OAUTH_STATE_COOKIE, state, cookieOptions);
        if (redirect) {
            res.cookie(OAUTH_REDIRECT_COOKIE, redirect, cookieOptions);
        }

        res.redirect(url);
    } catch (error) {
        res.status(500).json(safeErrorResponse("Authentication failed", error));
    }
};

export const googleAuthCallback = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const code = typeof req.query.code === "string" ? req.query.code : "";
        const state =
            typeof req.query.state === "string" ? req.query.state : "";
        const error =
            typeof req.query.error === "string" ? req.query.error : "";
        const storedState = req.cookies?.[OAUTH_STATE_COOKIE] as
            | string
            | undefined;
        const redirect = req.cookies?.[OAUTH_REDIRECT_COOKIE] as
            | string
            | undefined;

        res.clearCookie(OAUTH_STATE_COOKIE, cookieOptions);
        res.clearCookie(OAUTH_REDIRECT_COOKIE, cookieOptions);

        if (error) {
            // User likely canceled the login or access was denied.
            // Redirect back to the frontend with the error.
            const appRedirect =
                redirect || getPrimaryClientUrl() || env.APP_BASE_URL || "/";
            const separator = appRedirect.includes("?") ? "&" : "?";
            // Append error param so frontend can show a toast/alert
            res.redirect(
                `${appRedirect}${separator}error=${encodeURIComponent(error)}`,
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
        res.cookie("jwt", token, cookieOptions);

        const appRedirect =
            redirect || getPrimaryClientUrl() || env.APP_BASE_URL || "/";
        res.redirect(appRedirect);
    } catch (error) {
        res.status(500).json(
            safeErrorResponse("Authentication callback failed", error),
        );
    }
};
