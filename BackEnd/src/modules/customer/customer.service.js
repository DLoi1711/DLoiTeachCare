const Customer = require('./customer.model');

exports.searchCustomerByPhoneNumber = async (phone) => {
    const customers = await Customer.find({
        phone: { $regex: phone, $options: 'i' }
    }).limit(5);
    return customers;
}

