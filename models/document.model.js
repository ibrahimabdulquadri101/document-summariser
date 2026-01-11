import mongoose from "mongoose";

const { Schema } = mongoose;

const DocumentSchema = new Schema(
  {
    // Owner
    user: {
      type: Schema.Types.UUID,
      ref: "User",
      required: true,
    },

    // File info
    filename: {
      type: String,
      required: true,
    },

    file_type: {
      type: String,
      enum: [".pdf", ".doc", ".docx"],
      required: true,
    },

    file_size: {
      type: Number, // bytes
      required: true,
    },
    // Processing state
    status: {
      type: String,
      enum: ["uploaded", "processing", "completed", "failed"],
      default: "uploaded",
    },

    // Extracted content
    raw_text: {
      type: String,
      required: false,
    },

    // AI outputs
    summary: {
      type: String,
      required: false,
    },

    document_type: {
      type: String,
      enum: ["invoice", "cv", "report", "letter", "unknown"],
      default: "unknown",
    },

    metadata: {
      type: Schema.Types.Mixed, // dates, amounts, sender, etc.
      required: false,
    },
  },
  {
    timestamps: true,
  }
);
const Document = mongoose.model("Document", DocumentSchema);

export default Document;
