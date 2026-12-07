import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"
import type { Plugin } from "vite"
import { handleAdminLogin } from "./scripts/admin-login-handler.mjs"

// Mirrors api/admin-login.js so the password pane works against `npm run dev`
// without needing `vercel dev`. Reads the same variable names from .env.
function adminLoginDevServer(): Plugin {
  return {
    name: "admin-login-dev-server",
    configureServer(server) {
      server.middlewares.use("/api/admin-login", (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405
          res.end(JSON.stringify({ error: "Method not allowed" }))
          return
        }

        let raw = ""
        req.on("data", (chunk) => { raw += chunk })
        req.on("end", async () => {
          let password: unknown
          try {
            password = JSON.parse(raw).password
          } catch {
            // Falls through to the handler's generic "incorrect password".
          }

          const env = loadEnv(server.config.mode, process.cwd(), "")
          const result = await handleAdminLogin({
            password,
            convexUrl: env.CONVEX_URL || env.VITE_CONVEX_URL,
            adminPassword: env.ADMIN_PASSWORD,
            bridgeSecret: env.ADMIN_SESSION_SECRET,
            ip: req.socket.remoteAddress || "unknown",
          })

          res.statusCode = result.status
          res.setHeader("Content-Type", "application/json")
          res.end(JSON.stringify(result.body))
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Absolute, not './': with a relative base, `./assets/index-abc.js` on a deep
  // link like `/book/:id` resolves to `/book/assets/index-abc.js` and 404s. The
  // SPA rewrite in vercel.json returns index.html there, which then fails to load
  // as a module — so a shared book link or a hard refresh would show a blank page.
  base: '/',
  plugins: [react(), adminLoginDevServer()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // three.js (via ParticleScene/Book3D) is ~600kB of the ~919kB Home chunk.
        // Bundling it inline meant any Home code change re-downloaded all of it.
        // Named chunks keep three and framer-motion in stable, long-cached files.
        manualChunks: {
          three: ["three", "@react-three/fiber", "@react-three/drei"],
          motion: ["framer-motion"],
        },
      },
    },
  },
});
