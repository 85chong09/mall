const express = require('express');
const router = express.Router();
const database = require('../database');

const getTodayRange = () => {
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
  const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
  return {
    start: startOfDay.toISOString(),
    end: endOfDay.toISOString()
  };
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return `${date.getMonth() + 1}/${date.getDate()}`;
};

router.get('/dashboard', async (req, res) => {
  try {
    const { start, end } = getTodayRange();

    const todayOrdersResult = await database.get(
      `SELECT COUNT(*) as count FROM orders WHERE created_at >= ? AND created_at <= ?`,
      [start, end]
    );

    const todaySalesResult = await database.get(
      `SELECT COALESCE(SUM(pay_amount), 0) as total FROM orders WHERE pay_status = 'paid' AND created_at >= ? AND created_at <= ?`,
      [start, end]
    );

    const pendingShipmentResult = await database.get(
      `SELECT COUNT(*) as count FROM orders WHERE order_status = 'paid' AND pay_status = 'paid'`
    );

    const shippedResult = await database.get(
      `SELECT COUNT(*) as count FROM orders WHERE order_status = 'shipped'`
    );

    res.json({
      success: true,
      data: {
        today_orders: todayOrdersResult.count,
        today_sales: todaySalesResult.total,
        pending_shipment: pendingShipmentResult.count,
        shipped: shippedResult.count
      }
    });
  } catch (error) {
    console.error('获取今日看板数据失败:', error);
    res.status(500).json({ success: false, message: '获取今日看板数据失败' });
  }
});

router.get('/sales-trend', async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const dayCount = parseInt(days);

    const dates = [];
    const now = new Date();
    for (let i = dayCount - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      dates.push({
        date: date.toISOString().split('T')[0],
        display: formatDate(date)
      });
    }

    const salesData = [];
    for (const d of dates) {
      const start = `${d.date} 00:00:00`;
      const end = `${d.date} 23:59:59`;
      
      const result = await database.get(
        `SELECT COALESCE(SUM(pay_amount), 0) as total FROM orders WHERE pay_status = 'paid' AND created_at >= ? AND created_at <= ?`,
        [start, end]
      );
      
      salesData.push({
        date: d.display,
        sales: result.total
      });
    }

    res.json({
      success: true,
      data: salesData
    });
  } catch (error) {
    console.error('获取销售趋势数据失败:', error);
    res.status(500).json({ success: false, message: '获取销售趋势数据失败' });
  }
});

router.get('/top-products', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const limitCount = parseInt(limit);

    const topProducts = await database.all(
      `SELECT 
        oi.product_id,
        oi.product_title,
        SUM(oi.quantity) as total_quantity,
        SUM(oi.subtotal) as total_sales
      FROM order_items oi
      LEFT JOIN orders o ON oi.order_id = o.id
      WHERE o.pay_status = 'paid'
      GROUP BY oi.product_id, oi.product_title
      ORDER BY total_quantity DESC
      LIMIT ?`,
      [limitCount]
    );

    res.json({
      success: true,
      data: topProducts
    });
  } catch (error) {
    console.error('获取热门商品数据失败:', error);
    res.status(500).json({ success: false, message: '获取热门商品数据失败' });
  }
});

router.get('/transaction', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    let start, end;
    if (start_date && end_date) {
      start = `${start_date} 00:00:00`;
      end = `${end_date} 23:59:59`;
    } else {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      start = firstDay.toISOString().split('T')[0] + ' 00:00:00';
      end = now.toISOString().split('T')[0] + ' 23:59:59';
    }

    const totalPaidResult = await database.get(
      `SELECT COALESCE(SUM(pay_amount), 0) as total FROM orders WHERE pay_status = 'paid' AND created_at >= ? AND created_at <= ?`,
      [start, end]
    );

    const totalRefundResult = await database.get(
      `SELECT COALESCE(SUM(amount), 0) as total FROM refunds WHERE status = 'approved' AND audit_time >= ? AND audit_time <= ?`,
      [start, end]
    );

    const orderCountResult = await database.get(
      `SELECT COUNT(*) as count FROM orders WHERE pay_status = 'paid' AND created_at >= ? AND created_at <= ?`,
      [start, end]
    );

    const refundCountResult = await database.get(
      `SELECT COUNT(*) as count FROM refunds WHERE status = 'approved' AND audit_time >= ? AND audit_time <= ?`,
      [start, end]
    );

    res.json({
      success: true,
      data: {
        total_paid: totalPaidResult.total,
        total_refund: totalRefundResult.total,
        order_count: orderCountResult.count,
        refund_count: refundCountResult.count,
        period_start: start.split(' ')[0],
        period_end: end.split(' ')[0]
      }
    });
  } catch (error) {
    console.error('获取交易分析数据失败:', error);
    res.status(500).json({ success: false, message: '获取交易分析数据失败' });
  }
});

module.exports = router;
