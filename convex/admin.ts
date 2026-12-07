import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./helpers";

/**
 * Called only by the server-side login function (Vercel function / Vite dev
 * middleware) after it has verified ADMIN_PASSWORD. The bridge secret keeps
 * this mutation from being used directly to mint admin sessions.
 */
export const createPasswordSession = mutation({
  args: { bridgeSecret: v.string() },
  handler: async (ctx, args) => {
    const expected = process.env.ADMIN_SESSION_SECRET;
    if (!expected || args.bridgeSecret !== expected) {
      throw new Error("Invalid admin login request");
    }

    const sessionToken = crypto.randomUUID();
    const now = Date.now();
    await ctx.db.insert("adminSessions", {
      session_token: sessionToken,
      email: "admin",
      created_at: now,
      expires_at: now + 7 * 24 * 60 * 60 * 1000,
    });

    return { sessionToken, email: "admin" };
  },
});

export const isAdmin = query({
  args: { session_token: v.string() },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("adminSessions")
      .withIndex("by_session_token", (q) => q.eq("session_token", args.session_token))
      .first();

    if (!session || session.expires_at < Date.now()) {
      return { isAdmin: false, email: null };
    }

    return { isAdmin: true, email: session.email };
  },
});

export const logout = mutation({
  args: { session_token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.session_token);

    const session = await ctx.db
      .query("adminSessions")
      .withIndex("by_session_token", (q) => q.eq("session_token", args.session_token))
      .first();

    if (session) {
      await ctx.db.delete(session._id);
    }
  },
});
