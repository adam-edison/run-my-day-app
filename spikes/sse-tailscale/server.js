import express from "express";

const port = 3000;
const app = express();

const page = `<!doctype html>
<meta name="viewport" content="width=device-width">
<h1>SSE spike</h1>
<ul id="log"></ul>
<script>
  const log = document.getElementById("log");
  const source = new EventSource("/events");
  source.onmessage = (event) => {
    const item = document.createElement("li");
    item.textContent = "server " + event.data + " | received " + new Date().toISOString();
    log.prepend(item);
  };
  source.onerror = () => {
    const item = document.createElement("li");
    item.textContent = "error, reconnecting";
    log.prepend(item);
  };
</script>`;

app.get("/", (request, response) => {
  response.type("html").send(page);
});

app.get("/events", (request, response) => {
  response.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  response.flushHeaders();
  const timer = setInterval(() => {
    response.write(`data: ${new Date().toISOString()}\n\n`);
  }, 2000);
  request.on("close", () => clearInterval(timer));
});

app.listen(port, "127.0.0.1", () => {
  console.log(`listening on http://127.0.0.1:${port}`);
});
