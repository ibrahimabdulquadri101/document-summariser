import express from "express";
import { PORT } from "./config/env.js";
import connectToDatabase from "./database/db.js";
import authRouter from "./router/auth.router.js";
import documentRouter  from "./router/document.router.js";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.post("/test", (req, res) => res.send("POST works!"));
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/document",documentRouter)
console.log("Routes initialized")

app.get("/", (req, res) => {
  res.send("Hello");
});
app.listen(PORT, async () => {
  console.log("App running");
  await connectToDatabase();
});

export default app;
