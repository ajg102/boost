import type { Knex } from "knex";
import knex from "knex";
import knexConfig from "../knexfile";

class DatabaseSingleton {
  private static instance: Knex | null = null;
  private static isShuttingDown = false;

  /**
   * Get the singleton database instance
   * Creates a new connection if one doesn't exist
   */
  public static getInstance(): Knex {
    if (this.instance === null) {
      if (this.isShuttingDown) {
        throw new Error("Database is shutting down, cannot create new connections");
      }

      this.instance = knex(knexConfig);

      // Handle graceful shutdown
      this.setupGracefulShutdown();
    }

    return this.instance;
  }

  /**
   * Check if the database instance exists
   */
  public static hasInstance(): boolean {
    return this.instance !== null;
  }

  /**
   * Gracefully destroy the database connection
   * This should be called when the application is shutting down
   */
  public static async destroy(): Promise<void> {
    if (this.instance && !this.isShuttingDown) {
      this.isShuttingDown = true;
      try {
        await this.instance.destroy();
      } catch (error) {
        console.error("Error destroying database connection:", error);
      } finally {
        this.instance = null;
        this.isShuttingDown = false;
      }
    }
  }

  /**
   * Setup graceful shutdown handlers
   */
  private static setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      console.log(`Received ${signal}, shutting down database connection...`);
      await this.destroy();
      process.exit(0);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    // Handle uncaught exceptions and unhandled rejections
    process.on("uncaughtException", async (error) => {
      console.error("Uncaught Exception:", error);
      await this.destroy();
      process.exit(1);
    });

    process.on("unhandledRejection", async (reason, promise) => {
      console.error("Unhandled Rejection at:", promise, "reason:", reason);
      await this.destroy();
      process.exit(1);
    });
  }
}

// Export the singleton instance getter
const db = DatabaseSingleton.getInstance();

export default db;
export { DatabaseSingleton };
