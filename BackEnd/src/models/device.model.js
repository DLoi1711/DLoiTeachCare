const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  deviceType: String,
  brand: String,
  model: String,
  serialNumber: String
}, { timestamps: true });

module.exports = mongoose.model('Device', deviceSchema);
