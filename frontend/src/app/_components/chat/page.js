"use client";
import ClientOnly from "../../../components/ClientOnly";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { v4 as uuidv4 } from "uuid";

const ChatRoom = ({ roomId }) => {
  // Socket initialization
  const socket = useMemo(
    () => io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001"),
    []
  );

  // State management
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
  
  // Refs
  const scrollRef = useRef();
  const notificationTone = useRef(null);
  const prevChatLength = useRef(0);

  // Client-side rendering check
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Generate unique userId
  useEffect(() => {
    setUserId(uuidv4());
  }, []);

  // Socket.IO setup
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

  // Scroll chat to bottom
  useEffect(() => {
    if (chat.length > prevChatLength.current) {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
    prevChatLength.current = chat.length;
  }, [chat]);

  // YouTube Player setup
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

  // YouTube search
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

  // Play/Pause toggle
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

  // Select video from search results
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

  // Send chat message
  const sendMessage = (type = "text", content = "") => {
    if (type === "text" && message.trim()) {
      socket.emit("send-message", { roomId, type, message, senderId: userId });
      setMessage("");
    } else if (type === "media" && content) {
      socket.emit("send-message", { roomId, type, content, senderId: userId });
    }
  };

  // Loading state for server-side rendering
  if (!isClient) {
    return (
      <div className="flex flex-col h-screen w-screen bg-black text-white py-2 relative overflow-hidden" suppressHydrationWarning>
        <div className="text-center py-2 text-sm" suppressHydrationWarning>
          Loading...
        </div>
      </div>
    );
  }

  return (
    <ClientOnly>
    <div className="flex flex-col h-screen w-screen bg-black text-white py-2 relative overflow-hidden" suppressHydrationWarning>
      <audio ref={notificationTone} src="/tone.mp3" preload="auto" />
      <div className="text-center py-2 text-sm" suppressHydrationWarning>
        <p suppressHydrationWarning>{roomUsers.length} users</p>
        <p suppressHydrationWarning>Share code: {roomId}</p>
      </div>

      {/* Chat + Video UI */}
      <div className="max-w-screen-lg w-full mx-auto rounded-xl relative z-10 px-5" suppressHydrationWarning>
        <div className="flex w-full items-center justify-between py-2 px-5 bg-purple-600 rounded-xl" suppressHydrationWarning>
          <div className="flex items-center space-x-3" suppressHydrationWarning>
            {videoId ? (
              <div suppressHydrationWarning>
                <span suppressHydrationWarning>{videoTitle?.slice(0, 30)}</span>
                <button
                  onClick={handlePlayPause}
                  className={`px-4 py-2 ${
                    isPlaying ? "bg-purple-900" : "bg-purple-300"
                  } text-white rounded-lg`}
                  suppressHydrationWarning
                >
                  {isPlaying ? "Pause" : "Play"}
                </button>
              </div>
            ) : (
              <span suppressHydrationWarning>No music selected</span>
            )}
          </div>
          <button onClick={() => setModal(true)} suppressHydrationWarning>🎵 Search</button>
        </div>

        {/* YouTube Player */}
        <div
          id="youtube-player"
          className="mb-4 w-full"
          style={{ aspectRatio: "16/9" }}
          suppressHydrationWarning
        ></div>

        {/* Chat Messages */}
        <div
          className="h-[400px] overflow-y-scroll flex flex-col gap-4 py-4"
          ref={scrollRef}
          suppressHydrationWarning
        >
          {chat.map((msg, i) => (
            <div
              key={i}
              className={`flex ${
                msg.senderId === userId ? "justify-end" : "justify-start"
              }`}
              suppressHydrationWarning
            >
              <div
                className={`py-2 px-4 rounded-lg ${
                  msg.senderId === userId ? "bg-purple-400" : "bg-purple-600"
                }`}
                suppressHydrationWarning
              >
                {msg.type === "text" ? msg.message : "Media message"}
              </div>
            </div>
          ))}
        </div>

        {/* Input Box */}
        <div className="flex flex-row items-center space-x-2" suppressHydrationWarning>
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 p-2 rounded-lg bg-transparent border border-gray-300"
          />
          <button
            onClick={() => sendMessage("text")}
            className="px-4 py-2 bg-purple-500 rounded-lg"
            suppressHydrationWarning
          >
            Send
          </button>
        </div>
      </div>

      {/* Modal for YouTube Search */}
      {modal && (
        <div className="fixed top-0 left-0 w-full h-full flex items-center justify-center bg-black bg-opacity-80 z-50" suppressHydrationWarning>
          <div className="bg-gray-900 p-5 rounded-lg w-[90%] max-w-xl relative" suppressHydrationWarning>
            <button
              className="absolute top-4 right-4 text-white"
              onClick={() => setModal(false)}
              suppressHydrationWarning
            >
              Close
            </button>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for a song..."
              className="w-full p-2 rounded-lg mb-2"
            />
            <button
              onClick={() => searchYouTube(searchQuery)}
              className="px-4 py-2 bg-blue-500 rounded-lg text-white"
              suppressHydrationWarning
            >
              Search
            </button>
            <div className="mt-4 max-h-64 overflow-y-scroll" suppressHydrationWarning>
              {searchResults.map((video) => (
                <div key={video.id.videoId} className="flex justify-between mb-2" suppressHydrationWarning>
                  <div suppressHydrationWarning>{video.snippet.title}</div>
                  <button
                    onClick={() => handleVideoSelect(video)}
                    className="px-2 py-1 bg-green-500 text-white rounded-lg"
                    suppressHydrationWarning
                  >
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
