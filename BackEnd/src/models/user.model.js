const mongoose = require("mongoose");
const salaryConfig = require('../modules/salaryConfig/salaryConfig.model')

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    phone: String,
    email: { type: String, required: true, unique: true },
    passwordHash: {
      type: String,
      required: function () {
        return this.status === "ACTIVE";
      },
    },
    avatar: String,
    role: { type: String, required: true },
    faceDescriptor: {
      type: [Number],
      default: [],
    },

    status: {
      type: String,
      enum: ["INVITED", "ACTIVE", "BLOCKED", "REJECTED"],
      default: "INVITED",
    },

    invitationToken: String,
    invitationExpiresAt: Date,
    forgotPasswordOTP: String,
    forgotPasswordExpiresAt: Date,
  },
  { timestamps: true },
);

userSchema.post("save", async function (doc, next) {
  try {
    const existingConfig = await salaryConfig.findOne({ userId: doc._id });

    if (!existingConfig) {
      await SalaryConfig.create({
        userId: doc._id,
      });
      console.log(`Đã tự động tạo SalaryConfig cho user: ${doc.fullName}`);
    }
  } catch (error) {
    console.error("Lỗi khi tạo SalaryConfig tự động:", error);
  }
  next();
});

module.exports = mongoose.model("User", userSchema);
