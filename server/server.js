const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const http = require('http');
const { Server } = require("socket.io");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*" }
});

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'ckcdigitalstore',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const query = (sql, params) => {
    return new Promise((resolve, reject) => {
        db.query(sql, params, (err, results) => {
            if (err) return reject(err);
            resolve(results);
        });
    });
};

db.getConnection((err, connection) => {
    if (err) console.error('Lỗi kết nối DB:', err);
    else {
        console.log('Đã kết nối DB thành công');
        connection.release();
    }
});

app.get('/api/revenue', async (req, res) => {
    try {
        const sql = `
            SELECT MONTH(OrderDate) as month, SUM(TotalAmount) as revenue 
            FROM orders 
            WHERE OrderStatus = 'Hoàn thành' 
            GROUP BY MONTH(OrderDate) 
            ORDER BY month ASC
        `;
        const results = await query(sql);
        const formattedData = results.map(item => ({
            name: `Tháng ${item.month}`,
            revenue: Number(item.revenue)
        }));
        res.json(formattedData);
    } catch (error) {
        res.status(500).json(error);
    }
});

app.get('/api/orders', async (req, res) => {
    try {
        const sql = `
            SELECT OrderID, ReceiverName, TotalAmount, OrderStatus, OrderDate 
            FROM orders 
            ORDER BY OrderDate DESC 
            LIMIT 10
        `;
        const results = await query(sql);
        res.json(results);
    } catch (error) {
        res.status(500).json(error);
    }
});

app.get('/api/summary', async (req, res) => {
    try {
        const sql = `
            SELECT 
                (SELECT COUNT(*) FROM orders) as totalOrders,
                (SELECT SUM(TotalAmount) FROM orders WHERE OrderStatus = 'Hoàn thành') as totalRevenue,
                (SELECT COUNT(*) FROM users) as totalUsers
        `;
        const results = await query(sql);
        res.json(results[0]);
    } catch (error) {
        res.status(500).json(error);
    }
});

app.post('/api/orders', async (req, res) => {
    try {
        const { UserID, ReceiverName, TotalAmount } = req.body;
        const sql = `
            INSERT INTO orders 
            (UserID, ReceiverName, TotalAmount, OrderDate, OrderStatus, AddressID, PaymentMethodID, ShippingMethodID) 
            VALUES (?, ?, ?, NOW(), 'Chờ xử lý', 1, 1, 1)
        `;
        const result = await query(sql, [UserID || 1, ReceiverName, TotalAmount]);
        
        const newOrder = {
            OrderID: result.insertId,
            ReceiverName,
            TotalAmount,
            OrderStatus: 'Chờ xử lý',
            OrderDate: new Date()
        };

        io.emit('new_order', newOrder);
        res.json({ message: "Tạo đơn thành công", order: newOrder });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const sql = "SELECT * FROM users WHERE Email = ? AND PasswordHash = ?";
        const results = await query(sql, [email, password]);

        if (results.length > 0) {
            const user = results[0];
            if (user.RoleID === 1) {
                res.json({ 
                    success: true, 
                    user: { id: user.UserID, name: user.FullName, role: 'admin' } 
                });
            } else {
                res.status(403).json({ success: false, message: "Không có quyền Admin" });
            }
        } else {
            res.status(401).json({ success: false, message: "Sai thông tin đăng nhập" });
        }
    } catch (error) {
        res.status(500).json(error);
    }
});

app.get('/api/orders/:id/details', async (req, res) => {
    try {
        const orderId = req.params.id;
        
        const sqlInfo = `
            SELECT 
                o.ReceiverName, 
                o.ShipAddress, 
                o.OrderDate, 
                o.OrderStatus, 
                o.TotalAmount,
                u.Phone as PhoneNumber, 
                u.Email,
                pm.MethodName as PaymentMethod
            FROM orders o
            LEFT JOIN users u ON o.UserID = u.UserID
            LEFT JOIN paymentmethods pm ON o.PaymentMethodID = pm.PaymentMethodID
            WHERE o.OrderID = ?
        `;
        const orderInfo = await query(sqlInfo, [orderId]);

        const sqlProducts = `
            SELECT 
                od.ProductID,
                p.ProductName,
                od.Quantity,
                od.UnitPrice,
                od.TotalPrice,
                COALESCE(p.ThumbnailURL, (SELECT ImageURL FROM productimages WHERE ProductID = p.ProductID LIMIT 1), 'https://via.placeholder.com/150') as Thumbnail
            FROM orderdetails od
            JOIN products p ON od.ProductID = p.ProductID
            WHERE od.OrderID = ?
        `;
        const products = await query(sqlProducts, [orderId]);

        res.json({ 
            success: true, 
            info: orderInfo[0],
            products: products
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

server.listen(PORT, () => {
    console.log(`Backend chạy tại http://localhost:${PORT}`);
});