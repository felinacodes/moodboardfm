"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import EmojiPicker, { Theme } from "emoji-picker-react";
import Image from "next/image";

type BoardItem = {
  id: number;
  type: "text" | "image" | "sticker";
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  font?: string;
  color?: string;
  fontSize?: number;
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

const initialItems: BoardItem[] = [
  {
    id: 1,
    type: "image",
    content:
      "https://thumbs.dreamstime.com/b/cozy-rainy-day-retreat-book-candle-warm-drink-indoor-scene-tea-rain-streaked-window-comfort-440575440.jpg",
    x: 390,
    y: 100,
    width: 190,
    height: 230,
    rotation: 3,
  },
  {
    id: 2,
    type: "sticker",
    content: "💗",
    x: 220,
    y: 260,
    width: 90,
    height: 90,
    rotation: 12,
  },
  {
    id: 3,
    type: "text",
    content: "I think there's a flaw in my code",
    x: 450,
    y: 390,
    width: 240,
    height: 60,
    rotation: -3,
    color: "#e3a5e1",
    font: "var(--font-pacifico)",
    fontSize: 24,
  },
  {
    id: 4,
    type: "text",
    content: "Ashtray girl",
    x: 100,
    y: 90,
    width: 220,
    height: 65,
    rotation: -5,
    color: "#2346d1",
    font: "var(--font-permanent-marker)",
    fontSize: 24,
  },
];

const THEME_STORAGE_KEY = "moodboard-theme";
const THEME_CHANGE_EVENT = "moodboard-theme-change";

function subscribeToTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_CHANGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
  };
}

function getThemeSnapshot() {
  return localStorage.getItem(THEME_STORAGE_KEY) === "dark";
}

function getServerThemeSnapshot() {
  return false;
}

export default function Dashboard() {
  const [items, setItems] = useState<BoardItem[]>(initialItems);
  const [selected, setSelected] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState<number | null>(null);
  const [nextId, setNextId] = useState(5);
  const [showFontMenu, setShowFontMenu] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [boardScale, setBoardScale] = useState(1);
  const isDarkMode = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  function toggleTheme() {
    localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? "light" : "dark");
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  const itemsRef = useRef(items);
  const historyRef = useRef<BoardItem[][]>([]);
  const workspaceRef = useRef<HTMLDivElement>(null);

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

  const deleteSelected = useCallback(() => {
    if (selected === null) return;

    saveHistory();

    const updated = itemsRef.current.filter((item) => item.id !== selected);

    itemsRef.current = updated;
    setItems(updated);

    setSelected(null);
    setIsEditing(null);
    setShowFontMenu(false);
    setShowStickerPicker(false);
  }, [selected]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;

      if (
        target.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
      ) {
        return;
      }

      // Undo: Ctrl + Z
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();

        const previous = historyRef.current.pop();

        if (!previous) return;

        itemsRef.current = previous;
        setItems(previous);

        setSelected((current) =>
          previous.some((item) => item.id === current) ? current : null,
        );

        setIsEditing(null);
        setShowFontMenu(false);
        setShowStickerPicker(false);

        return;
      }

      // Delete selected item
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selected !== null && isEditing === null) {
          e.preventDefault();
          deleteSelected();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selected, isEditing, deleteSelected]);

  function saveHistory() {
    historyRef.current.push(itemsRef.current);

    // Last 100 actions
    if (historyRef.current.length > 100) {
      historyRef.current.shift();
    }
  }

  function addItem(type: BoardItem["type"], content = "") {
    const item: BoardItem = {
      id: nextId,
      type,
      content: content || (type === "text" ? "Double click to edit" : "💘"),
      x: 100 + Math.random() * 250,
      y: 100 + Math.random() * 150,
      width: type === "image" ? 180 : 200,
      height: type === "image" ? 180 : 65,
      rotation: 0,
      color: "#18181b",
      fontSize: 24,
    };

    saveHistory();

    setItems((prev) => {
      const updated = [...prev, item];
      itemsRef.current = updated;
      return updated;
    });

    setSelected(item.id);
    setIsEditing(null);
    setShowFontMenu(false);
    setShowStickerPicker(false);
    setNextId((prev) => prev + 1);
  }

  function updateItem(
    id: number,
    updates: Partial<BoardItem>,
    recordHistory = true,
  ) {
    if (recordHistory) saveHistory();

    setItems((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, ...updates } : item,
      );

      itemsRef.current = updated;
      return updated;
    });
  }

  function handlePointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    item: BoardItem,
  ) {
    if ((e.target as HTMLElement).closest("button, input, label")) return;
    if (isEditing === item.id) return;

    e.preventDefault();
    e.stopPropagation();

    setSelected(item.id);
    setShowStickerPicker(false);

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

  return (
    <div
      className={`relative flex min-h-screen flex-col px-2 pb-2 pt-20 sm:px-4 sm:pb-4 sm:pt-20 ${isDarkMode ? "bg-zinc-950 text-zinc-100" : "bg-zinc-100 text-zinc-900"}`}
    >
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={
          isDarkMode ? "Switch to light theme" : "Switch to dark theme"
        }
        title={isDarkMode ? "Switch to light theme" : "Switch to dark theme"}
        className={`cursor-pointer fixed right-3 top-2 z-[5000] flex h-7 w-7 items-center justify-center rounded-full border shadow-sm transition-colors sm:right-5 sm:top-3 ${isDarkMode ? "border-zinc-700 bg-zinc-800 text-amber-300 hover:bg-zinc-700" : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"}`}
      >
        <span aria-hidden="true" className="text-sm leading-none">
          {isDarkMode ? "☀" : "☾"}
        </span>
      </button>
      {/* Toolbar */}
      <div
        className={`mx-auto mb-3 flex w-full max-w-6xl flex-wrap items-center justify-center gap-2 rounded-xl border p-2 shadow-sm sm:mb-4 sm:flex-nowrap sm:justify-start sm:p-3 ${isDarkMode ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-white"}`}
      >
        <span className="w-full text-center text-base font-semibold sm:w-auto sm:mr-auto sm:text-left sm:text-lg">
          Moodboard.fm
        </span>

        <button
          onClick={() => addItem("text")}
          className={`cursor-pointer rounded-lg px-3 py-2 text-xs sm:px-4 sm:text-sm ${isDarkMode ? "bg-zinc-800 hover:bg-zinc-700" : "bg-zinc-100 hover:bg-zinc-200"}`}
        >
          + Text
        </button>

        <button
          onClick={() => {
            const url = window.prompt("Enter image URL");
            if (url) addItem("image", url);
          }}
          className={`cursor-pointer rounded-lg px-3 py-2 text-xs sm:px-4 sm:text-sm ${isDarkMode ? "bg-zinc-800 hover:bg-zinc-700" : "bg-zinc-100 hover:bg-zinc-200"}`}
        >
          + Image
        </button>

        {/* Sticker picker */}
        <div className="relative">
          <button
            onClick={() => {
              setShowStickerPicker((prev) => !prev);
              setShowFontMenu(false);
            }}
            className={`cursor-pointer rounded-lg px-3 py-2 text-xs sm:px-4 sm:text-sm ${isDarkMode ? "bg-zinc-800 hover:bg-zinc-700" : "bg-zinc-100 hover:bg-zinc-200"}`}
          >
            + Sticker
          </button>

          {showStickerPicker && (
            <div className="fixed left-1/2 top-1/2 z-[3000] -translate-x-1/2 -translate-y-1/2 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:translate-x-0 sm:translate-y-0">
              <EmojiPicker
                onEmojiClick={(emojiData) => {
                  addItem("sticker", emojiData.emoji);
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

        <button
          onClick={deleteSelected}
          disabled={selected === null}
          className="cursor-pointer rounded-lg bg-red-100 px-3 py-2 text-xs text-red-600 hover:bg-red-200 disabled:opacity-30 sm:px-4 sm:text-sm"
        >
          Delete
        </button>
      </div>

      {/* Workspace */}
      <div
        ref={workspaceRef}
        className={`relative mx-auto w-full max-w-6xl flex-none overflow-hidden rounded-xl border shadow-sm ${isDarkMode ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-white"}`}
        style={{
          height: `${900 * boardScale}px`,
          backgroundImage: `radial-gradient(${isDarkMode ? "#52525b" : "#d4d4d8"} 1px, transparent 1px)`,
          backgroundSize: `${20 * boardScale}px ${20 * boardScale}px`,
        }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            setSelected(null);
            setIsEditing(null);
            setShowFontMenu(false);
            setShowStickerPicker(false);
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
              setSelected(null);
              setIsEditing(null);
              setShowFontMenu(false);
              setShowStickerPicker(false);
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
                              className={`absolute left-1/2 top-full z-[200] mt-2 w-48 -translate-x-1/2 rounded-lg border p-1 shadow-xl ${isDarkMode ? "border-zinc-700 bg-zinc-900" : "border-zinc-200 bg-white"}`}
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
                          className={`flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-xs ${isDarkMode ? "bg-zinc-800 text-white" : "bg-zinc-100 text-zinc-900"}`}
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
                          className={`flex items-center gap-1 rounded-full px-1 py-1 ${isDarkMode ? "bg-zinc-800 text-white" : "bg-zinc-100 text-zinc-900"}`}
                        >
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              changeFontSize(item, -2);
                            }}
                            disabled={(item.fontSize ?? 24) <= 10}
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold disabled:opacity-30 ${isDarkMode ? "hover:bg-zinc-700" : "hover:bg-zinc-200"}`}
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
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold disabled:opacity-30 ${isDarkMode ? "hover:bg-zinc-700" : "hover:bg-zinc-200"}`}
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
    </div>
  );
}
