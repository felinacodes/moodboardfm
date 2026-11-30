"use client";

import { useState } from "react";
import EmojiPicker, { Theme } from "emoji-picker-react";
import type { BoardItem } from "./Dashboard";

type MoodboardFMProps = {
  addItem: (type: BoardItem["type"], content?: string) => void;
  deleteSelected: () => void;
  selected: number | null;
  isDarkMode: boolean;
};

export default function MoodboardFM({
  addItem,
  deleteSelected,
  selected,
  isDarkMode,
}: MoodboardFMProps) {
  const [showStickerPicker, setShowStickerPicker] = useState(false);

  return (
    <div
      className={`mx-auto mb-3 flex w-full max-w-6xl flex-wrap items-center justify-center gap-2 rounded-xl border p-2 shadow-sm sm:mb-4 sm:flex-nowrap sm:justify-start sm:p-3 ${
        isDarkMode ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-white"
      }`}
    >
      <span className="w-full text-center text-base font-semibold sm:mr-auto sm:w-auto sm:text-left sm:text-lg">
        Moodboard.fm
      </span>

      {/* Add text */}
      <button
        onClick={() => addItem("text")}
        className={`cursor-pointer rounded-lg px-3 py-2 text-xs sm:px-4 sm:text-sm ${
          isDarkMode
            ? "bg-zinc-800 hover:bg-zinc-700"
            : "bg-zinc-100 hover:bg-zinc-200"
        }`}
      >
        + Text
      </button>

      {/* Add image */}
      <button
        onClick={() => {
          const url = window.prompt("Enter image URL");

          if (url) addItem("image", url);
        }}
        className={`cursor-pointer rounded-lg px-3 py-2 text-xs sm:px-4 sm:text-sm ${
          isDarkMode
            ? "bg-zinc-800 hover:bg-zinc-700"
            : "bg-zinc-100 hover:bg-zinc-200"
        }`}
      >
        + Image
      </button>

      {/* Sticker picker */}
      <div className="relative">
        <button
          onClick={() => setShowStickerPicker((prev) => !prev)}
          className={`cursor-pointer rounded-lg px-3 py-2 text-xs sm:px-4 sm:text-sm ${
            isDarkMode
              ? "bg-zinc-800 hover:bg-zinc-700"
              : "bg-zinc-100 hover:bg-zinc-200"
          }`}
        >
          + Sticker
        </button>

        {showStickerPicker && (
          <div className="fixed left-1/2 top-1/2 z-[3000] -translate-x-1/2 -translate-y-1/2 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:translate-x-0 sm:translate-y-0">
            <EmojiPicker
              onEmojiClick={(emojiData) => {
                addItem("sticker", emojiData.emoji);
                setShowStickerPicker(false);
              }}
              theme={isDarkMode ? Theme.DARK : Theme.LIGHT}
              width={280}
              height={400}
              searchPlaceholder="Search emojis..."
              lazyLoadEmojis={true}
              skinTonesDisabled={true}
            />
          </div>
        )}
      </div>

      {/* Delete */}
      <button
        onClick={deleteSelected}
        disabled={selected === null}
        className="cursor-pointer rounded-lg bg-red-100 px-3 py-2 text-xs text-red-600 hover:bg-red-200 disabled:opacity-30 sm:px-4 sm:text-sm"
      >
        Delete
      </button>
    </div>
  );
}
