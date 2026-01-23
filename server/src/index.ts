import { config } from "dotenv";
import type { NextFunction, Request, Response } from "express";
import express from "express";
import cors from "cors";
import { vaultRoute } from "./routes/valutRoute";

const app = express();
config();

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(
  cors({
    credentials: true,
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
      "https://web.mvp5464.com",
      process.env.CLIENT_URL!,
    ],
  }),
);

const PORT = process.env.PORT;
const PREFIX_URL = process.env.PREFIX_URL || "";

app.use(`${PREFIX_URL}/api/v1`, vaultRoute);

app.use((err: any, req: Request, res: Response, next: NextFunction): any => {
  console.error(err.stack);
  res.status(500).send({ error: "Something went wrong!" });
});

app.listen(PORT, () => {
  console.log(`Server is listening on PORT ${PORT}`);
});

export default app;
