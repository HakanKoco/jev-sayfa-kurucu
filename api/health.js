// GET /api/health — hangi sağlayıcılar ayarlı (anahtarların kendisini asla döndürmez)
import { withApi } from "../lib/http.js";
import { hasJev, hasGemini } from "../lib/providers.js";

export default withApi(async () => ({ secici: hasJev() ? "jev" : hasGemini() ? "gemini" : null, yedek: hasJev() && hasGemini() }), {
  route: "health",
  method: "GET",
});
