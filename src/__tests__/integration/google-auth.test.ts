// @vitest-environment node
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import type { AdapterAccount, AdapterUser } from "next-auth/adapters";
import { allowGoogleSignIn, authAdapter } from "@/lib/google-auth";
import { prisma } from "@/lib/prisma";

const state = vi.hoisted(() => ({ directory: "", registrationOpen: true }));
vi.mock("@/lib/config", () => ({ getAppConfig: () => ({ allowRegistration: state.registrationOpen }) }));
vi.mock("@/lib/prisma", async () => {
    const { PrismaClient } = await import("@prisma/client");
    const { mkdtempSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    state.directory = mkdtempSync(join(tmpdir(), "wrong-notebook-google-auth-"));
    return { prisma: new PrismaClient({ datasources: { db: { url: `file:${state.directory}/test.db` } } }) };
});

const profile = { email: "new@gmail.com", name: "New user", email_verified: true };
const account = { provider: "google", providerAccountId: "google-subject" } as const;
const createUser = authAdapter.createUser! as (
    input: Omit<AdapterUser, "id"> & { googleSubject: string }
) => Promise<AdapterUser>;

beforeAll(() => {
    execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
        env: { ...process.env, DATABASE_URL: `file:${state.directory}/test.db` }, stdio: "pipe",
    });
}, 30000);

afterAll(async () => {
    await prisma.$disconnect();
    rmSync(state.directory, { recursive: true, force: true });
});

it("provisions and links a verified user, and admits the linked account when sign-ups close", async () => {
    expect(await allowGoogleSignIn(account.providerAccountId, profile)).toBe(true);
    const user = await createUser({ ...profile, emailVerified: null, googleSubject: account.providerAccountId });
    expect(user).toMatchObject({ role: "user", sessionVersion: 0 });
    expect(await authAdapter.getUserByAccount!(account)).toMatchObject({ id: user.id, password: "" });
    const link = authAdapter.linkAccount! as (input: AdapterAccount) => Promise<void>;
    await link({ ...account, type: "oauth", userId: user.id, access_token: "discarded" });
    await expect(link({ ...account, type: "oauth", userId: "other-user" })).rejects.toThrow("not linked");

    state.registrationOpen = false;
    try {
        expect(await allowGoogleSignIn(account.providerAccountId, profile)).toBe(true);
        expect(await allowGoogleSignIn("different-subject", { ...profile, email: "other@gmail.com" }))
            .toBe("/login?error=GoogleRegistrationClosed");
        await prisma.user.update({ where: { id: user.id }, data: { isActive: false } });
        expect(await allowGoogleSignIn(account.providerAccountId, profile)).toBe(false);
    } finally {
        state.registrationOpen = true;
    }
});

it("rejects unverified email and prevents an OAuth identity from taking over a password account", async () => {
    await prisma.user.create({ data: { email: "Existing@gmail.com", password: "hash", role: "admin" } });
    expect(await allowGoogleSignIn("other", { ...profile, email_verified: false })).toBe(false);
    expect(await allowGoogleSignIn("other", { ...profile, email: "existing@gmail.com" }))
        .toBe("/login?error=OAuthAccountNotLinked");
});
