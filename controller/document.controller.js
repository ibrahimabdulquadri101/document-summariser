import * as Minio from "minio";
import { MINIO_ACCESS_KEY, MINIO_SECRET_KEY } from "../config/env.js";
import crypto from "crypto";
import Document from "../models/document.model.js";
import PDFParser from "pdf2json";
import { getSummary } from "../config/model.js";

const minioClient = new Minio.Client({
  endPoint: "localhost",
  port: 9000,
  useSSL: false,
  accessKey: MINIO_ACCESS_KEY,
  secretKey: MINIO_SECRET_KEY,
});

function extractTextFromPDF(buffer) {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser();

    pdfParser.on("pdfParser_dataError", (errData) => {
      reject(errData.parserError);
    });

    pdfParser.on("pdfParser_dataReady", (pdfData) => {
      try {
        let text = "";
        pdfData.Pages.forEach((page) => {
          page.Texts.forEach((textItem) => {
            textItem.R.forEach((r) => {
              text += decodeURIComponent(r.T) + " ";
            });
          });
          text += "\n";
        });
        resolve(text.trim());
      } catch (error) {
        reject(error);
      }
    });

    pdfParser.parseBuffer(buffer);
  });
}

export const uploadDocument = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      message: "No file uploaded",
    });
  }

  const fileExtension = req.file.originalname
    .toLowerCase()
    .substring(req.file.originalname.lastIndexOf("."));

  const bucketName = "document-summarizer";
  const objectName =
    crypto.randomBytes(16).toString("hex") + "-" + req.file.originalname;
  const fileBuffer = req.file.buffer;
  const fileMimeType = req.file.mimetype;
  const fileSize = req.file.size;

  try {
    let extractedText = "";

    // Extract text based on file type
    if (fileExtension === ".pdf") {
      extractedText = await extractTextFromPDF(fileBuffer);
      console.log("Extracted PDF text length:", extractedText.length);
      console.log("First 200 characters:", extractedText.substring(0, 200));
    } else if (fileExtension === ".doc" || fileExtension === ".docx") {
      extractedText = "Text extraction for DOC/DOCX not yet implemented";
      console.log("DOC/DOCX file detected, text extraction pending");
    }

    // Upload to MinIO
    await minioClient.putObject(bucketName, objectName, fileBuffer, fileSize, {
      "Content-Type": fileMimeType,
    });

    console.log("File uploaded successfully:", objectName);

    // Save document metadata to database
    const newDocument = await Document.create({
      user: req.user._id,
      filename: req.file.originalname,
      file_type: fileExtension,
      file_size: req.file.size / (1024 * 1024),
      status: "uploaded",
      raw_text: extractedText,
      metadata: req.file.mimetype,
    });

    res.status(201).json({
      message: "success",
      data: { newDocument },
    });
  } catch (err) {
    console.error("Error uploading file:", err);
    res.status(500).json({
      message: "Failed to upload file",
      error: err.message,
    });
  }
};

export const analyseDocumentById = async (req, res, next) => {
  try {
    // Find document by ID (use findById, not find)
    const document = await Document.findById(req.params.id);

    // Check if document exists
    if (!document) {
      return res.status(404).json({
        message: "Document not found",
      });
    }

    // Check if raw text exists
    if (!document.raw_text) {
      return res.status(400).json({
        message: "No raw text found",
      });
    }

    // Generate summary (await the function)
    const summaryResult = await getSummary(
      document.raw_text,
      document.filename
    );

    // Check if summary generation failed
    if (!summaryResult.success) {
      return res.status(500).json({
        message: "Failed to generate summary",
        error: summaryResult.error,
      });
    }

    // Update document with summary
    await Document.findByIdAndUpdate(req.params.id, {
      summary: summaryResult.summary,
      status: "completed",
    });

    res.status(200).json({
      message: "success",
      summary: summaryResult.summary,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Error analyzing document",
      error: error.message,
    });
  }
};

export const getDocumentById = async (req, res, next) => {
  try {
    // Add await to findById
    const document = await Document.findById(req.params.id);

    // Check if document exists
    if (!document) {
      return res.status(404).json({
        message: "No document found",
      });
    }

    // Prepare response data
    const data = {
      user: document.user,
      filename: document.filename,
      file_type: document.file_type,
      file_size: document.file_size,
      status: document.status,
      raw_text: document.raw_text,
      summary: document.summary,
      document_type: document.document_type,
      metadata: document.metadata,
    };

    // Send success response
    res.status(200).json({
      message: "success",
      data,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Error fetching document",
      error: error.message,
    });
  }
};

export const getAllDocuments = async (req, res, next) => {
  try {
    // Find all documents for the authenticated user
    const documents = await Document.find({ user: req.user._id });

    // Check if any documents exist
    if (!documents || documents.length === 0) {
      return res.status(404).json({
        message: "No documents found",
        data: [],
      });
    }

    // Send success response
    res.status(200).json({
      message: "success",
      count: documents.length,
      data: documents,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Error fetching documents",
      error: error.message,
    });
  }
};

export const deleteDocument = async (req, res, next) => {
  try {
    // Find the document
    const document = await Document.findById(req.params.id);

    // Check if document exists
    if (!document) {
      return res.status(404).json({
        message: "Document not found",
      });
    }

    // Verify user owns this document (security check)
    if (document.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message:
          "Unauthorized: You don't have permission to delete this document",
      });
    }

    // Delete from MinIO if object name exists
    if (document.minio_object_name) {
      try {
        const bucketName = "document-summarizer";
        await minioClient.removeObject(bucketName, document.minio_object_name);
        console.log("File deleted from MinIO:", document.minio_object_name);
      } catch (minioError) {
        console.error("Error deleting from MinIO:", minioError);
        // Continue with database deletion even if MinIO deletion fails
      }
    }

    // Delete document from database
    await Document.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "Document deleted successfully",
      data: {
        deletedDocument: {
          id: document._id,
          filename: document.filename,
        },
      },
    });
  } catch (error) {
    console.error("Error deleting document:", error);
    res.status(500).json({
      message: "Error deleting document",
      error: error.message,
    });
  }
};

export const deleteMultipleDocuments = async (req, res, next) => {
  try {
    const { documentIds } = req.body; // Array of document IDs

    // Validate input
    if (
      !documentIds ||
      !Array.isArray(documentIds) ||
      documentIds.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide an array of document IDs",
      });
    }

    // Find all documents
    const documents = await Document.find({
      _id: { $in: documentIds },
      user: req.user._id, // Only user's own documents
    });

    // Check if any documents found
    if (documents.length === 0) {
      return res.status(404).json({
        message: "No documents found to delete",
      });
    }

    // Delete from MinIO
    const bucketName = "document-summarizer";
    for (const doc of documents) {
      if (doc.minio_object_name) {
        try {
          await minioClient.removeObject(bucketName, doc.minio_object_name);
        } catch (minioError) {
          console.error("Error deleting from MinIO:", minioError);
        }
      }
    }

    // Delete from database
    await Document.deleteMany({
      _id: { $in: documentIds },
      user: req.user._id,
    });

    res.status(200).json({
      message: "Documents deleted successfully",
      data: {
        deletedCount: documents.length,
        deletedDocuments: documents.map((doc) => ({
          id: doc._id,
          filename: doc.filename,
        })),
      },
    });
  } catch (error) {
    console.error("Error deleting documents:", error);
    res.status(500).json({
      message: "Error deleting documents",
      error: error.message,
    });
  }
};
