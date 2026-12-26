/** Until the story replaces the home page, "Home" opens the story on the dev server only. Then: delete, use "/". */
export const homeHref = import.meta.env.DEV ? "/story/" : "/";
