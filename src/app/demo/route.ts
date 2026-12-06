import { NextResponse, type NextRequest } from "next/server";
import { guestCookie } from "@/lib/config";

export function GET(request: NextRequest) {
  const response = new NextResponse(null, { status: 307, headers: { Location: "/", "Cache-Control": "no-store" } });
  response.cookies.set(guestCookie, "1", {
    httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/",
  });
  return response;
}
