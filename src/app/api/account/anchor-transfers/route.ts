import { NextResponse } from "next/server";
import { currentWalletIdentity } from "@/lib/auth-server";
import { validSameOrigin } from "@/lib/wallet-auth";
import { PRIVATE_HEADERS, forwardSigned, readJsonBody } from "@/lib/bff";
import { validAnchorList, validAnchorReport } from "@/lib/cash";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** The signed-in user's cash-in and cash-out records: the partner, its reference and a status. Never an amount or identity. */
const PATH = "/v1/account/anchor-transfers";
const common = { domain: "stealthbridge-anchor-transfers-v1", path: PATH, maxResponse: 64_000, validate: validAnchorList } as const;
const reply = (code: string, status: number) => NextResponse.json({ code }, { status, headers: PRIVATE_HEADERS });

export async function GET() {
  const identity = await currentWalletIdentity();
  if (!identity) return reply("UNAUTHENTICATED", 401);
  return forwardSigned({ ...common, account: identity.address, method: "GET" });
}

export async function PUT(request: Request) {
  if (!validSameOrigin(request)) return reply("ORIGIN_REJECTED", 403);
  const identity = await currentWalletIdentity();
  if (!identity) return reply("UNAUTHENTICATED", 401);
  const body = await readJsonBody(request, 1024);
  if (!validAnchorReport(body)) return reply("INVALID_INPUT", 400);
  return forwardSigned({ ...common, account: identity.address, method: "PUT", body: JSON.stringify(body) });
}
