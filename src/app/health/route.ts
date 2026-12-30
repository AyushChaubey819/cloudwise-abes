import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const rollNo = process.env.ROLL_NO?.trim() || "2500320100365";
  const rawCommit =
    process.env.GIT_COMMIT?.trim() ||
    process.env.VERCEL_GIT_COMMIT_SHA?.trim() ||
    process.env.COMMIT_REF?.trim() ||
    "local-dev";
  const commit = rawCommit.length > 7 && rawCommit !== "local-dev"
    ? rawCommit.slice(0, 7)
    : rawCommit;

  return NextResponse.json(
    {
      roll_no: rollNo,
      problem: 2,
      commit,
    },
    { status: 200 }
  );
}
