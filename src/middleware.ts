import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type SetAllCookies } from "@supabase/ssr";

import {
  STUDENT_SESSION_COOKIE,
  verifyStudentSession,
} from "@/infrastructure/auth/student-jwt";
import {
  clearStudentSessionCookie,
  validateStudentSessionAgainstDb,
} from "@/infrastructure/auth/validate-student-session-edge";
import { profileHasInstructorCapability } from "@/infrastructure/auth/instructor-capability";
import {
  buildContentSecurityPolicy,
  isDukoStudioPath,
  isFennecAcademyPath,
  isPrinterWorkshopPath,
  isWorkshopAppPath,
} from "@/shared/config/security-headers";
import { studentHasDukoStudioAccess } from "@/infrastructure/duko/student-has-duko-studio-access";
import {
  requestHasParentSession,
  requestParentHasPrinterWorkshopAccess,
} from "@/infrastructure/printer/parent-has-printer-workshop-access";
import { studentHasPrinterWorkshopAccess } from "@/infrastructure/printer/student-has-printer-workshop-access";
import { createCspNonce, CSP_NONCE_HEADER } from "@/shared/config/csp-nonce";
import {
  isInstructorAppPath,
  isInstructorCoursewarePath,
  resolvePostLoginPath,
} from "@/shared/utils/auth-redirect";
import { fetchMaintenanceSettingsEdge } from "@/infrastructure/settings/fetch-maintenance-settings-edge";
import { MAINTENANCE_LANDING_PATH } from "@/shared/constants/maintenance";
import { shouldRedirectToMaintenance } from "@/shared/utils/maintenance-access";

/**
 * Next.js applies the script nonce only when it can read a CSP request header.
 * Some production edges strip `Content-Security-Policy` before the renderer runs,
 * while `x-nonce` still reaches the layout. Keep a report-only copy so the
 * framework can still nonce its scripts if the enforcing header is removed.
 */
function withNonceRequestHeaders(request: NextRequest, nonce: string, csp: string): Headers {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(CSP_NONCE_HEADER, nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  requestHeaders.set("Content-Security-Policy-Report-Only", csp);
  return requestHeaders;
}

function finalizeResponse(
  request: NextRequest,
  response: NextResponse,
  nonce: string,
): NextResponse {
  const csp = buildContentSecurityPolicy(nonce, { pathname: request.nextUrl.pathname });

  if (response.status >= 300 && response.status < 400) {
    response.headers.set("Content-Security-Policy", csp);
    return response;
  }

  const requestHeaders = withNonceRequestHeaders(request, nonce, csp);

  const nextResponse = NextResponse.next({
    request: { headers: requestHeaders },
  });

  response.headers.forEach((value, key) => {
    nextResponse.headers.set(key, value);
  });
  response.cookies.getAll().forEach((cookie) => {
    nextResponse.cookies.set(cookie);
  });

  nextResponse.headers.set("Content-Security-Policy", csp);

  return nextResponse;
}

function redirect(request: NextRequest, url: URL | string, nonce: string): NextResponse {
  return finalizeResponse(request, NextResponse.redirect(url), nonce);
}

async function requestHasInstructorSession(request: NextRequest): Promise<boolean> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return false;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll() {
        /* read-only gate */
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return false;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_instructor")
    .eq("id", user.id)
    .maybeSingle();

  return profileHasInstructorCapability({
    role: profile?.role ?? "",
    is_instructor: profile?.is_instructor,
  });
}

function coursewareLoginRedirect(
  request: NextRequest,
  nonce: string,
  studentPath: string,
): NextResponse {
  const from = request.nextUrl.searchParams.get("from");
  const loginUrl = request.nextUrl.clone();
  if (from === "instructor") {
    loginUrl.pathname = "/instructor-login";
    loginUrl.searchParams.set("redirectTo", `${studentPath}?from=instructor`);
  } else if (from === "parent") {
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", `${studentPath}?from=parent`);
  } else {
    loginUrl.pathname = "/student-login";
    loginUrl.searchParams.set("redirectTo", `${studentPath}?from=student`);
  }
  const response = NextResponse.redirect(loginUrl);
  if (from !== "instructor" && from !== "parent") {
    clearStudentSessionCookie(response);
  }
  return finalizeResponse(request, response, nonce);
}

function isAuthProtectedPath(pathname: string): boolean {
  return (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/instructor") ||
    pathname.startsWith("/student-dashboard") ||
    isWorkshopAppPath(pathname) ||
    isDukoStudioPath(pathname) ||
    isPrinterWorkshopPath(pathname) ||
    isFennecAcademyPath(pathname) ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/instructor-login"
  );
}

async function handleAuthMiddleware(
  request: NextRequest,
  nonce: string,
): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname;

  // Workshop apps + Fennec academy: veli (Supabase) veya öğrenci (JWT)
  if (
    (isWorkshopAppPath(pathname) &&
      !isDukoStudioPath(pathname) &&
      !isPrinterWorkshopPath(pathname)) ||
    isFennecAcademyPath(pathname)
  ) {
    const token = request.cookies.get(STUDENT_SESSION_COOKIE)?.value;
    const studentPayload = token ? await verifyStudentSession(token) : null;
    const studentOk = studentPayload
      ? await validateStudentSessionAgainstDb(studentPayload)
      : false;
    if (studentOk) {
      return finalizeResponse(request, NextResponse.next(), nonce);
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseAnonKey) {
      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll() {
            /* read-only gate */
          },
        },
      });
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        return finalizeResponse(request, NextResponse.next(), nonce);
      }
    }

    const from = request.nextUrl.searchParams.get("from");
    const appPath = isFennecAcademyPath(pathname)
      ? pathname
      : pathname.startsWith("/sekil-dedektifi")
        ? "/sekil-dedektifi"
        : "/tasarim";
    const loginUrl = request.nextUrl.clone();
    if (from === "student") {
      loginUrl.pathname = "/student-login";
      loginUrl.searchParams.set("redirectTo", `${appPath}?from=student`);
    } else if (from === "instructor") {
      loginUrl.pathname = "/instructor-login";
      loginUrl.searchParams.set("redirectTo", `${appPath}?from=instructor`);
    } else {
      loginUrl.pathname = from === "student" ? "/student-login" : "/login";
      loginUrl.searchParams.set(
        "redirectTo",
        from ? `${appPath}?from=${from}` : appPath,
      );
    }
    return redirect(request, loginUrl, nonce);
  }

  if (isDukoStudioPath(pathname) || isPrinterWorkshopPath(pathname)) {
    if (await requestHasInstructorSession(request)) {
      return finalizeResponse(request, NextResponse.next(), nonce);
    }

    const studentPath = isDukoStudioPath(pathname)
      ? "/duko-studyo/index.html"
      : "/3d-yazici-atolyesi/index.html";

    if (isPrinterWorkshopPath(pathname) && (await requestParentHasPrinterWorkshopAccess(request))) {
      return finalizeResponse(request, NextResponse.next(), nonce);
    }

    const token = request.cookies.get(STUDENT_SESSION_COOKIE)?.value;
    const payload = token ? await verifyStudentSession(token) : null;
    const valid = payload ? await validateStudentSessionAgainstDb(payload) : false;

    if (!valid || !payload) {
      if (
        isPrinterWorkshopPath(pathname) &&
        request.nextUrl.searchParams.get("from") === "parent" &&
        (await requestHasParentSession(request))
      ) {
        return redirect(request, new URL("/dashboard/children", request.url), nonce);
      }
      return coursewareLoginRedirect(request, nonce, studentPath);
    }

    const allowed = isDukoStudioPath(pathname)
      ? await studentHasDukoStudioAccess(payload.sub)
      : await studentHasPrinterWorkshopAccess(payload.sub);
    if (!allowed) {
      return redirect(request, new URL("/student-dashboard", request.url), nonce);
    }

    return finalizeResponse(request, NextResponse.next(), nonce);
  }

  if (pathname.startsWith("/student-dashboard")) {
    const token = request.cookies.get(STUDENT_SESSION_COOKIE)?.value;
    const payload = token ? await verifyStudentSession(token) : null;
    const valid = payload ? await validateStudentSessionAgainstDb(payload) : false;

    if (!valid) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/student-login";
      loginUrl.searchParams.set("redirectTo", pathname);
      const response = NextResponse.redirect(loginUrl);
      clearStudentSessionCookie(response);
      return finalizeResponse(request, response, nonce);
    }

    return finalizeResponse(request, NextResponse.next(), nonce);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return finalizeResponse(request, NextResponse.next(), nonce);
  }

  const requestHeaders = withNonceRequestHeaders(
    request,
    nonce,
    buildContentSecurityPolicy(nonce, { pathname }),
  );

  let supabaseResponse = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Parameters<SetAllCookies>[0]) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          supabaseResponse = NextResponse.next({
            request: { headers: requestHeaders },
          });
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isInstructorAppPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/instructor-login";
    loginUrl.searchParams.set("redirectTo", pathname);
    return redirect(request, loginUrl, nonce);
  }

  if (!user && (pathname.startsWith("/dashboard") || pathname.startsWith("/admin"))) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", pathname);
    return redirect(request, loginUrl, nonce);
  }

  let profileRole: string | null = null;
  let profileIsInstructor = false;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_instructor")
      .eq("id", user.id)
      .single();
    profileRole = profile?.role ?? null;
    profileIsInstructor = profileHasInstructorCapability({
      role: profileRole ?? "",
      is_instructor: profile?.is_instructor,
    });
  }

  if (user && pathname.startsWith("/admin")) {
    if (profileRole !== "admin") {
      return redirect(request, new URL("/dashboard", request.url), nonce);
    }
  }

  if (user && isInstructorAppPath(pathname)) {
    if (!profileIsInstructor) {
      return redirect(request, new URL("/dashboard", request.url), nonce);
    }
  }

  if (user && pathname === "/instructor-login" && profileIsInstructor) {
    const redirectTo = request.nextUrl.searchParams.get("redirectTo");
    const safeRedirect =
      redirectTo && (isInstructorAppPath(redirectTo) || isInstructorCoursewarePath(redirectTo))
        ? redirectTo
        : "/instructor";
    return redirect(request, new URL(safeRedirect, request.url), nonce);
  }

  if (user && pathname === "/dashboard" && profileRole === "instructor") {
    return redirect(request, new URL("/instructor", request.url), nonce);
  }

  if (user && (pathname === "/login" || pathname === "/register")) {
    const defaultPath =
      profileRole === "admin"
        ? "/admin"
        : profileRole === "instructor"
          ? "/instructor"
          : profileIsInstructor && profileRole !== "parent" && profileRole !== "student"
            ? "/instructor"
            : "/dashboard";
    const safeRedirect = resolvePostLoginPath({
      requestedPath: request.nextUrl.searchParams.get("redirectTo"),
      isInstructor: profileIsInstructor,
      defaultRedirect: defaultPath,
      portal: "parent",
    });
    return redirect(request, new URL(safeRedirect, request.url), nonce);
  }

  supabaseResponse.headers.set(
    "Content-Security-Policy",
    buildContentSecurityPolicy(nonce, { pathname }),
  );
  return supabaseResponse;
}

async function requestIsAdmin(request: NextRequest): Promise<boolean> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return false;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll() {
        /* read-only gate */
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return false;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  return profile?.role === "admin";
}

async function maybeMaintenanceRedirect(
  request: NextRequest,
  nonce: string,
): Promise<NextResponse | null> {
  const pathname = request.nextUrl.pathname;
  if (!shouldRedirectToMaintenance(pathname)) {
    return null;
  }

  const settings = await fetchMaintenanceSettingsEdge();
  if (!settings.enabled) {
    return null;
  }

  if (await requestIsAdmin(request)) {
    return null;
  }

  const maintenanceUrl = request.nextUrl.clone();
  maintenanceUrl.pathname = MAINTENANCE_LANDING_PATH;
  maintenanceUrl.search = "";
  return finalizeResponse(
    request,
    NextResponse.redirect(maintenanceUrl, 307),
    nonce,
  );
}

export async function middleware(request: NextRequest) {
  const nonce = createCspNonce();

  const maintenanceRedirect = await maybeMaintenanceRedirect(request, nonce);
  if (maintenanceRedirect) {
    return maintenanceRedirect;
  }

  if (isAuthProtectedPath(request.nextUrl.pathname)) {
    return handleAuthMiddleware(request, nonce);
  }

  return finalizeResponse(request, NextResponse.next(), nonce);
}

export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static|_next/image|favicon.ico|pdfjs/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
    },
  ],
};
