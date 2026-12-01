import os from "os";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { errorHandler } from "./middlewares/error.middleware";
import { createAuthRouter } from "./routes/auth.routes";
import { createChivasRouter } from "./routes/chivas.routes";
import { createTravelsRouter } from "./routes/travels.routes";
import { createBookingsRouter } from "./routes/bookings.routes";
import { createUploadsRouter } from "./routes/uploads.routes";
import {
  authController,
  chivasController,
  travelsController,
  bookingsController,
  uploadsController,
  jwtService,
} from "./container";

const app = express();

// Confiar en el primer proxy inverso (AWS ALB) para headers X-Forwarded-* y rate-limit
app.set("trust proxy", 1);

const INSTANCE_ID = process.env.INSTANCE_NAME ?? os.hostname();

// ── Middlewares globales ───────────────────────────────────────────────────
app.use(helmet());

const rawCorsOrigins = process.env.CORS_ORIGINS ?? process.env.CORS_ORIGIN;
const configuredOrigins = rawCorsOrigins
  ?.split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: configuredOrigins?.length ? configuredOrigins : true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Rutas de estado y health check ────────────────────────────────────────
app.get("/", (_req, res) => {
  res.json({
    service: "chivas-rumberas-backend",
    status: "running",
    instance: INSTANCE_ID,
    timestamp: new Date().toISOString(),
  });
});

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "chivas-rumberas-backend",
    instance: INSTANCE_ID,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// ── Rutas ─────────────────────────────────────────────────────────────────
app.use("/auth", createAuthRouter(authController));
app.use("/chivas", createChivasRouter(chivasController, jwtService));
app.use("/travels", createTravelsRouter(travelsController));
app.use("/bookings", createBookingsRouter(bookingsController, jwtService));
app.use("/uploads", createUploadsRouter(uploadsController, jwtService));

// ── Manejo global de errores (siempre al final) ───────────────────────────
app.use(errorHandler);

export default app;
