import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { NextResponse } from "next/server";

const execFileAsync = promisify(execFile);

export async function GET() {
  try {
    const executable = path.join(
      process.cwd(),
      "rust-engine",
      "target",
      "debug",
      "rust-engine.exe",
    );

    const { stdout } = await execFileAsync(executable);

    return NextResponse.json({
      success: true,
      message: stdout.trim(),
    });
  } catch (error) {
    console.error("Rust execution failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not communicate with Rust.",
      },
      { status: 500 },
    );
  }
}
