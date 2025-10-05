require("dotenv").config();

const PORT = process.env.PORT || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";

const io = require("socket.io")(PORT, {
  cors: {
    origin: CORS_ORIGIN,
  },
});

// Keep room state: videoId, isPlaying, currentTime
let roomVideoState = {}; // { roomId: { videoId, isPlaying, currentTime } }
let roomMessages = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join-room", (roomId) => {
    socket.join(roomId);

    // Send current users
    io.to(roomId).emit("room-users", getUsersInRoom(roomId));

    // Send current video state to the new user
    if (roomVideoState[roomId]) {
      const { videoId, isPlaying, currentTime } = roomVideoState[roomId];
      socket.emit("play-video", videoId, "Unknown video", currentTime); // include timestamp
      socket.emit("video-state", isPlaying);
    }

    // Send previous messages
    if (roomMessages[roomId]) {
      socket.emit("receive-message", roomMessages[roomId]);
    }
  });

  socket.on("play-video", (roomId, videoId, videoTitle, currentTime = 0) => {
    if (!videoId) return;

    roomVideoState[roomId] = { videoId, isPlaying: true, currentTime };
    io.to(roomId).emit("play-video", videoId, videoTitle, currentTime);
    io.to(roomId).emit("video-state", true);
  });

  socket.on("pause-video", (roomId, currentTime = 0) => {
    if (!roomVideoState[roomId]) return;

    roomVideoState[roomId].isPlaying = false;
    roomVideoState[roomId].currentTime = currentTime;
    io.to(roomId).emit("pause-video", currentTime);
    io.to(roomId).emit("video-state", false);
  });

  socket.on("update-time", (roomId, currentTime) => {
    if (!roomVideoState[roomId]) return;
    roomVideoState[roomId].currentTime = currentTime;
  });

  socket.on("send-message", (data) => {
    const { roomId } = data;
    if (!roomMessages[roomId]) roomMessages[roomId] = [];
    roomMessages[roomId].push(data);
    io.to(roomId).emit("receive-message", data);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

function getUsersInRoom(roomId) {
  const clients = io.sockets.adapter.rooms.get(roomId);
  return clients ? Array.from(clients) : [];
}

console.log(`Socket.IO server running on port ${PORT}`);
