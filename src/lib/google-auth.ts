import type { Adapter, AdapterAccount, AdapterUser } from "next-auth/adapters";
import type { Profile } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { getAppConfig } from "@/lib/config";
import { prisma } from "@/lib/prisma";

export function googleProvider() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) return [];

    return [GoogleProvider({
        clientId,
        clientSecret,
        profile(profile) {
            return { id: profile.sub, googleSubject: profile.sub, email: profile.email, name: profile.name };
        },
    })];
}

export async function allowGoogleSignIn(subject: string, profile?: Profile & { email_verified?: boolean }) {
    if (!subject || !profile?.email || profile.email_verified !== true) return false;

    const linked = await prisma.account.findUnique({
        where: { provider_providerAccountId: { provider: "google", providerAccountId: subject } },
        select: { user: { select: { isActive: true } } },
    });
    if (linked) return linked.user.isActive;

    // Password sign-up does not verify mailbox ownership.
    const existing = await prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "User" WHERE lower(email) = ${profile.email.toLowerCase()} LIMIT 1
    `;
    if (existing.length) return "/login?error=OAuthAccountNotLinked";
    return getAppConfig().allowRegistration === true || "/login?error=GoogleRegistrationClosed";
}

export const authAdapter: Adapter = {
    ...PrismaAdapter(prisma),
    async createUser(profile: Omit<AdapterUser, "id"> & { googleSubject?: string }) {
        const { googleSubject } = profile;
        if (!googleSubject || getAppConfig().allowRegistration !== true) {
            throw new Error("Google registration is unavailable");
        }

        // Create the local user and provider identity in the same write.
        const user = await prisma.user.create({
            data: {
                email: profile.email,
                name: profile.name,
                password: "",
                accounts: { create: { provider: "google", type: "oauth", providerAccountId: googleSubject } },
            },
        });
        return { ...user, emailVerified: null };
    },
    async linkAccount({ provider, providerAccountId, userId }: AdapterAccount) {
        // Creation already linked the account. Check the binding without
        // granting an existing session another identity or saving OAuth tokens.
        const account = await prisma.account.findUnique({
            where: { provider_providerAccountId: { provider, providerAccountId } },
        });
        if (account?.userId !== userId) throw new Error("Google account is not linked");
    },
};
