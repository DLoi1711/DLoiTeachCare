const Ticket = require("../models/ticket.model");

export const createNewTicket = async(data) => {
  return await Ticket.create(data);
};
