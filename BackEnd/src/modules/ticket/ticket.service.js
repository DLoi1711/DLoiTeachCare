const Ticket = require("./ticket.model");

exports.createNewTicket = async (data) => {
  return await Ticket.create(data);
};

exports.getAllTickets = async (statuses = []) => {
  const filter = statuses.length > 0 ? { status: { $in: statuses } } : {};
  return await Ticket.find(filter).populate('customerId').populate('deviceId');
};