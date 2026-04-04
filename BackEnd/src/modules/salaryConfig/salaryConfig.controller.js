const salaryConfigService = require('./salaryConfig.service');

exports.updateConfig = async (req, res) => {
    try {
        const { userId } = req.params;
        const configData = req.body;
        await salaryConfigService.updateSalaryConfig(userId, configData);
        res.status(200).json({ message: "Cập nhật cấu hình thành công" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};