"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { BoardItem } from "./Dashboard";

type MoodboardProps = {
  items: BoardItem[];
  selected: number | null;
  setSelected: (id: number | null) => void;
  isEditing: number | null;
  setIsEditing: (id: number | null) => void;
  updateItem: (
    id: number,
    updates: Partial<BoardItem>,
    recordHistory?: boolean,
  ) => void;
  saveHistory: () => void;
  isDarkMode: boolean;
};

const fonts = [
  { name: "Playfair Display", value: "var(--font-playfair)" },
  { name: "Cormorant Garamond", value: "var(--font-cormorant)" },
  { name: "Space Grotesk", value: "var(--font-space-grotesk)" },
  { name: "Bebas Neue", value: "var(--font-bebas)" },
  { name: "Pacifico", value: "var(--font-pacifico)" },
  { name: "DM Serif Display", value: "var(--font-dm-serif)" },
  { name: "Permanent Marker", value: "var(--font-permanent-marker)" },
  { name: "Lora", value: "var(--font-lora)" },
  { name: "Geist", value: "var(--font-geist)" },
  { name: "Geist Mono", value: "var(--font-geist-mono)" },
];

export default function Moodboard({
  items,
  selected,
  setSelected,
  isEditing,
  setIsEditing,
  updateItem,
  saveHistory,
  isDarkMode,
}: MoodboardProps) {
  const [boardScale, setBoardScale] = useState(1);
  const [showFontMenu, setShowFontMenu] = useState(false);

  const workspaceRef = useRef<HTMLDivElement>(null);

  // Responsive board scaling
  useEffect(() => {
    const workspace = workspaceRef.current;
    if (!workspace) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      setBoardScale(Math.min(1, width / 900));
    });

    observer.observe(workspace);

    return () => observer.disconnect();
  }, []);

  function handlePointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    item: BoardItem,
  ) {
    if ((e.target as HTMLElement).closest("button, input, label")) return;
    if (isEditing === item.id) return;

    e.preventDefault();
    e.stopPropagation();

    setSelected(item.id);
    setShowFontMenu(false);

    saveHistory();

    const startX = e.clientX;
    const startY = e.clientY;
    const originalX = item.x;
    const originalY = item.y;

    const onMove = (event: PointerEvent) => {
      updateItem(
        item.id,
        {
          x: originalX + (event.clientX - startX) / boardScale,
          y: originalY + (event.clientY - startY) / boardScale,
        },
        false,
      );
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function resizeItem(
    e: React.PointerEvent<HTMLButtonElement>,
    item: BoardItem,
  ) {
    e.preventDefault();
    e.stopPropagation();

    saveHistory();

    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = item.width;
    const startHeight = item.height;

    const onMove = (event: PointerEvent) => {
      updateItem(
        item.id,
        {
          width: Math.max(
            40,
            startWidth + (event.clientX - startX) / boardScale,
          ),
          height: Math.max(
            40,
            startHeight + (event.clientY - startY) / boardScale,
          ),
        },
        false,
      );
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function changeFontSize(item: BoardItem, amount: number) {
    const currentSize = item.fontSize ?? 24;
    const newSize = Math.min(72, Math.max(10, currentSize + amount));

    if (newSize === currentSize) return;

    const scale = newSize / currentSize;

    updateItem(item.id, {
      fontSize: newSize,
      height: Math.max(65, item.height * scale),
    });
  }

  function updateTextSize(id: number, element: HTMLDivElement) {
    const height = element.scrollHeight;

    updateItem(
      id,
      {
        height: Math.max(65, height),
      },
      false,
    );
  }

  function clearSelection() {
    setSelected(null);
    setIsEditing(null);
    setShowFontMenu(false);
  }

  return (
    <div
      ref={workspaceRef}
      className={`relative mx-auto w-full max-w-6xl flex-none overflow-hidden rounded-xl border shadow-sm ${
        isDarkMode ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-white"
      }`}
      style={{
        height: `${900 * boardScale}px`,
        backgroundImage: `radial-gradient(${
          isDarkMode ? "#52525b" : "#d4d4d8"
        } 1px, transparent 1px)`,
        backgroundSize: `${20 * boardScale}px ${20 * boardScale}px`,
      }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          clearSelection();
        }
      }}
    >
      {/* Fixed 900px canvas, visually scaled to fit */}
      <div
        className="absolute"
        style={{
          width: "900px",
          height: "900px",
          left: "50%",
          top: 0,
          transform: `translateX(-50%) scale(${boardScale})`,
          transformOrigin: "top center",
        }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            clearSelection();
          }
        }}
      >
        {items.map((item) => (
          <div
            key={item.id}
            onPointerDown={(e) => handlePointerDown(e, item)}
            className={`absolute flex select-none items-center justify-center ${
              selected === item.id
                ? "ring-2 ring-blue-500"
                : "hover:ring-1 hover:ring-zinc-300"
            }`}
            style={{
              left: item.x,
              top: item.y,
              width: item.width,
              height: item.height,
              transform: `rotate(${item.rotation}deg)`,
              zIndex:
                (item.type === "image"
                  ? 0
                  : item.type === "text"
                    ? 1000
                    : 2000) + item.id,
              cursor: isEditing === item.id ? "text" : "grab",
              touchAction: isEditing === item.id ? "auto" : "none",
            }}
          >
            {/* Image */}
            {item.type === "image" && (
              <Image
                src={item.content}
                alt="Moodboard image"
                fill
                unoptimized
                draggable={false}
                sizes="(max-width: 768px) 100vw, 190px"
                className="pointer-events-none object-cover"
              />
            )}

            {/* Sticker */}
            {item.type === "sticker" && (
              <div
                className="pointer-events-none flex h-full w-full items-center justify-center"
                style={{
                  fontSize: `${Math.min(item.width, item.height) * 0.75}px`,
                  lineHeight: 1,
                }}
              >
                {item.content}
              </div>
            )}

            {/* Text */}
            {item.type === "text" && (
              <div
                contentEditable={isEditing === item.id}
                suppressContentEditableWarning
                style={{
                  fontFamily: item.font || "inherit",
                  color: item.color || "#18181b",
                  fontSize: `${item.fontSize ?? 24}px`,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelected(item.id);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setSelected(item.id);
                  setIsEditing(item.id);
                }}
                onPointerDown={(e) => {
                  if (isEditing === item.id) {
                    e.stopPropagation();
                  }
                }}
                onInput={(e) => {
                  updateTextSize(item.id, e.currentTarget);
                }}
                onBlur={(e) => {
                  const element = e.currentTarget;

                  updateItem(item.id, {
                    content: element.innerText,
                    height: Math.max(65, element.scrollHeight),
                  });

                  setIsEditing(null);
                }}
                className={`min-h-[65px] w-full whitespace-pre-wrap break-words p-2 text-center font-bold outline-none ${
                  isEditing === item.id ? "cursor-text" : "cursor-grab"
                }`}
              >
                {item.content}
              </div>
            )}

            {/* Selected item controls */}
            {selected === item.id && (
              <>
                {/* Resize handle */}
                <button
                  onPointerDown={(e) => resizeItem(e, item)}
                  className="absolute -bottom-2 -right-2 h-4 w-4 cursor-se-resize rounded-full border-2 border-white bg-blue-500"
                  aria-label="Resize element"
                  style={{ touchAction: "none" }}
                />

                {/* Horizontal controls */}
                <div
                  className="absolute -top-10 left-1/2 z-[150] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {/* Rotation controls */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        updateItem(item.id, {
                          rotation: item.rotation + 15,
                        });
                      }}
                      className="rounded-full bg-blue-500 px-3 py-1 text-xs text-white hover:bg-blue-600"
                      aria-label="Rotate clockwise"
                      title="Rotate 15° clockwise"
                    >
                      ↻
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        updateItem(item.id, {
                          rotation: 0,
                        });
                      }}
                      disabled={item.rotation === 0}
                      className="rounded-full bg-zinc-500 px-3 py-1 text-xs text-white hover:bg-zinc-600 disabled:opacity-30"
                      aria-label="Reset rotation"
                      title="Reset rotation"
                    >
                      ↺
                    </button>
                  </div>

                  {item.type === "text" && (
                    <>
                      {/* Font selector */}
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowFontMenu((prev) => !prev);
                          }}
                          className="rounded-full bg-purple-500 px-3 py-1 text-xs text-white"
                        >
                          Aa▾
                        </button>

                        {showFontMenu && (
                          <div
                            className={`absolute left-1/2 top-full z-[200] mt-2 w-48 -translate-x-1/2 rounded-lg border p-1 shadow-xl ${
                              isDarkMode
                                ? "border-zinc-700 bg-zinc-900"
                                : "border-zinc-200 bg-white"
                            }`}
                          >
                            {fonts.map((font) => (
                              <button
                                key={font.value}
                                onClick={(e) => {
                                  e.stopPropagation();

                                  updateItem(item.id, {
                                    font: font.value,
                                  });

                                  setShowFontMenu(false);
                                }}
                                className={`block w-full rounded-md px-3 py-2 text-left text-sm ${
                                  isDarkMode
                                    ? "text-zinc-100 hover:bg-zinc-800"
                                    : "text-zinc-900 hover:bg-zinc-100"
                                } ${
                                  item.font === font.value
                                    ? isDarkMode
                                      ? "bg-purple-900"
                                      : "bg-purple-100"
                                    : ""
                                }`}
                                style={{ fontFamily: font.value }}
                              >
                                {font.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Text color picker */}
                      <label
                        className={`flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-xs ${
                          isDarkMode
                            ? "bg-zinc-800 text-white"
                            : "bg-zinc-100 text-zinc-900"
                        }`}
                        onPointerDown={(e) => e.stopPropagation()}
                      >
                        <input
                          type="color"
                          value={item.color || "#18181b"}
                          onChange={(e) =>
                            updateItem(item.id, {
                              color: e.target.value,
                            })
                          }
                          className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                          aria-label="Change text color"
                        />
                      </label>

                      {/* Text size controls */}
                      <div
                        className={`flex items-center gap-1 rounded-full px-1 py-1 ${
                          isDarkMode
                            ? "bg-zinc-800 text-white"
                            : "bg-zinc-100 text-zinc-900"
                        }`}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            changeFontSize(item, -2);
                          }}
                          disabled={(item.fontSize ?? 24) <= 10}
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold disabled:opacity-30 ${
                            isDarkMode
                              ? "hover:bg-zinc-700"
                              : "hover:bg-zinc-200"
                          }`}
                          aria-label="Decrease text size"
                        >
                          −
                        </button>

                        <span className="min-w-8 text-center text-xs tabular-nums">
                          {item.fontSize ?? 24}
                        </span>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            changeFontSize(item, 2);
                          }}
                          disabled={(item.fontSize ?? 24) >= 72}
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold disabled:opacity-30 ${
                            isDarkMode
                              ? "hover:bg-zinc-700"
                              : "hover:bg-zinc-200"
                          }`}
                          aria-label="Increase text size"
                        >
                          +
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
