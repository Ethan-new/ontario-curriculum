import { NextResponse, type NextRequest } from "next/server";
import { SITE_URL } from "@/lib/seo";

/**
 * One public address: www permanently redirects to the bare domain.
 * Not a next.config redirect because vinext drops the query from those, which would break /?sel= share links.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = new URL(request.url);
  return NextResponse.redirect(`${SITE_URL}${pathname}${search}`, 308);
}

export const config = {
  matcher: [{ source: "/:path*", has: [{ type: "host", value: "www.searchontariocurriculum.com" }] }],
};
