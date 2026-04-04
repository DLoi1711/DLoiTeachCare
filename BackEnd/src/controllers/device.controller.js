const service = require('../services/device.service');

exports.create = async (req, res) => {
  try {
    const device = await service.createDevice(req.body);
    res.json(device);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getByCustomer = async (req, res) => {
  const devices = await service.getDevicesByCustomer(req.params.customerId);
  res.json(devices);
};

exports.getAllDevice = async (rqe, res) => {
  try {
    const devices = await service.getAllDevice()
    res.json(devices);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

exports.search = async (req, res) => {
  try {
    const { q } = req.query;
    const devices = await service.searchDevices(q);
    res.json(devices);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};