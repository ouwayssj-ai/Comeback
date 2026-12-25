// Service binding only. No redirect, credentials, data store or public assets here.
export default {
  async fetch(request, env) {
    if (new URL(request.url).origin !== env.PUBLIC_ORIGIN) {
      return new Response('Adresse non reconnue.', { status: 404, headers: {'cache-control':'no-store'} })
    }
    return env.PRIVATE_APP.fetch(request)
  }
}
