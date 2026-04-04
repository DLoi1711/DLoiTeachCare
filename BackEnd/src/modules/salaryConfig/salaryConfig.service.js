const SalaryConfig = require("./salaryConfig.model");

exports.updateSalaryConfig = async (userId, updateData) => {
    const updatedConfig = await SalaryConfig.findOneAndUpdate(
        { userId },
        { $set: updateData },
        { new: true, upsert: true }
    );
    return updatedConfig;
};

