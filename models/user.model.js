import mongoose, { Schema } from "mongoose";

const userSchema = new mongoose.Schema(
  {
    _id: Schema.Types.UUID,
    email: {
      type: String,
      required: [true, "Email is not valid"],
      trim: true,
      unique: true,
      lowercase: true,
      match: [
        /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/,
        "Please fill a valid email address",
      ],
      minLength: 2,
      maxLength: 255,
    },
    password: {
      type: String,
      required: [true, "password is required"],
      minLength: 6,
      maxLength: 1024,
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
