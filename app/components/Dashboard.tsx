"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import MoodBoard from "./MoodBoard";
import SelectionMenu from "./Selection";
import { useRouter } from "next/navigation";

export type BoardItem = {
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

const initialItems: BoardItem[] = [
  {
    id: 1,
    type: "image",
    content:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSJSSh1l-5hzF6_gBdO1Ke_cdKDB0l6DjSOSH_YHeMRCHkRm7Vl6hdeYG9N&s=10",
    x: 390,
    y: 100,
    width: 190,
    height: 230,
    rotation: 3,
  },
  {
    id: 2,
    type: "sticker",
    content: "☕",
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
    content: "ashtray girl",
    x: 100,
    y: 90,
    width: 220,
    height: 65,
    rotation: -5,
    color: "#b3c8d5",
    font: "var(--font-permanent-marker)",
    fontSize: 24,
  },
];

const THEME_STORAGE_KEY = "moodboard-theme";
const THEME_CHANGE_EVENT = "moodboard-theme-change";

type DashboardProps = {
  showInitialItems?: boolean;
};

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

export default function Dashboard({
  showInitialItems = false,
}: DashboardProps) {
  const [items, setItems] = useState<BoardItem[]>(() =>
    showInitialItems ? initialItems.map((item) => ({ ...item })) : [],
  );

  const [selected, setSelected] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState<number | null>(null);
  const [nextId, setNextId] = useState(showInitialItems ? 5 : 1);

  const router = useRouter();

  function createNewBoard() {
    const boardId = crypto.randomUUID();
    router.push(`/board/${boardId}`);
  }

  const isDarkMode = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  const itemsRef = useRef(items);
  const historyRef = useRef<BoardItem[][]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  function toggleTheme() {
    localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? "light" : "dark");

    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  function saveHistory() {
    historyRef.current.push(itemsRef.current.map((item) => ({ ...item })));

    if (historyRef.current.length > 100) {
      historyRef.current.shift();
    }
  }

  const updateItem = useCallback(
    (id: number, updates: Partial<BoardItem>, recordHistory = true) => {
      if (recordHistory) saveHistory();

      setItems((prev) => {
        const updated = prev.map((item) =>
          item.id === id ? { ...item, ...updates } : item,
        );

        itemsRef.current = updated;
        return updated;
      });
    },
    [],
  );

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
    setNextId((prev) => prev + 1);
  }

  const deleteSelected = useCallback(() => {
    if (selected === null) return;

    saveHistory();

    const updated = itemsRef.current.filter((item) => item.id !== selected);

    itemsRef.current = updated;
    setItems(updated);
    setSelected(null);
    setIsEditing(null);
  }, [selected]);

  // Keyboard shortcuts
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
        return;
      }

      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selected !== null &&
        isEditing === null
      ) {
        e.preventDefault();
        deleteSelected();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selected, isEditing, deleteSelected]);

  return (
    <div
      className={`relative flex min-h-screen flex-col px-2 pb-2 pt-20 sm:px-4 sm:pb-4 sm:pt-20 ${
        isDarkMode ? "bg-zinc-950 text-zinc-100" : "bg-zinc-100 text-zinc-900"
      }`}
    >
      {/* Theme toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={
          isDarkMode ? "Switch to light theme" : "Switch to dark theme"
        }
        title={isDarkMode ? "Switch to light theme" : "Switch to dark theme"}
        className={`fixed right-3 top-2 z-[5000] flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border shadow-sm transition-colors sm:right-5 sm:top-3 ${
          isDarkMode
            ? "border-zinc-700 bg-zinc-800 text-amber-300 hover:bg-zinc-700"
            : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
        }`}
      >
        <span aria-hidden="true" className="text-sm leading-none">
          {isDarkMode ? "☀" : "☾"}
        </span>
      </button>

      {/* New Board button */}
      <button
        type="button"
        onClick={createNewBoard}
        className={`fixed left-3 top-2 z-[5000] cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm transition-colors sm:left-5 sm:top-3 ${
          isDarkMode
            ? "border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
            : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
        }`}
      >
        + New Board
      </button>

      <SelectionMenu
        addItem={addItem}
        deleteSelected={deleteSelected}
        selected={selected}
        isDarkMode={isDarkMode}
      />

      <MoodBoard
        items={items}
        selected={selected}
        setSelected={setSelected}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        updateItem={updateItem}
        saveHistory={saveHistory}
        isDarkMode={isDarkMode}
      />
    </div>
  );
}
