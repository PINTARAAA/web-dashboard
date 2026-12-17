export function getSafeRedirect(
  redirect: string | undefined,
  fallback = "/dashboard"
) {
  if (!redirect) {
    return fallback
  }

  if (
    !redirect.startsWith("/") ||
    redirect.startsWith("//") ||
    redirect.startsWith("/auth")
  ) {
    return fallback
  }

  return redirect
}
