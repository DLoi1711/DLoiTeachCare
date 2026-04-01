const ticketService = require("../services/ticket.service");
const Customer = require('../models/customer.model')

export const createNewTicket = async (req, res) => {
    const customer = Customer.findOne({})
};
