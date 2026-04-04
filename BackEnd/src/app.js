const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
// const repairTicketRoutes = require('./routes/repairTicket.routes');
const ticketRouter = require('./modules/ticket/ticket.routes')
const deviceRoutes = require('./routes/device.routes');
const partRoutes = require('./routes/part.routes');
const supplierRoutes = require('./routes/supplier.routes');
const kpiRoutes = require('./routes/kpi.routes');
const userSalaryRoutes = require('./routes/userSalary.routes')
const warrantyRoutes = require('./routes/warranty.routes')
const customerRouter = require('./modules/customer/customer.routes')
const payslipRouter = require('./modules/payslip/payslip.routes')
const salaryConfigRouter = require('./modules/salaryConfig/salaryConfig.routes')

const connectDB = require('./config/mongo')
require('dotenv').config();

const workScheduleRoutes = require('./routes/workSchedule.routes');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use(
  cors({
    origin: 'http://localhost:5173',
    credentials: true,
  }),
);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tickets', ticketRouter);
app.use('/api/devices', deviceRoutes);
app.use('/api/parts', partRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/kpi', kpiRoutes);
app.use('/api/schedules', workScheduleRoutes);
app.use('/api/salary', userSalaryRoutes);
app.use('/api/warranties', warrantyRoutes);
app.use('/api/customers', customerRouter)
app.use('/api/payslips', payslipRouter)
app.use('/api/salaryConfigs', salaryConfigRouter)



module.exports = app;
