/**
 * Lightning CSS (Vite's minifier) keeps only the last of `backdrop-filter` and
 * `-webkit-backdrop-filter`, so a hand-written prefix drops the real property.
 * Strip it here; Autoprefixer and Lightning CSS add it back in the right order.
 */
const dropHandPrefix = {
  postcssPlugin: "drop-hand-written-backdrop-prefix",
  Once(root) {
    root.walkDecls("-webkit-backdrop-filter", (decl) => {
      if (decl.parent.some((node) => node.prop === "backdrop-filter")) decl.remove();
    });
  },
};

export default {
  plugins: [dropHandPrefix, (await import("tailwindcss")).default, (await import("autoprefixer")).default],
}
