const payslipService = require('./payslip.service')

exports.getPreview = async (req, res) => {
    try {
        const { month } = req.query;
        if (!month) return res.status(400).json({ message: "Vui lòng cung cấp tháng (YYYY-MM)" });

        const data = await payslipService.getPayslipPreview(month);
        res.status(200).json({ data });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.finalizeMonth = async (req, res) => {
    try {
        const { month, payslips } = req.body;
        const result = await payslipService.finalizePayslips(month, payslips);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};