import { createServer } from "node:http";

const expectedHeader = "Bearer spike-key-123";
const tasks = [
  { title: "Pack gym bag", status: "open" },
  { title: "Stretch hips", status: "open" },
];

const server = createServer((request, response) => {
  if (request.method !== "GET" || request.url !== "/tasks") {
    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "not found" }));
    return;
  }
  if (request.headers.authorization !== expectedHeader) {
    response.writeHead(401, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "invalid api key" }));
    return;
  }
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify(tasks));
});

server.listen(4599, "127.0.0.1", () => {
  console.log("stub listening on http://127.0.0.1:4599");
});
