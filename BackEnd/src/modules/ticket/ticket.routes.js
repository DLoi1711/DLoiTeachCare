const router = require("express").Router();
const ticketController = require('../ticket/ticket.controller')
const auth = require('../../middlewares/auth.middleware')
const upload = require('../../config/cloudinary')

router.post('/', auth, upload.single('img'), ticketController.createNewTicket)
router.get('/pending', auth, ticketController.getAllPendingTicket)

module.exports = router;