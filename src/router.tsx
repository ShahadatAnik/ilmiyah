import { createRouter } from "@tanstack/react-router"
import { DefaultErrorComponent } from "@/components/error-boundary"
import { NotFound } from "@/components/not-found"
import { PageSkeleton } from "@/components/skeletons"
import { DEFAULT_LOCALE, type Locale, localeOfPath, localizePath, stripLocale } from "@/lib/locale"
import { routeTree } from "./routeTree.gen"

/**
 * English pages are the same routes under /en: the prefix is stripped from the address before
 * routes are matched and put back on every link. The language is that of the first address the
 * router reads (one router per request on the server, per page load in the browser).
 */
function localeRewrite() {
  let locale: Locale | undefined
  return {
    input: ({ url }: { url: URL }) => {
      locale ??= localeOfPath(url.pathname)
      url.pathname = stripLocale(url.pathname)
      return url
    },
    output: ({ url }: { url: URL }) => {
      url.pathname = localizePath(url.pathname, locale ?? DEFAULT_LOCALE)
      return url
    },
  }
}

export function getRouter() {
  return createRouter({
    routeTree,
    rewrite: localeRewrite(),
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: DefaultErrorComponent,
    defaultNotFoundComponent: NotFound,
    // While the next page loads (its code, or a surah's or article's text), its skeleton: each
    // route sets its own pendingComponent (src/components/skeletons.tsx), this is the fallback.
    // Instant navigations never show it; once shown it stays long enough not to flicker.
    defaultPendingComponent: PageSkeleton,
    defaultPendingMs: 150,
    defaultPendingMinMs: 300,
    // Animate page changes with the View Transitions API (styles in styles.css). Hash links
    // (ayah permalinks) and search-param updates on the same page swap instantly. Browsers
    // without support, or users who prefer reduced motion, get an instant swap.
    defaultViewTransition: {
      types: ({ pathChanged }) => (pathChanged ? ["page"] : false),
    },
  })
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
