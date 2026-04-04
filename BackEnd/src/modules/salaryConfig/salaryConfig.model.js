const mongoose = require("mongoose");

const salaryConfigSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    baseSalary: { type: Number, required: true, default: 8000000 },
    
    requiredHours: { type: Number, default: 160 },
    penaltyAmount: { type: Number, default: 500000 },

    kpiTargetTickets: { type: Number, default: 30 },
    kpiBonusPercent: { type: Number, default: 10 },
});

module.exports = mongoose.model("SalaryConfig", salaryConfigSchema);