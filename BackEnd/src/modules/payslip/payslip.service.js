const User = require('../../models/user.model')
const Checkin = require('../../models/checkin.model')
const Ticket = require('../ticket/ticket.model')
const SalaryConfig = require('../salaryConfig/salaryConfig.model')
const Payslip = require('./payslip.model')

exports.getPayslipPreview = async (month) => {
    const users = await User.find({ role: { $ne: "ADMIN" }, status: "ACTIVE" });
    const previews = [];

    for (let user of users) {
        let config = await SalaryConfig.findOne({ userId: user._id });
        if (!config) {
            config = await SalaryConfig.create({ userId: user._id, baseSalary: 8000000 });
        }

        const checkins = await Checkin.find({ userId: user._id, date: { $regex: `^${month}` } });
        
        let rawTotalHours = checkins.reduce((sum, record) => sum + (record.workHours || 0), 0);
        
        const totalWorkHours = parseFloat(rawTotalHours.toFixed(1));

        const startDate = new Date(`${month}-01T00:00:00.000Z`);
        const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0, 23, 59, 59, 999);

        const totalTicketsCompleted = await Ticket.countDocuments({
            userId: user._id,
            status: "Completed",
            createdDate: { $gte: startDate, $lte: endDate },
        });

        let calculatedPenalty = 0;
        let missingHours = 0;

        if (totalWorkHours < config.requiredHours) {
            // Tính số giờ thiếu dựa trên số giờ ĐÃ LÀM TRÒN, tránh sai số float của JS
            missingHours = parseFloat((config.requiredHours - totalWorkHours).toFixed(1));
            
            // 3. Tính tiền phạt và làm tròn thành số nguyên (VNĐ)
            calculatedPenalty = Math.round(missingHours * config.penaltyAmount);
        }

        let bonusAmount = totalTicketsCompleted >= config.kpiTargetTickets
            ? Math.round((config.baseSalary * config.kpiBonusPercent) / 100)
            : 0;

        // 4. Tính lương thực nhận (Đã là các số nguyên)
        const netSalary = Math.round(config.baseSalary + bonusAmount - calculatedPenalty);

        previews.push({
            userId: user._id,
            fullName: user.fullName,
            role: user.role,
            totalWorkHours, 
            missingHours,   
            totalTicketsCompleted,
            baseSalary: config.baseSalary,
            bonusAmount,
            penaltyAmount: calculatedPenalty,
            netSalary,
            config: {
                requiredHours: config.requiredHours,
                penaltyAmount: config.penaltyAmount,
                kpiTargetTickets: config.kpiTargetTickets,
                kpiBonusPercent: config.kpiBonusPercent,
            }
        });
    }
    return previews;
};

exports.finalizePayslips = async (month, payslipDataList) => {
    for (let data of payslipDataList) {
        await Payslip.findOneAndUpdate(
            { userId: data.userId, month },
            { ...data, month },
            { upsert: true, new: true }
        );
    }
    return { message: "Đã chốt lương thành công!" };
};