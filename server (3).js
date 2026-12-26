const http = require("http");
const { Server } = require("socket.io");

const web = http.createServer((req, res) => res.end("FLIP RUN server is running"));
const io = new Server(web, { cors: { origin: "*" } });

io.on("connection", socket => {
  let room = null;
  socket.on("join", code => {
    if (room) { socket.leave(room); socket.to(room).emit("left", socket.id); }
    room = String(code).slice(0, 6);
    socket.join(room);
    socket.emit("joined", room);
  });
  socket.on("pos", d => {
    if (room && d && Array.isArray(d.p)) socket.to(room).volatile.emit("pos", { id: socket.id, p: d.p, y: d.y, c: d.c, n: String(d.n).slice(0, 12) });
  });
  socket.on("race", () => {
    if (!room) return;
    io.sockets.adapter.rooms.get(room).finished = false;
    io.to(room).emit("race");
  });
  socket.on("finish", () => {
    const r = room && io.sockets.adapter.rooms.get(room);
    if (r && !r.finished) { r.finished = true; io.to(room).emit("winner", socket.id); }
  });
  socket.on("disconnect", () => { if (room) socket.to(room).emit("left", socket.id); });
});

web.listen(process.env.PORT || 3000);
