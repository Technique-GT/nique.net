import { fc, test } from "@fast-check/vitest";
import type { Request, Response } from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "#env";
import { googleAuthCallback } from "../src/controllers/auth.controller";
import User from "../src/models/User";

vi.mock("../src/models/User", () => ({
    default: {
        findOne: vi.fn(),
    },
}));

function createRequest(
    query: Request["query"],
    cookies: Request["cookies"] = {},
): Request {
    return { query, cookies } as Request;
}

function createResponse() {
    const response = {
        clearCookie: vi.fn(),
        cookie: vi.fn(),
        json: vi.fn(),
        redirect: vi.fn(),
        status: vi.fn(),
    };
    response.status.mockReturnValue(response);
    return response;
}

describe("googleAuthCallback", () => {
    beforeEach(() => {
        vi.mocked(User.findOne).mockReset();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test.prop([fc.string({ minLength: 1 })])(
        "redirects provider errors to the dashboard with an encoded error",
        async (providerError) => {
            const response = createResponse();

            await googleAuthCallback(
                createRequest({ error: providerError }),
                response as unknown as Response,
            );

            expect(response.clearCookie).toHaveBeenCalledWith(
                "oauth_state",
                expect.objectContaining({ maxAge: 600_000 }),
            );
            expect(response.redirect).toHaveBeenCalledWith(
                `${env.DASHBOARD_URL}/dash?error=${encodeURIComponent(providerError)}`,
            );
        },
    );

    test.prop([fc.string()])(
        "rejects a callback whose state differs from the state cookie",
        async (state) => {
            const response = createResponse();

            await googleAuthCallback(
                createRequest(
                    { code: "authorization-code", state },
                    { oauth_state: `${state}!` },
                ),
                response as unknown as Response,
            );

            expect(response.status).toHaveBeenCalledWith(400);
            expect(response.json).toHaveBeenCalledWith({
                message: "Invalid OAuth state",
            });
        },
    );

    it("sets a session cookie and redirects an authorized user to the dashboard", async () => {
        const state = "matching-state";
        const user = {
            _id: "000000000000000000000001",
            name: "Test Editor",
            isAdmin: false,
            googleSub: "google-subject",
        };
        vi.mocked(User.findOne).mockResolvedValue(user as never);

        const fetchMock = vi
            .fn<typeof fetch>()
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ access_token: "google-token" })),
            )
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ sub: "google-subject" })),
            );
        vi.stubGlobal("fetch", fetchMock);

        const response = createResponse();

        await googleAuthCallback(
            createRequest(
                { code: "authorization-code", state },
                { oauth_state: state },
            ),
            response as unknown as Response,
        );

        expect(User.findOne).toHaveBeenCalledWith({
            googleSub: "google-subject",
        });
        expect(response.cookie).toHaveBeenCalledWith(
            env.JWT_COOKIE_NAME,
            expect.any(String),
            expect.objectContaining({ httpOnly: true }),
        );
        expect(response.redirect).toHaveBeenCalledWith(
            `${env.DASHBOARD_URL}/dash`,
        );
    });
});
