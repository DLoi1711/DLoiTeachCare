const mongoose = require("mongoose");

const payslipSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    month: { type: String, required: true }, 

    totalWorkHours: { type: Number, default: 0 }, 
    totalTicketsCompleted: { type: Number, default: 0 },

    baseSalary: { type: Number, required: true },
    bonusAmount: { type: Number, default: 0 }, 
    penaltyAmount: { type: Number, default: 0 }, 

    netSalary: { type: Number, required: true },
}, { timestamps: true });

module.exports = mongoose.model("Payslip", payslipSchema);