const express = require('express');
const router = express.Router();
const database = require('../database');

const generateOrderNo = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  const second = String(now.getSeconds()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `ORD${year}${month}${day}${hour}${minute}${second}${random}`;
};

const generateRefundNo = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  const second = String(now.getSeconds()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `RF${year}${month}${day}${hour}${minute}${second}${random}`;
};

router.get('/', async (req, res) => {
  try {
    const { 
      order_no, 
      user_name, 
      user_phone, 
      pay_status, 
      order_status, 
      page = 1, 
      pageSize = 10 
    } = req.query;
    
    let sql = `SELECT * FROM orders WHERE 1=1`;
    let params = [];
    let countSql = `SELECT COUNT(*) as total FROM orders WHERE 1=1`;
    let countParams = [];

    if (order_no) {
      sql += ` AND order_no LIKE ?`;
      countSql += ` AND order_no LIKE ?`;
      const searchTerm = `%${order_no}%`;
      params.push(searchTerm);
      countParams.push(searchTerm);
    }

    if (user_name) {
      sql += ` AND (user_name LIKE ? OR receiver_name LIKE ?)`;
      countSql += ` AND (user_name LIKE ? OR receiver_name LIKE ?)`;
      const searchTerm = `%${user_name}%`;
      params.push(searchTerm, searchTerm);
      countParams.push(searchTerm, searchTerm);
    }

    if (user_phone) {
      sql += ` AND (user_phone LIKE ? OR receiver_phone LIKE ?)`;
      countSql += ` AND (user_phone LIKE ? OR receiver_phone LIKE ?)`;
      const searchTerm = `%${user_phone}%`;
      params.push(searchTerm, searchTerm);
      countParams.push(searchTerm, searchTerm);
    }

    if (pay_status) {
      sql += ` AND pay_status = ?`;
      countSql += ` AND pay_status = ?`;
      params.push(pay_status);
      countParams.push(pay_status);
    }

    if (order_status) {
      sql += ` AND order_status = ?`;
      countSql += ` AND order_status = ?`;
      params.push(order_status);
      countParams.push(order_status);
    }

    sql += ` ORDER BY created_at DESC`;

    const countResult = await database.get(countSql, countParams);
    const total = countResult.total;

    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);

    const orders = await database.all(sql, params);

    for (let order of orders) {
      const items = await database.all(
        `SELECT * FROM order_items WHERE order_id = ?`,
        [order.id]
      );
      order.items = items;

      const logistics = await database.get(
        `SELECT * FROM order_logistics WHERE order_id = ?`,
        [order.id]
      );
      order.logistics = logistics || null;

      const tags = await database.all(
        `SELECT * FROM order_tags WHERE order_id = ?`,
        [order.id]
      );
      order.tags = tags;
    }

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      }
    });
  } catch (error) {
    console.error('获取订单列表失败:', error);
    res.status(500).json({ success: false, message: '获取订单列表失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const order = await database.get(
      `SELECT * FROM orders WHERE id = ?`,
      [id]
    );

    if (!order) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }

    const items = await database.all(
      `SELECT * FROM order_items WHERE order_id = ?`,
      [id]
    );
    order.items = items;

    const logistics = await database.get(
      `SELECT * FROM order_logistics WHERE order_id = ?`,
      [id]
    );
    order.logistics = logistics || null;

    const tags = await database.all(
      `SELECT * FROM order_tags WHERE order_id = ?`,
      [id]
    );
    order.tags = tags;

    const refunds = await database.all(
      `SELECT * FROM refunds WHERE order_id = ? ORDER BY created_at DESC`,
      [id]
    );
    order.refunds = refunds;

    res.json({ success: true, data: order });
  } catch (error) {
    console.error('获取订单详情失败:', error);
    res.status(500).json({ success: false, message: '获取订单详情失败' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      user_id = 0,
      user_name,
      user_phone,
      total_amount = 0,
      discount_amount = 0,
      pay_amount = 0,
      pay_status = 'pending',
      order_status = 'pending',
      receiver_name,
      receiver_phone,
      receiver_address,
      remark,
      items = []
    } = req.body;

    if (!receiver_name || !receiver_phone || !receiver_address) {
      return res.status(400).json({ success: false, message: '收货信息为必填项' });
    }

    const orderNo = generateOrderNo();

    const result = await database.run(
      `INSERT INTO orders (
        order_no, user_id, user_name, user_phone, total_amount, discount_amount, 
        pay_amount, pay_status, order_status, receiver_name, receiver_phone, 
        receiver_address, remark
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderNo, user_id, user_name, user_phone, total_amount, discount_amount,
        pay_amount, pay_status, order_status, receiver_name, receiver_phone,
        receiver_address, remark
      ]
    );

    const orderId = result.lastID;

    if (items && items.length > 0) {
      for (let item of items) {
        let skuSpecsToStore = null;
        if (item.sku_specs) {
          if (typeof item.sku_specs === 'string') {
            try {
              JSON.parse(item.sku_specs);
              skuSpecsToStore = item.sku_specs;
            } catch (e) {
              skuSpecsToStore = JSON.stringify(item.sku_specs);
            }
          } else {
            skuSpecsToStore = JSON.stringify(item.sku_specs);
          }
        }

        await database.run(
          `INSERT INTO order_items (
            order_id, product_id, sku_id, product_title, sku_specs, 
            price, quantity, subtotal
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId, item.product_id, item.sku_id, item.product_title, 
            skuSpecsToStore,
            item.price, item.quantity, item.subtotal
          ]
        );
      }
    }

    res.json({ success: true, message: '订单创建成功', data: { id: orderId, order_no: orderNo } });
  } catch (error) {
    console.error('创建订单失败:', error);
    res.status(500).json({ success: false, message: '创建订单失败' });
  }
});

router.put('/:id/amount', async (req, res) => {
  try {
    const { id } = req.params;
    const { total_amount, discount_amount, pay_amount } = req.body;

    const order = await database.get(
      `SELECT * FROM orders WHERE id = ?`,
      [id]
    );

    if (!order) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }

    if (order.pay_status !== 'pending') {
      return res.status(400).json({ success: false, message: '只有未支付的订单才能修改金额' });
    }

    const updateFields = [];
    const updateValues = [];

    if (total_amount !== undefined) {
      updateFields.push('total_amount = ?');
      updateValues.push(total_amount);
    }
    if (discount_amount !== undefined) {
      updateFields.push('discount_amount = ?');
      updateValues.push(discount_amount);
    }
    if (pay_amount !== undefined) {
      updateFields.push('pay_amount = ?');
      updateValues.push(pay_amount);
    }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(id);

      await database.run(
        `UPDATE orders SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    res.json({ success: true, message: '订单金额修改成功' });
  } catch (error) {
    console.error('修改订单金额失败:', error);
    res.status(500).json({ success: false, message: '修改订单金额失败' });
  }
});

router.put('/:id/logistics', async (req, res) => {
  try {
    const { id } = req.params;
    const { logistics_company, tracking_number, status = 'shipped' } = req.body;

    if (!logistics_company || !tracking_number) {
      return res.status(400).json({ success: false, message: '物流公司和单号为必填项' });
    }

    const order = await database.get(
      `SELECT * FROM orders WHERE id = ?`,
      [id]
    );

    if (!order) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }

    const existingLogistics = await database.get(
      `SELECT * FROM order_logistics WHERE order_id = ?`,
      [id]
    );

    if (existingLogistics) {
      await database.run(
        `UPDATE order_logistics SET 
         logistics_company = ?, tracking_number = ?, status = ?, 
         updated_at = CURRENT_TIMESTAMP ${status === 'delivered' ? ', delivered_at = CURRENT_TIMESTAMP' : ''}
         WHERE order_id = ?`,
        [logistics_company, tracking_number, status, id]
      );
    } else {
      await database.run(
        `INSERT INTO order_logistics (
          order_id, logistics_company, tracking_number, status, shipped_at
        ) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [id, logistics_company, tracking_number, status]
      );
    }

    await database.run(
      `UPDATE orders SET order_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [status === 'delivered' ? 'completed' : 'shipped', id]
    );

    res.json({ success: true, message: '物流信息录入成功' });
  } catch (error) {
    console.error('录入物流信息失败:', error);
    res.status(500).json({ success: false, message: '录入物流信息失败' });
  }
});

router.post('/:id/tags', async (req, res) => {
  try {
    const { id } = req.params;
    const { tag_name } = req.body;

    if (!tag_name) {
      return res.status(400).json({ success: false, message: '标签名称为必填项' });
    }

    const order = await database.get(
      `SELECT * FROM orders WHERE id = ?`,
      [id]
    );

    if (!order) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }

    const existingTag = await database.get(
      `SELECT * FROM order_tags WHERE order_id = ? AND tag_name = ?`,
      [id, tag_name]
    );

    if (existingTag) {
      return res.status(400).json({ success: false, message: '该标签已存在' });
    }

    const result = await database.run(
      `INSERT INTO order_tags (order_id, tag_name) VALUES (?, ?)`,
      [id, tag_name]
    );

    res.json({ 
      success: true, 
      message: '标签添加成功', 
      data: { id: result.lastID, tag_name } 
    });
  } catch (error) {
    console.error('添加标签失败:', error);
    res.status(500).json({ success: false, message: '添加标签失败' });
  }
});

router.delete('/:id/tags/:tagId', async (req, res) => {
  try {
    const { id, tagId } = req.params;

    const tag = await database.get(
      `SELECT * FROM order_tags WHERE id = ? AND order_id = ?`,
      [tagId, id]
    );

    if (!tag) {
      return res.status(404).json({ success: false, message: '标签不存在' });
    }

    await database.run(
      `DELETE FROM order_tags WHERE id = ?`,
      [tagId]
    );

    res.json({ success: true, message: '标签删除成功' });
  } catch (error) {
    console.error('删除标签失败:', error);
    res.status(500).json({ success: false, message: '删除标签失败' });
  }
});

router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { order_status, pay_status } = req.body;

    const order = await database.get(
      `SELECT * FROM orders WHERE id = ?`,
      [id]
    );

    if (!order) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }

    const updateFields = [];
    const updateValues = [];

    if (order_status !== undefined) {
      updateFields.push('order_status = ?');
      updateValues.push(order_status);
    }

    if (pay_status !== undefined) {
      updateFields.push('pay_status = ?');
      updateValues.push(pay_status);
      if (pay_status === 'paid') {
        updateFields.push('paid_at = CURRENT_TIMESTAMP');
      }
    }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(id);

      await database.run(
        `UPDATE orders SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    res.json({ success: true, message: '订单状态更新成功' });
  } catch (error) {
    console.error('更新订单状态失败:', error);
    res.status(500).json({ success: false, message: '更新订单状态失败' });
  }
});

router.get('/refunds/list', async (req, res) => {
  try {
    const { 
      order_no, 
      refund_type, 
      status, 
      page = 1, 
      pageSize = 10 
    } = req.query;
    
    let sql = `SELECT r.*, o.order_no, o.receiver_name, o.receiver_phone 
               FROM refunds r 
               LEFT JOIN orders o ON r.order_id = o.id 
               WHERE 1=1`;
    let params = [];
    let countSql = `SELECT COUNT(*) as total FROM refunds r WHERE 1=1`;
    let countParams = [];

    if (order_no) {
      sql += ` AND o.order_no LIKE ?`;
      const orderResult = await database.get(
        `SELECT id FROM orders WHERE order_no LIKE ?`,
        [`%${order_no}%`]
      );
      if (orderResult) {
        countSql += ` AND order_id = ?`;
        countParams.push(orderResult.id);
      } else {
        countSql += ` AND 1=0`;
      }
      params.push(`%${order_no}%`);
    }

    if (refund_type) {
      sql += ` AND r.refund_type = ?`;
      countSql += ` AND refund_type = ?`;
      params.push(refund_type);
      countParams.push(refund_type);
    }

    if (status) {
      sql += ` AND r.status = ?`;
      countSql += ` AND status = ?`;
      params.push(status);
      countParams.push(status);
    }

    sql += ` ORDER BY r.created_at DESC`;

    const countResult = await database.get(countSql, countParams);
    const total = countResult.total;

    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(pageSize), offset);

    const refunds = await database.all(sql, params);

    res.json({
      success: true,
      data: {
        refunds,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      }
    });
  } catch (error) {
    console.error('获取售后列表失败:', error);
    res.status(500).json({ success: false, message: '获取售后列表失败' });
  }
});

router.get('/refunds/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const refund = await database.get(
      `SELECT r.*, o.order_no, o.receiver_name, o.receiver_phone, o.total_amount, o.pay_amount
       FROM refunds r 
       LEFT JOIN orders o ON r.order_id = o.id 
       WHERE r.id = ?`,
      [id]
    );

    if (!refund) {
      return res.status(404).json({ success: false, message: '售后记录不存在' });
    }

    const items = await database.all(
      `SELECT * FROM order_items WHERE order_id = ?`,
      [refund.order_id]
    );
    refund.items = items;

    res.json({ success: true, data: refund });
  } catch (error) {
    console.error('获取售后详情失败:', error);
    res.status(500).json({ success: false, message: '获取售后详情失败' });
  }
});

router.post('/:id/refunds', async (req, res) => {
  try {
    const { id } = req.params;
    const { refund_type, reason, amount } = req.body;

    if (!refund_type || !reason || amount === undefined) {
      return res.status(400).json({ success: false, message: '售后类型、原因和金额为必填项' });
    }

    const order = await database.get(
      `SELECT * FROM orders WHERE id = ?`,
      [id]
    );

    if (!order) {
      return res.status(404).json({ success: false, message: '订单不存在' });
    }

    const refundNo = generateRefundNo();

    const result = await database.run(
      `INSERT INTO refunds (
        order_id, refund_no, refund_type, reason, amount, status
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, refundNo, refund_type, reason, amount, 'pending']
    );

    res.json({ 
      success: true, 
      message: '售后申请创建成功', 
      data: { id: result.lastID, refund_no: refundNo } 
    });
  } catch (error) {
    console.error('创建售后申请失败:', error);
    res.status(500).json({ success: false, message: '创建售后申请失败' });
  }
});

router.put('/refunds/:id/audit', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, audit_remark } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: '审核状态为必填项' });
    }

    const refund = await database.get(
      `SELECT * FROM refunds WHERE id = ?`,
      [id]
    );

    if (!refund) {
      return res.status(404).json({ success: false, message: '售后记录不存在' });
    }

    if (refund.status !== 'pending') {
      return res.status(400).json({ success: false, message: '只有待审核的售后记录才能审核' });
    }

    await database.run(
      `UPDATE refunds SET 
       status = ?, audit_remark = ?, audit_time = CURRENT_TIMESTAMP, 
       updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [status, audit_remark || null, id]
    );

    if (status === 'approved') {
      await database.run(
        `UPDATE orders SET order_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        ['refunded', refund.order_id]
      );
    }

    res.json({ success: true, message: '售后审核完成' });
  } catch (error) {
    console.error('审核售后失败:', error);
    res.status(500).json({ success: false, message: '审核售后失败' });
  }
});

const randomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];

const randomPhone = () => {
  const prefixes = ['130', '131', '132', '133', '134', '135', '136', '137', '138', '139', 
                    '150', '151', '152', '153', '155', '156', '157', '158', '159',
                    '180', '181', '182', '183', '184', '185', '186', '187', '188', '189'];
  const prefix = randomElement(prefixes);
  const suffix = String(Math.floor(Math.random() * 100000000)).padStart(8, '0');
  return prefix + suffix;
};

const randomAddress = () => {
  const provinces = ['北京市', '上海市', '广东省', '江苏省', '浙江省', '四川省', '湖北省', '山东省'];
  const cities = ['朝阳区', '海淀区', '浦东新区', '南山区', '西湖区', '武侯区', '洪山区', '市南区'];
  const streets = ['中关村大街', '人民广场', '科技园路', '创业大街', '创新路', '和平路', '解放路', '建设路'];
  const numbers = ['123号', '456号', '789号', '100号', '200号'];
  return `${randomElement(provinces)}${randomElement(cities)}${randomElement(streets)}${randomElement(numbers)}`;
};

const randomName = () => {
  const surnames = ['张', '王', '李', '刘', '陈', '杨', '赵', '黄', '周', '吴'];
  const names = ['伟', '芳', '娜', '秀英', '敏', '静', '丽', '强', '磊', '军', '洋', '婷', '浩', '宇'];
  return randomElement(surnames) + randomElement(names) + (Math.random() > 0.5 ? randomElement(names) : '');
};

const logisticsCompanies = ['顺丰速运', '中通快递', '圆通速递', '申通快递', '韵达快递', '京东物流', '百世快递'];

const ensureTestProducts = async () => {
  const existingProducts = await database.all(`SELECT * FROM products`);
  
  if (existingProducts.length > 0) {
    return existingProducts;
  }

  const defaultProducts = [
    {
      title: 'iPhone 15 Pro Max',
      description: '最新款苹果手机，A17 Pro芯片，钛金属边框',
      original_price: 9999,
      selling_price: 8999,
      category_id: null,
      status: 'on_sale',
      is_recommended: 1
    },
    {
      title: 'MacBook Pro 14寸',
      description: 'M3 Pro芯片，专业级性能，长效续航',
      original_price: 14999,
      selling_price: 13999,
      category_id: null,
      status: 'on_sale',
      is_recommended: 1
    },
    {
      title: '男士商务西装',
      description: '高品质面料，修身版型，适合商务场合',
      original_price: 1999,
      selling_price: 1599,
      category_id: null,
      status: 'on_sale',
      is_recommended: 0
    }
  ];

  const productIds = [];
  
  for (const product of defaultProducts) {
    const result = await database.run(
      `INSERT INTO products (title, description, original_price, selling_price, category_id, status, is_recommended)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [product.title, product.description, product.original_price, product.selling_price, 
       product.category_id, product.status, product.is_recommended]
    );
    productIds.push(result.lastID);
  }

  const defaultSkus = [
    { product_index: 0, specs: '{"颜色":"黑色","尺寸":"256GB"}', price: 8999, stock: 100 },
    { product_index: 0, specs: '{"颜色":"白色","尺寸":"256GB"}', price: 8999, stock: 80 },
    { product_index: 0, specs: '{"颜色":"黑色","尺寸":"512GB"}', price: 9999, stock: 50 },
    { product_index: 1, specs: '{"颜色":"深空灰","尺寸":"14寸"}', price: 13999, stock: 30 },
    { product_index: 1, specs: '{"颜色":"银色","尺寸":"14寸"}', price: 13999, stock: 25 },
    { product_index: 2, specs: '{"颜色":"黑色","尺寸":"S"}', price: 1599, stock: 20 },
    { product_index: 2, specs: '{"颜色":"黑色","尺寸":"M"}', price: 1599, stock: 30 },
    { product_index: 2, specs: '{"颜色":"黑色","尺寸":"L"}', price: 1599, stock: 25 }
  ];

  for (const sku of defaultSkus) {
    const productId = productIds[sku.product_index];
    await database.run(
      `INSERT INTO product_skus (product_id, specs, price, stock, status)
       VALUES (?, ?, ?, ?, ?)`,
      [productId, sku.specs, sku.price, sku.stock, 'active']
    );
  }

  return await database.all(`SELECT * FROM products`);
};

router.post('/batch', async (req, res) => {
  try {
    const { count = 10, statusTypes = ['all'] } = req.body;

    const statusCombinations = [
      { pay_status: 'pending', order_status: 'pending', label: '待支付' },
      { pay_status: 'paid', order_status: 'paid', label: '待发货' },
      { pay_status: 'paid', order_status: 'shipped', label: '已发货' },
      { pay_status: 'paid', order_status: 'completed', label: '已完成' },
      { pay_status: 'cancelled', order_status: 'cancelled', label: '已取消' },
      { pay_status: 'refunded', order_status: 'refunded', label: '已退款' },
    ];

    let products = await database.all(`SELECT * FROM products`);
    
    if (products.length === 0) {
      products = await ensureTestProducts();
    }

    if (products.length === 0) {
      return res.status(400).json({ success: false, message: '没有可用于生成订单的商品，请先添加商品' });
    }

    const createdOrders = [];

    for (let i = 0; i < count; i++) {
      const statusCombo = randomElement(statusCombinations);
      const orderNo = generateOrderNo();
      
      const userName = randomName();
      const userPhone = randomPhone();
      const receiverName = randomName();
      const receiverPhone = randomPhone();
      const receiverAddress = randomAddress();

      const selectedProducts = [];
      const numProducts = Math.floor(Math.random() * 3) + 1;
      let totalAmount = 0;

      for (let j = 0; j < numProducts; j++) {
        const product = randomElement(products);
        const quantity = Math.floor(Math.random() * 3) + 1;
        
        const skus = await database.all(
          `SELECT * FROM product_skus WHERE product_id = ?`,
          [product.id]
        );

        let price = product.selling_price;
        let skuSpecs = null;
        let skuId = null;

        if (skus.length > 0) {
          const selectedSku = randomElement(skus);
          price = selectedSku.price;
          skuSpecs = selectedSku.specs;
          skuId = selectedSku.id;
        }

        const subtotal = price * quantity;
        totalAmount += subtotal;

        selectedProducts.push({
          product_id: product.id,
          sku_id: skuId,
          product_title: product.title,
          sku_specs: skuSpecs,
          price: price,
          quantity: quantity,
          subtotal: subtotal
        });
      }

      const discountAmount = Math.random() > 0.7 ? Math.floor(totalAmount * 0.1 * 100) / 100 : 0;
      const payAmount = totalAmount - discountAmount;
      const createdAtDays = Math.floor(Math.random() * 30);
      const userId = Math.floor(Math.random() * 1000) + 1;

      const result = await database.run(
        `INSERT INTO orders (
          order_no, user_id, user_name, user_phone, total_amount, discount_amount, 
          pay_amount, pay_status, order_status, receiver_name, receiver_phone, 
          receiver_address, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-' || ? || ' days'))`,
        [
          orderNo, userId, userName, userPhone, 
          totalAmount, discountAmount, payAmount,
          statusCombo.pay_status, statusCombo.order_status,
          receiverName, receiverPhone, receiverAddress,
          createdAtDays
        ]
      );

      const orderId = result.lastID;

      for (let item of selectedProducts) {
        await database.run(
          `INSERT INTO order_items (
            order_id, product_id, sku_id, product_title, sku_specs, 
            price, quantity, subtotal
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId, item.product_id, item.sku_id, item.product_title, 
            item.sku_specs, item.price, item.quantity, item.subtotal
          ]
        );
      }

      if (statusCombo.order_status === 'shipped' || statusCombo.order_status === 'completed') {
        const logisticsCompany = randomElement(logisticsCompanies);
        const trackingNumber = 'SF' + String(Math.floor(Math.random() * 10000000000)).padStart(11, '0');
        
        const shippedDays = Math.floor(Math.random() * 7) + 1;
        const deliveredDays = statusCombo.order_status === 'completed' ? Math.floor(Math.random() * 3) + 1 : null;
        const totalDeliveredDays = deliveredDays ? shippedDays + deliveredDays : null;

        if (deliveredDays) {
          await database.run(
            `INSERT INTO order_logistics (
              order_id, logistics_company, tracking_number, status, 
              shipped_at, delivered_at
            ) VALUES (?, ?, ?, ?, 
              datetime('now', '-' || ? || ' days'), 
              datetime('now', '-' || ? || ' days'))`,
            [orderId, logisticsCompany, trackingNumber, 'delivered',
             shippedDays, totalDeliveredDays]
          );
        } else {
          await database.run(
            `INSERT INTO order_logistics (
              order_id, logistics_company, tracking_number, status, 
              shipped_at
            ) VALUES (?, ?, ?, ?, 
              datetime('now', '-' || ? || ' days'))`,
            [orderId, logisticsCompany, trackingNumber, 'shipped',
             shippedDays]
          );
        }
      }

      if (statusCombo.order_status === 'refunded') {
        const refundNo = generateRefundNo();
        const refundTypes = ['refund_only', 'return_and_refund'];
        const refundType = randomElement(refundTypes);
        
        const reasons = [
          '商品质量问题',
          '发错货/漏发货',
          '商品与描述不符',
          '用户个人原因',
          '物流损坏'
        ];
        const reason = randomElement(reasons);
        const applyDays = Math.floor(Math.random() * 10) + 5;
        const auditDays = Math.floor(Math.random() * 5);

        await database.run(
          `INSERT INTO refunds (
            order_id, refund_no, refund_type, reason, amount, status,
            apply_time, audit_time
          ) VALUES (?, ?, ?, ?, ?, 'approved',
            datetime('now', '-' || ? || ' days'),
            datetime('now', '-' || ? || ' days'))`,
          [orderId, refundNo, refundType, reason, payAmount * 0.8, applyDays, auditDays]
        );
      }

      createdOrders.push({
        id: orderId,
        order_no: orderNo,
        pay_status: statusCombo.pay_status,
        order_status: statusCombo.order_status,
        total_amount: totalAmount,
        pay_amount: payAmount
      });
    }

    res.json({
      success: true,
      message: `成功生成 ${createdOrders.length} 个订单`,
      data: {
        count: createdOrders.length,
        orders: createdOrders
      }
    });
  } catch (error) {
    console.error('批量生成订单失败:', error);
    res.status(500).json({ success: false, message: '批量生成订单失败' });
  }
});

module.exports = router;
