const mongoose = require("mongoose");

const checkinSchema = mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: String, required: true }, // Định dạng YYYY-MM-DD để dễ query
  checkInTime: { type: Date, default: Date.now },
  checkOutTime: { type: Date },
  status: { type: String, enum: ["IN", "OUT"], default: "IN" },
  workHours: { type: Number, default: 0 }, // Số giờ làm việc tính được
});

module.exports = mongoose.model('checkin', checkinSchema);