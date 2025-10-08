"use client";
import ClientOnly from "../../../components/ClientOnly";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { v4 as uuidv4 } from "uuid";

const ChatRoom = ({ roomId }) => {
  const socket = useMemo(
    () => io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001"),
    []
  );

  const [isClient, setIsClient] = useState(false);
  const [userId, setUserId] = useState("");
  const [chat, setChat] = useState([]);
  const [message, setMessage] = useState("");
  const [roomUsers, setRoomUsers] = useState([]);
  const [videoId, setVideoId] = useState("");
  const [videoTitle, setVideoTitle] = useState("Unknown video");
  const [player, setPlayer] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [modal, setModal] = useState(false);

  const scrollRef = useRef();
  const notificationTone = useRef(null);

  useEffect(() => setIsClient(true), []);
  useEffect(() => setUserId(uuidv4()), []);

  useEffect(() => {
    if (!socket) return;

    socket.on("connect", () => console.log("Connected to server"));
    socket.on("receive-message", (data) => {
      setChat((prev) => [...prev, data]);
      notificationTone.current?.play().catch(() => {});
    });
    socket.on("room-users", setRoomUsers);
    socket.on("play-video", (id, title) => {
      if (!id) return;
      setVideoId(id);
      setVideoTitle(title);
      setIsPlaying(true);
      player?.loadVideoById(id);
      player?.playVideo();
    });
    socket.on("pause-video", () => {
      setIsPlaying(false);
      player?.pauseVideo();
    });
    socket.on("video-state", (state) => setIsPlaying(state));

    socket.emit("join-room", roomId);

    return () => {
      socket.off("connect");
      socket.off("receive-message");
      socket.off("room-users");
      socket.off("play-video");
      socket.off("pause-video");
      socket.off("video-state");
    };
  }, [socket, roomId, player]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chat]);

  useEffect(() => {
    if (!videoId || !isClient) return;

    const loadYT = () => {
      const newPlayer = new window.YT.Player("youtube-player", {
        height: "360",
        width: "640",
        videoId,
        playerVars: { autoplay: 0, controls: 1, modestbranding: 1 },
        events: {
          onReady: (event) => setPlayer(event.target),
          onStateChange: (event) => {
            if (event.data === window.YT.PlayerState.PLAYING) setIsPlaying(true);
            if (event.data === window.YT.PlayerState.PAUSED) setIsPlaying(false);
          },
        },
      });
    };

    if (typeof window.YT === "undefined") {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.onload = () => (window.onYouTubeIframeAPIReady = loadYT);
      document.body.appendChild(script);
    } else {
      loadYT();
    }
  }, [videoId, isClient]);

  const searchYouTube = async (query) => {
    const API_KEY = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
    if (!API_KEY) return console.error("YouTube API key missing");

    try {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&q=${query}&key=${API_KEY}`
      );
      const data = await res.json();
      setSearchResults(data.items || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePlayPause = () => {
    if (!player || !videoId) return;
    if (isPlaying) {
      player.pauseVideo();
      socket.emit("pause-video", roomId);
    } else {
      player.playVideo();
      socket.emit("play-video", roomId, videoId, videoTitle);
    }
    setIsPlaying(!isPlaying);
  };

  const handleVideoSelect = (video) => {
    if (!video?.id?.videoId) return;
    const id = video.id.videoId;
    const title = video.snippet.title;
    setVideoId(id);
    setVideoTitle(title);
    setIsPlaying(true);
    socket.emit("play-video", roomId, id, title);
    player?.loadVideoById(id);
    player?.playVideo();
    setModal(false);
  };

  const sendMessage = (type = "text", content = "") => {
    if (type === "text" && message.trim()) {
      socket.emit("send-message", { roomId, type, message, senderId: userId });
      setMessage("");
    } else if (type === "media" && content) {
      socket.emit("send-message", { roomId, type, content, senderId: userId });
    }
  };

  if (!isClient) {
    return (
      <div className="flex flex-col h-screen w-screen bg-black text-white py-2 relative overflow-hidden">
        <div className="text-center py-2 text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <ClientOnly>
      <div className="flex flex-col h-screen w-screen bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#334155] text-white relative overflow-hidden">
        <audio ref={notificationTone} src="/tone.mp3" preload="auto" />

        {/* Header */}
        <div className="flex justify-between items-center px-4 py-2 mx-4 my-2 bg-gradient-to-r from-[#1f2937]/70 via-[#334155]/70 to-[#1e40af]/70 rounded-xl shadow-md backdrop-blur-md text-sm">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-1 bg-[#1f2937]/50 rounded-full">{roomUsers.length} Users</span>
            <span className="px-2 py-1 bg-[#1f2937]/50 rounded-full">Code: {roomId}</span>
          </div>
          <div className="flex items-center space-x-2 text-sm">
            {videoId ? (
              <button
                onClick={handlePlayPause}
                className={`px-3 py-1 rounded-lg ${isPlaying ? "bg-[#1e40af]/70" : "bg-[#3b82f6]/50"}`}
              >
                {isPlaying ? "Pause" : "Play"}
              </button>
            ) : (
              <span className="px-3 py-1 bg-[#1e40af]/50 rounded-lg">No Music</span>
            )}
            <button
              onClick={() => setModal(true)}
              className="px-3 py-1 bg-[#2563eb]/50 rounded-lg hover:bg-[#3b82f6]/60 transition"
            >
              🎵 Search
            </button>
          </div>
        </div>

        {/* Centered Video Player */}
        <div className="flex justify-center mb-4">
          <div className="w-full max-w-3xl rounded-xl overflow-hidden shadow-lg" style={{ aspectRatio: "16/9" }} id="youtube-player"></div>
        </div>

        {/* Chat + Input */}
        <div className="flex flex-col max-w-screen-lg w-full mx-auto px-4" style={{ height: 'calc(100vh - 480px)' }}>
          <div
            ref={scrollRef}
            className="overflow-y-auto p-3 bg-black/20 rounded-2xl shadow-inner mb-2"
            style={{ maxHeight: 'calc(100% - 60px)' }}
          >
            {chat.map((msg, i) => (
              <div key={i} className={`flex ${msg.senderId === userId ? "justify-end" : "justify-start"} mb-2`}>
                <div
                  className={`py-2 px-4 rounded-2xl max-w-[70%] break-words ${
                    msg.senderId === userId
                      ? "bg-gradient-to-r from-yellow-400 via-green-400 to-teal-400 text-black"
                      : "bg-[#1f2937]/70 text-white"
                  }`}
                >
                  {msg.type === "text" ? msg.message : "Media message"}
                </div>
              </div>
            ))}
          </div>

          {/* Input */}
          <div className="flex gap-2 mt-2" style={{ height: '60px' }}>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 p-3 rounded-2xl bg-white/10 text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-400"
              onKeyDown={(e) => e.key === "Enter" && sendMessage("text")}
            />
            <button
              onClick={() => sendMessage("text")}
              className="px-6 py-3 bg-gradient-to-r from-yellow-400 via-green-400 to-teal-400 text-black rounded-2xl hover:scale-105 transition"
            >
              Send
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="w-full py-2 text-center text-sm text-white/70 bg-black/30 backdrop-blur-md fixed bottom-0">
          © 2025 Raj Kumar
        </div>

        {/* Modal */}
        {modal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-80 z-50">
            <div className="bg-gray-900 p-5 rounded-xl w-[90%] max-w-xl relative">
              <button
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-red-500 rounded-full text-white font-bold hover:bg-red-600 transition"
                onClick={() => setModal(false)}
              >
                ✕
              </button>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for your favourite song or videos here..."
                className="w-full p-3 rounded-xl mb-2 bg-white/10 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <button
                onClick={() => searchYouTube(searchQuery)}
                className="px-4 py-2 bg-blue-500 rounded-lg text-white mb-2"
              >
                Search
              </button>
              <div className="mt-4 max-h-64 overflow-y-auto">
                {searchResults.map((video) => (
                  <div key={video.id.videoId} className="flex justify-between items-center mb-2">
                    <span className="truncate max-w-[70%]">{video.snippet.title}</span>
                    <button onClick={() => handleVideoSelect(video)} className="px-2 py-1 bg-green-500 text-white rounded-lg">
                      Select
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </ClientOnly>
  );
};

export default ChatRoom;
