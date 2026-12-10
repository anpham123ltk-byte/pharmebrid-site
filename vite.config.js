import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));
const sourceDirectory = resolve(rootDirectory, "src");
const publicDirectory = resolve(rootDirectory, "public");
const isGitHubActions = process.env.GITHUB_ACTIONS === "true";
const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1];
if (isGitHubActions && !repositoryName) {
  throw new Error("GITHUB_REPOSITORY must be set when building for GitHub Pages.");
}
const base = isGitHubActions ? `/${repositoryName}/` : "/";

export default defineConfig({
  root: sourceDirectory,
  envDir: rootDirectory,
  publicDir: publicDirectory,
  base: "/pharmebrid-site/",
  build: {
    outDir: resolve(rootDirectory, "dist"),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(sourceDirectory, "index.html"),
        about: resolve(sourceDirectory, "gioi-thieu", "index.html"),
        articles: resolve(sourceDirectory, "bai-viet", "index.html"),
        products: resolve(sourceDirectory, "san-pham", "index.html"),
        contact: resolve(sourceDirectory, "contact.html"),
        contactPage: resolve(sourceDirectory, "lien-he", "index.html"),
        admin: resolve(sourceDirectory, "admin.html"),
        post: resolve(sourceDirectory, "post.html"),
        recruitment: resolve(sourceDirectory, "tuyen-dung", "index.html"),
      },
    },
  },
});
