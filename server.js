const path = require("path");
const http = require("http");
const express = require("express");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

const authRoutes = require("./routes/auth");
const User = require("./models/User");
const GroupMessage = require("./models/GroupMessage");
const PrivateMessage = require("./models/PrivateMessage");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/lab_test1_chat_app";
const PORT = process.env.PORT || 3000;

const rooms = [
  "devops",
  "cloud computing",
  "covid19",
  "sports",
  "nodeJS"
];

mongoose
  .connect(MONGO_URI)
  .then(() => {
    // eslint-disable-next-line no-console
    console.log("MongoDB connected");
  })
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error("MongoDB connection error:", err);
  });

app.use(express.json());
app.use("/public", express.static(path.join(__dirname, "public")));

app.use("/api", authRoutes);

app.get("/", (req, res) => {
  res.redirect("/login");
});

app.get("/signup", (req, res) => {
  res.sendFile(path.join(__dirname, "view", "signup.html"));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "view", "login.html"));
});

app.get("/chat", (req, res) => {
  res.sendFile(path.join(__dirname, "view", "chat.html"));
});

app.get("/api/rooms", (req, res) => {
  res.json({ rooms });
});

app.get("/api/users", async (req, res) => {
  const users = await User.find({}, { username: 1, firstname: 1, lastname: 1 });
  res.json({ users });
});

app.get("/api/messages/group", async (req, res) => {
  const { room } = req.query;
  if (!room) {
    return res.status(400).json({ error: "room is required" });
  }
  const messages = await GroupMessage.find({ room }).sort({ createdAt: 1 });
  return res.json({ messages });
});

app.get("/api/messages/private", async (req, res) => {
  const { userA, userB } = req.query;
  if (!userA || !userB) {
    return res.status(400).json({ error: "userA and userB are required" });
  }
  const messages = await PrivateMessage.find({
    $or: [
      { from_user: userA, to_user: userB },
      { from_user: userB, to_user: userA }
    ]
  }).sort({ createdAt: 1 });
  return res.json({ messages });
});

const roomMembers = new Map();

const emitRoomMembers = (room) => {
  const members = Array.from(roomMembers.get(room) || []);
  io.to(`room:${room}`).emit("roomMembers", { room, members });
};

io.on("connection", (socket) => {
  socket.on("registerUser", ({ username }) => {
    if (username) {
      socket.join(`user:${username}`);
      socket.data.username = username;
    }
  });

  socket.on("joinRoom", ({ username, room }) => {
    if (!room) {
      return;
    }
    socket.join(`room:${room}`);
    socket.data.currentRoom = room;
    socket.data.username = username || socket.data.username;
    if (!roomMembers.has(room)) {
      roomMembers.set(room, new Set());
    }
    if (socket.data.username) {
      roomMembers.get(room).add(socket.data.username);
    }
    socket.to(`room:${room}`).emit("systemMessage", {
      message: `${username} joined ${room}`
    });
    socket.emit("systemMessage", {
      message: "Hello, welcome to this chat room."
    });
    emitRoomMembers(room);
  });

  socket.on("leaveRoom", ({ username, room }) => {
    if (!room) {
      return;
    }
    socket.leave(`room:${room}`);
    if (roomMembers.has(room)) {
      roomMembers.get(room).delete(username);
      if (roomMembers.get(room).size === 0) {
        roomMembers.delete(room);
      }
    }
    socket.to(`room:${room}`).emit("systemMessage", {
      message: `${username} left ${room}`
    });
    emitRoomMembers(room);
  });

  socket.on("typing", ({ username, room, isTyping }) => {
    if (!room) {
      return;
    }
    socket.to(`room:${room}`).emit("typing", { username, isTyping });
  });

  socket.on(
    "sendMessage",
    async ({ from_user, room, message, to_user }) => {
      if (!message || !from_user) {
        return;
      }
      const date_sent = new Date().toLocaleString();
      if (to_user) {
        const saved = await PrivateMessage.create({
          from_user,
          to_user,
          message,
          date_sent
        });
        io.to(`user:${from_user}`).emit("privateMessage", saved);
        io.to(`user:${to_user}`).emit("privateMessage", saved);
        return;
      }
      if (!room) {
        return;
      }
      const saved = await GroupMessage.create({
        from_user,
        room,
        message,
        date_sent
      });
      io.to(`room:${room}`).emit("groupMessage", saved);
    }
  );

  socket.on("disconnect", () => {
    const room = socket.data.currentRoom;
    const username = socket.data.username;
    if (room && username && roomMembers.has(room)) {
      roomMembers.get(room).delete(username);
      if (roomMembers.get(room).size === 0) {
        roomMembers.delete(room);
      }
      emitRoomMembers(room);
    }
  });
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running on http://localhost:${PORT}`);
});
