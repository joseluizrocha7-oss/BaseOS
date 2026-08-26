import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * ISTO NAO E AUTORIZACAO. E redirecionamento.
 *
 * O middleware roda ate em rota que o navegador so pre-carregou, entao a
 * checagem aqui e otimista: olha se existe cookie de sessao, sem consultar o
 * banco. Cookie presente nao prova sessao valida, nem papel, nem carteira.
 *
 * Quem decide o que pode ser lido e escrito e a `src/lib/dal.ts`, chamada na
 * primeira linha de cada Server Action e de cada Server Component. Server
 * Action e endpoint POST publico: bloquear a rota nao bloqueia a action.
 */
export function middleware(request: NextRequest) {
  const temCookie = getSessionCookie(request, { cookiePrefix: "crm-abr" });

  if (!temCookie) {
    const login = new URL("/login", request.url);
    login.searchParams.set("de", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  /**
   * Tudo protegido, menos o login, a rota do Better Auth, a entrada de lead
   * vinda da landing page (autenticada por chave propria) e os estaticos.
   */
  matcher: [
    "/((?!login|api/auth|api/lead|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
