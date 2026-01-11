import { Router } from "express";
import {
  analyseDocumentById,
  deleteDocument,
  deleteMultipleDocuments,
  getAllDocuments,
  getDocumentById,
  uploadDocument,
} from "../controller/document.controller.js";
import authorise from "../middlewares/auth.middleware.js";
import { upload } from "../config/multer.js";
import { validateDocumentType } from "../middlewares/fileValidation.middleware.js";

const documentRouter = Router();

documentRouter.post(
  "/upload",
  authorise,
  upload.single("document"),
  validateDocumentType,
  uploadDocument
);

documentRouter.get("/all", authorise, getAllDocuments);

documentRouter.post("/:id/analyse", authorise, analyseDocumentById);
documentRouter.post("/delete-multiple", authorise, deleteMultipleDocuments);

documentRouter.get("/:id", authorise, getDocumentById);

documentRouter.delete("/:id", authorise, deleteDocument);

export default documentRouter;
