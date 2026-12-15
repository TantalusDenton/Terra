const hostname = "terra.aivst.org";

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    if (incoming.hostname !== hostname) return new Response("Not found", { status: 404 });
    const target = new URL(env.TERRA_ORIGIN);
    target.pathname = incoming.pathname;
    target.search = incoming.search;
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.set("x-forwarded-host", hostname);
    headers.set("x-forwarded-proto", "https");
    const forwarded = new Request(target, request);
    return fetch(new Request(forwarded, { headers, redirect: "manual" }));
  }
};
