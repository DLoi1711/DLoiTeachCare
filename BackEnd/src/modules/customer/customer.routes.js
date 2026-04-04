const router = require("express").Router();
const customerController = require('./customer.controller')

router.get('/', customerController.searchCustomerByPhoneNumber)

module.exports = router