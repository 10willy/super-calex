import { RequestHandler } from "express";
import DatabaseInitializer from "../lib/database-init";

// Reset the entire MySQL database and re-initialize with default data
export const resetAndInitialize: RequestHandler = async (req: any, res) => {
  try {
    const db = DatabaseInitializer.getInstance();

    console.log("🧹 Starting full system reset...");
    const resetOk = await db.reset();
    if (!resetOk) {
      return res.status(500).json({
        success: false,
        error: "Database reset failed",
      });
    }

    console.log("🌱 Re-initializing database with seed data...");
    const initOk = await db.initialize();
    if (!initOk) {
      return res.status(500).json({
        success: false,
        error: "Database initialization failed after reset",
      });
    }

    res.json({
      success: true,
      message: "System reset and initialization completed successfully",
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("❌ System reset error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to reset and initialize system",
      details: error.message,
    });
  }
};

// Initialize without reset (idempotent): creates defaults only if missing
export const initializeOnly: RequestHandler = async (_req, res) => {
  try {
    const db = DatabaseInitializer.getInstance();
    const ok = await db.initialize();

    if (!ok) {
      return res.status(500).json({
        success: false,
        error: "Database initialization failed",
      });
    }

    res.json({
      success: true,
      message: "Database initialized successfully",
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("❌ Initialization error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to initialize database",
      details: error.message,
    });
  }
};

export default { resetAndInitialize, initializeOnly };
