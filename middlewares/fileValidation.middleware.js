export const validateDocumentType = (req, res, next) => {
  // Check if file exists
  if (!req.file) {
    return res.status(400).json({
      message: "No file uploaded",
    });
  }

  // Allowed MIME types
  const allowedMimeTypes = [
    "application/pdf",
    "application/msword", // .doc
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
  ];

  // Allowed file extensions
  const allowedExtensions = [".pdf", ".doc", ".docx"];

  // Maximum file size (10MB)
  const maxSize = 5 * 1024 * 1024; // 10MB in bytes

  // Get file extension
  const fileExtension = req.file.originalname
    .toLowerCase()
    .substring(req.file.originalname.lastIndexOf("."));

  // Validate MIME type
  if (!allowedMimeTypes.includes(req.file.mimetype)) {
    return res.status(400).json({
      message: "Invalid file type. Only PDF, DOC, and DOCX files are allowed.",
      receivedType: req.file.mimetype,
      allowedTypes: ["PDF", "DOC", "DOCX"],
    });
  }

  // Validate file extension
  if (!allowedExtensions.includes(fileExtension)) {
    return res.status(400).json({
      message: "Invalid file extension. Only .pdf, .doc, and .docx files are allowed.",
      receivedExtension: fileExtension,
      allowedExtensions: [".pdf", ".doc", ".docx"],
    });
  }

  // Validate file size
  if (req.file.size > maxSize) {
    return res.status(400).json({
      message: "File size exceeds the maximum limit of 10MB.",
      receivedSize: `${(req.file.size / (1024 * 1024)).toFixed(2)}MB`,
      maxSize: "10MB",
    });
  }

  // Log successful validation
  console.log(`Valid file uploaded: ${req.file.originalname} (${req.file.mimetype})`);

  // File is valid, proceed to next middleware
  next();
};