import { NextResponse, type NextRequest } from "next/server";

// There is no login. Each browser gets a random workspace ID in an httpOnly
// cookie, and every database query is filtered by it, so visitors never see
// each other's roles or resumes.
export const WORKSPACE_COOKIE = "fc_ws";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function proxy(request: NextRequest) {
  if (request.cookies.get(WORKSPACE_COOKIE)?.value) return NextResponse.next();

  const id = crypto.randomUUID();
  // Make the new cookie visible to this same request...
  request.cookies.set(WORKSPACE_COOKIE, id);
  const response = NextResponse.next({ request: { headers: request.headers } });
  // ...and store it in the browser for later requests.
  response.cookies.set({
    name: WORKSPACE_COOKIE,
    value: id,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR,
  });
  return response;
}

export const config = {
  // Skip static files and images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
