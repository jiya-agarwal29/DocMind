import { NextResponse } from "next/server";

// Liveness probe for load balancers and Render. Deliberately public and
// dependency-free: no auth, no database, no external calls.
export const dynamic = "force-dynamic";

export function GET() {
    return NextResponse.json({ status: "ok" }, { status: 200 });
}
