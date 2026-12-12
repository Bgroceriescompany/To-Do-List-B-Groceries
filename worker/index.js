function backendOrigin(value) {
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      !url.username && !url.password &&
      url.pathname === "/" && !url.search && !url.hash
    ) {
      return url;
    }
  } catch {
    // A missing or malformed binding is handled by the caller.
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!/^\/(api|socket\.io)(\/|$)/.test(url.pathname)) {
      return env.ASSETS.fetch(request);
    }

    const backend = backendOrigin(env.BACKEND_URL);
    if (!backend || backend.origin === url.origin) {
      return Response.json(
        { message: "Set BACKEND_URL to the HTTPS origin of your backend." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    backend.pathname = url.pathname;
    backend.search = url.search;
    const upstream = new Request(backend, request);
    upstream.headers.delete("Host");

    try {
      return await fetch(upstream, { redirect: "manual", cache: "no-store" });
    } catch {
      return Response.json(
        { message: "The backend is currently unreachable." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }
  },
};
