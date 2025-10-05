"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

export default function Page() {
  const router = useRouter();
  const [roomId, setRoomId] = useState("");

  const handleCreateRoom = () => {
    const newRoom = `room-${Math.random().toString(36).substring(7)}`;
    router.push(`/room/${newRoom}`);
  };

  const handleJoinRoom = () => {
    if (roomId.trim() !== "") router.push(`/room/${roomId}`);
  };

  return (
    <div className="flex flex-col justify-between min-h-screen w-full bg-gradient-to-br from-[#0d0d0d] via-[#1a1a1a] to-[#2c2c2c] p-6">

      {/* Main Content */}
      <div className="flex flex-col items-center justify-center flex-1">

        {/* Title */}
        <motion.h1
          className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-green-400 to-teal-400 text-center"
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
        >
          VibeSync
        </motion.h1>

        {/* Tagline */}
        <motion.p
          className="mt-4 text-center text-white/90 text-base sm:text-lg md:text-xl lg:text-2xl max-w-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          Chat, watch & listen to music together
        </motion.p>

        {/* Room Controls */}
        <motion.div
          className="flex flex-col sm:flex-row gap-4 mt-8 w-full max-w-3xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
        >
          <button
            onClick={handleCreateRoom}
            className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-yellow-400 via-green-400 to-teal-400 text-white text-lg font-semibold hover:scale-105 hover:brightness-110 transition-all"
          >
            Create Room
          </button>

          <div className="flex-1 flex flex-col sm:flex-row gap-2 w-full">
            <input
              type="text"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder="Enter room code"
              className="flex-1 px-4 py-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-yellow-400 placeholder-gray-400 w-full text-black"
            />
            <button
              onClick={handleJoinRoom}
              className="py-4 px-4 rounded-2xl bg-gradient-to-r from-yellow-400 via-green-400 to-teal-400 text-white text-lg font-semibold hover:scale-105 hover:brightness-110 transition-all w-full sm:w-auto"
            >
              Join
            </button>
          </div>
        </motion.div>
      </div>

      {/* Footer */}
      <footer className="w-full py-4 text-center text-white/70 text-sm sm:text-base">
        Made with ❤️ by <span className="font-semibold text-yellow-400">Raj Kumar</span>
      </footer>
    </div>
  );
}
