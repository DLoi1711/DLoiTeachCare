const Device = require('../models/device.model');
const Customer = require('../modules/customer/customer.model');

exports.asynccreateDevice = async (data) => {
  const customer = await Customer.findById(data.customerId);
  if (!customer) throw new Error('CUSTOMER_NOT_FOUND');

  return Device.create({
    customer: data.customerId,
    deviceType: data.deviceType,
    brand: data.brand,
    model: data.model,
    serialNumber: data.serialNumber
  });
}

exports.getDevicesByCustomer = async (customerId) => {
  return Device.find({ customer: customerId }).populate('customer');
}

exports.getAllDevice = async () => {
  return Device.find()
}

exports.searchDevices = async (query) => {
  if (!query) return [];
  return Device.find({
    $or: [
      { model: { $regex: query, $options: 'i' } },
      { brand: { $regex: query, $options: 'i' } }
    ]
  }).limit(20);
}

