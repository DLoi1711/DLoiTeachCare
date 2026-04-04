const customerService = require('./customer.service');
exports.searchCustomerByPhoneNumber = async (req, res) => {
    try {
        const { phone } = req.query;
        if (!phone) {
            return res.json([])
            console.log('nuh uh')
        };

        const customers = await customerService.searchCustomerByPhoneNumber(phone);
        res.json(customers);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
}
