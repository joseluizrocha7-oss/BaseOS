import { NextResponse } from "next/server";

import { simularExpurgo } from "@/lib/expurgo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) return NextResponse.json({ erro: "CRON_SECRET nao configurado." }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "Nao autorizado." }, { status: 401 });
  }
  const resultado = await simularExpurgo({ limite: 100 });
  return NextResponse.json({ ok: true, ...resultado });
}
