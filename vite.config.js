import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));
const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1];
const base =
  process.env.GITHUB_ACTIONS === "true" && repositoryName
    ? `/${repositoryName}/`
    : "/";

export default defineConfig({
  base,
  build: {
    rollupOptions: {
      input: {
        main: resolve(rootDirectory, "index.html"),
        contact: resolve(rootDirectory, "contact.html"),
        admin: resolve(rootDirectory, "admin.html"),
        post: resolve(rootDirectory, "post.html"),
      },
    },
  },
});
