import { NextResponse, type NextRequest } from "next/server";
import { routes } from "@/lib/routes";
import { updateSession } from "@/lib/supabase/proxy";

/** Refreshes the Supabase session and sends signed-out visitors of app routes to login. */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { response, user } = await updateSession(request);
  if (!user) {
    const url = request.nextUrl.clone();
    const next = request.nextUrl.pathname + request.nextUrl.search;
    url.pathname = routes.login;
    url.search = "";
    url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/contracts/:path*", "/ads/:path*", "/settings/:path*", "/renewals/:path*"],
};
