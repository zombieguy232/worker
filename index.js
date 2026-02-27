export default {
  async fetch(request) {
    const url = new URL(request.url);

    // If visiting homepage → show UI
    if (url.pathname === "/") {
      return new Response(getHomepage(), {
        headers: { "content-type": "text/html" }
      });
    }

    // Otherwise treat path as proxied site
    const targetUrl = url.pathname.slice(1) + url.search;

    if (!targetUrl.startsWith("http")) {
      return new Response("Invalid URL", { status: 400 });
    }

    const response = await fetch(targetUrl, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      redirect: "follow"
    });

    const contentType = response.headers.get("content-type") || "";

    // If not HTML, return directly
    if (!contentType.includes("text/html")) {
      return response;
    }

    // Rewrite links to stay inside proxy
    return new HTMLRewriter()
      .on("a", new AttributeRewriter("href", targetUrl))
      .on("img", new AttributeRewriter("src", targetUrl))
      .on("script", new AttributeRewriter("src", targetUrl))
      .on("link", new AttributeRewriter("href", targetUrl))
      .transform(response);
  }
};

class AttributeRewriter {
  constructor(attributeName, baseUrl) {
    this.attributeName = attributeName;
    this.baseUrl = baseUrl;
  }

  element(element) {
    const value = element.getAttribute(this.attributeName);
    if (!value) return;

    try {
      const absolute = new URL(value, this.baseUrl).href;
      element.setAttribute(this.attributeName, "/" + absolute);
    } catch (e) {}
  }
}

function getHomepage() {
  return `
  <!DOCTYPE html>
  <html>
  <head>
    <title>Fun Proxy</title>
    <style>
      body {
        font-family: Arial;
        background: #111;
        color: white;
        text-align: center;
        padding-top: 100px;
      }
      input {
        width: 400px;
        padding: 12px;
        font-size: 16px;
        border-radius: 6px;
        border: none;
      }
      button {
        padding: 12px 20px;
        font-size: 16px;
        border-radius: 6px;
        border: none;
        background: #4CAF50;
        color: white;
        cursor: pointer;
      }
      button:hover {
        background: #45a049;
      }
    </style>
  </head>
  <body>
    <h1>🔥 Fun Cloudflare Proxy</h1>
    <form onsubmit="go(event)">
      <input id="urlInput" placeholder="https://example.com" />
      <button type="submit">Go</button>
    </form>

    <script>
      function go(e) {
        e.preventDefault();
        let url = document.getElementById("urlInput").value.trim();

        if (!url.startsWith("http")) {
          url = "https://" + url;
        }

        window.location.href = "/" + url;
      }
    </script>
  </body>
  </html>
  `;
}