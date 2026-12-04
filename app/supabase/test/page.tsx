"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";

//Works :)
export default function SupabaseTest() {
  const [result, setResult] = useState("Not tested yet");
  const [loading, setLoading] = useState(false);

  async function testConnection() {
    setLoading(true);
    setResult("Connecting...");

    const { error } = await supabase.from("boards").select("id").limit(1);

    if (error) {
      setResult(`Error: ${error.message}`);
    } else {
      setResult("Connected successfully!");
    }

    setLoading(false);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-xl font-semibold">Supabase Connection Test</h1>

      <button
        onClick={testConnection}
        disabled={loading}
        className="rounded-lg bg-green-600 px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? "Testing..." : "Test Connection"}
      </button>

      <p>{result}</p>
    </main>
  );
}
