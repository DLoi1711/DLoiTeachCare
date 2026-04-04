const mongoose = require("mongoose");

const ticketSchema = mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
  deviceId: { type: mongoose.Schema.Types.ObjectId, ref: "Device" },
  img: { type: String, required: true },
  description: { type: String, required: true },
  status: {
    type: String,
    enum: [
      "Pending",
      "Diagnosing",
      "AwaitingQuote",
      "Aprroved",
      "Repairing",
      "AwatingPart",
      "Repaired",
      "Recived",
      "Completed",
    ],
    default: 'Pending'
  },
  createdDate: { type: Date, default: Date.now },
});

module.exports = mongoose.model("ticket", ticketSchema);
