import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "#env";
import RevokedToken from "../models/RevokedToken";
import { hashToken } from "../utils/security";

export interface AuthRequest extends Request {
    user?: JwtPayload | string;
}

export const getTokenFromRequest = (req: Request): string | null => {
    const header = req.headers.authorization;
    if (typeof header === "string" && header.startsWith("Bearer ")) {
        return header.slice("Bearer ".length).trim();
    }
    const cookieToken = req.cookies?.[env.JWT_COOKIE_NAME];
    if (typeof cookieToken === "string" && cookieToken.trim()) {
        return cookieToken.trim();
    }
    return null;
};

export const authMiddleware = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
): Promise<void> => {
    const token = getTokenFromRequest(req);

    if (!token) {
        res.status(401).json({
            message: "No token provided, authorization denied",
        });
        return;
    }

    try {
        const decoded = jwt.verify(token, env.JWT_SIGNING_SECRET);
        req.user = decoded;
        const tokenHash = hashToken(token);
        const revoked = await RevokedToken.exists({ tokenHash });
        if (revoked) {
            res.status(401).json({ message: "Token has been revoked" });
            return;
        }
        next();
    } catch (_err) {
        res.status(401).json({ message: "Token is not valid" });
    }
};

export const protect = authMiddleware;
