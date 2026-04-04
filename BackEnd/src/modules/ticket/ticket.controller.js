const ticketService = require("./ticket.service");
const Customer = require('../customer/customer.model')

// export const createNewTicket = async (req, res) => {
//     try {
//         const customerId = req.body.customerId;

//         if (!customerId) {
//             const customer = await Customer.create(req.body);
//             req.body.customerId = customer._id;
//         }

//         const ticket = await ticketService.createNewTicket(req.body);
//         res.json(ticket);
//     } catch (err) {
//         sendError(res, 400, err.message || 'Không thể tạo phiếu sửa chữa');
//     }
// };

exports.createNewTicket = async (req, res) => {
    try {
        const imageUrl = req.file ? req.file.path : null;

        if (!imageUrl) {
            return res.status(400).json({ message: 'Vui lòng cung cấp ảnh tình trạng máy' });
        }

        let customerId = req.body.customerId;

        if (!customerId || customerId === 'null') {
            const customer = await Customer.create({
                fullName: req.body.customerName,
                phone: req.body.customerPhone,
                email: req.body.customerEmail,
                address: req.body.customerAddress
            });
            customerId = customer._id;
        }

        const ticketData = {
            customerId: customerId,
            device: req.body.deviceId || req.body.device, // Tùy thuộc vào ID thiết bị từ frontend
            img: imageUrl,
            description: req.body.description || req.body.issue,
            status: 'Pending'
        };

        const ticket = await ticketService.createNewTicket(ticketData);
        res.status(201).json(ticket);
    } catch (err) {
        res.status(400).json({ message: err.message || 'Không thể tạo phiếu sửa chữa' });
    }
};

exports.getAllPendingTicket = async (req, res) => {
    try {
        const tickets = await ticketService.getAllTickets(['Pending']);
        res.json(tickets);
    } catch (err) {
        res.json({ message: err.message || 'Không tìm thấy !' })
    }
}